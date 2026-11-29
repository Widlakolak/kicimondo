import { useEffect, useRef, useState } from 'react'

const preferenceKey = 'kicimondo:music'

function readPreference() {
  try { return localStorage.getItem(preferenceKey) === 'on' }
  catch { return false }
}

function realGesture(trusted: boolean) {
  return trusted && (navigator.userActivation?.hasBeenActive ?? true)
}

function play(player: HTMLAudioElement | null) {
  if (player?.paused) void player.play().catch(() => {
    // A browser may require another gesture after resuming the application.
  })
}

export function useMusic(inRoom: boolean, nativeActive: boolean) {
  const audio = useRef<HTMLAudioElement>(null)
  const allowed = useRef(false)
  const [enabled, setEnabled] = useState(readPreference)

  function allowFromGesture(trusted: boolean, playNow = true) {
    if (!realGesture(trusted)) return
    allowed.current = true
    if (playNow && enabled && nativeActive && !document.hidden) play(audio.current)
  }

  function choose(next: boolean, trusted: boolean) {
    if (!realGesture(trusted)) return
    allowed.current = true
    try { localStorage.setItem(preferenceKey, next ? 'on' : 'off') } catch { /* Keep the session preference. */ }
    setEnabled(next)
    if (!next) audio.current?.pause()
    else if (inRoom && nativeActive && !document.hidden) play(audio.current)
  }

  useEffect(() => {
    const player = audio.current
    return () => { player?.pause() }
  }, [])

  useEffect(() => {
    const player = audio.current
    const suspend = () => player?.pause()
    const sync = () => {
      if (inRoom && nativeActive && !document.hidden && enabled && allowed.current) play(player)
      else suspend()
    }
    sync()
    document.addEventListener('visibilitychange', sync)
    window.addEventListener('pageshow', sync)
    window.addEventListener('pagehide', suspend)
    return () => {
      document.removeEventListener('visibilitychange', sync)
      window.removeEventListener('pageshow', sync)
      window.removeEventListener('pagehide', suspend)
    }
  }, [inRoom, nativeActive, enabled])

  return { audio, enabled, choose, allowFromGesture }
}
