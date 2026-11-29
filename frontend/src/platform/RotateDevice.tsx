import { pl } from '../i18n/pl'

export function RotateDevice() {
  return <>
    <svg viewBox="0 0 96 82" width="96" height="82" aria-hidden="true">
      <rect x="34" y="16" width="32" height="52" rx="6" fill="none" stroke="currentColor" strokeWidth="5" transform="rotate(20 50 42)" />
      <path d="M15 48a32 32 0 0 1 18-34M16 35l-1 14 13-4" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
    <strong>{pl.play.rotate}</strong>
  </>
}
