import { expect, test, type BrowserContext, type Page, type TestInfo } from '@playwright/test'
import { challenges, quests, type LocationId, type Quest } from '../src/content/pack'
import { mockAndroidBridge } from './androidBridgeFixture'
import type { CatId } from '../src/content/catCatalog'
import { skills, type SkillId } from '../src/content/trainingCatalog'
import { mathQuestions } from '../src/core/education'
import { applyCommand, newSave, type Save } from '../src/core/progress'
import { pl } from '../src/i18n/pl'
import { trainingPl as text } from '../src/i18n/trainingPl'
import { earn, travel } from './gardenFixtures'
import { enterRoom, expectRoomReady, saveRecord, stage, worldClient, writeSave } from './roomHelpers'
import { inspect, maps, stepsBetween, tapVisible, walk } from './worldRoutes'

test.use({ hasTouch: true, deviceScaleFactor: 2, viewport: { width: 844, height: 390 }, reducedMotion: 'reduce' })

const dialog = (page: Page) => page.getByRole('dialog')
const action = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const card = (page: Page, skill: SkillId) => dialog(page).locator(`[data-skill="${skill}"]`)
const status = (page: Page, level: number) => page.locator('.player-level').getByText(text.level(level), { exact: true })
const seed = () => newSave({ avatar: 'girl', nickname: 'Listek' })
const resume = (page: Page) => action(page, pl.continue).tap()

async function capture(page: Page, info: TestInfo, name: string) {
  if (process.env.KICIMONDO_VISUAL_REVIEW === '1') {
    await page.screenshot({ path: info.outputPath(`visual-training-${name}.png`), scale: 'css' })
  }
}

async function navigate(page: Page, from: LocationId, to: LocationId, stars: number) {
  for (const edge of stepsBetween(from, to, stars)) {
    await inspect(page, edge.location, edge.interaction)
    await expect(page.getByRole('heading', { name: pl.locations[edge.target.location].title, exact: true })).toBeVisible()
    await expect(stage(page)).toHaveAttribute('data-x', String(maps[edge.target.location].spawns.get(edge.target.spawn)!.x))
  }
}

async function openCat(page: Page, cat: CatId, skills = true) {
  await action(page, pl.kicipedia.title).tap()
  await action(page, pl.cat.names[cat]).tap()
  if (skills) await action(page, text.skills).tap()
}

async function closeBook(page: Page) {
  while (await action(page, pl.kicipedia.back).isVisible()) await action(page, pl.kicipedia.back).tap()
  await action(page, pl.close).tap()
  await expectRoomReady(page)
}

async function useNumbers(page: Page, targets: number) {
  await action(page, pl.trace.alternative).tap()
  for (let step = 1; step <= targets; step++) await action(page, pl.trace.target(step)).press('Enter')
}

async function solveEarlyQuest(page: Page, quest: Quest) {
  const challenge = challenges[quest.challenge]
  await expect(dialog(page)).toBeVisible()
  if (challenge.type === 'TRACE_PATH') await useNumbers(page, challenge.targets.length)
  if (challenge.type === 'MATH_CHOICE') {
    const questions = mathQuestions(challenge)
    for (const [index, { answer }] of questions.entries()) {
      await action(page, String(answer)).tap()
      if (index < questions.length - 1) await action(page, pl.math.next).tap()
    }
  }
  if (challenge.type === 'MATCH_PAIRS') {
    for (const { word, picture } of challenge.pairs) {
      await dialog(page).getByRole('group', { name: pl.match.wordGroup, exact: true })
        .getByRole('button', { name: pl.match.words[word], exact: true }).tap()
      await dialog(page).getByRole('group', { name: pl.match.pictureGroup, exact: true })
        .getByRole('button', { name: pl.match.pictures[picture], exact: true }).tap()
    }
  }
  if (challenge.type === 'SORT_ORDER' && challenge.mode === 'sequence') {
    for (const id of challenge.order) await action(page, pl.sort.items[id]).press('Enter')
  }
  await expect(page.getByRole('dialog', { name: pl.questComplete })).toContainText('+1')
}

async function station(page: Page, skill: SkillId) {
  const { location, anchor, box } = skills[skill].station
  await walk(page, location, anchor)
  expect(await tapVisible(page, [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }])).toBe(true)
  await expect(dialog(page)).toContainText(text.names[skill])
}

async function draw(page: Page, context: BrowserContext, skill: SkillId, exercise: number, expected: string) {
  const path = skills[skill].exercises[exercise].guide.strokes[0]
  const samples = await page.getByRole('img', { name: pl.trace.board }).evaluate((svg, points) => {
    const matrix = (svg as unknown as SVGSVGElement).getScreenCTM()!
    return points.map(({ x, y }) => {
      const point = new DOMPoint(x * 100, y * 100).matrixTransform(matrix)
      return { x: point.x, y: point.y }
    })
  }, path)
  const device = await context.newCDPSession(page)
  await device.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [samples[0]] })
  for (const sample of samples.slice(1)) await device.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [sample] })
  await expect(dialog(page)).toContainText(expected)
  await device.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await device.detach()
}

async function startOffline(page: Page, context: BrowserContext, save: Save) {
  await page.goto('/')
  await expect(page.getByText(pl.offline.ready, { exact: true })).toBeVisible()
  await writeSave(page, save)
  await context.setOffline(true)
  await page.reload()
  await resume(page)
  await expect(stage(page)).toHaveAttribute('data-x', /\d+/)
}

test('requires a separate touch to start when the station opens under the finger', async ({ page, context }) => {
  await page.setViewportSize({ width: 640, height: 360 })
  const { location, anchor, box } = skills.jump.station
  const befriended = applyCommand(seed(), { type: 'pet', cat: 'amber' })!
  const ready = travel(earn(befriended, (quest) => quests.slice(0, 8).includes(quest)), location)
  const assigned = applyCommand(ready, { type: 'assign-training', location, cat: 'amber', skill: 'jump',
    expectedActive: null, expectedRevision: 0, confirmDismissal: false })!
  await startOffline(page, context, assigned)
  await expect(stage(page)).toHaveAttribute('data-training-cat', 'amber')
  await walk(page, location, anchor)
  await expect(stage(page)).not.toHaveAttribute('data-destination', 'walking')
  const point = await worldClient(page, { x: box.x + box.width / 2, y: box.y + box.height / 2 })
  const stationDialog = page.getByRole('dialog', { name: `${text.heading} · ${text.names.jump}` })
  const start = action(page, text.start)

  await page.keyboard.press('e')
  await expect(stationDialog).toBeVisible()
  const button = (await start.boundingBox())!
  await action(page, pl.close).press('Enter')
  await expectRoomReady(page)
  // Align Start with the original tap independently of the runner's fonts and dialog metrics.
  await page.addStyleTag({ content: `.gameplay dialog { transform: translate(
    ${point.x - button.x - button.width / 2}px, ${point.y - button.y - button.height / 2}px); }` })

  await page.touchscreen.tap(point.x, point.y)
  await expect(dialog(page)).toContainText(text.names.jump)
  await expect(stationDialog).toContainText(pl.cat.names.amber)
  await expect(stationDialog).toContainText(text.progress(0, 3))
  expect(await start.evaluate((node, at) => node.contains(document.elementFromPoint(at.x, at.y)), point)).toBe(true)
  const x = await stage(page).getAttribute('data-x')
  await page.keyboard.down('d')
  try {
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    await expect(stage(page)).toHaveAttribute('data-x', x!)
  } finally {
    await page.keyboard.up('d')
  }

  await page.touchscreen.tap(point.x, point.y)
  await expect(dialog(page)).toContainText(text.exercises['jump-01'])
  await action(page, pl.cancel).press('Enter')
  await expectRoomReady(page)

  await page.mouse.click(point.x, point.y)
  await expect(stationDialog).toBeVisible()
  await start.click()
  await expect(dialog(page)).toContainText(text.exercises['jump-01'])
  await action(page, pl.cancel).click()
  await expectRoomReady(page)

  await page.keyboard.press('e')
  await expect(stationDialog).toBeVisible()
  await action(page, text.cancel).press('Enter')
  await expectRoomReady(page)
  expect((await saveRecord(page)).training).toMatchObject({ assignments: [], evidence: [] })
})

test('earns level two in the adventure and trains Bursztynek with touch, numbered exercises and a later return', async ({ page, context }, info) => {
  test.setTimeout(150000)
  await page.setViewportSize({ width: 640, height: 360 })
  await page.goto('/')
  await expect(page.getByText(pl.offline.ready, { exact: true })).toBeVisible()
  await enterRoom(page)
  await context.setOffline(true)
  await expect(status(page, 1)).toBeVisible()
  await expect(page.locator('.player-level')).toContainText(text.nextLevel(8))
  await capture(page, info, 'level-1-640')
  await walk(page, 'bedroom', { x: 124, y: 171 })
  await expect(page.getByText(/Bursztynek jest gotowy/)).toBeVisible()
  await action(page, pl.interact).tap()
  await expect.poll(async () => (await saveRecord(page)).discovered).toContain('amber')

  let location: LocationId = 'bedroom'
  for (const [index, quest] of quests.slice(0, 8).entries()) {
    await navigate(page, location, quest.location, index)
    location = quest.location
    await inspect(page, location, quest.interaction)
    await solveEarlyQuest(page, quest)
    if (index === 7) {
      await expect(dialog(page)).toContainText(text.levelUp(2))
      await capture(page, info, 'level-up')
    } else await expect(dialog(page)).not.toContainText(text.levelUp(2))
    await resume(page)
    await expectRoomReady(page)
  }
  await expect(status(page, 2)).toBeVisible()
  const earned = await saveRecord(page)
  expect(earned.rewards).toHaveLength(8)
  await openCat(page, 'amber')
  await expect(card(page, 'purr')).toContainText(text.talent)
  await expect(card(page, 'purr')).toContainText(text.requiredLevel(4))
  await expect(card(page, 'swim').getByRole('button')).toHaveCount(0)
  await expect(card(page, 'jump')).toContainText(text.progress(0, 3))
  await expect(card(page, 'jump').getByRole('button', { name: text.send })).toBeInViewport({ ratio: 1 })
  await capture(page, info, 'skills-640')
  await card(page, 'jump').getByRole('button', { name: text.send }).tap()
  await expect(card(page, 'jump')).toContainText(text.occupied(pl.cat.names.amber))
  const first = (await saveRecord(page)).training.assignments[0]
  await closeBook(page)
  await navigate(page, location, 'playroom', 8)
  await expect(stage(page)).toHaveAttribute('data-training-cat', 'amber')
  await capture(page, info, 'jump-station')
  await station(page, 'jump')
  await action(page, text.start).tap()
  await expect(dialog(page)).toContainText(text.exercises['jump-01'])
  await capture(page, info, 'jump-exercise')

  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (value, key) {
      if (key === 'current' && value.training?.evidence.length) throw new DOMException('Full', 'QuotaExceededError')
      return put.call(this, value, key)
    }
    window.addEventListener('restore-persistence', () => { IDBObjectStore.prototype.put = put }, { once: true })
  })
  await useNumbers(page, 5)
  await expect(dialog(page)).toContainText(text.failed)
  expect((await saveRecord(page)).training.evidence).toEqual([])
  await page.evaluate(() => window.dispatchEvent(new Event('restore-persistence')))
  await action(page, text.start).tap()
  await draw(page, context, 'jump', 0, text.progress(1, 3))
  await capture(page, info, 'partial-progress')
  await action(page, pl.close).tap()
  await station(page, 'jump')
  await action(page, text.cancel).tap()
  await expectRoomReady(page)
  await expect(stage(page)).not.toHaveAttribute('data-training-cat', 'amber')
  await openCat(page, 'amber')
  await expect(card(page, 'jump')).toContainText(text.progress(1, 3))
  await card(page, 'jump').getByRole('button', { name: text.send }).tap()
  await expect(card(page, 'jump')).toContainText(text.occupied(pl.cat.names.amber))
  expect((await saveRecord(page)).training.assignments[0].token).toBeGreaterThan(first.token)
  await closeBook(page)
  await station(page, 'jump')
  await action(page, text.start).tap()
  await expect(dialog(page)).toContainText(text.exercises['jump-02'])
  await useNumbers(page, 5)
  await expect(dialog(page)).toContainText(text.progress(2, 3))
  await action(page, text.next).tap()
  await useNumbers(page, 5)
  await expect(dialog(page)).toContainText(text.learned(pl.cat.names.amber))
  await expect(dialog(page)).not.toContainText('+1')
  await capture(page, info, 'mastery')
  await action(page, pl.close).tap()
  await expect(stage(page)).not.toHaveAttribute('data-training-cat', 'amber')
  await openCat(page, 'amber')
  await expect(card(page, 'jump')).toContainText(text.mastered)
  await action(page, pl.kicipedia.back).tap()
  await action(page, pl.companions.take).tap()
  await expect(stage(page)).toHaveAttribute('data-companion', 'amber')
  await closeBook(page)
  const finished = await saveRecord(page)
  expect(finished.rewards).toEqual(earned.rewards)
  expect(finished.trust).toEqual(earned.trust)
  expect(finished.training.evidence.map(({ exercise }) => exercise)).toEqual(['jump-01', 'jump-02', 'jump-03'])
  await page.reload()
  await resume(page)
  await expect(status(page, 2)).toBeVisible()
  await expect(stage(page)).toHaveAttribute('data-companion', 'amber')
  await expect(page.getByText(text.levelUp(2))).toHaveCount(0)
})

test('hosts training at separate stations while a companion follows and confirms transferring the active cat', async ({ page, context }, info) => {
  test.setTimeout(150000)
  const dispatch = await mockAndroidBridge(page)
  // Use the original reward graph to unlock the late stations in this focused scenario.
  let save = earn(seed(), (quest) => quest.introduced <= 5 || quest.location === 'orchard' || quest.location === 'meadow')
  for (const cat of ['puszek', 'latka', 'migotka'] as const) {
    save = applyCommand(travel(save, 'garden'), { type: 'pet', cat })!
    save = applyCommand(save, { type: 'invite', location: 'garden', cat })!
  }
  save = applyCommand(travel(save, 'workshop'), { type: 'pet', cat: 'sparkle' })!
  save = applyCommand(travel(save, 'bedroom'), { type: 'pet', cat: 'amber' })!
  save = applyCommand(save, { type: 'select-companion', cat: 'amber', expected: null, location: 'bedroom' })!
  const count = save.rewards.length
  await startOffline(page, context, save)
  await expect(status(page, 5)).toBeVisible()
  for (const [cat, innate] of [['latka', 'climb'], ['migotka', 'jump'], ['puszek', 'swim']] as const) {
    await openCat(page, cat)
    await expect(card(page, innate)).toContainText(text.talent)
    await expect(card(page, innate)).toContainText(text.mastered)
    await expect(card(page, innate).getByRole('button')).toHaveCount(0)
    await closeBook(page)
  }
  await openCat(page, 'puszek')
  await card(page, 'purr').getByRole('button', { name: text.send }).tap()
  await expect(card(page, 'purr')).toContainText(text.occupied(pl.cat.names.puszek))
  await closeBook(page)
  await openCat(page, 'sparkle')
  await expect(card(page, 'purr')).toContainText(text.occupied(pl.cat.names.puszek))
  await expect(card(page, 'purr').getByRole('button')).toHaveCount(0)
  await capture(page, info, 'occupied')
  await card(page, 'swim').getByRole('button', { name: text.send }).tap()
  await expect(card(page, 'swim')).toContainText(text.occupied(pl.cat.names.sparkle))
  await closeBook(page)
  expect((await saveRecord(page)).training.assignments).toHaveLength(2)
  await expect(stage(page)).toHaveAttribute('data-companion', 'amber')
  await navigate(page, 'bedroom', 'living', count)
  await expect(stage(page)).toHaveAttribute('data-training-cat', 'puszek')
  await expect(stage(page)).not.toHaveAttribute('data-resident', 'puszek')
  await expect(stage(page)).toHaveAttribute('data-companion', 'amber')
  await capture(page, info, 'purr-station')
  await station(page, 'purr')
  await action(page, text.start).tap()
  await capture(page, info, 'purr-exercise')
  await draw(page, context, 'purr', 0, text.learned(pl.cat.names.puszek))
  await action(page, pl.close).tap()
  await expect(stage(page)).toHaveAttribute('data-resident', 'puszek')
  await expect(stage(page)).not.toHaveAttribute('data-training-cat', 'puszek')

  await navigate(page, 'living', 'bathroom', count)
  await expect(stage(page)).toHaveAttribute('data-training-cat', 'sparkle')
  await expect(stage(page)).toHaveAttribute('data-companion', 'amber')
  for (const [width, height] of [[640, 360], [844, 390], [960, 600], [1920, 1200], [1920, 1080]]) {
    await page.setViewportSize({ width, height })
    await expect(status(page, 5)).toBeInViewport()
    await expect(action(page, pl.interact)).toBeInViewport({ ratio: 1 })
    await expect(page.getByText(pl.companions.together(pl.cat.names.amber), { exact: true })).toBeInViewport({ ratio: 1 })
    await capture(page, info, `swim-station-${width}x${height}`)
  }
  await page.setViewportSize({ width: 844, height: 390 })
  await action(page, pl.play.fullscreen).tap()
  await expect(action(page, pl.play.exitFullscreen)).toBeVisible()
  await action(page, pl.play.hideControls).tap()
  await expect(action(page, pl.interact)).toHaveCount(0)
  await capture(page, info, 'swim-fullscreen')
  await station(page, 'swim')
  await action(page, text.start).tap()
  await capture(page, info, 'swim-exercise')
  await useNumbers(page, 5)
  await expect(dialog(page)).toContainText(text.progress(1, 3))
  await action(page, pl.close).tap()
  await action(page, pl.play.exitFullscreen).tap()
  await expect(action(page, pl.play.fullscreen)).toBeVisible()
  await page.reload()
  await resume(page)
  await expect(stage(page)).toHaveAttribute('data-training-cat', 'sparkle')
  await expect(stage(page)).toHaveAttribute('data-companion', 'amber')
  await station(page, 'swim')
  await expect(dialog(page)).toContainText(text.progress(1, 3))
  await action(page, pl.close).tap()

  await openCat(page, 'amber')
  await card(page, 'climb').getByRole('button', { name: text.send }).tap()
  await expect(dialog(page)).toContainText(text.confirm(pl.cat.names.amber))
  await action(page, text.keep).tap()
  await expect(stage(page)).toHaveAttribute('data-companion', 'amber')
  await card(page, 'climb').getByRole('button', { name: text.send }).tap()
  await action(page, text.send).tap()
  await expect(card(page, 'climb')).toContainText(text.occupied(pl.cat.names.amber))
  await expect(stage(page)).not.toHaveAttribute('data-companion', 'amber')
  await closeBook(page)
  await navigate(page, 'bathroom', 'garden', count)
  await expect(stage(page)).toHaveAttribute('data-training-cat', 'amber')
  await capture(page, info, 'climb-station')
  await station(page, 'climb')
  await action(page, text.start).tap()
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.getByText(pl.play.rotate, { exact: true })).toBeVisible()
  expect((await saveRecord(page)).training.evidence).toHaveLength(2)
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(page.getByRole('img', { name: pl.trace.board })).toBeVisible()
  await capture(page, info, 'climb-exercise')
  await action(page, pl.trace.alternative).tap()
  await dispatch('pause')
  await expect(action(page, pl.trace.target(1))).toBeDisabled()
  expect((await saveRecord(page)).training.evidence).toHaveLength(2)
  await dispatch('appStateChange', { isActive: true })
  await expect(action(page, pl.trace.target(1))).toBeEnabled()
  await action(page, pl.trace.tracing).tap()
  await draw(page, context, 'climb', 0, text.learned(pl.cat.names.amber))
  expect((await saveRecord(page)).rewards).toHaveLength(count)
})

test('explains the missing garden post and blocks an uninvited cat from training', async ({ page, context }, info) => {
  let save = earn(seed(), (quest) => quest.introduced <= 4 && quest.id !== 'garden-restore-scratching-post')
  save = applyCommand(travel(save, 'garden'), { type: 'pet', cat: 'puszek' })!
  save = applyCommand(travel(save, 'bedroom'), { type: 'pet', cat: 'amber' })!
  await startOffline(page, context, save)
  await action(page, pl.kicipedia.title).tap()
  await expect(dialog(page).locator('.unknown-cat')).toHaveCount(4)
  await expect(action(page, text.skills)).toHaveCount(0)
  await closeBook(page)
  await openCat(page, 'amber')
  await expect(card(page, 'climb')).toContainText(text.restore)
  await expect(card(page, 'climb').getByRole('button')).toHaveCount(0)
  await capture(page, info, 'climb-locked')
  await closeBook(page)
  await openCat(page, 'puszek')
  await expect(dialog(page)).toContainText(text.notReady)
  await expect(dialog(page).getByRole('button', { name: text.send })).toHaveCount(0)
})
