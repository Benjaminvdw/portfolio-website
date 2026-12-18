import scrapedMetalTex from '../assets/scraped-metal.webp'

// Selective brushed & scraped dark-titanium background plate; feathered via mask classes so there are zero hard seams
export default function ScrapedMetalBg({ className = '', maskClassName = '' }) {
    return (
        <div
            aria-hidden="true"
            style={{ backgroundImage: `url(${scrapedMetalTex})` }}
            className={`pointer-events-none select-none bg-cover bg-center mix-blend-screen ${maskClassName} ${className}`}
        />
    )
}
