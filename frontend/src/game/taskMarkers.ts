import type { Box } from '../core/room'
import type { Paint } from './avatarArt'

const ink = 0x403041
const cream = 0xffe8ad

export const pawPixels = [
  [-6, -3, 2, 3], [-3, -5, 2, 3], [1, -5, 2, 3], [4, -3, 2, 3],
  [-2, 0, 4, 1], [-4, 1, 8, 3], [-3, 4, 6, 1],
] as const

export const taskMarkerRadius = 9

export function taskMarkerPosition(box: Box) {
  return { x: Math.round(box.x + box.width / 2), y: Math.max(10, box.y - 9) }
}

export function paintTaskMarker(paint: Paint, x: number, y: number) {
  paint(ink, x - 8, y - 5, 16, 10)
  paint(ink, x - 6, y - 7, 12, 14)
  for (const [left, top, width, height] of pawPixels) {
    paint(cream, x + left, y + top, width, height)
  }
}

export function paintTaskFrame(paint: Paint, accent: Paint, box: Box) {
  const { x, y, width, height } = box
  const left = x - 3, top = y - 3, right = x + width + 2, bottom = y + height + 2
  const length = Math.min(7, Math.floor(Math.min(width, height) / 2))
  for (const vertical of [top, bottom]) {
    const dy = vertical === top ? 1 : -1
    for (const horizontal of [left, right]) {
      const dx = horizontal === left ? 1 : -1
      const startX = dx === 1 ? horizontal : horizontal - length + 1
      const startY = dy === 1 ? vertical : vertical - length + 1
      paint(ink, startX, vertical - 1, length, 3)
      paint(ink, horizontal - 1, startY, 3, length)
      paint(cream, startX, vertical, length, 1)
      paint(cream, horizontal, startY, 1, length)
    }
  }
  // The static corners stay visible while this short accent brightens and fades.
  accent(0xffdf8a, left + 2, top + 2, length, 1)
}
