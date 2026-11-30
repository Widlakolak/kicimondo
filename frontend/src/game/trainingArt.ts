import type { SkillId } from '../content/trainingCatalog'
import type { Box } from '../core/room'
import type { Paint } from './avatarArt'

const symbols: Record<SkillId, readonly string[]> = {
  jump: ['00011', '00101', '01001', '10000'],
  climb: ['00100', '01110', '00100', '00100'],
  purr: ['01110', '10001', '10001', '01110'],
  swim: ['01001', '10110', '01001', '10110'],
}

export function paintTrainingStation(paint: Paint, skill: SkillId, { x, y }: Box, occupied: boolean) {
  paint(0x3f4353, x + 1, y + 2, 22, 15)
  paint(occupied ? 0x388488 : 0x62677d, x + 2, y + 1, 20, 13)
  paint(0xc4e7df, x + 4, y + 3, 16, 9)
  symbols[skill].forEach((row, sy) => {
    Array.from(row).forEach((dot, sx) => { if (dot === '1') paint(0x264d57, x + 7 + sx * 2, y + 4 + sy * 2, 2, 2) })
  })
}
