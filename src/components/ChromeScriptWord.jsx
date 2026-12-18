import { useLayoutEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { Font } from 'three/addons/loaders/FontLoader.js'
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import pinyonData from '../data/pinyonTypeface.json'

const pinyonFont = new Font(pinyonData)
const geometryCache = new Map()

function getScriptGeometry(text) {
    const cached = geometryCache.get(text)
    if (cached) return cached

    // Sleek, thin Pinyon Script with crisp rounded metallic bevel (zero chunky bloat)
    const rawGeo = new TextGeometry(text, {
        font: pinyonFont,
        size: 1.0,
        depth: 0.015,
        curveSegments: 6,
        bevelEnabled: true,
        bevelThickness: 0.065,
        bevelSize: 0.008,
        bevelOffset: 0,
        bevelSegments: 5,
    })

    rawGeo.deleteAttribute('normal')
    rawGeo.deleteAttribute('uv')

    const geometry = mergeVertices(rawGeo, 1e-3)
    rawGeo.dispose()

    geometry.computeBoundingBox()
    const box = geometry.boundingBox
    const width = box.max.x - box.min.x
    const height = box.max.y - box.min.y
    const depth = box.max.z - box.min.z

    geometry.translate(
        -(box.min.x + width * 0.5),
        -(box.min.y + height * 0.5),
        -(box.min.z + depth * 0.5)
    )
    geometry.computeVertexNormals()

    const entry = { geometry, width, height, depth }
    geometryCache.set(text, entry)
    return entry
}

const CHROME_VERTEX_SHADER = /* glsl */ `
varying vec3 vWorldNormal;
varying vec3 vWorldPos;

void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`

// High-contrast nocturne liquid-chrome + static analog film grain shader matching Hero3DChromeStar
const CHROME_FRAGMENT_SHADER = /* glsl */ `
precision highp float;

varying vec3 vWorldNormal;
varying vec3 vWorldPos;

vec3 sampleChromeStudio(vec3 r) {
    vec3 d = normalize(r);

    // Deep midnight void core (#08080D) for dramatic high-contrast metallic reflections
    vec3 col = vec3(0.024, 0.024, 0.042);

    // Sleek crisp silver-white upper bevel reflection
    float topBand = smoothstep(0.06, 0.42, d.y);
    col += vec3(2.85, 2.80, 3.15) * topBand;

    // Sharp dark metallic horizon band right across the front-facing reflection for true liquid chrome contrast
    float horizonCut = smoothstep(0.24, 0.03, abs(d.y - 0.02 - d.x * 0.14));
    col *= (1.0 - horizonCut * 0.88);

    // Lower dusty-lavender chrome bounce (#857CA6) catching the underside bevels
    float lowerBounce = smoothstep(-0.04, -0.45, d.y);
    col += vec3(1.45, 1.32, 2.05) * lowerBounce;

    // Crisp side silver catchlights along curved vertical strokes
    float rightRim =
        smoothstep(0.36, 0.82, d.x) *
        smoothstep(0.75, 0.08, abs(d.y));
    col += vec3(2.4, 2.34, 2.7) * rightRim;

    float leftRim =
        smoothstep(0.36, 0.82, -d.x) *
        smoothstep(0.75, 0.08, abs(d.y));
    col += vec3(1.5, 1.38, 2.1) * leftRim;

    // Razor-sharp key specular highlight
    float keySpot = smoothstep(0.82, 0.97, dot(d, normalize(vec3(-0.28, 0.44, 0.85))));
    col += vec3(3.6, 3.55, 3.9) * keySpot;

    return col;
}

float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
}

vec3 acesToneMap(vec3 x) {
    const float a = 2.51;
    const float b = 0.03;
    const float c = 2.43;
    const float d = 0.59;
    const float e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

void main() {
    vec3 n = normalize(vWorldNormal);
    vec3 v = normalize(cameraPosition - vWorldPos);
    float ndotv = max(dot(n, v), 0.0);

    vec3 refl = reflect(-v, n);
    vec3 envR = sampleChromeStudio(normalize(refl + n * 0.018));
    vec3 envG = sampleChromeStudio(refl);
    vec3 envB = sampleChromeStudio(normalize(refl - n * 0.018));
    vec3 chrome = vec3(envR.r, envG.g, envB.b);

    float bevelRim = pow(1.0 - ndotv, 2.1);
    chrome = mix(chrome * 0.84, chrome * 1.28 + vec3(0.85, 0.81, 1.04) * 0.85, bevelRim * 0.78);

    vec3 col = acesToneMap(chrome * 0.96);
    col = pow(col, vec3(1.0 / 2.2));

    // Crisp static analog film grain strictly on the 3D chrome strokes
    float g1 = hash12(gl_FragCoord.xy);
    float g2 = hash12(floor(gl_FragCoord.xy * 0.5) + vec2(31.7, 19.3));
    float grain = mix(g1, g2, 0.32) - 0.5;
    col = clamp(col + grain * 0.13, 0.0, 1.0);

    gl_FragColor = vec4(col, 1.0);
}
`

function supportsWebGL() {
    if (typeof window === 'undefined') return false
    try {
        const canvas = document.createElement('canvas')
        return Boolean(
            window.WebGLRenderingContext &&
                (canvas.getContext('webgl2') || canvas.getContext('webgl'))
        )
    } catch {
        return false
    }
}

export default function ChromeScriptWord({ text, reducedMotion = false }) {
    const wrapRef = useRef(null)
    const sizerRef = useRef(null)
    const hostRef = useRef(null)

    const [webglReady] = useState(supportsWebGL)
    const [hovered, setHovered] = useState(false)

    // Render the real 3D mesh before first paint so the 2D fallback never flashes on load
    useLayoutEffect(() => {
        if (!webglReady) return
        const host = hostRef.current
        const sizer = sizerRef.current
        if (!host || !sizer) return

        let renderer
        try {
            renderer = new THREE.WebGLRenderer({
                antialias: true,
                alpha: true,
                powerPreference: 'high-performance',
            })
        } catch {
            return
        }

        const scene = new THREE.Scene()
        const camera = new THREE.PerspectiveCamera(28, 2, 0.1, 100)

        const {
            geometry,
            width: meshWidth,
            height: meshHeight,
            depth: meshDepth,
        } = getScriptGeometry(text)

        const material = new THREE.ShaderMaterial({
            vertexShader: CHROME_VERTEX_SHADER,
            fragmentShader: CHROME_FRAGMENT_SHADER,
        })

        const mesh = new THREE.Mesh(geometry, material)
        // Completely upright, still pose; beveled chrome geometry catches the studio highlights directly
        mesh.rotation.set(0, 0, 0)
        mesh.position.y = meshHeight * 0.06
        scene.add(mesh)

        const renderFrame = () => {
            const sizerWidth = sizer.getBoundingClientRect().width
            if (sizerWidth > 0 && wrapRef.current) {
                wrapRef.current.style.setProperty('--word-w', `${sizerWidth.toFixed(1)}px`)
            }
            const width = Math.max(host.clientWidth, 1)
            const height = Math.max(host.clientHeight, 1)
            const aspect = width / height
            camera.aspect = aspect

            // Fit 3D word to match the exact 100% sizer dimensions inside the 124%x152% padded WebGL host
            const vFovRad = (camera.fov * Math.PI) / 180
            const distForH = (meshHeight * 1.68) / (2 * Math.tan(vFovRad / 2))
            const distForW = (meshWidth * 1.32) / (2 * Math.tan(vFovRad / 2) * aspect)
            camera.position.z = Math.max(distForH, distForW) + meshDepth * 0.8
            camera.updateProjectionMatrix()

            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
            renderer.setSize(width, height, false)
            renderer.render(scene, camera)
        }

        renderer.domElement.className = 'block h-full w-full'
        host.appendChild(renderer.domElement)
        renderFrame()

        const ro = new ResizeObserver(renderFrame)
        ro.observe(sizer)

        return () => {
            ro.disconnect()
            material.dispose()
            renderer.dispose()
            if (renderer.domElement.parentNode === host) {
                host.removeChild(renderer.domElement)
            }
        }
    }, [text, webglReady])

    const activeScale = reducedMotion ? 1 : hovered ? 1.24 : 1

    return (
        <span
            ref={wrapRef}
            onPointerEnter={(e) => {
                if (e.pointerType !== 'touch') setHovered(true)
            }}
            onPointerLeave={() => setHovered(false)}
            style={{
                transform: `scaleX(${activeScale})`,
                marginInline: `calc(${((activeScale - 1) / 2).toFixed(4)} * var(--word-w, 3em))`,
                transformOrigin: 'center center',
                transition: reducedMotion
                    ? 'none'
                    : 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1), margin-inline 380ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            className="relative inline-flex items-baseline px-[0.04em] align-[-0.04em] will-change-transform select-none"
        >
            {/* Very faint atmospheric chrome halo behind the word */}
            <span
                aria-hidden="true"
                className="chrome-script-halo pointer-events-none absolute -inset-x-[22%] -inset-y-[28%] -z-10"
            />

            {/* Exact Pinyon Script sizer: always invisible when WebGL is supported so no 2D flash occurs */}
            <span
                ref={sizerRef}
                className={`font-script text-[1.28em] leading-none font-normal tracking-normal ${
                    webglReady ? 'invisible' : 'text-chrome-grain chrome-script-aura'
                }`}
            >
                {text}
            </span>

            {/* Still, rounded 3D chrome Pinyon Script mesh painted before first frame */}
            {webglReady && (
                <span
                    ref={hostRef}
                    aria-hidden="true"
                    className="chrome-script-aura pointer-events-none absolute -inset-x-[12%] -inset-y-[26%] block h-[152%] w-[124%]"
                />
            )}
        </span>
    )
}
