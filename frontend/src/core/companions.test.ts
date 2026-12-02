import { expect, it } from 'vitest'
import { earn, travel } from '../../e2e/gardenFixtures'
import { attractions, cats, visitorHomes, type CatId, type VisitorId } from '../content/catCatalog'
import { maps } from '../content/world'
import { CatPopulation } from './catPopulation'
import { assignedHome, catAssignment } from './companions'
import { applyCommand, decodeSave, newSave, pointsOf, trustOf, type Save } from './progress'
import { solidsFor } from './tiledMap'

const newGame = () => newSave({ avatar: 'girl', nickname: 'Listek' })
const water = { type: 'complete', quest: 'bedroom-fill-water-bowl' } as const
const pet = (save: Save, cat: CatId) => applyCommand(save, { type: 'pet', cat })!
const select = (save: Save, cat: CatId) => applyCommand(save, {
  type: 'select-companion', cat, expected: save.companions.active, location: save.checkpoint.location,
})!
const invite = (save: Save, cat: CatId) => applyCommand(save, { type: 'invite', cat, location: save.checkpoint.location })!
const visitors = Object.keys(visitorHomes) as VisitorId[]
const gardenSave = () => travel(earn(newGame(), ({ introduced }) => introduced <= 4), 'garden')

it('needs discovery and two distinct trust events for a resident, with no reward or trust from selecting', () => {
  const one = applyCommand(newGame(), water)!
  expect(select(one, 'amber')).toBe(one)
  const twoUndiscovered = applyCommand(one, { type: 'complete', quest: 'bedroom-prepare-cat-bed' })!
  expect(trustOf(twoUndiscovered, 'amber')).toBe(2)
  expect(select(twoUndiscovered, 'amber')).toBe(twoUndiscovered)
  const two = pet(one, 'amber')
  const selected = select(two, 'amber')
  expect(selected).toEqual({ ...two, companions: { invited: [], active: 'amber' } })
  expect(select(selected, 'amber')).toBe(selected)
  expect(invite(selected, 'amber')).toBe(selected)
  expect(pointsOf(selected)).toBe(1)
  expect(select(two, 'missing' as CatId)).toBe(two)
})

it.each(visitors)('requires habitat, discovery, first pet and intentional invitation for %s', (id) => {
  const early = newGame()
  expect(invite(early, id)).toBe(early)
  const garden = gardenSave()
  expect(trustOf(garden, id)).toBe(1)
  const known = applyCommand(garden, { type: 'discover', cat: id })!
  expect(invite(known, id)).toBe(known)
  const befriended = pet(known, id)
  expect(select(befriended, id)).toBe(befriended)
  const bedroom = travel(befriended, 'bedroom')
  expect(invite(bedroom, id)).toBe(bedroom)
  const invited = invite(befriended, id)
  expect(invited).toEqual({ ...befriended, companions: { invited: [id], active: null } })
  expect(invite(invited, id)).toBe(invited)
  expect(select(invited, id).companions.active).toBe(id)
  expect(decodeSave(select(invited, id), maps)).toEqual(expect.objectContaining({ companions: { invited: [id], active: id } }))
})

it('switches and dismisses only at home using the current assignment and checkpoint', () => {
  const garden = travel(earn(pet(newGame(), 'amber'), ({ introduced }) => introduced <= 5), 'garden')
  const invited = invite(pet(garden, 'puszek'), 'puszek')
  const first = select(invited, 'amber')
  const switchToPuszek = { type: 'select-companion', cat: 'puszek', location: 'garden', expected: 'amber' } as const
  const second = applyCommand(first, switchToPuszek)!
  expect(second.companions).toEqual({ invited: ['puszek'], active: 'puszek' })
  expect(applyCommand(second, switchToPuszek)).toBe(second)
  const away = travel(second, 'orchard')
  expect(select(away, 'amber')).toBe(away)
  expect(applyCommand(away, { ...switchToPuszek, expected: 'puszek' })).toBe(away)
  expect(applyCommand(away, { type: 'dismiss-companion', location: 'orchard', expected: 'puszek' })).toBe(away)
  expect(applyCommand(second, { type: 'dismiss-companion', location: 'garden', expected: 'amber' })).toBe(second)
  const solo = applyCommand(second, { type: 'dismiss-companion', location: 'garden', expected: 'puszek' })!
  expect(solo.companions).toEqual({ invited: ['puszek'], active: null })
  expect(solo).toEqual({ ...garden, discovered: second.discovered, trust: second.trust, companions: solo.companions })
})

it('removes invited or active cats from ambient actors while retaining the remaining garden queue', () => {
  const restored = attractions.filter(({ location }) => location === 'garden').map(({ object }) => object)
  const garden = new CatPopulation('garden')
  garden.setWorld(restored)
  expect(garden.visitorIds).toEqual(['puszek', 'latka', 'cien'])
  expect(garden.pet('puszek')).toBe(true)
  garden.setWorld(restored, { invited: ['puszek'], active: null })
  expect(garden.visitorIds).toEqual(['latka', 'cien', 'migotka'])
  expect(garden.has('puszek')).toBe(false)
  for (let frame = 0; frame < 600; frame++) garden.step(40, solidsFor(maps.garden), false)
  expect(garden.visitorIds).toEqual(['latka', 'cien', 'migotka'])
  for (const cat of cats) {
    const home = new CatPopulation(assignedHome(cat))
    const invited = visitors.filter((id) => id === cat.id)
    home.setWorld([], { invited, active: null })
    expect(home.has(cat.id)).toBe(true)
    const following = { invited, active: cat.id }
    expect(catAssignment(cat, following)).toBe('following')
    home.setWorld([], following)
    expect(home.has(cat.id)).toBe(false)
    home.setWorld([], { invited, active: null })
    expect(home.has(cat.id)).toBe(true)
  }
})

it('validates companion fields against the actual historical trust and habitat ledger', () => {
  const garden = pet(gardenSave(), 'puszek')
  for (const companions of [null, {}, { invited: [], active: 'puszek' }, { invited: ['puszek', 'puszek'], active: null },
    { invited: ['amber'], active: null }, { invited: ['latka'], active: null }, { invited: ['missing'], active: null },
    { invited: [], active: 'missing' }, { invited: [], active: 'amber' }, { invited: [], active: null, extra: 1 }]) {
    expect(decodeSave({ ...garden, companions }, maps)).toBeNull()
  }
  const historical = { ...garden, schemaVersion: 3, contentVersion: 6, companions: undefined }
  expect(decodeSave(historical, maps)).toEqual({ ...decodeSave(garden, maps), companions: { invited: [], active: null } })
  expect(decodeSave({ ...garden, contentVersion: 5 }, maps)).toBeNull()
})
