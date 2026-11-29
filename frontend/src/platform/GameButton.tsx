import { useRef, type ComponentPropsWithoutRef } from 'react'

// Completing a touch action can replace the entire dialog at the same coordinates.
function suppressCompatibilityClick(x: number, y: number) {
  const cleanup = () => {
    window.clearTimeout(expiry)
    document.removeEventListener('pointerdown', cleanup, true)
    document.removeEventListener('click', suppress, true)
  }
  const suppress = (event: MouseEvent) => {
    if (event.detail > 0 && Math.hypot(event.clientX - x, event.clientY - y) <= 10) {
      event.preventDefault()
      event.stopImmediatePropagation()
    }
    cleanup()
  }
  const expiry = window.setTimeout(cleanup, 450)
  document.addEventListener('pointerdown', cleanup, true)
  document.addEventListener('click', suppress, true)
}

export function GameButton({ onActivate, ...props }: ComponentPropsWithoutRef<'button'> & {
  onActivate: (button: HTMLButtonElement, trusted: boolean) => void
}) {
  const press = useRef<{ id: number; x: number; y: number } | null>(null)

  return <button {...props} type="button"
    onPointerDown={(event) => {
      if (!event.isPrimary) return
      press.current = event.pointerType === 'touch' && event.button === 0
        ? { id: event.pointerId, x: event.clientX, y: event.clientY } : null
    }}
    onPointerCancel={(event) => {
      if (press.current?.id === event.pointerId) press.current = null
    }}
    onPointerUp={(event) => {
      const tap = press.current
      if (tap?.id !== event.pointerId) return
      press.current = null
      const button = event.currentTarget
      if (button.disabled || Math.hypot(tap.x - event.clientX, tap.y - event.clientY) > 10 ||
          !button.contains(document.elementFromPoint(event.clientX, event.clientY))) return
      // Chromium can omit the synthesized click after a captured drawing gesture.
      suppressCompatibilityClick(event.clientX, event.clientY)
      onActivate(button, event.nativeEvent.isTrusted)
    }}
    onClick={(event) => onActivate(event.currentTarget, event.nativeEvent.isTrusted)}
  />
}
