import { handwriting, type Handwriting, type Level } from './handwriting.ts'
import { challenges, quests, type Challenge, type MatchChallenge, type MathChallenge, type SortChallenge } from './pack.ts'
import { mathQuestions } from '../core/education.ts'
import { pl } from '../i18n/pl.ts'

export const practiceSkills = ['patterns', 'digits', 'letters', 'numbers', 'matching', 'ordering'] as const
export type PracticeSkill = (typeof practiceSkills)[number]
export type PracticeCategory = PracticeSkill | 'completed'
export type PracticeItem = {
  id: string
  label: string
  skill: PracticeSkill
  level: Level
} & (
  | { origin: 'handwriting'; exercise: Handwriting }
  | { origin: 'bundled'; definition: MathChallenge | MatchChallenge | SortChallenge }
  | { origin: 'quest'; challenge: keyof typeof challenges }
)

function math(text: MathChallenge['text'], operation: MathChallenge['operations'][number],
  maximum: number, seed: number, counter: MathChallenge['counter'], illustration?: MathChallenge['illustration']): MathChallenge {
  return { type: 'MATH_CHOICE', difficulty: 'intro', skillId: 'practice-' + operation, text,
    operations: [operation, operation, operation], maximum, seed, counter, illustration }
}

const mathematics = [
  ['pencils', 'easy', math('practiceCountPencils', 'count', 5, 811, 'pencil', 'pencil')],
  ['flowers', 'easy', math('practiceCountFlowers', 'count', 8, 1503, 'flower', 'practice-flower')],
  ['drops', 'medium', math('practiceAddDrops', 'add', 6, 2311, undefined)],
  ['apples', 'medium', math('practiceAddApples', 'add', 10, 6089, 'apple', 'apple')],
  ['boards', 'hard', math('practiceSubtractBoards', 'subtract', 8, 2257, 'board', 'short-board')],
  ['towels', 'hard', math('practiceSubtractTowels', 'subtract', 10, 1847, 'towel', 'towel')],
] as const

const matching: MatchChallenge = {
  type: 'MATCH_PAIRS', difficulty: 'intro', skillId: 'word-picture-matching', text: 'practiceMatchBedroom',
  pairs: [
    { id: 'practice-blanket', word: 'blanket', picture: 'blanket' },
    { id: 'practice-basket', word: 'basket', picture: 'basket' },
  ],
  pictureOrder: ['basket', 'blanket'],
}
const ordering: SortChallenge = {
  type: 'SORT_ORDER', difficulty: 'intro', skillId: 'relative-size', text: 'practiceOrderBooks', mode: 'sequence',
  items: [{ id: 'small-book', picture: 'small-book' }, { id: 'large-book', picture: 'large-book' },
    { id: 'medium-book', picture: 'medium-book' }],
  order: ['large-book', 'medium-book', 'small-book'],
}

const bundled = (id: string, skill: PracticeSkill, level: Level, definition: MathChallenge | MatchChallenge | SortChallenge): PracticeItem =>
  ({ id, skill, level, label: pl.challenges[definition.text].title, origin: 'bundled', definition })

export const standalonePractice: readonly PracticeItem[] = [
  ...handwriting.map((exercise): PracticeItem => ({ id: exercise.id, skill: exercise.kind, level: exercise.level,
    label: exercise.kind === 'digits' ? pl.practice.digit(exercise.label) :
      exercise.kind === 'letters' ? pl.practice.letter(exercise.label) : exercise.label,
    origin: 'handwriting', exercise })),
  ...mathematics.map(([id, level, definition]) => bundled('math-' + id, 'numbers', level, definition)),
  bundled('match-bedroom', 'matching', 'easy', matching),
  bundled('order-books', 'ordering', 'easy', ordering),
]

const skillsByType: Record<Challenge['type'], PracticeSkill> = {
  TRACE_PATH: 'patterns', MATH_CHOICE: 'numbers', MATCH_PAIRS: 'matching', SORT_ORDER: 'ordering',
}

export function completedPractice(completed: readonly string[]): PracticeItem[] {
  return quests.filter(({ id }) => completed.includes(id)).map(({ id, challenge }) => ({
    id, origin: 'quest', challenge, level: 'easy', skill: skillsByType[challenges[challenge].type],
    label: pl.challenges[challenges[challenge].text].title,
  }))
}

export function validatePractice() {
  if (new Set(standalonePractice.map(({ id }) => id)).size !== standalonePractice.length ||
      standalonePractice.some(({ id }) => quests.some((quest) => quest.id === id))) throw new Error('Duplicate practice ID')
  for (const [, , definition] of mathematics) {
    if (mathQuestions(definition).some(({ answer, options }) => answer < 0 || answer > 10 ||
      options.length !== 3 || new Set(options).size !== 3 || !options.includes(answer))) throw new Error('Invalid practice math')
  }
}
