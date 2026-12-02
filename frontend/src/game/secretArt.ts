import type { FieldSecret } from '../content/secretCatalog'
import type { Point } from '../core/room'
import type { Paint } from './avatarArt'

export type SecretMark = 'hidden' | 'noted' | 'revealed' | 'complete'

export function paintSecret(paint: Paint, { skill, variant, box, target }: FieldSecret, mark: SecretMark) {
  const { x, y } = box
  if (skill === 'swim') {
    const left = target.x - 12
    const top = target.y - 7
    paint(0x356b78, left - 2, top + 3, 28, 12)
    paint(0x7d7155, left, top + 2, 24, 11)
    paint(0xd0ad72, left + 3, top, 18, 8)
    paint(0x6f975c, left + 3, top + 3, 7, 4)
    if (mark === 'hidden' || mark === 'noted') paint(0xffecc4, target.x - 2, top + 1, 5, 4)
  } else if (skill === 'jump' && variant === 0) {
    paint(0x67463f, target.x - 10, target.y - 4, 20, 12)
    paint(0xb6895c, target.x - 10, target.y - 5, 20, 6)
    paint(0xddaf71, target.x - 8, target.y - 5, 16, 2)
  } else if (skill === 'purr') {
    paint(0x614959, x + 2, y + 1, 12, 8)
    paint(0xbe9166, x + 3, y, 10, 4)
    paint(0xf5c67b, x + 7, y + 4, 2, 2)
  }
  if (skill !== 'purr' || mark === 'revealed' || mark === 'complete') {
    paint(0x675342, x + 1, y + 5, 14, 5)
    paint(0xa48663, x + 3, y + 4, 10, 3)
  }
  if (mark === 'revealed' || mark === 'complete') {
    paint(0x513f48, x + 2, y + 1, 12, 8)
    paint(0xffecc4, x + 3, y, 10, 7)
    if (mark === 'complete') {
      paint(0x386c4d, x + 6, y + 3, 2, 2)
      paint(0x386c4d, x + 8, y + 2, 3, 2)
    } else paint(0xbf755a, x + 5, y + 2, 6, 2)
  } else if (skill !== 'swim' && skill !== 'purr') {
    paint(0xffecc4, target.x - 3, target.y - 3, 6, 5)
    paint(0xc3966d, target.x - 2, target.y - 2, 4, 1)
  }
}

const mix = (a: Point, b: Point, amount: number): Point => ({ x: a.x + (b.x - a.x) * amount, y: a.y + (b.y - a.y) * amount })
export const fieldMotionMs = 1320

function along(points: readonly Point[], fraction: number) {
  if (fraction <= 0) return points[0]
  const last = points.length - 1
  if (fraction >= 1 || last === 0) return points[last]
  const progress = fraction * last
  const index = Math.floor(progress)
  return mix(points[index], points[index + 1], progress - index)
}

export function fieldPose(secret: FieldSecret, approach: readonly Point[], fraction: number) {
  const { anchor, target, skill } = secret
  if (fraction < .18) return { position: along(approach, fraction / .18), height: 0 }
  if (fraction > .82) return { position: along(approach, (1 - fraction) / .18), height: 0 }
  const beat = (fraction - .18) / .64
  const reach = 1 - Math.abs(2 * beat - 1)
  if (skill === 'purr') return { position: anchor, height: 0, wave: 5 + beat * 14 }
  const position = mix(anchor, target, reach)
  if (skill === 'swim') return { position, height: 0, wave: 3 + (beat * 24 % 4) }
  return { position, height: skill === 'jump' ? Math.sin(reach * Math.PI) * 11 : 0 }
}
