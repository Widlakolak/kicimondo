import { expect, test, type BrowserContext, type Page, type TestInfo } from '@playwright/test'
import { cats, visitorHomes, type CatId, type VisitorId } from '../src/content/catCatalog'
import { locationIds, transitions, type LocationId, type Transition } from '../src/content/pack'
import { applyCommand, newSave, type Save } from '../src/core/progress'
import type { Point } from '../src/core/room'
import { pl } from '../src/i18n/pl'
import { earn, travel } from './gardenFixtures'
import { expeditionSave, selectPuszek } from './secretFixtures'
import { buttonAlternative, enterRoom, expectRoomReady, fillWater, holdKey, reach, saveRecord, stage, writeSave } from './roomHelpers'
import { inspect, maps, stepsBetween, walk } from './worldRoutes'

test.use({ hasTouch: true, deviceScaleFactor: 2, viewport: { width: 844, height: 390 }, reducedMotion: 'reduce' })

const copies = pl.companions
const collection = (page: Page) => page.getByRole('dialog', { name: pl.kicipedia.title })
const resident = (page: Page, id: CatId) => expect(stage(page)).toHaveAttribute('data-resident', id)
const catButton = (page: Page, id: CatId) => collection(page).getByRole('button', { name: pl.cat.names[id], exact: true })
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const visitors = Object.keys(visitorHomes) as VisitorId[]
const start = () => newSave({ avatar: 'girl', nickname: 'Listek' })
const status = (id: CatId) => copies.together(pl.cat.names[id])

async function capture(page: Page, info: TestInfo, name: string) {
  if (process.env.KICIMONDO_VISUAL_REVIEW === '1') {
    await page.screenshot({ path: info.outputPath(`visual-${name}.png`), scale: 'css' })
  }
}

async function openBook(page: Page, id?: CatId) {
  await button(page, pl.kicipedia.title).tap()
  await expect(collection(page)).toBeVisible()
  if (id) await catButton(page, id).tap()
}

async function closeBook(page: Page) {
  const back = collection(page).getByRole('button', { name: pl.kicipedia.back, exact: true })
  if (await back.isVisible()) await back.tap()
  await collection(page).getByRole('button', { name: pl.close, exact: true }).tap()
  await expectRoomReady(page)
}

async function position(page: Page, companion = false): Promise<Point> {
  return stage(page).evaluate(({ dataset }, following) => ({
    x: Number(following ? dataset.companionX : dataset.x), y: Number(following ? dataset.companionY : dataset.y),
  }), companion)
}

async function followerNear(page: Page, id: CatId) {
  await expect(stage(page)).toHaveAttribute('data-companion', id)
  const distance = await stage(page).evaluate(({ dataset }) => Math.hypot(Number(dataset.x) - Number(dataset.companionX),
    Number(dataset.y) - Number(dataset.companionY)))
  expect(distance).toBeGreaterThan(15)
  expect(distance).toBeLessThan(35)
  await expect(stage(page)).not.toHaveAttribute('data-resident', id)
  expect((await stage(page).getAttribute('data-visitors'))?.split(' ') ?? []).not.toContain(id)
}

async function frozen(page: Page) {
  const [before, after] = await stage(page).evaluate(async ({ dataset }) => {
    const pose = () => [dataset.x, dataset.y, dataset.companionX, dataset.companionY, dataset.companionActivity]
    const before = pose()
    for (let n = 0; n < 10; n++) await new Promise(requestAnimationFrame)
    return [before, pose()]
  })
  expect(after).toEqual(before)
}

async function cross(page: Page, { location, interaction, target }: Transition) {
  await inspect(page, location, interaction)
  await expect(page.getByRole('heading', { name: pl.locations[target.location].title, exact: true })).toBeVisible()
  await expect(stage(page)).toHaveAttribute('data-x', String(maps[target.location].spawns.get(target.spawn)!.x))
}

async function startOffline(page: Page, context: BrowserContext, save: Save) {
  await page.goto('/')
  await expect(page.getByText(pl.offline.ready, { exact: true })).toBeVisible()
  await writeSave(page, save)
  await context.setOffline(true)
  await page.reload()
  await button(page, pl.continue).tap()
  await expect(stage(page)).toHaveAttribute('data-x', /\d+/)
}

test('befriends Bursztynek from a fresh game, follows through a door and dismisses him at home', async ({ page }, info) => {
  test.setTimeout(80000)
  await page.setViewportSize({ width: 640, height: 360 })
  await page.goto('/')
  await enterRoom(page)
  await openBook(page)
  await expect(collection(page).getByText(copies.solo)).toBeVisible()
  await expect(collection(page).getByText(pl.kicipedia.unknown, { exact: true })).toHaveCount(6)
  await expect(collection(page).locator('.unknown-cat').last()).toBeInViewport({ ratio: 1 })
  await capture(page, info, 'companion-unknown-640')
  await closeBook(page)
  // Z tego miejsca można przywitać kota przy legowisku i przy pierwszym przystanku.
  await walk(page, 'bedroom', { x: 136, y: 169 })
  await expect(page.getByText(/Bursztynek jest gotowy/)).toBeVisible()
  await expect(button(page, pl.interact)).toBeEnabled()
  await button(page, pl.interact).tap()
  await expect.poll(async () => (await saveRecord(page)).trust).toEqual([{ cat: 'amber', id: 'first-pet' }])
  await openBook(page, 'amber')
  await expect(collection(page)).toContainText(copies.trust)
  await expect(button(page, copies.take)).toHaveCount(0)
  await capture(page, info, 'companion-trust-640')
  await closeBook(page)

  await inspect(page, 'bedroom', 'water-bowl')
  await fillWater(page)
  const before = await saveRecord(page)
  const canvas = await stage(page).locator('canvas').elementHandle()
  await openBook(page, 'amber')
  await expect(collection(page)).toContainText(copies.ready)
  await expect(button(page, copies.take)).toBeInViewport({ ratio: 1 })
  await capture(page, info, 'companion-ready-640')
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (value, key) {
      if (key === 'current' && value.companions?.active) throw new DOMException('Full', 'QuotaExceededError')
      return put.call(this, value, key)
    }
    window.addEventListener('restore-persistence', () => { IDBObjectStore.prototype.put = put }, { once: true })
  })
  await button(page, copies.take).tap()
  await expect(collection(page)).toContainText(copies.failed)
  await resident(page, 'amber')
  expect(await saveRecord(page)).toEqual(before)
  await page.evaluate(() => window.dispatchEvent(new Event('restore-persistence')))
  await button(page, copies.take).tap()
  await expect(collection(page)).toContainText(copies.active)
  await followerNear(page, 'amber')
  expect(await canvas!.evaluate((node) => node === document.querySelector('.stage canvas'))).toBe(true)
  const after = await saveRecord(page)
  expect({ ...after, trust: before.trust }).toEqual({ ...before, companions: { invited: [], active: 'amber' } })
  expect(after.trust).toHaveLength(before.trust.length)
  expect(after.trust).toEqual(expect.arrayContaining(before.trust))
  await closeBook(page)
  await capture(page, info, 'companion-bedroom-640')

  await walk(page, 'bedroom', { x: 92, y: 110 })
  await expect.poll(async () => (await position(page, true)).x).toBeLessThan(126)
  await holdKey(page, 'ArrowUp', () => reach(page, 'y', 83, -1))
  await expect.poll(async () => (await position(page, true)).y).toBeLessThan(118)
  await button(page, pl.pause.title).tap()
  await expect(page.getByRole('dialog', { name: pl.pause.title })).toBeVisible()
  await frozen(page)
  await button(page, pl.pause.resume).tap()
  await expectRoomReady(page)
  for (const edge of [...stepsBetween('bedroom', 'landing', 1), ...stepsBetween('landing', 'bedroom', 1)]) {
    await cross(page, edge)
    await followerNear(page, 'amber')
  }

  await inspect(page, 'bedroom', 'scattered-clothes', true)
  await expect(page.getByRole('dialog', { name: 'Rozrzucone ubrania' })).toBeVisible()
  await frozen(page)
  await buttonAlternative(page)
  await button(page, pl.continue).tap()
  await expectRoomReady(page)
  await expect(page.locator('.points strong')).toHaveText('2')
  await openBook(page, 'amber')
  await button(page, copies.dismiss).tap()
  await expect(collection(page)).toContainText(copies.ready)
  await resident(page, 'amber')
  await expect(stage(page)).not.toHaveAttribute('data-companion', /.+/)
  expect((await saveRecord(page)).companions.active).toBeNull()
  expect((await saveRecord(page)).trust).toEqual(after.trust)
  await closeBook(page)
  await capture(page, info, 'companion-dismissed')
})

for (const id of visitors) {
  test(`invites ${id} from the actual garden and shows its permanent home offline`, async ({ page, context }, info) => {
    test.setTimeout(115000)
    const cat = cats.find((cat) => cat.id === id)!
    const home = visitorHomes[id].location
    const objects = cat.attractions.map(({ object }) => object)
    const seed = travel(earn(start(), ({ introduced, location, effects }) => introduced <= 4 &&
      (location !== 'garden' || effects.some(({ object }) => objects.includes(object)))), 'garden')
    await startOffline(page, context, seed)
    const world = stage(page)
    await expect(world).toHaveAttribute('data-visitors', id)
    const approach = { x: cat.greet.x + (cat.greet.x < 160 ? 17 : -17), y: cat.greet.y }
    await walk(page, 'garden', approach)
    await expect(page.getByText(pl.cat.ready(pl.cat.names[id], cat.female), { exact: true })).toBeVisible()
    await button(page, pl.interact).tap()
    await expect.poll(async () => (await saveRecord(page)).trust.filter(({ cat }) => cat === id).map(({ id }) => id))
      .toEqual(['habitat-ready', 'first-pet'])
    const befriended = await saveRecord(page)
    const inviteDialog = page.getByRole('dialog', { name: copies.invite })
    const invite = async () => {
      await expect(page.getByText(copies.invitePrompt(pl.cat.names[id]), { exact: true })).toBeVisible({ timeout: 15000 })
      await page.keyboard.press('e')
      await expect(inviteDialog).toBeVisible()
    }
    await invite()
    await expect(inviteDialog).toContainText(copies.home(pl.locations[home].title))
    await capture(page, info, `companion-invitation-${id}`)
    if (id === 'puszek') {
      await inviteDialog.getByRole('button', { name: pl.cancel, exact: true }).tap()
      await expectRoomReady(page)
      await expect(world).toHaveAttribute('data-visitors', id)
      expect((await saveRecord(page)).companions.invited).toEqual([])
      await invite()
    }
    await inviteDialog.getByRole('button', { name: copies.invite, exact: true }).tap()
    await expect(collection(page)).toContainText(copies.home(pl.locations[home].title))
    await expect(world).toHaveAttribute('data-visitors', '')
    expect(await saveRecord(page)).toEqual({ ...befriended, companions: { invited: [id], active: null } })
    await closeBook(page)
    for (const edge of stepsBetween('garden', home, seed.rewards.length)) await cross(page, edge)
    await resident(page, id)
    await capture(page, info, `companion-home-${id}`)
    await openBook(page, id)
    await button(page, copies.take).tap()
    await expect(collection(page)).toContainText(copies.active)
    await followerNear(page, id)
    await closeBook(page)
    expect((await saveRecord(page)).trust).toEqual(befriended.trust)
    expect((await saveRecord(page)).rewards).toEqual(befriended.rewards)
  })
}

test('switches cats at home and retains the selection after reloading offline', async ({ page, context }) => {
  const ready = selectPuszek(expeditionSave(70))
  await startOffline(page, context, ready)
  await followerNear(page, 'puszek')
  await openBook(page, 'amber')
  await button(page, copies.change).tap()
  await expect(collection(page)).toContainText(copies.active)
  await closeBook(page)
  await page.reload()
  await button(page, pl.continue).tap()
  await followerNear(page, 'amber')
  expect((await saveRecord(page)).rewards).toEqual(ready.rewards)
})

test('follows across the bridge both ways offline', async ({ page, context }) => {
  const ready = travel(expeditionSave(70), 'stream')
  await startOffline(page, context, ready)
  await followerNear(page, 'amber')
  await walk(page, 'stream', { x: 363, y: 160 })
  await expect.poll(async () => (await position(page, true)).x).toBeGreaterThan(320)
  await inspect(page, 'stream', 'stream-pebble-sort')
  await expect(page.getByRole('dialog')).toContainText(pl.challenges['stream-pebble-sort'].title)
  await frozen(page)
  await button(page, pl.cancel).tap()
  await expectRoomReady(page)
  await expect.poll(async () => (await position(page, true)).x).toBeLessThan(165)
  expect((await saveRecord(page)).rewards).toEqual(ready.rewards)
})

test('switches all six cats, visits every location and crosses the stream both ways with a persistent companion', { tag: '@extended' }, async ({ page, context }, info) => {
  test.setTimeout(300000)
  let ready = earn(start(), ({ introduced, location }) => introduced <= 5 || location === 'orchard' || location === 'meadow')
  for (const id of visitors) {
    ready = applyCommand(travel(ready, 'garden'), { type: 'pet', cat: id })!
    ready = applyCommand(ready, { type: 'invite', cat: id, location: 'garden' })!
  }
  for (const [location, cat] of [['workshop', 'sparkle'], ['bedroom', 'amber']] as const) {
    ready = applyCommand(travel(ready, location), { type: 'pet', cat })!
  }
  await startOffline(page, context, ready)
  let expected: CatId | null = null
  for (const { id } of [...cats.filter(({ id }) => id !== 'amber'), cats.find(({ id }) => id === 'amber')!]) {
    await openBook(page, id)
    if (id === 'amber') await capture(page, info, 'companion-switch-choice')
    await button(page, expected ? copies.change : copies.take).tap()
    await expect(collection(page)).toContainText(copies.active)
    if (id === 'amber') await capture(page, info, 'companion-switch')
    await closeBook(page)
    await expect(page.getByText(status(id), { exact: true })).toBeVisible()
    await followerNear(page, id)
    expected = id
  }
  const rotationSession = await context.newCDPSession(page)
  const visited: LocationId[] = ['bedroom']
  async function visit(room: LocationId) {
    for (const edge of transitions.filter(({ location }) => location === room)) {
      const next = edge.target.location
      if (visited.includes(next)) continue
      await cross(page, edge)
      await followerNear(page, 'amber')
      visited.push(next)
      if (next === 'orchard' || next === 'forest-trail') await capture(page, info, `companion-${next}`)
      if (next === 'stream') await stream()
      await visit(next)
      const back = transitions.find(({ location, target }) => location === next && target.location === room)!
      await cross(page, back)
      await followerNear(page, 'amber')
    }
  }

  async function stream() {
    await openBook(page, 'sparkle')
    await expect(collection(page)).toContainText(copies.away)
    await expect(button(page, copies.change)).toHaveCount(0)
    await closeBook(page)
    await page.reload()
    await button(page, pl.continue).tap()
    await followerNear(page, 'amber')
    const canvas = await stage(page).locator('canvas').elementHandle()
    const fullscreen = () => page.evaluate(() => document.fullscreenElement?.matches('.room') ?? false)
    const expectHud = async () => {
      await expect(page.getByText(status('amber'), { exact: true })).toBeInViewport({ ratio: 1 })
      await expect(button(page, pl.pause.title)).toBeInViewport({ ratio: 1 })
      expect(await canvas!.evaluate((node) => node === document.querySelector('.stage canvas'))).toBe(true)
    }
    for (const [width, height] of [[640, 360], [844, 390], [960, 600], [1920, 1200], [1920, 1080]]) {
      await page.setViewportSize({ width, height })
      await expectHud()
      await capture(page, info, `companion-stream-${width}x${height}`)
    }
    const landscape = { width: 844, height: 390 }
    await page.setViewportSize(landscape)
    await expectHud()
    await button(page, pl.play.fullscreen).tap()
    await expect.poll(fullscreen).toBe(true)
    await button(page, pl.play.hideControls).tap()
    await expect(button(page, pl.interact)).toHaveCount(0)
    await expect(page.getByText(status('amber'), { exact: true })).toBeInViewport({ ratio: 1 })
    await walk(page, 'stream', { x: 363, y: 160 })
    await expect.poll(async () => (await position(page, true)).x).toBeGreaterThan(320)
    await capture(page, info, 'companion-bridge-fullscreen')
    // Rotate the emulated screen while keeping the browser window fullscreen.
    const metrics = () => page.evaluate(() => [innerWidth, innerHeight, devicePixelRatio])
    const [, , deviceScaleFactor] = await metrics()
    const rotate = async (width: number, height: number) => {
      await rotationSession.send('Emulation.setDeviceMetricsOverride', {
        width, height, screenWidth: width, screenHeight: height, deviceScaleFactor, mobile: false,
        screenOrientation: width < height ? { type: 'portraitPrimary', angle: 90 } : { type: 'landscapePrimary', angle: 0 },
      })
      await expect.poll(metrics).toEqual([width, height, deviceScaleFactor])
    }
    await rotate(landscape.height, landscape.width)
    await expectHud()
    await expect(stage(page).locator('canvas')).toBeInViewport({ ratio: 1 })
    expect(await fullscreen()).toBe(true)
    await walk(page, 'stream', { x: 336, y: 160 })
    await expect(stage(page)).toHaveAttribute('data-companion', 'amber')
    await capture(page, info, 'companion-bridge-portrait-fullscreen')
    await rotate(landscape.width, landscape.height)
    await expectHud()
    expect(await fullscreen()).toBe(true)
    await expect(button(page, pl.interact)).toHaveCount(0)
    await inspect(page, 'stream', 'stream-pebble-sort', true)
    await expect(page.getByRole('dialog', { name: pl.challenges['stream-pebble-sort'].title })).toBeVisible()
    await frozen(page)
    await button(page, pl.cancel).tap()
    await expectRoomReady(page)
    await expect.poll(async () => (await position(page, true)).x).toBeLessThan(165)
    await expect(stage(page)).toHaveAttribute('data-companion-activity', 'waiting')
    await expect(button(page, pl.play.showControls)).toBeVisible()
    await button(page, pl.play.showControls).tap()
    await button(page, pl.play.exitFullscreen).tap()
    await expect.poll(fullscreen).toBe(false)
  }

  await visit('bedroom')
  expect([...visited].sort()).toEqual([...locationIds].sort())
  const saved = await saveRecord(page)
  expect(saved).toMatchObject({ rewards: ready.rewards, trust: expect.arrayContaining(ready.trust), companions: { active: 'amber', invited: visitors } })
  expect(saved.trust).toHaveLength(ready.trust.length)
  await expect(stage(page)).not.toHaveAttribute('data-resident', 'amber')
  const clock = await stage(page).evaluate(async () => {
    const start = performance.now()
    for (let frame = 0; frame < 120; frame++) await new Promise(requestAnimationFrame)
    return { ms: performance.now() - start, dpr: devicePixelRatio }
  })
  if (process.env.KICIMONDO_VISUAL_REVIEW === '1') console.log('Scene rendering sample:', clock)
  await rotationSession.detach()
})
