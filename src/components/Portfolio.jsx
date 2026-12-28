import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useReducedMotion } from 'framer-motion'
import { ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { siGithub } from 'simple-icons'
import { projects } from '../data/projects'
import { useLanguage } from '../hooks/useLanguage'
import { onHoverLightMove } from '../utils/hoverLight'
import ProjectLensCarousel from './ProjectLensCarousel.jsx'
import SplitFlapText from './SplitFlapText.jsx'
import LighthouseGraph from './LighthouseGraph.jsx'

function formatDomain(url) {
    try {
        return new URL(url).hostname.replace(/^www\./, '')
    } catch {
        return url
    }
}

export default function Portfolio({
    embedded = false,
    active = true,
    enterTrigger = 0,
    wheelLockUntilRef = null,
    onNavigateDown = null,
}) {
    const { t, lang } = useLanguage()
    const reducedMotion = Boolean(useReducedMotion())

    const [viewMode, setViewMode] = useState('lens') // 'lens' | 'grid'
    const [focusedProject, setFocusedProject] = useState(projects[0])
    const [selectedProject, setSelectedProject] = useState(null)
    const [modalVisible, setModalVisible] = useState(false)

    const videoRef = useRef(null)
    const gridScrollRef = useRef(null)
    const gridCardsRef = useRef(null)
    const closeTimerRef = useRef(null)
    const rafRef = useRef(0)

    // Smooth mouse parallax strictly on the project cards in Grid view (keeps toggle icons, text & nav stationary)
    useEffect(() => {
        const host = gridScrollRef.current
        if (!host || !active || viewMode !== 'grid' || reducedMotion) return
        if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return

        let rafId = 0
        let lastTime = performance.now()
        let targetX = 0
        let targetY = 0
        let curX = 0
        let curY = 0

        const tick = (now) => {
            rafId = 0
            const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05))
            lastTime = now
            const follow = 1 - Math.exp(-5.8 * dt)
            curX += (targetX - curX) * follow
            curY += (targetY - curY) * follow

            if (gridCardsRef.current) {
                gridCardsRef.current.style.transform = `translate3d(${(curX * 14).toFixed(2)}px, ${(curY * 9).toFixed(2)}px, 0)`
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
            targetX = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2))
            targetY = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2))
            schedule()
        }

        const onPointerLeave = () => {
            targetX = 0
            targetY = 0
            schedule()
        }

        host.addEventListener('pointermove', onPointerMove, { passive: true })
        host.addEventListener('pointerleave', onPointerLeave)

        return () => {
            if (rafId) window.cancelAnimationFrame(rafId)
            host.removeEventListener('pointermove', onPointerMove)
            host.removeEventListener('pointerleave', onPointerLeave)
        }
    }, [active, viewMode, reducedMotion])

    const clearTimers = useCallback(() => {
        if (closeTimerRef.current) {
            window.clearTimeout(closeTimerRef.current)
            closeTimerRef.current = null
        }
        if (rafRef.current) {
            window.cancelAnimationFrame(rafRef.current)
            rafRef.current = 0
        }
    }, [])

    const handleCloseProject = useCallback(() => {
        clearTimers()
        setModalVisible(false)
        window.dispatchEvent(new Event('cursor-mode-reset'))
        closeTimerRef.current = window.setTimeout(
            () => {
                setSelectedProject(null)
                closeTimerRef.current = null
            },
            reducedMotion ? 0 : 340
        )
    }, [clearTimers, reducedMotion])

    const handleOpenProject = useCallback(
        (project) => {
            if (!project) {
                handleCloseProject()
                return
            }
            clearTimers()
            setFocusedProject(project)
            setSelectedProject(project)

            if (reducedMotion) {
                setModalVisible(true)
                return
            }
            setModalVisible(false)
            rafRef.current = window.requestAnimationFrame(() => {
                rafRef.current = window.requestAnimationFrame(() => {
                    rafRef.current = 0
                    setModalVisible(true)
                })
            })
        },
        [clearTimers, handleCloseProject, reducedMotion]
    )

    const handleStepProject = useCallback(
        (delta) => {
            if (!selectedProject) return
            const idx = projects.findIndex((p) => p.id === selectedProject.id)
            const next = projects[((idx < 0 ? 0 : idx) + delta + projects.length) % projects.length]
            setSelectedProject(next)
            setFocusedProject(next)
        },
        [selectedProject]
    )

    useEffect(() => clearTimers, [clearTimers])

    // Lock background scroll & bind Escape when split project view is open
    useEffect(() => {
        if (!selectedProject) return
        const prevOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        const onKeyDown = (e) => {
            if (e.key === 'Escape') handleCloseProject()
            else if (e.key === 'ArrowRight') handleStepProject(1)
            else if (e.key === 'ArrowLeft') handleStepProject(-1)
        }
        window.addEventListener('keydown', onKeyDown)
        return () => {
            document.body.style.overflow = prevOverflow
            window.removeEventListener('keydown', onKeyDown)
        }
    }, [selectedProject, handleCloseProject, handleStepProject])

    // Keep showcase video strictly muted with zero volume whenever opened or switched
    useEffect(() => {
        const video = videoRef.current
        if (!video || !selectedProject) return
        video.muted = true
        video.volume = 0
        video.play().catch(() => {})
    }, [selectedProject])

    const activeBackdropProject = focusedProject || projects[0]
    const primaryHref = selectedProject ? selectedProject.url || selectedProject.github || null : null
    const activeVideoSrc = selectedProject?.video || null
    const selectedAuditHref = selectedProject?.auditPdf
        ? selectedProject.auditPdf[lang] || selectedProject.auditPdf.en
        : null

    return (
        <section
            id={embedded ? undefined : 'werk'}
            aria-label={t.portfolio.title}
            className={
                embedded
                    ? 'relative flex h-full w-full flex-col overflow-hidden bg-canvas pt-16'
                    : 'relative flex min-h-[100svh] w-full flex-col overflow-hidden bg-canvas pt-16'
            }
        >
            {/* Reactive softly blurred atmospheric backdrop tinted by the currently centered/hovered project */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
                {projects.map((p) => {
                    const isCurrent = activeBackdropProject?.id === p.id
                    return (
                        <img
                            key={p.id}
                            src={p.image}
                            alt=""
                            className={`absolute inset-0 h-full w-full scale-110 object-cover blur-[56px] saturate-[0.85] transition-opacity duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                isCurrent ? 'opacity-[0.22]' : 'opacity-0'
                            }`}
                        />
                    )
                })}
                <div className="absolute inset-0 bg-canvas/72" />
                <div className="work-lens-vignette absolute inset-0" />
                <div className="work-bottom-fade absolute inset-x-0 bottom-0 h-44" />
            </div>

            {/* Centered Lens / Grid view toggle bar */}
            <div className="relative z-20 mx-auto flex w-full max-w-5xl items-center justify-center px-6 pt-4 pb-3">
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setViewMode('lens')}
                        aria-pressed={viewMode === 'lens'}
                        aria-label={t.portfolio.viewLens}
                        title={t.portfolio.viewLens}
                        className={`cursor-pointer rounded-sm p-1.5 transition-colors duration-200 ${
                            viewMode === 'lens'
                                ? 'text-ink'
                                : 'text-secondary/45 hover:text-secondary'
                        }`}
                    >
                        <svg viewBox="0 0 22 14" fill="none" className="h-3.5 w-5" aria-hidden="true">
                            <rect
                                x="1"
                                y="3"
                                width="3.2"
                                height="8"
                                rx="0.6"
                                stroke="currentColor"
                                strokeWidth="1.25"
                            />
                            <rect
                                x="6.6"
                                y="1.2"
                                width="8.8"
                                height="11.6"
                                rx="0.8"
                                stroke="currentColor"
                                strokeWidth="1.35"
                            />
                            <rect
                                x="17.8"
                                y="3"
                                width="3.2"
                                height="8"
                                rx="0.6"
                                stroke="currentColor"
                                strokeWidth="1.25"
                            />
                        </svg>
                    </button>
                    <button
                        type="button"
                        onClick={() => setViewMode('grid')}
                        aria-pressed={viewMode === 'grid'}
                        aria-label={t.portfolio.viewGrid}
                        title={t.portfolio.viewGrid}
                        className={`cursor-pointer rounded-sm p-1.5 transition-colors duration-200 ${
                            viewMode === 'grid'
                                ? 'text-ink'
                                : 'text-secondary/45 hover:text-secondary'
                        }`}
                    >
                        <svg viewBox="0 0 16 14" fill="none" className="h-3.5 w-4" aria-hidden="true">
                            <rect x="1" y="1" width="5.8" height="5" rx="0.6" stroke="currentColor" strokeWidth="1.3" />
                            <rect x="9.2" y="1" width="5.8" height="5" rx="0.6" stroke="currentColor" strokeWidth="1.3" />
                            <rect x="1" y="8" width="5.8" height="5" rx="0.6" stroke="currentColor" strokeWidth="1.3" />
                            <rect x="9.2" y="8" width="5.8" height="5" rx="0.6" stroke="currentColor" strokeWidth="1.3" />
                        </svg>
                    </button>
                </div>
            </div>

            {/* VIEW 1 & VIEW 2: Keep WebGL Lens mounted for instant zero-reinit toggling between Lens and Grid */}
            <div className="relative z-10 min-h-0 flex-1">
                {/* VIEW 1: Concave Panoramic WebGL Optical Lens Filmstrip */}
                <div
                    aria-hidden={!active || viewMode !== 'lens'}
                    className={`absolute inset-0 flex flex-col transition-opacity duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        active && viewMode === 'lens'
                            ? 'pointer-events-auto opacity-100'
                            : 'pointer-events-none opacity-0'
                    }`}
                >
                    <div className="relative min-h-0 flex-1 w-full">
                        <ProjectLensCarousel
                            projects={projects}
                            active={active && viewMode === 'lens' && !selectedProject}
                            enterTrigger={enterTrigger}
                            wheelLockUntilRef={wheelLockUntilRef}
                            reducedMotion={reducedMotion}
                            onActiveProjectChange={setFocusedProject}
                            onSelectProject={handleOpenProject}
                        />
                    </div>

                    {/* Minimal editorial caption + clean bottom button to navigate further down to About */}
                    <div className="relative z-20 mx-auto flex flex-col items-center gap-4 pb-6 text-center">
                        {activeBackdropProject && (
                            <div className="pointer-events-none">
                                <p className="font-display text-lg font-medium tracking-tight text-ink">
                                    <SplitFlapText
                                        text={activeBackdropProject.title}
                                        trigger={enterTrigger}
                                        staggerMs={30}
                                        cycles={2}
                                        flipDurationMs={145}
                                    />
                                </p>
                                <p className="mt-0.5 text-xs text-secondary/75">
                                    {t.portfolio.subtitles[activeBackdropProject.id]}
                                </p>
                            </div>
                        )}
                        {onNavigateDown && (
                            <button
                                type="button"
                                onClick={onNavigateDown}
                                aria-label={t.nav.about}
                                title={t.nav.about}
                                className="group grid h-12 w-12 cursor-pointer place-items-center rounded-full bg-accent text-deep transition-[scale,transform,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-110 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                            >
                                <svg
                                    viewBox="0 0 36 36"
                                    fill="none"
                                    aria-hidden="true"
                                    className="h-7 w-7 rotate-90 transition-[translate,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0.5"
                                >
                                    <path
                                        d="M6.5 18H29.5M19.5 8.5C21.2 13.8 24.8 16.8 29.5 18C24.8 19.2 21.2 22.2 19.5 27.5"
                                        stroke="currentColor"
                                        strokeWidth="1.65"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    />
                                </svg>
                            </button>
                        )}
                    </div>
                </div>

                {/* VIEW 2: 2-Column Editorial Grid Mode (matching pivenilya.com grid screenshot!) */}
                <div
                    ref={gridScrollRef}
                    aria-hidden={!active || viewMode !== 'grid'}
                    className={`absolute inset-0 overflow-y-auto overscroll-contain px-6 pt-3 pb-10 transition-opacity duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        active && viewMode === 'grid'
                            ? 'pointer-events-auto opacity-100'
                            : 'pointer-events-none opacity-0'
                    }`}
                >
                    <div
                        ref={gridCardsRef}
                        className="mx-auto grid max-w-5xl grid-cols-1 gap-x-7 gap-y-10 will-change-transform md:grid-cols-2"
                    >
                        {projects.map((project) => (
                            <article
                                key={project.id}
                                onMouseEnter={() => setFocusedProject(project)}
                                className="group"
                            >
                                <button
                                    type="button"
                                    tabIndex={viewMode === 'grid' ? 0 : -1}
                                    onClick={() => handleOpenProject(project)}
                                    className="block w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                                >
                                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-sm bg-card">
                                        <img
                                            src={project.image}
                                            alt={project.title}
                                            className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                                        />
                                    </div>

                                    <div className="mt-3.5 flex items-end justify-between gap-4">
                                        <div>
                                            <h3 className="font-display text-base font-medium tracking-tight text-ink">
                                                {project.title}
                                            </h3>
                                            <p className="mt-0.5 text-sm text-secondary/75">
                                                {t.portfolio.subtitles[project.id]}
                                            </p>
                                        </div>
                                        <ArrowDownRight
                                            size={16}
                                            strokeWidth={1.5}
                                            className="shrink-0 text-secondary/65 transition-[transform,color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover:translate-y-0.5 group-hover:text-ink"
                                        />
                                    </div>

                                    {/* Hairline rule with animated left-to-right progress sweep on hover */}
                                    <div className="relative mt-3.5 h-px w-full overflow-hidden bg-ink/15">
                                        <span
                                            aria-hidden="true"
                                            className="block h-full w-0 bg-ink/80 transition-[width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:w-full"
                                        />
                                    </div>
                                </button>
                            </article>
                        ))}
                    </div>

                    {onNavigateDown && (
                        <div className="mt-10 flex justify-center">
                            <button
                                type="button"
                                tabIndex={viewMode === 'grid' ? 0 : -1}
                                onClick={onNavigateDown}
                                aria-label={t.nav.about}
                                title={t.nav.about}
                                className="group grid h-12 w-12 cursor-pointer place-items-center rounded-full bg-accent text-deep transition-[scale,transform,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-110 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                            >
                                <svg
                                    viewBox="0 0 36 36"
                                    fill="none"
                                    aria-hidden="true"
                                    className="h-7 w-7 rotate-90 transition-[translate,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0.5"
                                >
                                    <path
                                        d="M6.5 18H29.5M19.5 8.5C21.2 13.8 24.8 16.8 29.5 18C24.8 19.2 21.2 22.2 19.5 27.5"
                                        stroke="currentColor"
                                        strokeWidth="1.65"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    />
                                </svg>
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* VIEW 3: Full-Screen Split Project Case-Study View (matching pivenilya.com split screenshot!) */}
            {selectedProject &&
                createPortal(
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label={selectedProject.title}
                        className={`fixed inset-0 z-50 flex flex-col bg-deep transition-opacity duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] lg:flex-row ${
                            modalVisible ? 'opacity-100' : 'opacity-0'
                        }`}
                    >
                        {/* Left Scrollable Full-Bleed Media Showcase (~65%) */}
                        <div className="relative h-[46svh] w-full overflow-y-auto overscroll-contain bg-deep lg:h-full lg:w-[65%]">
                            {/* Subtle optical edge vignette matching the panoramic lens */}
                            <div
                                aria-hidden="true"
                                className="work-lens-vignette pointer-events-none fixed inset-y-0 left-0 z-10 hidden w-[65%] lg:block"
                            />

                            {/* Primary showcase media: muted looping video when available, otherwise crisp full-bleed project visual */}
                            {activeVideoSrc ? (
                                <>
                                    <div
                                        data-cursor-mode={primaryHref ? 'video-arrow' : undefined}
                                        onClick={() => {
                                            if (primaryHref) {
                                                window.open(primaryHref, '_blank', 'noopener,noreferrer')
                                            }
                                        }}
                                        className="relative aspect-video w-full overflow-hidden bg-deep"
                                    >
                                        <video
                                            key={activeVideoSrc}
                                            ref={videoRef}
                                            src={activeVideoSrc}
                                            autoPlay
                                            muted
                                            loop
                                            playsInline
                                            className="block h-full w-full object-cover"
                                        />
                                    </div>

                                    {/* Secondary full-bleed project visual frame below inside the scrollable showcase */}
                                    <div
                                        className="flex w-full flex-col items-center gap-10 p-6 sm:p-12 lg:p-16"
                                        style={{
                                            background: `linear-gradient(180deg, ${selectedProject.accent}24 0%, #08080d 100%)`,
                                        }}
                                    >
                                        <img
                                            src={selectedProject.image}
                                            alt={selectedProject.title}
                                            className="w-full max-w-4xl rounded-sm object-cover shadow-[0_24px_70px_rgba(0,0,0,0.65)]"
                                        />
                                        {selectedProject.lighthouse && (
                                            <LighthouseGraph
                                                data={selectedProject.lighthouse}
                                                auditHref={selectedAuditHref}
                                            />
                                        )}
                                    </div>
                                </>
                            ) : (
                                <div
                                    data-cursor-mode={primaryHref ? 'video-arrow' : undefined}
                                    onClick={() => {
                                        if (primaryHref) {
                                            window.open(primaryHref, '_blank', 'noopener,noreferrer')
                                        }
                                    }}
                                    className="flex min-h-full w-full items-center justify-center p-6 sm:p-12 lg:p-16"
                                    style={{
                                        background: `linear-gradient(180deg, ${selectedProject.accent}26 0%, #08080d 100%)`,
                                    }}
                                >
                                    <img
                                        src={selectedProject.image}
                                        alt={selectedProject.title}
                                        className="w-full max-w-5xl rounded-sm object-cover shadow-[0_28px_80px_rgba(0,0,0,0.72)]"
                                    />
                                </div>
                            )}
                        </div>

                        {/* Right Sticky Editorial Details Panel (~35%) */}
                        <aside className="relative flex min-h-0 flex-1 flex-col justify-between overflow-y-auto border-t border-ink/10 bg-[#12111e] p-6 sm:p-10 lg:h-full lg:w-[35%] lg:border-t-0 lg:border-l">
                            <div>
                                {/* Top Back Bar */}
                                <div className="flex items-center justify-between">
                                    <button
                                        type="button"
                                        onClick={handleCloseProject}
                                        className="inline-flex cursor-pointer items-center gap-2 rounded-sm py-1 text-sm text-secondary transition-colors hover:text-ink"
                                    >
                                        <ArrowLeft size={15} strokeWidth={1.5} />
                                        {t.portfolio.allProjects}
                                    </button>
                                </div>

                                {/* Editorial Title + Lead + Body */}
                                <h3 className="font-display mt-8 text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
                                    {selectedProject.title}
                                </h3>
                                <p className="mt-4 text-xl leading-snug font-medium text-ink/90 sm:text-2xl">
                                    {t.portfolio.leads[selectedProject.id]}
                                </p>
                                <p className="mt-5 text-sm leading-7 text-secondary">
                                    {t.portfolio.projects[selectedProject.id]}
                                </p>

                                {/* Structured 2-Column Metadata Grid (pivenilya.com editorial info table) */}
                                <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-ink/10 pt-6 text-xs sm:text-sm">
                                    <div>
                                        <dt className="text-muted">{t.portfolio.meta.type}</dt>
                                        <dd className="mt-1 font-medium text-ink">
                                            {t.portfolio.types[selectedProject.id]}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-muted">{t.portfolio.meta.role}</dt>
                                        <dd className="mt-1 font-medium text-ink">
                                            {t.portfolio.roles[selectedProject.id]}
                                        </dd>
                                    </div>

                                    {selectedProject.url && (
                                        <div>
                                            <dt className="text-muted">{t.portfolio.meta.site}</dt>
                                            <dd className="mt-1">
                                                <a
                                                    href={selectedProject.url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-1 font-medium text-ink underline-offset-4 transition-colors hover:text-accent hover:underline"
                                                >
                                                    {formatDomain(selectedProject.url)}
                                                    <ArrowUpRight size={13} strokeWidth={1.75} />
                                                </a>
                                            </dd>
                                        </div>
                                    )}

                                    {selectedProject.webAppUrl && (
                                        <div>
                                            <dt className="text-muted">{t.portfolio.meta.webApp}</dt>
                                            <dd className="mt-1">
                                                <a
                                                    href={selectedProject.webAppUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-1 font-medium text-ink underline-offset-4 transition-colors hover:text-accent hover:underline"
                                                >
                                                    {formatDomain(selectedProject.webAppUrl)}
                                                    <ArrowUpRight size={13} strokeWidth={1.75} />
                                                </a>
                                            </dd>
                                        </div>
                                    )}

                                    {selectedProject.lighthouse?.summary && (
                                        <div>
                                            <dt className="text-muted">{t.portfolio.meta.lighthouse}</dt>
                                            <dd className="mt-1 font-medium tabular-nums text-ink">
                                                {selectedProject.lighthouse.summary}
                                            </dd>
                                        </div>
                                    )}

                                    {selectedAuditHref && (
                                        <div>
                                            <dt className="text-muted">{t.portfolio.meta.audit}</dt>
                                            <dd className="mt-1">
                                                <a
                                                    href={selectedAuditHref}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-1 font-medium text-ink underline-offset-4 transition-colors hover:text-accent hover:underline"
                                                >
                                                    {t.portfolio.auditReport}
                                                    <ArrowUpRight size={13} strokeWidth={1.75} />
                                                </a>
                                            </dd>
                                        </div>
                                    )}

                                    {selectedProject.github && (
                                        <div>
                                            <dt className="text-muted">{t.portfolio.meta.source}</dt>
                                            <dd className="mt-1">
                                                <a
                                                    href={selectedProject.github}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-1.5 font-medium text-ink underline-offset-4 transition-colors hover:text-accent hover:underline"
                                                >
                                                    <svg
                                                        viewBox="0 0 24 24"
                                                        className="h-3.5 w-3.5 fill-current"
                                                        aria-hidden="true"
                                                    >
                                                        <path d={siGithub.path} />
                                                    </svg>
                                                    {t.portfolio.sourceCode}
                                                    <ArrowUpRight size={13} strokeWidth={1.75} />
                                                </a>
                                            </dd>
                                        </div>
                                    )}

                                    <div className="col-span-2">
                                        <dt className="text-muted">{t.portfolio.meta.stack}</dt>
                                        <dd className="mt-2 flex flex-wrap items-center gap-3 text-secondary">
                                            {selectedProject.tech.map((icon) => (
                                                <span
                                                    key={icon.slug}
                                                    className="inline-flex items-center gap-1.5 text-xs text-ink/85"
                                                >
                                                    <svg
                                                        viewBox="0 0 24 24"
                                                        className="h-3.5 w-3.5 fill-current text-secondary"
                                                        aria-hidden="true"
                                                    >
                                                        <path d={icon.path} />
                                                    </svg>
                                                    {icon.title}
                                                </span>
                                            ))}
                                        </dd>
                                    </div>
                                </dl>
                            </div>

                            {/* Bottom Project Switcher */}
                            <div className="mt-10 flex items-center justify-between border-t border-ink/10 pt-5">
                                <button
                                    type="button"
                                    onMouseMove={onHoverLightMove}
                                    onClick={() => handleStepProject(-1)}
                                    className="surface-metal inline-flex cursor-pointer items-center gap-2 rounded-sm px-3.5 py-2 text-xs font-medium text-secondary transition-colors hover:text-ink"
                                >
                                    <ArrowLeft size={14} strokeWidth={1.5} />
                                    {t.portfolio.prevProject}
                                </button>
                                <button
                                    type="button"
                                    onMouseMove={onHoverLightMove}
                                    onClick={() => handleStepProject(1)}
                                    className="surface-metal inline-flex cursor-pointer items-center gap-2 rounded-sm px-3.5 py-2 text-xs font-medium text-secondary transition-colors hover:text-ink"
                                >
                                    {t.portfolio.nextProject}
                                    <ArrowRight size={14} strokeWidth={1.5} />
                                </button>
                            </div>
                        </aside>
                    </div>,
                    document.body
                )}
        </section>
    )
}
