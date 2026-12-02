import { expect, it } from 'vitest'
import { earn, travel } from '../../e2e/gardenFixtures'
import { cats } from '../content/catCatalog'
import { skillIds, skills } from '../content/trainingCatalog'
import { maps } from '../content/world'
import { CatPopulation } from './catPopulation'
import { playerLevel, nextAttainableLevel } from './playerLevel'
import { applyCommand, decodeSave, newSave, pointsOf, trainingContext, type Save } from './progress'
import { canUseFieldSkill, skillProgress, type TrainingCommand } from './training'
import { TraceAttempt } from './trace'

const profile = { avatar: 'girl', nickname: 'Listek' } as const
const assign = (save: Save, cat: 'amber' | 'sparkle' | 'puszek' | 'latka', skill: 'jump' | 'climb' | 'purr' | 'swim',
  confirmDismissal = false): TrainingCommand => ({
  type: 'assign-training', location: save.checkpoint.location, cat, skill, expectedActive: save.companions.active,
  expectedRevision: save.training.revision, confirmDismissal,
})
const pet = (save: Save, cat: string) => applyCommand(save, { type: 'pet', cat })!
const completed = () => earn(newSave(profile), () => true)
const amberAtHome = () => pet(travel(completed(), 'bedroom'), 'amber')

it.each([[0, 1], [7, 1], [8, 2], [15, 2], [16, 3], [31, 3], [32, 4], [63, 4],
  [64, 5], [99, 5], [100, 6], [127, 6], [128, 7], [255, 7], [256, 8]])('derives level from %i stars', (stars, level) => {
  expect(playerLevel(stars)).toBe(level)
  expect(nextAttainableLevel(stars, 100)).toBe(stars < 100 ? [0, 8, 16, 32, 64, 100][level] : undefined)
})

it('derives all 24 skill requirements and natural mastery from the catalog', () => {
  const expected = [3, 1, 0, 3, 3, 3, 1, 0, 1, 0, 3, 3, 1, 3, 3, 3, 0, 1, 3, 3, 3, 3, 1, 3]
  const views = cats.flatMap(({ id }) => skillIds.map((skill) => skillProgress(id, skill, [])))
  expect(views.map(({ required }) => required)).toEqual(expected)
  expect(views.map(({ mastered }) => mastered)).toEqual(expected.map((n) => n === 0))
})

it('requires a selected trusted household cat and enough stars for an innate field skill', () => {
  let save = travel(completed(), 'garden')
  save = pet(save, 'puszek')
  expect(canUseFieldSkill('puszek', 'swim', trainingContext(save), save.training)).toBe(false)
  save = applyCommand(save, { type: 'invite', cat: 'puszek', location: 'garden' })!
  save = applyCommand(save, { type: 'select-companion', cat: 'puszek', expected: null, location: 'garden' })!
  const context = trainingContext(save)
  expect(canUseFieldSkill('puszek', 'swim', { ...context, stars: 63 }, save.training)).toBe(false)
  expect(canUseFieldSkill('puszek', 'swim', { ...context, stars: 64 }, save.training)).toBe(true)
  expect(canUseFieldSkill('puszek', 'jump', context, save.training)).toBe(false)
  expect(applyCommand(save, assign(save, 'puszek', 'swim', true))).toBe(save)
})

it('does not assign a low-level, undiscovered or uninvited cat or a missing scratching post', () => {
  const early = pet(applyCommand(newSave(profile), { type: 'complete', quest: 'bedroom-fill-water-bowl' })!, 'amber')
  expect(applyCommand(early, assign(early, 'amber', 'jump'))).toBe(early)
  const garden = travel(earn(newSave(profile), ({ introduced }) => introduced <= 4), 'garden')
  expect(applyCommand(garden, assign(garden, 'amber', 'jump'))).toBe(garden)
  const uninvited = pet(garden, 'puszek')
  expect(applyCommand(uninvited, assign(uninvited, 'puszek', 'jump'))).toBe(uninvited)
  let noPost = earn(newSave(profile), ({ introduced, location }) => introduced <= 4 && location !== 'garden')
  noPost = pet(travel(noPost, 'bedroom'), 'amber')
  expect(playerLevel(pointsOf(noPost))).toBe(3)
  expect(applyCommand(noPost, assign(noPost, 'amber', 'climb'))).toBe(noPost)
})

it('serializes station occupancy, companion confirmation and multiple independent assignments', () => {
  const amber = applyCommand(amberAtHome(), { type: 'select-companion', cat: 'amber', expected: null, location: 'bedroom' })!
  let home = pet(travel(amber, 'workshop'), 'sparkle')
  expect(applyCommand(home, assign(home, 'amber', 'jump'))).toBe(home)
  home = applyCommand(home, assign(home, 'sparkle', 'jump'))!
  expect(home.companions.active).toBe('amber')
  expect(applyCommand(home, assign(home, 'amber', 'jump', true))).toBe(home)
  home = applyCommand(home, assign(home, 'amber', 'climb', true))!
  expect(home.companions.active).toBeNull()
  expect(home.training.assignments).toEqual([{ cat: 'sparkle', skill: 'jump', token: 1 }, { cat: 'amber', skill: 'climb', token: 2 }])
  expect(applyCommand(home, { type: 'select-companion', cat: 'amber', expected: null, location: 'workshop' })).toBe(home)
  const away = travel(home, 'orchard')
  expect(applyCommand(away, { type: 'cancel-training', ...away.training.assignments[0], location: 'orchard' })).toBe(away)
  expect(decodeSave(home, maps)?.training).toEqual(home.training)
  for (const location of ['bedroom', 'workshop'] as const) {
    const room = new CatPopulation(location)
    room.setWorld([], home.companions, home.training.assignments)
    expect([...room.members]).toHaveLength(0)
  }
})

it('preserves ordered evidence across cancellation and rejects stale, wrong, duplicate and away completions', () => {
  const home = amberAtHome()
  let save = travel(applyCommand(home, assign(home, 'amber', 'jump'))!, 'playroom')
  const original = save.training.assignments[0]
  const first = { type: 'complete-training', location: 'playroom', ...original, exercise: 'jump-01' } as const
  expect(applyCommand(save, { ...first, exercise: 'jump-02' })).toBe(save)
  expect(applyCommand(save, { ...first, exercise: 'swim-01' })).toBe(save)
  expect(applyCommand(save, { ...first, location: 'bedroom' })).toBe(save)
  save = applyCommand(save, first)!
  expect(applyCommand(save, first)).toBe(save)
  save = applyCommand(save, { type: 'cancel-training', location: 'playroom', ...original })!
  expect(save.training.evidence).toEqual([{ cat: 'amber', exercise: 'jump-01' }])
  save = applyCommand(save, assign(save, 'amber', 'jump'))!
  expect(applyCommand(save, { ...first, exercise: 'jump-02' })).toBe(save)
  const second = { ...first, ...save.training.assignments[0], exercise: 'jump-02' } as const
  save = applyCommand(save, second)!
  save = applyCommand(save, { ...second, exercise: 'jump-03' })!
  expect(save.training.assignments).toEqual([])
  expect(skillProgress('amber', 'jump', save.training.evidence)).toMatchObject({ mastered: true, completed: 3 })
  expect({ ...save, training: home.training, checkpoint: home.checkpoint }).toEqual(home)
  const bedroom = new CatPopulation('bedroom')
  bedroom.setWorld([], save.companions, save.training.assignments)
  expect(bedroom.has('amber')).toBe(true)
})

it('masters an affinity in exactly one exercise and recovers the cat immediately', () => {
  const amber = amberAtHome()
  const training = travel(applyCommand(amber, assign(amber, 'amber', 'climb'))!, 'garden')
  const command = { type: 'complete-training', location: 'garden', ...training.training.assignments[0], exercise: 'climb-01' } as const
  const mastered = applyCommand(training, command)!
  expect(mastered.training).toEqual({ revision: 1, evidence: [{ cat: 'amber', exercise: 'climb-01' }], assignments: [] })
  expect(applyCommand(mastered, command)).toBe(mastered)
  expect(decodeSave(mastered, maps)?.training).toEqual(mastered.training)
})

it('rejects corrupt evidence, duplicate station and cat assignments and impossible schema combinations', () => {
  const home = amberAtHome()
  const assigned = applyCommand(home, assign(home, 'amber', 'jump'))!
  const first = { cat: 'amber', exercise: 'jump-01' }
  for (const training of [
    { revision: 0, evidence: [first], assignments: [] },
    { revision: 1, evidence: [first, first], assignments: [] },
    { revision: 1, evidence: [{ ...first, exercise: 'jump-02' }], assignments: [] },
    { revision: 1, evidence: [{ ...first, exercise: 'purr-01' }], assignments: [] },
    { revision: 1, evidence: [{ ...first, cat: 'unknown' }], assignments: [] },
    { revision: 1, evidence: [], assignments: [{ cat: 'amber', skill: 'hidden', token: 1 }] },
    { revision: 1, evidence: [], assignments: [...assigned.training.assignments, ...assigned.training.assignments] },
  ]) expect(decodeSave({ ...assigned, training }, maps)).toBeNull()
  expect(decodeSave({ ...assigned, companions: { ...assigned.companions, active: 'amber' } }, maps)).toBeNull()
  expect(decodeSave({ ...assigned, contentVersion: 5 }, maps)).toBeNull()
  expect(decodeSave({ ...assigned, training: undefined }, maps)).toBeNull()
})

it('migrates Stage 12 without changing the invited and active identities, rewards or derived level', () => {
  let save = pet(travel(amberAtHome(), 'garden'), 'puszek')
  save = applyCommand(save, { type: 'invite', cat: 'puszek', location: 'garden' })!
  save = applyCommand(save, { type: 'select-companion', cat: 'puszek', expected: null, location: 'garden' })!
  const migrated = decodeSave({ ...save, schemaVersion: 4, contentVersion: 6, training: undefined }, maps)!
  expect(migrated).toMatchObject({ schemaVersion: 6, companions: save.companions, checkpoint: save.checkpoint,
    training: { revision: 0, assignments: [], evidence: [] }, rewards: expect.arrayContaining(save.rewards) })
  expect(playerLevel(pointsOf(migrated))).toBe(6)
})

it.each(skillIds.flatMap((skill) => skills[skill].exercises))('accepts accurate tracing of $id', ({ guide }) => {
  const attempt = new TraceAttempt(guide)
  expect(attempt.begin(1, guide.strokes[0][0])).toBe(true)
  for (const point of guide.strokes[0].slice(1)) attempt.move(1, point)
  expect(attempt.view().complete).toBe(true)
})
