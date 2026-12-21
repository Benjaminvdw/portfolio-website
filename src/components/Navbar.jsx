import signature from '../assets/signature.png'
import { useLanguage } from '../hooks/useLanguage'
import { onHoverLightMove } from '../utils/hoverLight'
import SplitFlapText from './SplitFlapText.jsx'

export default function Navbar({ onGoHero, onGoProjects } = {}) {
    const { t, lang, setLang, locales } = useLanguage()
    const links = [
        { href: '#werk', label: t.nav.work, isWork: true },
        { href: '#over', label: t.nav.about, isWork: false },
    ]

    return (
        <header className="absolute inset-x-0 top-0 z-40 overflow-x-clip">
            <nav className="mx-auto flex min-h-16 max-w-5xl items-center justify-between gap-1 px-3 sm:gap-4 sm:px-6">
                <a
                    href="#"
                    aria-label="Benjamin van der Westen"
                    onClick={(e) => {
                        if (onGoHero) {
                            e.preventDefault()
                            onGoHero()
                        }
                    }}
                    onMouseMove={onHoverLightMove}
                    className="nav-item shrink-0 rounded-sm px-1 py-1.5 transition-[background-color,transform] duration-150 ease-out active:scale-[0.98] sm:px-2"
                >
                    <img
                        src={signature}
                        alt=""
                        className="h-8 w-auto select-none sm:h-11"
                    />
                </a>

                <div className="flex min-w-0 items-center gap-0.5 text-xs sm:gap-2 sm:text-sm">
                    {links.map((link) => (
                        <a
                            key={link.href}
                            href={link.href}
                            onClick={(e) => {
                                if (link.isWork && onGoProjects) {
                                    e.preventDefault()
                                    onGoProjects()
                                }
                            }}
                            onMouseMove={onHoverLightMove}
                            className="nav-item whitespace-nowrap rounded-sm px-1.5 py-1.5 text-secondary transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.98] sm:px-3 sm:py-2"
                        >
                            <SplitFlapText
                                text={link.label}
                                animateOnMount
                                hoverCascade
                                hoverIndividual
                                staggerMs={30}
                                cycles={2}
                                flipDurationMs={140}
                            />
                        </a>
                    ))}
                    <a
                        href="#contact"
                        onMouseMove={onHoverLightMove}
                        className="nav-item whitespace-nowrap rounded-sm px-1.5 py-1.5 font-medium text-ink transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.98] sm:px-3 sm:py-2"
                    >
                        <SplitFlapText
                            text={t.nav.contact}
                            animateOnMount
                            hoverCascade
                            hoverIndividual
                            staggerMs={30}
                            cycles={2}
                            flipDurationMs={140}
                        />
                    </a>
                    <div
                        className="ml-0.5 flex shrink-0 items-center gap-0.5 py-1 text-[11px] font-medium sm:ml-1 sm:gap-1 sm:p-1 sm:text-xs"
                        role="group"
                        aria-label="Language"
                    >
                        {Object.entries(locales).map(([code, locale]) => (
                            <button
                                key={code}
                                type="button"
                                onClick={() => setLang(code)}
                                onMouseMove={onHoverLightMove}
                                aria-pressed={lang === code}
                                aria-label={locale.name}
                                lang={code}
                                className={`nav-item cursor-pointer rounded-sm px-1.5 py-1 transition-[background-color,color] duration-150 ease-out sm:px-2 ${
                                    lang === code
                                        ? 'bg-raised text-ink'
                                        : 'text-muted hover:text-ink'
                                }`}
                            >
                                {locale.label}
                            </button>
                        ))}
                    </div>
                </div>
            </nav>
        </header>
    )
}
