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

            if (!visible) {
                if (lockedEl) {
                    setLockState(lockedEl, false)
                    lockedEl = null
                }
                syncMode('hidden')
                return
            }

            // Check magnetic proximity to the hero bottom-middle point
            const anchor = document.querySelector('[data-cursor-lock="down"]')
            let isNearAnchor = false
            if (anchor) {
                const rect = anchor.getBoundingClientRect()
                const cx = rect.left + rect.width / 2
                const cy = rect.top + rect.height / 2
                const dist = Math.hypot(mouseX - cx, mouseY - cy)
                const threshold = lockedEl === anchor ? LOCK_EXIT_RADIUS : LOCK_ENTER_RADIUS

                if (dist <= threshold && rect.bottom > 0 && rect.top < window.innerHeight) {
                    isNearAnchor = true
                    targetX = cx
                    targetY = cy
                    if (lockedEl !== anchor) {
                        setLockState(lockedEl, false)
                        lockedEl = anchor
                        setLockState(anchor, true)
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

            const target = event.target
            if (target instanceof Element) {
                if (target.closest('input, textarea, select, [contenteditable="true"]')) {
                    if (lockedEl) {
                        setLockState(lockedEl, false)
                        lockedEl = null
                    }
                    syncMode('hidden')
                } else if (modeRef.current !== 'locked') {
                    const isInteractive = Boolean(target.closest('a, button, [role="button"]'))
                    syncMode(isInteractive ? 'interactive' : 'idle')
                }
            }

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
            if (visible) scheduleTick()
        }

        window.addEventListener('pointermove', onPointerMove, { passive: true })
        document.addEventListener('pointerleave', onPointerLeave)
        window.addEventListener('blur', onPointerLeave)
        window.addEventListener('scroll', onScroll, { passive: true })

        return () => {
            cancelAnimationFrame(rafId)
            if (lockedEl) setLockState(lockedEl, false)
            document.documentElement.classList.remove('has-custom-cursor')
            window.removeEventListener('pointermove', onPointerMove)
            document.removeEventListener('pointerleave', onPointerLeave)
            window.removeEventListener('blur', onPointerLeave)
            window.removeEventListener('scroll', onScroll)
        }
    }, [enabled])

    if (!enabled) return null

    const isLocked = mode === 'locked'
    const isInteractive = mode === 'interactive'
    const isHidden = mode === 'hidden'

    return (
        <div
            ref={cursorRef}
            aria-hidden="true"
            className={`pointer-events-none fixed top-0 left-0 z-[100] -mt-6 -ml-6 grid h-12 w-12 place-items-center transition-opacity duration-150 ease-out ${
                isHidden ? 'opacity-0' : 'opacity-100'
            }`}
        >
            <span
                className={`grid h-11 w-11 place-items-center rounded-full bg-accent text-deep transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isLocked
                        ? 'scale-100'
                        : isInteractive
                          ? 'scale-[0.42]'
                          : 'scale-[0.32]'
                }`}
            >
                <ArrowDown
                    size={16}
                    strokeWidth={1.5}
                    className={`transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isLocked ? 'translate-y-0 opacity-100' : '-translate-y-1 opacity-0'
                    }`}
                />
            </span>
        </div>
    )
}
