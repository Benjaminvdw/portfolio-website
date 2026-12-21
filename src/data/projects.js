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
        url: 'https://tapelogs.benjaminvdw.dev/',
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
        accent: '#5d6ea8',
        tech: [siReact, siVite, siThreedotjs, siCloudflare],
        image: iambenji,
        url: 'https://iambenji.pages.dev/',
        github: 'https://github.com/Benjaminvdw/iambenji',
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
