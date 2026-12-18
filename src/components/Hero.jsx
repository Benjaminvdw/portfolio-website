import { motion, useReducedMotion } from 'framer-motion'
import { ArrowDown } from 'lucide-react'
import Hero3DChromeStar from './Hero3DChromeStar.jsx'
import StretchHeadline from './StretchHeadline.jsx'
import SigilLayer from './SigilLayer.jsx'
import ScrapedMetalBg from './ScrapedMetalBg.jsx'
import sigilDotsWide from '../assets/sigils/sigil-dots-wide.png'
import sigilOrganic1 from '../assets/sigils/sigil-organic-1.png'
import { useLanguage } from '../hooks/useLanguage'
import { onHoverLightMove } from '../utils/hoverLight'

const ease = [0.22, 1, 0.36, 1]

export default function Hero() {
    const { t, lang } = useLanguage()
    const prefersReducedMotion = Boolean(useReducedMotion())

    const rise = (i) =>
        prefersReducedMotion
            ? { initial: false, animate: { opacity: 1, y: 0 } }
            : {
                  initial: { opacity: 0, y: 10 },
                  animate: { opacity: 1, y: 0 },
                  transition: { duration: 0.42, ease, delay: 0.08 + i * 0.06 },
              }

    return (
        <section className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-hidden px-6 pt-24 pb-8">
            {/* Sleek scraped metallic sheen feathered into the wide open outer zones, keeping the center clear */}
            <ScrapedMetalBg
                maskClassName="metal-mask-hero-outer"
                className="absolute inset-0 opacity-[0.42]"
            />

            {/* Whisper-faint upright sigils placed strictly in the empty outer corners (opposite the 2 stars) */}
            <SigilLayer
                src={sigilOrganic1}
                className="absolute top-16 -left-20 hidden h-[460px] w-[200px] opacity-[0.05] lg:block"
            />
            <SigilLayer
                src={sigilDotsWide}
                className="absolute -right-28 bottom-10 hidden h-[260px] w-[560px] opacity-[0.055] lg:block"
            />

            {/* Anchored to the full hero viewport so stretching headline letters never shifts the stars */}
            <Hero3DChromeStar paused={prefersReducedMotion} label={t.hero.sceneLabel} />

            <div className="relative z-10 mx-auto my-auto flex w-full max-w-5xl flex-col items-center py-12 text-center">
                <StretchHeadline
                    key={lang}
                    lines={t.hero.lines}
                    fullText={t.hero.fullTitle}
                    reducedMotion={prefersReducedMotion}
                />

                <motion.div {...rise(1)} className="relative z-10 mt-10 flex flex-wrap items-center justify-center gap-3">
                    <a
                        href="#werk"
                        onMouseMove={onHoverLightMove}
                        className="btn-primary inline-flex min-h-12 items-center justify-center rounded-sm px-6 py-3 text-sm font-medium transition-[background-color,transform] duration-150 ease-out active:scale-[0.98]"
                    >
                        {t.hero.viewWork}
                    </a>
                    <a
                        href="#contact"
                        onMouseMove={onHoverLightMove}
                        className="surface-metal inline-flex min-h-12 items-center justify-center rounded-sm px-6 py-3 text-sm font-medium text-ink transition-[background-color,transform] duration-150 ease-out active:scale-[0.98]"
                    >
                        {t.hero.contact}
                    </a>
                </motion.div>
            </div>

            {/* Bottom-center magnetic lock point (blue ball cursor locks onto this point and reveals downward arrow) */}
            <div className="relative z-10 flex justify-center">
                <a
                    href="#werk"
                    data-cursor-lock="down"
                    data-cursor-locked="false"
                    aria-label={t.hero.scrollToWork}
                    className="hero-lock-point group relative grid h-20 w-20 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-accent"
                >
                    <span
                        aria-hidden="true"
                        className="hero-lock-dot hidden h-2 w-2 rounded-full bg-ink/80 transition-[opacity,transform] duration-200 ease-out [@media(hover:hover)_and_(pointer:fine)]:block"
                    />
                    <span
                        aria-hidden="true"
                        className="hero-lock-fallback grid h-11 w-11 place-items-center rounded-full bg-accent text-canvas transition-[opacity,transform] duration-200 ease-out [@media(hover:hover)_and_(pointer:fine)]:pointer-events-none [@media(hover:hover)_and_(pointer:fine)]:absolute [@media(hover:hover)_and_(pointer:fine)]:scale-75 [@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-focus-visible:scale-100 [@media(hover:hover)_and_(pointer:fine)]:group-focus-visible:opacity-100"
                    >
                        <ArrowDown size={16} strokeWidth={1.5} />
                    </span>
                </a>
            </div>
        </section>
    )
}
