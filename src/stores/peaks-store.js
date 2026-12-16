import { defineStore } from 'pinia'
import { markRaw } from 'vue'
import { FILTERS } from '../constants/filters.js'

const EMPTY_YEAR = { climbers: 0, summits: 0, deaths: 0, peaks: 0, firstAscents: [] }

export const usePeaksStore = defineStore('peaks-store', {
  state: () => ({
    status: 'loading', // 'loading' | 'ready' | 'error'
    meta: null,
    peaks: [], // tallest first
    selectedId: null,
    hoveredId: null,
    filterId: 'all',
    year: null, // null = all years
    playing: false,
  }),

  getters: {
    byId: (state) => new Map(state.peaks.map((peak) => [peak.id, peak])),
    selected() {
      return this.byId.get(this.selectedId) ?? null
    },
    hovered() {
      return this.byId.get(this.hoveredId) ?? null
    },

    filter: (state) => FILTERS.find((filter) => filter.id === state.filterId),
    visible: (state) => state.peaks.filter(state.filter.test),
    visibleIds() {
      return new Set(this.visible.map((peak) => peak.id))
    },
    westToEast() {
      return [...this.visible].sort((a, b) => a.lng - b.lng)
    },

    years: (state) =>
      state.meta
        ? Array.from(
            { length: state.meta.lastYear - state.meta.firstYear + 1 },
            (_, i) => state.meta.firstYear + i,
          )
        : [],

    totals: (state) =>
      state.peaks.reduce(
        (sum, { stats }) => ({
          climbers: sum.climbers + (stats?.climbers ?? 0),
          summits: sum.summits + (stats?.summits ?? 0),
          deaths: sum.deaths + (stats?.deaths ?? 0),
        }),
        { climbers: 0, summits: 0, deaths: 0 },
      ),

    /** year -> totals over all peaks, plus the peaks first climbed in that year */
    byYear() {
      const index = new Map(
        this.years.map((year) => [year, { ...EMPTY_YEAR, firstAscents: [] }]),
      )
      for (const peak of this.peaks) {
        for (const [year, climbers, summits, deaths] of peak.stats?.years ?? []) {
          const total = index.get(year)
          total.climbers += climbers
          total.summits += summits
          total.deaths += deaths
          total.peaks += 1
        }
        index.get(peak.firstAscent?.year)?.firstAscents.push(peak)
      }
      return index
    },
    yearSummary() {
      return this.byYear.get(this.year) ?? EMPTY_YEAR
    },

    /** What each peak looks like at the selected year. Drives the map and the skyline. */
    snapshot(state) {
      return new Map(
        state.peaks.map((peak) => {
          const ascent = peak.firstAscent?.year
          if (state.year === null) {
            return [peak.id, { climbed: Boolean(ascent), climbers: 0, deaths: 0 }]
          }
          const row = peak.stats?.years.find(([year]) => year === state.year)
          return [
            peak.id,
            { climbed: ascent <= state.year, climbers: row?.[1] ?? 0, deaths: row?.[3] ?? 0 },
          ]
        }),
      )
    },
  },

  actions: {
    async load() {
      try {
        const response = await fetch('./assets/data/peaks.json')
        if (!response.ok) throw new Error(`peaks.json: HTTP ${response.status}`)
        const { meta, peaks } = await response.json()
        this.meta = meta
        this.peaks = markRaw(peaks) // static data, no need for deep reactivity
        this.status = 'ready'
      } catch (error) {
        console.error(error)
        this.status = 'error'
      }
    },
    select(id) {
      this.selectedId = this.byId.has(id) ? id : null
    },
    /** Move to the neighbour in a list, for example the next peak to the east. */
    step(list, offset) {
      const index = list.findIndex((peak) => peak.id === this.selectedId)
      const next = index === -1 ? list[0] : list[index + offset]
      if (next) this.select(next.id)
    },
    setYear(year) {
      this.year = year
    },
  },
})
