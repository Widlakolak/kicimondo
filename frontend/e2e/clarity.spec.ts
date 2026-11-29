import { expect, test, type Page, type TestInfo } from '@playwright/test'
import { newSave } from '../src/core/progress'
import type { Point } from '../src/core/room'
import { pl } from '../src/i18n/pl'
import { earn, travel } from './gardenFixtures'
import { buttonAlternative, enterRoom, expectRoomReady, pixelAt, stage, worldClient, writeSave } from './roomHelpers'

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

test('draws a paw and a localized accent only while the task is unfinished', async ({ page }, info) => {
  await page.goto('/')
  await enterRoom(page)
  const cream = [255, 232, 173, 255]
  const toe = () => pixelAt(page, 184, 131)
  const gap = () => pixelAt(page, 187, 131)
  const pad = () => pixelAt(page, 187, 137)
  const corner = () => pixelAt(page, 171, 141)
  const accent = () => pixelAt(page, 174, 143)
  await expect.poll(toe).toEqual(cream)
  expect(await gap()).toEqual([64, 48, 65, 255])
  expect(await pad()).toEqual(cream)
  expect(await corner()).toEqual(cream)
  await capture(page, info, 'bedroom-paws')

  const withoutAccent = await accent()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect.poll(accent).not.toEqual(withoutAccent)
  expect(await corner()).toEqual(cream)
  expect(await toe()).toEqual(cream)
  if (process.env.KICIMONDO_VISUAL_REVIEW === '1') {
    const point = await worldClient(page, { x: 186, y: 148 })
    await page.screenshot({ path: info.outputPath('visual-highlight-close-up.png'),
      clip: { x: Math.round(point.x) - 36, y: Math.round(point.y) - 48, width: 72, height: 88 } })
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(accent).toEqual(withoutAccent)

  const paw = { x: 187, y: 135 }
  await tapWorld(page, paw)
  await expect(stage(page)).toHaveAttribute('data-y', '154')
  await tapWorld(page, paw)
  await expect(page.getByRole('dialog', { name: 'Rozrzucone ubrania' })).toBeVisible()
  await buttonAlternative(page)
  await page.getByRole('button', { name: pl.continue, exact: true }).click()
  await expectRoomReady(page)
  await expect(stage(page)).not.toHaveAttribute('data-quests', /scattered-clothes/)
  await expect.poll(toe).not.toEqual(cream)
  expect(await corner()).not.toEqual(cream)
  await expect(page.getByRole('group', { name: pl.pointsLabel })).toHaveText('★ 1')
})

test('plays the bundled loop offline after a trusted gesture and remembers the pause setting', async ({ page, context }, info) => {
  const player = page.locator('audio')
  const playing = () => player.evaluate((audio: HTMLAudioElement) => !audio.paused && audio.currentTime > 0)
  const expectPaused = () => expect(player).toHaveJSProperty('paused', true)
  const music = page.getByRole('button', { name: pl.music.title, exact: true })
  const pause = () => page.getByRole('button', { name: pl.pause.title, exact: true }).tap()
  const resume = page.getByRole('button', { name: pl.continue, exact: true })
  await page.goto('/')
  await expect(page.getByText(pl.offline.ready, { exact: true })).toBeVisible()
  await context.setOffline(true)
  await enterRoom(page)
  await expectPaused()
  await pause()
  await expect(music).toHaveAttribute('aria-pressed', 'false')
  await music.evaluate((node: HTMLButtonElement) => node.click())
  await expect(music).toHaveAttribute('aria-pressed', 'false')
  await expectPaused()

  await music.tap()
  await expect(music).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(playing).toBe(true)
  await expect(player).toHaveJSProperty('loop', true)
  expect(await player.evaluate((audio: HTMLAudioElement) => audio.duration)).toBeLessThan(20)
  await capture(page, info, 'pause-music')

  await page.reload()
  await expect(resume).toBeVisible()
  await expectPaused()
  await resume.evaluate((node: HTMLButtonElement) => node.click())
  await expect(page.getByRole('heading', { name: pl.locations.bedroom.title })).toBeVisible()
  await expectPaused()

  await page.reload()
  await resume.tap()
  await expect.poll(playing).toBe(true)
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
  await expectPaused()
  await page.evaluate(() => window.dispatchEvent(new Event('pageshow')))
  await expect.poll(playing).toBe(true)
  await pause()
  await expect(music).toHaveAttribute('aria-pressed', 'true')
  await music.press('Enter')
  await expect(music).toHaveAttribute('aria-pressed', 'false')
  await expectPaused()

  await page.reload()
  await resume.tap()
  await pause()
  await expect(music).toHaveAttribute('aria-pressed', 'false')
  await expectPaused()
})

test.describe('integer canvas scaling', () => {
  test.use({ deviceScaleFactor: 1.25 })

  test('keeps square physical pixels on tablet, laptop and fullscreen', async ({ page }, info) => {
    await page.goto('/')
    await enterRoom(page)
    const canvas = stage(page).locator('canvas')
    const sharp = () => canvas.evaluate((element: HTMLCanvasElement) => {
      const box = element.getBoundingClientRect()
      const parent = element.parentElement!.getBoundingClientRect()
      const ratio = window.devicePixelRatio
      const pixelScale = Math.round(box.width * ratio / element.width)
      return Math.abs(box.width * ratio - element.width * pixelScale) < .05 &&
        Math.abs(box.height * ratio - element.height * pixelScale) < .05 &&
        Math.abs(box.x * ratio - Math.round(box.x * ratio)) < .05 &&
        Math.abs(box.y * ratio - Math.round(box.y * ratio)) < .05 &&
        (parent.width - box.width) * ratio <= pixelScale + 1 &&
        (parent.height - box.height) * ratio <= pixelScale + 1
    })
    const original = await canvas.elementHandle()
    for (const viewport of [compact, { width: 844, height: 390 }, { width: 1280, height: 720 },
      { width: 1920, height: 1080 }]) {
      await page.setViewportSize(viewport)
      await expect.poll(sharp).toBe(true)
      await expect(page.getByRole('button', { name: pl.interact })).toBeInViewport({ ratio: 1 })
      if (viewport.width === 1280) {
        const cream = [255, 232, 173, 255]
        // The desk paw fits at the right edge. The next offscreen task is below it.
        await expect.poll(() => pixelAt(page, 253, 18)).toEqual(cream)
        expect(await pixelAt(page, 247, 25)).not.toEqual(cream)
      }
      await capture(page, info, `crisp-${viewport.width}x${viewport.height}`)
    }
    await page.getByRole('button', { name: pl.play.fullscreen, exact: true }).click()
    await expect(page.getByRole('button', { name: pl.play.exitFullscreen })).toBeVisible()
    await page.getByRole('button', { name: pl.play.hideControls }).tap()
    await expect(page.getByRole('group', { name: pl.controls })).toHaveCount(0)
    await expect.poll(sharp).toBe(true)
    expect(await original!.evaluate((element) => element === document.querySelector('.stage canvas'))).toBe(true)
    await capture(page, info, 'fullscreen-hud')
    await page.getByRole('button', { name: pl.play.showControls }).tap()
    await expect(page.getByRole('group', { name: pl.controls })).toBeVisible()
    await page.getByRole('button', { name: pl.play.exitFullscreen }).tap()
    await expect(page.getByRole('button', { name: pl.play.fullscreen, exact: true })).toBeVisible()
  })
})
