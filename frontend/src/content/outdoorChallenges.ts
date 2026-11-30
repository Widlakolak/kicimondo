import type { outdoorText, outdoorPl } from '../i18n/outdoorPl.ts'
import type { Challenge, MatchChallenge, MathChallenge, MathOperation, PictureId, SortChallenge, SortItemId, TraceChallenge } from './pack.ts'
import { outdoorPaths } from './outdoorPaths.ts'

type TaskId = keyof typeof outdoorText
const basics = (text: TaskId, skillId: string) => ({ text, skillId, difficulty: 'intro' as const })
type PictureWord = MatchChallenge['pairs'][number]['word'] & MatchChallenge['pictureOrder'][number]
type Icon = SortItemId & PictureId
type Group = keyof typeof outdoorPl.groups

function math(text: TaskId, seed: number, operation: MathOperation, counter: MathChallenge['counter'], illustration: PictureId): MathChallenge {
  return { ...basics(text, 'arithmetic-within-ten'), type: 'MATH_CHOICE', maximum: 10, seed, operations: [operation], counter, illustration }
}

function pair(text: TaskId, matches: readonly (readonly [PictureWord, PictureWord?])[], skill = 'picture-matching'): MatchChallenge {
  const pictures = matches.map(([word]) => word)
  return { ...basics(text, skill), type: 'MATCH_PAIRS',
    pairs: matches.map(([word, cue]) => ({ id: word + '-pair', word, picture: word, cue })),
    pictureOrder: [...pictures.slice(1), pictures[0]] }
}
const same = (text: TaskId, icons: readonly PictureWord[]) => pair(text, icons.map((icon) => [icon, icon]))

const illustrated = (icons: readonly Icon[]) => icons.map((id) => ({ id, picture: id }))
function sequence(text: TaskId, [first, second, third]: readonly [Icon, Icon, Icon], skill = 'logical-sequencing'): SortChallenge {
  return { ...basics(text, skill), type: 'SORT_ORDER', mode: 'sequence',
    items: illustrated([third, first, second]), order: [first, second, third] }
}

function categories(text: TaskId, [left, right]: readonly [Group, Group], [a, b, c, d]: readonly [Icon, Icon, Icon, Icon],
  groupPictures: Partial<Record<Group, PictureId>>): SortChallenge {
  return { ...basics(text, 'classify-objects'), type: 'SORT_ORDER', mode: 'categories',
    items: illustrated([a, c, b, d]), groups: [left, right], assignments: { [a]: left, [b]: left, [c]: right, [d]: right },
    groupPictures }
}

function trace(text: keyof typeof outdoorPaths, tolerance: number): TraceChallenge {
  const path = outdoorPaths[text].map(([x, y]) => ({ x, y }))
  const last = path.length - 1
  return { ...basics(text, 'hand-eye-coordination'), type: 'TRACE_PATH', width: 2.4, path, tolerance,
    coverage: .94, targets: [0, Math.round(last * .25), Math.round(last * .5), Math.round(last * .75), last] }
}

export const outdoorChallenges = {
  'orchard-apple-basket': math('orchard-apple-basket', 11021, 'count', 'apple', 'apple'),
  'orchard-pear-crate': math('orchard-pear-crate', 11027, 'add', 'out-pear', 'pear'),
  'orchard-fruit-sort': categories('orchard-fruit-sort', ['out-tree-fruit', 'out-ground-fruit'],
    ['apple', 'pear', 'out-strawberry', 'out-watermelon'], { 'out-tree-fruit': 'out-apple-tree', 'out-ground-fruit': 'out-strawberry' }),
  'orchard-tree-cards': pair('orchard-tree-cards', [['apple', 'out-apple-tree'], ['pear', 'out-pear-tree'], ['out-plum', 'out-plum-tree']]),
  'orchard-fruit-cycle': sequence('orchard-fruit-cycle', ['out-bud', 'out-apple-flower', 'apple']),
  'orchard-fruit-sign': pair('orchard-fruit-sign', [['apple'], ['pear'], ['out-plum']], 'word-picture-matching'),
  'orchard-rain-barrel': math('orchard-rain-barrel', 11039, 'count', 'out-drop', 'out-drop'),
  'orchard-crate-labels': same('orchard-crate-labels', ['out-circle', 'out-square', 'out-triangle']),
  'orchard-watering-curve': trace('orchard-watering-curve', .075),
  'orchard-post-ribbon': trace('orchard-post-ribbon', .065),

  'meadow-flower-basket': math('meadow-flower-basket', 11047, 'count', 'flower', 'out-red-flower'),
  'meadow-wing-pairs': pair('meadow-wing-pairs', [['out-dot-right', 'out-dot-left'], ['out-stripe-right', 'out-stripe-left'],
    ['out-diamond-right', 'out-diamond-left']], 'mirror-symmetry'),
  'meadow-flower-colours': categories('meadow-flower-colours', ['out-spotted-flowers', 'out-striped-flowers'],
    ['out-red-flower', 'out-red-rose', 'out-blue-flower', 'out-blue-bell'], { 'out-spotted-flowers': 'out-red-flower', 'out-striped-flowers': 'out-blue-flower' }),
  'meadow-opening-bud': sequence('meadow-opening-bud', ['out-bud', 'out-half-bud', 'out-red-flower']),
  'meadow-stem-order': sequence('meadow-stem-order', ['out-short-stem', 'out-mid-stem', 'out-tall-stem'], 'compare-sizes'),
  'meadow-pattern-board': same('meadow-pattern-board', ['out-dot-strip', 'out-line-strip', 'out-mix-strip']),
  'meadow-butterfly-count': math('meadow-butterfly-count', 11059, 'subtract', 'out-moth', 'out-butterfly'),
  'meadow-rabbit-riddle': pair('meadow-rabbit-riddle', [['out-rabbit-ears', 'out-rabbit'], ['out-mouse-ears', 'out-mouse'], ['out-squirrel-ears', 'out-squirrel']]),
  'meadow-wind-waves': trace('meadow-wind-waves', .072),
  'meadow-flower-loop': trace('meadow-flower-loop', .061),

  'forest-trail-squirrel-riddle': pair('forest-trail-squirrel-riddle', [['out-bushy-tail', 'out-squirrel'], ['out-round-tail', 'out-rabbit'], ['out-thin-tail', 'out-mouse']]),
  'forest-trail-hedgehog-riddle': pair('forest-trail-hedgehog-riddle', [['out-quills', 'out-hedgehog'], ['out-fur', 'out-rabbit'], ['out-feathers', 'out-bird']]),
  'forest-trail-tracks': same('forest-trail-tracks', ['out-bird-track', 'out-rabbit-track', 'out-squirrel-track']),
  'forest-trail-pinecones': math('forest-trail-pinecones', 11069, 'count', 'out-cone', 'out-cone'),
  'forest-trail-sign-order': sequence('forest-trail-sign-order', ['out-small-sign', 'out-mid-sign', 'out-big-sign'], 'quantity-order'),
  'forest-trail-pine-counter': math('forest-trail-pine-counter', 11071, 'add', 'out-pine', 'out-pine'),
  'forest-trail-shady-bends': trace('forest-trail-shady-bends', .070),
  'forest-trail-stone-loop': trace('forest-trail-stone-loop', .062),

  'clearing-owl-riddle': pair('clearing-owl-riddle', [['out-acorn-shadow', 'out-acorn'], ['out-wing-shadow', 'out-butterfly'], ['out-drop-shadow', 'out-drop']]),
  'clearing-picnic-story': sequence('clearing-picnic-story', ['out-spread-cloth', 'out-packed-basket', 'out-picnic-meal']),
  'clearing-leaf-basket': math('clearing-leaf-basket', 11083, 'count', 'out-leaf', 'out-oak'),
  'clearing-flower-sum': math('clearing-flower-sum', 11087, 'add', 'flower', 'out-blue-flower'),
  'clearing-shadow-cards': pair('clearing-shadow-cards', [['out-leaf-shadow', 'out-leaf'], ['out-stone-shadow', 'out-stone'], ['out-cone-shadow', 'out-cone']]),
  'clearing-nature-sort': categories('clearing-nature-sort', ['out-leaves', 'out-stones'],
    ['out-leaf', 'out-oak', 'out-stone', 'out-oval-pebble'], { 'out-leaves': 'out-leaf', 'out-stones': 'out-stone' }),
  'clearing-loop-and-tail': trace('clearing-loop-and-tail', .061),
  'clearing-arch-ribbon': trace('clearing-arch-ribbon', .069),

  'stream-stone-count': math('stream-stone-count', 11093, 'count', 'out-stone', 'out-stone'),
  'stream-reed-count': math('stream-reed-count', 11113, 'subtract', 'out-reeds', 'out-reeds'),
  'stream-ripple-order': sequence('stream-ripple-order', ['out-small-ripple', 'out-mid-ripple', 'out-big-ripple'], 'compare-sizes'),
  'stream-water-shapes': pair('stream-water-shapes', [['out-leaf-shadow-pair', 'out-leaf'], ['out-stone-reflection', 'out-stone'], ['out-reed-reflection', 'out-reeds']]),
  'stream-pebble-sort': categories('stream-pebble-sort', ['out-rounded', 'out-angular'],
    ['out-round-pebble', 'out-oval-pebble', 'out-square-pebble', 'out-long-pebble'], { 'out-rounded': 'out-circle', 'out-angular': 'out-square' }),
  'stream-wave-line': trace('stream-wave-line', .070),
  'stream-bridge-arches': trace('stream-bridge-arches', .063),

  'grove-acorn-count': math('grove-acorn-count', 11117, 'count', 'out-acorn', 'out-acorn'),
  'grove-leaf-pairs': pair('grove-leaf-pairs', [['out-oak', 'out-oak-tree'], ['out-pine', 'out-pine-tree']]),
  'grove-leaf-sort': categories('grove-leaf-sort', ['out-lobed', 'out-needlelike'],
    ['out-oak', 'out-round-leaf', 'out-pine', 'out-needles'], { 'out-lobed': 'out-oak', 'out-needlelike': 'out-needles' }),
  'grove-acorn-sum': math('grove-acorn-sum', 11131, 'add', 'out-acorn', 'out-acorn'),
  'grove-woodland-book': sequence('grove-woodland-book', ['out-blank-page', 'out-drawn-page', 'out-bound-book']),
  'grove-hill-writing': trace('grove-hill-writing', .064),
  'grove-hook-writing': trace('grove-hook-writing', .061),
} satisfies Record<TaskId, Challenge>

export const outdoorAnimals = {
  'meadow-rabbit-riddle': 'out-rabbit',
  'forest-trail-squirrel-riddle': 'out-squirrel',
  'forest-trail-hedgehog-riddle': 'out-hedgehog',
  'clearing-owl-riddle': 'out-owl',
} as const satisfies Record<keyof typeof outdoorPl.animals, PictureId>
