import { expect, test, type BrowserContext, type Page, type TestInfo } from '@playwright/test'
import { challenges, quests, type LocationId } from '../src/content/pack'
import { fieldSecrets, secretById, type FieldSecret } from '../src/content/secretCatalog'
import { skills } from '../src/content/trainingCatalog'
import { pl } from '../src/i18n/pl'
import { secretsPl as text } from '../src/i18n/secretsPl'
import { curiosityPl } from '../src/i18n/curiosityPl'
import { trainingPl } from '../src/i18n/trainingPl'
import { selectPuszek, expeditionSave, trainAmber } from './secretFixtures'
import { restCat, showCat } from './curiosityActions'
import { mockAndroidBridge } from './androidBridgeFixture'
import { solveQuest } from './questActivity'
import { expectRoomReady, saveRecord, stage, worldClient, writeSave } from './roomHelpers'
import { inspect, maps, stepsBetween, tapVisible, walk } from './worldRoutes'
import { travel } from './gardenFixtures'
import { applyCommand, type Save } from '../src/core/progress'

test.use({ hasTouch: true, deviceScaleFactor: 2, viewport: { width: 844, height: 390 } })
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const dialog = (page: Page) => page.getByRole('dialog')
const canvas = (page: Page) => stage(page).locator('canvas')
const stars = (page: Page) => page.locator('.points strong')

async function capture(page: Page, info: TestInfo, name: string) {
  if (process.env.KICIMONDO_VISUAL_REVIEW === '1') {
    await page.screenshot({ path: info.outputPath(`visual-secret-${name}.png`), scale: 'css' })
  }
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

async function go(page: Page, from: LocationId, to: LocationId) {
  for (const edge of stepsBetween(from, to, Number(await stars(page).textContent()))) {
    await inspect(page, edge.location, edge.interaction)
    await expect(page.getByRole('heading', { name: pl.locations[edge.target.location].title, exact: true })).toBeVisible()
    await expect(stage(page)).toHaveAttribute('data-x', String(maps[edge.target.location].spawns.get(edge.target.spawn)!.x))
  }
}

async function openClue(page: Page, secret: FieldSecret) {
  await walk(page, secret.location, secret.anchor)
  const { x, y, width, height } = secret.box
  expect(await tapVisible(page, [{ x: x + width / 2, y: y + height / 2 }])).toBe(true)
  await expect(dialog(page)).toContainText(text.clues[secret.id])
  await expect.poll(async () => (await saveRecord(page)).secrets.noted).toContain(secret.id)
}

async function useNumbers(page: Page) {
  await button(page, pl.trace.alternative).tap()
  for (let step = 1; step <= 5; step++) await button(page, pl.trace.target(step)).press('Enter')
}

async function drawField(page: Page, context: BrowserContext, secret: FieldSecret) {
  const board = page.getByRole('img', { name: pl.trace.board })
  const points = await board.evaluate((svg, path) => {
    const matrix = (svg as unknown as SVGSVGElement).getScreenCTM()!
    return path.map(({ x, y }) => {
      const point = new DOMPoint(x * 100, y * 100).matrixTransform(matrix)
      return { x: point.x, y: point.y }
    })
  }, skills[secret.skill].exercises[secret.variant].guide.strokes[0])
  const device = await context.newCDPSession(page)
  await device.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [points[0]] })
  for (const point of points.slice(1)) await device.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point] })
  await device.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await device.detach()
}

async function closeDialog(page: Page, name = pl.close) {
  await dialog(page).getByRole('button', { name, exact: true }).tap()
  await expectRoomReady(page)
}

async function amberProfile(page: Page) {
  await button(page, pl.kicipedia.title).tap()
  await button(page, pl.cat.names.amber).tap()
}

async function closeBook(page: Page) {
  while (await button(page, pl.kicipedia.back).isVisible()) await button(page, pl.kicipedia.back).tap()
  await closeDialog(page)
}

async function trainClimb(page: Page) {
  await amberProfile(page)
  await button(page, trainingPl.skills).tap()
  await dialog(page).locator('[data-skill="climb"]').getByRole('button', { name: trainingPl.send }).tap()
  await button(page, trainingPl.send).tap()
  await expect(stage(page)).toHaveAttribute('data-training-cat', 'amber')
  await closeBook(page)
  const { anchor } = skills.climb.station
  await walk(page, 'garden', anchor)
  await page.keyboard.press('e')
  await button(page, trainingPl.start).tap()
  await useNumbers(page)
  await expect(dialog(page)).toContainText(trainingPl.learned(pl.cat.names.amber))
  await closeDialog(page)
  await amberProfile(page)
  await button(page, pl.companions.take).tap()
  await expect(stage(page)).toHaveAttribute('data-companion', 'amber')
  await closeBook(page)
}

test('retrieves and completes eight secrets offline using four skills and the existing bridge', { tag: '@extended' }, async ({ page, context }, info) => {
  test.setTimeout(360_000)
  const household = selectPuszek(trainAmber(expeditionSave(), 'jump'))
  const initial = applyCommand(household, { type: 'select-companion', cat: 'amber', expected: 'puszek', location: 'garden' })!
  await startOffline(page, context, initial)
  await trainClimb(page)
  let location: LocationId = 'garden'
  let points = 100
  for (const secret of fieldSecrets) {
    if (secret.skill === 'swim' && (await saveRecord(page)).companions.active !== 'puszek') {
      await go(page, location, 'garden')
      location = 'garden'
      await button(page, pl.kicipedia.title).tap()
      await button(page, pl.cat.names.puszek).tap()
      await button(page, pl.companions.change).tap()
      await expect(stage(page)).toHaveAttribute('data-companion', 'puszek')
      await closeBook(page)
    }
    await go(page, location, secret.location)
    location = secret.location
    const cat = secret.skill === 'swim' ? 'puszek' : 'amber'
    const charge = (await saveRecord(page)).curiosity.values[cat]
    await expect(stars(page)).toHaveText(String(points))
    await expect(stage(page)).not.toHaveAttribute('data-quests', new RegExp(secret.id))
    await openClue(page, secret)
    await capture(page, info, `${secret.id}-clue`)
    const player = await stage(page).evaluate(({ dataset }) => [dataset.x, dataset.y])
    await button(page, text.use(trainingPl.names[secret.skill])).tap()
    await expect(page.getByRole('img', { name: pl.trace.board })).toBeVisible()
    if (secret.variant === 0) {
      await capture(page, info, `${secret.skill}-guide`)
      await drawField(page, context, secret)
    } else await useNumbers(page)
    await expect(stage(page)).toHaveAttribute('data-field-skill', secret.skill)
    await expect(stars(page)).toHaveText(String(points))
    expect((await saveRecord(page)).secrets.revealed).toContainEqual({ id: secret.id, cat: secret.skill === 'swim' ? 'puszek' : 'amber' })
    expect((await saveRecord(page)).curiosity.values[cat]).toBe(charge)
    if (secret.variant === 0) await capture(page, info, `${secret.skill}-motion`)
    if (secret.id === 'meadow-rock-secret') await closeDialog(page, text.skip)
    else {
      await expect(dialog(page)).toContainText(text.found)
      await closeDialog(page)
    }
    expect(await stage(page).evaluate(({ dataset }) => [dataset.x, dataset.y])).toEqual(player)
    await expect(stage(page)).not.toHaveAttribute('data-field-skill')
    await expect(stage(page)).toHaveAttribute('data-quests', new RegExp(secret.id))
    await page.keyboard.press('e')
    await solveQuest(page, context, quests.find(({ id }) => id === secret.id)!)
    if (charge > 20) await closeDialog(page, pl.continue)
    else {
      await button(page, pl.continue).tap()
      await expect(dialog(page)).toHaveAccessibleName(curiosityPl.title)
      await button(page, curiosityPl.together).tap()
      await button(page, curiosityPl.skip).tap()
      await expect(page.getByRole('heading', { name: pl.locations.bedroom.title, exact: true })).toBeVisible()
      await expectRoomReady(page)
      location = 'bedroom'
      await showCat(page, cat)
      await restCat(page, 25)
      await button(page, pl.companions.take).tap()
      await expect(stage(page)).toHaveAttribute('data-companion', cat)
      await closeBook(page)
    }
    await expect(stars(page)).toHaveText(String(++points))
    await expect(stage(page)).not.toHaveAttribute('data-quests', new RegExp(secret.id))
    if (charge > 20) expect((await saveRecord(page)).curiosity.values[cat]).toBe(charge - 20)
  }
  await button(page, pl.pause.title).tap()
  await button(page, text.title).tap()
  await expect(dialog(page)).toContainText(text.count(8, 8))
  expect(await dialog(page).getByRole('listitem').count()).toBe(8)
  await capture(page, info, 'collection')
  expect((await saveRecord(page)).rewards).toHaveLength(108)
  await page.reload()
  await button(page, pl.continue).tap()
  await expect(stars(page)).toHaveText('108')
  await go(page, 'stream', 'garden')
  await showCat(page, 'puszek')
  await button(page, pl.companions.dismiss).tap()
  const earned = (await saveRecord(page)).rewards
  await restCat(page, 85)
  expect((await saveRecord(page)).rewards).toEqual(earned)
})

test('keeps a clue separate from the gesture, handles failures and keeps the retrieved card available solo', async ({ page, context }, info) => {
  test.setTimeout(180_000)
  const android = await mockAndroidBridge(page)
  const wrong = secretById('orchard-tree-secret')!
  const melody = secretById('meadow-melody-secret')!
  await startOffline(page, context, travel(expeditionSave(), 'orchard'))
  await openClue(page, wrong)
  await expect(dialog(page)).toContainText(text.choose)
  await expect(button(page, text.use(trainingPl.names[wrong.skill]))).toHaveCount(0)
  await capture(page, info, 'needs-training')
  await closeDialog(page)
  await go(page, 'orchard', 'meadow')
  await openClue(page, melody)
  const use = button(page, text.use(trainingPl.names.purr))
  await expect(use).toBeEnabled()
  const { x, y, width, height } = melody.box
  const point = await worldClient(page, { x: x + width / 2, y: y + height / 2 })
  const box = (await use.boundingBox())!
  await closeDialog(page)
  const shifted = await page.addStyleTag({ content: `.gameplay dialog { transform: translate(
    ${point.x - box.x - box.width / 2}px, ${point.y - box.y - box.height / 2}px); }` })
  await page.touchscreen.tap(point.x, point.y)
  await expect(dialog(page)).toContainText(text.clues[melody.id])
  expect(await use.evaluate((node, at) => node.contains(document.elementFromPoint(at.x, at.y)), point)).toBe(true)
  await shifted.evaluate((node) => (node as Element).remove())
  await use.tap()
  await closeDialog(page, pl.cancel)
  expect((await saveRecord(page)).secrets.revealed).toEqual([])

  await openClue(page, melody)
  await use.tap()
  const sameCanvas = await canvas(page).elementHandle()
  await page.setViewportSize({ width: 360, height: 640 })
  await expect(page.getByRole('img', { name: pl.trace.board })).toBeInViewport({ ratio: 1 })
  expect(await sameCanvas!.evaluate((node) => node === document.querySelector('.stage canvas'))).toBe(true)
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (value, key) {
      if (key === 'current' && value.secrets?.revealed.length) throw new DOMException('Full', 'QuotaExceededError')
      return put.call(this, value, key)
    }
    window.addEventListener('restore-persistence', () => { IDBObjectStore.prototype.put = put }, { once: true })
  })
  await useNumbers(page)
  await expect(dialog(page)).toContainText(text.failed)
  expect((await saveRecord(page)).secrets.revealed).toEqual([])
  await page.evaluate(() => window.dispatchEvent(new Event('restore-persistence')))
  await use.tap()
  await useNumbers(page)
  await expect(stage(page)).toHaveAttribute('data-field-skill', 'purr')
  await android('appStateChange', { isActive: false })
  await expect(stage(page)).not.toHaveAttribute('data-field-skill')
  await android('appStateChange', { isActive: true })
  await expect(dialog(page)).toContainText(text.found)
  await closeDialog(page)
  await page.reload()
  await button(page, pl.continue).tap()
  await expect(stage(page)).toHaveAttribute('data-quests', new RegExp(melody.id))
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(canvas(page)).toBeInViewport({ ratio: 1 })
  await go(page, 'meadow', 'garden')
  await amberProfile(page)
  await button(page, pl.companions.dismiss).tap()
  await expect(stage(page)).not.toHaveAttribute('data-companion')
  await closeBook(page)
  await go(page, 'garden', 'meadow')
  await walk(page, 'meadow', melody.anchor)
  await page.keyboard.press('e')
  const quest = quests.find(({ id }) => id === melody.id)!
  await solveQuest(page, context, quest)
  await button(page, pl.practice.againWorld).tap()
  await expect(dialog(page)).toHaveAccessibleName(pl.challenges[melody.id].title)
  const replay = challenges[melody.id]
  if (replay.type !== 'SORT_ORDER' || replay.mode !== 'sequence') throw new Error('Zadanie z rytmem wymaga kolejności')
  for (const id of replay.order) await button(page, pl.sort.items[id]).press('Enter')
  await expect(dialog(page)).toHaveAccessibleName(pl.questComplete)
  await expect(dialog(page).locator('.quest-reward')).toHaveCount(0)
  await expect(stars(page)).toHaveText('101')
  expect((await saveRecord(page)).rewards.filter(({ id }) => id === quest.reward.id)).toHaveLength(1)
})

test('retrieves a card with reduced motion without starting an animation', async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const secret = secretById('meadow-melody-secret')!
  await startOffline(page, context, travel(expeditionSave(50), 'meadow'))
  await openClue(page, secret)
  await button(page, text.use(trainingPl.names.purr)).tap()
  await useNumbers(page)
  await expect(dialog(page)).toContainText(text.found)
  await expect(stage(page)).not.toHaveAttribute('data-field-skill')
  expect((await saveRecord(page)).secrets.revealed).toEqual([{ id: secret.id, cat: 'amber' }])
  await expect(stars(page)).toHaveText('50')
})

test('charges only the new secret reward and leaves a replay free offline', async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const secret = secretById('meadow-melody-secret')!
  await startOffline(page, context, travel(expeditionSave(50), 'meadow'))
  await openClue(page, secret)
  await button(page, text.use(trainingPl.names.purr)).tap()
  await useNumbers(page)
  await expect(dialog(page)).toContainText(text.found)
  expect((await saveRecord(page)).curiosity.values.amber).toBe(100)
  await closeDialog(page)
  await page.keyboard.press('e')
  const quest = quests.find(({ id }) => id === secret.id)!
  await solveQuest(page, context, quest)
  await expect(stars(page)).toHaveText('51')
  expect((await saveRecord(page)).curiosity.values.amber).toBe(80)
  await button(page, pl.practice.againWorld).tap()
  const replay = challenges[quest.challenge]
  if (replay.type !== 'SORT_ORDER' || replay.mode !== 'sequence') throw new Error('Zadanie z rytmem wymaga kolejności')
  for (const id of replay.order) await button(page, pl.sort.items[id]).press('Enter')
  await expect(dialog(page)).toHaveAccessibleName(pl.questComplete)
  await expect(dialog(page).locator('.quest-reward')).toHaveCount(0)
  const save = await saveRecord(page)
  expect(save.curiosity.values.amber).toBe(80)
  expect(save.rewards.filter(({ id }) => id === quest.reward.id)).toHaveLength(1)
})
