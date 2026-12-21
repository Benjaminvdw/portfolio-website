import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'

const VERTEX_SHADER = /* glsl */ `
uniform float uTime;
uniform float uSeed;
uniform float uAmplitude;

varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewDir;

// Layered 3D silk-ribbon wave surface with gentle rising diagonal sweep
vec3 displace(vec3 pos) {
    float x = pos.x;
    float y = pos.y;
    float t = uTime * 0.42 + uSeed * 2.1;

    // Gentle diagonal flow from lower-left toward upper-right (distinct from horizontal PS3 wave)
    float diag = x * 0.14;

    float w1 = sin(x * 0.34 + t + y * 0.45) * 0.72;
    float w2 = cos(x * 0.58 - t * 0.78 + y * 0.85 + uSeed) * 0.38;
    float w3 = sin(x * 0.95 + t * 0.55 - y * 1.15 + uSeed * 1.7) * 0.18;

    float twist = sin(x * 0.28 - t * 0.6 + uSeed) * 0.55;
    float ny = y * cos(twist) - (w2 * 0.5) * sin(twist);
    float nz = y * sin(twist) + (w1 + w2 + w3) * uAmplitude;

    return vec3(x, ny + diag + w1 * 0.48 + w3 * 0.35, nz);
}

void main() {
    vUv = uv;

    vec3 p = displace(position);
    // Finite-difference tangents for exact 3D fold normals
    vec3 px = displace(position + vec3(0.06, 0.0, 0.0));
    vec3 py = displace(position + vec3(0.0, 0.06, 0.0));

    vec3 localNormal = normalize(cross(px - p, py - p));
    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);

    vNormal = normalize(normalMatrix * localNormal);
    vViewDir = normalize(-mvPos.xyz);

    gl_Position = projectionMatrix * mvPos;
}
`

const FRAGMENT_SHADER = /* glsl */ `
precision highp float;

uniform vec3 uColorBody;
uniform vec3 uColorCrest;
uniform float uOpacity;
uniform float uTime;

varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewDir;

// Crisp high-frequency film grain hash (no blocky grid artifacts)
float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
}

void main() {
    float ndotv = abs(dot(normalize(vNormal), normalize(vViewDir)));

    // Crisp, sharp 3D silk folds (primary fold + razor-sharp crease highlight)
    float fold = pow(1.0 - ndotv, 3.6);
    float sharpCrease = pow(1.0 - ndotv, 10.0);

    // Crisp silk ribbon edge without wide blurry falloff
    float edgeDist = min(vUv.y, 1.0 - vUv.y);
    float outerFade = smoothstep(0.0, 0.014, edgeDist);
    float rimThread = smoothstep(0.052, 0.012, edgeDist) * outerFade * 0.9;

    // Gentle fade only at the far viewport ends
    float xFade = smoothstep(0.0, 0.06, vUv.x) * smoothstep(1.0, 0.94, vUv.x);

    float baseIntensity = (0.06 + fold * 0.85 + sharpCrease * 0.55 + rimThread) * outerFade * xFade;

    // Fine tactile analog film grain strictly inside the wave silk (zero noise on empty background)
    float pixelGrain = hash12(gl_FragCoord.xy + floor(uTime * 12.0) * 0.13);
    float weaveGrain = hash12(floor(gl_FragCoord.xy * 0.5) + vec2(17.1, 43.7));
    float grain = mix(pixelGrain, weaveGrain, 0.35);

    // Modulate intensity and lightness with crisp film grain
    float grainedIntensity = baseIntensity * (0.76 + grain * 0.52);
    vec3 col = mix(uColorBody, uColorCrest, clamp(fold * 0.78 + sharpCrease * 0.95 + rimThread * 0.85, 0.0, 1.0));
    col *= 0.88 + grain * 0.28;

    gl_FragColor = vec4(col, grainedIntensity * uOpacity);
}
`

const RIBBON_CONFIGS = [
    { seed: 0.0, yOffset: 0.35, zOffset: 0.0, amplitude: 1.05, body: '#514c73', crest: '#f1eff7', opacity: 0.36 },
    { seed: 2.3, yOffset: -0.25, zOffset: -0.9, amplitude: 0.92, body: '#857ca6', crest: '#ffffff', opacity: 0.32 },
    { seed: 4.7, yOffset: -0.75, zOffset: -1.7, amplitude: 0.82, body: '#262240', crest: '#b8b2cc', opacity: 0.28 },
]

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

export default function AboutWaveBg({ paused = false }) {
    const containerRef = useRef(null)
    const pausedRef = useRef(paused)
    const wakeRef = useRef(null)
    const [webglReady] = useState(supportsWebGL)
    const [nearViewport, setNearViewport] = useState(false)

    useEffect(() => {
        pausedRef.current = paused
        if (!paused && wakeRef.current) {
            wakeRef.current()
        }
    }, [paused])

    // Only allocate the WebGL context once the About section approaches the viewport
    useEffect(() => {
        if (!webglReady || nearViewport) return
        const container = containerRef.current
        if (!container) return
        const io = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setNearViewport(true)
                    io.disconnect()
                }
            },
            { rootMargin: '250px' }
        )
        io.observe(container)
        return () => io.disconnect()
    }, [webglReady, nearViewport])

    useEffect(() => {
        if (!webglReady || !nearViewport) return
        const container = containerRef.current
        if (!container) return

        let renderer
        try {
            renderer = new THREE.WebGLRenderer({
                antialias: true,
                alpha: true,
            })
        } catch {
            return
        }

        const scene = new THREE.Scene()

        const getSize = () => ({
            width: Math.max(container.clientWidth, 1),
            height: Math.max(container.clientHeight, 1),
        })

        const initialSize = getSize()
        const camera = new THREE.PerspectiveCamera(40, initialSize.width / initialSize.height, 0.1, 60)
        camera.position.set(0, 0, 9.2)

        const updateCamera = (width, height) => {
            camera.aspect = width / height
            camera.position.z = width / height < 1.1 ? 11.2 : 9.2
            camera.updateProjectionMatrix()
        }
        updateCamera(initialSize.width, initialSize.height)

        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25))
        renderer.setSize(initialSize.width, initialSize.height, false)
        renderer.domElement.className = 'block h-full w-full'
        container.appendChild(renderer.domElement)

        // Smooth strip geometry (4.6x lighter vertex load while keeping silky folds)
        const geometry = new THREE.PlaneGeometry(22, 3.4, 72, 16)
        const materials = []

        for (const cfg of RIBBON_CONFIGS) {
            const material = new THREE.ShaderMaterial({
                vertexShader: VERTEX_SHADER,
                fragmentShader: FRAGMENT_SHADER,
                uniforms: {
                    uTime: { value: 2.4 },
                    uSeed: { value: cfg.seed },
                    uAmplitude: { value: cfg.amplitude },
                    uColorBody: { value: new THREE.Color(cfg.body) },
                    uColorCrest: { value: new THREE.Color(cfg.crest) },
                    uOpacity: { value: cfg.opacity },
                },
                transparent: true,
                depthWrite: false,
                blending: THREE.AdditiveBlending,
                side: THREE.DoubleSide,
            })

            const mesh = new THREE.Mesh(geometry, material)
            mesh.position.set(0, cfg.yOffset, cfg.zOffset)
            scene.add(mesh)
            materials.push(material)
        }

        let rafId = 0
        let inView = true
        let elapsed = 2.4
        let lastTime = performance.now()
        let lastRender = 0

        renderer.render(scene, camera)

        const tick = (now) => {
            rafId = 0
            if (!inView || pausedRef.current) return

            if (now - lastRender < 31) {
                rafId = requestAnimationFrame(tick)
                return
            }

            const dt = Math.min((now - lastTime) / 1000, 0.05)
            lastTime = now
            lastRender = now
            elapsed += dt

            for (let i = 0; i < materials.length; i++) {
                materials[i].uniforms.uTime.value = elapsed
            }

            renderer.render(scene, camera)
            rafId = requestAnimationFrame(tick)
        }

        const startLoop = () => {
            if (!rafId && inView && !pausedRef.current) {
                lastTime = performance.now()
                rafId = requestAnimationFrame(tick)
            }
        }
        wakeRef.current = startLoop

        const stopLoop = () => {
            if (rafId) {
                cancelAnimationFrame(rafId)
                rafId = 0
            }
        }

        const io = new IntersectionObserver(
            ([entry]) => {
                inView = entry.isIntersecting
                if (inView) {
                    startLoop()
                } else {
                    stopLoop()
                }
            },
            { threshold: 0.05 }
        )
        io.observe(container)

        const ro = new ResizeObserver(() => {
            const { width, height } = getSize()
            updateCamera(width, height)
            renderer.setSize(width, height, false)
            renderer.render(scene, camera)
        })
        ro.observe(container)

        const onVisibility = () => {
            if (document.hidden) {
                stopLoop()
            } else {
                startLoop()
            }
        }
        document.addEventListener('visibilitychange', onVisibility)

        startLoop()

        return () => {
            stopLoop()
            document.removeEventListener('visibilitychange', onVisibility)
            io.disconnect()
            ro.disconnect()
            geometry.dispose()
            materials.forEach((m) => m.dispose())
            renderer.dispose()
            if (renderer.domElement.parentNode === container) {
                container.removeChild(renderer.domElement)
            }
        }
    }, [webglReady, nearViewport])

    if (!webglReady) return null

    return (
        <div
            ref={containerRef}
            aria-hidden="true"
            className="about-wave-mask pointer-events-none absolute inset-0 overflow-hidden"
        />
    )
}
