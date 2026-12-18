// Renders a transparent sigil PNG as a faint, palette-tinted decorative mask layer
export default function SigilLayer({ src, className = '' }) {
    const maskStyle = {
        maskImage: `url(${src})`,
        WebkitMaskImage: `url(${src})`,
        maskSize: 'contain',
        WebkitMaskSize: 'contain',
        maskRepeat: 'no-repeat',
        WebkitMaskRepeat: 'no-repeat',
        maskPosition: 'center',
        WebkitMaskPosition: 'center',
    }

    return (
        <div
            aria-hidden="true"
            style={maskStyle}
            className={`pointer-events-none select-none bg-accent ${className}`}
        />
    )
}
