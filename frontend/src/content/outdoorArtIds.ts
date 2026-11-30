export const outdoorProps = [
  'orchard-basket', 'orchard-crate', 'fruit-trays', 'leaf-display', 'nature-book', 'nature-sign',
  'rain-barrel', 'label-crates', 'ribbon-bench', 'ribbon-post', 'flower-basket', 'wing-display', 'flower-tray',
  'stem-planter', 'pattern-display', 'butterfly-frame', 'garden-garland', 'track-post', 'cone-basket',
  'pine-tray', 'painted-rock', 'picnic-board', 'leaf-basket', 'shadow-display', 'stone-leaf-trays',
  'stone-tray', 'reed-display', 'water-panel', 'bridge-book', 'acorn-basket',
  'wood-rabbit', 'wood-squirrel', 'wood-hedgehog', 'wood-owl',
] as const

export const outdoorScenery = [
  'trail-post', 'orchard-gate', 'forest-gate', 'apple-canopy', 'pear-canopy', 'plum-canopy',
  'oak-canopy', 'pine-canopy', 'grove-oak', 'out-rock', 'out-fence', 'wildflowers', 'out-rug', 'out-bridge', 'out-water-reeds',
] as const

export const outdoorArt = [...outdoorProps, ...outdoorScenery] as const
export type OutdoorArt = (typeof outdoorArt)[number]
export const isOutdoorArt = (art: string): art is OutdoorArt => outdoorArt.some((candidate) => candidate === art)
