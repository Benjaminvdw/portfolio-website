import { useCallback, useEffect, useId, useRef, useState } from 'react'
import HeroHybridScene from './HeroHybridScene.jsx'
import HeroGrassMarbleScene from './HeroGrassMarbleScene.jsx'
import { preloadGoldPendant } from '../utils/goldPendantLoader.js'

const REVEAL_DOTS = [
    { id: 'upper-left', scene: 'gold', left: '22.4%', top: '32.5%' },
    { id: 'lower-right', scene: 'grass', left: '76.5%', top: '73%' },
]

let lastHeroThemeLight = false
function setHeroTheme(isLight) {
    if (lastHeroThemeLight === isLight) return
    lastHeroThemeLight = isLight
    if (isLight) {
        document.documentElement.dataset.heroTheme = 'light'
    } else {
        delete document.documentElement.dataset.heroTheme
    }
}

let lastExpandedSent = false
function notifyHeroExpanded(isExpanded) {
    if (lastExpandedSent === isExpanded) return
    lastExpandedSent = isExpanded
    window.dispatchEvent(new CustomEvent('hero-reveal-expanded', { detail: { expanded: isExpanded } }))
}

function SceneApostropheStar({ dark = false }) {
    const rimGradId = useId()
    const coreGradId = useId()

    return (
        <span className="relative inline-flex w-[0.34em] self-start">
            <svg
                viewBox="0 0 36 36"
                aria-hidden="true"
                className="mt-[0.08em] h-[0.42em] w-[0.42em] -translate-x-[0.04em] rotate-6 overflow-visible"
            >
                <defs>
                    <linearGradient id={rimGradId} x1="8%" y1="4%" x2="92%" y2="96%">
                        <stop offset="0%" stopColor={dark ? '#262240' : '#ffffff'} />
                        <stop offset="35%" stopColor={dark ? '#161426' : '#f1eff7'} />
                        <stop offset="68%" stopColor={dark ? '#514c73' : '#857ca6'} />
                        <stop offset="100%" stopColor={dark ? '#08080d' : '#514c73'} />
                    </linearGradient>
                    <linearGradient id={coreGradId} x1="15%" y1="10%" x2="85%" y2="90%">
                        <stop offset="0%" stopColor={dark ? '#514c73' : '#b8b2cc'} />
                        <stop offset="50%" stopColor={dark ? '#08080d' : '#262240'} />
                        <stop offset="100%" stopColor={dark ? '#262240' : '#f1eff7'} />
                    </linearGradient>
                </defs>
                <path
                    d="M21.2 0.2 L20.6 13.4 L35.8 11.4 L22.0 19.2 L29.8 35.6 L17.6 22.0 L4.6 35.4 L13.4 19.0 L0.2 12.0 L15.2 13.4 Z"
                    fill={`url(#${rimGradId})`}
                />
                <path
                    d="M20.2 4.6 L19.8 14.4 L31.2 12.9 L20.9 18.8 L26.8 31.2 L17.7 20.9 L8.2 31.0 L14.5 18.7 L4.6 13.4 L15.8 14.4 Z"
                    fill={`url(#${coreGradId})`}
                />
                <path
                    d="M17.8 17.6 L21.2 0.2 L20.6 13.4 Z"
                    fill={dark ? '#857ca6' : '#ffffff'}
                    fillOpacity="0.82"
                />
            </svg>
        </span>
    )
}

function renderInlineWord(word, key, dark) {
    if (!word.includes("'")) {
        return <span key={key}>{word}</span>
    }
    const [before, after] = word.split("'")
    return (
        <span key={key} className="inline-flex items-baseline">
            {before}
            <SceneApostropheStar dark={dark} />
            {after}
        </span>
    )
}

function SceneHeadlineOverlay({ lines, variant, visible, innerRef }) {
    const isGrass = variant === 'grass'
    const firstLine = (lines?.[0] || []).map((w) => w.text)
    const secondLine = [
        ...(lines?.[1] || []).map((w) => w.text),
        ...(lines?.[2] || []).filter((w) => !w.scriptChrome).map((w) => w.text),
    ]

    return (
        <div
            aria-hidden="true"
            className={`pointer-events-none absolute z-10 transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] select-none ${
                visible ? 'opacity-100' : 'opacity-0'
            } ${
                isGrass
                    ? 'top-[13%] left-[16.5%] max-w-[44vw] text-left'
                    : 'inset-x-0 top-[14%] flex justify-center px-6 text-center'
            }`}
        >
            <p
                ref={innerRef}
                className={`font-display flex flex-col font-semibold tracking-[-0.03em] leading-[1.05] will-change-transform ${
                    isGrass
                        ? 'items-start text-[clamp(1.85rem,1.1rem+3.8vw,4.5rem)] text-deep drop-shadow-[0_1px_12px_rgba(255,255,255,0.45)]'
                        : 'items-center text-[clamp(1.75rem,1rem+3.5vw,4.15rem)] text-ink drop-shadow-[0_4px_24px_rgba(8,8,13,0.75)]'
                }`}
            >
                <span className="inline-flex flex-wrap gap-x-[0.26em]">
                    {firstLine.map((w, i) => renderInlineWord(w, `l0-${i}`, isGrass))}
                </span>
                <span className="inline-flex flex-wrap gap-x-[0.26em]">
                    {secondLine.map((w, i) => renderInlineWord(w, `l1-${i}`, isGrass))}
                </span>
            </p>
        </div>
    )
}

export default function HeroSceneReveal({
    hostRef,
    active = true,
    reducedMotion,
    label,
    grassLabel,
    headlineLines,
}) {
    // mode: 'idle' | 'tease' | 'spotlight' | 'expanded'
    const [mode, setMode] = useState('idle')
    // activeScene: 'gold' | 'grass'
    const [activeScene, setActiveScene] = useState('gold')
    const [teasingDot, setTeasingDot] = useState(null)
    // Cross-scene circular peek when hovering the OTHER scene's dot while already inside an expanded scene
    const [crossPeek, setCrossPeek] = useState({ scene: null, state: 'idle' }) // state: 'idle' | 'peek' | 'expanding'
    const [mountedScenes, setMountedScenes] = useState({ gold: false, grass: false })
    const [goldTrigger, setGoldTrigger] = useState(0)
    const [grassTrigger, setGrassTrigger] = useState(0)

    const revealRef = useRef(null)
    const focusBlurRef = useRef(null)
    const goldLayerRef = useRef(null)
    const grassLayerRef = useRef(null)
    const goldTextRef = useRef(null)
    const grassTextRef = useRef(null)
    const textParallaxRef = useRef({ curX: 0, curY: 0, rafId: 0, lastTime: 0 })
    const dotRefs = useRef({})
    const modeRef = useRef('idle')
    const sceneRef = useRef('gold')
    const crossPeekRef = useRef({ scene: null, state: 'idle' })
    const rectRef = useRef(null)
    const pointerRef = useRef({ nx: 0, ny: 0 })
    const goldWakeRef = useRef(null)
    const grassWakeRef = useRef(null)
    const pendingFocusRef = useRef({ x: 0, y: 0, dirty: false, rafId: 0 })
    const settleTimerRef = useRef(0)
    const hideTimerRef = useRef(0)
    const crossTimerRef = useRef(0)
    const lastTeasedRef = useRef(null)
    const hasTeasedOnceRef = useRef(false)

    // Quietly warm browser cache for the cloth, 4K grass, and gold pendant GLB once the Hero is idle
    useEffect(() => {
        const idleCb = window.requestIdleCallback || ((fn) => window.setTimeout(fn, 1200))
        const cancelIdle = window.cancelIdleCallback || window.clearTimeout
        const id = idleCb(() => {
            const img1 = new Image()
            img1.src = '/obsidian-cloth.webp'
            const img2 = new Image()
            img2.src = '/stands-out-grass-4k.webp'
            preloadGoldPendant()
        })
        return () => cancelIdle(id)
    }, [])

    const getDotCoords = useCallback(
        (dotEl) => {
            const host = hostRef.current
            if (!host || !dotEl) return null
            const hostRect = host.getBoundingClientRect()
            rectRef.current = hostRect
            const dotRect = dotEl.getBoundingClientRect()
            return {
                cx: dotRect.left + dotRect.width / 2 - hostRect.left,
                cy: dotRect.top + dotRect.height / 2 - hostRect.top,
            }
        },
        [hostRef]
    )

    // Anchor the peek/expand circle dead-center on the dot in exact pixels
    const setMaskOriginFromDot = useCallback(
        (dotEl, targetEl = revealRef.current, varPrefix = 'reveal') => {
            if (!targetEl) return
            const coords = getDotCoords(dotEl)
            if (!coords) return
            targetEl.style.setProperty(`--${varPrefix}-x`, `${coords.cx.toFixed(1)}px`)
            targetEl.style.setProperty(`--${varPrefix}-y`, `${coords.cy.toFixed(1)}px`)
            // Keep the focus lens centered on the dot/cursor right away so expansion has zero blur jump
            const blurEl = focusBlurRef.current
            if (blurEl) {
                blurEl.style.setProperty('--focus-x', `${coords.cx.toFixed(1)}px`)
                blurEl.style.setProperty('--focus-y', `${coords.cy.toFixed(1)}px`)
            }
        },
        [getDotCoords]
    )

    const setFocusPointNow = useCallback((localX, localY) => {
        const blurEl = focusBlurRef.current
        if (!blurEl) return
        blurEl.style.setProperty('--focus-x', `${localX.toFixed(1)}px`)
        blurEl.style.setProperty('--focus-y', `${localY.toFixed(1)}px`)
    }, [])

    const scheduleFocusPoint = useCallback((localX, localY) => {
        const pending = pendingFocusRef.current
        pending.x = localX
        pending.y = localY
        pending.dirty = true
        if (!pending.rafId) {
            pending.rafId = requestAnimationFrame(() => {
                pending.rafId = 0
                if (!pending.dirty) return
                pending.dirty = false
                const blurEl = focusBlurRef.current
                if (blurEl) {
                    blurEl.style.setProperty('--focus-x', `${pending.x.toFixed(1)}px`)
                    blurEl.style.setProperty('--focus-y', `${pending.y.toFixed(1)}px`)
                }
            })
        }
    }, [])

    const scheduleTextParallax = useCallback(() => {
        if (reducedMotion) return
        const state = textParallaxRef.current
        if (state.rafId) return
        state.lastTime = performance.now()
        const tick = (now) => {
            state.rafId = 0
            const dt = Math.max(0, Math.min((now - state.lastTime) / 1000, 0.05))
            state.lastTime = now

            const targetX = modeRef.current === 'expanded' ? pointerRef.current.nx : 0
            const targetY = modeRef.current === 'expanded' ? pointerRef.current.ny : 0
            const follow = 1 - Math.exp(-6.5 * dt)
            state.curX += (targetX - state.curX) * follow
            state.curY += (targetY - state.curY) * follow

            // Differentiated foreground text parallax inside both Gold Chain and Grass scenes
            const txGold = (state.curX * 18).toFixed(2)
            const tyGold = (-state.curY * 11).toFixed(2)
            if (goldTextRef.current) {
                goldTextRef.current.style.transform = `translate3d(${txGold}px, ${tyGold}px, 0)`
            }
            const txGrass = (state.curX * 16).toFixed(2)
            const tyGrass = (-state.curY * 10).toFixed(2)
            if (grassTextRef.current) {
                grassTextRef.current.style.transform = `translate3d(${txGrass}px, ${tyGrass}px, 0)`
            }

            if (Math.hypot(targetX - state.curX, targetY - state.curY) > 0.002) {
                state.rafId = window.requestAnimationFrame(tick)
            }
        }
        state.rafId = window.requestAnimationFrame(tick)
    }, [reducedMotion])

    const updateExpandedPointer = useCallback(
        (clientX, clientY, immediate = false) => {
            const host = hostRef.current
            if (!host) return
            const rect = rectRef.current || host.getBoundingClientRect()
            rectRef.current = rect
            if (!rect.width || !rect.height) return
            const localX = clientX - rect.left
            const localY = clientY - rect.top
            const px = localX / rect.width
            const py = localY / rect.height
            pointerRef.current.nx = (px - 0.5) * 2
            pointerRef.current.ny = (0.5 - py) * 2

            if (immediate) {
                setFocusPointNow(localX, localY)
            } else {
                scheduleFocusPoint(localX, localY)
            }
            scheduleTextParallax()

            if (sceneRef.current === 'gold' && goldWakeRef.current) {
                goldWakeRef.current()
            } else if (sceneRef.current === 'grass' && grassWakeRef.current) {
                grassWakeRef.current()
            }
        },
        [hostRef, setFocusPointNow, scheduleFocusPoint, scheduleTextParallax]
    )

    const clearCrossPeek = useCallback(() => {
        window.clearTimeout(crossTimerRef.current)
        crossPeekRef.current = { scene: null, state: 'idle' }
        setCrossPeek({ scene: null, state: 'idle' })
    }, [])

    const applyState = useCallback(
        (nextMode, nextScene, { slow = false } = {}) => {
            const host = hostRef.current
            const revealEl = revealRef.current
            window.clearTimeout(settleTimerRef.current)
            window.clearTimeout(hideTimerRef.current)

            const wasSettled = revealEl?.dataset.revealSettled === 'true'
            if (revealEl) {
                if (slow) {
                    revealEl.dataset.revealSlow = 'true'
                } else {
                    delete revealEl.dataset.revealSlow
                }
                if (nextMode !== 'idle') {
                    delete revealEl.dataset.revealHidden
                }
                if (nextMode !== 'expanded' && wasSettled) {
                    delete revealEl.dataset.revealSettled
                }
            }

            const commitMode = () => {
                if (host) {
                    host.dataset.revealMode = nextMode
                    host.dataset.revealScene = nextScene
                }
                if (revealEl) {
                    revealEl.dataset.revealMode = nextMode
                }
            }

            if (nextMode !== 'expanded' && wasSettled) {
                requestAnimationFrame(commitMode)
            } else {
                commitMode()
            }

            if (nextMode === 'expanded') {
                settleTimerRef.current = window.setTimeout(() => {
                    if (modeRef.current === 'expanded' && revealRef.current) {
                        revealRef.current.dataset.revealSettled = 'true'
                    }
                }, 660)
            } else if (nextMode === 'idle') {
                const closeMs = slow ? 1500 : 680
                hideTimerRef.current = window.setTimeout(() => {
                    if (modeRef.current === 'idle' && revealRef.current) {
                        revealRef.current.dataset.revealHidden = 'true'
                        delete revealRef.current.dataset.revealSlow
                    }
                }, closeMs)
            }

            modeRef.current = nextMode
            sceneRef.current = nextScene
            setMode(nextMode)
            setActiveScene(nextScene)
            if (nextMode !== 'idle') {
                setMountedScenes((prev) => (prev[nextScene] ? prev : { ...prev, [nextScene]: true }))
            }
            if (nextMode !== 'tease') {
                setTeasingDot(null)
            }
            setHeroTheme(nextMode === 'expanded' && nextScene === 'grass')
            notifyHeroExpanded(nextMode === 'expanded')
        },
        [hostRef]
    )

    const fireSceneTrigger = useCallback((sceneKey) => {
        if (sceneKey === 'gold') {
            setGoldTrigger((n) => n + 1)
        } else {
            setGrassTrigger((n) => n + 1)
        }
    }, [])

    const startDotPeek = useCallback(
        (sceneKey, dotEl) => {
            if (modeRef.current === 'expanded') return
            setTeasingDot(null)
            setMaskOriginFromDot(dotEl)
            const shouldRetrigger =
                modeRef.current === 'idle' ||
                modeRef.current === 'tease' ||
                sceneRef.current !== sceneKey
            applyState('spotlight', sceneKey, { slow: false })
            if (shouldRetrigger) {
                fireSceneTrigger(sceneKey)
            }
        },
        [setMaskOriginFromDot, applyState, fireSceneTrigger]
    )

    // When already inside an expanded scene, hovering the OTHER dot opens a circular peek of the other scene right on that dot!
    const startCrossPeek = useCallback(
        (targetScene, dotEl) => {
            if (modeRef.current !== 'expanded' || sceneRef.current === targetScene) return
            window.clearTimeout(crossTimerRef.current)
            setMountedScenes((prev) => (prev[targetScene] ? prev : { ...prev, [targetScene]: true }))

            const applyOriginAndOpen = () => {
                const layerEl = targetScene === 'gold' ? goldLayerRef.current : grassLayerRef.current
                if (layerEl) {
                    setMaskOriginFromDot(dotEl, layerEl, 'peek')
                }
                crossPeekRef.current = { scene: targetScene, state: 'peek' }
                setCrossPeek({ scene: targetScene, state: 'peek' })
            }

            const existingLayer = targetScene === 'gold' ? goldLayerRef.current : grassLayerRef.current
            if (existingLayer) {
                setMaskOriginFromDot(dotEl, existingLayer, 'peek')
                // Ensure browser commits 0px state before opening if freshly entering
                requestAnimationFrame(() => {
                    if (modeRef.current === 'expanded' && sceneRef.current !== targetScene) {
                        crossPeekRef.current = { scene: targetScene, state: 'peek' }
                        setCrossPeek({ scene: targetScene, state: 'peek' })
                    }
                })
            } else {
                // Newly mounted scene: set origin on next frame after mount
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        if (modeRef.current === 'expanded' && sceneRef.current !== targetScene) {
                            applyOriginAndOpen()
                        }
                    })
                })
            }
        },
        [setMaskOriginFromDot]
    )

    const stopCrossPeek = useCallback(() => {
        if (crossPeekRef.current.state !== 'peek') return
        const prevScene = crossPeekRef.current.scene
        crossPeekRef.current = { scene: prevScene, state: 'closing' }
        setCrossPeek({ scene: prevScene, state: 'closing' })
        window.clearTimeout(crossTimerRef.current)
        crossTimerRef.current = window.setTimeout(() => {
            if (crossPeekRef.current.state === 'closing') {
                crossPeekRef.current = { scene: null, state: 'idle' }
                setCrossPeek({ scene: null, state: 'idle' })
            }
        }, 580)
    }, [])

    // Smoothly expand the peeked scene from its dot right over the current expanded scene to jump between worlds!
    const jumpToSceneFromExpanded = useCallback(
        (targetScene, dotEl, clientX, clientY) => {
            window.clearTimeout(crossTimerRef.current)
            setMountedScenes((prev) => (prev[targetScene] ? prev : { ...prev, [targetScene]: true }))
            updateExpandedPointer(clientX, clientY, true)

            const startExpand = () => {
                const layerEl = targetScene === 'gold' ? goldLayerRef.current : grassLayerRef.current
                if (layerEl) {
                    setMaskOriginFromDot(dotEl, layerEl, 'peek')
                }
                crossPeekRef.current = { scene: targetScene, state: 'expanding' }
                setCrossPeek({ scene: targetScene, state: 'expanding' })
                setHeroTheme(targetScene === 'grass')
                fireSceneTrigger(targetScene)

                crossTimerRef.current = window.setTimeout(() => {
                    sceneRef.current = targetScene
                    const host = hostRef.current
                    if (host) host.dataset.revealScene = targetScene
                    setActiveScene(targetScene)
                    crossPeekRef.current = { scene: null, state: 'idle' }
                    setCrossPeek({ scene: null, state: 'idle' })
                }, 620)
            }

            const existingLayer = targetScene === 'gold' ? goldLayerRef.current : grassLayerRef.current
            if (existingLayer) {
                startExpand()
            } else {
                requestAnimationFrame(() => requestAnimationFrame(startExpand))
            }
        },
        [hostRef, setMaskOriginFromDot, updateExpandedPointer, fireSceneTrigger]
    )

    const expandFromDot = useCallback(
        (sceneKey, dotEl, clientX, clientY) => {
            setTeasingDot(null)
            clearCrossPeek()
            setMaskOriginFromDot(dotEl)
            updateExpandedPointer(clientX, clientY, true)
            const shouldRetrigger =
                modeRef.current === 'idle' ||
                modeRef.current === 'tease' ||
                sceneRef.current !== sceneKey
            applyState('expanded', sceneKey, { slow: false })
            if (shouldRetrigger) {
                fireSceneTrigger(sceneKey)
            }
        },
        [clearCrossPeek, setMaskOriginFromDot, updateExpandedPointer, applyState, fireSceneTrigger]
    )

    const closeReveal = useCallback(() => {
        if (modeRef.current === 'idle') return
        setTeasingDot(null)
        clearCrossPeek()
        applyState('idle', sceneRef.current, { slow: false })
    }, [clearCrossPeek, applyState])

    // Close any active Hero reveal scene (and restore dark theme) when scrolling into the Liquid Stream
    useEffect(() => {
        if (!active && modeRef.current !== 'idle') {
            closeReveal()
        }
    }, [active, closeReveal])

    // Slow, dreamy random teaser pops when idle on the Hero so visitors notice the interactive dots
    useEffect(() => {
        if (!active || reducedMotion || mode !== 'idle') return
        if (typeof window === 'undefined') return
        if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return

        const delay = !hasTeasedOnceRef.current
            ? 2600 + Math.random() * 1000
            : 5200 + Math.random() * 3600

        const timer = window.setTimeout(() => {
            const host = hostRef.current
            const hostRect = host?.getBoundingClientRect()
            const heroVisible = Boolean(hostRect && hostRect.bottom > 180 && hostRect.top > -220)
            if (document.hidden || modeRef.current !== 'idle' || !heroVisible) return

            hasTeasedOnceRef.current = true
            const prev = lastTeasedRef.current
            const nextScene =
                prev === null
                    ? 'grass'
                    : Math.random() < 0.72
                      ? prev === 'grass'
                          ? 'gold'
                          : 'grass'
                      : prev
            lastTeasedRef.current = nextScene

            const dotEl = dotRefs.current[nextScene]
            if (!dotEl) return

            setMaskOriginFromDot(dotEl)
            setTeasingDot(nextScene)
            applyState('tease', nextScene, { slow: true })
        }, delay)

        return () => window.clearTimeout(timer)
    }, [active, mode, reducedMotion, hostRef, setMaskOriginFromDot, applyState])

    // Hold each slow teaser pop gently before slowly dissolving back to idle
    useEffect(() => {
        if (mode !== 'tease') return
        const holdMs = 1750 + Math.random() * 550
        const timer = window.setTimeout(() => {
            if (modeRef.current === 'tease') {
                applyState('idle', sceneRef.current, { slow: true })
            }
        }, holdMs)
        return () => window.clearTimeout(timer)
    }, [mode, applyState])

    // Kick off smooth text parallax whenever a scene expands or switches
    useEffect(() => {
        if (mode === 'expanded') {
            scheduleTextParallax()
        }
    }, [mode, activeScene, scheduleTextParallax])

    useEffect(() => {
        const host = hostRef.current
        if (!host) return

        const updateRect = () => {
            rectRef.current = host.getBoundingClientRect()
        }
        updateRect()

        const ro = new ResizeObserver(updateRect)
        ro.observe(host)

        const onPointerMove = (e) => {
            if (e.pointerType === 'touch') return
            if (modeRef.current !== 'expanded') return
            updateExpandedPointer(e.clientX, e.clientY, false)
        }

        const onScroll = () => {
            updateRect()
            if (modeRef.current !== 'idle' && rectRef.current && rectRef.current.bottom <= 0) {
                closeReveal()
            }
        }

        const onKeyDown = (e) => {
            if (e.key === 'Escape') closeReveal()
        }

        window.addEventListener('pointermove', onPointerMove, { passive: true })
        window.addEventListener('scroll', onScroll, { passive: true })
        window.addEventListener('keydown', onKeyDown)

        const pendingFocus = pendingFocusRef.current
        const textParallax = textParallaxRef.current
        return () => {
            window.clearTimeout(settleTimerRef.current)
            window.clearTimeout(hideTimerRef.current)
            window.clearTimeout(crossTimerRef.current)
            if (pendingFocus.rafId) {
                cancelAnimationFrame(pendingFocus.rafId)
                pendingFocus.rafId = 0
            }
            if (textParallax.rafId) {
                cancelAnimationFrame(textParallax.rafId)
                textParallax.rafId = 0
            }
            ro.disconnect()
            window.removeEventListener('pointermove', onPointerMove)
            window.removeEventListener('scroll', onScroll)
            window.removeEventListener('keydown', onKeyDown)
            setHeroTheme(false)
            notifyHeroExpanded(false)
        }
    }, [hostRef, closeReveal, updateExpandedPointer])

    const isActive = mode !== 'idle'
    const isExpanded = mode === 'expanded'
    const effectiveExpandedScene =
        crossPeek.state === 'expanding' && crossPeek.scene ? crossPeek.scene : activeScene
    const isLightExpanded = isExpanded && effectiveExpandedScene === 'grass'

    const isGoldCrossOverlay = isExpanded && crossPeek.scene === 'gold'
    const isGrassCrossOverlay = isExpanded && crossPeek.scene === 'grass'

    return (
        <>
            {/* Two interactive dots: upper-left = 24k gold on obsidian, lower-right = lush grass on Carrara marble */}
            {REVEAL_DOTS.map((dot) => {
                const isThisExpanded = isExpanded && effectiveExpandedScene === dot.scene
                const isThisTeasing = mode === 'tease' && teasingDot === dot.scene
                return (
                    <button
                        key={dot.id}
                        ref={(el) => {
                            dotRefs.current[dot.scene] = el
                        }}
                        type="button"
                        data-reveal-dot="true"
                        data-reveal-dot-scene={dot.scene}
                        data-teasing={isThisTeasing ? 'true' : undefined}
                        aria-label={dot.scene === 'grass' ? grassLabel : label}
                        aria-pressed={isThisExpanded}
                        onPointerEnter={(e) => {
                            if (e.pointerType === 'touch') return
                            if (modeRef.current === 'expanded') {
                                if (sceneRef.current !== dot.scene) {
                                    startCrossPeek(dot.scene, e.currentTarget)
                                }
                            } else {
                                startDotPeek(dot.scene, e.currentTarget)
                            }
                        }}
                        onPointerLeave={() => {
                            if (modeRef.current === 'spotlight') {
                                closeReveal()
                            } else if (
                                modeRef.current === 'expanded' &&
                                crossPeekRef.current.scene === dot.scene &&
                                crossPeekRef.current.state === 'peek'
                            ) {
                                stopCrossPeek()
                            }
                        }}
                        onClick={(e) => {
                            e.stopPropagation()
                            if (modeRef.current === 'expanded') {
                                if (sceneRef.current === dot.scene) {
                                    setMaskOriginFromDot(e.currentTarget)
                                    closeReveal()
                                } else {
                                    jumpToSceneFromExpanded(
                                        dot.scene,
                                        e.currentTarget,
                                        e.clientX,
                                        e.clientY
                                    )
                                }
                            } else {
                                expandFromDot(dot.scene, e.currentTarget, e.clientX, e.clientY)
                            }
                        }}
                        onFocus={(e) => {
                            if (modeRef.current === 'idle' || modeRef.current === 'tease') {
                                startDotPeek(dot.scene, e.currentTarget)
                            } else if (modeRef.current === 'expanded' && sceneRef.current !== dot.scene) {
                                startCrossPeek(dot.scene, e.currentTarget)
                            }
                        }}
                        onBlur={() => {
                            if (modeRef.current === 'spotlight') {
                                closeReveal()
                            } else if (
                                modeRef.current === 'expanded' &&
                                crossPeekRef.current.scene === dot.scene
                            ) {
                                stopCrossPeek()
                            }
                        }}
                        style={{ left: dot.left, top: dot.top }}
                        className="group absolute z-40 hidden h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full transition-opacity duration-200 ease-out focus-visible:outline-2 focus-visible:outline-accent [@media(hover:hover)_and_(pointer:fine)]:grid"
                    >
                        {isThisTeasing && (
                            <span
                                aria-hidden="true"
                                className="hero-dot-pulse pointer-events-none absolute h-3 w-3 rounded-full border border-white/75"
                            />
                        )}
                        <span
                            aria-hidden="true"
                            className={`h-3 w-3 rounded-full transition-[transform,background-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                isLightExpanded
                                    ? isThisExpanded
                                        ? 'scale-110 bg-deep shadow-[0_2px_10px_rgba(8,8,13,0.35)] ring-4 ring-deep/20 group-hover:scale-125'
                                        : 'bg-deep/80 shadow-[0_2px_10px_rgba(8,8,13,0.28)] group-hover:scale-125'
                                    : isThisExpanded
                                      ? 'scale-110 bg-white shadow-[0_0_14px_rgba(255,255,255,0.65)] ring-4 ring-white/25 group-hover:scale-125'
                                      : isThisTeasing
                                        ? 'scale-125 bg-white shadow-[0_0_18px_rgba(255,255,255,0.9)]'
                                        : 'bg-white shadow-[0_0_14px_rgba(255,255,255,0.65)] group-hover:scale-125'
                            }`}
                        />
                    </button>
                )
            })}

            {/* Dot-anchored peek / teaser / full-bleed expanded layer */}
            <div
                ref={revealRef}
                aria-hidden="true"
                data-reveal-mode="idle"
                data-reveal-hidden="true"
                className="hero-scene-reveal absolute inset-0 z-20 overflow-hidden bg-deep"
            >
                {/* Scene 1: 24k Gold Necklace on Obsidian Cotton */}
                {mountedScenes.gold && (
                    <div
                        ref={goldLayerRef}
                        data-cross-peek={isGoldCrossOverlay ? crossPeek.state : undefined}
                        className={`absolute inset-0 ${
                            isGoldCrossOverlay
                                ? 'hero-scene-cross-peek z-[25] opacity-100'
                                : activeScene === 'gold'
                                  ? 'z-0 opacity-100'
                                  : 'pointer-events-none z-0 opacity-0'
                        }`}
                    >
                        {reducedMotion ? (
                            <img
                                src="/obsidian-cloth.webp"
                                alt=""
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            <HeroHybridScene
                                active={(isActive && activeScene === 'gold') || isGoldCrossOverlay}
                                triggerCount={goldTrigger}
                                pointerRef={pointerRef}
                                wakeSignalRef={goldWakeRef}
                            />
                        )}
                        <SceneHeadlineOverlay
                            lines={headlineLines}
                            variant="gold"
                            innerRef={goldTextRef}
                            visible={
                                isExpanded &&
                                (activeScene === 'gold' ||
                                    (isGoldCrossOverlay && crossPeek.state === 'expanding'))
                            }
                        />
                    </div>
                )}

                {/* Scene 2: Living Trimmed Grass "stands out" on 4K Clean Carrara Marble */}
                {mountedScenes.grass && (
                    <div
                        ref={grassLayerRef}
                        data-cross-peek={isGrassCrossOverlay ? crossPeek.state : undefined}
                        className={`absolute inset-0 ${
                            isGrassCrossOverlay
                                ? 'hero-scene-cross-peek z-[25] opacity-100'
                                : activeScene === 'grass'
                                  ? 'z-0 opacity-100'
                                  : 'pointer-events-none z-0 opacity-0'
                        }`}
                    >
                        {reducedMotion ? (
                            <img
                                src="/stands-out-grass-4k.webp"
                                alt=""
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            <HeroGrassMarbleScene
                                active={(isActive && activeScene === 'grass') || isGrassCrossOverlay}
                                triggerCount={grassTrigger}
                                pointerRef={pointerRef}
                                wakeSignalRef={grassWakeRef}
                            />
                        )}
                        <SceneHeadlineOverlay
                            lines={headlineLines}
                            variant="grass"
                            innerRef={grassTextRef}
                            visible={
                                isExpanded &&
                                (activeScene === 'grass' ||
                                    (isGrassCrossOverlay && crossPeek.state === 'expanding'))
                            }
                        />
                    </div>
                )}

                {/* Depth-of-field focus lens: sits above both active & cross-peek layers so expansion is blurred seamlessly from frame 1 */}
                <div
                    ref={focusBlurRef}
                    aria-hidden="true"
                    className="hero-focus-blur absolute inset-0 z-[28]"
                />

                <div
                    aria-hidden="true"
                    className="hero-reveal-bottom-fade pointer-events-none absolute inset-x-0 bottom-0 z-30 h-60"
                />
            </div>
        </>
    )
}
