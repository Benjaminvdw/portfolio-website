import { useEffect, useRef } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import Hero3DChromeStar from './Hero3DChromeStar.jsx'
import HeroSceneReveal from './HeroSceneReveal.jsx'
import StretchHeadline from './StretchHeadline.jsx'
import SigilLayer from './SigilLayer.jsx'
import ScrapedMetalBg from './ScrapedMetalBg.jsx'
import sigilDotsWide from '../assets/sigils/sigil-dots-wide.png'
import sigilOrganic1 from '../assets/sigils/sigil-organic-1.png'
import { useLanguage } from '../hooks/useLanguage'
import { onHoverLightMove } from '../utils/hoverLight'

const ease = [0.22, 1, 0.36, 1]

export default function Hero({ active = true, onViewWork }) {
    const { t, lang } = useLanguage()
    const prefersReducedMotion = Boolean(useReducedMotion())
    const heroRef = useRef(null)
    const bgLayerRef = useRef(null)
    const textLayerRef = useRef(null)
    const buttonsLayerRef = useRef(null)
    const pointerRef = useRef({ nx: 0, ny: 0 })

    // Layered mouse parallax differentiating background, 3D stars, headline text, and buttons
    useEffect(() => {
        const host = heroRef.current
        if (!host || prefersReducedMotion || !active) return
        if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return

        let rafId = 0
        let lastTime = performance.now()
        let curX = 0
        let curY = 0

        const tick = (now) => {
            rafId = 0
            const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05))
            lastTime = now

            const targetX = pointerRef.current.nx
            const targetY = pointerRef.current.ny
            const follow = 1 - Math.exp(-6.5 * dt)
            curX += (targetX - curX) * follow
            curY += (targetY - curY) * follow

            if (bgLayerRef.current) {
                bgLayerRef.current.style.transform = `translate3d(${(-curX * 6).toFixed(2)}px, ${(-curY * 4).toFixed(2)}px, 0)`
            }
            if (textLayerRef.current) {
                textLayerRef.current.style.transform = `translate3d(${(curX * 11).toFixed(2)}px, ${(curY * 7).toFixed(2)}px, 0)`
            }
            if (buttonsLayerRef.current) {
                buttonsLayerRef.current.style.transform = `translate3d(${(curX * 20).toFixed(2)}px, ${(curY * 13).toFixed(2)}px, 0)`
            }

            if (Math.hypot(targetX - curX, targetY - curY) > 0.002) {
                rafId = window.requestAnimationFrame(tick)
            }
        }

        const schedule = () => {
            if (!rafId) {
                lastTime = performance.now()
                rafId = window.requestAnimationFrame(tick)
            }
        }

        const onPointerMove = (e) => {
            if (e.pointerType === 'touch') return
            const rect = host.getBoundingClientRect()
            if (!rect.width || !rect.height) return
            pointerRef.current.nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2))
            pointerRef.current.ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2))
            schedule()
        }

        const onPointerLeave = () => {
            pointerRef.current.nx = 0
            pointerRef.current.ny = 0
            schedule()
        }

        host.addEventListener('pointermove', onPointerMove, { passive: true })
        host.addEventListener('pointerleave', onPointerLeave)

        return () => {
            if (rafId) window.cancelAnimationFrame(rafId)
            host.removeEventListener('pointermove', onPointerMove)
            host.removeEventListener('pointerleave', onPointerLeave)
        }
    }, [active, prefersReducedMotion])

    const rise = (i) =>
        prefersReducedMotion
            ? { initial: false, animate: { opacity: 1, y: 0 } }
            : {
                  initial: { opacity: 0, y: 10 },
                  animate: { opacity: 1, y: 0 },
                  transition: { duration: 0.42, ease, delay: 0.08 + i * 0.06 },
              }

    return (
        <section
            ref={heroRef}
            data-reveal-mode="idle"
            className="hero-reveal-host relative flex h-full min-h-[100svh] w-full flex-col justify-center overflow-hidden px-6 pt-20 pb-10"
        >
            {/* Dot-anchored circular peek & click-to-expand scenes over the Hero */}
            <HeroSceneReveal
                hostRef={heroRef}
                active={active}
                reducedMotion={prefersReducedMotion}
                label={t.hero.revealScene}
                grassLabel={t.hero.revealGrassScene}
                headlineLines={t.hero.lines}
            />

            {/* Deep background parallax plane: scraped metal sheen + subtle outer sigils */}
            <div ref={bgLayerRef} aria-hidden="true" className="pointer-events-none absolute inset-0 will-change-transform">
                <ScrapedMetalBg
                    maskClassName="metal-mask-hero-outer"
                    className="absolute inset-0 opacity-[0.42]"
                />
                <SigilLayer
                    src={sigilOrganic1}
                    className="absolute top-16 -left-20 hidden h-[460px] w-[200px] opacity-[0.05] lg:block"
                />
                <SigilLayer
                    src={sigilDotsWide}
                    className="absolute -right-28 bottom-10 hidden h-[260px] w-[560px] opacity-[0.055] lg:block"
                />
            </div>

            {/* 3D Chrome Stars with distinct foreground/midground depth parallax */}
            <Hero3DChromeStar
                paused={prefersReducedMotion || !active}
                pointerRef={pointerRef}
                label={t.hero.sceneLabel}
            />

            <div className="relative z-10 mx-auto my-auto flex w-full max-w-5xl flex-col items-center py-12 text-center">
                {/* Headline parallax layer */}
                <div ref={textLayerRef} className="w-full will-change-transform">
                    <StretchHeadline
                        key={lang}
                        lines={t.hero.lines}
                        fullText={t.hero.fullTitle}
                        reducedMotion={prefersReducedMotion}
                    />
                </div>

                {/* Action buttons parallax layer (distinct deeper foreground offset from headline text) */}
                <div ref={buttonsLayerRef} className="relative z-10 mt-10 will-change-transform">
                    <motion.div {...rise(1)} className="flex flex-wrap items-center justify-center gap-3">
                        <a
                            href="#werk"
                            onClick={(e) => {
                                if (onViewWork) {
                                    e.preventDefault()
                                    onViewWork()
                                }
                            }}
                            onMouseMove={onHoverLightMove}
                            className="btn-primary inline-flex min-h-12 min-w-[138px] items-center justify-center rounded-sm px-6 py-3 text-sm font-medium transition-[background-color,transform] duration-150 ease-out active:scale-[0.98]"
                        >
                            {t.hero.viewWork}
                        </a>
                        <a
                            href="/Benjamin-van-der-Westen-CV.pdf"
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={t.hero.cvLabel}
                            onMouseMove={onHoverLightMove}
                            className="surface-metal inline-flex min-h-12 min-w-[138px] items-center justify-center gap-1.5 rounded-sm px-6 py-3 text-sm font-medium text-ink transition-[background-color,transform] duration-150 ease-out active:scale-[0.98]"
                        >
                            {t.hero.cv}
                            <ArrowUpRight size={15} strokeWidth={1.65} aria-hidden="true" />
                        </a>
                        <a
                            href="#contact"
                            onMouseMove={onHoverLightMove}
                            className="surface-metal inline-flex min-h-12 min-w-[138px] items-center justify-center rounded-sm px-6 py-3 text-sm font-medium text-ink transition-[background-color,transform] duration-150 ease-out active:scale-[0.98]"
                        >
                            {t.hero.contact}
                        </a>
                    </motion.div>
                </div>
            </div>
        </section>
    )
}
