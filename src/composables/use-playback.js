import { onBeforeUnmount, watch } from 'vue'
import { usePeaksStore } from '../stores/peaks-store.js'

const BUSY_YEAR_MS = 480
const QUIET_YEAR_MS = 110 // most years before 1950 have no expeditions

/** Steps through the years while the store is in the playing state. */
export function usePlayback() {
  const store = usePeaksStore()
  let timer = null

  function tick() {
    const { lastYear } = store.meta
    if (store.year >= lastYear) {
      store.playing = false
      return
    }
    store.setYear(store.year + 1)
    timer = setTimeout(tick, store.yearSummary.climbers ? BUSY_YEAR_MS : QUIET_YEAR_MS)
  }

  watch(
    () => store.playing,
    (playing) => {
      clearTimeout(timer)
      if (!playing) return
      if (store.year === null || store.year >= store.meta.lastYear) {
        store.setYear(store.meta.firstYear)
      }
      timer = setTimeout(tick, QUIET_YEAR_MS)
    },
  )
  onBeforeUnmount(() => clearTimeout(timer))
}
