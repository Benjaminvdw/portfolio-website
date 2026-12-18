import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { ArrowUpRight, Pause, Play, X } from 'lucide-react'
import { projects } from '../data/projects.js'
import { useLanguage } from '../hooks/useLanguage'
import { onHoverLightMove } from '../utils/hoverLight'
import SigilLayer from './SigilLayer.jsx'
import sigilOrganic1 from '../assets/sigils/sigil-organic-1.png'

const BASE_MARQUEE_SPEED = 66 // px/s steady cruise speed after ease-out entrance
const ENTRANCE_DECAY = 2.8 // smooth ease-out deceleration from off-screen right into marquee cruise
const FLING_DECAY = 4.2 // natural exponential friction for touch swipe inertia
const MAX_FLING_SPEED = 2400 // px/s cap so fast flicks stay crisp and controllable
const SWIPE_RESUME_HOLD_MS = 850 // brief pause after swipe settles before auto-marquee glides again

function wrapScroll(value, halfWidth) {
    if (halfWidth <= 0) return 0
    return ((value % halfWidth) + halfWidth) % halfWidth
}

function MarqueeProjectCard({
    project,
    description,
    viewLive,
    closeDetailsLabel,
    isOpen,
    onToggleTouch,
    onCloseTouch,
    duplicate = false,
}) {
    const links = [
        project.url && { href: project.url, label: viewLive },
        project.github && { href: project.github, label: 'GitHub' },
    ].filter(Boolean)

    return (
        <article
            aria-hidden={duplicate || undefined}
            data-open={isOpen ? 'true' : 'false'}
            onClick={(e) => {
                if (e.target.closest('a, button')) return
                onToggleTouch(project.id)
            }}
            className="project-card surface-card relative flex min-h-[296px] w-[min(308px,80vw)] shrink-0 cursor-pointer flex-col overflow-hidden rounded-sm p-2 transition-[border-color] duration-200 ease-out hover:border-ink/20 focus-within:border-ink/20 sm:min-h-[352px] sm:w-[496px]"
        >
            {/* Resting visual state: crisp 16:9 preview + quiet footer */}
            <div className="project-card-preview flex flex-1 flex-col overflow-hidden transition-opacity duration-200 ease-out">
                <div className="aspect-video w-full flex-1 overflow-hidden rounded-sm bg-raised">
                    <img
                        src={project.image}
                        alt={duplicate ? '' : project.title}
                        loading="lazy"
                        draggable={false}
                        className="h-full w-full object-cover select-none"
                    />
                </div>
                <div className="flex items-center justify-between gap-3 px-3 pt-3 pb-2">
                    <h3 className="truncate text-base font-medium text-ink">{project.title}</h3>
                    <span className="flex shrink-0 items-center gap-2 text-muted" aria-hidden="true">
                        {project.tech.map((icon) => (
                            <svg key={icon.slug} viewBox="0 0 24 24" width={16} height={16} fill="currentColor">
                                <path d={icon.path} />
                            </svg>
                        ))}
                    </span>
                </div>
            </div>

            {/* Hover (desktop) / tap (phone) project details */}
            <div className="project-card-details absolute inset-0 flex flex-col justify-between gap-4 rounded-sm bg-card/96 p-5 max-sm:overflow-y-auto sm:p-6">
                <div>
                    <div className="flex items-start justify-between gap-4">
                        <p className="text-xl font-medium text-ink">{project.title}</p>
                        {isOpen && (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation()
                                    onCloseTouch()
                                }}
                                onMouseMove={onHoverLightMove}
                                aria-label={closeDetailsLabel}
                                tabIndex={duplicate ? -1 : 0}
                                className="surface-metal grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-sm text-secondary transition-[background-color,color,transform] duration-150 ease-out hover:text-ink active:scale-[0.98]"
                            >
                                <X size={16} strokeWidth={1.5} aria-hidden="true" />
                            </button>
                        )}
                    </div>
                    <p className="mt-3 text-sm leading-6 text-secondary">{description}</p>
                </div>

                <div className="space-y-4">
                    <ul className="flex flex-wrap gap-2">
                        {project.tech.map((icon) => (
                            <li
                                key={icon.slug}
                                className="inline-flex items-center gap-2 rounded-sm bg-raised px-3 py-1 text-xs text-ink"
                            >
                                <svg
                                    viewBox="0 0 24 24"
                                    width={14}
                                    height={14}
                                    fill="currentColor"
                                    className="shrink-0 text-secondary"
                                    aria-hidden="true"
                                >
                                    <path d={icon.path} />
                                </svg>
                                <span>{icon.title}</span>
                            </li>
                        ))}
                    </ul>

                    <div className="flex gap-6 border-t border-ink/[0.08] pt-4">
                        {links.map((link) => (
                            <a
                                key={link.href}
                                href={link.href}
                                target="_blank"
                                rel="noreferrer"
                                tabIndex={duplicate ? -1 : 0}
                                className="group/link inline-flex items-center gap-2 text-sm font-medium text-ink transition-colors duration-150 ease-out hover:text-accent"
                            >
                                <span>{link.label}</span>
                                <ArrowUpRight
                                    size={16}
                                    strokeWidth={1.5}
                                    className="text-muted transition-colors duration-150 ease-out group-hover/link:text-accent"
                                    aria-hidden="true"
                                />
                            </a>
                        ))}
                    </div>
                </div>
            </div>
        </article>
    )
}

export default function Portfolio() {
    const { t } = useLanguage()
    const reducedMotion = Boolean(useReducedMotion())
    const [paused, setPaused] = useState(false)
    const [openTouchId, setOpenTouchId] = useState(null)

    const viewportRef = useRef(null)
    const trackRef = useRef(null)
    const firstGroupRef = useRef(null)

    const hoveredRef = useRef(false)
    const focusedRef = useRef(false)
    const pausedRef = useRef(false)
    const suppressClickRef = useRef(false)
    const swipeHandlersRef = useRef(null)

    useEffect(() => {
        pausedRef.current = paused || Boolean(openTouchId)
    }, [paused, openTouchId])

    useEffect(() => {
        if (!openTouchId) return
        const onKeyDown = (e) => {
            if (e.key === 'Escape') setOpenTouchId(null)
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [openTouchId])

    // Unified compositor loop: cards glide in from the right on scroll with smooth ease-out,
    // blend into the continuous leftward marquee, and support 1:1 touch swiping with momentum on phones.
    useEffect(() => {
        if (reducedMotion) return
        const viewport = viewportRef.current
        const track = trackRef.current
        const firstGroup = firstGroupRef.current
        if (!viewport || !track || !firstGroup) return

        let halfWidth = firstGroup.getBoundingClientRect().width || 1
        let scrollX = 0
        let entranceOffset = (viewport.clientWidth || window.innerWidth) + 48
        let hasEntered = false
        let inView = false
        let currentCruiseSpeed = BASE_MARQUEE_SPEED
        let flingVelocity = 0 // px/s (+ = moving track right, - = moving track left)
        let holdUntil = 0
        let rafId = 0
        let lastTime = performance.now()
        let clearSuppressTimer = 0

        const drag = {
            pointerId: null,
            startX: 0,
            startY: 0,
            lastX: 0,
            lastTime: 0,
            velocity: 0,
            mode: 'idle', // idle | pending | horizontal | vertical
        }

        // Stage cards completely outside the right edge of the screen at full opacity
        track.style.transform = `translate3d(${entranceOffset}px, 0, 0)`

        const renderTrack = () => {
            const x = entranceOffset - scrollX
            track.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`
        }

        const tick = (now) => {
            rafId = 0
            if (!inView) return

            const dt = Math.min((now - lastTime) / 1000, 0.05)
            lastTime = now

            const isDragging = drag.mode === 'horizontal'

            // 1. Exponential ease-out entrance from right -> 0, seamlessly feeding into steady marquee motion
            if (hasEntered && !isDragging && entranceOffset > 0.25) {
                entranceOffset *= Math.exp(-ENTRANCE_DECAY * dt)
                if (entranceOffset <= 0.25) entranceOffset = 0
            }

            // 2. Touch flick inertia: coast smoothly in either direction with seamless infinite wrap
            if (!isDragging && Math.abs(flingVelocity) > 4) {
                let delta = flingVelocity * dt
                if (entranceOffset > 0) {
                    const nextEnt = Math.max(0, entranceOffset + delta)
                    delta -= nextEnt - entranceOffset
                    entranceOffset = nextEnt
                }
                scrollX = wrapScroll(scrollX - delta, halfWidth)
                flingVelocity *= Math.exp(-FLING_DECAY * dt)
                if (Math.abs(flingVelocity) <= 4) {
                    flingVelocity = 0
                    holdUntil = now + SWIPE_RESUME_HOLD_MS
                }
            }

            // 3. Smoothly decelerate/accelerate marquee cruise speed on hover, focus, drag, fling, or Pause toggle
            const isFlinging = Math.abs(flingVelocity) > 0
            const inSwipeHold = now < holdUntil
            const shouldHold =
                pausedRef.current ||
                hoveredRef.current ||
                focusedRef.current ||
                isDragging ||
                isFlinging ||
                inSwipeHold
            const targetSpeed = shouldHold ? 0 : BASE_MARQUEE_SPEED
            currentCruiseSpeed += (targetSpeed - currentCruiseSpeed) * (1 - Math.exp(-9.5 * dt))

            if (hasEntered && !isDragging) {
                scrollX = wrapScroll(scrollX + currentCruiseSpeed * dt, halfWidth)
            }

            renderTrack()

            // Keep looping while actively entering, flinging, waiting out post-swipe hold, cruising, or easing to a stop
            if (
                entranceOffset > 0 ||
                isDragging ||
                isFlinging ||
                inSwipeHold ||
                currentCruiseSpeed > 0.1 ||
                !shouldHold
            ) {
                rafId = requestAnimationFrame(tick)
            }
        }

        const startLoop = () => {
            if (!rafId && inView && hasEntered) {
                lastTime = performance.now()
                rafId = requestAnimationFrame(tick)
            }
        }

        const finishDrag = (e, cancelled = false) => {
            if (drag.pointerId !== e.pointerId) return
            const wasHorizontal = drag.mode === 'horizontal'
            if (wasHorizontal && viewport.hasPointerCapture?.(e.pointerId)) {
                try {
                    viewport.releasePointerCapture(e.pointerId)
                } catch {
                    // ignore if capture was already released
                }
            }

            const now = performance.now()
            drag.pointerId = null
            drag.mode = 'idle'

            if (wasHorizontal) {
                const stale = now - drag.lastTime > 90
                const releaseVel = cancelled || stale ? 0 : drag.velocity
                flingVelocity = Math.max(-MAX_FLING_SPEED, Math.min(MAX_FLING_SPEED, releaseVel))
                if (Math.abs(flingVelocity) <= 4) {
                    flingVelocity = 0
                    holdUntil = now + SWIPE_RESUME_HOLD_MS
                }
                startLoop()
                window.clearTimeout(clearSuppressTimer)
                clearSuppressTimer = window.setTimeout(() => {
                    suppressClickRef.current = false
                }, 260)
            }
        }

        swipeHandlersRef.current = {
            onPointerDown: (e) => {
                if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return
                drag.pointerId = e.pointerId
                drag.startX = e.clientX
                drag.startY = e.clientY
                drag.lastX = e.clientX
                drag.lastTime = performance.now()
                drag.velocity = 0
                drag.mode = 'pending'
                flingVelocity = 0
            },
            onPointerMove: (e) => {
                if (drag.pointerId !== e.pointerId || drag.mode === 'vertical') return
                const dxFromStart = e.clientX - drag.startX
                const dyFromStart = e.clientY - drag.startY

                if (drag.mode === 'pending') {
                    if (Math.hypot(dxFromStart, dyFromStart) < 8) return
                    if (Math.abs(dxFromStart) > Math.abs(dyFromStart) * 1.1) {
                        drag.mode = 'horizontal'
                        suppressClickRef.current = true
                        hasEntered = true
                        setOpenTouchId(null)
                        try {
                            viewport.setPointerCapture(e.pointerId)
                        } catch {
                            // ignore on unsupported touch environments
                        }
                        drag.lastX = e.clientX
                        drag.lastTime = performance.now()
                        startLoop()
                    } else {
                        drag.mode = 'vertical'
                        return
                    }
                }

                if (drag.mode !== 'horizontal') return

                const now = performance.now()
                const dtMs = Math.max(now - drag.lastTime, 1)
                let deltaX = e.clientX - drag.lastX
                const instantVel = (deltaX / dtMs) * 1000
                drag.velocity = drag.velocity * 0.45 + instantVel * 0.55
                drag.lastX = e.clientX
                drag.lastTime = now

                if (entranceOffset > 0) {
                    const nextEnt = Math.max(0, entranceOffset + deltaX)
                    deltaX -= nextEnt - entranceOffset
                    entranceOffset = nextEnt
                }
                scrollX = wrapScroll(scrollX - deltaX, halfWidth)
                renderTrack()
            },
            onPointerUp: (e) => finishDrag(e, false),
            onPointerCancel: (e) => finishDrag(e, true),
        }

        const io = new IntersectionObserver(
            ([entry]) => {
                inView = entry.isIntersecting
                if (inView) {
                    if (!hasEntered) {
                        hasEntered = true
                    }
                    startLoop()
                } else if (rafId) {
                    cancelAnimationFrame(rafId)
                    rafId = 0
                }
            },
            { threshold: 0.14 }
        )
        io.observe(viewport)

        const ro = new ResizeObserver(() => {
            halfWidth = firstGroup.getBoundingClientRect().width || 1
            scrollX = wrapScroll(scrollX, halfWidth)
            renderTrack()
        })
        ro.observe(firstGroup)

        const onWake = () => startLoop()
        viewport.addEventListener('marquee:wake', onWake)

        return () => {
            if (rafId) cancelAnimationFrame(rafId)
            window.clearTimeout(clearSuppressTimer)
            swipeHandlersRef.current = null
            io.disconnect()
            ro.disconnect()
            viewport.removeEventListener('marquee:wake', onWake)
        }
    }, [reducedMotion])

    // Wake the animation loop when resuming from Pause or closing touch details
    useEffect(() => {
        if (!paused && !openTouchId) {
            viewportRef.current?.dispatchEvent(new Event('marquee:wake'))
        }
    }, [paused, openTouchId])

    const handleToggleTouch = (id) => {
        if (suppressClickRef.current) return
        if (typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches) return
        setOpenTouchId((prev) => (prev === id ? null : id))
    }

    return (
        <section id="werk" className="relative overflow-hidden py-24">
            {/* Faint upper-left cyber-sigil framing My work without competing with project screenshots */}
            <SigilLayer
                src={sigilOrganic1}
                className="absolute -top-12 -left-16 h-[460px] w-[200px] -rotate-12 opacity-[0.07] sm:-left-6 sm:h-[540px] sm:w-[230px]"
            />

            <div className="relative z-10 mx-auto flex max-w-5xl items-baseline justify-between gap-4 px-6">
                <h2 className="font-script text-5xl leading-[1.08] font-normal tracking-normal text-ink sm:text-6xl">
                    {t.portfolio.title}
                </h2>

                {!reducedMotion && (
                    <button
                        type="button"
                        onClick={() => setPaused((p) => !p)}
                        onMouseMove={onHoverLightMove}
                        className="surface-metal inline-flex min-h-8 cursor-pointer items-center gap-2 rounded-sm px-3 py-1 text-xs font-medium text-ink transition-[background-color,transform] duration-150 ease-out active:scale-[0.98]"
                    >
                        {paused ? (
                            <Play size={16} strokeWidth={1.5} className="text-secondary" aria-hidden="true" />
                        ) : (
                            <Pause size={16} strokeWidth={1.5} className="text-secondary" aria-hidden="true" />
                        )}
                        <span>{paused ? t.portfolio.playMarquee : t.portfolio.pauseMarquee}</span>
                    </button>
                )}
            </div>

            <div className="relative z-10 mt-10">
                {reducedMotion ? (
                    <div className="mx-auto flex max-w-5xl snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-2 sm:gap-6">
                        {projects.map((project) => (
                            <MarqueeProjectCard
                                key={project.id}
                                project={project}
                                description={t.portfolio.projects[project.id]}
                                viewLive={t.portfolio.viewLive}
                                closeDetailsLabel={t.portfolio.closeDetails}
                                isOpen={openTouchId === project.id}
                                onToggleTouch={handleToggleTouch}
                                onCloseTouch={() => setOpenTouchId(null)}
                            />
                        ))}
                    </div>
                ) : (
                    <div
                        ref={viewportRef}
                        onClickCapture={(e) => {
                            if (suppressClickRef.current) {
                                e.preventDefault()
                                e.stopPropagation()
                            }
                        }}
                        onPointerDown={(e) => swipeHandlersRef.current?.onPointerDown(e)}
                        onPointerMove={(e) => swipeHandlersRef.current?.onPointerMove(e)}
                        onPointerUp={(e) => swipeHandlersRef.current?.onPointerUp(e)}
                        onPointerCancel={(e) => swipeHandlersRef.current?.onPointerCancel(e)}
                        onPointerEnter={(e) => {
                            if (e.pointerType !== 'touch') hoveredRef.current = true
                        }}
                        onPointerLeave={() => {
                            hoveredRef.current = false
                            viewportRef.current?.dispatchEvent(new Event('marquee:wake'))
                        }}
                        onFocusCapture={() => {
                            focusedRef.current = true
                        }}
                        onBlurCapture={(e) => {
                            if (!viewportRef.current?.contains(e.relatedTarget)) {
                                focusedRef.current = false
                                viewportRef.current?.dispatchEvent(new Event('marquee:wake'))
                            }
                        }}
                        className="marquee-mask touch-pan-y overflow-hidden py-2"
                    >
                        <div ref={trackRef} className="flex w-max will-change-transform">
                            <div ref={firstGroupRef} className="flex gap-4 pr-4 sm:gap-6 sm:pr-6">
                                {projects.map((project) => (
                                    <MarqueeProjectCard
                                        key={project.id}
                                        project={project}
                                        description={t.portfolio.projects[project.id]}
                                        viewLive={t.portfolio.viewLive}
                                        closeDetailsLabel={t.portfolio.closeDetails}
                                        isOpen={openTouchId === project.id}
                                        onToggleTouch={handleToggleTouch}
                                        onCloseTouch={() => setOpenTouchId(null)}
                                    />
                                ))}
                            </div>
                            <div className="flex gap-4 pr-4 sm:gap-6 sm:pr-6" aria-hidden="true">
                                {projects.map((project) => (
                                    <MarqueeProjectCard
                                        key={`${project.id}-dup`}
                                        project={project}
                                        description={t.portfolio.projects[project.id]}
                                        viewLive={t.portfolio.viewLive}
                                        closeDetailsLabel={t.portfolio.closeDetails}
                                        isOpen={openTouchId === project.id}
                                        onToggleTouch={handleToggleTouch}
                                        onCloseTouch={() => setOpenTouchId(null)}
                                        duplicate
                                    />
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </section>
    )
}
