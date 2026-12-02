import { expect, it } from 'vitest'
import { cameraScroll, canvasToWorld, pixelCanvas } from './camera'

it('keeps a 384 × 216 logical view at the fullscreen reference size', () => {
  expect(pixelCanvas({ x: 0, y: 0, width: 1920, height: 1080 }, 1))
    .toEqual({ width: 384, height: 216, scale: 5, left: 0, top: 0 })
})

it('fits one bounded canvas with integer physical pixels at fractional device scales', () => {
  for (const [width, height, ratio] of [[412, 344, 1], [550, 370, 2], [620, 582, 1.25], [1920, 1200, 1]]) {
    const surface = { x: 8.75, y: 7.5, width, height }
    const view = pixelCanvas(surface, ratio)
    expect(view.scale * ratio).toBeCloseTo(Math.round(view.scale * ratio), 8)
    expect((surface.x + view.left) * ratio).toBeCloseTo(Math.round((surface.x + view.left) * ratio), 8)
    expect((surface.y + view.top) * ratio).toBeCloseTo(Math.round((surface.y + view.top) * ratio), 8)
    expect(width - view.width * view.scale).toBeGreaterThanOrEqual(0)
    expect(width - view.width * view.scale).toBeLessThanOrEqual(view.scale + 1 / ratio)
    expect(height - view.height * view.scale).toBeGreaterThanOrEqual(0)
    expect(height - view.height * view.scale).toBeLessThanOrEqual(view.scale + 1 / ratio)
    expect(view.width).toBeLessThanOrEqual(512)
    expect(view.height).toBeLessThanOrEqual(256)
  }
})

it('keeps canvas pixels inside fractional portrait panel edges', () => {
  const surface = { x: 10.1875, y: 10.1875, width: 579.625, height: 684.3125 }
  const view = pixelCanvas(surface, 1)
  expect(view.left).toBeGreaterThanOrEqual(0)
  expect(view.top).toBeGreaterThanOrEqual(0)
  expect(view.left + view.width * view.scale).toBeLessThanOrEqual(surface.width)
  expect(view.top + view.height * view.scale).toBeLessThanOrEqual(surface.height)
  expect(Number.isInteger(surface.x + view.left)).toBe(true)
  expect(Number.isInteger(surface.y + view.top)).toBe(true)
})

it('follows outside the dead zone, clamps inside the map and centres smaller axes', () => {
  const world = { width: 560, height: 192 }
  const view = { width: 320, height: 216 }
  const start = cameraScroll({ x: 200, y: 100 }, world, view)
  expect(start).toEqual({ x: 40, y: -12 })
  expect(cameraScroll({ x: 220, y: 110 }, world, view, start)).toEqual(start)
  expect(cameraScroll({ x: 245, y: 100 }, world, view, start)).toEqual({ x: 61, y: -12 })
  expect(cameraScroll({ x: 550, y: 100 }, world, view, start)).toEqual({ x: 240, y: -12 })
  expect(cameraScroll({ x: 10, y: 100 }, world, view, start)).toEqual({ x: 0, y: -12 })
})

it('translates the same world point at different canvas sizes and signed camera offsets', () => {
  expect(canvasToWorld({ x: 340, y: 170 }, { x: 20, y: 20, width: 640, height: 360 },
    { x: 55, y: -18, width: 320, height: 180 })).toEqual({ x: 215, y: 57 })
  expect(canvasToWorld({ x: 460, y: 350 }, { x: 60, y: 50, width: 800, height: 480 },
    { x: -35, y: -63, width: 500, height: 192 })).toEqual({ x: 215, y: 57 })
})
