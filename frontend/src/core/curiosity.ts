import { cats, type CatId } from '../content/catCatalog'
import { isOutdoor } from '../content/outdoorRoutes'
import { isLocation, quests, transitions, type Checkpoint, type LocationId } from '../content/pack'
import { pathBetween } from '../content/routes'
import { assignedHome, canSelect, isHomeRegion } from './companions'
import type { Save } from './progress'

export const curiosityMaximum = 100
export const curiosityCost = 20
export const curiosityRecovery = 25
export type ReturnTicket = { cat: CatId; reward: string; origin: Checkpoint }
export type ReturnJourney = ReturnTicket & { destination: Checkpoint; step: number }
export type Curiosity = {
  values: Readonly<Record<CatId, number>>
  decision: ReturnTicket | null
  together: ReturnJourney | null
  solo: readonly ReturnJourney[]
  restRevision: number
}

export type ReturnMotion = {
  mode: 'together' | 'solo'
  cat: CatId
  reward: string
  step: number
  interaction: string
}

type JourneyIdentity = { cat: CatId; reward: string; step: number; location: LocationId }
export type CuriosityCommand =
  | { type: 'choose-return'; cat: CatId; reward: string; location: LocationId; choice: 'stay' | 'together' }
  | ({ type: 'return-step'; interaction: string } & JourneyIdentity)
  | ({ type: 'skip-return' } & JourneyIdentity)
  | ({ type: 'finish-solo-return'; interaction: string } & JourneyIdentity)
  | { type: 'complete-rest'; cat: CatId; location: LocationId; expectedRevision: number; expectedValue: number }

type Context = Pick<Save, 'checkpoint' | 'companions' | 'curiosity' | 'training' | 'discovered' | 'trust' | 'restored' | 'rewards'>

export function isCuriosityCommand(command: { type: string }): command is CuriosityCommand {
  return command.type === 'choose-return' || command.type === 'return-step' || command.type === 'skip-return' ||
    command.type === 'finish-solo-return' || command.type === 'complete-rest'
}

export function emptyCuriosity(): Curiosity {
  return { values: Object.fromEntries(cats.map(({ id }) => [id, curiosityMaximum])) as Record<CatId, number>,
    decision: null, together: null, solo: [], restRevision: 0 }
}

export function returningCats(state: Curiosity): CatId[] {
  return [...state.solo.map(({ cat }) => cat), ...(state.together ? [state.together.cat] : [])]
}

export const isReturning = (state: Curiosity, cat: string) =>
  state.together?.cat === cat || state.solo.some((journey) => journey.cat === cat)

export function isRestingAtHome(cat: CatId, context: Context) {
  return canSelect(cat, context.companions, context) && context.companions.active !== cat &&
    !context.training.assignments.some((entry) => entry.cat === cat) && !isReturning(context.curiosity, cat)
}

export function canRest(cat: CatId, context: Context) {
  return isHomeRegion(context.checkpoint.location) && !context.curiosity.together && !context.curiosity.decision &&
    isRestingAtHome(cat, context) && context.curiosity.values[cat] < curiosityMaximum
}

const restore = (value: number) => Math.min(curiosityMaximum, value + curiosityRecovery)
export const lowCuriosity = (value: number) => value > 0 && value <= curiosityCost

export function spendCuriosity(context: Context, reward: string): Curiosity {
  const { curiosity, companions: { active }, checkpoint } = context
  if (!active || !isOutdoor(checkpoint.location)) return curiosity
  const values = { ...curiosity.values }
  values[active] = Math.max(0, values[active] - curiosityCost)
  for (const { id } of cats) {
    if (isRestingAtHome(id, context)) values[id] = restore(values[id])
  }
  return { ...curiosity, values, decision: values[active] === 0 ? { cat: active, reward, origin: checkpoint } : null }
}

const samePoint = (a: Checkpoint, b: Checkpoint) => a.location === b.location && a.spawn === b.spawn
const knownCat = (id: unknown) => cats.find((cat) => cat.id === id)

function routeHome(ticket: ReturnTicket, points: number) {
  const cat = knownCat(ticket.cat)
  return cat ? pathBetween(ticket.origin.location, assignedHome(cat), points) : null
}

function validRoute(journey: ReturnJourney, points: number) {
  const route = routeHome(journey, points)
  const destination = route?.[route.length - 1]?.target
  return destination && samePoint(destination, journey.destination) && route?.[journey.step] ? route : null
}

export function returnMotions(context: Context, points: number): ReturnMotion[] {
  const { curiosity: { together, solo }, checkpoint } = context
  const motions: ReturnMotion[] = []
  if (together) {
    const edge = validRoute(together, points)?.[together.step]
    if (edge?.location === checkpoint.location) motions.push({ mode: 'together', cat: together.cat, reward: together.reward,
      step: together.step, interaction: edge.interaction })
  }
  for (const journey of solo) {
    if (journey.origin.location !== checkpoint.location) continue
    const edge = validRoute(journey, points)?.[0]
    if (edge) motions.push({ mode: 'solo', cat: journey.cat, reward: journey.reward, step: 0, interaction: edge.interaction })
  }
  return motions
}

export function finishSoloCommand(journey: ReturnJourney, location: LocationId, points: number): Extract<CuriosityCommand, { type: 'finish-solo-return' }> | null {
  const edge = validRoute(journey, points)?.[0]
  return edge ? { type: 'finish-solo-return', location, cat: journey.cat, reward: journey.reward,
    step: journey.step, interaction: edge.interaction } : null
}

const matches = (journey: ReturnJourney, command: JourneyIdentity) =>
  journey.cat === command.cat && journey.reward === command.reward && journey.step === command.step

export function applyCuriosity(save: Save, points: number, command: CuriosityCommand): Save {
  const { curiosity, checkpoint } = save
  if (checkpoint.location !== command.location) return save
  if (command.type === 'complete-rest') {
    const { cat, expectedRevision, expectedValue } = command
    if (!knownCat(cat) || expectedRevision !== curiosity.restRevision || expectedValue !== curiosity.values[cat] ||
        expectedRevision >= Number.MAX_SAFE_INTEGER || !canRest(cat, save)) return save
    return { ...save, curiosity: { ...curiosity, restRevision: expectedRevision + 1,
      values: { ...curiosity.values, [cat]: restore(expectedValue) } } }
  }
  if (command.type === 'choose-return') {
    const ticket = curiosity.decision
    if (!ticket || ticket.reward !== command.reward || ticket.cat !== command.cat || ticket.cat !== save.companions.active ||
        !samePoint(ticket.origin, checkpoint) || (command.choice !== 'stay' && command.choice !== 'together')) return save
    const path = routeHome(ticket, points)
    const destination = path?.[path.length - 1]?.target
    if (!destination) return save
    const journey: ReturnJourney = { ...ticket, destination, step: 0 }
    return { ...save, companions: { ...save.companions, active: null }, curiosity: { ...curiosity, decision: null,
      together: command.choice === 'together' ? journey : null,
      solo: command.choice === 'stay' ? [...curiosity.solo, journey] : curiosity.solo } }
  }
  if (command.type === 'finish-solo-return') {
    const journey = curiosity.solo.find((entry) => matches(entry, command))
    if (!journey || validRoute(journey, points)?.[0].interaction !== command.interaction) return save
    return { ...save, curiosity: { ...curiosity, solo: curiosity.solo.filter((entry) => entry !== journey) } }
  }
  const journey = curiosity.together
  if (!journey || !matches(journey, command)) return save
  const path = validRoute(journey, points)
  const edge = path?.[journey.step]
  if (!path || !edge || edge.location !== checkpoint.location ||
      !samePoint(checkpoint, journey.step === 0 ? journey.origin : path[journey.step - 1].target)) return save
  if (command.type === 'skip-return') return { ...save, checkpoint: journey.destination, curiosity: { ...curiosity, together: null } }
  if (edge.interaction !== command.interaction) return save
  const step = journey.step + 1
  return { ...save, checkpoint: edge.target, curiosity: { ...curiosity,
    together: step < path.length ? { ...journey, step } : null } }
}

function record(value: unknown, length: number): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === length ?
    value as Record<string, unknown> : null
}

function validCheckpoint(raw: unknown, points: number): Checkpoint | null {
  const data = record(raw, 2)
  if (!data || !isLocation(data.location) || typeof data.spawn !== 'string') return null
  return transitions.find(({ target, minimumPoints }) =>
    target.location === data.location && target.spawn === data.spawn && minimumPoints <= points)?.target ?? null
}

export function decodeCuriosity(raw: unknown, context: Context, points: number): Curiosity | null {
  const data = record(raw, 5)
  const levels = record(data?.values, cats.length)
  const revision = data?.restRevision
  if (!data || !levels || typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 0 ||
      !Array.isArray(data.solo) || data.solo.length > cats.length) return null
  const values = { ...emptyCuriosity().values }
  for (const { id } of cats) {
    const value = levels[id]
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > curiosityMaximum) return null
    values[id] = value
  }
  const active = context.companions.active
  const held = new Set<CatId>()
  const rewards = new Set<string>()
  const ticket = (entry: Record<string, unknown> | null): ReturnTicket | null => {
    if (!entry) return null
    const cat = knownCat(entry.cat)?.id
    const origin = validCheckpoint(entry.origin, points)
    const reward = entry.reward
    if (!cat || values[cat] !== 0 || held.has(cat) || !canSelect(cat, context.companions, context) ||
        context.training.assignments.some((item) => item.cat === cat) || !origin || !isOutdoor(origin.location) ||
        typeof reward !== 'string' || rewards.has(reward) || !context.rewards.some(({ id }) => id === reward) ||
        !quests.some((quest) => quest.reward.id === reward && quest.location === origin.location)) return null
    held.add(cat)
    rewards.add(reward)
    return { cat, reward, origin }
  }
  const decision = data.decision === null ? null : ticket(record(data.decision, 3))
  if ((data.decision !== null && !decision) || (decision && (decision.cat !== active || !samePoint(decision.origin, context.checkpoint))) ||
      (active && values[active] === 0 && !decision)) return null
  const readJourney = (rawJourney: unknown, solo: boolean) => {
    const entry = record(rawJourney, 5)
    const base = ticket(entry)
    const destination = validCheckpoint(entry?.destination, points)
    const step = entry?.step
    if (!base || base.cat === active || !destination || typeof step !== 'number' || !Number.isInteger(step) || step < 0 ||
        (solo && step !== 0)) return null
    const journey = { ...base, destination, step }
    const route = validRoute(journey, points)
    if (!route || (!solo && !samePoint(context.checkpoint, step === 0 ? base.origin : route[step - 1].target))) return null
    return journey
  }
  const together = data.together === null ? null : readJourney(data.together, false)
  if ((data.together !== null && !together) || (together && (active || decision))) return null
  const solo: ReturnJourney[] = []
  for (const rawJourney of data.solo as unknown[]) {
    const journey = readJourney(rawJourney, true)
    if (!journey) return null
    solo.push(journey)
  }
  return { values, restRevision: revision, decision, together, solo }
}
