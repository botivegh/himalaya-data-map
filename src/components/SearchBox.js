import { computed, ref, watch } from 'vue'
import { usePeaksStore } from '../stores/peaks-store.js'
import { formatMetres, normalise } from '../utils/format.js'
import AppIcon from './AppIcon.js'

const MAX_RESULTS = 8

/** Combobox that follows the ARIA pattern: arrow keys move, Enter selects, Escape closes. */
export default {
  name: 'SearchBox',
  components: { AppIcon },
  setup() {
    const store = usePeaksStore()
    const query = ref('')
    const open = ref(false)
    const active = ref(0)

    const index = computed(() =>
      store.peaks.map((peak) => ({
        peak,
        name: normalise(peak.name),
        text: normalise([peak.name, peak.altName, peak.range].filter(Boolean).join(' ')),
      })),
    )

    // Peaks are sorted by height, so the tallest match comes first in each group.
    const results = computed(() => {
      const needle = normalise(query.value.trim())
      if (!needle) return store.peaks.slice(0, MAX_RESULTS)
      const rank = ({ name, text }) =>
        name.startsWith(needle) ? 0 : name.includes(needle) ? 1 : text.includes(needle) ? 2 : 3
      return index.value
        .map((entry) => ({ peak: entry.peak, rank: rank(entry) }))
        .filter((entry) => entry.rank < 3)
        .sort((a, b) => a.rank - b.rank)
        .slice(0, MAX_RESULTS)
        .map((entry) => entry.peak)
    })
    watch(results, () => (active.value = 0))

    function choose(peak) {
      if (!peak) return
      store.select(peak.id)
      query.value = ''
      open.value = false
    }
    function move(offset) {
      open.value = true
      const { length } = results.value
      if (length) active.value = (active.value + offset + length) % length
    }
    return { query, open, active, results, choose, move, formatMetres }
  },
  template: /* html */ `
    <div class="search" @focusout="open = false">
      <AppIcon name="search" />
      <input
        v-model="query"
        type="search"
        role="combobox"
        placeholder="Find a peak"
        aria-label="Find a peak"
        aria-autocomplete="list"
        aria-controls="search-results"
        :aria-expanded="open"
        :aria-activedescendant="open && results.length ? 'result-' + active : null"
        autocomplete="off"
        @focus="open = true"
        @input="open = true"
        @keydown.down.prevent="move(1)"
        @keydown.up.prevent="move(-1)"
        @keydown.enter="choose(results[active])"
        @keydown.esc="open = false"
      />
      <ul v-show="open" id="search-results" role="listbox" aria-label="Peaks">
        <li
          v-for="(peak, i) in results"
          :id="'result-' + i"
          :key="peak.id"
          role="option"
          :aria-selected="i === active"
          @mousemove="active = i"
          @mousedown.prevent="choose(peak)"
        >
          <span>{{ peak.name }}<small v-if="peak.altName">{{ peak.altName }}</small></span>
          <span class="num">{{ formatMetres(peak.height) }}</span>
        </li>
        <li v-if="!results.length" class="search-empty">No peak has this name. Try a range, such as Khumbu.</li>
      </ul>
    </div>
  `,
}
