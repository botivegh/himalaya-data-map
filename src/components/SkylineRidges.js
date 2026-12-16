import { usePeaksStore } from '../stores/peaks-store.js'

/**
 * The 392 ridges, apart from the rest of the skyline. They redraw only when the
 * size, year or filter changes, and not on every pointer or camera move.
 */
export default {
  name: 'SkylineRidges',
  props: { ridges: { type: Array, required: true } },
  setup() {
    const store = usePeaksStore()
    const ridgeClass = ({ id }) => {
      const { climbed, climbers } = store.snapshot.get(id)
      return {
        'is-open': !climbed,
        'is-active': climbers > 0,
        'is-hidden': !store.visibleIds.has(id),
      }
    }
    return { ridgeClass }
  },
  template: /* html */ `
    <g>
      <g v-for="ridge in ridges" :key="ridge.id" class="ridge" :class="ridgeClass(ridge)">
        <path class="face" :d="ridge.outline" /><path class="shade" :d="ridge.shade" />
      </g>
    </g>
  `,
}
