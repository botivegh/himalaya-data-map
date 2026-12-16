/**
 * Draws a peak as a lit west face and a shaded east face, like a printed alpine
 * panorama. The roughness is seeded by the peak id, so a peak always looks the same.
 */
function seededRandom(seed) {
  let h = 1779033703
  for (const char of seed) h = Math.imul(h ^ char.charCodeAt(0), 3432918353)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    return ((h ^= h >>> 16) >>> 0) / 4294967296
  }
}

const toPath = (points) => `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`

export function ridgePaths({ id, x, top, base, halfWidth }) {
  const random = seededRandom(id)
  const height = base - top
  const slope = (side) =>
    [0.3, 0.6, 0.82].map((t) => [
      x + side * halfWidth * (t + (random() - 0.5) * 0.2),
      top + height * (t + (random() - 0.5) * 0.12),
    ])
  const west = [...slope(-1), [x - halfWidth, base]]
  const east = [...slope(1), [x + halfWidth, base]]
  const spine = [0.28, 0.55, 0.8, 1].map((t, i) => [
    x + halfWidth * (0.05 + (i % 2 ? -0.16 : 0.18) * random()),
    top + height * t,
  ])
  const tip = [x, top]
  const spineUp = [...spine].reverse()
  return {
    outline: toPath([tip, ...east, ...[...west].reverse()]),
    shade: toPath([tip, ...east, ...spineUp]),
  }
}
