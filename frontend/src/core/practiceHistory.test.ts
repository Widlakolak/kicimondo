import { expect, it } from 'vitest'
import { completedPractice, standalonePractice, validatePractice } from '../content/practice'
import { suggestedLevel } from './practiceHistory'

it('keeps standalone activities separate and exposes only completed world IDs', () => {
  expect(() => validatePractice()).not.toThrow()
  expect(standalonePractice.filter(({ skill }) => skill === 'numbers')).toHaveLength(6)
  expect(standalonePractice.every(({ origin }) => origin !== 'quest')).toBe(true)
  expect(completedPractice([])).toEqual([])
  expect(completedPractice(['bedroom-clean-clothes', 'not-a-quest'])).toMatchObject([
    { origin: 'quest', id: 'bedroom-clean-clothes', challenge: 'clothes-to-basket' },
  ])
})

it('suggests levels with recent completions and hints, leaving alternatives separate', () => {
  const result = { level: 'medium', method: 'drawing', hint: false } as const
  const available = ['easy', 'medium', 'hard'] as const
  expect(suggestedLevel({ count: 3, recent: [result, result, result] }, available)).toBe('hard')
  expect(suggestedLevel({ count: 3, recent: [{ ...result, method: 'sequence' }, result, result] }, available)).toBe('medium')
  const hinted = { ...result, hint: true }
  expect(suggestedLevel({ count: 2, recent: [hinted, hinted] }, available)).toBe('easy')
})
