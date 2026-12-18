// Tracks pointer position inside a borderless control so CSS renders a quiet neutral hover sheen
export function onHoverLightMove(event) {
    const rect = event.currentTarget.getBoundingClientRect()
    event.currentTarget.style.setProperty('--mx', `${event.clientX - rect.left}px`)
    event.currentTarget.style.setProperty('--my', `${event.clientY - rect.top}px`)
}
