import { useReducedMotion } from 'framer-motion'
import portrait from '../assets/hero.png'
import AboutWaveBg from './AboutWaveBg.jsx'
import { useLanguage } from '../hooks/useLanguage'

export default function About() {
    const { t } = useLanguage()
    const prefersReducedMotion = Boolean(useReducedMotion())

    return (
        <section id="over" className="relative overflow-hidden py-24">
            <AboutWaveBg paused={prefersReducedMotion} />
            <div aria-hidden="true" className="about-text-scrim pointer-events-none absolute inset-0" />

            <div className="relative z-10 mx-auto grid max-w-5xl items-center gap-12 px-6 md:grid-cols-[7fr_5fr]">
                <div>
                    <h2 className="font-script text-5xl leading-[1.08] font-normal tracking-normal text-ink sm:text-6xl">
                        {t.about.title}
                    </h2>
                    <div className="mt-6 max-w-xl space-y-4 text-base leading-7 text-ink">
                        {t.about.body.map((paragraph) => (
                            <p key={paragraph}>{paragraph}</p>
                        ))}
                    </div>
                    <dl className="mt-10 max-w-xl divide-y divide-ink/[0.14] border-y border-ink/[0.14]">
                        {t.about.facts.map(([label, value]) => (
                            <div key={label} className="grid grid-cols-[128px_1fr] gap-4 py-3 text-sm">
                                <dt className="leading-6 text-secondary">{label}</dt>
                                <dd className="leading-6 font-medium text-ink">{value}</dd>
                            </div>
                        ))}
                    </dl>
                </div>

                <div className="overflow-hidden rounded-sm border border-ink/[0.08] bg-raised">
                    <img
                        src={portrait}
                        alt={t.about.photoAlt}
                        loading="lazy"
                        className="aspect-[4/5] w-full object-cover object-[50%_26%]"
                    />
                </div>
            </div>
        </section>
    )
}
