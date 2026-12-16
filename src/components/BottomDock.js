import { FILTERS } from '../constants/filters.js'
import { usePeaksStore } from '../stores/peaks-store.js'
import { plural } from '../utils/format.js'
import SkylineChart from './SkylineChart.js'
import TimelineBar from './TimelineBar.js'

export default {
  name: 'BottomDock',
  components: { SkylineChart, TimelineBar },
  setup: () => ({ store: usePeaksStore(), FILTERS, plural }),
  template: /* html */ `
    <section class="dock" aria-label="Skyline and timeline">
      <div class="dock-bar">
        <div class="segments" role="group" aria-label="Filter the peaks">
          <button
            v-for="filter in FILTERS" :key="filter.id"
            :aria-pressed="store.filterId === filter.id" @click="store.filterId = filter.id"
          >{{ filter.label }}</button>
        </div>
        <span class="count">{{ plural(store.visible.length, 'peak') }}, west to east</span>
      </div>
      <SkylineChart />
      <TimelineBar />
    </section>
  `,
}
