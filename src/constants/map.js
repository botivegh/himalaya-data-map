// Public token (pk.*). Restrict it by URL in the Mapbox account, not here.
export const MAPBOX_TOKEN =
  'pk.eyJ1IjoiYm90aXZlZ2gxMSIsImEiOiJjazdydGI1NXAwYTJ4M25zZnNuanhoOGVtIn0.ehZ8tfymMjbNyAPJ2o2lhQ'

export const MAP_STYLE = 'mapbox://styles/mapbox/standard-satellite'
// Taller relief from far away, where true scale looks flat. [zoom, factor]
export const TERRAIN_EXAGGERATION = [[7, 2.6], [10.5, 1.15]]

export const OVERVIEW = { center: [85.75, 29.75], zoom: 7.2, pitch: 80, bearing: 0 }
export const NARROW_OVERVIEW_ZOOM = 6.1
export const PEAK_VIEW = { zoom: 12.4, pitch: 70 }
export const ORBIT_DEGREES_PER_SECOND = 2.4

export const LIGHTS = [
  { id: 'dawn', label: 'Dawn' },
  { id: 'day', label: 'Day' },
  { id: 'dusk', label: 'Dusk' },
  { id: 'night', label: 'Night' },
]

// Mirrors the CSS custom properties in assets/styles/main.css.
export const COLORS = {
  snow: '#f6f8f9',
  shade: '#7d99ad',
  ink: '#12222f',
  sign: '#ffc21a',
  signShade: '#c98a00',
  summits: '#1c6fb0',
  deaths: '#d9412a',
}
