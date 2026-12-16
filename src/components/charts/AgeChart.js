import { computed, ref } from 'vue'
import { useSize } from '../../composables/use-size.js'
import { formatShare, plural } from '../../utils/format.js'
import { barPath, linear } from '../../utils/scale.js'

const BASE = 84

export default {
  name: 'AgeChart',
  props: {
    counts: { type: Array, required: true },
    bins: { type: Array, required: true }, // lower edge of each five-year group
  },
  setup(props) {
    const { element, size } = useSize()
    const hovered = ref(null)
    const total = computed(() => props.counts.reduce((a, b) => a + b, 0))
    const largest = computed(() => props.counts.indexOf(Math.max(...props.counts)))
    const x = computed(() => linear([0, props.counts.length], [0, size.width]))

    const bars = computed(() => {
      const y = linear([0, Math.max(1, ...props.counts)], [BASE, 8])
      const width = Math.min(24, Math.max(2, x.value(1) - 2))
      return props.counts.map((count, i) => {
        const middle = x.value(i + 0.5)
        return { middle, path: barPath(middle - width / 2, y(count), width, BASE - y(count)) }
      })
    })
    const readout = computed(() => {
      if (!total.value) return 'No ages in the data.'
      const i = hovered.value ?? largest.value
      const lead = hovered.value === null ? 'Largest group, ' : ''
      const count = props.counts[i]
      return `${lead}${props.bins[i]} to ${props.bins[i] + 4} years: ${plural(count, 'climber')} (${formatShare(count, total.value)})`
    })
    const onMove = ({ offsetX }) => {
      const i = Math.floor(x.value.invert(offsetX))
      hovered.value = Math.min(props.counts.length - 1, Math.max(0, i))
    }
    return { element, size, bars, readout, hovered, onMove, BASE }
  },
  template: /* html */ `
    <figure class="chart">
      <div ref="element" class="chart-area">
        <svg
          :width="size.width" height="104" role="img" :aria-label="'Age of climbers. ' + readout"
          @pointermove="onMove" @pointerleave="hovered = null"
        >
          <path
            v-for="(bar, i) in bars" :key="i" :d="bar.path" class="fill-summits"
            :class="{ 'is-faded': hovered !== null && hovered !== i }"
          />
          <line class="baseline" x1="0" :x2="size.width" :y1="BASE" :y2="BASE" />
          <g class="axis">
            <template v-for="(bar, i) in bars" :key="i">
              <text v-if="bins[i] % 10 === 0" :x="bar.middle" :y="BASE + 16" text-anchor="middle">{{ bins[i] }}</text>
            </template>
          </g>
        </svg>
      </div>
      <figcaption>{{ readout }}</figcaption>
    </figure>
  `,
}
