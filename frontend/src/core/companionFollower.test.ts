import { expect, it, vi } from 'vitest'
import { maps } from '../content/world'
import { CompanionFollower, companionSpawn, replanMs } from './companionFollower'
import * as navigation from './navigation'
import { canStand, type Point } from './room'
import { solidsFor } from './tiledMap'

const gap = (one: Point, two: Point) => Math.hypot(one.x - two.x, one.y - two.y)

it('uses a nearby collision-free spawn on the same side of obstacles in every map and leaves room for ambient cats', () => {
  for (const map of Object.values(maps)) {
    const solids = solidsFor(map)
    for (const player of map.spawns.values()) {
      const candidate = companionSpawn(player, map, solids)!
      expect(gap(player, candidate)).toBeGreaterThan(16)
      expect(navigation.clearSegment(player, candidate, solids)).toBe(true)
      const other = companionSpawn(player, map, solids, [candidate])!
      expect(gap(other, candidate)).toBeGreaterThanOrEqual(25)
      expect(navigation.clearSegment(player, other, solids)).toBe(true)
    }
  }
})

it.each(['bedroom', 'landing', 'garden', 'basement', 'storage', 'workshop', 'orchard', 'forest-trail', 'stream'] as const)(
  'follows around obstacles and catches up to an approaching avatar in %s', (id) => {
    const map = maps[id]
    const solids = solidsFor(map)
    const entry = [...map.spawns.values()][0]
    const follower = new CompanionFollower(companionSpawn(entry, map, solids)!, map)
    let player = entry
    // Visit both ends of each map, including both sides of the stream bridge.
    for (const target of [...map.anchors, entry]) {
      const route = navigation.routeTo(player, target, map, solids)!
      for (const next of route) {
        const from = player
        const frames = Math.ceil(gap(from, next) / (89 * .032))
        for (let frame = 1; frame <= frames; frame++) {
          player = { x: from.x + (next.x - from.x) * frame / frames, y: from.y + (next.y - from.y) * frame / frames }
          const previous = follower.position
          follower.step(player, 32, solids, false)
          expect(gap(previous, follower.position)).toBeLessThan(4.1)
          expect(canStand(follower.position, solids)).toBe(true)
          expect(navigation.clearSegment(previous, follower.position, solids)).toBe(true)
        }
      }
      const settled = () => follower.activity === 'waiting' && gap(player, follower.position) <= 33 &&
        navigation.clearSegment(player, follower.position, solids)
      for (let frame = 0; frame < 180 && !settled(); frame++) follower.step(player, 32, solids, false)
      expect(follower.activity).toBe('waiting')
      expect(gap(player, follower.position)).toBeLessThanOrEqual(33)
      expect(navigation.clearSegment(player, follower.position, solids)).toBe(true)
    }
  })

it('caps catch-up, throttles blocked routes, and does not accumulate paused time or jump across a barrier', () => {
  const map = { width: 160, height: 160 }
  const start = { x: 32, y: 80 }
  const target = { x: 120, y: 80 }
  const solid = [{ x: 72, y: 0, width: 8, height: 160 }]
  const follower = new CompanionFollower(start, map)
  const plan = vi.spyOn(navigation, 'routeTo')
  try {
    for (let frame = 0; frame < 100; frame++) follower.step(target, 16, solid, false)
    expect(follower.position).toBe(start)
    expect(plan.mock.calls.length).toBeGreaterThan(1)
    expect(plan.mock.calls.length).toBeLessThanOrEqual(Math.ceil(1600 / replanMs))
    const elapsed = follower.elapsed
    follower.step(target, 30000, [], true)
    expect(follower.position).toBe(start)
    expect(follower.elapsed).toBe(elapsed)
    follower.step(target, 30000, [], false)
    expect(gap(follower.position, start)).toBeLessThanOrEqual(5.12 + 1e-9)
    for (let frame = 0; frame < 150; frame++) follower.step(target, 16, [], false)
    expect(gap(target, follower.position)).toBeCloseTo(24)
    expect(follower.activity).toBe('waiting')
  } finally { plan.mockRestore() }
})
