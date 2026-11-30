import type { CatId } from './catCatalog.ts'
import type { LocationId } from './pack.ts'
import type { Anchor, Box, Point } from '../core/room.ts'
import type { StrokeGuide } from '../core/trace.ts'
import { curve, line } from './handwriting.ts'

export const skillIds = ['jump', 'climb', 'purr', 'swim'] as const
export type SkillId = (typeof skillIds)[number]
export type ExerciseId = `${SkillId}-0${1 | 2 | 3}`
type Exercise = { id: ExerciseId; guide: StrokeGuide }

function exercise(id: ExerciseId, marks: readonly (readonly [number, number])[], tolerance: number, rounded = false): Exercise {
  return { id, guide: { bounds: { x: 0, y: 0, width: 2.4, height: 1 }, strokes: [rounded ? curve(marks) : line(marks)],
    tolerance, coverage: .98 } }
}

function station(location: LocationId, skill: SkillId, x: number, y: number, cat: Point, prerequisite?: string) {
  const anchor: Anchor = { id: `training-${skill}`, x, y, radius: 14 }
  const box: Box = { x: x - 12, y: y - 17, width: 24, height: 17 }
  return { location, anchor, cat, box, prerequisite }
}

export const skills = {
  jump: {
    level: 2, icon: '↗', station: station('playroom', 'jump', 119, 132, { x: 109, y: 111 }),
    exercises: [
      exercise('jump-01', [[14,72],[58,72],[98,27],[134,72],[178,72],[204,45],[224,45]], .064),
      exercise('jump-02', [[14,67],[44,29],[71,67],[113,20],[145,67],[181,47],[214,67],[226,67]], .054),
      exercise('jump-03', [[14,73],[45,58],[66,20],[86,55],[117,55],[140,79],[165,33],[190,23],[225,66]], .049),
    ],
  },
  climb: {
    level: 3, icon: '↑', station: station('garden', 'climb', 216, 117, { x: 230, y: 106 }, 'garden-post'),
    exercises: [
      exercise('climb-01', [[15,79],[65,79],[65,52],[135,52],[135,23],[222,23]], .065),
      exercise('climb-02', [[15,74],[54,74],[54,19],[103,19],[103,57],[152,57],[152,30],[225,30]], .055),
      exercise('climb-03', [[15,79],[48,79],[48,61],[85,61],[85,49],[117,49],[117,23],[160,23],[160,41],[190,41],[190,20],[224,20]], .049),
    ],
  },
  purr: {
    level: 4, icon: '◯', station: station('living', 'purr', 115, 162, { x: 128, y: 147 }),
    exercises: [
      exercise('purr-01', [[14,65],[48,45],[80,31],[109,42],[139,64],[167,65],[196,45],[224,41]], .064, true),
      exercise('purr-02', [[15,72],[61,65],[99,38],[130,21],[149,44],[127,68],[99,61],[94,41],[157,55],[225,70]], .055, true),
      exercise('purr-03', [[15,71],[43,58],[69,25],[93,23],[109,44],[88,66],[67,55],[82,42],[116,57],[147,71],[172,59],[190,29],[224,37]], .050, true),
    ],
  },
  swim: {
    level: 5, icon: '≈', station: station('bathroom', 'swim', 219, 125, { x: 235, y: 113 }),
    exercises: [
      exercise('swim-01', [[15,49],[47,24],[83,38],[122,71],[163,72],[194,48],[225,40]], .063, true),
      exercise('swim-02', [[15,64],[42,32],[72,24],[105,52],[133,70],[163,48],[190,23],[224,47]], .054, true),
      exercise('swim-03', [[15,52],[40,27],[65,31],[92,71],[114,70],[141,34],[162,27],[187,46],[207,69],[226,51]], .049, true),
    ],
  },
} satisfies Record<SkillId, { level: number; icon: string; station: ReturnType<typeof station>; exercises: readonly Exercise[] }>

export const trainingTraits: Record<CatId, { talent?: SkillId; affinity: SkillId }> = {
  amber: { talent: 'purr', affinity: 'climb' },
  puszek: { talent: 'swim', affinity: 'purr' },
  latka: { talent: 'climb', affinity: 'jump' },
  cien: { affinity: 'jump' },
  migotka: { talent: 'jump', affinity: 'climb' },
  sparkle: { affinity: 'purr' },
}

export const isSkill = (id: unknown): id is SkillId =>
  typeof id === 'string' && Object.prototype.hasOwnProperty.call(skills, id)
