import { expect, it } from 'vitest'
import { fieldSecrets, secretById, type FieldSecret } from '../content/secretCatalog'
import { quests } from '../content/pack'
import { completedPractice } from '../content/practice'
import { maps } from '../content/world'
import { expeditionSave, selectPuszek, trainAmber } from '../../e2e/secretFixtures'
import { travel } from '../../e2e/gardenFixtures'
import { applyCommand, decodeSave, pointsOf, trainingContext, type Save } from './progress'
import { finishSoloCommand } from './curiosity'
import { applySecret, emptySecrets, type SecretCommand } from './secrets'
import { playerLevel } from './playerLevel'
import { fieldPose } from '../game/secretArt'
import { clearSegment, routeTo } from './navigation'
import { solidsFor } from './tiledMap'

function command(save: Save, secret: FieldSecret, type: SecretCommand['type']): SecretCommand {
  return { type, id: secret.id, location: secret.location, skill: secret.skill, cat: save.companions.active! }
}

function reveal(save: Save, secret: FieldSecret) {
  save = travel(save, secret.location)
  const noted = applyCommand(save, command(save, secret, 'note-secret'))!
  expect(noted.secrets.noted).toContain(secret.id)
  const ready = applyCommand(noted, command(noted, secret, 'reveal-secret'))!
  expect(ready.secrets.revealed).toContainEqual({ id: secret.id, cat: save.companions.active })
  expect(pointsOf(ready)).toBe(pointsOf(save))
  expect(ready.training).toBe(save.training)
  expect(ready.trust).toBe(save.trust)
  expect(ready.curiosity).toBe(save.curiosity)
  return ready
}

it('records clues without rewards and validates location, selection, mastery and required level', () => {
  const secret = secretById('orchard-tree-secret')!
  const save = travel(expeditionSave(50), 'orchard')
  const note = command(save, secret, 'note-secret')
  const retrieve = { ...note, type: 'reveal-secret' } as const
  const complete = { type: 'complete', quest: secret.id, expectedCompanion: save.companions.active } as const
  expect(applyCommand(save, complete)).toBe(save)
  expect(applyCommand(save, retrieve)).toBe(save)
  expect(applyCommand(save, { ...note, cat: 'sparkle' })).toBe(save)
  expect(applyCommand(save, { ...note, location: 'meadow' })).toBe(save)
  const noted = applyCommand(save, note)!
  expect(noted.secrets).toEqual({ noted: [secret.id], revealed: [] })
  expect(applyCommand(noted, note)).toBe(noted)
  expect(applyCommand(noted, retrieve)).toBe(noted)
  expect(applyCommand(noted, complete)).toBe(noted)
  const swim = secretById('stream-north-islet-secret')!
  const puszek = travel(selectPuszek(expeditionSave()), 'stream')
  const tapped = applyCommand(puszek, command(puszek, swim, 'note-secret'))!
  const useSwim = command(tapped, swim, 'reveal-secret')
  const training = tapped.training
  expect(applySecret(tapped.secrets, { ...trainingContext(tapped), stars: 63 }, training, useSwim)).toBe(tapped.secrets)
  expect(applyCommand(tapped, { ...useSwim, skill: 'climb' })).toBe(tapped)
  expect(applySecret(tapped.secrets, trainingContext(tapped), { ...training,
    assignments: [{ cat: 'puszek', skill: 'climb', token: 1 }] }, useSwim)).toBe(tapped.secrets)
})

it('unlocks all eight activities, retains proof with other companions and grants exactly 108 lifetime stars', () => {
  let save = trainAmber(trainAmber(expeditionSave(), 'climb'), 'jump')
  const previous = travel(save, 'orchard')
  expect(decodeSave({ ...previous, schemaVersion: 5, contentVersion: 6, secrets: undefined }, maps)).toEqual({
    ...decodeSave(previous, maps), profile: previous.profile, checkpoint: previous.checkpoint,
    companions: previous.companions, training: previous.training, secrets: emptySecrets(),
  })
  for (const secret of fieldSecrets) {
    if (save.curiosity.decision) {
      const { reward, cat, origin } = save.curiosity.decision
      save = applyCommand(save, { type: 'choose-return', reward, cat, location: origin.location, choice: 'stay' })!
      save = applyCommand(save, finishSoloCommand(save.curiosity.solo[0], origin.location, pointsOf(save))!)!
      save = travel(save, 'garden')
      save = applyCommand(save, { type: 'complete-rest', cat, location: 'garden', expectedValue: 0,
        expectedRevision: save.curiosity.restRevision })!
      save = applyCommand(save, { type: 'select-companion', cat, location: 'garden', expected: null })!
    }
    if (secret.skill === 'swim' && save.companions.active !== 'puszek') save = selectPuszek(save)
    save = reveal(save, secret)
    expect(applyCommand(save, command(save, secret, 'reveal-secret'))).toBe(save)
    const complete = { type: 'complete', quest: secret.id, expectedCompanion: save.companions.active } as const
    const before = save.curiosity.values[complete.expectedCompanion!]
    save = applyCommand(save, complete)!
    expect(save.curiosity.values[complete.expectedCompanion!]).toBe(Math.max(0, before - 20))
    expect(applyCommand(save, complete)).toBe(save)
    expect(completedPractice([secret.id])[0]).toMatchObject({ origin: 'quest', challenge: secret.id })
    expect(decodeSave(save, maps)).toMatchObject({ secrets: save.secrets, training: save.training })
  }
  save = travel(save, 'garden')
  save = applyCommand(save, { type: 'assign-training', cat: 'amber', skill: 'swim', location: 'garden',
    expectedActive: 'puszek', expectedRevision: save.training.revision, confirmDismissal: false })!
  expect(save.training.assignments).toContainEqual(expect.objectContaining({ cat: 'amber', skill: 'swim' }))
  expect(pointsOf(save)).toBe(108)
  expect(new Set(save.rewards.map(({ id }) => id)).size).toBe(108)
  expect(playerLevel(pointsOf(save))).toBe(6)
  expect(decodeSave(save, maps)).toMatchObject({ secrets: save.secrets, training: save.training, companions: save.companions })
})

it('allows a meadow reward to open the forest and a revealed activity to be solved alone', () => {
  const melody = secretById('meadow-melody-secret')!
  let save = reveal(expeditionSave(63), melody)
  save = travel(save, 'garden')
  save = applyCommand(save, { type: 'dismiss-companion', expected: 'amber', location: 'garden' })!
  expect(decodeSave(save, maps)?.secrets).toEqual(save.secrets)
  save = applyCommand(travel(save, 'meadow'), { type: 'complete', quest: melody.id })!
  expect(pointsOf(save)).toBe(64)
  save = reveal(selectPuszek(save), secretById('stream-north-islet-secret')!)
  expect(decodeSave(save, maps)).toMatchObject({ checkpoint: save.checkpoint, secrets: save.secrets })
})

it('rejects forged, duplicate, inaccessible and self-financing reveals', () => {
  const secret = secretById('stream-north-islet-secret')!
  const save = selectPuszek(expeditionSave(63))
  const { reward } = quests.find(({ id }) => id === secret.id)!
  const revealed = [{ id: secret.id, cat: 'puszek' }]
  const ledger = { ...save, completed: [...save.completed, secret.id], rewards: [...save.rewards, reward] }
  expect(decodeSave({ ...ledger, secrets: { noted: [secret.id], revealed } }, maps)).toBeNull()
  expect(decodeSave({ ...save, secrets: { noted: [secret.id], revealed: [] } }, maps)).toBeNull()
  const meadow = secretById('meadow-melody-secret')!
  const real = reveal(expeditionSave(), meadow)
  for (const secrets of [null, { noted: [meadow.id], revealed: [{ id: meadow.id, cat: 'puszek' }] },
    { noted: [], revealed: real.secrets.revealed }, { noted: [meadow.id, meadow.id], revealed: [] },
    { noted: [meadow.id], revealed: [...real.secrets.revealed, ...real.secrets.revealed] }]) {
    expect(decodeSave({ ...real, secrets }, maps)).toBeNull()
  }
  const completed = applyCommand(real, { type: 'complete', quest: meadow.id, expectedCompanion: 'amber' })!
  expect(decodeSave({ ...completed, secrets: { noted: [meadow.id], revealed: [] } }, maps)).toBeNull()
  expect(decodeSave({ ...completed, schemaVersion: 5, contentVersion: 6 }, maps)).toBeNull()
})

it.each(fieldSecrets)('keeps $id motion on the authored path and returns to the same point', (secret) => {
  const origin = { x: secret.anchor.x - 3, y: secret.anchor.y + 5 }
  const approach = [origin, secret.anchor]
  expect(fieldPose(secret, approach, 0).position).toEqual(origin)
  expect(fieldPose(secret, approach, 1).position).toEqual(origin)
  const middle = fieldPose(secret, approach, .5)
  expect(middle.position).toEqual(secret.skill === 'purr' ? secret.anchor : secret.target)
  if (secret.skill === 'purr' || secret.skill === 'swim') expect(middle.wave).toBeGreaterThan(0)
  if (secret.skill === 'jump') expect(fieldPose(secret, approach, .34).height).toBeGreaterThan(5)
})

it('draws the meadow approach around the same obstacle that blocks a nearby follower’s straight path', () => {
  const secret = secretById('meadow-melody-secret')!
  const origin = { x: 92, y: 208 }
  const map = maps.meadow
  const solids = solidsFor(map)
  expect(clearSegment(origin, secret.anchor, solids)).toBe(false)
  const path = routeTo(origin, secret.anchor, map, solids)!
  expect(path.length).toBeGreaterThan(1)
  const points = [origin, ...path]
  for (const [index, point] of points.entries()) {
    expect(fieldPose(secret, points, index / path.length * .18).position).toEqual(point)
    expect(clearSegment(points[index - 1] ?? origin, point, solids)).toBe(true)
  }
})
