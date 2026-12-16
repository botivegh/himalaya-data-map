import { computed } from 'vue'
import { usePlayback } from '../composables/use-playback.js'
import { usePeaksStore } from '../stores/peaks-store.js'
import { formatList, plural } from '../utils/format.js'
import AppIcon from './AppIcon.js'

const MAX_NAMES = 3

/** Year scrubber. A native range input lies over the bars, so keyboard and touch just work. */
export default {
  name: 'TimelineBar',
  components: { AppIcon },
  setup() {
    const store = usePeaksStore()
    usePlayback()

    const bars = computed(() => {
      const rows = [...store.byYear].map(([year, total]) => ({ year, ...total }))
      const max = Math.max(...rows.map((row) => row.climbers))
      return rows.map((row) => ({
        year: row.year,
        climbers: `${(row.climbers / max) * 100}%`,
        summits: `${(row.summits / max) * 100}%`,
      }))
    })

    const caption = computed(() => {
      const { climbers, peaks, summits, deaths, firstAscents } = store.yearSummary
      if (store.year === null) return 'All years. Move the slider or press play.'
      if (!climbers && !firstAscents.length) return 'No expedition in the data.'
      const parts = [
        `${plural(climbers, 'climber')} on ${plural(peaks, 'peak')}, ${plural(summits, 'summit')}, ${plural(deaths, 'death')}.`,
      ]
      if (firstAscents.length) {
        const names = firstAscents.slice(0, MAX_NAMES).map((peak) => peak.name)
        const rest = firstAscents.length - names.length
        parts.push(`First climbed: ${formatList(rest ? [...names, `${rest} more`] : names)}.`)
      }
      if (store.year === store.meta.lastYear) parts.push('Expedition data for spring only.')
      return parts.join(' ')
    })

    function onSlide(event) {
      store.playing = false
      store.setYear(Number(event.target.value))
    }
    function reset() {
      store.playing = false
      store.setYear(null)
    }
    return { store, bars, caption, onSlide, reset }
  },
  template: /* html */ `
    <div class="timeline">
      <button class="play" :aria-label="store.playing ? 'Pause' : 'Play the years'" @click="store.playing = !store.playing">
        <AppIcon :name="store.playing ? 'pause' : 'play'" />
      </button>
      <output class="year num">{{ store.year ?? store.meta.firstYear + '–' + store.meta.lastYear }}</output>
      <div class="years">
        <div class="year-bars" aria-hidden="true">
          <span
            v-for="bar in bars" :key="bar.year"
            :class="{ 'is-future': store.year !== null && bar.year > store.year }"
          >
            <i class="bg-climbers" :style="{ height: bar.climbers }"></i>
            <i class="bg-summits" :style="{ height: bar.summits }"></i>
          </span>
        </div>
        <input
          type="range" aria-label="Year" :min="store.meta.firstYear" :max="store.meta.lastYear"
          :value="store.year ?? store.meta.lastYear" :class="{ 'is-idle': store.year === null }" @input="onSlide"
        />
      </div>
      <p class="caption">{{ caption }}</p>
      <button v-if="store.year !== null" class="button" @click="reset">All years</button>
    </div>
  `,
}
