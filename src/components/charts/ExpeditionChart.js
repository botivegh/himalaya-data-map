import { computed, ref } from 'vue'
import { useSize } from '../../composables/use-size.js'
import { formatNumber, plural } from '../../utils/format.js'
import { barPath, linear, niceMax } from '../../utils/scale.js'

const PLOT = { top: 8, bottom: 104, left: 34 }
const DEATHS_Y = 120
const AXIS_Y = 146

/** Climbers per year, the part that reached the summit, and a row of dots for deaths. */
export default {
  name: 'ExpeditionChart',
  props: {
    years: { type: Array, required: true }, // [year, climbers, summits, deaths]
    lastYear: { type: Number, required: true },
    markedYear: { type: Number, default: null },
  },
  setup(props) {
    const { element, size } = useSize()
    const hovered = ref(null)

    const firstYear = computed(() => Math.floor(props.years[0][0] / 10) * 10)
    const x = computed(() =>
      linear([firstYear.value, props.lastYear + 1], [PLOT.left, size.width]),
    )
    const max = computed(() => niceMax(Math.max(...props.years.map(([, climbers]) => climbers))))
    const y = computed(() => linear([0, max.value], [PLOT.bottom, PLOT.top]))

    const bars = computed(() => {
      const slot = x.value(1) - x.value(0)
      const width = Math.min(24, Math.max(1.5, slot - (slot > 6 ? 2 : 1)))
      return props.years.map(([year, climbers, summits, deaths]) => {
        const left = x.value(year) + (slot - width) / 2
        const bar = (value) => barPath(left, y.value(value), width, PLOT.bottom - y.value(value))
        return {
          year,
          climbers,
          summits,
          deaths,
          middle: left + width / 2,
          climbersPath: bar(climbers),
          summitsPath: bar(summits),
          radius: deaths ? Math.min(7, 1.5 + Math.sqrt(deaths)) : 0,
        }
      })
    })

    const ticks = computed(() => {
      const span = props.lastYear - firstYear.value
      const step = span > 60 ? 20 : span > 25 ? 10 : 5
      const start = Math.ceil(firstYear.value / step) * step
      return Array.from(
        { length: Math.floor((props.lastYear - start) / step) + 1 },
        (_, i) => start + i * step,
      )
    })

    const current = computed(
      () => bars.value.find((bar) => bar.year === (hovered.value ?? props.markedYear)) ?? null,
    )
    const readout = computed(() => {
      const bar = current.value
      if (!bar) return 'Point at a year for its numbers'
      return `${bar.year}: ${plural(bar.climbers, 'climber')}, ${plural(bar.summits, 'summit')}, ${plural(bar.deaths, 'death')}`
    })

    /** Snap to the nearest year with data, so thin bars are easy to hit. */
    function onMove(event) {
      const year = x.value.invert(event.offsetX) - 0.5
      hovered.value = bars.value.reduce((best, bar) =>
        Math.abs(bar.year - year) < Math.abs(best.year - year) ? bar : best,
      ).year
    }

    return { element, size, bars, ticks, x, y, max, current, readout, hovered, onMove, formatNumber, PLOT, DEATHS_Y, AXIS_Y }
  },
  template: /* html */ `
    <figure class="chart">
      <div class="legend">
        <span class="key is-climbers">Climbers</span>
        <span class="key is-summits">Reached the summit</span>
        <span class="key is-deaths">Deaths</span>
      </div>
      <div ref="element" class="chart-area">
        <svg
          :width="size.width" height="152" role="img"
          aria-label="Climbers, summits and deaths for each year. The table below has the numbers."
          @pointermove="onMove" @pointerleave="hovered = null"
        >
          <g class="grid">
            <template v-for="value in [0, max / 2, max]" :key="value">
              <line :x1="PLOT.left" :x2="size.width" :y1="y(value)" :y2="y(value)" />
              <text v-if="Number.isInteger(value)" :x="PLOT.left - 6" :y="y(value) + 4" text-anchor="end">{{ formatNumber(value) }}</text>
            </template>
          </g>
          <line v-if="current" class="crosshair" :x1="current.middle" :x2="current.middle" :y1="PLOT.top" :y2="DEATHS_Y" />
          <g v-for="bar in bars" :key="bar.year">
            <path class="fill-climbers" :d="bar.climbersPath" />
            <path class="fill-summits" :d="bar.summitsPath" />
            <circle v-if="bar.radius" class="fill-deaths" :cx="bar.middle" :cy="DEATHS_Y" :r="bar.radius" />
          </g>
          <g class="axis">
            <text v-for="year in ticks" :key="year" :x="x(year + 0.5)" :y="AXIS_Y" text-anchor="middle">{{ year }}</text>
          </g>
        </svg>
      </div>
      <figcaption>{{ readout }}</figcaption>
      <details>
        <summary>Show as a table</summary>
        <table>
          <thead><tr><th>Year</th><th>Climbers</th><th>Summits</th><th>Deaths</th></tr></thead>
          <tbody>
            <tr v-for="bar in bars" :key="bar.year">
              <td>{{ bar.year }}</td><td>{{ bar.climbers }}</td><td>{{ bar.summits }}</td><td>{{ bar.deaths }}</td>
            </tr>
          </tbody>
        </table>
      </details>
    </figure>
  `,
}
