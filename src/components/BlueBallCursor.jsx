import { useEffect, useRef, useState } from 'react'
import { ArrowDown } from 'lucide-react'

const LOCK_ENTER_RADIUS = 38
const LOCK_EXIT_RADIUS = 40

function isFinePointerDevice() {
    if (typeof window === 'undefined') return false
    return window.matchMedia('(hover: hover) and (pointer: fine)').matches
}

export default function BlueBallCursor() {
    const [enabled, setEnabled] = useState(isFinePointerDevice)
    const [mode, setMode] = useState('hidden') // 'idle' | 'interactive' | 'locked' | 'hidden'

    const cursorRef = useRef(null)
    const modeRef = useRef('hidden')

    useEffect(() => {
        const mq = window.matchMedia('(hover: hover) and (pointer: fine)')
        const onChange = (e) => setEnabled(e.matches)
        mq.addEventListener('change', onChange)
        return () => mq.removeEventListener('change', onChange)
    }, [])

    useEffect(() => {
        if (!enabled) {
            document.documentElement.classList.remove('has-custom-cursor')
            return
        }

        document.documentElement.classList.add('has-custom-cursor')

        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        let mouseX = -100
        let mouseY = -100
        let curX = -100
        let curY = -100
        let visible = false
        let rafId = 0
        let lastTime = performance.now()
        let lockedEl = null
        let anchorEl = document.querySelector('[data-cursor-lock="down"]')
        let anchorRect = anchorEl ? anchorEl.getBoundingClientRect() : null

        const refreshAnchorRect = () => {
            if (!anchorEl || !anchorEl.isConnected) {
                anchorEl = document.querySelector('[data-cursor-lock="down"]')
            }
            anchorRect = anchorEl ? anchorEl.getBoundingClientRect() : null
        }

        const syncMode = (next) => {
            if (modeRef.current !== next) {
                modeRef.current = next
                setMode(next)
            }
        }

        const setLockState = (el, isLocked) => {
            if (!el) return
            el.dataset.cursorLocked = isLocked ? 'true' : 'false'
        }

        const tick = (now) => {
            rafId = 0
            const el = cursorRef.current
            if (!el) return

            const dt = Math.min((now - lastTime) / 1000, 0.05)
            lastTime = now

            let targetX = mouseX
            let targetY = mouseY
            let nextMode = modeRef.current

            if (!visible || document.documentElement.dataset.cursorReveal === 'true') {
                if (lockedEl) {
                    setLockState(lockedEl, false)
                    lockedEl = null
                }
                syncMode('hidden')
                return
            }

            // Check magnetic proximity to the hero bottom-middle point using cached rect (no per-frame layout thrashing)
            let isNearAnchor = false
            if (anchorEl && anchorRect) {
                const rect = anchorRect
                const cx = rect.left + rect.width / 2
                const cy = rect.top + rect.height / 2
                const dist = Math.hypot(mouseX - cx, mouseY - cy)
                const threshold = lockedEl === anchorEl ? LOCK_EXIT_RADIUS : LOCK_ENTER_RADIUS

                if (dist <= threshold && rect.bottom > 0 && rect.top < window.innerHeight) {
                    isNearAnchor = true
                    targetX = cx
                    targetY = cy
                    if (lockedEl !== anchorEl) {
                        setLockState(lockedEl, false)
                        lockedEl = anchorEl
                        setLockState(anchorEl, true)
                    }
                    nextMode = 'locked'
                }
            }

            if (!isNearAnchor && lockedEl) {
                setLockState(lockedEl, false)
                lockedEl = null
                if (nextMode === 'locked') nextMode = 'idle'
            }

            syncMode(nextMode)

            if (reducedMotion) {
                curX = targetX
                curY = targetY
            } else {
                // Fast, crisp critically damped tracking (slightly snappier when locking onto point)
                const speed = isNearAnchor ? 24 : 28
                const factor = 1 - Math.exp(-speed * dt)
                curX += (targetX - curX) * factor
                curY += (targetY - curY) * factor
            }

            el.style.transform = `translate3d(${curX}px, ${curY}px, 0)`

            if (Math.hypot(targetX - curX, targetY - curY) > 0.25) {
                rafId = requestAnimationFrame(tick)
            }
        }

        const scheduleTick = () => {
            if (!rafId) {
                lastTime = performance.now()
                rafId = requestAnimationFrame(tick)
            }
        }

        const resolveModeForTarget = (target) => {
            if (document.documentElement.dataset.cursorReveal === 'true') {
                if (lockedEl) {
                    setLockState(lockedEl, false)
                    lockedEl = null
                }
                syncMode('hidden')
                return
            }
            if (!(target instanceof Element)) return
            if (target.closest('input, textarea, select, [contenteditable="true"]')) {
                if (lockedEl) {
                    setLockState(lockedEl, false)
                    lockedEl = null
                }
                syncMode('hidden')
            } else if (modeRef.current !== 'locked') {
                const isInteractive = Boolean(target.closest('a, button, [role="button"]'))
                if (isInteractive) {
                    syncMode('interactive')
                } else if (target.closest('[data-cursor-mode="video-arrow"]')) {
                    syncMode('video-arrow')
                } else {
                    syncMode('idle')
                }
            }
        }

        const onPointerMove = (event) => {
            if (event.pointerType === 'touch') return
            const firstAppear = !visible
            visible = true
            mouseX = event.clientX
            mouseY = event.clientY

            if (firstAppear) {
                curX = mouseX
                curY = mouseY
            }

            resolveModeForTarget(event.target)
            scheduleTick()
        }

        const onPointerLeave = () => {
            visible = false
            if (lockedEl) {
                setLockState(lockedEl, false)
                lockedEl = null
            }
            syncMode('hidden')
        }

        const onScroll = () => {
            refreshAnchorRect()
            if (visible) scheduleTick()
        }

        const onResize = () => {
            refreshAnchorRect()
        }

        const onRevealChange = () => {
            if (document.documentElement.dataset.cursorReveal === 'true') {
                if (lockedEl) {
                    setLockState(lockedEl, false)
                    lockedEl = null
                }
                syncMode('hidden')
            } else if (visible) {
                syncMode('idle')
                scheduleTick()
            }
        }

        const onCursorModeReset = () => {
            if (modeRef.current === 'video-arrow') {
                syncMode(visible ? 'idle' : 'hidden')
                scheduleTick()
            }
        }

        const onCursorModeSync = () => {
            if (!visible) return
            const elUnderPointer = document.elementFromPoint(mouseX, mouseY)
            if (elUnderPointer) {
                resolveModeForTarget(elUnderPointer)
                scheduleTick()
            }
        }

        window.addEventListener('pointermove', onPointerMove, { passive: true })
        window.addEventListener('cursor-reveal-change', onRevealChange)
        window.addEventListener('cursor-mode-reset', onCursorModeReset)
        window.addEventListener('cursor-mode-sync', onCursorModeSync)
        document.addEventListener('pointerleave', onPointerLeave)
        window.addEventListener('blur', onPointerLeave)
        window.addEventListener('scroll', onScroll, { passive: true })
        window.addEventListener('resize', onResize, { passive: true })

        return () => {
            cancelAnimationFrame(rafId)
            if (lockedEl) setLockState(lockedEl, false)
            document.documentElement.classList.remove('has-custom-cursor')
            window.removeEventListener('pointermove', onPointerMove)
            window.removeEventListener('cursor-reveal-change', onRevealChange)
            window.removeEventListener('cursor-mode-reset', onCursorModeReset)
            window.removeEventListener('cursor-mode-sync', onCursorModeSync)
            document.removeEventListener('pointerleave', onPointerLeave)
            window.removeEventListener('blur', onPointerLeave)
            window.removeEventListener('scroll', onScroll)
            window.removeEventListener('resize', onResize)
        }
    }, [enabled])

    if (!enabled) return null

    const isLocked = mode === 'locked'
    const isVideoArrow = mode === 'video-arrow'
    const isInteractive = mode === 'interactive'
    const isHidden = mode === 'hidden'

    return (
        <div
            ref={cursorRef}
            aria-hidden="true"
            className={`pointer-events-none fixed top-0 left-0 z-[100] -mt-8 -ml-8 grid h-16 w-16 place-items-center transition-opacity duration-200 ease-out ${
                isHidden ? 'opacity-0' : 'opacity-100'
            }`}
        >
            <span
                className={`blue-ball-cursor-dot relative grid h-16 w-16 place-items-center rounded-full bg-accent text-deep transition-[scale,transform,background-color] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isVideoArrow
                        ? 'scale-100'
                        : isLocked
                          ? 'scale-[0.6875]'
                          : isInteractive
                            ? 'scale-[0.29]'
                            : 'scale-[0.22]'
                }`}
            >
                <ArrowDown
                    size={23}
                    strokeWidth={1.5}
                    className={`transition-[opacity,scale,translate,transform] duration-[300ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isLocked ? 'translate-y-0 scale-100 opacity-100' : '-translate-y-1.5 scale-75 opacity-0'
                    }`}
                />
                {/* Swept concave right arrow matching user reference when hovering over the expanded project video */}
                <svg
                    viewBox="0 0 36 36"
                    fill="none"
                    className={`absolute h-9 w-9 transition-[opacity,scale,translate,transform] duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isVideoArrow ? 'translate-x-0 scale-100 opacity-100' : '-translate-x-2 scale-75 opacity-0'
                    }`}
                >
                    <path
                        d="M6.5 18H29.5M19.5 8.5C21.2 13.8 24.8 16.8 29.5 18C24.8 19.2 21.2 22.2 19.5 27.5"
                        stroke="currentColor"
                        strokeWidth="1.65"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                </svg>
            </span>
        </div>
    )
}
