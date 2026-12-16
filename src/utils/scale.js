/** Minimal linear scale. d3-scale is not worth a dependency for this. */
export function linear([d0, d1], [r0, r1]) {
  const ratio = (r1 - r0) / (d1 - d0 || 1)
  const scale = (value) => r0 + (value - d0) * ratio
  scale.invert = (pixel) => d0 + (pixel - r0) / ratio
  return scale
}

/** Round up to 1, 2, 5 or 10 times a power of ten, for a clean axis maximum. */
export function niceMax(value) {
  const power = 10 ** Math.floor(Math.log10(Math.max(value, 1)))
  return [1, 2, 5, 10].find((step) => step * power >= value) * power
}

/** Bar with rounded top corners and a square baseline. */
export function barPath(x, y, width, height, radius = 4) {
  if (height <= 0) return ''
  const r = Math.min(radius, width / 2, height)
  return `M${x} ${y + height}V${y + r}q0 ${-r} ${r} ${-r}h${width - 2 * r}q${r} 0 ${r} ${r}V${y + height}Z`
}
