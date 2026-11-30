import type { Point } from '../core/room.ts'
import type { StrokeGuide } from '../core/trace.ts'

export const levels = ['easy', 'medium', 'hard'] as const
export type Level = (typeof levels)[number]
export type WritingKind = 'patterns' | 'digits' | 'letters'
export type Handwriting = {
  id: string
  kind: WritingKind
  level: Level
  label: string
  guide: StrokeGuide
}

type Mark = readonly [number, number]
type Stroke = readonly Mark[]
type Model = readonly [string, string, Stroke, 'curve'?]
const radii: Record<Level, number> = { easy: .062, medium: .049, hard: .037 }

export function line(stroke: Stroke): Point[] {
  return stroke.map(([x, y]) => ({ x: x / 100, y: y / 100 }))
}

// Smooth through the authored landmarks. The same polyline draws the corridor and measures input.
export function curve(stroke: Stroke): Point[] {
  const points = line(stroke)
  const path = [points[0]]
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[Math.max(0, i - 1)], b = points[i]
    const c = points[i + 1], d = points[Math.min(points.length - 1, i + 2)]
    const value = (a: number, b: number, c: number, d: number, t: number) =>
      .5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t)
    for (let step = 1; step <= 6; step++) {
      const t = step / 6
      path.push({ x: value(a.x, b.x, c.x, d.x, t), y: value(a.y, b.y, c.y, d.y, t) })
    }
  }
  return path
}

const patterns: Record<Level, readonly Model[]> = {
  easy: [
    ['rail', 'Prosta kreska', [[14, 48], [222, 48]]],
    ['rain', 'Kreska w dół', [[118, 14], [118, 81]]],
    ['slide', 'Zjazd', [[29, 23], [211, 76]]],
    ['bridge', 'Mostek', [[15, 71], [56, 34], [113, 20], [168, 33], [222, 70]], 'curve'],
    ['gentle-wave', 'Łagodna fala', [[14, 57], [48, 27], [86, 33], [137, 65], [177, 72], [221, 45]], 'curve'],
    ['ramp', 'Pochylnia', [[15, 71], [58, 71], [150, 30], [224, 30]]],
    ['bent-line', 'Za rogiem', [[15, 30], [116, 30], [158, 40], [173, 63], [173, 81]], 'curve'],
    ['two-hills', 'Dwa pagórki', [[14, 71], [48, 34], [82, 30], [113, 65], [143, 51], [175, 25], [221, 69]], 'curve'],
    ['shelf', 'Półeczka', [[30, 15], [30, 68], [203, 68]]],
    ['dip-and-climb', 'Dołek i podjazd', [[14, 47], [47, 76], [79, 76], [117, 47], [166, 39], [221, 48]], 'curve'],
  ],
  medium: [
    ['zigzag', 'Zygzak', [[13, 69], [46, 25], [80, 70], [115, 25], [149, 70], [184, 25], [225, 66]]],
    ['arches', 'Trzy arkady', [[14, 74], [32, 42], [52, 31], [79, 72], [101, 37], [122, 27], [149, 73], [176, 32], [196, 29], [225, 72]], 'curve'],
    ['hook', 'Haczyk', [[32, 21], [112, 21], [174, 30], [182, 58], [156, 76], [117, 69], [113, 50]], 'curve'],
    ['steps', 'Schodki', [[16, 77], [69, 77], [69, 59], [120, 59], [120, 40], [172, 40], [172, 21], [223, 21]]],
    ['single-loop', 'Pętelka', [[14, 66], [69, 61], [105, 34], [131, 20], [153, 36], [140, 59], [109, 63], [103, 48], [154, 51], [222, 64]], 'curve'],
    ['round-step', 'Okrągły stopień', [[14, 68], [70, 68], [96, 63], [111, 33], [143, 23], [180, 31], [222, 31]], 'curve'],
    ['mountain-path', 'Górski szlak', [[14, 70], [68, 30], [96, 47], [145, 20], [182, 68], [224, 68]]],
    ['s-bend', 'Esowata ścieżka', [[24, 28], [97, 22], [148, 30], [146, 48], [83, 54], [83, 72], [138, 79], [213, 72]], 'curve'],
    ['scallop-valley', 'Dwa dołki i haczyk', [[14, 30], [44, 67], [68, 69], [103, 34], [132, 67], [161, 72], [206, 42], [225, 47]], 'curve'],
    ['rounded-return', 'Zakole', [[16, 23], [102, 23], [178, 24], [210, 47], [177, 71], [93, 73], [51, 60], [69, 48]], 'curve'],
  ],
  hard: [
    ['double-loops', 'Podwójna pętelka', [[14, 71], [53, 61], [79, 27], [99, 18], [111, 36], [90, 53], [70, 55], [109, 69], [141, 60], [165, 29], [186, 20], [196, 37], [177, 54], [156, 55], [184, 69], [224, 70]], 'curve'],
    ['carousel', 'Karuzela z wyjazdem', [[25, 58], [77, 55], [112, 32], [151, 21], [181, 39], [166, 69], [133, 79], [105, 63], [104, 41], [131, 33], [147, 48], [137, 62], [122, 55], [167, 57], [223, 49]], 'curve'],
    ['tall-short', 'Wysoko i nisko', [[14, 76], [55, 20], [79, 76], [106, 51], [127, 76], [171, 20], [191, 76], [225, 50]]],
    ['linked-hooks', 'Splot haczyków', [[14, 79], [49, 29], [77, 22], [92, 43], [68, 60], [58, 47], [94, 43], [118, 71], [140, 71], [166, 25], [196, 25], [209, 47], [186, 63], [171, 55], [225, 47]], 'curve'],
    ['figure-and-tail', 'Ósemka z ogonkiem', [[14, 80], [69, 61], [97, 48], [75, 28], [87, 17], [122, 20], [135, 33], [112, 53], [84, 69], [96, 82], [136, 76], [158, 54], [184, 47], [223, 69]], 'curve'],
    ['roof-and-loop', 'Dach i pętla', [[14, 74], [53, 43], [78, 53], [116, 24], [133, 58], [157, 71], [187, 65], [197, 46], [181, 36], [163, 43], [174, 60], [222, 76]]],
    ['stairs-and-arc', 'Schodki pod łukiem', [[14, 75], [52, 75], [58, 49], [86, 50], [92, 26], [124, 25], [159, 33], [176, 53], [163, 71], [132, 70], [117, 58], [142, 51], [219, 51]], 'curve'],
    ['ribbon', 'Wstążka', [[14, 58], [47, 28], [75, 28], [111, 70], [153, 77], [175, 47], [153, 22], [116, 26], [88, 59], [55, 74], [27, 65]], 'curve'],
    ['loop-and-tooth', 'Pętla i ząbki', [[14, 61], [59, 61], [82, 42], [89, 20], [105, 28], [96, 49], [77, 51], [117, 69], [139, 40], [156, 69], [182, 27], [224, 67]]],
    ['spiral-and-wave', 'Ślimak i fala', [[110, 49], [98, 37], [76, 40], [67, 57], [85, 73], [112, 71], [133, 52], [129, 27], [103, 18], [69, 23], [48, 44], [51, 67], [81, 84], [137, 77], [169, 46], [194, 43], [224, 66]], 'curve'],
  ],
}

const digits: Record<string, readonly Point[][]> = {
  '0': [curve([[48, 17], [29, 25], [24, 53], [30, 76], [48, 83], [66, 75], [71, 49], [64, 24], [48, 17]])],
  '1': [line([[34, 34], [51, 17], [51, 83]])],
  '2': [curve([[27, 31], [37, 19], [56, 18], [69, 27], [67, 41], [51, 59], [27, 81]]).concat(line([[73, 81]]))],
  '3': [curve([[29, 25], [46, 17], [64, 23], [67, 36], [56, 46], [45, 49], [61, 53], [70, 64], [63, 77], [43, 82], [28, 74]])],
  '4': [line([[59, 17], [26, 61], [74, 61]]), line([[62, 39], [62, 83]])],
  '5': [line([[68, 18], [35, 18], [31, 48]]).concat(curve([[31, 48], [49, 43], [65, 50], [70, 65], [59, 79], [40, 82], [28, 74]]).slice(1))],
  '6': [curve([[63, 18], [43, 24], [30, 41], [25, 65], [35, 80], [53, 81], [68, 68], [65, 53], [49, 47], [32, 55], [25, 65]])],
  '7': [line([[26, 18], [72, 18], [40, 83]])],
  '8': [curve([[46, 48], [31, 36], [29, 25], [45, 17], [62, 21], [68, 33], [57, 44], [40, 53], [28, 65], [32, 76], [49, 83], [66, 76], [70, 64], [58, 54], [46, 48]])],
  '9': [curve([[68, 38], [59, 21], [41, 17], [27, 29], [29, 46], [44, 54], [58, 51], [68, 38], [67, 58], [56, 75], [43, 82]])],
}

const letters: Record<string, readonly Point[][]> = {
  A: [line([[24, 82], [49, 17], [74, 82]]), line([[33, 57], [65, 57]])],
  E: [line([[30, 17], [30, 82]]), line([[30, 17], [73, 17]]), line([[30, 48], [66, 48]]), line([[30, 82], [73, 82]])],
  I: [line([[48, 17], [48, 82]])],
  L: [line([[30, 17], [30, 82], [73, 82]])],
  M: [line([[22, 82], [22, 17], [49, 55], [76, 17], [76, 82]])],
  O: [curve([[49, 17], [29, 23], [20, 49], [29, 75], [49, 83], [68, 76], [79, 50], [69, 25], [49, 17]])],
  T: [line([[21, 17], [77, 17]]), line([[49, 17], [49, 82]])],
  U: [curve([[25, 17], [25, 42], [26, 65], [36, 79], [49, 83], [64, 78], [73, 64], [74, 42], [74, 17]])],
}

function exercise(id: string, kind: WritingKind, level: Level, label: string, strokes: readonly Point[][]): Handwriting {
  return { id, kind, level, label, guide: {
    strokes, bounds: { x: 0, y: 0, width: kind === 'patterns' ? 2.4 : .98, height: 1 },
    tolerance: radii[level], coverage: .98,
  } }
}

export const handwriting: readonly Handwriting[] = [
  ...levels.flatMap((level) => patterns[level].map(([id, label, points, shape]) =>
    exercise('pattern-' + id, 'patterns', level, label, [shape === 'curve' ? curve(points) : line(points)]))),
  ...Object.entries(digits).map(([digit, strokes]) => exercise('digit-' + digit, 'digits',
    '017'.includes(digit) ? 'easy' : '3869'.includes(digit) ? 'hard' : 'medium', digit, strokes)),
  ...Object.entries(letters).map(([letter, strokes]) => exercise('letter-' + letter.toLowerCase(), 'letters',
    'ILT'.includes(letter) ? 'easy' : 'ME'.includes(letter) ? 'hard' : 'medium', letter, strokes)),
]

// Compare translation, scale and mirror-normalized paths at equal arc distances.
function outlineKey(path: readonly Point[]): string {
  const lengths = [0]
  for (let i = 1; i < path.length; i++) {
    lengths.push(lengths[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y))
  }
  const total = lengths[lengths.length - 1]
  const quantized = Array.from({ length: 25 }, (_, sample) => {
    const target = sample === 24 ? total : total * sample / 24
    const next = Math.max(1, lengths.findIndex((length) => length >= target))
    const t = (target - lengths[next - 1]) / (lengths[next] - lengths[next - 1])
    const start = path[next - 1], end = path[next]
    return { x: start.x + (end.x - start.x) * t, y: start.y + (end.y - start.y) * t }
  })
  const encode = (points: readonly Point[], dx: number, dy: number) => points.map(({ x, y }) =>
    [Math.round(100 * dx * (x - points[0].x) / total), Math.round(100 * dy * (y - points[0].y) / total)].join(',')).join(' ')
  const reflected = [[1, 1], [1, -1], [-1, 1], [-1, -1]]
  return reflected.flatMap(([x, y]) => [encode(quantized, x, y), encode([...quantized].reverse(), x, y)]).sort()[0]
}

export function validateHandwriting(entries: readonly Handwriting[] = handwriting) {
  if (entries.length !== 48 || new Set(entries.map(({ id }) => id)).size !== 48 ||
      new Set(entries.map(({ kind, label }) => kind + label)).size !== 48 ||
      levels.some((level) => entries.filter((item) => item.kind === 'patterns' && item.level === level).length !== 10) ||
      '0123456789'.split('').some((digit) => !entries.some(({ id }) => id === 'digit-' + digit)) ||
      'aeilmotu'.split('').some((letter) => !entries.some(({ id }) => id === 'letter-' + letter))) {
    throw new Error('Invalid handwriting catalog')
  }
  const outlines = new Set<string>()
  for (const { id, kind, guide } of entries) {
    if (!/^(pattern|digit|letter)-[a-z0-9-]+$/.test(id) || guide.strokes.length < 1 || guide.strokes.length > 4 ||
        guide.strokes.some((path) => {
          if (path.length < 2 || path.length > 128) return true
          let length = 0
          for (let i = 0; i < path.length; i++) {
            const { x, y } = path[i]
            if (!Number.isFinite(x) || !Number.isFinite(y) || x < .08 || y < .08 ||
                x > guide.bounds.width - .08 || y > guide.bounds.height - .08) return true
            if (i > 0) {
              const segment = Math.hypot(x - path[i - 1].x, y - path[i - 1].y)
              if (segment < .001) return true
              length += segment
            }
          }
          return length < .18 || length > 6
        })) throw new Error('Invalid handwriting strokes for ' + id)
    if (kind === 'patterns') {
      const signature = outlineKey(guide.strokes[0])
      if (outlines.has(signature)) throw new Error('Duplicate pattern geometry for ' + id)
      outlines.add(signature)
    }
  }
}
