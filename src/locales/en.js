export default {
    nav: { work: 'Work', contact: 'Contact', about: 'About me' },
    hero: {
        name: 'Benjamin van der Westen',
        role: 'Fullstack developer',
        fullTitle: "Let's create a website that stands out.",
        lines: [
            [
                { text: "Let's", stretch: { 1: { scale: 2.35, delay: 0 } } },
                { text: 'create', stretch: { 3: { scale: 2.15, delay: 90 } } },
                { text: 'a' },
            ],
            [
                { text: 'website', stretch: { 2: { scale: 2.4, delay: 160 } } },
                { text: 'that', stretch: { 1: { scale: 2.1, delay: 230 } } },
            ],
            [
                { text: 'stands out', scriptChrome: true, accentPeriod: true },
            ],
        ],
        viewWork: 'View my work',
        contact: 'Get in touch',
        cv: 'CV',
        cvLabel: 'Open CV (PDF)',
        scrollToWork: 'Scroll to my work',
        sceneLabel: 'Two 3D liquid chrome four-point stars',
        revealScene: 'Reveal 3D gold chain scene',
        revealGrassScene: 'Reveal 3D grass on marble scene',
    },
    portfolio: {
        title: 'My work',
        allProjects: 'All projects',
        filters: {
            all: 'All',
            web: 'Web',
            apps: 'Apps & Games',
        },
        viewLens: 'Panoramic lens view',
        viewGrid: 'Grid view',
        closeDetails: 'Close details',
        viewLive: 'Visit site',
        sourceCode: 'GitHub',
        meta: {
            type: 'Work',
            role: 'Role',
            stack: 'Stack',
            site: 'Site',
            webApp: 'Web app',
            audit: 'Security',
            lighthouse: 'Lighthouse',
            source: 'Source',
        },
        auditReport: 'Self-audit (PDF)',
        lighthouse: {
            title: 'Lighthouse audit',
            hostToggle: 'Select audited host',
            auditLink: 'Read security self-audit',
            less: '0',
            more: '100',
            categories: {
                performance: 'Performance',
                accessibility: 'Accessibility',
                bestPractices: 'Best Practices',
                seo: 'SEO',
            },
        },
        nextProject: 'Next project',
        prevProject: 'Previous project',
        subtitles: {
            tapelogs: 'Album diary for Android & web',
            artoller: 'Rhythm controller storefront',
            iambenji: 'Personal site & interactive 3D globe',
            bramblebeat: '2-player co-op rhythm game',
            cdrip: 'Rust audio CD ripper CLI',
        },
        leads: {
            tapelogs: 'Offline-first vinyl & album diary for Android and the web.',
            artoller: 'Responsive storefront for a custom rhythm controller.',
            iambenji: 'Interactive personal space with a 3D visitor globe.',
            bramblebeat: 'Winning game jam co-op rhythm challenge.',
            cdrip: 'Zero-friction CD archiving straight to FLAC, MP3 or Opus.',
        },
        roles: {
            tapelogs: 'Solo developer',
            artoller: 'Design & front-end',
            iambenji: 'Design & full-stack',
            bramblebeat: 'Team captain, full-stack',
            cdrip: 'Solo developer',
        },
        types: {
            tapelogs: 'Android & Web App',
            artoller: 'Website',
            iambenji: 'Web App',
            bramblebeat: 'Co-op Game',
            cdrip: 'CLI Tool',
        },
        projects: {
            tapelogs: 'Album diary and vinyl catalog built solo for Android (Kotlin, Jetpack Compose) and web (tapelogs.app). The diary works offline with Room and syncs to Supabase (PostgreSQL with Row-Level Security), while a Cloudflare Worker proxies Discogs and eBay vinyl lookups. I ran a two-pass security and privacy self-audit to lock down policies, database triggers, and CSP/HSTS headers, and tuned both the site and web app to 100/100/100/100 in Lighthouse.',
            artoller: 'Mock website for a rhythm-game controller, built with Next.js, TypeScript, and TailwindCSS. Fully responsive design, so the site works well on any screen size.',
            iambenji: 'Personal website and blog built with React 19 and Vite, with a backend on Cloudflare Pages Functions and Cloudflare KV. Features include an interactive 3D globe with visitor pins (Three.js), a post-it board with a drawing function, and a contact form via Resend.',
            cdrip: 'Command-line tool in Rust that rips audio CDs straight into your music library. It looks the disc up on MusicBrainz, rips with cdparanoia and encodes to FLAC, MP3 or Opus while ripping. Every file gets tags and cover art, and watch mode lets you rip a whole stack of CDs in one go.',
            bramblebeat: '2-player co-op rhythm game, developed as a team with 5 fellow students during an internal game jam, which the team won. As team captain, I was responsible for both the front-end and the back-end.'
        }
    },
    about: {
        title: 'About me',
        body: [
            'Hey! My name is Benjamin. I am a student at Mediacollege Amsterdam. Now building websites, web apps and mobile applications, I used to be a video editor and motion designer. I use these skills to develop clean and catchy websites.',
            'Away from the screen I like to go on long walks, listen to music or hunt for vinyls.'
        ],
        facts: [
            ['Studying', 'Mediacollege Amsterdam'],
            ['Works with', 'React, Tailwind, Vite, Kotlin, Supabase'],
            ['Looking for', 'An internship (for now)'],
        ],
        photoAlt: 'Portrait of Benjamin van der Westen'
    },
    contact: {
        title: 'Contact',
        subtitle: 'I\'m open to an internship, and always happy to talk about code and games. Send a message or email me directly.',
        name: 'Name',
        namePlaceholder: 'Your name',
        email: 'Email',
        emailPlaceholder: 'your@email.com',
        message: 'Message',
        messagePlaceholder: 'What would you like to discuss',
        sending: 'Sending…',
        send: 'Send message',
        successTitle: 'Message sent',
        successSubtitle: 'Thanks for your message. I\'ll get back to you as soon as I can.',
        sendAnother: 'Send another message',
        error: 'Something went wrong. Please try again.'
    },
    terminal: {
        role: 'Fullstack developer',
        status: 'Building cool stuff'
    }
};
