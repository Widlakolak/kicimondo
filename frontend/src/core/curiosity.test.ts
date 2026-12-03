import { expect, it } from 'vitest'
import { cats, type CatId } from '../content/catCatalog'
import { outdoorLocations } from '../content/outdoorRoutes'
import { locations, originalQuests, type LocationId } from '../content/pack'
import { pathBetween } from '../content/routes'
import { maps } from '../content/world'
import { travel } from '../../e2e/gardenFixtures'
import { expeditionSave, selectPuszek } from '../../e2e/secretFixtures'
import { assignedHome, catAssignment } from './companions'
import { canRest, emptyCuriosity, finishSoloCommand, lowCuriosity, returnMotions, returningCats } from './curiosity'
import { routeTo } from './navigation'
import { applyCommand, decodeSave, pointsOf, type Save } from './progress'
import { solidsFor } from './tiledMap'

const orchard = originalQuests.filter(({ location }) => location === 'orchard')
function play(save: Save, id: string) {
  return applyCommand(save, { type: 'complete', quest: id, expectedCompanion: save.companions.active })!
}
function spending(count = 5) {
  return orchard.slice(0, count).reduce((save, { id }) => play(save, id), travel(expeditionSave(50), 'orchard'))
}
function decide(save: Save, choice: 'stay' | 'together') {
  const { cat, reward } = save.curiosity.decision!
  return applyCommand(save, { type: 'choose-return', cat, reward, location: save.checkpoint.location, choice })!
}
function rest(save: Save, cat: CatId) {
  return applyCommand(save, { type: 'complete-rest', cat, location: save.checkpoint.location,
    expectedRevision: save.curiosity.restRevision, expectedValue: save.curiosity.values[cat] })!
}

it('spends only on the first new expedition reward with the expected companion and records the fifth decision', () => {
  for (const [index, value] of [100, 80, 60, 40, 20, 0].entries()) {
    const save = spending(index)
    expect(save.curiosity.values.amber).toBe(value)
    expect(lowCuriosity(value)).toBe(index === 4)
    expect(pointsOf(save)).toBe(50 + index)
    if (index) expect(play(save, orchard[index - 1].id)).toBe(save)
    expect(decodeSave(save, maps)?.curiosity).toEqual(save.curiosity)
  }
  const before = spending(4)
  expect(applyCommand(before, { type: 'complete', quest: orchard[4].id, expectedCompanion: null })).toBe(before)
  const save = spending()
  expect(save.curiosity.decision).toEqual({ cat: 'amber', origin: save.checkpoint, reward: orchard[4].reward.id })
  expect(play(save, orchard[5].id)).toBe(save)
  expect(travel(save, 'garden')).toBe(save)
  expect(applyCommand(save, { type: 'choose-return', choice: 'stay', location: 'orchard', cat: 'amber', reward: orchard[3].reward.id })).toBe(save)
  const home = expeditionSave(8)
  const unused = originalQuests.find(({ location, id }) => location === 'bedroom' && !home.completed.includes(id))!
  expect(play(home, unused.id).curiosity).toBe(home.curiosity)
})

it('stays at the checkpoint, resumes a solo return independently and can recover a depleted cat', () => {
  const save = spending()
  let after = decide(save, 'stay')
  const journey = after.curiosity.solo[0]
  expect(after.companions.active).toBeNull()
  expect(after.checkpoint).toEqual(save.checkpoint)
  expect(play(after, orchard[5].id).curiosity).toBe(after.curiosity)
  expect(returnMotions(after, pointsOf(after))).toMatchObject([{ mode: 'solo', interaction: 'to-garden', cat: 'amber' }])
  expect(decodeSave(after, maps)?.curiosity).toEqual(after.curiosity)
  after = travel(after, 'garden')
  expect(rest(after, 'amber')).toBe(after)
  expect(applyCommand(after, { type: 'select-companion', cat: 'amber', location: 'garden', expected: null })).toBe(after)
  const finished = applyCommand(after, finishSoloCommand(journey, 'garden', pointsOf(after))!)!
  expect(finished.checkpoint).toEqual(after.checkpoint)
  expect(finished.curiosity.solo).toEqual([])
  expect(finished.curiosity.values.amber).toBe(0)
  const recovered = rest(finished, 'amber')
  expect(recovered.curiosity.values.amber).toBe(25)
  const back = applyCommand(recovered, { type: 'select-companion', cat: 'amber', location: 'garden', expected: null })!
  const charged = play(travel(back, 'orchard'), orchard[5].id)
  expect(charged.curiosity.values.amber).toBe(5)
  expect(lowCuriosity(charged.curiosity.values.amber)).toBe(true)
})

it('walks only the next legal edge and skipping reaches the exact same legal arrival as walking', () => {
  const start = decide(spending(), 'together')
  const { cat, reward, step, destination } = start.curiosity.together!
  const skipped = applyCommand(start, { type: 'skip-return', cat, reward, step, location: 'orchard' })!
  expect(returnMotions(start, pointsOf(start))[0]).toMatchObject({ interaction: 'to-garden', mode: 'together' })
  expect(applyCommand(start, { type: 'return-step', cat, reward, step, location: 'orchard', interaction: 'to-meadow' })).toBe(start)
  let walked = start
  while (walked.curiosity.together) {
    const [motion] = returnMotions(walked, pointsOf(walked))
    const next = applyCommand(walked, { type: 'return-step', ...motion, location: walked.checkpoint.location })!
    expect(next.checkpoint).not.toEqual(walked.checkpoint)
    expect(decodeSave(next, maps)?.curiosity).toEqual(next.curiosity)
    expect(applyCommand(next, { type: 'return-step', ...motion, location: walked.checkpoint.location })).toBe(next)
    walked = next
  }
  expect(walked.checkpoint).toEqual(destination)
  expect(walked).toEqual(skipped)
  expect(walked.checkpoint.location).toBe('bedroom')
  expect(catAssignment(cats[0], walked.companions, walked.training.assignments, returningCats(walked.curiosity))).toBe('home')
})

it('returns each cat from each expedition area through walkable anchors with the correct home entry', () => {
  for (const cat of cats) {
    for (const from of Object.keys(outdoorLocations) as LocationId[]) {
      const route = pathBetween(from, assignedHome(cat), 64)!
      expect(route[route.length - 1].target.location).toBe(assignedHome(cat))
      let spawn: string = locations[from].entry
      const seen = new Set([from])
      for (const edge of route) {
        const map = maps[edge.location]
        const anchor = map.anchors.find(({ id }) => id === edge.interaction)!
        expect(routeTo(map.spawns.get(spawn)!, anchor, map, solidsFor(map))).not.toBeNull()
        expect(seen.has(edge.target.location)).toBe(false)
        seen.add(edge.target.location)
        spawn = edge.target.spawn
      }
    }
  }
})

it('regenerates resting friends only, bounds repeated rest and leaves trust, training and rewards unchanged', () => {
  let base = selectPuszek(expeditionSave(50))
  for (const cat of ['latka', 'cien'] as const) {
    base = applyCommand(base, { type: 'pet', cat })!
    if (cat === 'latka') base = applyCommand(base, { type: 'invite', cat, location: 'garden' })!
  }
  base = applyCommand(base, { type: 'assign-training', cat: 'latka', skill: 'jump', location: 'garden',
    expectedRevision: base.training.revision, expectedActive: 'puszek', confirmDismissal: false })!
  expect(base.training.assignments).toHaveLength(1)
  base = { ...base, curiosity: { ...base.curiosity, values: { ...base.curiosity.values, amber: 90, latka: 40, cien: 50 } } }
  expect(canRest('amber', base)).toBe(true)
  expect(rest(base, 'latka')).toBe(base)
  expect(rest(base, 'cien')).toBe(base)
  expect(rest(base, 'puszek')).toBe(base)
  const outdoor = play(travel(base, 'orchard'), orchard[0].id)
  expect(outdoor.curiosity.values).toMatchObject({ amber: 100, latka: 40, cien: 50, puszek: 80 })
  const home = travel(outdoor, 'garden')
  expect(rest(home, 'amber')).toBe(home)
  const dismissed = applyCommand(home, { type: 'dismiss-companion', location: 'garden', expected: 'puszek' })!
  const restored = rest(dismissed, 'puszek')
  expect(restored.curiosity.values.puszek).toBe(100)
  expect(restored.rewards).toBe(dismissed.rewards)
  expect(restored.training).toBe(dismissed.training)
  expect(restored.trust).toBe(dismissed.trust)
  expect(applyCommand(restored, { type: 'complete-rest', cat: 'puszek', location: 'garden', expectedRevision: 0, expectedValue: 80 })).toBe(restored)
})

it('keeps independent solo returns and excludes a returning cat from regeneration, training and selection', () => {
  let save = selectPuszek(spending(0))
  save = applyCommand(save, { type: 'select-companion', cat: 'amber', location: 'garden', expected: 'puszek' })!
  save = travel(save, 'orchard')
  for (const quest of orchard.slice(0, 5)) save = play(save, quest.id)
  save = travel(decide(save, 'stay'), 'garden')
  expect(applyCommand(save, { type: 'assign-training', cat: 'amber', skill: 'jump', location: 'garden',
    expectedRevision: save.training.revision, expectedActive: null, confirmDismissal: false })).toBe(save)
  save = applyCommand(save, { type: 'select-companion', cat: 'puszek', location: 'garden', expected: null })!
  save = travel(save, 'orchard')
  for (const quest of orchard.slice(5, 10)) save = play(save, quest.id)
  save = decide(save, 'stay')
  expect(save.curiosity.values).toMatchObject({ amber: 0, puszek: 0 })
  expect(returningCats(save.curiosity)).toEqual(['amber', 'puszek'])
  expect(decodeSave(save, maps)?.curiosity).toEqual(save.curiosity)
  const command = finishSoloCommand(save.curiosity.solo[1], 'orchard', pointsOf(save))!
  expect(applyCommand(save, { ...command, interaction: 'to-meadow' })).toBe(save)
  expect(returningCats(applyCommand(save, command)!.curiosity)).toEqual(['amber'])
})

it('migrates schema 6, preserves the active cat, and rejects broken values and conflicts with return stages', () => {
  const save = spending(4)
  const old = { ...save, schemaVersion: 6, curiosity: undefined }
  expect(decodeSave(old, maps)).toMatchObject({ schemaVersion: 7, contentVersion: 7, curiosity: emptyCuriosity(),
    companions: save.companions, rewards: expect.arrayContaining(save.rewards), checkpoint: save.checkpoint })
  for (const amber of [-1, 101, 2.5, NaN, Infinity, '20']) {
    expect(decodeSave({ ...save, curiosity: { ...save.curiosity, values: { ...save.curiosity.values, amber } } }, maps)).toBeNull()
  }
  const pending = spending()
  const badDecision = { ...pending.curiosity.decision, reward: 'absent' }
  expect(decodeSave({ ...pending, curiosity: { ...pending.curiosity, decision: badDecision } }, maps)).toBeNull()
  const walking = decide(pending, 'together')
  for (const change of [{ step: 99 }, { step: 1 }, { destination: { location: 'garden', spawn: 'from-orchard' } }]) {
    expect(decodeSave({ ...walking, curiosity: { ...walking.curiosity, together: { ...walking.curiosity.together, ...change } } }, maps)).toBeNull()
  }
  const solo = decide(pending, 'stay')
  expect(decodeSave({ ...solo, curiosity: { ...solo.curiosity, solo: [...solo.curiosity.solo, ...solo.curiosity.solo] } }, maps)).toBeNull()
})
