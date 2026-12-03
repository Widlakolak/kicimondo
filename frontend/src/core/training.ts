import { cats, type CatId } from '../content/catCatalog'
import type { LocationId } from '../content/pack'
import { isSkill, skillIds, skills, trainingTraits, type ExerciseId, type SkillId } from '../content/trainingCatalog'
import { reachableLocations } from '../content/routes'
import { canSelect, isHomeRegion, type Companions, type Friendship } from './companions'
import { playerLevel } from './playerLevel'

export type TrainingAssignment = { cat: CatId; skill: SkillId; token: number }
type Evidence = { cat: CatId; exercise: ExerciseId }
export type Training = { revision: number; assignments: readonly TrainingAssignment[]; evidence: readonly Evidence[] }
export type TrainingContext = Friendship & { companions: Companions; stars: number; location: LocationId; returning?: readonly { cat: CatId }[] }
export type TrainingCommand =
  | { type: 'assign-training'; location: LocationId; cat: CatId; skill: SkillId; expectedActive: CatId | null;
      expectedRevision: number; confirmDismissal: boolean }
  | ({ type: 'cancel-training'; location: LocationId } & TrainingAssignment)
  | ({ type: 'complete-training'; location: LocationId; exercise: ExerciseId } & TrainingAssignment)

export function isTrainingCommand(command: { type: string }): command is TrainingCommand {
  return command.type === 'assign-training' || command.type === 'cancel-training' || command.type === 'complete-training'
}

export const emptyTraining = (): Training => ({ revision: 0, assignments: [], evidence: [] })

export function skillProgress(cat: CatId, skill: SkillId, evidence: readonly Evidence[]) {
  const { talent, affinity } = trainingTraits[cat]
  const required = talent === skill ? 0 : affinity === skill ? 1 : 3
  const exercises = skills[skill].exercises.slice(0, required)
  const next = exercises.find(({ id }) => !evidence.some((entry) => entry.cat === cat && entry.exercise === id))
  const completed = exercises.filter(({ id }) => evidence.some((entry) => entry.cat === cat && entry.exercise === id)).length
  return { required, completed, next, mastered: !next }
}

function stationAvailable(skill: SkillId, context: TrainingContext) {
  const { level, station } = skills[skill]
  return playerLevel(context.stars) >= level && reachableLocations(context.stars).has(station.location) &&
    (!station.prerequisite || context.restored.some(({ object, location }) =>
      object === station.prerequisite && location === station.location))
}

export function canUseFieldSkill(cat: CatId, skill: SkillId, context: TrainingContext, training: Training) {
  return isSkill(skill) && context.companions.active === cat && cats.some(({ id }) => id === cat) &&
    canSelect(cat, context.companions, context) && !training.assignments.some((entry) => entry.cat === cat) &&
    playerLevel(context.stars) >= skills[skill].level && skillProgress(cat, skill, training.evidence).mastered
}

export function hasHistoricalFieldSkill(cat: CatId, skill: SkillId, context: TrainingContext, training: Training) {
  return canSelect(cat, context.companions, context) && playerLevel(context.stars) >= skills[skill].level &&
    skillProgress(cat, skill, training.evidence).mastered &&
    (trainingTraits[cat].talent === skill || stationAvailable(skill, context))
}

export function trainingBlock(cat: CatId, skill: SkillId, context: TrainingContext, training: Training) {
  if (!isHomeRegion(context.location) || !canSelect(cat, context.companions, context)) return 'household'
  if (context.returning?.some((entry) => entry.cat === cat)) return 'returning'
  if (playerLevel(context.stars) < skills[skill].level) return 'level'
  if (!stationAvailable(skill, context)) return 'station'
  if (skillProgress(cat, skill, training.evidence).mastered) return 'mastered'
  if (training.assignments.some((entry) => entry.cat === cat)) return 'training'
  if (training.assignments.some((entry) => entry.skill === skill)) return 'occupied'
  return null
}

export function applyTraining(training: Training, context: TrainingContext, command: TrainingCommand) {
  if (command.location !== context.location || !isHomeRegion(context.location) || !isSkill(command.skill) ||
      !cats.some(({ id }) => id === command.cat)) return null
  const { cat, skill } = command
  if (command.type === 'assign-training') {
    if (command.expectedRevision !== training.revision || training.revision >= Number.MAX_SAFE_INTEGER ||
        command.expectedActive !== context.companions.active || (context.companions.active === cat && command.confirmDismissal !== true) ||
        trainingBlock(cat, skill, context, training)) return null
    const token = training.revision + 1
    const companions = context.companions.active === cat ? { ...context.companions, active: null } : context.companions
    return { companions, training: { ...training, revision: token, assignments: [...training.assignments, { cat, skill, token }] } }
  }
  const assignment = training.assignments.find((entry) => entry.cat === cat && entry.skill === skill && entry.token === command.token)
  if (!assignment || context.companions.active === cat || !canSelect(cat, context.companions, context) || !stationAvailable(skill, context)) return null
  const assignments = training.assignments.filter((entry) => entry !== assignment)
  if (command.type === 'cancel-training') return { companions: context.companions, training: { ...training, assignments } }
  const progress = skillProgress(cat, skill, training.evidence)
  if (context.location !== skills[skill].station.location || !progress.next || progress.next.id !== command.exercise) return null
  const evidence = [...training.evidence, { cat, exercise: command.exercise }]
  return { companions: context.companions, training: { ...training, evidence,
    assignments: progress.completed + 1 === progress.required ? assignments : training.assignments } }
}

function record(value: unknown, size: number): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === size ?
    value as Record<string, unknown> : null
}

export function decodeTraining(raw: unknown, context: TrainingContext): Training | null {
  const data = record(raw, 3)
  if (!data || typeof data.revision !== 'number' || !Number.isSafeInteger(data.revision) || data.revision < 0 ||
      !Array.isArray(data.assignments) || data.assignments.length > skillIds.length ||
      !Array.isArray(data.evidence) || data.evidence.length > cats.length * skillIds.length * 3) return null
  const evidence: Evidence[] = []
  const available = skillIds.filter((skill) => stationAvailable(skill, context))
  const assignedPairs = new Set<string>()
  for (const rawEntry of data.evidence as unknown[]) {
    const entry = record(rawEntry, 2)
    const cat = cats.find(({ id }) => id === entry?.cat)?.id
    const skill = skillIds.find((id) => skills[id].exercises.some(({ id }) => id === entry?.exercise))
    if (!cat || !skill || !canSelect(cat, context.companions, context) || !available.includes(skill)) return null
    const next = skillProgress(cat, skill, evidence).next
    if (!next || next.id !== entry?.exercise) return null
    evidence.push({ cat, exercise: next.id })
    assignedPairs.add(cat + '/' + skill)
  }

  const assignments: TrainingAssignment[] = []
  for (const rawEntry of data.assignments as unknown[]) {
    const entry = record(rawEntry, 3)
    const cat = cats.find(({ id }) => id === entry?.cat)?.id
    const skill = entry?.skill
    const token = entry?.token
    if (!cat || !isSkill(skill) || typeof token !== 'number' || !Number.isSafeInteger(token) || token < 1 || token > data.revision ||
        context.companions.active === cat || !canSelect(cat, context.companions, context) || !available.includes(skill) ||
        skillProgress(cat, skill, evidence).mastered || assignments.some((other) =>
          other.cat === cat || other.skill === skill || other.token === token)) return null
    assignments.push({ cat, skill, token })
    assignedPairs.add(cat + '/' + skill)
  }
  return assignedPairs.size <= data.revision ? { revision: data.revision, assignments, evidence } : null
}
