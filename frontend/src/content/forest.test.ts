import { expect, it } from 'vitest'
import { earn, travel } from '../../e2e/gardenFixtures'
import { applyCommand, decodeSave, isIncompatibleSave, newSave, pointsOf, type SaveCommand } from '../core/progress'
import { clearSegment, routeTo } from '../core/navigation'
import { solidsFor } from '../core/tiledMap'
import { drawingPoint, TraceAttempt, worldGuide } from '../core/trace'
import { obtainableQuests } from './crafting'
import { outdoorLocations } from './outdoorRoutes'
import { outdoorPaths } from './outdoorPaths'
import { challenges, locationIds, originalQuests as quests, transitions, type LocationId } from './pack'
import { completedPractice } from './practice'
import { nextQuestExit, reachableLocations } from './routes'
import { maps } from './world'

const profile = { avatar: 'girl', nickname: 'Listek' } as const
const gate = (location: LocationId, interaction: string): SaveCommand => ({ type: 'transition', location, interaction })
const orchard = gate('garden', 'orchard-gate')
const forest = gate('meadow', 'forest-gate')
const available = (rooms: ReadonlySet<LocationId>) => obtainableQuests(quests, rooms).size
const newQuests = quests.filter(({ introduced }) => introduced === 6)
const previousQuests = quests.filter(({ introduced }) => introduced <= 5)
const preForest = () => earn(newSave(profile), ({ location, introduced }) =>
  introduced <= 5 || location === 'orchard' || location === 'meadow')

it('proves the three gate budgets and all 100 reachable rewards with crafting prerequisites', () => {
  for (const [destination, budget] of [['basement', 35], ['orchard', 50], ['forest-trail', 70]] as const) {
    const before = reachableLocations(available, transitions.filter(({ target }) => target.location !== destination))
    expect(before.has(destination)).toBe(false)
    expect(available(before)).toBe(budget)
  }
  expect(available(reachableLocations(available))).toBe(100)
  expect(new Set(quests.map(({ id }) => id)).size).toBe(100)
  expect(new Set(quests.map(({ reward }) => reward.id)).size).toBe(100)
  expect(locationIds).toHaveLength(18)
  expect(previousQuests).toHaveLength(50)
  expect(newQuests).toHaveLength(50)
  expect(completedPractice(quests.map(({ id }) => id))).toHaveLength(100)
})

it('opens both gates exactly once at 40 and 64 and enters the forest with six unfinished meadow activities', () => {
  const old = travel(earn(newSave(profile), (quest) => previousQuests.slice(0, 39).includes(quest)), 'garden')
  expect(pointsOf(old)).toBe(39)
  expect(applyCommand(old, orchard)).toBe(old)
  const orchardReady = travel(earn(old, (quest) => quest === previousQuests[39]), 'garden')
  const orchardArrival = applyCommand(orchardReady, orchard)!
  expect(pointsOf(orchardArrival)).toBe(40)
  expect(orchardArrival.checkpoint).toEqual({ location: 'orchard', spawn: 'from-garden' })
  expect(travel(orchardArrival, 'garden').checkpoint.spawn).toBe('from-orchard')

  const meadow = newQuests.filter(({ location }) => location === 'meadow')
  const locked = travel(earn(newSave(profile), (quest) => quest.introduced <= 5 || quest.location === 'orchard' ||
    meadow.slice(0, 3).includes(quest)), 'meadow')
  expect(pointsOf(locked)).toBe(63)
  expect(applyCommand(locked, forest)).toBe(locked)
  const opened = applyCommand(locked, { type: 'complete', quest: meadow[3].id })!
  const inside = applyCommand(opened, forest)!
  expect(pointsOf(inside)).toBe(64)
  expect(inside.checkpoint).toEqual({ location: 'forest-trail', spawn: 'from-meadow' })
  expect(meadow.filter(({ id }) => !inside.completed.includes(id))).toHaveLength(6)
  expect(travel(inside, 'bedroom').checkpoint.location).toBe('bedroom')
  expect(nextQuestExit('orchard', new Set(['forest-trail']), 63)).toBeNull()
  expect(nextQuestExit('orchard', new Set(['forest-trail']), 64)).toBe('to-meadow')
})

it('routes to outdoor anchors from arrivals and other anchors, with the bridge as the only route across water', () => {
  const locations = ['garden', ...Object.keys(outdoorLocations)] as LocationId[]
  for (const location of locations) {
    const map = maps[location]
    const solids = solidsFor(map)
    for (const from of [...map.spawns.values(), ...map.anchors]) {
      for (const to of map.anchors) {
        const route = routeTo(from, to, map, solids)
        expect(route, location + '/' + to.id).not.toBeNull()
        expect(route?.at(-1)).toEqual(to)
        expect(route?.every((point, index) => clearSegment(route[index - 1] ?? from, point, solids))).toBe(true)
      }
    }
  }
  const stream = maps.stream
  const solids = solidsFor(stream)
  const from = { x: 120, y: 55 }
  const to = { x: 279, y: 58 }
  expect(clearSegment(from, to, solids)).toBe(false)
  const route = [from, ...routeTo(from, to, stream, solids)!]
  const center = 223
  const index = route.findIndex(({ x }) => x >= center)
  const [left, right] = [route[index - 1], route[index]]
  const yAtCenter = left.y + (right.y - left.y) * (center - left.x) / (right.x - left.x)
  expect(yAtCenter).toBeGreaterThanOrEqual(121)
  expect(yAtCenter).toBeLessThanOrEqual(161)
  const bridge = { x: 192, y: 118, width: 63, height: 46 }
  expect(routeTo(from, to, stream, [...solids, bridge])).toBeNull()
})

it('uses the large board for twelve distinct, directional outdoor patterns', () => {
  const ids = Object.keys(outdoorPaths) as (keyof typeof outdoorPaths)[]
  expect(ids).toHaveLength(12)
  expect(new Set(ids.map((id) => JSON.stringify(outdoorPaths[id]))).size).toBe(12)
  for (const id of ids) {
    const definition = challenges[id]
    const guide = worldGuide(definition)
    expect(guide.bounds.width).toBe(2.4)
    const attempt = new TraceAttempt(guide)
    const path = definition.path
    expect(attempt.begin(1, path.at(-1)!)).toBe(false)
    expect(attempt.begin(1, path[0])).toBe(true)
    expect(attempt.move(1, path[0])).toBe(false)
    for (const point of path.slice(1)) attempt.move(1, point)
    expect(attempt.view().complete, id).toBe(true)
    expect(completedPractice([id])[0]).toMatchObject({ origin: 'quest', challenge: id, skill: 'patterns' })
  }
  expect(drawingPoint({ x: 400, y: 125 }, { x: 100, y: 25, width: 600, height: 200 },
    { x: 0, y: 0, width: 2.4, height: 1 })).toEqual({ x: 1.2, y: .5 })
})

it('migrates content 5, rejects mixed-era rewards and unreachable records, and protects future content', () => {
  const all = travel(earn(preForest(), ({ location, introduced }) => introduced === 6 && location !== 'orchard' && location !== 'meadow'), 'stream')
  expect(pointsOf(all)).toBe(100)
  expect(decodeSave(all, maps)).toMatchObject({ contentVersion: 7, checkpoint: all.checkpoint, rewards: expect.arrayContaining(all.rewards) })
  expect(decodeSave({ ...all, schemaVersion: 3, contentVersion: 5 }, maps)).toBeNull()
  const old = travel(earn(newSave(profile), ({ introduced }) => introduced <= 5), 'garden')
  expect(decodeSave({ ...old, schemaVersion: 3, contentVersion: 5 }, maps)).toMatchObject({
    contentVersion: 7, checkpoint: old.checkpoint, rewards: expect.arrayContaining(old.rewards),
  })
  expect(decodeSave({ ...old, schemaVersion: 3, contentVersion: 5, checkpoint: { location: 'garden', spawn: 'from-orchard' } }, maps)?.checkpoint)
    .toEqual({ location: 'garden', spawn: 'from-hall' })
  const impossible = { ...newSave(profile), completed: ['grove-woodland-book'] }
  expect(decodeSave(impossible, maps)).toBeNull()
  expect(isIncompatibleSave({ ...all, contentVersion: 8 })).toBe(true)
})
