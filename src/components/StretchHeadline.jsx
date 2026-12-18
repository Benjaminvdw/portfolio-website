import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import ChromeScriptWord from './ChromeScriptWord.jsx'

// Razor-sharp, beveled Y2K chrome 5-pointed star replacing the apostrophe in "Let's"
function ChromeApostropheStar() {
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
                        <stop offset="0%" stopColor="#ffffff" />
                        <stop offset="35%" stopColor="#f1eff7" />
                        <stop offset="68%" stopColor="#857ca6" />
                        <stop offset="100%" stopColor="#514c73" />
                    </linearGradient>
                    <linearGradient id={coreGradId} x1="15%" y1="10%" x2="85%" y2="90%">
                        <stop offset="0%" stopColor="#b8b2cc" />
                        <stop offset="38%" stopColor="#262240" />
                        <stop offset="68%" stopColor="#161426" />
                        <stop offset="100%" stopColor="#f1eff7" />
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
                    fill="#ffffff"
                    fillOpacity="0.88"
                />
            </svg>
        </span>
    )
}

function StretchGlyph({
    char,
    initialStretch = 1,
    initialDelay = 0,
    hoverStretch = 2.15,
    isAccentPeriod = false,
    chrome = false,
    reducedMotion = false,
}) {
    const spanRef = useRef(null)

    const [settled, setSettled] = useState(() => reducedMotion || initialStretch === 1)
    const [hovered, setHovered] = useState(false)

    // Measure each letter's natural unstretched width into --base-w (zero extra renders, exact kerning push)
    useLayoutEffect(() => {
        const el = spanRef.current
        if (!el) return
        const measure = () => {
            const prevTransform = el.style.transform
            const prevMargin = el.style.marginInline
            const prevTransition = el.style.transition
            el.style.transition = 'none'
            el.style.transform = 'none'
            el.style.marginInline = '0px'
            const w = el.getBoundingClientRect().width
            if (w > 0) el.style.setProperty('--base-w', `${w}px`)
            el.style.transform = prevTransform
            el.style.marginInline = prevMargin
            el.style.transition = prevTransition
        }
        measure()
        window.addEventListener('resize', measure, { passive: true })
        document.fonts?.ready.then(measure)
        return () => window.removeEventListener('resize', measure)
    }, [])

    // Release load-in stretched distortion smoothly back to normal after a crisp editorial beat
    useEffect(() => {
        if (reducedMotion || initialStretch === 1) return
        const timer = window.setTimeout(() => {
            setSettled(true)
        }, 220 + initialDelay)
        return () => window.clearTimeout(timer)
    }, [initialDelay, initialStretch, reducedMotion])

    const activeScale = reducedMotion
        ? 1
        : hovered
          ? hoverStretch
          : settled
            ? 1
            : initialStretch

    // Slow ease-out on initial load recovery, snappy ease-out on hover stretch/relax
    const duration = !settled && !hovered ? '0ms' : hovered ? '320ms' : '860ms'

    return (
        <span
            ref={spanRef}
            onPointerEnter={(e) => {
                if (e.pointerType !== 'touch') setHovered(true)
            }}
            onPointerLeave={() => setHovered(false)}
            style={{
                transform: `scaleX(${activeScale})`,
                marginInline: `calc(${((activeScale - 1) / 2).toFixed(4)} * var(--base-w, 0.55em))`,
                transformOrigin: 'center center',
                transition: reducedMotion
                    ? 'none'
                    : `transform ${duration} cubic-bezier(0.22, 1, 0.36, 1), margin-inline ${duration} cubic-bezier(0.22, 1, 0.36, 1)`,
            }}
            className={`inline-block will-change-transform select-none ${
                isAccentPeriod ? 'text-accent' : chrome ? 'text-chrome-grain' : ''
            }`}
        >
            {char}
        </span>
    )
}

function renderWord(
    word,
    keyPrefix,
    { script = false, scriptChrome = false, chrome = false, accentPeriod = false, stretchMap = {}, reducedMotion = false }
) {
    if (scriptChrome) {
        return (
            <span key={keyPrefix} className="inline-flex items-baseline whitespace-nowrap">
                <ChromeScriptWord text={word} reducedMotion={reducedMotion} />
                {accentPeriod && (
                    <StretchGlyph
                        char="."
                        hoverStretch={1.8}
                        isAccentPeriod
                        reducedMotion={reducedMotion}
                    />
                )}
            </span>
        )
    }

    const hoverStretch = script ? 1.55 : 2.15
    const chars = Array.from(word)

    return (
        <span key={keyPrefix} className="inline-flex items-baseline whitespace-nowrap">
            <span
                className={`inline-flex items-baseline ${
                    script
                        ? 'font-script px-[0.06em] align-[-0.04em] text-[1.3em] leading-none font-normal tracking-normal text-ink'
                        : ''
                }`}
            >
                {chars.map((char, idx) => {
                    const key = `${keyPrefix}-${idx}`
                    if (char === "'") {
                        return <ChromeApostropheStar key={key} />
                    }
                    const spec = stretchMap[idx]
                    const isPeriod = char === '.' && idx === chars.length - 1
                    return (
                        <StretchGlyph
                            key={key}
                            char={char}
                            initialStretch={spec ? spec.scale : 1}
                            initialDelay={spec ? spec.delay : 0}
                            hoverStretch={isPeriod ? 1.8 : hoverStretch}
                            isAccentPeriod={isPeriod}
                            chrome={chrome && !isPeriod}
                            reducedMotion={reducedMotion}
                        />
                    )
                })}
            </span>
            {accentPeriod && (
                <StretchGlyph
                    char="."
                    hoverStretch={1.8}
                    isAccentPeriod
                    reducedMotion={reducedMotion}
                />
            )}
        </span>
    )
}

export default function StretchHeadline({ lines, fullText, reducedMotion = false }) {
    return (
        <h1
            aria-label={fullText}
            className="font-display relative z-10 flex flex-col items-center text-[clamp(2.125rem,1.15rem+5.2vw,5.5rem)] leading-[1.06] font-semibold tracking-[-0.03em] text-ink"
        >
            {lines.map((line, lineIdx) => (
                <span
                    key={lineIdx}
                    aria-hidden="true"
                    className="flex flex-wrap items-baseline justify-center gap-x-[0.26em] sm:flex-nowrap"
                >
                    {line.map((segment, segIdx) =>
                        renderWord(segment.text, `${lineIdx}-${segIdx}`, {
                            script: Boolean(segment.script),
                            scriptChrome: Boolean(segment.scriptChrome),
                            chrome: Boolean(segment.chrome),
                            accentPeriod: Boolean(segment.accentPeriod),
                            stretchMap: segment.stretch || {},
                            reducedMotion,
                        })
                    )}
                </span>
            ))}
        </h1>
    )
}
