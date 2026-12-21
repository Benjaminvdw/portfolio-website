import { useEffect, useRef } from 'react'

export default function HeroGrassMarbleScene({ active, triggerCount, pointerRef, wakeSignalRef }) {
    const imgWrapRef = useRef(null)
    const activeRef = useRef(active)
    const entryZoomRef = useRef(0.045)
    const wakeRef = useRef(null)

    useEffect(() => {
        const imgWrap = imgWrapRef.current
        if (!imgWrap) return

        let disposed = false
        let rafId = 0
        let lastTime = performance.now()
        let curPanX = 0
        let curPanY = 0
        let settledFrames = 0

        const animate = (now) => {
            rafId = 0
            if (disposed) return

            const dt = Math.min((now - lastTime) / 1000, 0.04)
            lastTime = now

            const ptr = pointerRef.current || { nx: 0, ny: 0 }
            entryZoomRef.current *= Math.exp(-4.5 * dt)
            if (entryZoomRef.current < 0.0005) entryZoomRef.current = 0

            const targetPanX = activeRef.current ? -ptr.nx * 6 : 0
            const targetPanY = activeRef.current ? ptr.ny * 4 : 0
            const lerp = Math.min(1, dt * 5.0)
            curPanX += (targetPanX - curPanX) * lerp
            curPanY += (targetPanY - curPanY) * lerp

            const scale = 1.035 + entryZoomRef.current
            imgWrap.style.transform = `translate3d(${curPanX.toFixed(2)}px, ${curPanY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`

            const moving =
                entryZoomRef.current > 0.0005 ||
                Math.abs(targetPanX - curPanX) > 0.08 ||
                Math.abs(targetPanY - curPanY) > 0.08

            if (moving) {
                settledFrames = 0
                rafId = requestAnimationFrame(animate)
            } else {
                settledFrames += 1
                if (settledFrames < 4) {
                    rafId = requestAnimationFrame(animate)
                }
            }
        }

        const startLoop = () => {
            settledFrames = 0
            if (!rafId && !disposed) {
                lastTime = performance.now()
                rafId = requestAnimationFrame(animate)
            }
        }
        wakeRef.current = startLoop
        if (wakeSignalRef) {
            wakeSignalRef.current = startLoop
        }

        if (activeRef.current) startLoop()

        return () => {
            disposed = true
            cancelAnimationFrame(rafId)
            if (wakeSignalRef && wakeSignalRef.current === startLoop) {
                wakeSignalRef.current = null
            }
        }
    }, [pointerRef, wakeSignalRef])

    useEffect(() => {
        activeRef.current = active
        if (wakeRef.current) wakeRef.current()
    }, [active])

    useEffect(() => {
        if (triggerCount > 0) {
            entryZoomRef.current = 0.045
            if (wakeRef.current) wakeRef.current()
        }
    }, [triggerCount])

    return (
        <div className="relative h-full w-full overflow-hidden bg-[#c8c7c4]">
            <div
                ref={imgWrapRef}
                className="absolute inset-0"
                style={{ transform: 'translate3d(0px, 0px, 0) scale(1.035)' }}
            >
                <img
                    src="/stands-out-grass-4k.webp"
                    alt=""
                    decoding="async"
                    draggable={false}
                    className="h-full w-full object-cover select-none"
                />
            </div>
        </div>
    )
}
