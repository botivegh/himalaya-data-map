import { TERRAIN_EXAGGERATION } from '../constants/map.js'

/**
 * A small style with only what this map shows: satellite, terrain, light and sky.
 * The light and fog values are from Mapbox Standard Satellite. That style also loads
 * vector tiles and four times as many satellite tiles, which made flights slow.
 */
const PRESETS = {
  dawn: {
    ambient: ['hsl(28, 98%, 93%)', 0.75],
    sun: ['hsl(33, 98%, 77%)', 0.5, [120, 50]],
  },
  day: {
    ambient: ['hsl(0, 0%, 100%)', 0.8],
    sun: ['hsl(0, 0%, 100%)', 0.2, [180, 20]],
  },
  dusk: {
    ambient: ['hsl(228, 27%, 29%)', 0.8],
    sun: ['hsl(30, 98%, 76%)', 0.1, [240, 80]],
  },
  night: {
    ambient: ['hsl(217, 100%, 11%)', 0.5],
    sun: ['hsl(0, 0%, 29%)', 0.2, [270, 20]],
  },
}

export function lightsFor(preset) {
  const { ambient, sun } = PRESETS[preset]
  return [
    { id: 'ambient', type: 'ambient', properties: { color: ambient[0], intensity: ambient[1] } },
    {
      id: 'sun',
      type: 'directional',
      properties: { color: sun[0], intensity: sun[1], direction: sun[2], 'cast-shadows': false },
    },
  ]
}

/** Interpolates over the brightness of the lights, so the sky follows the preset. */
const byBrightness = (...stops) => [
  'interpolate', ['linear'], ['measure-light', 'brightness'], ...stops,
]

export const createStyle = (preset) => ({
  version: 8,
  glyphs: 'mapbox://fonts/mapbox/{fontstack}/{range}.pbf',
  projection: { name: 'mercator' }, // the globe has no free camera, which flights need
  sources: {
    // 512 px tiles: a quarter of the requests of the usual 256 px.
    satellite: { type: 'raster', url: 'mapbox://mapbox.satellite', tileSize: 512 },
    dem: {
      type: 'raster-dem',
      url: 'mapbox://mapbox.mapbox-terrain-dem-v1',
      tileSize: 512,
      maxzoom: 12,
    },
  },
  terrain: { source: 'dem', exaggeration: TERRAIN_EXAGGERATION },
  lights: lightsFor(preset),
  fog: {
    range: [1, 20],
    'vertical-range': [30, 120],
    color: byBrightness(
      0.02, 'hsla(213, 63%, 20%, 0.9)',
      0.03, 'hsla(30, 65%, 60%, 0.5)',
      0.4, 'hsla(10, 79%, 88%, 0.8)',
      0.45, 'hsla(200, 60%, 98%, 0.9)',
    ),
    'high-color': byBrightness(
      0, 'hsl(228, 38%, 20%)',
      0.05, 'hsl(360, 100%, 85%)',
      0.2, 'hsl(205, 88%, 86%)',
      0.4, 'hsl(270, 65%, 85%)',
      0.45, 'hsl(0, 0%, 100%)',
    ),
    'space-color': byBrightness(
      0, 'hsl(210, 84%, 5%)',
      0.2, 'hsl(210, 40%, 30%)',
      0.4, 'hsl(210, 45%, 30%)',
      0.45, 'hsl(210, 100%, 80%)',
    ),
    'horizon-blend': byBrightness(0.35, 0.03, 0.4, 0.07, 0.45, 0.03),
    'star-intensity': byBrightness(0.1, 0.2, 0.3, 0),
  },
  layers: [
    {
      id: 'satellite',
      type: 'raster',
      source: 'satellite',
      paint: { 'raster-emissive-strength': 0.5, 'raster-fade-duration': 150 },
    },
  ],
})
