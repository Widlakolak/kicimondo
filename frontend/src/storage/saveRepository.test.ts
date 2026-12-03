import { earn, fromHouse, schema3Record, travel } from '../../e2e/gardenFixtures'
import { expeditionSave } from '../../e2e/secretFixtures'
import { IDBFactory } from 'fake-indexeddb'
import { expect, it, vi } from 'vitest'
import { quests } from '../content/pack'
import { applyCommand, newSave, pointsOf } from '../core/progress'
import { emptyCuriosity } from '../core/curiosity'
import { currentKey, backupKey, databaseName, createSaveRepository, StaleSaveError } from './saveRepository'

const profile = { avatar: 'girl', nickname: 'Żółwik' } as const
const command = { type: 'complete', quest: quests[0].id } as const

it('preserves a noted clue on failure, serializes concurrent reveals and rewards, and rejects stale secret writes after reset', async () => {
  const { indexed, repository } = setup()
  const other = createSaveRepository(() => indexed)
  await repository.load()
  const save = travel(expeditionSave(50), 'meadow')
  await writeRaw(indexed, { ...save, schemaVersion: 5, contentVersion: 6, secrets: undefined })
  const note = { type: 'note-secret', id: 'meadow-melody-secret', skill: 'purr', cat: 'amber', location: 'meadow' } as const
  const reveal = { ...note, type: 'reveal-secret' } as const
  const complete = { type: 'complete', quest: note.id, expectedCompanion: 'amber' } as const
  await repository.commit(note)
  await withFailedCurrentWrite(indexed, () => expect(repository.commit(reveal)).rejects.toThrow('Full'))
  expect((await repository.load()).save?.secrets).toEqual({ noted: [note.id], revealed: [] })
  expect((await repository.commit(complete)).applied).toBe(false)
  expect((await Promise.all([repository.commit(reveal), other.commit(reveal)])).filter(({ applied }) => applied)).toHaveLength(1)
  await withFailedCurrentWrite(indexed, () => expect(repository.commit(complete)).rejects.toThrow('Full'))
  expect(pointsOf((await repository.load()).save!)).toBe(50)
  expect((await Promise.all([repository.commit(complete), other.commit(complete)])).filter(({ applied }) => applied)).toHaveLength(1)
  expect(pointsOf((await repository.load()).save!)).toBe(51)
  await writeRaw(indexed, 'broken secret save')
  expect(await repository.load()).toMatchObject({ status: 'recovered', save: { secrets: { revealed: [{ id: note.id, cat: 'amber' }] } } })
  await repository.reset(0)
  await expect(other.commit(reveal, 0)).rejects.toBeInstanceOf(StaleSaveError)
  expect((await repository.load()).save?.secrets).toEqual({ noted: [], revealed: [] })
})

function setup(legacy: string | null = null) {
  const indexed = new IDBFactory()
  return {
    indexed,
    repository: createSaveRepository(() => indexed, () => ({ getItem: () => legacy })),
  }
}

function writeRaw(indexed: IDBFactory, value: unknown, key = currentKey) {
  return new Promise<void>((resolve, reject) => {
    const request = indexed.open(databaseName)
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const transaction = db.transaction('saves', 'readwrite')
      transaction.objectStore('saves').put(value, key)
      transaction.oncomplete = () => { db.close(); resolve() }
      transaction.onabort = () => { db.close(); reject(transaction.error) }
    }
  })
}

it('migrates the Stage 01 profile once and keeps newer IndexedDB edits on subsequent loads', async () => {
  const { repository } = setup(JSON.stringify({ schemaVersion: 1, ...profile }))
  expect((await repository.load()).save?.profile).toEqual(profile)
  await repository.commit({ type: 'profile', profile: { ...profile, avatar: 'boy' } })
  expect((await repository.load()).save?.profile.avatar).toBe('boy')
})

it('is atomic and idempotent across concurrent saves; edits and transitions preserve the reward', async () => {
  const { indexed, repository } = setup()
  await repository.commit({ type: 'profile', profile })
  const later = createSaveRepository(() => indexed, () => ({ getItem: () => null }))
  await Promise.all([repository.commit(command), later.commit(command)])
  await later.commit({ type: 'profile', profile: { ...profile, avatar: 'boy' } })
  await repository.commit({ type: 'transition', location: 'bedroom', interaction: 'closed-door' })
  const loaded = (await later.load()).save!
  expect(pointsOf(loaded)).toBe(1)
  expect(loaded.completed).toEqual([quests[0].id])
  expect(loaded.hidden).toEqual([{ location: 'bedroom', object: 'scattered-clothes' }])
  expect(loaded.checkpoint).toEqual({ location: 'landing', spawn: 'from-bedroom' })
  expect(loaded.profile.avatar).toBe('boy')
})

it('uses the previous good save when the current record is corrupt', async () => {
  const { indexed, repository } = setup()
  await repository.commit({ type: 'profile', profile })
  await repository.commit(command)
  await repository.commit({ type: 'transition', location: 'bedroom', interaction: 'closed-door' })
  await writeRaw(indexed, 'broken')
  const recovered = await repository.load()
  expect(recovered.status).toBe('recovered')
  expect(pointsOf(recovered.save!)).toBe(1)
  expect(recovered.save?.checkpoint.location).toBe('bedroom')
})

it('never overwrites a save from an unsupported version even if a backup exists', async () => {
  const { indexed, repository } = setup()
  await repository.commit({ type: 'profile', profile })
  await repository.commit(command)
  await writeRaw(indexed, { schemaVersion: 8 })
  expect((await repository.load()).status).toBe('invalid')
  await expect(repository.commit({ type: 'profile', profile })).rejects.toThrow('Unreadable save')
  expect((await repository.load()).status).toBe('invalid')
})

it('protects an unreadable save without a backup and handles blocked IndexedDB', async () => {
  const { indexed, repository } = setup()
  await repository.load()
  await writeRaw(indexed, { schemaVersion: 8 })
  await expect(repository.commit({ type: 'profile', profile })).rejects.toThrow('Unreadable save')
  expect((await repository.load()).status).toBe('invalid')
  const blocked = createSaveRepository(() => { throw new Error('Blocked') }, () => ({ getItem: () => null }))
  expect(await blocked.load()).toEqual({ status: 'unavailable', save: null, generation: 0 })
})

async function withFailedCurrentWrite(indexed: IDBFactory, assertFailure: () => Promise<unknown>, failedKey = currentKey) {
  const opening = indexed.open(databaseName)
  const db = await new Promise<IDBDatabase>((resolve) => { opening.onsuccess = () => resolve(opening.result) })
  const store = db.transaction('saves').objectStore('saves')
  const proto = Object.getPrototypeOf(store) as IDBObjectStore
  const put = proto.put
  const fail = vi.spyOn(proto, 'put').mockImplementation(function (this: IDBObjectStore, value, key) {
    if (key === failedKey) throw new DOMException('Full', 'QuotaExceededError')
    return put.call(this, value, key)
  })
  try {
    await assertFailure()
  } finally {
    fail.mockRestore()
    db.close()
  }
}

it('rolls back the entire completion when the current record write throws', async () => {
  const { indexed, repository } = setup()
  await repository.commit({ type: 'profile', profile })
  await withFailedCurrentWrite(indexed, () =>
    expect(repository.commit({ type: 'complete', quest: 'bedroom-fill-water-bowl' })).rejects.toThrow('Full'))
  const loaded = (await repository.load()).save!
  expect(loaded.completed).toEqual([])
  expect(loaded.rewards).toEqual([])
  expect(loaded.hidden).toEqual([])
  expect(loaded.restored).toEqual([])
  expect(loaded.trust).toEqual([])
})

it('upgrades the Stage 08 database, atomically resets both snapshots and rejects stale commands', async () => {
  const { indexed, repository } = setup(JSON.stringify({ schemaVersion: 1, ...profile, nickname: 'Stary' }))
  const previous = fromHouse()
  await new Promise<void>((resolve, reject) => {
    const request = indexed.open(databaseName, 1)
    request.onupgradeneeded = () => request.result.createObjectStore('saves').put(previous, currentKey)
    request.onsuccess = () => { request.result.close(); resolve() }
    request.onerror = () => reject(request.error)
  })
  const oldTab = createSaveRepository(() => indexed)
  expect(await oldTab.load()).toMatchObject({
    save: { ...previous, trust: expect.arrayContaining(previous.trust) }, generation: 0,
  })
  await expect(new Promise((resolve, reject) => {
    const request = indexed.open(databaseName, 1)
    request.onsuccess = () => { request.result.close(); resolve(null) }
    request.onerror = () => reject(request.error)
  })).rejects.toHaveProperty('name', 'VersionError')
  const reset = await repository.reset(0)
  expect(reset).toMatchObject({ generation: 1, save: {
    profile: previous.profile, checkpoint: { location: 'bedroom', spawn: 'bedside' },
    completed: [], rewards: [], restored: [], hidden: [], trust: [], discovered: [],
  } })
  await expect(oldTab.commit(command, 0)).rejects.toBeInstanceOf(StaleSaveError)
  await expect(oldTab.reset(0)).rejects.toBeInstanceOf(StaleSaveError)
  await writeRaw(indexed, 'corrupt')
  expect(await repository.load()).toEqual({ ...reset, status: 'recovered' })
  const earned = await oldTab.commit(command, 1)
  expect(earned).toMatchObject({ applied: true, durable: true, previousPoints: 0 })
  expect(pointsOf(earned.save!)).toBe(1)
  expect(await repository.commit(command, 1)).toMatchObject({ applied: false, previousPoints: 1 })
  await writeRaw(indexed, 'corrupt')
  await writeRaw(indexed, 'corrupt', backupKey)
  expect(await repository.load()).toEqual({ generation: 1, status: 'invalid', save: null })
})

it('keeps both old snapshots when a reset cannot write its generation and protects newer saves', async () => {
  const { indexed, repository } = setup()
  await repository.commit({ type: 'profile', profile })
  const { save: previous } = await repository.commit(command)
  await withFailedCurrentWrite(indexed, () => expect(repository.reset(0)).rejects.toThrow('Full'), 'generation')
  expect(await repository.load()).toEqual({ generation: 0, status: 'ready', save: previous })
  await writeRaw(indexed, { schemaVersion: 99 })
  await expect(repository.reset(0)).rejects.toThrow('Unreadable save')
  expect((await repository.load()).status).toBe('invalid')
})

it('migrates a Stage 02 record in place on the next write and preserves its landing checkpoint', async () => {
  const { indexed, repository } = setup()
  await repository.load()
  const stage02 = {
    schemaVersion: 1, contentVersion: 1, profile,
    checkpoint: { location: 'landing', spawn: 'from-bedroom' },
    completed: [quests[0].id], rewards: [quests[0].reward],
    hidden: [{ location: 'bedroom', object: 'scattered-clothes' }],
  }
  await writeRaw(indexed, stage02)
  expect(await repository.load()).toEqual({
    status: 'ready', generation: 0,
    save: { ...stage02, training: { revision: 0, assignments: [], evidence: [] }, schemaVersion: 7, contentVersion: 7, restored: [], trust: [], discovered: [],
      companions: { invited: [], active: null }, secrets: { noted: [], revealed: [] }, curiosity: emptyCuriosity() },
  })
  await repository.commit({ type: 'transition', location: 'landing', interaction: 'bedroom-door' })
  const water = { type: 'complete', quest: 'bedroom-fill-water-bowl' } as const
  const other = createSaveRepository(() => indexed, () => ({ getItem: () => null }))
  await Promise.all([repository.commit(water), other.commit(water)])
  expect((await repository.load()).save).toMatchObject({
    schemaVersion: 7, contentVersion: 7, profile,
    checkpoint: { location: 'bedroom', spawn: 'from-landing' },
    completed: [quests[0].id, water.quest],
    hidden: stage02.hidden,
    restored: [{ location: 'bedroom', object: 'water-bowl' }],
    trust: [{ cat: 'amber', id: 'restored:water-bowl' }], discovered: [],
  })
  expect(pointsOf((await repository.load()).save!)).toBe(2)
})

it('migrates an earlier landing save and rolls back a new organized prop and reward together', async () => {
  const { indexed, repository } = setup()
  await repository.commit({ type: 'profile', profile })
  for (const quest of quests.filter(({ location, introduced }) => location === 'bedroom' && introduced <= 2)) {
    await repository.commit({ type: 'complete', quest: quest.id })
  }
  await repository.commit({ type: 'pet', cat: 'amber' })
  const { save: landing } = await repository.commit({ type: 'transition', location: 'bedroom', interaction: 'closed-door' })
  await writeRaw(indexed, { ...landing, schemaVersion: 2, contentVersion: 2 })
  expect(await repository.load()).toEqual({ status: 'ready', save: landing, generation: 0 })
  const { save: study } = await repository.commit({ type: 'transition', location: 'landing', interaction: 'study-door' })
  const pack = { type: 'complete', quest: 'study-pack-school-bag' } as const
  await withFailedCurrentWrite(indexed, () => expect(repository.commit(pack)).rejects.toThrow('Full'))
  expect((await repository.load()).save).toEqual(study)

  const other = createSaveRepository(() => indexed, () => ({ getItem: () => null }))
  await Promise.all([repository.commit(pack), other.commit(pack)])
  const after = (await repository.load()).save!
  expect(pointsOf(after)).toBe(4)
  expect(after.completed.filter((id) => id === pack.quest)).toHaveLength(1)
  expect(after.restored).toContainEqual({ location: 'study', object: 'school-bag' })
  expect(after.trust).toEqual(landing?.trust)
})

it('serializes an encounter, restoration and greeting across tabs and rolls back an aborted discovery', async () => {
  const { indexed, repository } = setup()
  await repository.load()
  const seed = travel(earn(fromHouse(), ({ id }) => id === 'living-match-living-items'), 'garden')
  await writeRaw(indexed, seed)
  await repository.commit({ type: 'complete', quest: 'garden-fill-garden-water' })
  await repository.commit({ type: 'complete', quest: 'garden-prepare-sheltered-bed' })
  const discover = { type: 'discover', cat: 'puszek' } as const
  await withFailedCurrentWrite(indexed, () => expect(repository.commit(discover)).rejects.toThrow('Full'))
  expect((await repository.load()).save?.discovered).toEqual(['amber'])

  const other = createSaveRepository(() => indexed, () => ({ getItem: () => null }))
  await Promise.all([
    repository.commit(discover),
    other.commit({ type: 'complete', quest: 'garden-restore-scratching-post' }),
    other.commit(discover),
    repository.commit({ type: 'pet', cat: 'puszek' }),
    other.commit({ type: 'pet', cat: 'puszek' }),
  ])
  const result = (await repository.load()).save!
  expect(pointsOf(result)).toBe(19)
  expect(result.discovered).toEqual(['amber', 'puszek'])
  expect(result.trust.filter(({ cat }) => cat === 'puszek')).toEqual([
    { cat: 'puszek', id: 'habitat-ready' }, { cat: 'puszek', id: 'first-pet' },
  ])
})

it('preserves the kit after a failed construction, then commits it exactly once across tabs and reset', async () => {
  const { indexed, repository } = setup()
  await repository.load()
  const outside = earn(newSave(profile), ({ location, introduced }) => introduced <= 5 && location !== 'workshop' &&
    location !== 'storage' && location !== 'basement')
  const withMaterials = earn(outside, ({ id }) => id === 'basement-sort-storage-boxes')
  const pending = travel(withMaterials, 'workshop')
  await writeRaw(indexed, pending)
  const build = { type: 'complete', quest: 'workshop-build-cardboard-hideout' } as const

  await withFailedCurrentWrite(indexed, () => expect(repository.commit(build)).rejects.toThrow('Full'))
  expect((await repository.load()).save?.restored).not.toContainEqual({ location: 'workshop', object: 'cardboard-hideout' })
  const staleTab = createSaveRepository(() => indexed)
  const results = await Promise.all([repository.commit(build), staleTab.commit(build)])
  expect(results.filter(({ applied }) => applied)).toHaveLength(1)
  expect(results[1].save?.restored).toContainEqual({ location: 'workshop', object: 'cardboard-hideout' })
  expect(pointsOf(results[1].save!)).toBe(pointsOf(pending) + 1)
  const reset = await repository.reset(0)
  expect(reset.save).toMatchObject({ completed: [], restored: [], trust: [], discovered: [] })
  await expect(staleTab.commit(build, 0)).rejects.toBeInstanceOf(StaleSaveError)
  await writeRaw(indexed, 'damaged')
  expect(await repository.load()).toEqual({ ...reset, status: 'recovered' })
})

const practiceOutcome = { skill: 'patterns', level: 'medium', method: 'drawing', hint: false } as const

it('serializes practice history separately from the adventure and rejects attempts started before clearing', async () => {
  const { indexed, repository } = setup()
  await repository.commit({ type: 'profile', profile })
  await repository.commit(command)
  const before = await repository.load()
  const other = createSaveRepository(() => indexed)
  const ticket = await other.readPractice(before.generation)
  await Promise.all([
    repository.recordPractice(before.generation, ticket.revision, practiceOutcome),
    other.recordPractice(before.generation, ticket.revision, { ...practiceOutcome, method: 'sequence', hint: true }),
  ])
  const snapshot = await repository.readPractice(before.generation)
  expect(snapshot.report.skills.patterns?.count).toBe(2)
  expect(snapshot.report.skills.patterns?.recent).toContainEqual({ level: 'medium', method: 'sequence', hint: true })
  await repository.clearPractice(before.generation, snapshot.revision)
  await expect(other.recordPractice(before.generation, ticket.revision, practiceOutcome)).rejects.toBeInstanceOf(StaleSaveError)
  expect((await other.readPractice(before.generation)).report.skills).toEqual({})
  expect(await other.load()).toEqual(before)
})

it('clears practice history atomically with a new game and rejects stale generations', async () => {
  const { indexed, repository } = setup()
  await repository.commit({ type: 'profile', profile })
  await repository.commit(command)
  const ticket = await repository.readPractice(0)
  await repository.recordPractice(0, ticket.revision, practiceOutcome)
  const stale = createSaveRepository(() => indexed)
  const reset = await repository.reset(0)
  expect(reset.save).toEqual(newSave(profile))
  await expect(stale.recordPractice(0, ticket.revision, practiceOutcome)).rejects.toBeInstanceOf(StaleSaveError)
  expect((await repository.readPractice(reset.generation)).report.skills).toEqual({})
})

it('sanitizes practice exports and caps aggregates and retained results', async () => {
  const { indexed, repository } = setup()
  await repository.load()
  await writeRaw(indexed, { revision: 1, report: { version: 1, profile, skills: {
    patterns: { count: 10026, recent: Array.from({ length: 8 }, () => ({ ...practiceOutcome, profile, trace: [[0, 1]] })) },
    nickname: { count: 33, recent: [] },
  } } }, 'practice')
  const { report } = await repository.recordPractice(0, 1, practiceOutcome)
  expect(report).toEqual({ version: 1, skills: {
    patterns: { count: 9999, recent: Array.from({ length: 5 }, () => ({ level: 'medium', method: 'drawing', hint: false })) },
  } })
  expect((await repository.load()).save).toBe(null)
})

it('does not touch the adventure when a practice-only write fails', async () => {
  const { indexed, repository } = setup()
  await repository.commit({ type: 'profile', profile })
  await repository.commit(command)
  const before = await repository.load()
  const sample = await new Promise<IDBObjectStore>((resolve) => {
    const request = indexed.open(databaseName)
    request.onsuccess = () => {
      const db = request.result
      resolve(db.transaction('saves').objectStore('saves'))
      db.close()
    }
  })
  const prototype = Object.getPrototypeOf(sample) as IDBObjectStore
  const original = prototype.put
  const spy = vi.spyOn(prototype, 'put').mockImplementation(function (this: IDBObjectStore, value, key) {
    if (key === 'practice') throw new Error('Practice storage failure')
    return original.call(this, value, key)
  })
  try {
    await expect(repository.recordPractice(0, 0, practiceOutcome)).rejects.toThrow('Practice storage failure')
    expect(await repository.load()).toEqual(before)
    expect((await repository.readPractice(0)).report.skills).toEqual({})
  } finally {
    spy.mockRestore()
  }
})

it('preserves Stage 10 history, rejected writes, snapshots and stale-tab protection across forest migration', async () => {
  const { indexed, repository } = setup()
  await repository.commit({ type: 'profile', profile })
  await repository.reset(0)
  await repository.clearPractice(1, 0)
  const history = await repository.recordPractice(1, 1, practiceOutcome)
  let old = travel(earn(newSave(profile), ({ introduced }) => introduced <= 5), 'garden')
  for (const cat of ['puszek', 'latka', 'cien', 'migotka']) {
    old = applyCommand(old, { type: 'pet', cat })!
  }
  old = applyCommand(travel(old, 'workshop'), { type: 'pet', cat: 'sparkle' })!
  old = applyCommand(travel(old, 'bedroom'), { type: 'pet', cat: 'amber' })!
  old = travel(old, 'garden')
  expect(old.discovered).toHaveLength(6)
  await writeRaw(indexed, schema3Record(old, 5))
  const loaded = await repository.load()
  expect(loaded.save).toMatchObject({ contentVersion: 7, profile: old.profile, checkpoint: old.checkpoint,
    completed: expect.arrayContaining(old.completed), rewards: expect.arrayContaining(old.rewards),
    restored: expect.arrayContaining(old.restored), hidden: old.hidden, trust: expect.arrayContaining(old.trust), discovered: old.discovered })
  expect(loaded.generation).toBe(1)
  expect(await repository.readPractice(1)).toEqual(history)
  await repository.commit({ type: 'transition', location: 'garden', interaction: 'orchard-gate' }, 1)
  const apple = { type: 'complete', quest: 'orchard-apple-basket' } as const
  await withFailedCurrentWrite(indexed, () => expect(repository.commit(apple, 1)).rejects.toThrow('Full'))
  expect(pointsOf((await repository.load()).save!)).toBe(50)
  const stale = createSaveRepository(() => indexed)
  const rewards = await Promise.all([repository.commit(apple, 1), stale.commit(apple, 1)])
  expect(rewards.filter(({ applied }) => applied)).toHaveLength(1)
  await writeRaw(indexed, 'broken orchard snapshot')
  expect(await repository.load()).toMatchObject({ status: 'recovered', generation: 1,
    save: { contentVersion: 7, checkpoint: { location: 'orchard', spawn: 'from-garden' } } })
  expect(await repository.readPractice(1)).toEqual(history)
  const reset = await repository.reset(1)
  expect(reset.save).toEqual(newSave(profile))
  await expect(stale.commit(apple, 1)).rejects.toBeInstanceOf(StaleSaveError)
  await expect(stale.recordPractice(1, 1, practiceOutcome)).rejects.toBeInstanceOf(StaleSaveError)
  expect(await repository.readPractice(2)).toMatchObject({ report: { skills: {} } })
})

it('migrates a Stage 11.1 checkpoint with all 100 rewards, cat discoveries, recipes and practice revision', async () => {
  const { indexed, repository } = setup()
  await repository.commit({ type: 'profile', profile })
  const cleared = await repository.clearPractice(0, 0)
  const history = await repository.recordPractice(0, cleared.revision, practiceOutcome)
  let previous = earn(newSave(profile), () => true)
  for (const [location, cat] of [['bedroom', 'amber'], ['workshop', 'sparkle'], ['garden', 'puszek'],
    ['garden', 'latka'], ['garden', 'cien'], ['garden', 'migotka']] as const) {
    previous = applyCommand(travel(previous, location), { type: 'pet', cat })!
  }
  previous = travel(previous, 'stream')
  await writeRaw(indexed, schema3Record(previous, 6))
  const loaded = await repository.load()
  expect(loaded.save).toMatchObject({ ...previous, schemaVersion: 7, completed: expect.arrayContaining(previous.completed),
    rewards: expect.arrayContaining(previous.rewards), restored: expect.arrayContaining(previous.restored),
    trust: expect.arrayContaining(previous.trust), companions: { invited: [], active: null } })
  expect(pointsOf(loaded.save!)).toBe(100)
  expect(loaded.save?.discovered).toHaveLength(6)
  expect(await repository.readPractice(0)).toEqual(history)
  await repository.commit({ type: 'transition', location: 'stream', interaction: 'back-to-clearing' })
  expect((await repository.load()).save?.schemaVersion).toBe(7)
  await writeRaw(indexed, { ...loaded.save, companions: { invited: [], active: 'puszek' } })
  expect(await repository.load()).toMatchObject({ status: 'recovered', save: { checkpoint: previous.checkpoint } })
})

it('serializes invitations, rejects a stale selection, rolls back failure and clears assignments on reset', async () => {
  const { indexed, repository } = setup()
  await repository.load()
  let ready = applyCommand(newSave(profile), { type: 'pet', cat: 'amber' })!
  ready = travel(earn(ready, ({ introduced }) => introduced <= 4), 'garden')
  ready = applyCommand(ready, { type: 'pet', cat: 'puszek' })!
  await writeRaw(indexed, ready)
  const invite = { type: 'invite', cat: 'puszek', location: 'garden' } as const
  await withFailedCurrentWrite(indexed, () => expect(repository.commit(invite)).rejects.toThrow('Full'))
  expect((await repository.load()).save?.companions).toEqual({ active: null, invited: [] })
  const other = createSaveRepository(() => indexed)
  expect((await Promise.all([repository.commit(invite), other.commit(invite)])).filter(({ applied }) => applied)).toHaveLength(1)
  const selectAmber = { type: 'select-companion', cat: 'amber', expected: null, location: 'garden' } as const
  const selectPuszek = { ...selectAmber, cat: 'puszek' } as const
  const competing = await Promise.all([repository.commit(selectAmber), other.commit(selectPuszek)])
  expect(competing.filter(({ applied }) => applied)).toHaveLength(1)
  const before = (await repository.load()).save!
  expect(before.companions.invited).toEqual(['puszek'])
  expect(pointsOf(before)).toBe(pointsOf(ready))
  expect(before.trust).toEqual(expect.arrayContaining(ready.trust))
  expect(before.trust).toHaveLength(ready.trust.length)
  expect((await repository.reset(0)).save).toEqual(newSave(profile))
  await expect(other.commit(invite, 0)).rejects.toBeInstanceOf(StaleSaveError)
  await expect(other.commit(selectAmber, 0)).rejects.toBeInstanceOf(StaleSaveError)
  expect((await repository.load()).save?.companions).toEqual({ active: null, invited: [] })
})

it('rolls back companion transfer and evidence on write failure, then rejects competing and stale training commands', async () => {
  const { indexed, repository } = setup()
  await repository.load()
  const history = await repository.recordPractice(0, 0, practiceOutcome)
  let initialSave = applyCommand(newSave(profile), { type: 'pet', cat: 'amber' })!
  initialSave = travel(earn(initialSave, ({ introduced }) => introduced <= 4), 'playroom')
  initialSave = applyCommand(initialSave, { type: 'select-companion', cat: 'amber', location: 'playroom', expected: null })!
  await writeRaw(indexed, { ...initialSave, schemaVersion: 4, contentVersion: 6, training: undefined })
  expect((await repository.load()).save?.companions.active).toBe('amber')
  const assign = { type: 'assign-training', cat: 'amber', skill: 'jump', location: 'playroom',
    expectedActive: 'amber', expectedRevision: 0, confirmDismissal: true } as const
  await withFailedCurrentWrite(indexed, () => expect(repository.commit(assign)).rejects.toThrow('Full'))
  expect((await repository.load()).save?.companions.active).toBe('amber')
  expect((await repository.load()).save?.training.assignments).toEqual([])
  const other = createSaveRepository(() => indexed)
  const transfers = await Promise.all([repository.commit(assign), other.commit(assign)])
  expect(transfers.filter(({ applied }) => applied)).toHaveLength(1)
  const assigned = (await repository.load()).save!
  expect(assigned.companions.active).toBeNull()
  const first = { type: 'complete-training', location: 'playroom', ...assigned.training.assignments[0], exercise: 'jump-01' } as const
  await withFailedCurrentWrite(indexed, () => expect(repository.commit(first)).rejects.toThrow('Full'))
  expect((await repository.load()).save?.training).toEqual(assigned.training)
  const completions = await Promise.all([repository.commit(first), other.commit(first)])
  expect(completions.filter(({ applied }) => applied)).toHaveLength(1)
  await repository.commit({ type: 'cancel-training', location: 'playroom', ...assigned.training.assignments[0] })
  await repository.commit({ ...assign, expectedActive: null, expectedRevision: 1 })
  expect((await other.commit({ ...first, exercise: 'jump-02' })).applied).toBe(false)
  expect(await repository.readPractice(0)).toEqual(history)
  expect((await repository.reset(0)).save?.training).toEqual({ revision: 0, assignments: [], evidence: [] })
  await expect(other.commit(first, 0)).rejects.toBeInstanceOf(StaleSaveError)
})

it('commits expedition reward, curiosity and decision atomically and rejects stale return and rest writes', async () => {
  const { indexed, repository } = setup()
  await repository.load()
  let save = travel(expeditionSave(50), 'orchard')
  const tasks = quests.filter(({ location, introduced }) => location === 'orchard' && introduced < 7)
  for (const quest of tasks.slice(0, 4)) {
    save = applyCommand(save, { type: 'complete', quest: quest.id, expectedCompanion: 'amber' })!
  }
  await writeRaw(indexed, save)
  const other = createSaveRepository(() => indexed)
  const quest = tasks[4]
  const complete = { type: 'complete', quest: quest.id, expectedCompanion: 'amber' } as const
  await withFailedCurrentWrite(indexed, () => expect(repository.commit(complete)).rejects.toThrow('Full'))
  expect((await repository.load()).save?.curiosity).toEqual(save.curiosity)
  expect(pointsOf((await repository.load()).save!)).toBe(54)
  const awards = await Promise.all([repository.commit(complete), other.commit(complete)])
  expect(awards.filter(({ applied }) => applied)).toHaveLength(1)
  const pending = (await repository.load()).save!
  expect(pending.curiosity.decision).toMatchObject({ cat: 'amber', reward: quest.reward.id })
  expect(pending.curiosity.values.amber).toBe(0)
  expect(pointsOf(pending)).toBe(55)
  const choice = { type: 'choose-return', choice: 'together', location: 'orchard', cat: 'amber', reward: quest.reward.id } as const
  await withFailedCurrentWrite(indexed, () => expect(repository.commit(choice)).rejects.toThrow('Full'))
  expect((await repository.load()).save?.curiosity).toEqual(pending.curiosity)
  expect((await repository.commit(choice)).applied).toBe(true)
  expect((await other.commit({ ...choice, choice: 'stay' })).applied).toBe(false)
  const skip = { type: 'skip-return', location: 'orchard', cat: 'amber', reward: quest.reward.id, step: 0 } as const
  await withFailedCurrentWrite(indexed, () => expect(repository.commit(skip)).rejects.toThrow('Full'))
  const before = (await repository.load()).save!
  expect(before.checkpoint.location).toBe('orchard')
  expect(before.curiosity.together?.step).toBe(0)
  expect((await repository.commit(skip)).save?.checkpoint.location).toBe('bedroom')
  const rest = { type: 'complete-rest', cat: 'amber', location: 'bedroom', expectedRevision: 0, expectedValue: 0 } as const
  await withFailedCurrentWrite(indexed, () => expect(repository.commit(rest)).rejects.toThrow('Full'))
  expect((await repository.load()).save?.curiosity.values.amber).toBe(0)
  expect((await Promise.all([repository.commit(rest), other.commit(rest)])).filter(({ applied }) => applied)).toHaveLength(1)
  expect((await repository.load()).save?.curiosity.values.amber).toBe(25)
  expect((await repository.reset(0)).save?.curiosity).toEqual(emptyCuriosity())
  await expect(other.commit(rest, 0)).rejects.toBeInstanceOf(StaleSaveError)
  await expect(other.commit(skip, 0)).rejects.toBeInstanceOf(StaleSaveError)
})
