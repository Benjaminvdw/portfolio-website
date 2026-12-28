import artroller from '../assets/artroller.jpg'
import iambenji from '../assets/iambenji.jpg'
import bramblebeat from '../assets/bramblebeat.jpg'
import tapelogs from '../assets/tapelogs.jpg'
import cdrip from '../assets/cdrip.png'
import {
    siCloudflare, siCloudflareworkers, siGodotengine, siJetpackcompose, siKotlin, siMusicbrainz, siNextdotjs,
    siPython, siRust, siReact, siSupabase, siTailwindcss, siThreedotjs, siTypescript, siVite,
} from 'simple-icons'

// `tech` holds simple-icons logos. `url` is optional for projects without a live site. Descriptions live in src/locales/*.js under portfolio.projects[id].
export const projects = [
    {
        id: 'tapelogs',
        title: 'Tapelogs',
        category: 'apps',
        accent: '#6d62a8',
        tech: [siKotlin, siJetpackcompose, siSupabase, siCloudflareworkers],
        image: tapelogs,
        video: '/tapelogs.mp4',
        url: 'https://about.tapelogs.app/',
        webAppUrl: 'https://tapelogs.app/',
        auditPdf: {
            en: '/Tapelogs-Security-Self-Audit-EN.pdf',
            nl: '/Tapelogs-Security-Self-Audit-NL.pdf',
        },
        lighthouse: {
            summary: '100 · 100 · 100 · 100',
            hosts: [
                {
                    domain: 'about.tapelogs.app',
                    scores: { performance: 100, accessibility: 100, bestPractices: 100, seo: 100 },
                    vitals: 'LCP 0.3s desktop · 1.0s mobile · 0ms TBT · 0 CLS · 73 KiB',
                },
                {
                    domain: 'tapelogs.app',
                    scores: { performance: 100, accessibility: 100, bestPractices: 100, seo: 100 },
                    vitals: 'LCP 1.9s mobile · 0ms TBT · 0 CLS · 179 KiB',
                },
            ],
        },
    },
    {
        id: 'artoller',
        title: 'Artoller',
        category: 'web',
        accent: '#7c6fa8',
        tech: [siNextdotjs, siTypescript, siTailwindcss],
        image: artroller,
        url: 'https://webwinkelmain.vercel.app/',
        github: 'https://github.com/Benjaminvdw/webwinkelmain',
    },
    {
        id: 'iambenji',
        title: 'Iambenji.net',
        category: 'web',
        accent: '#415c3e',
        tech: [siReact, siVite, siThreedotjs, siCloudflare],
        image: iambenji,
        video: '/iambenji.mp4',
        url: 'https://iambenji.net/',
        github: 'https://github.com/Benjaminvdw/iambenji',
        lighthouse: {
            summary: '100 · 100 · 100 · 100',
            hosts: [
                {
                    domain: 'iambenji.net · desktop',
                    scores: { performance: 100, accessibility: 100, bestPractices: 100, seo: 100 },
                    vitals: 'LCP 0.7s · 0ms TBT · 0.04 CLS · 304 KiB',
                },
                {
                    domain: 'iambenji.net · mobile',
                    scores: { performance: 99, accessibility: 100, bestPractices: 100, seo: 100 },
                    vitals: 'LCP 2.1s · 0ms TBT · 0 CLS · 304 KiB',
                },
            ],
        },
    },
    {
        id: 'bramblebeat',
        title: 'Bramblebeat',
        category: 'apps',
        accent: '#8a5f98',
        tech: [siGodotengine, siPython],
        image: bramblebeat,
        video: '/yes.mp4',
        url: 'https://benjaminvdw.itch.io/bramblebeat',
    },
    {
        id: 'cdrip',
        title: 'cdrip',
        category: 'apps',
        accent: '#54608c',
        tech: [siRust, siMusicbrainz],
        image: cdrip,
        github: 'https://github.com/Benjaminvdw/cdrip',
    },
]
