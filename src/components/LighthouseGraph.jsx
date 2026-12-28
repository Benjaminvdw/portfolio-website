import { useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { useLanguage } from '../hooks/useLanguage'

const TOTAL_CELLS = 20

// 5-step Nocturne midnight-plum to dusty-lavender ramp matching benjaminvdw.dev's theme tokens
const LEVEL_COLORS = [
    '#161426', // 0 (empty / card)
    '#262240', // 1 (raised)
    '#514c73', // 2 (dusk)
    '#857ca6', // 3 (accent)
    '#c4bddb', // 4 (bright lavender peak)
]

function cellColor(cellIndex, filledCells) {
    if (cellIndex >= filledCells) return LEVEL_COLORS[0]
    const ratio = cellIndex / (TOTAL_CELLS - 1)
    if (ratio < 0.25) return LEVEL_COLORS[1]
    if (ratio < 0.5) return '#3b355c'
    if (ratio < 0.72) return LEVEL_COLORS[2]
    if (ratio < 0.88) return LEVEL_COLORS[3]
    return LEVEL_COLORS[4]
}

export default function LighthouseGraph({ data, auditHref = null }) {
    const { t } = useLanguage()
    const [activeIndex, setActiveIndex] = useState(0)

    if (!data?.hosts?.length) return null

    const lh = t.portfolio.lighthouse
    const host = data.hosts[activeIndex] || data.hosts[0]
    const rows = [
        { key: 'performance', label: lh.categories.performance, score: host.scores.performance },
        { key: 'accessibility', label: lh.categories.accessibility, score: host.scores.accessibility },
        { key: 'bestPractices', label: lh.categories.bestPractices, score: host.scores.bestPractices },
        { key: 'seo', label: lh.categories.seo, score: host.scores.seo },
    ]
    const total = rows.reduce((sum, r) => sum + r.score, 0)

    return (
        <div className="w-full max-w-4xl">
            {/* GitHub-style header row outside the bordered graph box */}
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium tracking-tight text-ink">
                    {total}/400 {lh.title}
                </p>

                <div
                    role="tablist"
                    aria-label={lh.hostToggle}
                    className="flex items-center gap-1 rounded-sm border border-ink/10 bg-canvas/70 p-0.5 text-[11px]"
                >
                    {data.hosts.map((item, idx) => {
                        const isActive = idx === activeIndex
                        return (
                            <button
                                key={item.domain}
                                type="button"
                                role="tab"
                                aria-selected={isActive}
                                onClick={() => setActiveIndex(idx)}
                                className={`cursor-pointer rounded-[2px] px-2 py-0.5 font-medium transition-colors duration-200 ${
                                    isActive
                                        ? 'bg-raised text-ink'
                                        : 'text-secondary/70 hover:text-ink'
                                }`}
                            >
                                {item.domain}
                            </button>
                        )
                    })}
                </div>
            </div>

            {/* Bordered contribution-style matrix card */}
            <div className="rounded-md border border-ink/12 bg-canvas/90 px-4 py-4 sm:px-5 sm:py-4.5">
                {/* Top axis markers aligned over the 20-column cell grid */}
                <div className="mb-2 flex items-center gap-3 sm:gap-4">
                    <span className="w-24 shrink-0 sm:w-28" aria-hidden="true" />
                    <div className="flex flex-1 justify-between text-[11px] tabular-nums text-secondary/70">
                        <span>0</span>
                        <span>25</span>
                        <span>50</span>
                        <span>75</span>
                        <span>100</span>
                    </div>
                    <span className="w-8 shrink-0" aria-hidden="true" />
                </div>

                {/* 4 category rows */}
                <div className="space-y-2">
                    {rows.map((row) => {
                        const filled = Math.round((row.score / 100) * TOTAL_CELLS)
                        return (
                            <div key={row.key} className="flex items-center gap-3 sm:gap-4">
                                <span className="w-24 shrink-0 truncate text-xs text-secondary sm:w-28">
                                    {row.label}
                                </span>

                                <div
                                    role="img"
                                    aria-label={`${row.label}: ${row.score} / 100`}
                                    className="grid flex-1 grid-cols-20 gap-[3px]"
                                >
                                    {Array.from({ length: TOTAL_CELLS }, (_, idx) => (
                                        <span
                                            key={idx}
                                            title={`${row.label}: ${row.score}/100`}
                                            style={{ backgroundColor: cellColor(idx, filled) }}
                                            className="aspect-square w-full rounded-[2px] ring-1 ring-inset ring-ink/[0.07] transition-[filter] duration-150 hover:brightness-125"
                                        />
                                    ))}
                                </div>

                                <span className="w-8 shrink-0 text-right text-xs font-medium tabular-nums text-ink">
                                    {row.score}
                                </span>
                            </div>
                        )
                    })}
                </div>

                {/* Footer strip: real measured vitals on the left, 5-step intensity legend on the right */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-ink/8 pt-3 text-[11px] text-secondary/75">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
                        <span>{host.vitals}</span>
                        {auditHref && (
                            <a
                                href={auditHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-0.5 text-ink/85 underline-offset-4 transition-colors hover:text-accent hover:underline"
                            >
                                {lh.auditLink}
                                <ArrowUpRight size={11} strokeWidth={1.75} />
                            </a>
                        )}
                    </div>

                    <div className="ml-auto flex items-center gap-1.5">
                        <span>{lh.less}</span>
                        <span className="flex items-center gap-[3px]" aria-hidden="true">
                            {LEVEL_COLORS.map((color) => (
                                <span
                                    key={color}
                                    style={{ backgroundColor: color }}
                                    className="h-2.5 w-2.5 rounded-[2px] ring-1 ring-inset ring-ink/[0.08]"
                                />
                            ))}
                        </span>
                        <span>{lh.more}</span>
                    </div>
                </div>
            </div>
        </div>
    )
}
