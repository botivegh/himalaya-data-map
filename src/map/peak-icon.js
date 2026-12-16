const WIDTH = 60
const HEIGHT = 52

/**
 * Draws a map marker on a canvas, in the same two-face style as the skyline.
 * With no `face` colour the marker is an outline, for a peak not yet climbed.
 */
export function drawPeakIcon({ face, shade, line }) {
  const canvas = new OffscreenCanvas(WIDTH, HEIGHT)
  const ctx = canvas.getContext('2d')
  const tip = [30, 5]

  const shape = (...points) => {
    ctx.beginPath()
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    ctx.closePath()
  }

  ctx.lineJoin = 'round'
  ctx.lineWidth = 5
  ctx.strokeStyle = line
  shape(tip, [55, 46], [5, 46])
  ctx.stroke()

  if (face) {
    ctx.fillStyle = face
    ctx.fill()
    shape(tip, [55, 46], [29, 46], [36, 33], [28, 22])
    ctx.fillStyle = shade
    ctx.fill()
  } else {
    ctx.fillStyle = 'rgb(18 34 47 / 0.55)'
    ctx.fill()
    ctx.lineWidth = 2.5
    ctx.strokeStyle = shade
    ctx.stroke()
  }
  return ctx.getImageData(0, 0, WIDTH, HEIGHT)
}
