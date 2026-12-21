import { useCallback, useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'

const FLAP_POOL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'

function randomFlapChar(avoid, matchLower) {
    const upperAvoid = (avoid || '').toUpperCase()
    let pick = FLAP_POOL[Math.floor(Math.random() * FLAP_POOL.length)]
    if (pick === upperAvoid) {
        pick = FLAP_POOL[(FLAP_POOL.indexOf(pick) + 7) % FLAP_POOL.length]
    }
    return matchLower ? pick.toLowerCase() : pick
}

function SplitFlapChar({
    targetChar,
    flipToken,
    staggerMs,
    cycles = 2,
    flipDurationMs = 150,
    interactive = false,
}) {
    const [flap, setFlap] = useState(() => ({
        from: targetChar,
        to: targetChar,
        step: 0,
        active: false,
    }))
    const timersRef = useRef([])
    const lastTokenRef = useRef(0)
    const activeRef = useRef(false)
    const charRef = useRef(targetChar)

    const clearAllTimers = useCallback(() => {
        for (const id of timersRef.current) window.clearTimeout(id)
        timersRef.current = []
    }, [])

    const runFlapSequence = useCallback(
        (startChar, endChar, delayMs, numCycles) => {
            clearAllTimers()
            if (endChar === ' ' || endChar === '\u00A0') {
                activeRef.current = false
                setFlap({ from: endChar, to: endChar, step: 0, active: false })
                return
            }

            const isLower = endChar === endChar.toLowerCase() && endChar !== endChar.toUpperCase()
            const sequence = []
            let current = startChar && startChar !== ' ' ? startChar : randomFlapChar(endChar, isLower)

            for (let c = 0; c < numCycles; c++) {
                const isLast = c === numCycles - 1
                const next = isLast ? endChar : randomFlapChar(endChar, isLower)
                sequence.push({ from: current, to: next })
                current = next
            }

            const startTimer = window.setTimeout(() => {
                activeRef.current = true
                sequence.forEach((pair, idx) => {
                    const stepTimer = window.setTimeout(() => {
                        setFlap((prev) => ({
                            from: pair.from,
                            to: pair.to,
                            step: prev.step + 1,
                            active: true,
                        }))
                    }, idx * flipDurationMs)
                    timersRef.current.push(stepTimer)
                })

                const doneTimer = window.setTimeout(() => {
                    activeRef.current = false
                    setFlap((prev) => ({
                        from: endChar,
                        to: endChar,
                        step: prev.step,
                        active: false,
                    }))
                }, sequence.length * flipDurationMs + 20)
                timersRef.current.push(doneTimer)
            }, delayMs)

            timersRef.current.push(startTimer)
        },
        [clearAllTimers, flipDurationMs]
    )

    useEffect(() => {
        const charChanged = charRef.current !== targetChar
        const tokenChanged = lastTokenRef.current !== flipToken
        const prevDisplayed = charRef.current
        charRef.current = targetChar
        lastTokenRef.current = flipToken

        if (tokenChanged || charChanged) {
            const startChar = charChanged ? prevDisplayed : targetChar
            runFlapSequence(startChar, targetChar, staggerMs, cycles)
        }
    }, [targetChar, flipToken, staggerMs, cycles, runFlapSequence])

    useEffect(() => clearAllTimers, [clearAllTimers])

    const handleCharEnter = () => {
        if (!interactive || activeRef.current) return
        if (targetChar === ' ' || targetChar === '\u00A0') return
        runFlapSequence(targetChar, targetChar, 0, 1)
    }

    if (targetChar === ' ') {
        return <span aria-hidden="true" className="inline-block w-[0.28em]">&nbsp;</span>
    }

    return (
        <span
            aria-hidden="true"
            onPointerEnter={handleCharEnter}
            className="split-flap-cell relative inline-block align-baseline"
        >
            {/* Invisible spacer preserving exact native font kerning & line height */}
            <span className="invisible select-none">{targetChar}</span>

            {flap.active ? (
                <span key={flap.step} className="split-flap-stage pointer-events-none absolute inset-0">
                    {/* Upper static half: reveals the incoming character */}
                    <span className="split-flap-half split-flap-top-static">{flap.to}</span>
                    {/* Lower static half: holds the outgoing character until bottom flap slaps down */}
                    <span className="split-flap-half split-flap-bottom-static">{flap.from}</span>
                    {/* Hinged top half flipping down (-90deg) */}
                    <span
                        className="split-flap-half split-flap-top-flip"
                        style={{ animationDuration: `${flipDurationMs}ms` }}
                    >
                        {flap.from}
                    </span>
                    {/* Hinged bottom half slapping into place (90deg -> 0deg) */}
                    <span
                        className="split-flap-half split-flap-bottom-flip"
                        style={{ animationDuration: `${flipDurationMs}ms` }}
                    >
                        {flap.to}
                    </span>
                    {/* Subtle mechanical horizontal hinge crease visible only during flip */}
                    <span className="split-flap-seam" />
                </span>
            ) : (
                <span className="pointer-events-none absolute inset-0">{flap.to}</span>
            )}
        </span>
    )
}

export default function SplitFlapText({
    text,
    trigger = 0,
    animateOnMount = false,
    hoverCascade = false,
    hoverIndividual = false,
    staggerMs = 28,
    cycles = 2,
    flipDurationMs = 150,
    className = '',
}) {
    const reducedMotion = Boolean(useReducedMotion())
    const [hoverToken, setHoverToken] = useState(0)
    const mountToken = animateOnMount ? 1 : 0

    if (reducedMotion) {
        return <span className={className}>{text}</span>
    }

    const combinedToken = mountToken + trigger + hoverToken
    const chars = Array.from(text || '')

    return (
        <span
            aria-label={text}
            onPointerEnter={() => {
                if (hoverCascade) {
                    setHoverToken((n) => n + 1)
                }
            }}
            className={`inline-flex items-baseline ${className}`}
        >
            {chars.map((ch, idx) => (
                <SplitFlapChar
                    key={idx}
                    targetChar={ch}
                    flipToken={combinedToken}
                    staggerMs={idx * staggerMs}
                    cycles={cycles}
                    flipDurationMs={flipDurationMs}
                    interactive={hoverIndividual}
                />
            ))}
        </span>
    )
}
