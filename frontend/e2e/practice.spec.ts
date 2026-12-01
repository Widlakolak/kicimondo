import { expect, test, type BrowserContext, type Locator, type Page, type TestInfo } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { handwriting } from '../src/content/handwriting'
import { challenges } from '../src/content/pack'
import { standalonePractice } from '../src/content/practice'
import { mathQuestions } from '../src/core/education'
import { newSave } from '../src/core/progress'
import { pl } from '../src/i18n/pl'
import { earn, travel } from './gardenFixtures'
import { buttonAlternative, enterRoom, portraitViewports, saveRecord, stage, walkToClothes, writeSave } from './roomHelpers'

const title = pl.practice.title
const board = (page: Page) => page.getByRole('img', { name: pl.trace.board })
const button = (container: Page | Locator, name: string) => container.getByRole('button', { name, exact: true })
const reward = (page: Page) => page.getByRole('dialog', { name: pl.questComplete, exact: true })
const landscapes = [[640, 360], [844, 390], [960, 600], [1920, 1200], [1920, 1080]] as const
const wideTraceFont = '.trace-dialog :is(button, h2, .trace-caption) { font-family: "DejaVu Sans Mono", monospace !important; }'

test.use({ hasTouch: true, viewport: { width: 640, height: 360 } })

async function capture(page: Page, info: TestInfo, name: string) {
  if (process.env.KICIMONDO_VISUAL_REVIEW === '1') {
    await page.screenshot({ path: info.outputPath('visual-' + name + '.png'), animations: 'disabled' })
  }
}

async function touchDevice(page: Page, context: BrowserContext) {
  const cdp = await context.newCDPSession(page)
  return {
    event: (type: 'touchStart' | 'touchMove' | 'touchCancel' | 'touchEnd', point?: {x: number; y: number}) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [point] : [] }),
    close: () => cdp.detach(),
  }
}

async function guidePoints(page: Page) {
  return board(page).locator('.trace-guide').evaluate((element) => {
    const line = element as unknown as SVGPolylineElement
    const matrix = line.getScreenCTM()!
    return Array.from({ length: line.points.numberOfItems }, (_, index) => {
      const point = line.points.getItem(index).matrixTransform(matrix)
      return { x: point.x, y: point.y }
    })
  })
}

async function completeDrawing(page: Page, device: Awaited<ReturnType<typeof touchDevice>>, count: number) {
  for (let stroke = 1; stroke <= count; stroke++) {
    await expect(board(page)).toHaveAttribute('data-stroke', String(stroke))
    const points = await guidePoints(page)
    await device.event('touchStart', points[0])
    for (const point of points.slice(1)) await device.event('touchMove', point)
    await device.event('touchEnd')
  }
  await expect(reward(page)).toBeVisible()
  await expect(reward(page).locator('.quest-reward, .unlocked')).toHaveCount(0)
}

async function openLibrary(page: Page) {
  await button(page, pl.practice.enter).tap()
  await expect(page.getByRole('dialog', { name: title })).toBeVisible()
}

async function chooseWriting(page: Page, item: typeof handwriting[number]) {
  const label = item.kind === 'patterns' ? item.label : item.kind === 'digits'
    ? pl.practice.digit(item.label) : pl.practice.letter(item.label)
  const level = button(page, pl.practice.levels[item.level])
  if (await level.isVisible()) await level.tap()
  if (!await button(page, label).isVisible()) await button(page, pl.practice.nextPage).tap()
  await button(page, label).tap()
  await expect(board(page)).toBeVisible()
}

async function expectTracingLayout(page: Page, width: number, height: number, horizontal: boolean) {
  const svg = board(page)
  await expect(svg).toBeInViewport({ ratio: 1 })
  const dimensions = (await svg.boundingBox())!
  expect(dimensions.width).toBeGreaterThanOrEqual(width * .70)
  expect(dimensions.height).toBeGreaterThanOrEqual(height * .65)

  // getScreenCTM includes the viewBox's aspect-ratio fit inside the SVG element.
  const drawing = await svg.evaluate((element) => {
    const svg = element as unknown as SVGSVGElement
    const matrix = svg.getScreenCTM()!
    return { width: svg.viewBox.baseVal.width * matrix.a, height: svg.viewBox.baseVal.height * matrix.d,
      scaleX: matrix.a, scaleY: matrix.d }
  })
  if (horizontal) expect(drawing.width).toBeGreaterThanOrEqual(width * .70)
  expect(drawing.height).toBeGreaterThanOrEqual(height * .65)
  expect(drawing.scaleX).toBeCloseTo(drawing.scaleY, 5)

  const controls = await page.locator('.trace-tools button').all()
  const rows = await Promise.all(controls.map(async (control) => {
    await expect(control).toBeInViewport({ ratio: 1 })
    const box = (await control.boundingBox())!
    expect(box.height).toBeGreaterThanOrEqual(48)
    expect(box.width).toBeGreaterThanOrEqual(48)
    return box.y
  }))
  expect(new Set(rows).size).toBe(1)
  expect(await page.locator('dialog[open]').evaluate((node) =>
    node.scrollHeight <= node.clientHeight + 1 && node.scrollWidth <= node.clientWidth + 1)).toBe(true)
  return dimensions
}

test('offers free practice before a profile and draws at every difficulty after offline reload', async ({ page, context }, info) => {
  await page.goto('/')
  await expect(page.getByText(pl.offline.ready, { exact: true })).toBeVisible()
  await context.setOffline(true)
  await page.reload()
  await openLibrary(page)
  await capture(page, info, 'kocie-zeszyty')
  await button(page, pl.practice.categories.completed).tap()
  await expect(page.getByText(pl.practice.completedEmpty)).toBeVisible()
  await button(page, pl.practice.back).tap()
  await button(page, pl.practice.categories.patterns).tap()
  const device = await touchDevice(page, context)
  for (const [id, screenshot] of [
    ['pattern-rail', 'easy-wide-board'], ['pattern-single-loop', 'medium-loop'], ['pattern-double-loops', 'hard-loops'],
  ]) {
    const item = handwriting.find((entry) => entry.id === id)!
    await chooseWriting(page, item)
    await capture(page, info, screenshot)
    await completeDrawing(page, device, 1)
    await button(reward(page), pl.practice.back).tap()
  }
  await device.close()
  await button(page, pl.practice.back).tap()
  await button(page, pl.practice.back).tap()
  await expect(page.getByLabel(pl.nickname)).toBeVisible()
  expect(await page.evaluate(async () => {
    const opened = indexedDB.open('kicimondo')
    const db = await new Promise<IDBDatabase>((resolve) => { opened.onsuccess = () => resolve(opened.result) })
    const request = db.transaction('saves').objectStore('saves').get('current')
    return await new Promise((resolve) => { request.onsuccess = () => { db.close(); resolve(request.result ?? null) } })
  })).toEqual(null)
})

test('traces all ten digits and eight manuscript capitals with real touch and ordered pen lifts', async ({ page, context }, info) => {
  test.setTimeout(120_000)
  await page.goto('/')
  await openLibrary(page)
  const device = await touchDevice(page, context)
  for (const kind of ['digits', 'letters'] as const) {
    await button(page, pl.practice.categories[kind]).tap()
    for (const item of handwriting.filter((entry) => entry.kind === kind)) {
      await chooseWriting(page, item)
      if (item.id === 'digit-8' || item.id === 'letter-e') await capture(page, info, item.id)
      await completeDrawing(page, device, item.guide.strokes.length)
      await button(reward(page), pl.practice.back).tap()
    }
    await button(page, pl.practice.back).tap()
  }
  await device.close()
})

test('recovers learning ink outside the SVG and clears every stroke only on a strict departure', async ({ page, context }, info) => {
  await page.goto('/')
  await openLibrary(page)
  await button(page, pl.practice.categories.patterns).tap()
  await chooseWriting(page, handwriting.find((entry) => entry.id === 'pattern-gentle-wave')!)
  const device = await touchDevice(page, context)
  const points = await guidePoints(page)
  const box = (await board(page).boundingBox())!
  await device.event('touchStart', points[0])
  for (const point of points.slice(1, 13)) await device.event('touchMove', point)
  await device.event('touchMove', { x: points[12].x, y: box.y - 5 })
  await expect(page.getByRole('status').filter({ hasText: pl.trace.offPath })).toBeVisible()
  const index = Number(await board(page).getAttribute('data-progress'))
  expect(index).toBeGreaterThan(0)
  const checkpoint = (await board(page).locator('.trace-checkpoint').boundingBox())!
  const center = { x: checkpoint.x + checkpoint.width / 2, y: checkpoint.y + checkpoint.height / 2 }
  await device.event('touchMove', center)
  await expect(page.getByText(pl.trace.offPath)).toHaveCount(0)
  for (const point of points.slice(13)) await device.event('touchMove', point)
  await device.event('touchEnd')
  await expect(reward(page)).toBeVisible()
  await button(reward(page), pl.practice.back).tap()
  await button(page, pl.practice.back).tap()
  await button(page, pl.practice.categories.letters).tap()
  await chooseWriting(page, handwriting.find((entry) => entry.id === 'letter-a')!)
  await button(page, pl.trace.strict).tap()

  const first = await guidePoints(page)
  await device.event('touchStart', first[0])
  for (const point of first.slice(1)) await device.event('touchMove', point)
  await device.event('touchEnd')
  await expect(board(page)).toHaveAttribute('data-stroke', '2')
  const second = await guidePoints(page)
  await device.event('touchStart', second[0])
  await device.event('touchCancel')
  await expect(board(page)).toHaveAttribute('data-stroke', '2')
  await device.event('touchStart', second[0])
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(board(page)).toBeInViewport({ ratio: 1 })
  await expect(board(page)).toHaveAttribute('data-stroke', '2')
  await expect(board(page).locator('.trace-done')).toHaveCount(1)
  await capture(page, info, 'letter-portrait')
  await device.event('touchCancel')
  await page.setViewportSize({ width: 640, height: 360 })
  await expect(board(page)).toHaveAttribute('data-stroke', '2')
  await page.addStyleTag({ content: wideTraceFont })
  const resized = await guidePoints(page)
  const resizedBox = (await board(page).boundingBox())!
  await device.event('touchStart', resized[0])
  await device.event('touchMove', { x: resized[0].x, y: resizedBox.y - 5 })
  await expect(page.getByText(pl.trace.retryPrompt, { exact: true })).toBeVisible()
  await expect(board(page)).toHaveAttribute('data-stroke', '1')
  await expect(board(page).locator('.trace-ink[d]')).toHaveCount(0)
  const restarted = await guidePoints(page)
  await device.event('touchMove', restarted[0])
  await expect(board(page)).toHaveAttribute('data-progress', '0')
  await device.event('touchEnd')
  await expectTracingLayout(page, 640, 360, false)
  await capture(page, info, 'strict-reset')
  await completeDrawing(page, device, 2)
  await device.close()
})

test('fits a usable portrait notebook guide and resumes a touch trace across resize', async ({ page, context }, info) => {
  await page.setViewportSize(portraitViewports[0])
  await page.goto('/')
  await openLibrary(page)
  await capture(page, info, 'notebook-portrait')
  await button(page, pl.practice.categories.patterns).tap()
  await chooseWriting(page, handwriting.find((entry) => entry.id === 'pattern-gentle-wave')!)
  for (const viewport of portraitViewports) {
    await page.setViewportSize(viewport)
    await expect(board(page)).toBeInViewport({ ratio: 1 })
    const guide = await board(page).evaluate((element) => {
      const svg = element as unknown as SVGSVGElement
      const matrix = svg.getScreenCTM()!
      const bounds = svg.viewBox.baseVal
      return { width: bounds.width * matrix.a, height: bounds.height * matrix.d, scaleX: matrix.a, scaleY: matrix.d }
    })
    expect(guide.width).toBeGreaterThan(viewport.width * .85)
    expect(guide.height).toBeGreaterThan(120)
    expect(guide.scaleX).toBeCloseTo(guide.scaleY, 5)
    for (const control of await page.locator('.trace-tools button').all()) {
      await expect(control).toBeInViewport({ ratio: 1 })
      const rect = (await control.boundingBox())!
      expect(rect.height).toBeGreaterThanOrEqual(48)
      expect(rect.width).toBeGreaterThanOrEqual(48)
    }
    expect(await page.locator('dialog[open]').evaluate((node) =>
      node.scrollHeight <= node.clientHeight + 1 && node.scrollWidth <= node.clientWidth + 1)).toBe(true)
    if (viewport.width === 360 || viewport.width === 1080) await capture(page, info, `trace-portrait-${viewport.width}x${viewport.height}`)
  }

  await page.setViewportSize(portraitViewports[1])
  const device = await touchDevice(page, context)
  const points = await guidePoints(page)
  const middle = Math.floor(points.length / 2)
  await device.event('touchStart', points[0])
  for (const point of points.slice(1, middle + 1)) await device.event('touchMove', point)
  const marker = board(page).locator('.trace-checkpoint')
  // Potwierdzenie CDP może wyprzedzić render ostatniej próbki w przeglądarce.
  await expect.poll(async () => {
    const box = await marker.boundingBox()
    return box ? Math.hypot(box.x + box.width / 2 - points[middle].x, box.y + box.height / 2 - points[middle].y) : Infinity
  }).toBeLessThan(3)
  const accepted = (await board(page).getAttribute('data-progress'))!

  await page.setViewportSize({ width: 844, height: 390 })
  await expectTracingLayout(page, 844, 390, true)
  await expect(board(page)).toHaveAttribute('data-progress', accepted)
  await device.event('touchCancel')
  await page.setViewportSize(portraitViewports[1])
  await expect(board(page)).toHaveAttribute('data-progress', accepted)
  const checkpoint = (await marker.boundingBox())!
  const resized = await guidePoints(page)
  await device.event('touchStart', { x: checkpoint.x + checkpoint.width / 2, y: checkpoint.y + checkpoint.height / 2 })
  for (const point of resized.slice(middle)) await device.event('touchMove', point)
  await device.event('touchEnd')
  await expect(reward(page)).toBeVisible()
  await expect(reward(page).locator('.quest-reward')).toHaveCount(0)
  await device.close()
})

test('fits a large board and accessible tools through the landscape matrix in the same fullscreen room', async ({ page }, info) => {
  await page.goto('/')
  await enterRoom(page)
  const canvas = await stage(page).locator('canvas').elementHandle()
  const windowSession = await page.context().newCDPSession(page)
  const expectNormalWindow = () => expect.poll(async () => {
    const { bounds } = await windowSession.send('Browser.getWindowForTarget')
    return bounds.windowState ?? 'normal'
  }).toBe('normal')

  async function openPattern() {
    await button(page, pl.pause.title).click()
    await openLibrary(page)
    await button(page, pl.practice.categories.patterns).tap()
    await chooseWriting(page, handwriting[0])
  }

  async function checkFonts(width: number, height: number, mode: 'normal' | 'fullscreen') {
    await expectTracingLayout(page, width, height, true)
    const style = await page.addStyleTag({ content: wideTraceFont })
    await expectTracingLayout(page, width, height, true)
    if (width === 640) await capture(page, info, mode + '-wide-640')
    await style.evaluate((node) => node.parentNode?.removeChild(node))
  }

  async function resumeRoom() {
    await page.keyboard.press('Escape')
    await expect(page.getByRole('heading', { name: pl.practice.categories.patterns })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('heading', { name: title })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog', { name: pl.pause.title, exact: true })).toBeVisible()
    expect(await canvas!.evaluate((node) => node === document.querySelector('.stage canvas'))).toBe(true)
    await button(page, pl.pause.resume).tap()
  }

  await openPattern()
  for (const [width, height] of landscapes) {
    await page.setViewportSize({ width, height })
    await checkFonts(width, height, 'normal')
  }
  await resumeRoom()

  for (const [width, height] of landscapes) {
    // Chromium rejects Browser.setWindowBounds while the browser window is fullscreen.
    await expectNormalWindow()
    await page.setViewportSize({ width, height })
    await button(page, pl.play.fullscreen).click()
    await expect.poll(() => page.evaluate(() => document.fullscreenElement?.matches('.room'))).toBe(true)
    const hide = button(page, pl.play.hideControls)
    if (await hide.isVisible()) await hide.tap()
    await expect(button(page, pl.play.showControls)).toBeVisible()
    await openPattern()
    await checkFonts(width, height, 'fullscreen')
    if (width === 1920 && height === 1080) await capture(page, info, 'full-screen-board')
    await resumeRoom()
    await expect(button(page, pl.play.showControls)).toBeVisible()
    await button(page, pl.play.exitFullscreen).tap()
    await expect(button(page, pl.play.fullscreen)).toBeVisible()
    await expect.poll(() => page.evaluate(() => document.fullscreenElement === null)).toBe(true)
  }
  await expectNormalWindow()
  await windowSession.detach()
})

test('keeps the compact drawing surface steady through Polish hints and feedback', async ({ page }, info) => {
  await page.goto('/')
  await enterRoom(page)
  await page.addStyleTag({ content: wideTraceFont })
  await walkToClothes(page)
  const before = await expectTracingLayout(page, 640, 360, false)
  await button(page, pl.trace.hint).tap()
  await expect(page.getByText(pl.challenges.clothesTrace.hint, { exact: true })).toBeVisible()
  expect(await expectTracingLayout(page, 640, 360, false)).toEqual(before)
  await capture(page, info, 'world-trace-hint-640')
  const points = await guidePoints(page)
  await page.mouse.move(points[0].x, points[0].y)
  await page.mouse.down()
  await page.mouse.move(before.x + before.width / 2, before.y - 2)
  await expect(page.getByText(pl.trace.offPath, { exact: true })).toBeVisible()
  expect(await expectTracingLayout(page, 640, 360, false)).toEqual(before)
  await page.mouse.up()
  await button(page, pl.cancel).tap()

  await button(page, pl.pause.title).click()
  await openLibrary(page)
  await button(page, pl.practice.categories.letters).tap()
  await chooseWriting(page, handwriting.find((item) => item.id === 'letter-e')!)
  await expect(page.getByText(pl.trace.stroke(1, 4))).toBeVisible()
  await button(page, pl.trace.hint).tap()
  await expect(page.getByText(pl.trace.demo, { exact: true })).toBeVisible()
  await expectTracingLayout(page, 640, 360, false)
  await capture(page, info, 'multistroke-hint-640')
})

test('a first reward can be repeated from success and the hidden task stays in the library', async ({ page }, info) => {
  await page.goto('/')
  await enterRoom(page)
  await walkToClothes(page)
  await buttonAlternative(page)
  await expect(reward(page)).toContainText('+1')
  const first = await saveRecord(page)
  expect(first.rewards).toHaveLength(1)
  await button(reward(page), pl.practice.againWorld).tap()
  await expect(board(page)).toBeVisible()
  await buttonAlternative(page)
  await expect(reward(page).locator('.quest-reward, .unlocked')).toHaveCount(0)
  await capture(page, info, 'replay-success')
  await button(reward(page), pl.practice.again).tap()
  await expect(board(page)).toHaveAttribute('data-progress', '0')
  await button(page, pl.cancel).tap()
  expect(await saveRecord(page)).toEqual(first)
  await page.reload()
  await openLibrary(page)
  await button(page, pl.practice.categories.completed).tap()
  await button(page, pl.challenges.clothesTrace.title).tap()
  await buttonAlternative(page)
  await expect(reward(page).locator('.quest-reward')).toHaveCount(0)
  expect(await saveRecord(page)).toEqual(first)
})

test('practices every challenge kind and a crafted object without changing an existing save', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel(pl.nickname).waitFor()
  const saved = travel(earn(newSave({ avatar: 'girl', nickname: 'Puch' }), ({ introduced }) => introduced <= 5), 'workshop')
  await writeSave(page, saved)
  await page.reload()
  await openLibrary(page)
  await button(page, pl.practice.categories.completed).tap()

  const openCompleted = async (label: string) => {
    while (!await button(page, label).isVisible()) {
      await expect(button(page, pl.practice.nextPage)).toBeEnabled()
      await button(page, pl.practice.nextPage).tap()
    }
    await button(page, label).tap()
  }
  await openCompleted(pl.challenges.waterMath.title)
  const numbers = mathQuestions(challenges['count-water-drops'])
  for (const [index, item] of numbers.entries()) {
    await button(page, String(item.answer)).tap()
    if (index < numbers.length - 1) await button(page, pl.math.next).tap()
  }
  await expect(reward(page).locator('.quest-reward')).toHaveCount(0)
  await button(reward(page), pl.practice.back).tap()

  await openCompleted(pl.challenges.bedMatch.title)
  for (const { word, picture } of challenges['prepare-cat-bed'].pairs) {
    await button(page, pl.match.words[word]).tap()
    await button(page, pl.match.pictures[picture]).tap()
  }
  await expect(reward(page)).toBeVisible()
  await button(reward(page), pl.practice.back).tap()

  const order = challenges['order-book-sizes']
  await openCompleted(pl.challenges[order.text].title)
  for (const id of order.order) await button(page, pl.sort.items[id]).tap()
  await expect(reward(page)).toBeVisible()
  await button(reward(page), pl.practice.back).tap()

  const build = challenges['build-felt-ball']
  await openCompleted(pl.challenges[build.text].title)
  const kit = mathQuestions(build)
  for (const [index, item] of kit.entries()) {
    await button(page, String(item.answer)).tap()
    if (index < kit.length - 1) await button(page, pl.math.next).tap()
  }
  await expect(reward(page)).toBeVisible()
  await expect(reward(page).locator('.quest-reward, .unlocked')).toHaveCount(0)
  expect(await saveRecord(page)).toEqual(saved)
})

test('keeps a local adult summary with a private export and a confirmed history reset', async ({ page }, info) => {
  await page.goto('/')
  await enterRoom(page)
  const saved = await saveRecord(page)
  await button(page, pl.pause.title).click()
  await openLibrary(page)
  await button(page, pl.practice.categories.numbers).tap()
  const item = standalonePractice.find(({ id }) => id === 'math-pencils')!
  await button(page, item.label).tap()
  if (item.origin !== 'bundled' || item.definition.type !== 'MATH_CHOICE') throw new Error('Missing bundled maths')
  const questions = mathQuestions(item.definition)
  await button(page, pl.trace.hint).tap()
  for (const [index, question] of questions.entries()) {
    await button(page, String(question.answer)).tap()
    if (index < questions.length - 1) await button(page, pl.math.next).tap()
  }
  await expect(reward(page)).toBeVisible()
  await button(reward(page), pl.practice.back).tap()
  await button(page, pl.practice.back).tap()
  await button(page, pl.practice.back).tap()
  await button(page, pl.pause.menu).tap()
  await page.reload()

  await page.getByText(pl.adult.title, { exact: true }).click()
  await button(page, pl.practice.summary).tap()
  const summary = page.getByRole('dialog', { name: pl.practice.summary })
  await expect(summary.getByRole('row', { name: /Liczenie/ })).toContainText('z podpowiedzią')
  await capture(page, info, 'parent-summary')
  const downloading = page.waitForEvent('download')
  await button(summary, pl.practice.export).tap()
  const download = await downloading
  expect(JSON.parse(await readFile(await download.path(), 'utf8'))).toEqual({
    version: 1, skills: { numbers: { count: 1, recent: [{ level: 'easy', method: 'activity', hint: true }] } },
  })
  await button(summary, pl.practice.clear).tap()
  await expect(summary.getByText(pl.practice.confirmClear)).toBeVisible()
  await button(summary, pl.cancel).tap()
  await expect(summary.getByRole('row', { name: /Liczenie/ })).toBeVisible()
  await button(summary, pl.practice.clear).tap()
  await button(summary, pl.practice.clear).tap()
  await expect(summary.getByText(pl.practice.summaryEmpty)).toBeVisible()
  expect(await saveRecord(page)).toEqual(saved)
})
