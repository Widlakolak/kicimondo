export type Point = { x: number; y: number }
export type Box = Point & { width: number; height: number }

export type InteractionId = string
export type Anchor = Point & { id: InteractionId; radius: number }

export type Direction = 'up' | 'down' | 'left' | 'right'

// Contact with an edge is allowed. Ignore subpixel roundoff from interpolated steps.
export const collisionRoundoff = 1e-9

export function movement(held: ReadonlySet<Direction>): Point {
  const x = Number(held.has('right')) - Number(held.has('left'))
  const y = Number(held.has('down')) - Number(held.has('up'))
  const length = Math.hypot(x, y) || 1
  return { x: x / length, y: y / length }
}

// The collision footprint is centered on the avatar's feet.
export function canStand({ x, y }: Point, solids: readonly Box[]): boolean {
  return !solids.some((box) =>
    x > box.x - 5 + collisionRoundoff && x < box.x + box.width + 5 - collisionRoundoff &&
    y > box.y - 3 + collisionRoundoff && y < box.y + box.height + 3 - collisionRoundoff,
  )
}

export function moveInRoom(position: Point, delta: Point, solids: readonly Box[]): Point {
  const horizontal = { x: position.x + delta.x, y: position.y }
  const x = canStand(horizontal, solids) ? horizontal.x : position.x
  const vertical = { x, y: position.y + delta.y }
  return canStand(vertical, solids) ? vertical : { x, y: position.y }
}

export function nearbyInteraction(position: Point, anchors: readonly Anchor[]): InteractionId | null {
  let nearest: InteractionId | null = null
  let closest = Infinity
  for (const anchor of anchors) {
    const distance = Math.hypot(position.x - anchor.x, position.y - anchor.y)
    if (distance <= anchor.radius && distance < closest) {
      nearest = anchor.id
      closest = distance
    }
  }
  return nearest
}
