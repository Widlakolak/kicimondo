import { expect, it } from 'vitest'
import { loadMaps } from './loadMaps'
import { locationIds, locations, quests, transitions } from './pack'
import { nextQuestExit, reachableLocations } from './routes'
import { validateContent, validSort } from './validate'
import { houseChallenges } from './houseChallenges'
import { maps } from './world'
import { placeSortItem } from '../core/education'

it('validates every editable room and rejects a wall that cuts its entry off from the anchors', () => {
  expect(() => validateContent(maps)).not.toThrow()
  const wall = { x: 16, y: 105, width: 288, height: 8 }
  const blocked = { ...maps, study: { ...maps.study, walls: [...maps.study.walls, wall] } }
  expect(() => validateContent(blocked)).toThrow('unreachable or overlapping anchor study/')
})

it('rejects solid furniture on an arrival spawn when reading a Tiled map', () => {
  const sources = import.meta.glob<string>('../game/maps/*.tmj', { eager: true, query: '?raw', import: 'default' })
  expect(() => loadMaps((id) => {
    const raw = sources[`../game/maps/${id}.tmj`]
    if (id !== 'hall') return raw
    return raw.replace('"from-kitchen", "x": 64, "y": 72', '"from-kitchen", "x": 140, "y": 50')
  })).toThrow('Could not load map for hall')
})

it('loads a finite map with dimensions independent of its artwork and rejects an excessive grid', () => {
  const sources = import.meta.glob<string>('../game/maps/*.tmj', { eager: true, query: '?raw', import: 'default' })
  function resizedBedroom(width: number, height: number) {
    return loadMaps((id) => {
      const raw = sources[`../game/maps/${id}.tmj`]
      if (id !== 'bedroom') return raw
      return raw.replace('"width": 20,', `"width": ${width},`).replace('"height": 15,', `"height": ${height},`)
    }).bedroom
  }
  expect(resizedBedroom(24, 17)).toMatchObject({ width: 384, height: 272 })
  expect(() => resizedBedroom(100, 100)).toThrow('Could not load map for bedroom')
})

it('guides toward the nearest reachable room with quests through open transitions', () => {
  expect(nextQuestExit('bedroom', new Set(['study']), 0)).toBeNull()
  expect(nextQuestExit('bedroom', new Set(['study']), 1)).toBe('closed-door')
  expect(nextQuestExit('landing', new Set(['bedroom', 'study']), 1, 'bedroom')).toBe('study-door')
  expect(nextQuestExit('landing', new Set(['bedroom']), 1, 'bedroom')).toBe('bedroom-door')
  expect(nextQuestExit('hall', new Set(['garden']), 15)).toBeNull()
  expect(nextQuestExit('hall', new Set(['garden']), 16)).toBe('garden-gate')
  expect(nextQuestExit('garden', new Set(), 25)).toBeNull()
})

it('provides nine pre-gate rewards, three optional floor rewards, and routes home', () => {
  const before = reachableLocations(7)
  const after = reachableLocations(8)
  expect(before.has('hall')).toBe(false)
  expect(before.size).toBe(5)
  expect(quests.filter((quest) => quest.introduced <= 3 && before.has(quest.location))).toHaveLength(9)
  expect(after.size).toBe(locationIds.filter((id) => locations[id].introduced <= 3).length)
  expect(quests.filter((quest) => quest.introduced <= 3 && !before.has(quest.location))).toHaveLength(3)
  expect(quests.filter((quest) => quest.introduced <= 3).reduce((total, { reward }) => total + reward.points, 0)).toBe(12)
  for (const edge of transitions) {
    const back = transitions.find((candidate) => candidate.location === edge.target.location &&
      candidate.target.location === edge.location)!
    const earliest = [0, 1, 8, 16, 32, 40, 64].find((budget) =>
      reachableLocations(budget).has(edge.location) && budget >= edge.minimumPoints)!
    expect(back.minimumPoints).toBeLessThanOrEqual(earliest)
    expect(maps[edge.target.location].spawns.has(edge.target.spawn)).toBe(true)
  }
})

it('validates unique sequence choices and accepts only the next item', () => {
  const books = houseChallenges['order-book-sizes']
  expect(validSort(books)).toBe(true)
  expect(validSort({ ...books, order: ['small-book', 'small-book', 'large-book'] })).toBe(false)
  expect(validSort({ ...books, order: ['small-book', 'medium-book', 'wet'] })).toBe(false)
  const start = [] as const
  expect(placeSortItem(books, start, 'large-book')).toBe(start)
  const first = placeSortItem(books, start, 'small-book')
  expect(first).toEqual(['small-book'])
  expect(placeSortItem(books, first, 'small-book')).toBe(first)
  const second = placeSortItem(books, first, 'medium-book')
  expect(placeSortItem(books, second, 'large-book')).toEqual(books.order)
})

it('requires one valid group per item and accepts categories in any item order', () => {
  const toys = houseChallenges['sort-toys']
  expect(validSort(toys)).toBe(true)
  expect(validSort({ ...toys, groups: ['plush', 'plush'] })).toBe(false)
  expect(validSort({ ...toys, assignments: { ...toys.assignments, shirt: 'vehicles' } })).toBe(false)
  expect(validSort({ ...toys, assignments: { ...toys.assignments, 'toy-car': undefined } })).toBe(false)
  const start = [] as const
  expect(placeSortItem(toys, start, 'toy-car', 'plush')).toBe(start)
  const placed = placeSortItem(toys, start, 'toy-rabbit', 'plush')
  expect(placed).toEqual(['toy-rabbit'])
  expect(placeSortItem(toys, placed, 'toy-car', 'vehicles')).toEqual(['toy-rabbit', 'toy-car'])
})
