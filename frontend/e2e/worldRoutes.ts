import { readFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'
import { loadMaps } from '../src/content/loadMaps'
import { transitions, type LocationId, type Transition } from '../src/content/pack'
import { pixelCanvas } from '../src/core/camera'
import { routeTo } from '../src/core/navigation'
import { canStand, type Point } from '../src/core/room'
import { solidsFor } from '../src/core/tiledMap'
import { stage } from './roomHelpers'

export const maps = loadMaps((name) => readFileSync(new URL(`../src/game/maps/${name}.tmj`, import.meta.url), 'utf8'))
const canvas = (page: Page) => stage(page).locator('canvas')

export function stepsBetween(location: LocationId, target: LocationId, points: number) {
  const queue: { room: LocationId; path: readonly Transition[] }[] = [{ room: location, path: [] }]
  const seen = new Set([location])
  for (const { room, path } of queue) {
    if (room === target) return path
    for (const edge of transitions) {
      if (edge.location !== room || edge.minimumPoints > points || seen.has(edge.target.location)) continue
      seen.add(edge.target.location)
      queue.push({ room: edge.target.location, path: [...path, edge] })
    }
  }
  throw new Error(`No passage from ${location} to ${target} at ${points} stars`)
}

export async function tapVisible(page: Page, candidates: Point[]) {
  // Po zmianie rozmiaru prostokąt sceny może być już nowy, a płótno i kamera wciąż czekać na ResizeObserver.
  await expect.poll(async () => {
    const snapshot = await canvas(page).evaluate((node) => {
      const surface = node as HTMLCanvasElement
      const { x, y, width, height } = surface.parentElement!.getBoundingClientRect()
      const rect = surface.getBoundingClientRect()
      return { bounds: { x, y, width, height }, dpr: devicePixelRatio, width: surface.width, height: surface.height,
        left: rect.x - x, top: rect.y - y }
    })
    const fit = pixelCanvas(snapshot.bounds, snapshot.dpr)
    return snapshot.width === fit.width && snapshot.height === fit.height &&
      Math.abs(snapshot.left - fit.left) < .1 && Math.abs(snapshot.top - fit.top) < .1
  }, { message: 'Płótno dopasowane do widocznego pola gry' }).toBe(true)
  const client = await canvas(page).evaluate((node, points) => {
    const surface = node as HTMLCanvasElement
    const { cameraX, cameraY } = surface.parentElement!.dataset
    const bounds = surface.getBoundingClientRect()
    for (const point of points) {
      const x = bounds.x + (point.x - Number(cameraX)) * bounds.width / surface.width
      const y = bounds.y + (point.y - Number(cameraY)) * bounds.height / surface.height
      if (x < bounds.left + 8 || x > bounds.right - 8 || y < bounds.top + 8 || y > bounds.bottom - 8) continue
      if (document.elementFromPoint(x, y) === surface) return { x, y }
    }
    return null
  }, candidates)
  if (!client) return false
  await page.touchscreen.tap(client.x, client.y)
  return true
}

export async function walk(page: Page, room: LocationId, target: Point, interaction?: string) {
  const map = maps[room]
  const furniture = map.furniture.find(({ id }) => id === interaction)
  const solids = solidsFor(map)
  // Decorative floor objects like rugs and the bridge accept floor taps.
  const interactables = map.furniture.filter(({ id }) => map.anchors.some((anchor) => anchor.id === id))
  for (let attempt = 0; attempt < 12; attempt++) {
    const { position, resident } = await stage(page).evaluate(({ dataset }) => ({
      position: { x: Number(dataset.x), y: Number(dataset.y) },
      resident: { x: Number(dataset.catX), y: Number(dataset.catY) },
    }))
    if (Math.hypot(position.x - target.x, position.y - target.y) < 7) return
    const route = routeTo(position, target, map, solids)
    expect(route, `Route from ${JSON.stringify(position)} to ${JSON.stringify(target)} in ${room}`).not.toBeNull()
    // Click the object to approach it when it's visible. Otherwise tap visible floor along the route.
    const candidates: Point[] = []
    if (furniture && Math.hypot(position.x - target.x, position.y - target.y) >
        map.anchors.find(({ id }) => id === interaction)!.radius + 2) {
      const { x, y, width, height } = furniture.box
      candidates.push({ x: x + width / 2, y: y + height / 2 })
    }
    let previous = position
    const floor: Point[] = []
    for (const { x, y } of route!) {
      const steps = Math.max(1, Math.ceil(Math.hypot(x - previous.x, y - previous.y) / 12))
      for (let step = 1; step <= steps; step++) {
        const point = { x: previous.x + (x - previous.x) * step / steps, y: previous.y + (y - previous.y) * step / steps }
        if (!canStand(point, solids) ||
          (Math.abs(point.x - resident.x) < 14 && point.y >= resident.y - 18 && point.y <= resident.y + 6) ||
          interactables.some(({ box }) =>
          point.x >= box.x - 1 && point.x <= box.x + box.width + 1 &&
          point.y >= box.y - 1 && point.y <= box.y + box.height + 1)) continue
        floor.push(point)
      }
      previous = { x, y }
    }
    // If already inside the interaction radius, the keyboard can select the nearest anchor.
    if (interaction && Math.hypot(position.x - target.x, position.y - target.y) <=
        map.anchors.find(({ id }) => id === interaction)!.radius - 3 &&
        !candidates.length) return
    expect(await tapVisible(page, [...candidates, ...floor.reverse()]), `Visible floor toward ${interaction ?? JSON.stringify(target)} in ${room}`).toBe(true)
    await expect.poll(() => stage(page).evaluate(({ dataset }, start) =>
      dataset.destination === 'walking' || Math.hypot(Number(dataset.x) - start.x, Number(dataset.y) - start.y) > 2,
    position), { message: `Move toward ${interaction ?? 'the tapped floor'} in ${room}` }).toBe(true)
    await expect(stage(page)).not.toHaveAttribute('data-destination', 'walking', { timeout: 7000 })
  }
  throw new Error(`Could not walk to ${interaction ?? JSON.stringify(target)} in ${room}`)
}

export async function inspect(page: Page, room: LocationId, interaction: string, direct = false) {
  const anchor = maps[room].anchors.find(({ id }) => id === interaction)!
  await walk(page, room, anchor, interaction)
  if (direct) {
    const { x, y, width, height } = maps[room].furniture.find(({ id }) => id === interaction)!.box
    expect(await tapVisible(page, [{ x: x + width / 2, y: y + height / 2 }])).toBe(true)
  } else {
    await page.keyboard.press('e')
  }
}
