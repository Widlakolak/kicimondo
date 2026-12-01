import type { Box, Point } from './room'

export type Viewport = Pick<Box, 'width' | 'height'>

// Fit a low-resolution canvas at a whole number of physical pixels per world pixel.
export function pixelCanvas(surface: Box, deviceRatio: number) {
  // Fit between the inward pixel edges so a fractional CSS border cannot clip the canvas.
  const pixelLeft = Math.ceil(surface.x * deviceRatio)
  const pixelTop = Math.ceil(surface.y * deviceRatio)
  const pixelWidth = Math.max(0, Math.floor((surface.x + surface.width) * deviceRatio) - pixelLeft)
  const pixelHeight = Math.max(0, Math.floor((surface.y + surface.height) * deviceRatio) - pixelTop)
  const ideal = Math.max(1.35 * deviceRatio, pixelHeight / 216, pixelWidth / 480)
  const pixelsPerWorldPixel = Math.max(Math.ceil(1.35 * deviceRatio), Math.round(ideal),
    Math.ceil(pixelWidth / 512), Math.ceil(pixelHeight / 256))
  const scale = pixelsPerWorldPixel / deviceRatio
  const width = Math.max(1, Math.floor(pixelWidth / pixelsPerWorldPixel))
  const height = Math.max(1, Math.floor(pixelHeight / pixelsPerWorldPixel))
  const align = (start: number, pixelStart: number, available: number, shown: number) =>
    (pixelStart + Math.round((available - shown) / 2)) / deviceRatio - start
  return { width, height, scale,
    left: align(surface.x, pixelLeft, pixelWidth, width * pixelsPerWorldPixel),
    top: align(surface.y, pixelTop, pixelHeight, height * pixelsPerWorldPixel) }
}

function scrollAxis(position: number, extent: number, visible: number, current?: number) {
  if (extent <= visible) return (extent - visible) / 2
  const half = visible / 2
  const dead = Math.min(24, half / 3)
  const left = current === undefined ? position - half :
    Math.max(position - half - dead, Math.min(current, position - half + dead))
  return Math.max(0, Math.min(extent - visible, left))
}

export function cameraScroll(position: Point, world: Viewport, view: Viewport, current?: Point): Point {
  return {
    x: scrollAxis(position.x, world.width, view.width, current?.x),
    y: scrollAxis(position.y, world.height, view.height, current?.y),
  }
}

export function canvasToWorld(client: Point, canvas: Box, visible: Box): Point {
  return {
    x: visible.x + (client.x - canvas.x) * visible.width / canvas.width,
    y: visible.y + (client.y - canvas.y) * visible.height / canvas.height,
  }
}
