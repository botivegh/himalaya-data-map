import {
  COLORS,
  MAPBOX_TOKEN,
  MAP_STYLE,
  NARROW_OVERVIEW_ZOOM,
  ORBIT_DEGREES_PER_SECOND,
  OVERVIEW,
  PEAK_VIEW,
  TERRAIN_EXAGGERATION,
} from '../constants/map.js'
import { drawPeakIcon } from './peak-icon.js'

const SOURCE = 'peaks'
const ICON_LAYERS = ['peaks-unclimbed', 'peaks-climbed']
const DATA_LAYERS = ['peaks-activity', ...ICON_LAYERS, 'peaks-label']
const NOTHING = ['==', ['get', 'id'], '']

const overview = () => (innerWidth < 760 ? { ...OVERVIEW, zoom: NARROW_OVERVIEW_ZOOM } : OVERVIEW)

const state = (key, fallback) => ['coalesce', ['feature-state', key], fallback]

const labelAbove = (height) => ['case', ['>=', ['get', 'height'], height], ['get', 'label'], '']

const toGeoJson = (peaks) => ({
  type: 'FeatureCollection',
  features: peaks.map(({ id, name, height, lng, lat }) => ({
    type: 'Feature',
    properties: { id, name, height, label: `${name}\n${height.toLocaleString('en-GB')} m` },
    geometry: { type: 'Point', coordinates: [lng, lat] },
  })),
})

/**
 * Everything that touches Mapbox lives here, with no Vue in it. The MapView
 * component passes store changes in and listens to the events that come out:
 * `ready`, `failed`, `select`, `hover`, `move` and `orbit`.
 */
export class PeaksMap extends EventTarget {
  #map
  #peaks
  #beacon
  #orbitFrame = null
  #flight = null
  #reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches

  constructor({ container, peaks, light, padding }) {
    super()
    this.#peaks = peaks
    const { mapboxgl } = window
    mapboxgl.accessToken = MAPBOX_TOKEN
    this.#map = new mapboxgl.Map({
      container,
      style: MAP_STYLE,
      ...overview(),
      minZoom: 5,
      maxPitch: 82,
      attributionControl: false,
      logoPosition: 'bottom-right',
      config: {
        basemap: {
          lightPreset: light,
          colorAdminBoundaries: COLORS.snow,
          showPlaceLabels: false,
          showPointOfInterestLabels: false,
          showTransitLabels: false,
          showRoadLabels: false,
          showRoadsAndTransit: false,
          showPedestrianRoads: false,
        },
      },
    })
    this.#map.setPadding(padding)
    this.#map.addControl(new mapboxgl.AttributionControl({ compact: true }), 'bottom-right')
    this.#map.addControl(new mapboxgl.NavigationControl({ visualizePitch: true }), 'bottom-right')

    const beacon = document.createElement('div')
    beacon.className = 'beacon'
    this.#beacon = new mapboxgl.Marker({ element: beacon })

    this.#map.once('style.load', () => {
      this.#addTerrain()
      this.#addPeaks()
      this.#bindEvents()
      this.#emit('ready')
    })
    this.#map.on('error', ({ error }) => {
      console.error(error)
      if ([401, 403].includes(error?.status)) this.#emit('failed')
    })
  }

  destroy() {
    this.setOrbit(false)
    this.#map.remove()
  }

  // Data -------------------------------------------------------------------

  /** @param {Map<string, {climbed: boolean, climbers: number, deaths: number}>} snapshot */
  setSnapshot(snapshot) {
    for (const [id, values] of snapshot) {
      this.#map.setFeatureState({ source: SOURCE, id }, values)
    }
  }

  setVisible(ids) {
    const filter = ['in', ['get', 'id'], ['literal', [...ids]]]
    DATA_LAYERS.forEach((layer) => this.#map.setFilter(layer, filter))
  }

  setHovered(id) {
    this.#map.setFilter('peaks-hovered', id ? ['==', ['get', 'id'], id] : NOTHING)
  }

  setSelected(peak) {
    this.#map.setFilter('peaks-selected', peak ? ['==', ['get', 'id'], peak.id] : NOTHING)
    if (peak) this.#beacon.setLngLat([peak.lng, peak.lat]).addTo(this.#map)
    else this.#beacon.remove()
  }

  setLight(preset) {
    this.#map.setConfigProperty('basemap', 'lightPreset', preset)
  }

  // Camera -----------------------------------------------------------------

  flyToPeak(peak, padding) {
    const bearing = this.#map.getBearing() + 35
    this.#fly(
      { ...PEAK_VIEW, center: [peak.lng, peak.lat], bearing, padding, duration: 4500, curve: 1.5 },
      // Circle the peak after arrival.
      () => !this.#reducedMotion && this.setOrbit(true),
    )
  }

  flyToOverview(padding) {
    this.#fly({ ...overview(), padding, duration: 3500 })
  }

  /** Mapbox sends the event data back, which tells this flight from an interrupted one. */
  #fly(options, onArrival) {
    this.setOrbit(false)
    const flight = Symbol('flight')
    this.#flight = flight
    const onMoveEnd = (event) => {
      if (event.flight !== flight) return
      this.#map.off('moveend', onMoveEnd)
      if (this.#flight === flight) onArrival?.()
    }
    this.#map.on('moveend', onMoveEnd)
    this.#map.flyTo(options, { flight })
  }

  setOrbit(active) {
    if (active === (this.#orbitFrame !== null)) return
    if (!active) {
      cancelAnimationFrame(this.#orbitFrame)
      this.#orbitFrame = null
      this.#emit('orbit', false)
      return
    }
    let last = performance.now()
    const turn = (now) => {
      this.#map.setBearing(this.#map.getBearing() + ((now - last) / 1000) * ORBIT_DEGREES_PER_SECOND)
      last = now
      this.#orbitFrame = requestAnimationFrame(turn)
    }
    this.#orbitFrame = requestAnimationFrame(turn)
    this.#emit('orbit', true)
  }

  /** The WebGL buffer is only readable during a render, so capture inside one. */
  capture() {
    return new Promise((resolve) => {
      this.#map.once('render', () => this.#map.getCanvas().toBlob(resolve, 'image/png'))
      this.#map.triggerRepaint()
    })
  }

  /** The user moved the map: stop the orbit, and do not start one on arrival. */
  #takeOver() {
    this.#flight = null
    this.setOrbit(false)
  }

  // Set-up -----------------------------------------------------------------

  #emit(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { detail }))
  }

  #addTerrain() {
    this.#map.addSource('dem', {
      type: 'raster-dem',
      url: 'mapbox://mapbox.mapbox-terrain-dem-v1',
      tileSize: 512,
      maxzoom: 14,
    })
    this.#map.setTerrain({
      source: 'dem',
      exaggeration: ['interpolate', ['linear'], ['zoom'], ...TERRAIN_EXAGGERATION.flat()],
    })
  }

  #addPeaks() {
    const map = this.#map
    const { snow, shade, ink, sign, signShade, deaths } = COLORS
    const images = {
      'peak-climbed': { face: snow, shade, line: ink },
      'peak-unclimbed': { shade: snow, line: ink },
      'peak-selected': { face: sign, shade: signShade, line: ink },
    }
    for (const [name, colors] of Object.entries(images)) {
      map.addImage(name, drawPeakIcon(colors), { pixelRatio: 2 })
    }

    map.addSource(SOURCE, { type: 'geojson', data: toGeoJson(this.#peaks), promoteId: 'id' })

    // Circle area follows the number of climbers in the selected year.
    const radius = (scale) => ['*', scale, ['sqrt', state('climbers', 0)]]
    map.addLayer({
      id: 'peaks-activity',
      type: 'circle',
      source: SOURCE,
      slot: 'top',
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 6, radius(1.3), 11, radius(2.2)],
        'circle-color': ['case', ['>', state('deaths', 0), 0], deaths, snow],
        'circle-opacity': 0.3,
        'circle-stroke-width': ['case', ['>', state('climbers', 0), 0], 1.5, 0],
        'circle-stroke-color': ['case', ['>', state('deaths', 0), 0], deaths, snow],
        'circle-emissive-strength': 1,
      },
    })

    const iconSize = (factor) => [
      'interpolate', ['linear'], ['zoom'],
      6, ['interpolate', ['linear'], ['get', 'height'], 5500, 0.2 * factor, 8850, 0.62 * factor],
      11, ['interpolate', ['linear'], ['get', 'height'], 5500, 0.7 * factor, 8850, 1.05 * factor],
    ]
    const icon = (id, image, opacity) =>
      map.addLayer({
        id,
        type: 'symbol',
        source: SOURCE,
        slot: 'top',
        layout: {
          'icon-image': image,
          'icon-size': iconSize(1),
          'icon-anchor': 'bottom',
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
          'symbol-sort-key': ['get', 'height'],
        },
        paint: { 'icon-opacity': opacity, 'icon-emissive-strength': 1 },
      })
    const climbed = state('climbed', false)
    icon('peaks-unclimbed', 'peak-unclimbed', ['case', climbed, 0, 0.9])
    icon('peaks-climbed', 'peak-climbed', ['case', climbed, 1, 0])

    const textLayout = {
      'text-field': ['get', 'label'],
      'text-font': ['DIN Pro Medium', 'Arial Unicode MS Regular'],
      'text-size': 12,
      'text-anchor': 'top',
      'text-offset': [0, 0.25],
    }
    const textPaint = {
      'text-color': snow,
      'text-halo-color': ink,
      'text-halo-width': 1.4,
      'text-emissive-strength': 1,
    }
    map.addLayer({
      id: 'peaks-label',
      type: 'symbol',
      source: SOURCE,
      slot: 'top',
      layout: {
        ...textLayout,
        'text-field': ['step', ['zoom'], labelAbove(8000), 7.6, labelAbove(7000), 9, ['get', 'label']],
        'symbol-sort-key': ['-', ['get', 'height']],
      },
      paint: textPaint,
    })

    for (const [id, image, factor] of [
      ['peaks-hovered', 'peak-climbed', 1.35],
      ['peaks-selected', 'peak-selected', 1.5],
    ]) {
      map.addLayer({
        id,
        type: 'symbol',
        source: SOURCE,
        slot: 'top',
        filter: NOTHING,
        layout: {
          ...textLayout,
          'text-size': 14,
          'icon-image': image,
          'icon-size': iconSize(factor),
          'icon-anchor': 'bottom',
          'icon-allow-overlap': true,
          'text-allow-overlap': true,
        },
        paint: { ...textPaint, 'icon-emissive-strength': 1 },
      })
    }
  }

  #bindEvents() {
    const map = this.#map
    map.on('click', ICON_LAYERS, ({ features }) => {
      const [top] = features.toSorted((a, b) => b.properties.height - a.properties.height)
      this.#emit('select', top.properties.id)
    })
    map.on('mousemove', ICON_LAYERS, ({ features }) => {
      map.getCanvas().style.cursor = 'pointer'
      this.#emit('hover', features[0].properties.id)
    })
    map.on('mouseleave', ICON_LAYERS, () => {
      map.getCanvas().style.cursor = ''
      this.#emit('hover', null)
    })
    map.on('move', () => this.#emit('move', map.getCenter().lng))
    for (const type of ['mousedown', 'touchstart', 'wheel', 'keydown']) {
      map.getCanvasContainer().addEventListener(type, () => this.#takeOver(), { passive: true })
    }
  }
}
