import { computed } from 'vue'
import { useUiStore } from '../stores/ui-store.js'

/** Small arrow below the skyline at the longitude of the map centre. Moves with the camera. */
export default {
  name: 'SkylinePosition',
  props: {
    scale: { type: Function, required: true },
    range: { type: Array, required: true }, // [lowest x, highest x]
    base: { type: Number, required: true },
  },
  setup(props) {
    const ui = useUiStore()
    const path = computed(() => {
      if (ui.mapLng === null) return ''
      const [low, high] = props.range
      const x = Math.min(Math.max(props.scale(ui.mapLng), low), high)
      return `M${x.toFixed(1)} ${props.base - 7}l5 7h-10Z`
    })
    return { path }
  },
  template: /* html */ `<path class="centre" :d="path" />`,
}
