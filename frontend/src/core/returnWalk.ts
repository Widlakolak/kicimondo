import { clearSegment } from './navigation'
import type { Box, Point } from './room'

export class ReturnWalk {
  position: Point
  remaining = 0
  private waypoint = 0

  constructor(start: Point, private readonly path: readonly Point[]) {
    this.position = start
    let previous = start
    for (const point of path) {
      this.remaining += Math.hypot(point.x - previous.x, point.y - previous.y)
      previous = point
    }
  }

  step(distance: number, solids: readonly Box[]) {
    while (distance > 0 && this.waypoint < this.path.length) {
      const target = this.path[this.waypoint]
      const dx = target.x - this.position.x
      const dy = target.y - this.position.y
      const gap = Math.hypot(dx, dy)
      const moved = Math.min(gap, distance)
      const next = gap <= distance ? target : { x: this.position.x + dx * moved / gap, y: this.position.y + dy * moved / gap }
      if (!clearSegment(this.position, next, solids)) return false
      this.position = next
      this.remaining -= moved
      distance -= moved
      if (gap <= moved) this.waypoint++
    }
    if (this.waypoint === this.path.length) this.remaining = 0
    return true
  }
}
