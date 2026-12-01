import { expect, type BrowserContext, type Page } from '@playwright/test'
import { challenges, type Challenge, type Quest, type TraceChallenge } from '../src/content/pack'
import { mathQuestions } from '../src/core/education'
import { pl } from '../src/i18n/pl'

const reward = (page: Page) => page.getByRole('dialog', { name: pl.questComplete })

async function followTrace(page: Page, context: BrowserContext, challenge: TraceChallenge) {
  const samples = await page.getByRole('img', { name: pl.trace.board }).evaluate((svg, path) => {
    const matrix = (svg as unknown as SVGSVGElement).getScreenCTM()!
    return path.map(({ x, y }) => {
      const screen = new DOMPoint(x * 100, y * 100).matrixTransform(matrix)
      return { x: screen.x, y: screen.y }
    })
  }, challenge.path)
  const device = await context.newCDPSession(page)
  await device.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [samples[0]] })
  for (const sample of samples.slice(1)) {
    await device.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [sample] })
  }
  await expect(reward(page)).toContainText('+1')
  await device.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await device.detach()
}

export async function solveQuest(page: Page, context: BrowserContext, quest: Quest) {
  const challenge: Challenge = challenges[quest.challenge]
  const dialog = page.getByRole('dialog', { name: pl.challenges[challenge.text].title })
  await expect(dialog).toBeVisible()
  const button = (name: string) => dialog.getByRole('button', { name, exact: true })
  switch (challenge.type) {
    case 'TRACE_PATH':
      if (quest.introduced >= 5) await followTrace(page, context, challenge)
      else {
        await button(pl.trace.alternative).click()
        for (let n = 1; n <= challenge.targets.length; n++) await button(pl.trace.target(n)).press('Enter')
      }
      break
    case 'MATH_CHOICE': {
      const questions = mathQuestions(challenge)
      for (const [index, { answer }] of questions.entries()) {
        await button(String(answer)).click()
        if (index < questions.length - 1) await button(pl.math.next).click()
      }
      break
    }
    case 'MATCH_PAIRS': {
      const match = pl.match
      const pictureCues = challenge.pairs.some(({ cue }) => !!cue)
      const input = dialog.getByRole('group', { name: pictureCues ? match.cueGroup : match.wordGroup, exact: true })
      const output = dialog.getByRole('group', { name: match.pictureGroup, exact: true })
      for (const { word, picture, cue } of challenge.pairs) {
        await input.getByRole('button', { name: cue ? match.pictures[cue] : match.words[word], exact: true }).click()
        await output.getByRole('button', { name: match.pictures[picture], exact: true }).click()
      }
      break
    }
    case 'SORT_ORDER':
      if (challenge.mode === 'sequence') {
        for (const id of challenge.order) await button(pl.sort.items[id]).press('Enter')
      } else {
        const items = dialog.getByRole('group', { name: pl.sort.choices, exact: true })
        const groups = dialog.getByRole('group', { name: pl.sort.destinations, exact: true })
        for (const { id } of challenge.items) {
          await items.getByRole('button', { name: pl.sort.items[id], exact: true }).click()
          await groups.getByRole('button', { name: pl.sort.groups[challenge.assignments[id]!], exact: true }).click()
        }
      }
  }
  await expect(reward(page)).toContainText('+1')
}
