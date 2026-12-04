import { expect, test, type BrowserContext, type Page, type TestInfo } from '@playwright/test'
import { challenges, originalQuests, type LocationId, type Quest } from '../src/content/pack'
import { pathBetween } from '../src/content/routes'
import { mathQuestions } from '../src/core/education'
import { applyCommand, pointsOf, type Save } from '../src/core/progress'
import { curiosityPl as text } from '../src/i18n/curiosityPl'
import { pl } from '../src/i18n/pl'
import { mockAndroidBridge } from './androidBridgeFixture'
import { closeCat, gameButton as button, gameDialog as dialog, restCat, showCat } from './curiosityActions'
import { travel } from './gardenFixtures'
import { solveQuest } from './questActivity'
import { expectRoomReady, saveRecord, stage, writeSave } from './roomHelpers'
import { expeditionSave, selectPuszek } from './secretFixtures'
import { inspect, stepsBetween } from './worldRoutes'

test.use({ hasTouch: true, deviceScaleFactor: 2, viewport: { width: 844, height: 390 }, reducedMotion: 'reduce' })
const stars = (page: Page) => page.locator('.points strong')
const meter = (page: Page) => page.locator('.curiosity-status')
const orchard = originalQuests.filter(({ location }) => location === 'orchard')
const water = originalQuests.find(({ id }) => id === 'stream-water-shapes')!

async function capture(page: Page, info: TestInfo, name: string) {
  if (process.env.KICIMONDO_VISUAL_REVIEW === '1') await page.screenshot({ path: info.outputPath(`visual-${name}.png`), scale: 'css' })
}

async function start(page: Page, context: BrowserContext, save: Save) {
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
    await expectRoomReady(page)
  }
}

async function win(page: Page, context: BrowserContext, quest: Quest) {
  await inspect(page, quest.location, quest.interaction)
  await solveQuest(page, context, quest)
}

const position = (page: Page) => stage(page).evaluate(({ dataset }) => [Number(dataset.x), Number(dataset.y)])

function streamBeforeReturn() {
  let save = travel(selectPuszek(expeditionSave(70)), 'stream')
  const tasks = originalQuests.filter((quest) => quest.location === 'stream' && quest !== water)
  for (const quest of tasks.slice(0, 4)) {
    save = applyCommand(save, { type: 'complete', quest: quest.id, expectedCompanion: 'puszek' })!
  }
  return save
}

async function rejectWrite(page: Page, reason: 'quest' | 'step', value: string) {
  await page.evaluate(({ reason, value }) => {
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (data, key) {
      if (key === 'current' && (reason === 'quest' ? data.completed?.includes(value) : data.curiosity?.together?.step === 1))
        throw new DOMException('Full', 'QuotaExceededError')
      return put.call(this, data, key)
    }
    window.addEventListener('restore-persistence', () => { IDBObjectStore.prototype.put = put }, { once: true })
  }, { reason, value })
}
const restoreWrite = (page: Page) => page.evaluate(() => window.dispatchEvent(new Event('restore-persistence')))

test('earns five stars with a cat, resumes the decision offline, stays in place and rests at home', async ({ page, context }, info) => {
  test.setTimeout(75_000)
  await start(page, context, travel(expeditionSave(50), 'orchard'))
  await expect(meter(page)).toHaveAttribute('data-curiosity', '100')
  for (let index = 0; index < 5; index++) {
    await win(page, context, orchard[index])
    const charge = 80 - index * 20
    expect((await saveRecord(page)).curiosity.values.amber).toBe(charge)
    await expect(stars(page)).toHaveText(String(51 + index))
    if (charge === 20) {
      await expect(dialog(page)).toContainText(text.low)
      await capture(page, info, 'curiosity-low')
    } else await expect(dialog(page)).not.toContainText(text.low)
    await button(page, pl.continue).tap()
    if (charge) await expectRoomReady(page)
  }
  await expect(dialog(page)).toHaveAccessibleName(text.title)
  await expect(button(page, text.skip)).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(dialog(page)).toHaveAccessibleName(text.title)
  await button(page, pl.pause.menu).tap()
  await page.reload()
  await button(page, pl.continue).tap()
  await expect(dialog(page)).toHaveAccessibleName(text.title)
  await capture(page, info, 'curiosity-decision')
  const before = await position(page)
  await button(page, text.stay).tap()
  await expectRoomReady(page)
  expect(await position(page)).toEqual(before)
  await expect(button(page, text.skip)).toHaveCount(0)
  await expect(stage(page)).not.toHaveAttribute('data-companion')
  await win(page, context, orchard[5])
  expect((await saveRecord(page)).curiosity.values.amber).toBe(0)
  await button(page, pl.continue).tap()
  await expectRoomReady(page)
  await go(page, 'orchard', 'garden')
  await showCat(page, 'amber')
  await expect(dialog(page)).toContainText(text.value(0))
  await expect(button(page, pl.companions.take)).toHaveCount(0)
  const progress = await saveRecord(page)
  await restCat(page, 25)
  await capture(page, info, 'curiosity-rested')
  expect(await saveRecord(page)).toMatchObject({ rewards: progress.rewards, trust: progress.trust, training: progress.training })
  await button(page, pl.companions.take).tap()
  await expect(stage(page)).toHaveAttribute('data-companion', 'amber')
  await closeCat(page)
  await go(page, 'garden', 'orchard')
  await win(page, context, orchard[6])
  await expect(dialog(page)).toContainText(text.low)
  await expect(meter(page)).toHaveAttribute('data-curiosity', '5')
})

test('walks with Puszek from the east bank across the bridge, retries a step and resumes after reload', async ({ page, context }, info) => {
  test.setTimeout(100_000)
  const android = await mockAndroidBridge(page)
  const prepared = streamBeforeReturn()
  await start(page, context, prepared)
  await expect(meter(page)).toHaveAttribute('data-curiosity', '20')
  await win(page, context, water)
  expect((await position(page))[0]).toBeGreaterThan(320)
  await button(page, pl.continue).tap()
  await rejectWrite(page, 'step', 'clearing')
  await button(page, text.together).tap()
  await expect(stage(page)).toHaveAttribute('data-returning', 'puszek')
  await expect(stage(page)).not.toHaveAttribute('data-companion', 'puszek')
  await button(page, pl.pause.title).tap()
  await expect(dialog(page)).toHaveAccessibleName(pl.pause.title)
  const frozen = await position(page)
  await page.setViewportSize({ width: 390, height: 844 })
  expect(await position(page)).toEqual(frozen)
  await expect(page.getByText('Obróć ekran', { exact: true })).toHaveCount(0)
  await android('appStateChange', { isActive: false })
  await button(page, pl.pause.resume).tap()
  expect(await position(page)).toEqual(frozen)
  await page.setViewportSize({ width: 844, height: 390 })
  await android('appStateChange', { isActive: true })
  await button(page, pl.play.fullscreen).tap()
  await expect(button(page, text.skip)).toBeInViewport({ ratio: 1 })
  await page.waitForFunction(() => {
    const data = document.querySelector<HTMLElement>('.stage')?.dataset
    const x = Number(data?.x), y = Number(data?.y)
    return x >= 198 && x <= 254 && y >= 121 && y <= 161
  })
  await capture(page, info, 'curiosity-bridge-return')
  await expect(page.getByText(text.saveFailed, { exact: true })).toBeVisible()
  const stopped = await saveRecord(page)
  expect(stopped.curiosity.together?.step).toBe(0)
  expect(stopped.checkpoint.location).toBe('stream')
  await restoreWrite(page)
  await button(page, text.retry).tap()
  await expect(page.getByRole('heading', { name: pl.locations.clearing.title, exact: true })).toBeVisible()
  expect((await saveRecord(page)).curiosity.together?.step).toBe(1)
  await page.reload()
  await button(page, pl.continue).tap()
  await expect(button(page, text.skip)).toBeVisible()
  await expect(page.getByRole('heading', { name: pl.locations.living.title, exact: true })).toBeVisible({ timeout: 45_000 })
  expect((await saveRecord(page)).checkpoint).toEqual(pathBetween('stream', 'living', pointsOf(prepared))?.slice(-1)[0].target)
  await expect(stage(page)).toHaveAttribute('data-resident', 'puszek')
  await expect(stage(page)).not.toHaveAttribute('data-returning')
  await expect(button(page, text.skip)).toHaveCount(0)
})

test('skips only a chosen shared return and arrives at the same legal door', async ({ page, context }) => {
  const prepared = streamBeforeReturn()
  await start(page, context, prepared)
  await win(page, context, water)
  await button(page, pl.continue).tap()
  await expect(button(page, text.skip)).toHaveCount(0)
  await button(page, text.together).tap()
  await button(page, text.skip).tap()
  await expect(page.getByRole('heading', { name: pl.locations.living.title, exact: true })).toBeVisible()
  const save = await saveRecord(page)
  expect(save.checkpoint).toEqual(pathBetween('stream', 'living', pointsOf(prepared))?.slice(-1)[0].target)
  expect(save.curiosity.together).toBeNull()
  await expect(stage(page)).toHaveAttribute('data-resident', 'puszek')
})

test('fails an expedition write without a temporary star or curiosity charge and retries the quest', async ({ page, context }) => {
  const quest = orchard.find(({ id }) => id === 'orchard-apple-basket')!
  await start(page, context, travel(expeditionSave(50), 'orchard'))
  await inspect(page, 'orchard', quest.interaction)
  const challenge = challenges[quest.challenge]
  if (challenge.type !== 'MATH_CHOICE') throw new Error('Zadanie wymaga liczenia')
  await rejectWrite(page, 'quest', quest.id)
  const questions = mathQuestions(challenge)
  for (const [index, { answer }] of questions.entries()) {
    await dialog(page).getByRole('button', { name: String(answer), exact: true }).tap()
    if (index < questions.length - 1) await button(page, pl.math.next).tap()
  }
  await expect(dialog(page)).toContainText(text.questFailed)
  await expect(stars(page)).toHaveText('50')
  await expect(meter(page)).toHaveAttribute('data-curiosity', '100')
  expect((await saveRecord(page)).completed).not.toContain(quest.id)
  await restoreWrite(page)
  await button(page, text.retry).tap()
  await solveQuest(page, context, quest)
  await expect(stars(page)).toHaveText('51')
  await expect(meter(page)).toHaveAttribute('data-curiosity', '80')
})
