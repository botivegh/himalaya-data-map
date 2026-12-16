import { usePeaksStore } from '../stores/peaks-store.js'
import { formatNumber } from '../utils/format.js'
import AppIcon from './AppIcon.js'

export default {
  name: 'IntroCard',
  components: { AppIcon },
  setup: () => ({ store: usePeaksStore(), formatNumber }),
  template: /* html */ `
    <section class="card intro">
      <h1>Every recorded climb in the Nepal Himalaya</h1>
      <p>
        {{ formatNumber(store.peaks.length) }} peaks and
        {{ formatNumber(store.totals.climbers) }} expedition members,
        from {{ store.meta.firstYear }} to {{ store.meta.lastYear }}.
      </p>
      <div class="intro-actions">
        <button class="button is-primary" @click="store.select('EVER')">Fly to Everest</button>
        <button class="button" @click="store.playing = true">
          <AppIcon name="play" /> Replay the history
        </button>
      </div>
    </section>
  `,
}
