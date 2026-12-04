import { cats, isVisitor, visitorHomes, type CatDefinition, type CatId, type VisitorId } from '../content/catCatalog'
import { isOutdoor } from '../content/outdoorRoutes'
import type { LocationId } from '../content/pack'
import { eligibleCats } from './habitat'

export type Companions = { invited: readonly VisitorId[]; active: CatId | null }
export type CompanionCommand =
  | { type: 'invite'; location: LocationId; cat: CatId }
  | { type: 'select-companion'; location: LocationId; cat: CatId; expected: CatId | null }
  | { type: 'dismiss-companion'; location: LocationId; expected: CatId }

export function isCompanionCommand(command: { type: string }): command is CompanionCommand {
  return command.type === 'invite' || command.type === 'select-companion' || command.type === 'dismiss-companion'
}

export type Friendship = {
  discovered: readonly CatId[]
  trust: readonly { cat: string; id: string }[]
  restored: readonly { location: LocationId; object: string }[]
}

export const emptyCompanions = (): Companions => ({ invited: [], active: null })
export const isHomeRegion = (location: LocationId) => !isOutdoor(location)

export function assignedHome(cat: CatDefinition): LocationId {
  return isVisitor(cat.id) ? visitorHomes[cat.id].location : cat.location
}

export function catAtHome(cat: CatDefinition): CatDefinition {
  if (!isVisitor(cat.id)) return cat
  return { ...cat, ...visitorHomes[cat.id], requires: undefined, attractions: [] }
}

export function catAssignment(cat: CatDefinition, { active, invited }: Companions, training: readonly { cat: CatId }[] = [],
  returning: readonly CatId[] = []): 'training' | 'following' | 'visiting' | 'home' | 'returning' {
  if (returning.includes(cat.id)) return 'returning'
  if (training.some(({ cat: id }) => id === cat.id)) return 'training'
  if (active === cat.id) return 'following'
  return isVisitor(cat.id) && !invited.includes(cat.id) ? 'visiting' : 'home'
}

export function isBefriended(cat: CatId, { discovered, trust }: Friendship) {
  return discovered.includes(cat) && trust.filter((event) => event.cat === cat).length >= 2
}

export function canInvite(cat: VisitorId, friendship: Friendship) {
  const restored = friendship.restored.filter(({ location }) => location === 'garden').map(({ object }) => object)
  return isBefriended(cat, friendship) && friendship.trust.some(({ cat: id, id: event }) => id === cat && event === 'first-pet') &&
    eligibleCats('garden', restored).some(({ id }) => id === cat)
}

export function canSelect(cat: CatId, companions: Companions, friendship: Friendship) {
  return isBefriended(cat, friendship) && (!isVisitor(cat) || companions.invited.includes(cat))
}

export function applyCompanionCommand(state: Companions, friendship: Friendship, location: LocationId, command: CompanionCommand): Companions {
  if (command.location !== location || !isHomeRegion(location)) return state
  if (command.type === 'invite') {
    const { cat } = command
    if (location !== 'garden' || !isVisitor(cat) || state.invited.includes(cat) || !canInvite(cat, friendship)) return state
    return { ...state, invited: [...state.invited, cat] }
  }
  if (state.active !== command.expected) return state
  if (command.type === 'dismiss-companion') return state.active ? { ...state, active: null } : state
  const { cat } = command
  if (cat === state.active || !cats.some(({ id }) => id === cat) || !canSelect(cat, state, friendship)) return state
  return { ...state, active: cat }
}

export function decodeCompanions(raw: unknown, friendship: Friendship): Companions | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || Object.keys(raw).length !== 2) return null
  const { invited, active } = raw as { invited?: unknown; active?: unknown }
  if (!Array.isArray(invited) || invited.length > Object.keys(visitorHomes).length || new Set(invited).size !== invited.length) return null
  const accepted: VisitorId[] = []
  for (const entry of invited as unknown[]) {
    if (!isVisitor(entry) || !canInvite(entry, friendship)) return null
    accepted.push(entry)
  }
  if (active === null) return { invited: accepted, active: null }
  const cat = cats.find(({ id }) => id === active)
  const state = { invited: accepted, active: cat?.id ?? null }
  return cat && canSelect(cat.id, state, friendship) ? state : null
}
