import { describe, expect, it } from 'vitest'
import { handwriting, validateHandwriting } from '../content/handwriting'
import { drawingPoint, TraceAttempt } from './trace'

describe('handwriting', () => {
  it('has a bounded, complete catalog', () => expect(() => validateHandwriting()).not.toThrow())

  it.each(handwriting)('can trace $id in both modes', ({ guide }) => {
    for (const mode of ['learn', 'strict'] as const) {
      const attempt = new TraceAttempt(guide, mode)
      let successes = 0
      guide.strokes.forEach(([start, ...route], step) => {
        expect(attempt.view().stroke).toBe(step)
        expect(attempt.begin(step, start)).toBe(true)
        expect(attempt.move(step, start)).toBe(false)
        for (const point of route) if (attempt.move(step, point)) successes++
        attempt.cancel(step)
      })
      expect(successes).toBe(1)
      expect(attempt.view().complete).toBe(true)
    }
  })

  it('keeps learning progress outside the board and resumes with the same pointer', () => {
    const { guide } = handwriting.find(({ id }) => id === 'pattern-gentle-wave')!
    const attempt = new TraceAttempt(guide)
    const stroke = guide.strokes[0]
    attempt.begin(1, stroke[0])
    stroke.slice(1, 14).forEach((point) => attempt.move(1, point))
    const accepted = attempt.view().index
    attempt.move(1, { x: 1, y: -1 })
    expect(attempt.view().feedback).toBe('offPath')
    const checkpoint = attempt.samples[attempt.view().index]
    expect(attempt.view().index).toBeGreaterThanOrEqual(accepted)
    attempt.move(1, checkpoint)
    expect(attempt.view().feedback).toBe(null)
    for (const point of stroke.slice(14)) attempt.move(1, point)
    expect(attempt.view().complete).toBe(true)
  })

  it('resets earlier strokes only on a real strict-mode departure', () => {
    const { guide } = handwriting.find(({ id }) => id === 'letter-a')!
    const attempt = new TraceAttempt(guide, 'strict')
    expect(attempt.begin(1, guide.strokes[1][0])).toBe(false)
    attempt.begin(1, guide.strokes[0][0])
    guide.strokes[0].slice(1).forEach((point) => attempt.move(1, point))
    expect(attempt.view().stroke).toBe(1)
    attempt.begin(2, guide.strokes[1][0])
    expect(attempt.finish(2, { x: .15, y: -.05 })).toBe(false)
    expect(attempt.view().stroke).toBe(1)
    expect(attempt.view().feedback).not.toBe('retryPrompt')
    attempt.begin(3, guide.strokes[1][0])
    attempt.move(3, { x: .15, y: .05 })
    expect(attempt.view()).toEqual({ stroke: 0, index: 0, feedback: 'retryPrompt', complete: false })
    expect(attempt.move(3, guide.strokes[0][0])).toBe(false)
    expect(attempt.begin(4, guide.strokes[0][0])).toBe(true)
  })

  it('rejects reversing a loop and jumping to its crossing', () => {
    const { guide } = handwriting.find(({ id }) => id === 'digit-8')!
    const attempt = new TraceAttempt(guide)
    const path = guide.strokes[0]
    attempt.begin(1, path[0])
    for (const point of [...path].reverse()) attempt.move(1, point)
    expect(attempt.view().complete).toBe(false)
    attempt.reset()
    attempt.begin(2, path[0])
    attempt.move(2, path[Math.floor(path.length / 2)])
    expect(attempt.view().index).toBeLessThan(attempt.samples.length / 10)
  })

  it('inverts a wide viewBox without letterbox drift', () => {
    expect(drawingPoint({ x: 350, y: 221 }, { x: 20, y: 10, width: 660, height: 422 },
      { x: 0, y: 0, width: 2.4, height: 1 })).toEqual({ x: 1.2, y: .5 })
  })
})

it('rejects a mirrored and rescaled duplicate under another ID', () => {
  const duplicate = handwriting.map((item) => item.id === 'pattern-slide' ? {
    ...item, guide: { ...item.guide, strokes: [[{ x: 1.18, y: .77 }, { x: 1.18, y: .27 }]] },
  } : item)
  expect(() => validateHandwriting(duplicate)).toThrow('Duplicate pattern geometry')
})
