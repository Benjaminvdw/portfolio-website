export default {
    nav: { work: 'Work', contact: 'Contact', about: 'About me' },
    hero: {
        name: 'Benjamin van der Westen',
        title: 'I build websites and Android apps',
        subtitle: 'Fullstack developer and student at MediaCollege Amsterdam, open to an internship.',
        photoAlt: 'Portrait of Benjamin van der Westen',
        viewWork: 'View my work',
        contact: 'Get in touch'
    },
    portfolio: {
        title: 'My work',
        viewLive: 'View live',
        projects: {
            tapelogs: 'Native Android app for logging, rating and reviewing albums, built solo with Kotlin and Jetpack Compose. The diary works offline (Room), while accounts, reviews and friends run on Supabase. Scan a record\'s barcode with ML Kit to find it on vinyl, with Discogs and eBay prices via a Cloudflare Worker.',
            artoller: 'Mock website for a rhythm-game controller, built with Next.js, TypeScript, and TailwindCSS. Fully responsive design, so the site works well on any screen size.',
            iambenji: 'Personal website and blog built with React 19 and Vite, with a backend on Cloudflare Pages Functions and Cloudflare KV. Features include an interactive 3D globe with visitor pins (Three.js), a post-it board with a drawing function, and a contact form via Resend.',
            cdrip: 'Command-line tool in Rust that rips audio CDs straight into your music library. It looks the disc up on MusicBrainz, rips with cdparanoia and encodes to FLAC, MP3 or Opus while ripping. Every file gets tags and cover art, and watch mode lets you rip a whole stack of CDs in one go.',
            bramblebeat: '2-player co-op rhythm game, developed as a team with 5 fellow students during an internal game jam, which the team won. As team captain, I was responsible for both the front-end and the back-end.'
        }
    },
    about: {
        title: 'About me',
        body: [
            'I\'m Benjamin, a student at MediaCollege Amsterdam. I build websites and web apps, usually with a stack of React, Tailwind and Vite, and lately an Android app in Kotlin. To me, how something feels matters just as much as how it works under the hood.',
            'Away from the screen I play games, go on long walks in nature and collect records.'
        ],
        facts: [
            ['Studying', 'MediaCollege Amsterdam'],
            ['Works with', 'React, Tailwind, Vite, Kotlin'],
            ['Looking for', 'An internship (for now)'],
        ],
        photoAlt: 'Me on a walk in the woods'
    },
    contact: {
        title: 'Contact',
        subtitle: 'I\'m open to an internship, and always happy to talk about code and games. Send a message or email me directly.',
        name: 'Name',
        namePlaceholder: 'Your name',
        email: 'Email',
        emailPlaceholder: 'your@email.com',
        message: 'Message',
        messagePlaceholder: 'What would you like to discuss?',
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
