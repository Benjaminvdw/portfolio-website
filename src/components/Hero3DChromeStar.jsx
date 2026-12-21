import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'

// Builds a razor-sharp 3D beveled 4-point star mesh using a C-infinity smooth harmonic distance height field
// and analytic surface normals -> silky seamless liquid chrome with ZERO interior crease lines or center ball.
function createBeveledStarGeometry({
    rx = 1.48,
    ry = 2.35,
    pinch = 0.105,
    skew = 0.24,
    thickness = 0.24,
    curveSamples = 28,
    radialRings = 14,
} = {}) {
    const tips = [
        [skew * ry * 0.45, ry], // top
        [rx, skew * rx * 0.12], // right
        [-skew * ry * 0.45, -ry], // bottom
        [-rx, -skew * rx * 0.12], // left
    ]

    const ctrl = [
        [rx * pinch, ry * pinch],
        [rx * pinch, -ry * pinch],
        [-rx * pinch, -ry * pinch],
        [-rx * pinch, ry * pinch],
    ]

    const perimeter = []
    for (let seg = 0; seg < 4; seg++) {
        const p0 = tips[seg]
        const p1 = ctrl[seg]
        const p2 = tips[(seg + 1) % 4]
        for (let s = 0; s < curveSamples; s++) {
            const u = s / curveSamples
            const inv = 1 - u
            const x = inv * inv * p0[0] + 2 * inv * u * p1[0] + u * u * p2[0]
            const y = inv * inv * p0[1] + 2 * inv * u * p1[1] + u * u * p2[1]
            perimeter.push([x, y])
        }
    }

    const perimCount = perimeter.length

    // C-infinity smooth harmonic distance to the star perimeter: zero medial-axis creases anywhere inside
    const harmonicDist = (x, y) => {
        let wSum = 0
        for (let j = 0; j < perimCount; j++) {
            const dx = x - perimeter[j][0]
            const dy = y - perimeter[j][1]
            const d2 = dx * dx + dy * dy
            wSum += 1 / (d2 * d2 + 0.00018)
        }
        return Math.pow(perimCount / wSum, 0.25)
    }

    const centerDist = harmonicDist(0, 0)
    // Edge floor value at a sample perimeter point so height reaches exactly 0 along the rim
    const edgeFloor = harmonicDist(perimeter[Math.floor(curveSamples / 2)][0], perimeter[Math.floor(curveSamples / 2)][1])

    const smoothHeight = (x, y) => {
        const h = harmonicDist(x, y)
        const norm = Math.max(0, Math.min(1, (h - edgeFloor) / Math.max(centerDist - edgeFloor, 1e-4)))
        // Smooth flat-domed chrome face curving cleanly down along the rounded bevel edge
        return thickness * Math.pow(norm, 0.56)
    }

    const smoothNormal = (x, y, sign, edgeDirX, edgeDirY, isEdge) => {
        if (isEdge) {
            const len = Math.hypot(edgeDirX, edgeDirY) || 1
            return [edgeDirX / len, edgeDirY / len, sign * 0.12]
        }
        const eps = 0.012
        const dzdx = (smoothHeight(x + eps, y) - smoothHeight(x - eps, y)) / (2 * eps)
        const dzdy = (smoothHeight(x, y + eps) - smoothHeight(x, y - eps)) / (2 * eps)
        const nx = -dzdx
        const ny = -dzdy
        const nz = sign
        const len = Math.hypot(nx, ny, nz) || 1
        return [nx / len, ny / len, nz / len]
    }

    const positions = []
    const normals = []
    const indices = []

    const buildFace = (sign) => {
        const baseVertex = positions.length / 3
        const zCenter = sign * smoothHeight(0, 0)
        positions.push(0, 0, zCenter)
        normals.push(0, 0, sign)

        for (let r = 1; r <= radialRings; r++) {
            const lin = r / radialRings
            const t = 1 - Math.pow(1 - lin, 1.45)
            const isEdge = r === radialRings

            for (let i = 0; i < perimCount; i++) {
                const px = perimeter[i][0]
                const py = perimeter[i][1]
                const x = px * t
                const y = py * t
                const z = isEdge ? 0 : sign * smoothHeight(x, y)
                positions.push(x, y, z)

                // Outward edge tangent normal for the outer perimeter seam
                const prev = perimeter[(i - 1 + perimCount) % perimCount]
                const next = perimeter[(i + 1) % perimCount]
                const tx = next[0] - prev[0]
                const ty = next[1] - prev[1]
                const [nx, ny, nz] = smoothNormal(x, y, sign, -ty, tx, isEdge)
                normals.push(nx, ny, nz)
            }
        }

        const firstRing = baseVertex + 1
        for (let i = 0; i < perimCount; i++) {
            const next = (i + 1) % perimCount
            if (sign > 0) {
                indices.push(baseVertex, firstRing + next, firstRing + i)
            } else {
                indices.push(baseVertex, firstRing + i, firstRing + next)
            }
        }

        for (let r = 1; r < radialRings; r++) {
            const ringA = baseVertex + 1 + (r - 1) * perimCount
            const ringB = baseVertex + 1 + r * perimCount
            for (let i = 0; i < perimCount; i++) {
                const next = (i + 1) % perimCount
                if (sign > 0) {
                    indices.push(ringA + i, ringA + next, ringB + i)
                    indices.push(ringA + next, ringB + next, ringB + i)
                } else {
                    indices.push(ringA + i, ringB + i, ringA + next)
                    indices.push(ringA + next, ringB + i, ringB + next)
                }
            }
        }
    }

    buildFace(1)
    buildFace(-1)

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
    geometry.setIndex(indices)
    return geometry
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

// High-contrast Segi-Empat-inspired liquid chrome shading:
// dark glossy metallic center transitioning into blazing silver-white beveled edge catchlights + fine analog film grain.
const CHROME_FRAGMENT_SHADER = /* glsl */ `
precision highp float;

uniform float uTime;

varying vec3 vWorldNormal;
varying vec3 vWorldPos;

vec3 sampleChromeStudio(vec3 r) {
    vec3 d = normalize(r);

    // Deep midnight void studio core (#08080D)
    vec3 col = vec3(0.031, 0.031, 0.051);

    // Dusk lavender-slate horizon band (#514C73)
    float horizon = smoothstep(0.32, 0.01, abs(d.y + 0.08));
    col += vec3(0.42, 0.39, 0.58) * horizon;

    // Blazing moonlight-white overhead softbox reflection
    float topBox =
        smoothstep(0.24, 0.68, d.y) *
        smoothstep(0.95, 0.14, abs(d.x - 0.10));
    col += vec3(3.15, 3.10, 3.40) * topBox;

    // Bright right silver-lavender rim strip
    float rightRim =
        smoothstep(0.45, 0.88, d.x) *
        smoothstep(0.75, 0.08, abs(d.y - 0.05));
    col += vec3(2.45, 2.38, 2.75) * rightRim;

    // Dusty lavender accent reflection strip matching --color-accent (#857CA6)
    float leftRim =
        smoothstep(0.42, 0.86, -d.x) *
        smoothstep(0.68, 0.08, abs(d.y + 0.12));
    col += vec3(1.55, 1.42, 2.15) * leftRim;

    // Sharp midnight-indigo cut band for high-contrast metallic chrome creases
    float darkCut = smoothstep(0.14, 0.02, abs(d.y - 0.28 - d.x * 0.22));
    col *= (1.0 - darkCut * 0.86);

    // Razor-sharp key highlight
    float keySpot = smoothstep(0.84, 0.98, dot(d, normalize(vec3(-0.34, 0.54, 0.77))));
    col += vec3(3.65, 3.60, 3.95) * keySpot;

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
    // Single studio reflection sample + analytic bevel dispersion (3x faster fragment shader)
    vec3 env = sampleChromeStudio(refl);
    float disp = (1.0 - ndotv) * 0.12;
    vec3 chrome = vec3(env.r * (1.0 + disp), env.g, env.b * (1.0 + disp * 1.15));

    // Classic Y2K beveled-chrome edge gleam: bright silver-lavender rim along the curved bevel
    float bevelRim = pow(1.0 - ndotv, 2.2);
    chrome = mix(chrome * 0.82, chrome * 1.28 + vec3(0.85, 0.81, 1.04) * 0.85, bevelRim * 0.78);

    vec3 col = acesToneMap(chrome * 0.96);
    col = pow(col, vec3(1.0 / 2.2));

    // Tactile analog film grain strictly on the chrome star surface
    float g1 = hash12(gl_FragCoord.xy + floor(uTime * 12.0) * 0.17);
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

let cachedStarGeos = null
function getStarGeometries() {
    if (!cachedStarGeos) {
        cachedStarGeos = {
            bigGeo: createBeveledStarGeometry({
                rx: 1.48,
                ry: 2.35,
                pinch: 0.105,
                skew: 0.28,
                thickness: 0.22,
            }),
            smallGeo: createBeveledStarGeometry({
                rx: 1.55,
                ry: 2.2,
                pinch: 0.115,
                skew: -0.22,
                thickness: 0.22,
            }),
        }
    }
    return cachedStarGeos
}

export default function Hero3DChromeStar({ paused = false, pointerRef = null, label }) {
    const containerRef = useRef(null)
    const pausedRef = useRef(paused)
    const revealHiddenRef = useRef(false)
    const wakeRef = useRef(null)
    const [webglReady] = useState(supportsWebGL)

    useEffect(() => {
        pausedRef.current = paused
        if (!paused && !revealHiddenRef.current && wakeRef.current) {
            wakeRef.current()
        }
    }, [paused])

    useEffect(() => {
        if (!webglReady) return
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
        const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 50)

        const uniforms = {
            uTime: { value: 0.0 },
        }

        const material = new THREE.ShaderMaterial({
            vertexShader: CHROME_VERTEX_SHADER,
            fragmentShader: CHROME_FRAGMENT_SHADER,
            uniforms,
            side: THREE.DoubleSide,
        })

        // Shared module-cached star geometries (built once, zero StrictMode double-compute)
        const { bigGeo, smallGeo } = getStarGeometries()

        const bigStar = new THREE.Mesh(bigGeo, material)
        const smallStar = new THREE.Mesh(smallGeo, material)
        scene.add(bigStar, smallStar)

        const layout = {
            halfW: 6,
            bigEnd: new THREE.Vector3(3.6, 1.4, 0),
            smallEnd: new THREE.Vector3(-3.4, -1.3, -0.2),
            bigScale: 0.76,
            smallScale: 0.42,
        }

        const updateLayout = () => {
            const width = Math.max(container.clientWidth, 1)
            const height = Math.max(container.clientHeight, 1)
            const aspect = width / height

            camera.aspect = aspect
            camera.position.z = aspect < 0.9 ? 13.4 : aspect < 1.35 ? 11.4 : 10.6
            camera.updateProjectionMatrix()

            // Exact same desktop positions; on narrow portrait phones clamp cleanly inside the viewport so tips never clip
            const halfVisibleW = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z * aspect
            const halfVisibleH = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z

            const isNarrowPortrait = aspect < 0.72
            const scaleMult = isNarrowPortrait ? 0.52 : aspect < 0.9 ? 0.62 : aspect < 1.35 ? 0.78 : 0.9
            const bigScale = 0.84 * scaleMult
            const smallScale = 0.46 * scaleMult

            // Big star half-extents (rx=1.52, ry=2.42) so its outer tips always stay clear of viewport borders
            const maxSafeX = Math.max(0.75, halfVisibleW - 1.62 * bigScale - 0.16)
            const maxSafeY = Math.max(1.1, halfVisibleH - 2.48 * bigScale - 0.25)

            const spreadX = Math.min(halfVisibleW * 0.68, aspect < 0.9 ? 2.55 : 4.75, maxSafeX)
            const spreadY = Math.min(halfVisibleH * (isNarrowPortrait ? 0.48 : 0.44), aspect < 0.9 ? 2.35 : 1.55, maxSafeY)

            layout.halfW = halfVisibleW
            layout.bigEnd.set(spreadX, spreadY, 0.0)
            layout.smallEnd.set(-spreadX * 0.96, -spreadY * (isNarrowPortrait ? 0.86 : 0.92), -0.2)
            layout.bigScale = bigScale
            layout.smallScale = smallScale

            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25))
            renderer.setSize(width, height, false)
        }

        const quadBezier = (out, p0x, p0y, p0z, p1x, p1y, p1z, end, u) => {
            const inv = 1 - u
            const a = inv * inv
            const b = 2 * inv * u
            const c = u * u
            out.set(
                a * p0x + b * p1x + c * end.x,
                a * p0y + b * p1y + c * end.y,
                a * p0z + b * p1z + c * end.z
            )
        }

        let pxSmooth = 0
        let pySmooth = 0

        const applyPose = (t) => {
            // Smooth quartic ease-out fly-in from off-screen left & right curving into exact final positions
            const bigRaw = pausedRef.current ? 1 : Math.min(Math.max(t / 1.32, 0), 1)
            const smallRaw = pausedRef.current ? 1 : Math.min(Math.max((t - 0.08) / 1.26, 0), 1)

            const bigU = 1 - Math.pow(1 - bigRaw, 4)
            const smallU = 1 - Math.pow(1 - smallRaw, 4)
            const bigRem = 1 - bigU
            const smallRem = 1 - smallU

            // Upper-right star (closer foreground plane): stronger parallax shift & slight 3D look-tilt
            quadBezier(
                bigStar.position,
                layout.halfW + 2.8,
                layout.bigEnd.y + 0.85,
                -1.6,
                layout.bigEnd.x + 2.35,
                layout.bigEnd.y - 2.35,
                0.5,
                layout.bigEnd,
                bigU
            )
            bigStar.position.x += pxSmooth * 0.46
            bigStar.position.y -= pySmooth * 0.30
            bigStar.scale.setScalar(layout.bigScale * (0.76 + 0.24 * bigU))

            // Lower-left star (deeper midground plane): distinct subtler depth parallax
            quadBezier(
                smallStar.position,
                -layout.halfW - 2.6,
                layout.smallEnd.y - 0.1,
                -1.4,
                layout.smallEnd.x - 1.35,
                layout.smallEnd.y - 1.95,
                0.4,
                layout.smallEnd,
                smallU
            )
            smallStar.position.x -= pxSmooth * 0.26
            smallStar.position.y += pySmooth * 0.18
            smallStar.scale.setScalar(layout.smallScale * (0.74 + 0.26 * smallU))

            // Subtle banking tilt during fly-in + differentiated mouse tilt
            bigStar.rotation.set(
                0.18 + Math.cos(t * 0.56) * 0.08 + bigRem * 0.32 + pySmooth * 0.11,
                -0.28 + Math.sin(t * 0.66) * 0.14 - bigRem * 0.95 + pxSmooth * 0.15,
                -0.14 + Math.sin(t * 0.48) * 0.04 + bigRem * 0.48
            )
            smallStar.rotation.set(
                -0.16 + Math.sin(t * 0.52) * 0.08 - smallRem * 0.28 - pySmooth * 0.08,
                0.34 + Math.cos(t * 0.62) * 0.15 + smallRem * 0.9 - pxSmooth * 0.11,
                0.22 + Math.cos(t * 0.44) * 0.045 - smallRem * 0.46
            )
        }

        updateLayout()
        applyPose(0.0)
        renderer.domElement.className = 'block h-full w-full'
        container.appendChild(renderer.domElement)

        let rafId = 0
        let inView = true
        let elapsed = 0.0
        let lastTime = performance.now()
        let lastRender = 0

        renderer.render(scene, camera)

        const isEffectivelyPaused = () =>
            pausedRef.current || revealHiddenRef.current || document.hidden

        const tick = (now) => {
            rafId = 0
            if (!inView || isEffectivelyPaused()) return

            const ptr = pointerRef?.current
            const targetPx = ptr ? ptr.nx : 0
            const targetPy = ptr ? ptr.ny : 0
            const parallaxSettling = Math.hypot(targetPx - pxSmooth, targetPy - pySmooth) > 0.004

            // Smooth 60fps during 1.45s fly-in or mouse parallax motion, then gentle 24fps ambient rocking
            if (elapsed > 1.45 && !parallaxSettling && now - lastRender < 40) {
                rafId = requestAnimationFrame(tick)
                return
            }

            const dt = Math.min((now - lastTime) / 1000, 0.05)
            lastTime = now
            lastRender = now
            elapsed += dt
            uniforms.uTime.value = elapsed

            const follow = 1 - Math.exp(-6.5 * dt)
            pxSmooth += (targetPx - pxSmooth) * follow
            pySmooth += (targetPy - pySmooth) * follow

            applyPose(elapsed)
            renderer.render(scene, camera)
            rafId = requestAnimationFrame(tick)
        }

        const startLoop = () => {
            if (!rafId && inView && !isEffectivelyPaused()) {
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

        const onRevealExpanded = (e) => {
            revealHiddenRef.current = Boolean(e.detail?.expanded)
            if (revealHiddenRef.current) {
                stopLoop()
            } else {
                startLoop()
            }
        }
        const onVisibility = () => {
            if (document.hidden) {
                stopLoop()
            } else {
                startLoop()
            }
        }
        window.addEventListener('hero-reveal-expanded', onRevealExpanded)
        document.addEventListener('visibilitychange', onVisibility)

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
            updateLayout()
            applyPose(elapsed)
            renderer.render(scene, camera)
        })
        ro.observe(container)

        startLoop()

        return () => {
            stopLoop()
            window.removeEventListener('hero-reveal-expanded', onRevealExpanded)
            document.removeEventListener('visibilitychange', onVisibility)
            io.disconnect()
            ro.disconnect()
            material.dispose()
            renderer.dispose()
            if (renderer.domElement.parentNode === container) {
                container.removeChild(renderer.domElement)
            }
        }
    }, [webglReady, pointerRef])

    if (!webglReady) return null

    return (
        <div
            ref={containerRef}
            role="img"
            aria-label={label}
            className="pointer-events-none absolute inset-0 overflow-hidden"
        />
    )
}
