import { useCallback, useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import Navbar from './Navbar.jsx'
import Hero from './Hero.jsx'
import Portfolio from './Portfolio.jsx'

export default function HeroWorkStage() {
    const reducedMotion = Boolean(useReducedMotion())
    const initialStage =
        typeof window !== 'undefined' && window.location.hash === '#werk' ? 'projects' : 'hero'
    const [stage, setStage] = useState(initialStage) // 'hero' | 'projects'
    const [enterTrigger, setEnterTrigger] = useState(initialStage === 'projects' ? 1 : 0)

    const stageRef = useRef(initialStage)
    const wheelLockUntilRef = useRef(0)
    const touchStartYRef = useRef(null)

    const enterProjects = useCallback(() => {
        if (stageRef.current === 'projects') return
        stageRef.current = 'projects'
        setStage('projects')
        setEnterTrigger((n) => n + 1)
        // Brief grace window so the initial scroll flick doesn't spin the carousel mid fly-in
        wheelLockUntilRef.current = performance.now() + (reducedMotion ? 0 : 650)
    }, [reducedMotion])

    const returnToHero = useCallback(() => {
        stageRef.current = 'hero'
        setStage('hero')
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }, [])

    const handleGoProjects = useCallback(() => {
        if (window.scrollY > 4) {
            window.scrollTo({ top: 0, behavior: 'smooth' })
        }
        enterProjects()
    }, [enterProjects])

    const handleNavigateDown = useCallback(() => {
        const about = document.getElementById('over')
        if (about) {
            about.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' })
        }
    }, [reducedMotion])

    // On Hero at scrollY = 0: a single gentle downward scrollwheel flick or upward swipe auto-completes the entire fly-in transition!
    useEffect(() => {
        const onWheel = (e) => {
            if (stageRef.current !== 'hero') return
            if (window.scrollY > 4) return
            if (e.deltaY > 4) {
                e.preventDefault()
                enterProjects()
            }
        }

        const onTouchStart = (e) => {
            if (stageRef.current !== 'hero' || window.scrollY > 4) {
                touchStartYRef.current = null
                return
            }
            touchStartYRef.current = e.touches[0]?.clientY ?? null
        }

        const onTouchMove = (e) => {
            if (stageRef.current !== 'hero') return
            if (window.scrollY > 4) return
            const curY = e.touches[0]?.clientY
            if (typeof curY !== 'number') return
            if (touchStartYRef.current === null) {
                touchStartYRef.current = curY
            }
            const dy = touchStartYRef.current - curY
            // Immediately prevent native downward page scrolling on Hero (matches PC wheel lock!)
            if (dy > 0) {
                e.preventDefault()
                if (dy > 18) {
                    touchStartYRef.current = null
                    enterProjects()
                }
            }
        }

        const onTouchEnd = () => {
            touchStartYRef.current = null
        }

        const onKeyDown = (e) => {
            if (stageRef.current !== 'hero' || window.scrollY > 4) return
            if (e.key === 'ArrowDown' || e.key === 'PageDown') {
                e.preventDefault()
                enterProjects()
            }
        }

        // Support direct #werk hash visits
        const onHashChange = () => {
            if (window.location.hash === '#werk') {
                handleGoProjects()
            }
        }

        window.addEventListener('wheel', onWheel, { passive: false })
        window.addEventListener('touchstart', onTouchStart, { passive: true })
        window.addEventListener('touchmove', onTouchMove, { passive: false })
        window.addEventListener('touchend', onTouchEnd, { passive: true })
        window.addEventListener('touchcancel', onTouchEnd, { passive: true })
        window.addEventListener('keydown', onKeyDown)
        window.addEventListener('hashchange', onHashChange)

        return () => {
            window.removeEventListener('wheel', onWheel)
            window.removeEventListener('touchstart', onTouchStart)
            window.removeEventListener('touchmove', onTouchMove)
            window.removeEventListener('touchend', onTouchEnd)
            window.removeEventListener('touchcancel', onTouchEnd)
            window.removeEventListener('keydown', onKeyDown)
            window.removeEventListener('hashchange', onHashChange)
        }
    }, [enterProjects, handleGoProjects])

    const isHero = stage === 'hero'
    const isProjects = stage === 'projects'

    return (
        <div id="werk" className="relative h-[100svh] w-full overflow-hidden bg-canvas">
            <Navbar onGoHero={returnToHero} onGoProjects={handleGoProjects} />

            {/* Hero Layer: zooms out noticeably deeper into the void before Projects rush past the lens.
                Keep filter unset at rest so Chromium never breaks .hero-focus-blur backdrop-filter inside reveal scenes! */}
            <div
                aria-hidden={!isHero}
                className={`absolute inset-0 z-10 touch-none transition-[opacity,scale,visibility] duration-[780ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isHero
                        ? 'visible pointer-events-auto opacity-100'
                        : 'invisible pointer-events-none scale-[0.80] opacity-0'
                }`}
            >
                <Hero active={isHero} onViewWork={handleGoProjects} />
            </div>

            {/* Projects Lens / Grid Layer: brief head-start for Hero zoom-out, then rushes in from behind camera */}
            <div
                aria-hidden={!isProjects}
                className={`absolute inset-0 z-20 transition-[opacity,visibility] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    isProjects
                        ? 'visible pointer-events-auto opacity-100 delay-[120ms]'
                        : 'invisible pointer-events-none opacity-0 delay-0'
                }`}
            >
                <Portfolio
                    embedded
                    active={isProjects}
                    enterTrigger={enterTrigger}
                    wheelLockUntilRef={wheelLockUntilRef}
                    onNavigateDown={handleNavigateDown}
                />
            </div>
        </div>
    )
}
