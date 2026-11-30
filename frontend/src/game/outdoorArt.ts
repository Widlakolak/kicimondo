import type { OutdoorLocation } from '../content/outdoorRoutes'
import type { Box } from '../core/room'
import type { Paint } from './avatarArt'

import type { OutdoorArt, outdoorProps } from '../content/outdoorArtIds'

const colors = {
  outline: 0x3b443c, branch: 0x7d5547, bark: 0x9d6f50, dark: 0x3e674e,
  green: 0x66915d, leaf: 0x91ae6d, gold: 0xf2ca79, pink: 0xcf8199, blue: 0x5895a4,
  ivory: 0xffedbc, red: 0xba535f, violet: 0x826e9e, stone: 0x8a8291,
}

type Theme = {
  grass: number; shade: number; path: number; edge: number
  lanes: readonly (readonly [number, number, number, number])[]
  flower: number
}

const themes: Record<OutdoorLocation, Theme> = {
  orchard: { grass: 0xaab779, shade: 0x849d64, path: 0xe5c898, edge: 0xbca779, flower: 0xe2bf77,
    lanes: [[11, 132, 145, 34], [122, 117, 99, 36], [194, 133, 55, 85], [239, 188, 236, 36], [143, 191, 96, 31]] },
  meadow: { grass: 0xbec480, shade: 0x98ac6b, path: 0xecd7a5, edge: 0xd0be8a, flower: 0xcf90a5,
    lanes: [[16, 142, 95, 37], [96, 159, 125, 39], [212, 179, 88, 35], [274, 165, 106, 40],
      [351, 136, 64, 42], [382, 103, 43, 55], [399, 50, 39, 70]] },
  'forest-trail': { grass: 0x8fa978, shade: 0x718e66, path: 0xd7b98c, edge: 0xb2aa7b, flower: 0xdca982,
    lanes: [[15, 269, 126, 33], [113, 253, 49, 39], [140, 211, 54, 66], [177, 199, 86, 33],
      [237, 137, 39, 90], [262, 116, 68, 38], [314, 86, 92, 45], [366, 54, 41, 56]] },
  clearing: { grass: 0xa5b581, shade: 0x819c70, path: 0xe3ca9d, edge: 0xbca77c, flower: 0xd693ac,
    lanes: [[15, 236, 118, 39], [109, 191, 65, 65], [148, 176, 172, 38], [304, 197, 137, 42],
      [311, 119, 49, 75], [348, 88, 65, 41], [379, 29, 38, 83]] },
  stream: { grass: 0x9eb982, shade: 0x739a71, path: 0xe6cfa0, edge: 0xc5b184, flower: 0xf0d795,
    lanes: [[15, 128, 176, 38], [250, 128, 111, 38], [309, 153, 41, 112], [288, 91, 38, 44]] },
  grove: { grass: 0x98ad76, shade: 0x789365, path: 0xdcc396, edge: 0xac9f74, flower: 0xdfac76,
    lanes: [[16, 216, 106, 36], [100, 174, 44, 70], [118, 185, 143, 40], [239, 198, 103, 37],
      [309, 119, 43, 95], [110, 99, 237, 37]] },
}

export function paintOutdoor(paint: Paint, id: OutdoorLocation, width: number, height: number) {
  const { grass, shade, path, edge, lanes, flower } = themes[id]
  paint(0x546f55, 0, 0, width, height)
  paint(grass, 14, 14, width - 28, height - 28)
  for (let y = 26; y < height - 21; y += 19) {
    for (let x = 23 + y % 13; x < width - 22; x += 24) {
      paint(shade, x, y + x % 7, 4, 1)
      if ((x + y) % 3 === 0) paint(shade, x + 2, y + x % 7 - 2, 1, 3)
    }
  }
  for (const [x, y, w, h] of lanes) paint(edge, x - 2, y - 2, w + 4, h + 4)
  for (const [x, y, w, h] of lanes) {
    paint(path, x, y, w, h)
    for (let dot = x + 7; dot < x + w - 5; dot += 19) {
      paint(0xf3dbac, dot, y + 5 + dot % (h - 10), 3, 1)
    }
  }
  for (let x = 17; x < width - 20; x += 14) {
    const y = x % 4 ? height - 15 : 7
    paint(0x658459, x, y, 10, 8)
    paint(0x789861, x + 2, y + 1, 6, 3)
    if (x % 7 !== 0) paint(flower, x + 5, y + 3, 3, 2)
  }
  for (let y = 23; y < height - 20; y += 20) {
    paint(0x66865a, 7, y, 8, 12)
    paint(0x66865a, width - 15, y - 6, 8, 12)
  }
  if (id === 'orchard') {
    for (const [x, y] of [[24, 195], [136, 218], [246, 64], [400, 135], [290, 274]]) {
      paint(shade, x, y + 3, 10, 3)
      paint(0xa58b63, x + 2, y, 3, 3)
      paint(0xdd9d72, x + 5, y + 2, 4, 3)
    }
  }
  if (id === 'meadow') {
    for (const [x, y] of [[81, 105], [262, 106], [375, 183], [212, 243]]) {
      paint(0x6c5875, x, y + 1, 8, 5)
      paint(flower, x, y, 3, 4)
      paint(colors.gold, x + 5, y, 3, 4)
      paint(colors.outline, x + 3, y + 2, 2, 6)
    }
  }
  if (id === 'stream') {
    paint(0x7e9f79, 185, 4, 77, height - 8)
    paint(0x4b8892, 192, 0, 63, height)
    paint(0x70aab0, 201, 0, 45, height)
    for (let y = 11; y < height; y += 17) {
      const x = 197 + y % 29
      paint(0xa7c9bb, x, y, 17, 2)
      paint(0x508f9a, x + 7, y + 5, 12, 1)
    }
  }
}

// Small original pixel symbols share the task palette and stay legible without text.
const symbols = {
  apple: ['..g..', '.r.r.', 'rrrrr', 'rrrrr', '.rrr.'],
  pear: ['..g..', '..y..', '.yyy.', 'yyyyy', '.yyy.'],
  plum: ['..g..', '.vvv.', 'vvvvv', '.vvv.', '..v..'],
  flower: ['.p.p.', 'ppppp', '.pyp.', '..g..', '.gg..'],
  leaf: ['..ggg', '.gggg', '.gyg.', 'ggg..', 'g....'],
  needles: ['....g', '..ggg', '..gg.', '.gg..', 'g....'],
  drop: ['..b..', '.bbb.', '.bwb.', 'bbbbb', '.bbb.'],
  cone: ['..o..', '.ooo.', 'oyyyo', '.oyo.', '..o..'],
  acorn: ['..o..', '.ooo.', '.yyy.', '.yyy.', '..y..'],
  stone: ['.sss.', 'sssss', 'swwss', 'sssss', '.sss.'],
  wing: ['v...p', 'vv.pp', 'vwowp', '.vop.', '..o..'],
  track: ['o.o.o', '.....', '.ooo.', '.ooo.', '..o..'],
  square: ['sssss', 's...s', 's...s', 's...s', 'sssss'],
  dots: ['.....', 'y.y.y', '.....', '.y.y.', '.....'],
  stripes: ['rrrrr', '.....', 'yyyyy', '.....', 'bbbbb'],
  wave: ['.....', '..bbb', '.b...', 'b....', '.....'],
} as const
type SymbolName = keyof typeof symbols
const inks: Record<string, number> = { g: colors.green, r: colors.red, y: colors.gold, v: colors.violet,
  p: colors.pink, o: colors.branch, s: colors.stone, b: colors.blue, w: colors.ivory }

const fadedInks: typeof inks = { g: 0xb0a573, r: 0xae886c, y: 0xc5b281, v: 0x9c8a7d,
  p: 0xb6998f, o: 0x9f815f, s: 0xa1968a, b: 0x8d9c89, w: 0xf5ddb1 }

function pixels(paint: Paint, rows: readonly string[], x: number, y: number, size: number, palette = inks) {
  rows.forEach((row, rowIndex) => {
    for (let i = 0; i < row.length; i++) {
      const color = palette[row[i]]
      if (color !== undefined) paint(color, x + i * size, y + rowIndex * size, size, size)
    }
  })
}

type PropFace = { base: 'basket' | 'tray' | 'board' | 'book' | 'ribbon'; emblems: readonly SymbolName[]; color: number }
const props: Record<Exclude<(typeof outdoorProps)[number], `wood-${string}` | 'rain-barrel' | 'painted-rock'>, PropFace> = {
  'orchard-basket': { base: 'basket', emblems: ['apple', 'apple', 'apple'], color: 0xb48b57 },
  'orchard-crate': { base: 'tray', emblems: ['pear', 'pear', 'pear'], color: 0xbda067 },
  'fruit-trays': { base: 'tray', emblems: ['apple', 'stone', 'pear'], color: 0xb09668 },
  'leaf-display': { base: 'board', emblems: ['leaf', 'needles'], color: 0xd7c693 },
  'nature-book': { base: 'book', emblems: ['flower', 'apple'], color: 0xefdaa9 },
  'nature-sign': { base: 'board', emblems: ['dots', 'stripes'], color: 0xc0b17c },
  'label-crates': { base: 'tray', emblems: ['square', 'dots'], color: 0xb99565 },
  'ribbon-bench': { base: 'ribbon', emblems: ['wave', 'stripes'], color: 0xaf805b },
  'ribbon-post': { base: 'ribbon', emblems: ['stripes', 'wave'], color: 0xd4a777 },
  'flower-basket': { base: 'basket', emblems: ['flower', 'flower', 'flower'], color: 0xb09162 },
  'wing-display': { base: 'board', emblems: ['wing', 'wing'], color: 0xcdb998 },
  'flower-tray': { base: 'tray', emblems: ['flower', 'stripes', 'flower'], color: 0xbb9c75 },
  'stem-planter': { base: 'tray', emblems: ['leaf', 'leaf', 'flower'], color: 0xbd886a },
  'pattern-display': { base: 'board', emblems: ['dots', 'stripes', 'dots'], color: 0xdac596 },
  'butterfly-frame': { base: 'board', emblems: ['wing', 'wing', 'wing'], color: 0xcda58d },
  'garden-garland': { base: 'ribbon', emblems: ['flower', 'flower', 'flower'], color: 0xba9065 },
  'track-post': { base: 'board', emblems: ['track', 'track'], color: 0xcdb188 },
  'cone-basket': { base: 'basket', emblems: ['cone', 'cone', 'cone'], color: 0xb99b71 },
  'pine-tray': { base: 'tray', emblems: ['leaf', 'needles', 'leaf'], color: 0xae9270 },
  'picnic-board': { base: 'book', emblems: ['flower', 'leaf'], color: 0xf5db9e },
  'leaf-basket': { base: 'basket', emblems: ['leaf', 'leaf', 'leaf'], color: 0xb98c64 },
  'shadow-display': { base: 'board', emblems: ['leaf', 'cone', 'stone'], color: 0xc1b59d },
  'stone-leaf-trays': { base: 'tray', emblems: ['stone', 'leaf', 'leaf'], color: 0xbc9e75 },
  'stone-tray': { base: 'tray', emblems: ['stone', 'stone', 'stone'], color: 0xc6ab8a },
  'reed-display': { base: 'board', emblems: ['needles', 'leaf'], color: 0xbed0a0 },
  'water-panel': { base: 'board', emblems: ['drop', 'wave'], color: 0x9fbdaf },
  'bridge-book': { base: 'book', emblems: ['wave', 'stripes'], color: 0xe4d4a8 },
  'acorn-basket': { base: 'basket', emblems: ['acorn', 'acorn', 'acorn'], color: 0xbd9c61 },
}

const animals = {
  'wood-rabbit': { coat: 0xad8d94, rows: ['.o..o..', '.w..w..', '.o..o..', 'oooooooo', 'oy.oy.oo', 'owwwwwoo', '.oo.oo..'] },
  'wood-squirrel': { coat: 0xb87253, rows: ['.o...oo.', 'o.o.oooo', 'ooooooyo', 'oy.oooyo', 'owwwooyo', '..oooyo.', '.oo.oo..'] },
  'wood-hedgehog': { coat: 0x886f5d, rows: ['...o.o..', '..ooooo.', '..oooooo', '.wwwoooo', 'ywywoooo', '..wwwooo', '..oo.oo.'] },
  'wood-owl': { coat: 0x79677d, rows: ['o.....o.', 'oooooooo', 'owyowyoo', 'owoowo.o', '.owwwo..', '.ooooo..', '..y.y...'] },
} as const

export function paintOutdoorFurniture(paint: Paint, art: OutdoorArt, box: Box, ready: boolean) {
  // Shared 32-unit drawing space keeps every edge on a logical pixel.
  const rect: Paint = (color, x, y, w, h) => {
    const left = Math.round(x * box.width / 32)
    const top = Math.round(y * box.height / 32)
    paint(color, box.x + left, box.y + top,
      Math.round((x + w) * box.width / 32) - left, Math.round((y + h) * box.height / 32) - top)
  }
  const { outline, branch, bark, dark, green, leaf, gold, pink, blue, ivory, stone } = colors
  const oak = art === 'oak-canopy' || art === 'grove-oak'
  switch (art) {
    case 'apple-canopy':
    case 'pear-canopy':
    case 'plum-canopy':
    case 'oak-canopy':
    case 'grove-oak':
    case 'pine-canopy': {
      rect(outline, 2, 25, 28, 7)
      rect(branch, 13, 14, 7, 15)
      rect(bark, 14, 15, 3, 13)
      if (art === 'pine-canopy') {
        rect(dark, 3, 20, 26, 6)
        rect(dark, 7, 13, 19, 8)
        rect(green, 10, 6, 12, 11)
        rect(green, 14, 0, 5, 8)
        rect(leaf, 13, 10, 4, 6)
        rect(leaf, 8, 20, 13, 2)
      } else {
        rect(dark, 2, 8, 28, 15)
        rect(dark, 6, 4, 22, 21)
        rect(green, 5, 9, 22, 11)
        rect(green, 10, 1, 11, 19)
        rect(leaf, 8, 7, 11, 5)
        rect(leaf, 21, 12, 5, 2)
        if (!oak) {
          const fruit = art === 'apple-canopy' ? colors.red : art === 'pear-canopy' ? gold : colors.violet
          for (const [x, y] of [[8, 16], [18, 8], [22, 18]]) {
            rect(branch, x + 1, y - 1, 1, 3)
            rect(fruit, x, y, 4, 4)
          }
        }
      }
      return
    }
    case 'trail-post':
    case 'orchard-gate':
    case 'forest-gate': {
      rect(outline, 0, 25, 32, 7)
      rect(branch, 1, 1, 4, 29)
      rect(branch, 27, 1, 4, 29)
      rect(art === 'forest-gate' ? green : bark, 0, 2, 32, 6)
      rect(gold, 3, 3, 26, 2)
      if (ready) {
        rect(0xe6c791, 5, 24, 22, 5)
        rect(0xf5deb1, 10, 29, 12, 3)
        rect(ivory, 12, 14, 8, 2)
      } else {
        for (const x of [5, 11, 17, 23]) rect(bark, x, 9, 4, 19)
        rect(branch, 5, 13, 22, 4)
        rect(branch, 5, 22, 22, 4)
        rect(ivory, 14, 13, 5, 4)
        rect(outline, 15, 14, 2, 2)
      }
      return
    }
    case 'out-fence':
      rect(branch, 0, 10, 32, 17)
      rect(bark, 0, 10, 32, 5)
      for (const x of [2, 9, 16, 23, 29]) {
        rect(outline, x, 2, 2, 28)
        rect(gold, x, 4, 2, 4)
      }
      return
    case 'out-bridge':
      rect(outline, 0, 1, 32, 30)
      for (let x = 0; x < 32; x += 4) rect(x % 8 ? 0xbd885c : 0xd2a472, x, 3, 3, 26)
      rect(branch, 0, 1, 32, 3)
      rect(branch, 0, 28, 32, 3)
      rect(gold, 0, 2, 32, 1)
      return
    case 'out-rug':
      rect(0xaf817c, 0, 0, 32, 32)
      rect(0xd8abaa, 1, 2, 30, 28)
      for (const x of [4, 10, 16, 22, 28]) rect(0xedc29e, x, 2, 1, 28)
      for (const y of [5, 11, 17, 23, 28]) rect(0xf1ccb0, 1, y, 30, 1)
      return
    case 'wildflowers':
    case 'out-water-reeds':
      rect(dark, 4, 22, 24, 8)
      rect(green, 2, 18, 28, 7)
      for (const [x, y] of [[5, 12], [12, 7], [20, 11], [26, 4]]) {
        rect(dark, x + 1, y, 2, 24 - y)
        rect(art === 'wildflowers' ? (x % 2 ? pink : gold) : bark, x, y, 5, art === 'wildflowers' ? 4 : 8)
      }
      return
    case 'out-rock':
    case 'painted-rock':
      rect(outline, 2, 12, 28, 17)
      rect(stone, 4, 9, 23, 17)
      rect(0xaea1ac, 8, 6, 16, 8)
      if (ready) pixels(rect, symbols.wave, 10, 8, 2)
      return
    case 'rain-barrel':
      rect(outline, 4, 6, 24, 24)
      rect(bark, 6, 8, 20, 20)
      rect(branch, 6, 19, 20, 3)
      rect(ready ? blue : branch, 6, 6, 20, 8)
      rect(ready ? 0xaed1c4 : 0xb68d64, 8, 8, 16, 2)
      return
    case 'wood-rabbit':
    case 'wood-squirrel':
    case 'wood-hedgehog':
    case 'wood-owl': {
      const { coat, rows } = animals[art]
      rect(outline, 4, 26, 24, 4)
      pixels(rect, rows, 2, 1, 3, { o: coat, w: 0xdcc3a3, y: 0x493c4a })
      if (ready) {
        rect(branch, 27, 13, 2, 17)
        rect(ivory, 24, 13, 8, 7)
        rect(green, 26, 15, 4, 3)
      }
      return
    }
    default: {
      const { base, emblems, color } = props[art]
      rect(outline, 1, 27, 30, 4)
      if (base === 'basket' || base === 'tray') {
        rect(branch, 1, 13, 30, 15)
        rect(color, 3, 15, 26, 11)
        rect(0xe0bc83, 3, 21, 26, 2)
        if (base === 'basket') {
          rect(bark, 6, 6, 20, 3)
          rect(bark, 6, 7, 2, 8)
          rect(bark, 24, 7, 2, 8)
        }
      } else if (base === 'ribbon') {
        rect(branch, 2, 6, 3, 23)
        rect(branch, 27, 6, 3, 23)
        rect(color, 2, 19, 28, 4)
        rect(ready ? blue : 0xab947a, 4, 11, 24, 5)
      } else {
        rect(branch, 5, 4, 22, 25)
        rect(color, 3, 4, 26, 23)
        rect(base === 'book' ? ivory : 0xe1d3af, 5, 6, 22, 17)
        if (base === 'book') rect(bark, 15, 6, 1, 18)
      }
      if (ready) emblems.forEach((symbol, i) =>
        pixels(rect, symbols[symbol], emblems.length === 3 ? 4 + 8 * i : 5 + 12 * i, base === 'basket' ? 5 : 10, 1.5))
      else if (base === 'board' || base === 'book') {
        // A faded sample identifies the activity before its full display is restored.
        pixels(rect, symbols[emblems[0]], 8, 10, 1.5, fadedInks)
      } else rect(0xb39577, 13, base === 'basket' ? 15 : 12, 6, 2)
    }
  }
}
