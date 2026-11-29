import { expect, test, type Page, type TestInfo } from '@playwright/test'
import { newSave } from '../src/core/progress'
import type { Point } from '../src/core/room'
import { pl } from '../src/i18n/pl'
import { earn, travel } from './gardenFixtures'
import { stage, worldClient, writeSave } from './roomHelpers'

const compact = { width: 640, height: 360 }

async function capture(page: Page, info: TestInfo, name: string) {
  if (process.env.KICIMONDO_VISUAL_REVIEW === '1') {
    await page.screenshot({ path: info.outputPath(`visual-${name}.png`), animations: 'disabled' })
  }
}

async function tapWorld(page: Page, point: Point) {
  const { x, y } = await worldClient(page, point)
  await page.touchscreen.tap(x, y)
}

test.use({ viewport: compact, hasTouch: true, reducedMotion: 'reduce' })

test('keeps the felt-basket route through a late canvas resize', async ({ page }, info) => {
  await page.addInitScript(() => {
    const Observer = window.ResizeObserver
    window.ResizeObserver = class extends Observer {
      constructor(callback: ResizeObserverCallback) {
        super((entries, observer) => {
          const room = entries.find(({ target }) => target.classList.contains('stage'))?.target
          if (room && document.documentElement.hasAttribute('data-defer-resize')) {
            room.setAttribute('data-resize-deferred', '')
            window.addEventListener('apply-stage-resize', () => callback(entries, observer), { once: true })
          } else callback(entries, observer)
        })
      }
    }
  })
  const beforeBasement = earn(newSave({ avatar: 'girl', nickname: 'Żółwik' }), (quest) =>
    quest.introduced < 5 || (quest.introduced === 5 &&
      ['bedroom', 'study', 'bathroom', 'playroom', 'kitchen'].includes(quest.location)))
  const save = earn(travel(beforeBasement, 'basement'), ({ interaction }) => interaction === 'cardboard-crate')

  await page.goto('/')
  await page.getByLabel(pl.nickname, { exact: true }).waitFor()
  await writeSave(page, save)
  await page.reload()
  await page.getByRole('button', { name: pl.continue, exact: true }).click()
  await expect(stage(page)).toHaveAttribute('data-camera-x', /\d/)
  await tapWorld(page, { x: 141, y: 91 })
  await expect(stage(page)).toHaveAttribute('data-x', '141')
  await expect(stage(page)).not.toHaveAttribute('data-destination', 'walking')

  await page.locator('html').evaluate((node) => node.setAttribute('data-defer-resize', ''))
  await page.setViewportSize({ width: 960, height: 600 })
  await expect(stage(page)).toHaveAttribute('data-resize-deferred', '')
  // Keep the resized CSS surface and the old camera until a touch has started a world-space route.
  await tapWorld(page, { x: 239, y: 63 })
  await expect(stage(page)).toHaveAttribute('data-destination', 'walking')
  await page.evaluate(() => {
    document.documentElement.removeAttribute('data-defer-resize')
    window.dispatchEvent(new Event('apply-stage-resize'))
  })

  await expect(stage(page)).toHaveAttribute('data-x', '239')
  await expect(stage(page)).toHaveAttribute('data-y', '92')
  await expect(stage(page)).not.toHaveAttribute('data-destination', 'walking')
  await capture(page, info, 'felt-basket-path')
  await tapWorld(page, { x: 239, y: 63 })
  await expect(page.getByRole('dialog', { name: 'Filc w koszyku' })).toBeVisible()
})
