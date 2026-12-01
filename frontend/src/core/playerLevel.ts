const thresholds = [0, 8, 16, 32, 64, 100, 128, 256] as const

export function playerLevel(stars: number) {
  return thresholds.filter((minimum) => stars >= minimum).length
}

export function nextAttainableLevel(stars: number, availableStars: number) {
  return thresholds.find((minimum) => minimum > stars && minimum <= availableStars)
}

export const starsForLevel = (level: number) => thresholds[level - 1]
