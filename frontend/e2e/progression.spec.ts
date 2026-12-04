import { expect, test, type Page } from '@playwright/test'
import { originalQuests, type LocationId } from '../src/content/pack'
import { newSave } from '../src/core/progress'
import { pl } from '../src/i18n/pl'
import { earn, travel } from './gardenFixtures'
import { solveQuest } from './questActivity'
import { expectRoomReady, pixelAt, saveRecord, stage, writeSave } from './roomHelpers'
import { inspect, stepsBetween, walk, maps } from './worldRoutes'

test.use({ hasTouch: true, viewport: { width: 844, height: 390 }, reducedMotion: 'reduce' })
const dialog = (page: Page) => page.getByRole('dialog')
const stars = (page: Page) => page.locator('.points strong')

async function go(page: Page, from: LocationId, to: LocationId) {
  for (const edge of stepsBetween(from, to, Number(await stars(page).textContent()))) {
    await inspect(page, edge.location, edge.interaction)
    await expect(page.getByRole('heading', { name: pl.locations[edge.target.location].title, exact: true })).toBeVisible()
    await expectRoomReady(page)
  }
}

async function close(page: Page) {
  await dialog(page).getByRole('button', { name: /^(Zamknij|Wróć do gry)$/ }).tap()
  await expectRoomReady(page)
}

for (const { from, gate, to, threshold } of [
  { from: 'hall', gate: 'basement-stairs', to: 'basement', threshold: 32 },
  { from: 'garden', gate: 'orchard-gate', to: 'orchard', threshold: 40 },
  { from: 'meadow', gate: 'forest-gate', to: 'forest-trail', threshold: 64 },
] as const) {
  test(`opens ${gate} after the missing star and traverses the return route`, async ({ page, context }) => {
    const win = gate === 'orchard-gate' ? originalQuests.find(({ interaction }) => interaction === 'seed-tray')! :
      originalQuests[threshold - 1]
    const ready = earn(newSave({ avatar: 'girl', nickname: 'Listek' }),
      (quest) => originalQuests.indexOf(quest) < threshold && quest !== win)
    await page.goto('/')
    await expect(page.getByText(pl.offline.ready, { exact: true })).toBeVisible()
    await writeSave(page, travel(ready, from))
    await context.setOffline(true)
    await page.reload()
    await page.getByRole('button', { name: pl.continue, exact: true }).tap()
    await expectRoomReady(page)
    await expect(stars(page)).toHaveText(String(threshold - 1))
    await inspect(page, from, gate)
    await expect(dialog(page)).toContainText(pl.play.missing(1))
    await close(page)
    await go(page, from, win.location)
    await inspect(page, win.location, win.interaction)
    await solveQuest(page, context, win)
    await expect(stars(page)).toHaveText(String(threshold))
    await expect(dialog(page)).toContainText(pl.play.unlocked[to])
    await close(page)
    await go(page, win.location, to)
    await go(page, to, from)
    expect((await saveRecord(page)).rewards.filter(({ id }) => id === win.reward.id)).toHaveLength(1)
  })
}

test('finds a missing kit by its marker, builds with it and retains the result offline', async ({ page, context }) => {
  const ready = earn(newSave({ avatar: 'girl', nickname: 'Listek' }), (quest) => originalQuests.indexOf(quest) < 32)
  const material = originalQuests.find(({ interaction }) => interaction === 'cardboard-crate')!
  const recipe = originalQuests.find(({ interaction }) => interaction === 'cardboard-hideout')!
  await page.goto('/')
  await expect(page.getByText(pl.offline.ready, { exact: true })).toBeVisible()
  await writeSave(page, travel(ready, 'workshop'))
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('button', { name: pl.continue, exact: true }).tap()
  await expectRoomReady(page)
  await inspect(page, 'workshop', recipe.interaction, true)
  await expect(dialog(page).locator('[data-kit-status="waiting"]')).toBeVisible()
  await expect(dialog(page).getByRole('button', { name: pl.crafting.build, exact: true })).toHaveCount(0)
  await dialog(page).getByRole('button', { name: pl.crafting.find, exact: true }).tap()
  await expectRoomReady(page)
  await expect(stage(page)).toHaveAttribute('data-exit', 'corridor-door')
  await go(page, 'workshop', 'basement')
  await expect(stage(page)).toHaveAttribute('data-goal', material.interaction)
  await inspect(page, 'basement', material.interaction)
  await solveQuest(page, context, material)
  await expect(stars(page)).toHaveText('33')
  await close(page)
  await go(page, 'basement', 'workshop')
  await walk(page, 'workshop', maps.workshop.anchors.find(({ id }) => id === recipe.interaction)!, recipe.interaction)
  const before = await pixelAt(page, 72, 69)
  await inspect(page, 'workshop', recipe.interaction)
  await expect(dialog(page).locator('[data-kit-status="available"]')).toBeVisible()
  await dialog(page).getByRole('button', { name: pl.crafting.build, exact: true }).tap()
  await solveQuest(page, context, recipe)
  await expect(stars(page)).toHaveText('34')
  await close(page)
  expect(await pixelAt(page, 72, 69)).not.toEqual(before)
  const earned = (await saveRecord(page)).rewards
  await page.reload()
  await page.getByRole('button', { name: pl.continue, exact: true }).tap()
  await expectRoomReady(page)
  await inspect(page, 'workshop', recipe.interaction)
  await expect(dialog(page).locator('[data-kit-status="built"]')).toBeVisible()
  expect((await saveRecord(page)).rewards).toEqual(earned)
})
