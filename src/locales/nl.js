export default {
    nav: { work: 'Werk', contact: 'Contact', about: 'Over mij' },
    hero: {
        name: 'Benjamin van der Westen',
        role: 'Fullstack developer',
        fullTitle: 'Laten we een website maken die opvalt.',
        lines: [
            [
                { text: 'Laten', stretch: { 1: { scale: 2.3, delay: 0 } } },
                { text: 'we' },
                { text: 'een', stretch: { 1: { scale: 2.15, delay: 90 } } },
            ],
            [
                { text: 'website', stretch: { 2: { scale: 2.4, delay: 160 } } },
                { text: 'maken', stretch: { 3: { scale: 2.15, delay: 230 } } },
            ],
            [
                { text: 'die' },
                { text: 'opvalt', scriptChrome: true, accentPeriod: true },
            ],
        ],
        viewWork: 'Bekijk mijn werk',
        contact: 'Neem contact op',
        cv: 'CV',
        cvLabel: 'Open CV (PDF)',
        scrollToWork: 'Scroll naar mijn werk',
        sceneLabel: 'Twee 3D vloeibaar-chroom vierpuntige sterren',
        revealScene: 'Onthul 3D gouden ketting-scène',
        revealGrassScene: 'Onthul 3D gras-op-marmer-scène',
    },
    portfolio: {
        title: 'Mijn werk',
        allProjects: 'Alle projecten',
        filters: {
            all: 'Alles',
            web: 'Web',
            apps: 'Apps & Games',
        },
        viewLens: 'Panoramische lensweergave',
        viewGrid: 'Rasterweergave',
        closeDetails: 'Sluit details',
        viewLive: 'Bekijk site',
        sourceCode: 'GitHub',
        meta: {
            type: 'Werk',
            role: 'Rol',
            stack: 'Stack',
            site: 'Site',
            source: 'Broncode',
        },
        nextProject: 'Volgend project',
        prevProject: 'Vorig project',
        subtitles: {
            tapelogs: 'Native Android albumdagboek',
            artoller: 'Rhythm-controller webshop',
            iambenji: 'Persoonlijke site & 3D-globe',
            bramblebeat: '2-speler co-op rhythm-game',
            cdrip: 'Rust audio-cd ripper CLI',
        },
        leads: {
            tapelogs: 'Offline-first vinyl- en albumdagboek voor Android.',
            artoller: 'Responsieve webshop voor een rhythm-game controller.',
            iambenji: 'Persoonlijke webplek met een interactieve 3D-globe.',
            bramblebeat: 'Winnende game-jam co-op rhythm-game.',
            cdrip: 'Moeiteloos cd\'s archiveren naar FLAC, MP3 of Opus.',
        },
        roles: {
            tapelogs: 'Solo developer',
            artoller: 'Design & front-end',
            iambenji: 'Design & full-stack',
            bramblebeat: 'Team captain, full-stack',
            cdrip: 'Solo developer',
        },
        types: {
            tapelogs: 'Android App',
            artoller: 'Website',
            iambenji: 'Webapp',
            bramblebeat: 'Co-op Game',
            cdrip: 'CLI Tool',
        },
        projects: {
            tapelogs: 'Native Android-app om albums te loggen, te beoordelen en te reviewen, solo gebouwd met Kotlin en Jetpack Compose. Het dagboek werkt offline (Room), accounts, reviews en vrienden draaien op Supabase. Scan de barcode van een plaat met ML Kit om hem op vinyl te vinden, met Discogs- en eBay-prijzen via een Cloudflare Worker.',
            artoller: 'Mock website voor een rhythm-game controller, gebouwd met Next.js, TypeScript en TailwindCSS. Volledig responsive design, zodat de site goed werkt op elk schermformaat.',
            iambenji: 'Persoonlijke website en blog gebouwd met React 19 en Vite, met een backend op Cloudflare Pages Functions en Cloudflare KV. Bevat een interactieve 3D-globe met bezoekerspins (Three.js), een prikbord met tekenfunctie en een contactformulier via Resend.',
            cdrip: 'Command-line tool in Rust om audio-cd\'s direct in je muziekbibliotheek te rippen. Zoekt de cd op via MusicBrainz, ript met cdparanoia en encodeert tegelijk naar FLAC, MP3 of Opus. Elk bestand krijgt tags en de albumhoes, en met watch-modus rip je een hele stapel cd\'s achter elkaar.',
            bramblebeat: '2-speler co-op rhythm-game, ontwikkeld in een team met 5 medestudenten tijdens een interne game jam, die het team heeft gewonnen. Als team captain was ik verantwoordelijk voor zowel de front-end als de back-end.'
        }
    },
    about: {
        title: 'Over mij',
        body: [
            'Hey! Mijn naam is Benjamin. Ik ben student aan het Mediacollege Amsterdam. Nu bouw ik websites, webapps en mobiele applicaties, maar vroeger was ik video-editor en motion designer. Die ervaring gebruik ik om strakke en pakkende websites te ontwikkelen.',
            'Buiten het scherm maak ik graag lange wandelingen, luister ik naar muziek of ga ik op zoek naar vinylplaten.'
        ],
        facts: [
            ['Opleiding', 'Mediacollege Amsterdam'],
            ['Werkt met', 'React, Tailwind, Vite, Kotlin'],
            ['Zoekt', 'Een stage (voor nu)'],
        ],
        photoAlt: 'Portret van Benjamin van der Westen'
    },
    contact: {
        title: 'Contact',
        subtitle: 'Ik sta open voor een stage, en praat altijd graag over code en games. Stuur een bericht of mail me direct.',
        name: 'Naam',
        namePlaceholder: 'Jouw naam',
        email: 'Email',
        emailPlaceholder: 'jouw@email.nl',
        message: 'Bericht',
        messagePlaceholder: 'Waar wil je over praten',
        sending: 'Verzenden…',
        send: 'Verstuur bericht',
        successTitle: 'Bericht verzonden',
        successSubtitle: 'Bedankt voor je bericht. Ik neem zo snel mogelijk contact met je op.',
        sendAnother: 'Stuur nog een bericht',
        error: 'Er ging iets mis. Probeer het opnieuw.'
    },
    terminal: {
        role: 'Fullstack developer',
        status: 'Bouwt coole dingen'
    }
};
