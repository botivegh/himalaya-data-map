import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { PeaksMap } from '../map/peaks-map.js'
import { usePeaksStore } from '../stores/peaks-store.js'
import { useUiStore } from '../stores/ui-store.js'

const isNarrow = () => matchMedia('(max-width: 760px)').matches

/** Keeps the target clear of the panel and the dock. */
function viewPadding() {
  if (isNarrow()) return { top: 70, bottom: innerHeight * 0.5, left: 0, right: 0 }
  return { top: 0, bottom: 180, left: 400, right: 0 }
}

/** Connects the stores to the PeaksMap class. */
export default {
  name: 'MapView',
  setup(_, { expose }) {
    const peaks = usePeaksStore()
    const ui = useUiStore()
    const container = ref(null)
    let map = null
    const onResize = () => map.setPadding(viewPadding())

    function connect() {
      watch(() => peaks.snapshot, (value) => map.setSnapshot(value), { immediate: true })
      watch(() => peaks.visibleIds, (ids) => map.setVisible(ids), { immediate: true })
      watch(() => peaks.hoveredId, (id) => map.setHovered(id))
      watch(() => ui.light, (light) => map.setLight(light))
      watch(
        () => peaks.selected,
        (peak, previous) => {
          map.setSelected(peak)
          if (peak) map.flyToPeak(peak)
          else if (previous) map.flyToOverview()
        },
        { immediate: true },
      )
    }

    onMounted(() => {
      map = new PeaksMap({
        container: container.value,
        peaks: peaks.peaks,
        light: ui.light,
        padding: viewPadding(),
      })
      map.addEventListener('ready', () => {
        ui.mapStatus = 'ready'
        connect()
      })
      window.addEventListener('resize', onResize)
      map.addEventListener('failed', () => (ui.mapStatus = 'error'))
      map.addEventListener('select', ({ detail }) => peaks.select(detail))
      map.addEventListener('hover', ({ detail }) => (peaks.hoveredId = detail))
      map.addEventListener('move', ({ detail }) => (ui.mapLng = detail))
      map.addEventListener('orbit', ({ detail }) => (ui.orbiting = detail))
    })
    onBeforeUnmount(() => {
      window.removeEventListener('resize', onResize)
      map.destroy()
    })

    expose({
      overview: () => map.flyToOverview(),
      refocus: () => peaks.selected && map.flyToPeak(peaks.selected),
      setOrbit: (active) => map.setOrbit(active),
      capture: () => map.capture(),
    })
    return { container }
  },
  template: /* html */ `
    <div ref="container" class="map" aria-label="3D map of the Nepal Himalaya"></div>
  `,
}
