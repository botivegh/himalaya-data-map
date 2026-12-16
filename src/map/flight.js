/**
 * Camera flights that ignore the ground.
 *
 * Mapbox's own flyTo() keeps the camera at a fixed height above the terrain under
 * the screen centre, so a flight over mountains goes up and down with every ridge.
 * Here the camera follows one smooth curve through space instead.
 */
const RADIANS = Math.PI / 180
const TILE_SIZE = 512
// Distance from camera to target, in map heights, for Mapbox's default field of view.
const VIEW_DISTANCE = 1.5
const CURVE = 1.4
const MS_PER_STEP = 900
const MIN_DURATION = 1600
const MAX_DURATION = 4200
// After a slow frame the flight continues from where it was, and does not jump ahead.
const MAX_FRAME_MS = 100

const lerp = (a, b, t) => a + (b - a) * t
const clamp = (value, low, high) => Math.min(Math.max(value, low), high)
const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10)

/** Unit vector of the view direction in Mercator space: x east, y south, z up. */
function direction(pitch, bearing) {
  const [p, b] = [pitch * RADIANS, bearing * RADIANS]
  return { x: Math.sin(p) * Math.sin(b), y: -Math.sin(p) * Math.cos(b), z: -Math.cos(p) }
}

/**
 * Optimal path for zooming and panning together, by van Wijk and Nuij (2003).
 * Returns its length, and a function from 0..1 to [share of the way, camera distance].
 */
function zoomPath(from, to, travel) {
  if (travel < 1e-9) {
    const ratio = Math.log(to / from)
    return { length: Math.abs(ratio) / CURVE, at: (t) => [t, from * Math.exp(ratio * t)] }
  }
  const rho2 = CURVE * CURVE
  const side = (end, sign) => {
    const b = (to ** 2 - from ** 2 + sign * rho2 ** 2 * travel ** 2) / (2 * end * rho2 * travel)
    return -Math.asinh(b)
  }
  const start = side(from, 1)
  const length = (side(to, -1) - start) / CURVE
  const at = (t) => {
    const s = start + CURVE * length * t
    const moved = (from * (Math.cosh(start) * Math.tanh(s) - Math.sinh(start))) / rho2
    return [moved / travel, (from * Math.cosh(start)) / Math.cosh(s)]
  }
  return { length, at }
}

/**
 * @param {mapboxgl.Map} map
 * @param {{lng: number, lat: number, altitude: number, zoom: number, pitch: number, bearing: number}} goal
 * @returns {() => void} stops the flight
 */
export function fly(map, goal, { instant = false } = {}) {
  const { MercatorCoordinate } = window.mapboxgl
  const distanceAt = (zoom) =>
    (VIEW_DISTANCE * map.getContainer().clientHeight) / (TILE_SIZE * 2 ** zoom)

  const camera = map.getFreeCameraOptions()
  const pitch = map.getPitch()
  const bearing = map.getBearing()
  const distance = distanceAt(map.getZoom())
  const view = direction(pitch, bearing)
  const from = {
    x: camera.position.x + view.x * distance,
    y: camera.position.y + view.y * distance,
    z: camera.position.z + view.z * distance,
  }
  const to = MercatorCoordinate.fromLngLat(goal, goal.altitude)
  const turn = ((goal.bearing - bearing + 540) % 360) - 180 // the short way round

  const path = zoomPath(distance, distanceAt(goal.zoom), Math.hypot(to.x - from.x, to.y - from.y))
  const duration = clamp(path.length * MS_PER_STEP, MIN_DURATION, MAX_DURATION)

  function place(progress) {
    const [share, away] = path.at(progress)
    const nextPitch = lerp(pitch, goal.pitch, progress)
    const nextBearing = bearing + turn * progress
    const look = direction(nextPitch, nextBearing)
    camera.position = new MercatorCoordinate(
      lerp(from.x, to.x, share) - look.x * away,
      lerp(from.y, to.y, share) - look.y * away,
      lerp(from.z, to.z, share) - look.z * away,
    )
    camera.setPitchBearing(nextPitch, nextBearing)
    map.setFreeCameraOptions(camera)
  }

  if (instant) {
    place(1)
    return () => {}
  }

  let elapsed = 0
  let last = performance.now()
  let frame = requestAnimationFrame(function step(now) {
    elapsed += clamp(now - last, 0, MAX_FRAME_MS)
    last = now
    place(ease(Math.min(elapsed / duration, 1)))
    if (elapsed < duration) frame = requestAnimationFrame(step)
  })
  return () => cancelAnimationFrame(frame)
}
