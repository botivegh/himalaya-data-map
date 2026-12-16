import { computed } from 'vue'
import { useSize } from '../composables/use-size.js'
import { usePeaksStore } from '../stores/peaks-store.js'
import { useUiStore } from '../stores/ui-store.js'
import { ridgePaths } from '../utils/ridge.js'
import { linear } from '../utils/scale.js'

const MARGIN = { top: 30, right: 46, left: 16 }
const LOWEST = 5000
const HIGHEST = 8850
const LABEL_FROM = 7900
const LABEL_GAP = 8
const HIT_DISTANCE = 40

/** The whole range as one drawing: longitude across, height up. Each peak is a control. */
export default {
  name: 'SkylineChart',
  setup() {
    const store = usePeaksStore()
    const ui = useUiStore()
    const { element, size } = useSize()

    const x = computed(() => {
      const lngs = store.peaks.map((peak) => peak.lng)
      return linear(
        [Math.min(...lngs) - 0.1, Math.max(...lngs) + 0.1],
        [MARGIN.left, size.width - MARGIN.right],
      )
    })
    const y = computed(() => linear([LOWEST, HIGHEST], [size.height, MARGIN.top]))

    // Tallest first, so lower peaks stand in front. Geometry changes only on resize.
    const ridges = computed(() => {
      if (!size.width) return []
      const spread = Math.min(1, 0.45 + size.width / 2600)
      return store.peaks.map((peak) => {
        const ridge = { id: peak.id, x: x.value(peak.lng), top: y.value(peak.height) }
        const halfWidth = (6 + ((peak.height - LOWEST) / (HIGHEST - LOWEST)) * 38) * spread
        return { ...ridge, peak, ...ridgePaths({ ...ridge, base: size.height, halfWidth }) }
      })
    })
    const ridgeById = computed(() => new Map(ridges.value.map((ridge) => [ridge.id, ridge])))

    const ridgeClass = ({ id }) => {
      const { climbed, climbers } = store.snapshot.get(id)
      return {
        'is-open': !climbed,
        'is-active': climbers > 0,
        'is-hidden': !store.visibleIds.has(id),
      }
    }

    /** The hovered and selected peaks are drawn again, on top of the others. */
    const focus = computed(() =>
      [
        { ridge: ridgeById.value.get(store.hoveredId), kind: 'is-hovered' },
        { ridge: ridgeById.value.get(store.selectedId), kind: 'is-selected' },
      ].filter(({ ridge }) => ridge),
    )

    /** Names from the most important down. A name that would overlap is left out. */
    const labels = computed(() => {
      const wanted = [
        ...focus.value.map(({ ridge }) => ridge),
        ...ridges.value.filter(({ id, peak }) => peak.height >= LABEL_FROM && store.visibleIds.has(id)),
      ]
      const placed = []
      for (const ridge of wanted) {
        const half = ridge.peak.name.length * 3.3
        const middle = Math.min(Math.max(ridge.x, half + 4), size.width - half - 4)
        const overlaps = placed.some(
          (label) => Math.abs(label.x - middle) < label.half + half + LABEL_GAP,
        )
        if (!overlaps) {
          placed.push({ id: ridge.id, name: ridge.peak.name, x: middle, y: ridge.top - 7, half })
        }
      }
      return placed
    })

    const centre = computed(() => {
      if (ui.mapLng === null) return null
      return Math.min(Math.max(x.value(ui.mapLng), MARGIN.left), size.width - MARGIN.right)
    })

    function nearest({ offsetX, offsetY }) {
      let best = null
      let bestDistance = HIT_DISTANCE
      for (const ridge of ridges.value) {
        if (!store.visibleIds.has(ridge.id)) continue
        const distance = Math.hypot(ridge.x - offsetX, (ridge.top - offsetY) * 0.6)
        if (distance < bestDistance) [best, bestDistance] = [ridge.id, distance]
      }
      return best
    }
    const onMove = (event) => (store.hoveredId = nearest(event))
    const onClick = (event) => {
      const id = nearest(event)
      if (id) store.select(id)
    }

    return { store, element, size, ridges, ridgeClass, focus, labels, centre, y, onMove, onClick }
  },
  template: /* html */ `
    <div
      ref="element" class="skyline" tabindex="0" role="group"
      aria-label="Skyline of the range from west to east. Use the left and right arrow keys to move between peaks."
      @keydown.left.prevent="store.step(store.westToEast, -1)"
      @keydown.right.prevent="store.step(store.westToEast, 1)"
    >
      <svg
        :width="size.width" :height="size.height" aria-hidden="true"
        :class="{ 'is-pointing': store.hoveredId }"
        @pointermove="onMove" @pointerleave="store.hoveredId = null" @click="onClick"
      >
        <g class="levels">
          <template v-for="height in [6000, 7000, 8000]" :key="height">
            <line x1="0" :x2="size.width - 44" :y1="y(height)" :y2="y(height)" />
            <text :x="size.width - 8" :y="y(height) + 4" text-anchor="end">{{ height.toLocaleString('en-GB') }}</text>
          </template>
        </g>
        <g v-for="ridge in ridges" :key="ridge.id" class="ridge" :class="ridgeClass(ridge)">
          <path class="face" :d="ridge.outline" /><path class="shade" :d="ridge.shade" />
        </g>
        <g v-for="{ ridge, kind } in focus" :key="kind" class="ridge" :class="kind">
          <path class="face" :d="ridge.outline" /><path class="shade" :d="ridge.shade" />
        </g>
        <g class="names">
          <text v-for="label in labels" :key="label.id" :x="label.x" :y="label.y" text-anchor="middle">{{ label.name }}</text>
        </g>
        <path v-if="centre !== null" class="centre" :d="'M' + centre + ' ' + (size.height - 7) + 'l5 7h-10Z'" />
      </svg>
      <span class="sr-only" aria-live="polite">{{ store.selected?.name }}</span>
    </div>
  `,
}
