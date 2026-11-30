import { expect, test } from '@playwright/test'
import { challenges } from '../src/content/pack'
import { newSave } from '../src/core/progress'
import { pl } from '../src/i18n/pl'
import { earn, travel } from './gardenFixtures'
import { enterRoom, expectRoomReady, saveRecord, stage } from './roomHelpers'

test.use({ hasTouch: true, viewport: { width: 640, height: 360 } })

test('replays a finished meadow trace offline and returns to the same world', async ({ page, context }, info) => {
  await page.goto('/')
  await expect(page.getByText(pl.offline.ready, { exact: true })).toBeVisible()
  await enterRoom(page)
  const saved = travel(earn(newSave({ avatar: 'girl', nickname: 'Listek' }), ({ introduced, id }) =>
    introduced <= 5 || id === 'meadow-wind-waves'), 'meadow')
  await page.evaluate((save) => new Promise<void>((resolve, reject) => {
    const open = indexedDB.open('kicimondo')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      const tx = db.transaction('saves', 'readwrite')
      tx.objectStore('saves').put(save, 'current')
      tx.oncomplete = () => { db.close(); resolve() }
      tx.onabort = () => { db.close(); reject(tx.error) }
    }
  }), saved)
  await context.setOffline(true)
  await page.reload()
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button(pl.continue).tap()
  await expectRoomReady(page)
  const canvas = await stage(page).locator('canvas').elementHandle()
  await expect(stage(page)).not.toHaveAttribute('data-quests', /meadow-wind-waves/)
  await button(pl.pause.title).tap()
  await button(pl.practice.enter).tap()
  await button(pl.practice.categories.completed).tap()
  const trace = challenges['meadow-wind-waves']
  const activity = button(pl.challenges[trace.text].title)
  while (!await activity.isVisible()) {
    await expect(button(pl.practice.nextPage)).toBeEnabled()
    await button(pl.practice.nextPage).tap()
  }
  await activity.tap()
  const board = page.getByRole('img', { name: pl.trace.board })
  const area = await board.boundingBox()
  expect(area!.width).toBeGreaterThanOrEqual(640 * .7)
  expect(area!.height).toBeGreaterThanOrEqual(360 * .65)
  const effectiveWidth = await board.evaluate((element, width) => {
    const matrix = (element as unknown as SVGSVGElement).getScreenCTM()!
    return width * 100 * matrix.a
  }, trace.width!)
  expect(effectiveWidth).toBeGreaterThan(480)
  await expect(button(pl.trace.learn)).toHaveAttribute('aria-pressed', 'true')
  if (process.env.KICIMONDO_VISUAL_REVIEW === '1') {
    await page.screenshot({ path: info.outputPath('visual-meadow-notebook-640.png') })
  }
  await button(pl.trace.alternative).tap()
  for (let index = 1; index <= trace.targets.length; index++) {
    await button(pl.trace.target(index)).press('Enter')
  }
  const success = page.getByRole('dialog', { name: pl.questComplete })
  await expect(success).toBeVisible()
  await expect(success.locator('.quest-reward, .unlocked')).toHaveCount(0)
  if (process.env.KICIMONDO_VISUAL_REVIEW === '1') {
    await page.screenshot({ path: info.outputPath('visual-meadow-replay-640.png') })
  }
  for (let screen = 0; screen < 3; screen++) await button(pl.practice.back).tap()
  await button(pl.pause.resume).tap()
  await expectRoomReady(page)
  expect(await canvas!.evaluate((node) => node === document.querySelector('.stage canvas'))).toBe(true)
  expect(await saveRecord(page)).toEqual(saved)
})
