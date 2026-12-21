import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'

const CARD_ASPECT = 1.58

function evalOpticalFlare(ndcX, curveBoost, lensStrength = 1) {
    const ax = Math.abs(ndcX)
    const curveMult = lensStrength * (1.0 + curveBoost * 0.55)
    return 1.0 + (0.08 * ax * ax + 0.24 * Math.pow(ax, 4) + 0.14 * Math.pow(ax, 6)) * curveMult
}

const LENS_VERTEX_SHADER = /* glsl */ `
uniform float uCardX;
uniform float uCardW;
uniform float uCardH;
uniform float uFlyScale;
uniform float uCurveBoost;
uniform float uLensStrength;
uniform vec2 uParallax;

varying vec2 vUv;
varying float vNdcX;

void main() {
    vUv = uv;

    // Position in normalized viewport space: X in [-1, 1], Y in [-1, 1]
    // Subtle mouse parallax applies strictly to the project cards themselves
    float localX = position.x * uCardW;
    float localY = position.y * uCardH;
    float ndcX = (uCardX + localX) * uFlyScale + uParallax.x;
    float ndcY = localY * uFlyScale + uParallax.y;

    // Gentle concave panoramic optical curvature (readable on both desktop & portrait mobile)
    float ax = abs(ndcX);
    float curveMult = uLensStrength * (1.0 + uCurveBoost * 0.55);
    float flare = 1.0 + (0.08 * ax * ax + 0.24 * pow(ax, 4.0) + 0.14 * pow(ax, 6.0)) * curveMult;

    float outX = ndcX;
    float outY = ndcY * flare;

    vNdcX = outX;
    gl_Position = vec4(outX, outY, 0.0, 1.0);
}
`

const LENS_FRAGMENT_SHADER = /* glsl */ `
precision highp float;

uniform sampler2D uMap;
uniform float uImageAspect;
uniform float uCardAspect;
uniform float uHover;
uniform float uVelocity;
uniform float uEnterBlur;
uniform float uEnterAlpha;
uniform float uLensStrength;
uniform vec2 uParallax;

varying vec2 vUv;
varying float vNdcX;

vec2 coverUv(vec2 uv, float imgAspect, float boxAspect) {
    vec2 s = vec2(1.0);
    if (imgAspect > boxAspect) {
        s.x = boxAspect / max(imgAspect, 0.001);
    } else {
        s.y = imgAspect / max(boxAspect, 0.001);
    }
    return (uv - 0.5) * s + 0.5;
}

vec3 sampleChromatic(vec2 uv, float ca) {
    float r = texture2D(uMap, clamp(uv + vec2(ca, 0.0), 0.001, 0.999)).r;
    float g = texture2D(uMap, clamp(uv, 0.001, 0.999)).g;
    float b = texture2D(uMap, clamp(uv - vec2(ca, 0.0), 0.001, 0.999)).b;
    return vec3(r, g, b);
}

void main() {
    // Subtle internal window depth parallax inside each card frame
    vec2 parUv = vUv - vec2(uParallax.x * 0.14, uParallax.y * 0.12);
    vec2 uv = coverUv(parUv, uImageAspect, uCardAspect);
    float ax = abs(vNdcX);

    // Subtle cinema-lens RGB dispersion strictly near outer lens edges + short fly-in defocus
    float ca = (0.0005 + 0.009 * pow(clamp(ax, 0.0, 1.15), 2.8)) * uLensStrength
        + min(abs(uVelocity), 2.0) * 0.001
        + uEnterBlur * 0.012;

    float edgeBlur = 0.005 * uLensStrength * pow(clamp((ax - 0.62) / 0.38, 0.0, 1.0), 1.9);
    float totalBlur = edgeBlur + uEnterBlur * 0.024;

    vec3 col = sampleChromatic(uv, ca);
    if (totalBlur > 0.0005) {
        float d = totalBlur * 0.7071;
        vec3 acc = col * 0.24;
        acc += sampleChromatic(uv + vec2(totalBlur, 0.0), ca) * 0.11;
        acc += sampleChromatic(uv - vec2(totalBlur, 0.0), ca) * 0.11;
        acc += sampleChromatic(uv + vec2(0.0, totalBlur * 0.85), ca) * 0.11;
        acc += sampleChromatic(uv - vec2(0.0, totalBlur * 0.85), ca) * 0.11;
        acc += sampleChromatic(uv + vec2(d, d * 0.85), ca) * 0.08;
        acc += sampleChromatic(uv + vec2(-d, d * 0.85), ca) * 0.08;
        acc += sampleChromatic(uv + vec2(d, -d * 0.85), ca) * 0.08;
        acc += sampleChromatic(uv + vec2(-d, -d * 0.85), ca) * 0.08;
        col = acc;
    }

    // Subtle hover lift + gentle optical vignette keeping flanking cards crisp and readable
    float vignette = 1.0 - (0.36 * uLensStrength + 0.10) * smoothstep(0.68, 1.08, ax);
    col *= (1.0 + uHover * 0.07) * vignette;

    gl_FragColor = vec4(col, uEnterAlpha);
    #include <colorspace_fragment>
}
`

function LensCard({
    slotIndex,
    totalSlots,
    project,
    scrollStateRef,
    animStateRef,
    layoutRef,
    parallaxStateRef,
    hoveredSlotRef,
}) {
    const meshRef = useRef(null)
    const hoverValRef = useRef(0)

    const geometry = useMemo(() => new THREE.PlaneGeometry(1, 1, 36, 20), [])

    const textureData = useMemo(() => {
        const aspectRef = { value: CARD_ASPECT }
        const loader = new THREE.TextureLoader()
        const tex = loader.load(project.image, (loaded) => {
            if (loaded.image?.width && loaded.image?.height) {
                aspectRef.value = loaded.image.width / loaded.image.height
            }
        })
        tex.colorSpace = THREE.SRGBColorSpace
        tex.minFilter = THREE.LinearMipmapLinearFilter
        tex.magFilter = THREE.LinearFilter
        tex.anisotropy = 4
        return { tex, aspectRef }
    }, [project.image])

    const material = useMemo(() => {
        return new THREE.ShaderMaterial({
            uniforms: {
                uMap: { value: textureData.tex },
                uImageAspect: { value: CARD_ASPECT },
                uCardAspect: { value: CARD_ASPECT },
                uCardX: { value: 0 },
                uCardW: { value: 0.45 },
                uCardH: { value: 0.45 },
                uVelocity: { value: 0 },
                uFlyScale: { value: 1 },
                uCurveBoost: { value: 0 },
                uEnterBlur: { value: 0 },
                uEnterAlpha: { value: 1 },
                uHover: { value: 0 },
                uLensStrength: { value: 1 },
                uParallax: { value: new THREE.Vector2(0, 0) },
            },
            vertexShader: LENS_VERTEX_SHADER,
            fragmentShader: LENS_FRAGMENT_SHADER,
            transparent: true,
            depthTest: false,
            depthWrite: false,
        })
    }, [textureData.tex])

    useEffect(() => {
        return () => {
            geometry.dispose()
            material.dispose()
            textureData.tex.dispose()
        }
    }, [geometry, material, textureData.tex])

    useFrame((_, delta) => {
        const mesh = meshRef.current
        if (!mesh) return
        const mat = mesh.material
        const dt = Math.min(delta, 0.05)

        const { cardW, cardH, step, lensStrength } = layoutRef.current
        const totalSpan = totalSlots * step
        const anim = animStateRef.current
        const par = parallaxStateRef.current

        let rawX = slotIndex * step - (scrollStateRef.current.pos + anim.slideOffset) * step
        rawX = ((((rawX + totalSpan * 0.5) % totalSpan) + totalSpan) % totalSpan) - totalSpan * 0.5

        const isHovered = hoveredSlotRef.current === slotIndex ? 1 : 0
        hoverValRef.current += (isHovered - hoverValRef.current) * Math.min(1, dt * 10)

        mat.uniforms.uCardX.value = rawX
        mat.uniforms.uCardW.value = cardW
        mat.uniforms.uCardH.value = cardH
        mat.uniforms.uCardAspect.value = CARD_ASPECT
        mat.uniforms.uImageAspect.value = textureData.aspectRef.value
        mat.uniforms.uVelocity.value = scrollStateRef.current.vel
        mat.uniforms.uFlyScale.value = anim.flyScale
        mat.uniforms.uCurveBoost.value = anim.curveBoost
        mat.uniforms.uEnterBlur.value = anim.enterBlur
        mat.uniforms.uEnterAlpha.value = anim.enterAlpha
        mat.uniforms.uHover.value = hoverValRef.current
        mat.uniforms.uLensStrength.value = lensStrength
        mat.uniforms.uParallax.value.set(par.curX, par.curY)
    })

    return <mesh ref={meshRef} geometry={geometry} material={material} frustumCulled={false} />
}

function LensScene({
    slots,
    scrollStateRef,
    animStateRef,
    layoutRef,
    parallaxStateRef,
    enterTrigger,
    hoveredSlotRef,
    onCenterIndexChange,
    reducedMotion,
}) {
    const { size } = useThree()
    const lastReportedIdxRef = useRef(-1)
    const lastTriggerRef = useRef(-1)

    useFrame((_, delta) => {
        const dt = Math.min(delta, 0.05)
        const aspect = Math.max(size.width / Math.max(size.height, 1), 0.6)

        // Responsive sizing + gentler fisheye on narrow portrait screens so every project stays clear & readable
        const cardW = aspect < 0.85 ? 1.32 : aspect < 1.25 ? 0.64 : 0.455
        const cardH = Math.min(0.86, (cardW * aspect) / CARD_ASPECT)
        const gap = aspect < 0.85 ? 0.09 : 0.038
        const lensStrength = aspect < 0.85 ? 0.42 : aspect < 1.15 ? 0.72 : 1.0
        layoutRef.current.cardW = cardW
        layoutRef.current.cardH = cardH
        layoutRef.current.step = cardW + gap
        layoutRef.current.lensStrength = lensStrength

        // Smooth mouse parallax strictly on the project cards
        const par = parallaxStateRef.current
        const parFollow = 1 - Math.exp(-5.8 * dt)
        const targetParX = reducedMotion ? 0 : par.targetX
        const targetParY = reducedMotion ? 0 : par.targetY
        par.curX += (targetParX - par.curX) * parFollow
        par.curY += (targetParY - par.curY) * parFollow

        // Self-completing ease-out fly-in from behind the camera (brief 120ms beat so Hero zooms out first)
        const anim = animStateRef.current
        if (enterTrigger !== lastTriggerRef.current) {
            lastTriggerRef.current = enterTrigger
            if (reducedMotion || enterTrigger <= 0) {
                anim.elapsed = anim.duration
            } else {
                anim.elapsed = -0.12
            }
        }

        if (anim.elapsed < 0) {
            anim.elapsed += dt
            anim.flyScale = 2.45
            anim.enterAlpha = 0
            anim.enterBlur = 0.8
            anim.curveBoost = 1
            anim.slideOffset = -0.58
        } else if (anim.elapsed < anim.duration) {
            anim.elapsed = Math.min(anim.duration, anim.elapsed + dt)
            const u = anim.elapsed / anim.duration
            const easeOut = 1 - Math.pow(1 - u, 4)
            const rem = 1 - easeOut

            anim.flyScale = THREE.MathUtils.lerp(2.45, 1.0, easeOut)
            anim.enterAlpha = Math.min(1.0, u / 0.16)
            anim.enterBlur = rem * Math.min(1.0, u * 6.5)
            anim.curveBoost = rem
            anim.slideOffset = -0.58 * rem
        } else {
            anim.flyScale = 1
            anim.enterAlpha = 1
            anim.enterBlur = 0
            anim.curveBoost = 0
            anim.slideOffset = 0
        }

        const st = scrollStateRef.current
        const prevPos = st.pos
        if (!st.dragging) {
            const nowMs = performance.now()
            if (st.snapAfter > 0 && nowMs >= st.snapAfter) {
                st.targetPos = Math.round(st.targetPos)
                st.snapAfter = 0
            }
            const follow = 1 - Math.exp(-6.2 * dt)
            st.pos += (st.targetPos - st.pos) * follow
            if (Math.abs(st.targetPos - st.pos) < 0.0004) {
                st.pos = st.targetPos
            }
        }
        st.vel = THREE.MathUtils.lerp(st.vel, (st.pos - prevPos) / Math.max(dt, 0.008), Math.min(1, dt * 10))

        const count = slots.length
        if (count > 0) {
            const centered = ((Math.round(st.pos) % count) + count) % count
            if (centered !== lastReportedIdxRef.current) {
                lastReportedIdxRef.current = centered
                onCenterIndexChange(centered)
            }
        }
    })

    return (
        <>
            {slots.map((project, idx) => (
                <LensCard
                    key={`${project.id}-${idx}`}
                    slotIndex={idx}
                    totalSlots={slots.length}
                    project={project}
                    scrollStateRef={scrollStateRef}
                    animStateRef={animStateRef}
                    layoutRef={layoutRef}
                    parallaxStateRef={parallaxStateRef}
                    hoveredSlotRef={hoveredSlotRef}
                />
            ))}
        </>
    )
}

export default function ProjectLensCarousel({
    projects,
    active = true,
    enterTrigger = 0,
    wheelLockUntilRef = null,
    reducedMotion = false,
    onActiveProjectChange,
    onSelectProject,
}) {
    const containerRef = useRef(null)
    const [mounted, setMounted] = useState(false)
    const [inView, setInView] = useState(true)
    const [hoveredSlot, setHoveredSlot] = useState(null)
    const [isDragging, setIsDragging] = useState(false)
    const hoveredSlotRef = useRef(null)

    const layoutRef = useRef({ cardW: 0.455, cardH: 0.46, step: 0.493, lensStrength: 1.0 })
    const animStateRef = useRef({
        elapsed: 10,
        duration: 1.05,
        flyScale: 1,
        enterBlur: 0,
        enterAlpha: 1,
        curveBoost: 0,
        slideOffset: 0,
    })
    const parallaxStateRef = useRef({
        targetX: 0,
        targetY: 0,
        curX: 0,
        curY: 0,
    })
    const scrollStateRef = useRef({
        pos: 0,
        targetPos: 0,
        vel: 0,
        snapAfter: 0,
        dragging: false,
    })
    const dragMetaRef = useRef({
        active: false,
        startX: 0,
        lastX: 0,
        totalMoved: 0,
        pointerId: null,
    })

    // Ensure at least 7 virtual slots so the panoramic curved strip wraps seamlessly edge-to-edge
    const slots = useMemo(() => {
        if (!projects.length) return []
        const out = []
        const minSlots = Math.max(7, projects.length)
        while (out.length < minSlots) {
            for (const p of projects) {
                out.push(p)
                if (out.length >= minSlots && out.length % projects.length === 0) break
            }
        }
        return out
    }, [projects])

    // Exact analytical screen-space NDC hit-test matching the vertex shader pixel-for-pixel!
    const pickSlotAtClientPoint = useCallback(
        (clientX, clientY) => {
            const el = containerRef.current
            if (!el || !slots.length) return null
            const rect = el.getBoundingClientRect()
            if (!rect.width || !rect.height) return null

            const mx = ((clientX - rect.left) / rect.width) * 2 - 1
            const my = -(((clientY - rect.top) / rect.height) * 2 - 1)

            const { cardW, cardH, step, lensStrength } = layoutRef.current
            const totalSlots = slots.length
            const totalSpan = totalSlots * step
            const anim = animStateRef.current
            const par = parallaxStateRef.current
            const fly = anim.flyScale

            const flare = evalOpticalFlare(mx, anim.curveBoost, lensStrength)
            const halfW = cardW * fly * 0.5
            const halfH = cardH * fly * 0.5 * flare
            const centerY = par.curY * flare

            if (Math.abs(my - centerY) > halfH) return null

            let bestSlot = null
            let bestDist = Infinity
            for (let i = 0; i < totalSlots; i++) {
                let rawX = i * step - (scrollStateRef.current.pos + anim.slideOffset) * step
                rawX = ((((rawX + totalSpan * 0.5) % totalSpan) + totalSpan) % totalSpan) - totalSpan * 0.5
                const cx = rawX * fly + par.curX
                const dist = Math.abs(mx - cx)
                if (dist <= halfW && dist < bestDist) {
                    bestDist = dist
                    bestSlot = i
                }
            }
            return bestSlot
        },
        [slots]
    )

    // Reset position cleanly if projects list changes
    useEffect(() => {
        scrollStateRef.current.pos = 0
        scrollStateRef.current.targetPos = 0
        scrollStateRef.current.vel = 0
        scrollStateRef.current.snapAfter = 0
        if (projects[0] && onActiveProjectChange) {
            onActiveProjectChange(projects[0])
        }
    }, [projects, onActiveProjectChange])

    // Idle pre-mount so scrolling from Hero -> Panoramic Lens has zero shader compilation hitch
    useEffect(() => {
        const idleCb = window.requestIdleCallback || ((fn) => window.setTimeout(fn, 350))
        const cancelIdle = window.cancelIdleCallback || window.clearTimeout
        const idleId = idleCb(() => setMounted(true))

        const el = containerRef.current
        if (!el) return () => cancelIdle(idleId)

        const visObserver = new IntersectionObserver(
            ([entry]) => setInView(entry.isIntersecting),
            { threshold: 0.01 }
        )
        visObserver.observe(el)

        return () => {
            cancelIdle(idleId)
            visObserver.disconnect()
        }
    }, [])

    // Keyboard Left/Right navigation when the lens stage is active
    useEffect(() => {
        if (!active) return
        const onKeyDown = (e) => {
            if (e.key === 'ArrowRight') {
                scrollStateRef.current.targetPos = Math.round(scrollStateRef.current.targetPos) + 1
                scrollStateRef.current.snapAfter = 0
            } else if (e.key === 'ArrowLeft') {
                scrollStateRef.current.targetPos = Math.round(scrollStateRef.current.targetPos) - 1
                scrollStateRef.current.snapAfter = 0
            }
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [active])

    // Prevent native downward page scroll on mobile while browsing Projects at top of page (matches PC wheel lock!)
    useEffect(() => {
        if (!active) return
        const onTouchMove = (e) => {
            if (window.scrollY > 4) return
            const target = e.target
            if (target instanceof Element && target.closest('[role="dialog"]')) return
            e.preventDefault()
        }
        window.addEventListener('touchmove', onTouchMove, { passive: false })
        return () => window.removeEventListener('touchmove', onTouchMove)
    }, [active])

    // Calm, silky-damped scrollwheel gliding through the curved projects
    useEffect(() => {
        if (!active) return
        const onWheel = (e) => {
            if (window.scrollY > 4) return
            e.preventDefault()

            if (wheelLockUntilRef && performance.now() < wheelLockUntilRef.current) return

            let rawDelta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
            if (e.deltaMode === 1) rawDelta *= 28
            else if (e.deltaMode === 2) rawDelta *= 400
            if (Math.abs(rawDelta) < 0.5) return

            const clamped = Math.max(-160, Math.min(160, rawDelta))
            scrollStateRef.current.targetPos += clamped * 0.0028
            scrollStateRef.current.snapAfter = performance.now() + 260
        }
        window.addEventListener('wheel', onWheel, { passive: false })
        return () => window.removeEventListener('wheel', onWheel)
    }, [active, wheelLockUntilRef])

    const updateParallaxFromPointer = (clientX, clientY) => {
        const el = containerRef.current
        if (!el) return
        const rect = el.getBoundingClientRect()
        if (!rect.width || !rect.height) return
        const nx = Math.max(-1, Math.min(1, ((clientX - rect.left) / rect.width - 0.5) * 2))
        const ny = Math.max(-1, Math.min(1, ((clientY - rect.top) / rect.height - 0.5) * 2))
        // Subtle parallax strictly on the floating project cards
        parallaxStateRef.current.targetX = nx * 0.038
        parallaxStateRef.current.targetY = -ny * 0.052
    }

    const handlePointerDown = (e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return
        dragMetaRef.current = {
            active: true,
            startX: e.clientX,
            lastX: e.clientX,
            totalMoved: 0,
            pointerId: e.pointerId,
        }
        scrollStateRef.current.dragging = true
        scrollStateRef.current.targetPos = scrollStateRef.current.pos
        scrollStateRef.current.snapAfter = 0
        setIsDragging(true)
    }

    const handlePointerMove = (e) => {
        if (e.pointerType !== 'touch') {
            updateParallaxFromPointer(e.clientX, e.clientY)
        }

        const drag = dragMetaRef.current
        if (drag.active) {
            const dx = e.clientX - drag.lastX
            drag.lastX = e.clientX
            drag.totalMoved += Math.abs(dx)

            const w = containerRef.current?.clientWidth || 1200
            const cardPx = Math.max(w * 0.27, 240)
            const deltaUnits = -dx / cardPx
            scrollStateRef.current.pos += deltaUnits
            scrollStateRef.current.targetPos = scrollStateRef.current.pos
            return
        }

        const hit = pickSlotAtClientPoint(e.clientX, e.clientY)
        if (hoveredSlotRef.current !== hit) {
            hoveredSlotRef.current = hit
            setHoveredSlot(hit)
        }
    }

    const handlePointerUp = (e) => {
        const drag = dragMetaRef.current
        if (!drag.active) return
        const moved = drag.totalMoved
        drag.active = false
        scrollStateRef.current.dragging = false
        setIsDragging(false)

        if (moved <= 8) {
            // Exact analytical hit-test opens the EXACT clicked project card (never mismatched!)
            const hit = pickSlotAtClientPoint(e.clientX, e.clientY)
            if (hit !== null && slots[hit]) {
                onSelectProject(slots[hit])
            }
            return
        }

        scrollStateRef.current.targetPos = Math.round(
            scrollStateRef.current.pos + scrollStateRef.current.vel * 0.14
        )
        scrollStateRef.current.snapAfter = 0
    }

    const handlePointerLeave = () => {
        parallaxStateRef.current.targetX = 0
        parallaxStateRef.current.targetY = 0
        if (hoveredSlotRef.current !== null) {
            hoveredSlotRef.current = null
            setHoveredSlot(null)
        }
        if (dragMetaRef.current.active) {
            dragMetaRef.current.active = false
            scrollStateRef.current.dragging = false
            scrollStateRef.current.targetPos = Math.round(scrollStateRef.current.pos)
            scrollStateRef.current.snapAfter = 0
            setIsDragging(false)
        }
    }

    const handleCenterIndexChange = useCallback(
        (slotIdx) => {
            const proj = slots[slotIdx]
            if (proj && onActiveProjectChange) {
                onActiveProjectChange(proj)
            }
        },
        [slots, onActiveProjectChange]
    )

    const shouldRender = active || mounted
    const shouldAnimate = active && inView

    return (
        <div
            ref={containerRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerLeave}
            onPointerLeave={handlePointerLeave}
            className={`relative h-full w-full touch-none select-none ${
                isDragging ? 'cursor-grabbing' : hoveredSlot !== null ? 'cursor-pointer' : 'cursor-grab'
            }`}
        >
            {shouldRender && (
                <Canvas
                    orthographic
                    dpr={[1, 1.5]}
                    frameloop={shouldAnimate ? 'always' : 'demand'}
                    camera={{
                        manual: true,
                        position: [0, 0, 5],
                        left: -1,
                        right: 1,
                        top: 1,
                        bottom: -1,
                        near: 0.1,
                        far: 10,
                    }}
                    gl={{
                        antialias: true,
                        alpha: true,
                        toneMapping: THREE.NoToneMapping,
                    }}
                >
                    <LensScene
                        slots={slots}
                        scrollStateRef={scrollStateRef}
                        animStateRef={animStateRef}
                        layoutRef={layoutRef}
                        parallaxStateRef={parallaxStateRef}
                        enterTrigger={enterTrigger}
                        hoveredSlotRef={hoveredSlotRef}
                        onCenterIndexChange={handleCenterIndexChange}
                        reducedMotion={reducedMotion}
                    />
                </Canvas>
            )}
        </div>
    )
}
