import type { Anchor, Box, Point } from '../core/room.ts'
import type { OutdoorLocation } from './outdoorRoutes.ts'
import type { Challenge, MatchChallenge, MathChallenge, SortItemId, PictureId, SortChallenge } from './pack.ts'
import type { SkillId } from './trainingCatalog.ts'

type SecretId = keyof typeof import('../i18n/secretsPl.ts').secretActivitiesPl
export type FieldSecret = {
  id: SecretId
  location: OutdoorLocation
  skill: SkillId
  variant: 0 | 1
  anchor: Anchor
  box: Box
  target: Point
}

function clue(id: SecretId, location: OutdoorLocation, skill: SkillId, variant: 0 | 1,
  x: number, y: number, targetX: number, targetY: number): FieldSecret {
  return { id, location, skill, variant, anchor: { id, x, y, radius: 13 },
    box: { x: x - 8, y: y - 11, width: 16, height: 10 }, target: { x: targetX, y: targetY } }
}

export const fieldSecrets: readonly FieldSecret[] = [
  clue('orchard-tree-secret', 'orchard', 'climb', 0, 388, 265, 426, 249),
  clue('orchard-platform-secret', 'orchard', 'jump', 0, 248, 126, 260, 104),
  clue('meadow-rock-secret', 'meadow', 'jump', 1, 254, 260, 252, 226),
  clue('meadow-melody-secret', 'meadow', 'purr', 0, 107, 236, 107, 227),
  clue('trail-oak-secret', 'forest-trail', 'climb', 1, 127, 82, 130, 33),
  clue('clearing-song-secret', 'clearing', 'purr', 1, 252, 111, 252, 102),
  clue('stream-north-islet-secret', 'stream', 'swim', 0, 179, 44, 225, 85),
  clue('stream-south-islet-secret', 'stream', 'swim', 1, 269, 244, 211, 251),
]

export const secretById = (id: string) => fieldSecrets.find((secret) => secret.id === id)
export const secretsIn = (location: string) => fieldSecrets.filter((secret) => secret.location === location)

const basics = (text: SecretId, skillId: string) => ({ text, skillId, difficulty: 'intro' as const })
type Word = MatchChallenge['pairs'][number]['word']
type Picture = MatchChallenge['pictureOrder'][number]
function match(id: SecretId, pairs: readonly (readonly [Word, Picture, Picture?])[]): MatchChallenge {
  const pictures = pairs.map(([, picture]) => picture)
  return { ...basics(id, 'picture-matching'), type: 'MATCH_PAIRS',
    pairs: pairs.map(([word, picture, cue]) => ({ id: word + '-pair', word, picture, cue })),
    pictureOrder: [...pictures.slice(1), pictures[0]] }
}

function count(id: SecretId, seed: number, counter: MathChallenge['counter'], illustration: PictureId): MathChallenge {
  return { ...basics(id, 'arithmetic-within-ten'), type: 'MATH_CHOICE', operations: ['count'], maximum: 10, seed, counter, illustration }
}

type Illustrated = SortItemId & PictureId
const items = (ids: readonly Illustrated[]) => ids.map((id) => ({ id, picture: id }))
function sequence(id: SecretId, [first, second, third]: readonly [Illustrated, Illustrated, Illustrated]): SortChallenge {
  return { ...basics(id, 'logical-sequencing'), type: 'SORT_ORDER', mode: 'sequence',
    items: items([third, first, second]), order: [first, second, third] }
}

export const secretChallenges = {
  'orchard-tree-secret': match('orchard-tree-secret', [['apple', 'apple', 'apple'],
    ['out-leaf', 'out-leaf', 'out-leaf'], ['out-round-leaf', 'out-round-leaf', 'out-round-leaf']]),
  'orchard-platform-secret': count('orchard-platform-secret', 14103, 'out-pear', 'pear'),
  'meadow-rock-secret': sequence('meadow-rock-secret', ['out-circle', 'out-triangle', 'out-square']),
  'meadow-melody-secret': sequence('meadow-melody-secret', ['out-dot-strip', 'out-line-strip', 'out-mix-strip']),
  'trail-oak-secret': match('trail-oak-secret', [['out-cone', 'out-pine-tree', 'out-cone'],
    ['out-acorn', 'out-oak-tree', 'out-acorn']]),
  'clearing-song-secret': match('clearing-song-secret', [['out-dot-left', 'out-dot-left', 'out-dot-left'],
    ['out-stripe-left', 'out-stripe-left', 'out-stripe-left'], ['out-diamond-left', 'out-diamond-left', 'out-diamond-left']]),
  'stream-north-islet-secret': count('stream-north-islet-secret', 14037, 'out-stone', 'out-oval-pebble'),
  'stream-south-islet-secret': {
    ...basics('stream-south-islet-secret', 'classify-objects'), type: 'SORT_ORDER', mode: 'categories',
    items: items(['out-circle', 'out-triangle', 'out-round-pebble', 'out-square']),
    groups: ['out-rounded', 'out-angular'],
    assignments: { 'out-circle': 'out-rounded', 'out-round-pebble': 'out-rounded',
      'out-triangle': 'out-angular', 'out-square': 'out-angular' },
    groupPictures: { 'out-rounded': 'out-circle', 'out-angular': 'out-square' },
  },
} satisfies Record<SecretId, Challenge>
