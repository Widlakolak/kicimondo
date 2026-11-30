import type { TraceChallenge } from '../content/pack'
import type { Box, Point } from './room'

const spacing = 0.008
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

export type TraceMode = 'learn' | 'strict'
export type StrokeGuide = {
  strokes: readonly (readonly Point[])[]
  bounds: Box
  tolerance: number
  coverage: number
}

export function worldGuide(challenge: TraceChallenge): StrokeGuide {
  return { strokes: [challenge.path], bounds: { x: 0, y: 0, width: challenge.width ?? 1, height: 1 },
    tolerance: challenge.tolerance, coverage: challenge.coverage }
}

export function drawingPoint(client: Point, bounds: Box, view = { x: 0, y: 0, width: 1, height: 1 }): Point {
  const scale = Math.min(bounds.width / view.width, bounds.height / view.height)
  return {
    x: view.x + (client.x - bounds.x - (bounds.width - view.width * scale) / 2) / scale,
    y: view.y + (client.y - bounds.y - (bounds.height - view.height * scale) / 2) / scale,
  }
}

function interpolate(start: Point, end: Point, fraction: number) {
  return { x: start.x + (end.x - start.x) * fraction, y: start.y + (end.y - start.y) * fraction }
}

export function samplePath(path: readonly Point[]): Point[] {
  const result = [path[0]]
  for (let index = 1; index < path.length; index++) {
    const count = Math.ceil(distance(path[index - 1], path[index]) / spacing)
    for (let step = 1; step <= count; step++) result.push(interpolate(path[index - 1], path[index], step / count))
  }
  return result
}

function distanceToSegment(point: Point, start: Point, end: Point): number {
  const dx = end.x - start.x
  const dy = end.y - start.y
  const squared = dx * dx + dy * dy
  const fraction = squared ? Math.max(0, Math.min(1,
    ((point.x - start.x) * dx + (point.y - start.y) * dy) / squared)) : 0
  return distance(point, interpolate(start, end, fraction))
}

type Feedback = 'start' | 'offPath' | 'resume' | 'retryPrompt' | null
type InkSample = (point: Point, start: boolean) => void

export class TraceAttempt {
  readonly paths: readonly (readonly Point[])[]
  readonly tolerance: number
  private readonly guide: StrokeGuide
  private stroke = 0
  private index = 0
  private active: { pointer: number; last: Point; detached: boolean } | null = null
  private feedback: Feedback = null
  private completed = false

  constructor(definition: TraceChallenge | StrokeGuide, private readonly mode: TraceMode = 'learn') {
    this.guide = 'strokes' in definition ? definition : worldGuide(definition)
    this.paths = this.guide.strokes.map(samplePath)
    this.tolerance = this.guide.tolerance * (mode === 'strict' ? 0.66 : 1)
  }

  get samples() { return this.paths[this.stroke] }

  view() {
    return { stroke: this.stroke, index: this.index, feedback: this.feedback, complete: this.completed }
  }

  begin(pointer: number, point: Point): boolean {
    if (this.active || this.completed) return false
    if (distance(point, this.samples[this.index]) > this.tolerance) {
      if (this.feedback !== 'retryPrompt') this.feedback = this.index ? 'resume' : 'start'
      return false
    }
    this.active = { pointer, last: point, detached: false }
    this.feedback = null
    return true
  }

  owns(pointer: number) { return this.active?.pointer === pointer }

  move(pointer: number, point: Point, ink?: InkSample): boolean {
    const active = this.active
    if (active?.pointer !== pointer || this.completed) return false
    const { x, y, width, height } = this.guide.bounds
    point = {
      x: Math.max(x - .15, Math.min(x + width + .15, point.x)),
      y: Math.max(y - .15, Math.min(y + height + .15, point.y)),
    }
    const travel = distance(active.last, point)
    if (!Number.isFinite(travel) || travel <= spacing / 4) return false

    const path = this.guide.strokes[this.stroke]
    const last = this.samples.length - 1
    const count = Math.ceil(travel / spacing)
    let previous = active.last
    for (let step = 1; step <= count; step++) {
      const sample = interpolate(active.last, point, step / count)
      const inGuide = path.some((end, index) => index > 0 && distanceToSegment(sample, path[index - 1], end) <= this.tolerance)
      if (!inGuide) {
        if (this.mode === 'strict') {
          this.reset()
          this.feedback = 'retryPrompt'
          return false
        }
        active.detached = true
      } else if (!active.detached || distance(sample, this.samples[this.index]) <= this.tolerance) {
        const resumed = active.detached
        active.detached = false
        // Match a short consecutive section, with a forward direction check at turns and crossings.
        let closest = distance(sample, this.samples[this.index])
        let advance = this.index
        for (let candidate = this.index + 1; candidate <= Math.min(last, this.index + 3); candidate++) {
          const before = this.samples[candidate - 1]
          const after = this.samples[candidate]
          const direction = (sample.x - previous.x) * (after.x - before.x) + (sample.y - previous.y) * (after.y - before.y)
          const gap = distance(sample, after)
          if (direction > 0 && gap < closest && gap <= this.tolerance) {
            closest = gap
            advance = candidate
          }
        }
        if (resumed || distance(sample, this.samples[this.index]) <= this.tolerance || advance > this.index) ink?.(sample, resumed)
        this.index = advance
        if (this.index / last >= this.guide.coverage && distance(sample, this.samples[last]) <= this.tolerance) {
          this.active = null
          if (this.stroke + 1 < this.paths.length) {
            this.stroke++
            this.index = 0
            this.feedback = null
            return false
          }
          this.completed = true
          return true
        }
      }
      previous = sample
    }
    this.feedback = active.detached ? 'offPath' : null
    active.last = point
    return false
  }

  finish(pointer: number, point: Point, ink?: InkSample): boolean {
    if (!this.owns(pointer)) return false
    // A release coordinate can drift as the finger lifts. Strict failure needs a move.
    if (this.mode === 'strict') {
      this.cancel(pointer)
      return false
    }
    const completed = this.move(pointer, point, ink)
    if (!completed) this.cancel(pointer)
    return completed
  }

  cancel(pointer?: number) {
    if (!this.active || (pointer !== undefined && this.active.pointer !== pointer)) return
    this.active = null
    if (this.feedback !== 'offPath') this.feedback = this.index ? 'resume' : 'start'
  }

  reset() {
    this.stroke = 0
    this.index = 0
    this.active = null
    this.feedback = null
    this.completed = false
  }
}

export const advanceSequence = (next: number, selected: number) => selected === next ? next + 1 : next
