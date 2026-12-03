import { expect, type Page } from '@playwright/test'
import type { CatId } from '../src/content/catCatalog'
import { curiosityPl } from '../src/i18n/curiosityPl'
import { pl } from '../src/i18n/pl'
import { expectRoomReady } from './roomHelpers'

export const gameButton = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
export const gameDialog = (page: Page) => page.getByRole('dialog')

export async function showCat(page: Page, cat: CatId) {
  await gameButton(page, pl.kicipedia.title).tap()
  await gameDialog(page).getByRole('button', { name: pl.cat.names[cat], exact: true }).tap()
}

export async function closeCat(page: Page) {
  await gameDialog(page).getByRole('button', { name: pl.kicipedia.back, exact: true }).tap()
  await gameDialog(page).getByRole('button', { name: pl.close, exact: true }).tap()
  await expectRoomReady(page)
}

export async function restCat(page: Page, value: number) {
  await gameButton(page, curiosityPl.rest).tap()
  await gameButton(page, pl.trace.alternative).tap()
  for (let index = 1; index <= 5; index++) await gameButton(page, pl.trace.target(index)).tap()
  await expect(gameDialog(page)).toHaveAccessibleName(pl.kicipedia.title)
  await expect(gameDialog(page)).toContainText(curiosityPl.restored)
  await expect(gameDialog(page)).toContainText(curiosityPl.value(value))
}
