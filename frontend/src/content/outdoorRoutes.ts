import type { Transition } from './pack.ts'

export const outdoorLocations = {
  orchard: { entry: 'from-garden', art: 'orchard', introduced: 6 },
  meadow: { entry: 'from-orchard', art: 'meadow', introduced: 6 },
  'forest-trail': { entry: 'from-meadow', art: 'forest-trail', introduced: 6 },
  clearing: { entry: 'from-trail', art: 'clearing', introduced: 6 },
  stream: { entry: 'from-clearing', art: 'stream', introduced: 6 },
  grove: { entry: 'from-clearing', art: 'grove', introduced: 6 },
} as const

export type OutdoorLocation = keyof typeof outdoorLocations
export const isOutdoor = (id: string): id is OutdoorLocation => Object.prototype.hasOwnProperty.call(outdoorLocations, id)

export const outdoorRoutes: readonly Transition[] = [
  { location: 'garden', interaction: 'orchard-gate', kind: 'orchard-gate', minimumPoints: 40, target: { location: 'orchard', spawn: 'from-garden' } },
  { location: 'orchard', interaction: 'to-garden', kind: 'trail-post', minimumPoints: 0, target: { location: 'garden', spawn: 'from-orchard' } },
  { location: 'orchard', interaction: 'to-meadow', kind: 'trail-post', minimumPoints: 0, target: { location: 'meadow', spawn: 'from-orchard' } },
  { location: 'meadow', interaction: 'to-orchard', kind: 'trail-post', minimumPoints: 0, target: { location: 'orchard', spawn: 'from-meadow' } },
  { location: 'meadow', interaction: 'forest-gate', kind: 'forest-gate', minimumPoints: 64, target: { location: 'forest-trail', spawn: 'from-meadow' } },
  { location: 'forest-trail', interaction: 'back-to-meadow', kind: 'trail-post', minimumPoints: 0, target: { location: 'meadow', spawn: 'from-forest' } },
  { location: 'forest-trail', interaction: 'to-clearing', kind: 'trail-post', minimumPoints: 0, target: { location: 'clearing', spawn: 'from-trail' } },
  { location: 'clearing', interaction: 'to-forest-trail', kind: 'trail-post', minimumPoints: 0, target: { location: 'forest-trail', spawn: 'from-clearing' } },
  { location: 'clearing', interaction: 'to-stream', kind: 'trail-post', minimumPoints: 0, target: { location: 'stream', spawn: 'from-clearing' } },
  { location: 'stream', interaction: 'back-to-clearing', kind: 'trail-post', minimumPoints: 0, target: { location: 'clearing', spawn: 'from-stream' } },
  { location: 'clearing', interaction: 'to-grove', kind: 'trail-post', minimumPoints: 0, target: { location: 'grove', spawn: 'from-clearing' } },
  { location: 'grove', interaction: 'back-to-clearing', kind: 'trail-post', minimumPoints: 0, target: { location: 'clearing', spawn: 'from-grove' } },
]
