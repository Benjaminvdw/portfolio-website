import { useState } from 'react'
import { AlertCircle, Check } from 'lucide-react'
import github from '../assets/github-142-svgrepo-com.svg'
import linkedin from '../assets/linkedin-161-svgrepo-com.svg'
import sigilOrganic2 from '../assets/sigils/sigil-organic-2.png'
import SigilLayer from './SigilLayer.jsx'
import { useLanguage } from '../hooks/useLanguage'
import { onHoverLightMove } from '../utils/hoverLight'

const fieldClass =
    'w-full rounded-sm border-0 bg-raised px-4 py-3 text-sm text-ink placeholder:text-muted transition-colors duration-150 ease-out hover:bg-raised-hover/70 focus-visible:outline-2 focus-visible:outline-accent'
const labelClass = 'mb-2 block text-sm text-secondary'

export default function Contact() {
    const { t } = useLanguage()
    const [status, setStatus] = useState('idle') // idle | submitting | success | error

    const handleSubmit = async (e) => {
        e.preventDefault()
        setStatus('submitting')

        const data = Object.fromEntries(new FormData(e.target).entries())

        try {
            const res = await fetch('https://formsubmit.co/ajax/Benjaminvanderwesten@gmail.com', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                },
                body: JSON.stringify({
                    name: data.name,
                    email: data.email,
                    message: data.message,
                    _honey: data._honey,
                    _subject: 'Nieuw bericht via portfolio',
                }),
            })
            setStatus(res.ok ? 'success' : 'error')
        } catch {
            setStatus('error')
        }
    }

    return (
        <footer id="contact" className="surface-contact-fade relative overflow-hidden text-ink">
            {/* Whisper-faint organic cyber-sigil tucked into the lower-left edge of the deep footer */}
            <SigilLayer
                src={sigilOrganic2}
                className="absolute -bottom-16 -left-16 h-[460px] w-[260px] rotate-12 opacity-[0.06] sm:-left-4 sm:h-[520px] sm:w-[300px]"
            />

            <div className="relative z-10 mx-auto grid max-w-5xl gap-12 px-6 py-24 md:grid-cols-2">
                <div>
                    <h2 className="font-script text-5xl leading-[1.08] font-normal tracking-normal text-ink sm:text-6xl">
                        {t.contact.title}
                    </h2>
                    <p className="mt-6 max-w-md text-base leading-7 text-secondary">
                        {t.contact.subtitle}
                    </p>
                    <a
                        href="mailto:Benjaminvanderwesten@gmail.com"
                        className="mt-8 inline-block break-all text-lg font-medium text-ink underline decoration-ink/25 underline-offset-4 transition-colors duration-150 ease-out hover:text-accent hover:decoration-accent"
                    >
                        Benjaminvanderwesten@gmail.com
                    </a>
                    <div className="mt-8 flex gap-3">
                        <a
                            href="https://github.com/Benjaminvdw"
                            target="_blank"
                            rel="noreferrer"
                            aria-label="GitHub"
                            onMouseMove={onHoverLightMove}
                            className="surface-metal grid h-10 w-10 place-items-center rounded-sm transition-[background-color,transform] duration-150 ease-out active:scale-[0.98]"
                        >
                            <img src={github} alt="" className="h-[18px] w-[18px] opacity-80 invert" />
                        </a>
                        <a
                            href="https://www.linkedin.com/in/benjamin-van-der-westen-834265333/"
                            target="_blank"
                            rel="noreferrer"
                            aria-label="LinkedIn"
                            onMouseMove={onHoverLightMove}
                            className="surface-metal grid h-10 w-10 place-items-center rounded-sm transition-[background-color,transform] duration-150 ease-out active:scale-[0.98]"
                        >
                            <img src={linkedin} alt="" className="h-[18px] w-[18px] opacity-80 invert" />
                        </a>
                    </div>
                </div>

                <div className="rounded-sm bg-card p-6">
                    {status === 'success' ? (
                        <div className="flex h-full flex-col items-start justify-center py-8" role="status">
                            <span className="grid h-10 w-10 place-items-center rounded-sm bg-ok/15 text-ok">
                                <Check size={16} strokeWidth={1.5} aria-hidden="true" />
                            </span>
                            <h3 className="mt-6 text-2xl font-medium text-ink">{t.contact.successTitle}</h3>
                            <p className="mt-2 text-sm leading-6 text-secondary">{t.contact.successSubtitle}</p>
                            <button
                                type="button"
                                onClick={() => setStatus('idle')}
                                onMouseMove={onHoverLightMove}
                                className="nav-item mt-8 cursor-pointer rounded-sm px-3 py-2 text-sm font-medium text-ink transition-[background-color,color] duration-150 ease-out"
                            >
                                {t.contact.sendAnother}
                            </button>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                            {status === 'error' && (
                                <div
                                    role="alert"
                                    className="flex items-center gap-2 rounded-sm bg-danger/10 px-4 py-3 text-sm text-danger"
                                >
                                    <AlertCircle size={16} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
                                    <span>{t.contact.error}</span>
                                </div>
                            )}
                            <div>
                                <label htmlFor="name" className={labelClass}>{t.contact.name}</label>
                                <input required type="text" name="name" id="name" className={fieldClass} placeholder={t.contact.namePlaceholder} />
                            </div>
                            <div>
                                <label htmlFor="email" className={labelClass}>{t.contact.email}</label>
                                <input required type="email" name="email" id="email" className={fieldClass} placeholder={t.contact.emailPlaceholder} />
                            </div>
                            <div>
                                <label htmlFor="message" className={labelClass}>{t.contact.message}</label>
                                <textarea required name="message" id="message" rows="4" className={`${fieldClass} resize-none`} placeholder={t.contact.messagePlaceholder}></textarea>
                            </div>
                            {/* formsubmit.co requires a honeypot to prevent spam */}
                            <input type="text" name="_honey" tabIndex={-1} autoComplete="off" className="hidden" />
                            <button
                                type="submit"
                                disabled={status === 'submitting'}
                                onMouseMove={onHoverLightMove}
                                className="btn-primary mt-2 min-h-12 cursor-pointer rounded-sm px-6 py-3 text-sm font-medium transition-[background-color,transform] duration-150 ease-out active:scale-[0.98] disabled:opacity-50"
                            >
                                {status === 'submitting' ? t.contact.sending : t.contact.send}
                            </button>
                        </form>
                    )}
                </div>
            </div>
            <p className="relative z-10 py-8 text-center text-xs tabular-nums text-muted">
                © {new Date().getFullYear()} Benjamin van der Westen
            </p>
        </footer>
    )
}
