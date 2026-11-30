import type { Viewport } from './camera.ts'
import { clearSegment, routeTo } from './navigation.ts'
import { canStand, type Box, type Point } from './room.ts'

const pauseGap = 24
const startGap = 32
const arrivalTolerance = 0.05
export const replanMs = 280
const targetDrift = 18
const followSpeed = 110
const catchUpSpeed = 128
const offsets = [[0, 1], [-1, 0], [1, 0], [0, -1], [-0.7, 0.7], [0.7, 0.7], [-0.7, -0.7], [0.7, -0.7]] as const
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

export function companionSpawn(player: Point, world: Viewport, solids: readonly Box[], occupied: readonly Point[] = []): Point | null {
  for (const radius of [26, 22, 18]) {
    for (const [dx, dy] of offsets) {
      const point = { x: Math.round(player.x + dx * radius), y: Math.round(player.y + dy * radius) }
      if (point.x < 5 || point.y < 3 || point.x > world.width - 5 || point.y > world.height - 3) continue
      if (canStand(point, solids) && clearSegment(player, point, solids) && occupied.every((cat) => distance(cat, point) >= 25)) return point
    }
  }
  return null
}

export class CompanionFollower {
  private route: Point[] = []
  private planned: Point | null = null
  private cooldown = 0
  private following = false
  position: Point
  activity: 'waiting' | 'walking' = 'waiting'
  facing: 1 | -1 = 1
  elapsed = 0

  constructor(position: Point, private readonly world: Viewport) {
    this.position = position
  }

  step(player: Point, delta: number, solids: readonly Box[], paused: boolean) {
    if (paused || delta <= 0) return
    const frame = Math.min(delta, 40)
    this.cooldown = Math.max(0, this.cooldown - frame)
    const gap = distance(this.position, player)
    const direct = clearSegment(this.position, player, solids)
    if (direct && gap <= (this.following ? pauseGap + arrivalTolerance : startGap)) {
      this.following = false
      if (this.route.length) this.route = []
      this.animate('waiting', frame)
      return
    }

    this.following = true
    let target = player
    if (direct) {
      if (this.route.length) this.route = []
    } else {
      if (!this.cooldown && (!this.route.length || !this.planned || distance(player, this.planned) >= targetDrift)) {
        this.route = routeTo(this.position, player, this.world, solids) ?? []
        this.planned = player
        this.cooldown = replanMs
      }
      if (!this.route.length) {
        this.animate('waiting', frame)
        return
      }
      target = this.route[0]
    }

    const length = distance(this.position, target)
    const speed = gap > 64 ? catchUpSpeed : followSpeed
    const step = Math.min(frame * speed / 1000, direct ? Math.max(0, length - pauseGap) : length)
    const next = step >= length ? target : {
      x: this.position.x + (target.x - this.position.x) * step / length,
      y: this.position.y + (target.y - this.position.y) * step / length,
    }
    if (!clearSegment(this.position, next, solids)) {
      this.route = []
      this.animate('waiting', frame)
      return
    }
    if (!direct && step >= length) this.route.shift()
    if (Math.abs(next.x - this.position.x) > 0.05) this.facing = next.x < this.position.x ? -1 : 1
    this.position = next
    this.animate(step > 0 ? 'walking' : 'waiting', frame)
  }

  private animate(activity: CompanionFollower['activity'], frame: number) {
    this.elapsed = this.activity === activity ? (this.elapsed + frame) % 3600 : 0
    this.activity = activity
  }
}
