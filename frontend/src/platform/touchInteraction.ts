type CompatibilityClick = MouseEvent & {
  pointerType?: string
  pointerId?: number
  sourceCapabilities?: { firesTouchEvents: boolean } | null
}

// After pointerup opens a dialog, the browser can hit-test the touch's click against its new controls.
export function suppressCompatibilityClick({ clientX: x, clientY: y, pointerId }: PointerEvent) {
  const cleanup = () => {
    window.clearTimeout(expiry)
    document.removeEventListener('pointerdown', cleanup, true)
    document.removeEventListener('click', suppress, true)
  }
  const suppress = (event: CompatibilityClick) => {
    if (!event.isTrusted || event.detail === 0 || Math.hypot(event.clientX - x, event.clientY - y) > 10) return
    if (event.pointerType && (event.pointerType !== 'touch' || event.pointerId !== pointerId)) return
    if (event.sourceCapabilities?.firesTouchEvents === false) return
    event.preventDefault()
    event.stopImmediatePropagation()
    cleanup()
  }
  // A new press can act immediately. Some browsers omit the original compatibility click.
  const expiry = window.setTimeout(cleanup, 450)
  document.addEventListener('pointerdown', cleanup, true)
  document.addEventListener('click', suppress, true)
}
