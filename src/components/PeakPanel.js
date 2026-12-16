import { computed, nextTick, ref, watch } from 'vue'
import { usePeaksStore } from '../stores/peaks-store.js'
import { formatList, formatMetres, formatNumber, formatShare } from '../utils/format.js'
import AgeChart from './charts/AgeChart.js'
import ExpeditionChart from './charts/ExpeditionChart.js'
import RankBars from './charts/RankBars.js'
import AppIcon from './AppIcon.js'

export default {
  name: 'PeakPanel',
  components: { AgeChart, AppIcon, ExpeditionChart, RankBars },
  props: { peak: { type: Object, required: true } },
  setup(props) {
    const store = usePeaksStore()
    const scroller = ref(null)
    const stats = computed(() => props.peak.stats)
    const rank = computed(() => store.peaks.indexOf(props.peak) + 1)

    const ascentDate = computed(() => {
      const { date, year } = props.peak.firstAscent
      return [date, year].filter(Boolean).join(' ')
    })
    const ascentClimbers = computed(() => {
      const climbers = props.peak.firstAscent?.climbers
      return climbers ? formatList(climbers.split(/,\s*/)) : null
    })
    const people = computed(() => [
      ['Used oxygen', stats.value.oxygen],
      ['Hired staff', stats.value.hired],
      ['Women', stats.value.women],
    ])
    const seasons = computed(() =>
      store.meta.seasons.map((name, i) => [name, stats.value.seasons[i]]),
    )

    watch(() => props.peak, () => nextTick(() => scroller.value?.scrollTo(0, 0)))

    return {
      store, scroller, stats, rank, ascentDate, ascentClimbers, people, seasons,
      formatMetres, formatNumber, formatShare,
    }
  },
  template: /* html */ `
    <article class="card panel" :aria-label="peak.name">
      <header :class="{ 'has-photo': peak.photo }">
        <img v-if="peak.photo" :key="peak.id" :src="'./assets/images/peakimg/' + peak.id + '.jpg'" :alt="'Photo of ' + peak.name" />
        <button class="icon-button close" aria-label="Close" @click="store.select(null)"><AppIcon name="close" /></button>
        <div class="sign">
          <h1>{{ peak.name }}</h1>
          <span class="num">{{ formatMetres(peak.height) }}</span>
        </div>
      </header>

      <div ref="scroller" class="panel-body" tabindex="0">
        <p class="place">
          {{ peak.range }}<template v-if="peak.altName">. Also called {{ peak.altName }}</template>.
          Number {{ rank }} of {{ store.peaks.length }} by height.
        </p>

        <section v-if="peak.firstAscent" class="ascent">
          <h2>First ascent</h2>
          <strong>{{ ascentDate }}</strong>
          <p v-if="ascentClimbers">{{ ascentClimbers }}<template v-if="peak.firstAscent.country"> ({{ peak.firstAscent.country }})</template></p>
          <p v-else>The database does not name the climbers.</p>
        </section>
        <section v-else class="ascent">
          <h2>First ascent</h2>
          <strong>Unclimbed</strong>
          <p>The database has no recorded summit{{ peak.open ? '.' : ', and the peak was not open for expeditions.' }}</p>
        </section>

        <template v-if="stats">
          <dl class="figures">
            <div><dt>Climbers</dt><dd>{{ formatNumber(stats.climbers) }}</dd></div>
            <div>
              <dt>Reached the summit</dt><dd>{{ formatShare(stats.summits, stats.climbers) }}</dd>
              <dd class="detail">{{ formatNumber(stats.summits) }} climbers<br />{{ formatShare(store.totals.summits, store.totals.climbers) }} on all peaks</dd>
            </div>
            <div>
              <dt>Died</dt><dd>{{ formatShare(stats.deaths, stats.climbers) }}</dd>
              <dd class="detail">{{ formatNumber(stats.deaths) }} climbers<br />{{ formatShare(store.totals.deaths, store.totals.climbers) }} on all peaks</dd>
            </div>
          </dl>

          <section>
            <h2>Expeditions by year</h2>
            <ExpeditionChart :key="peak.id" :years="stats.years" :last-year="store.meta.lastYear" :marked-year="store.year" />
          </section>
          <section>
            <h2>Who climbed</h2>
            <RankBars :rows="people" :total="stats.climbers" />
          </section>
          <section>
            <h2>Age</h2>
            <AgeChart :key="peak.id" :counts="stats.ages" :bins="store.meta.ageBins" />
          </section>
          <section>
            <h2>Season</h2>
            <RankBars :rows="seasons" :total="stats.climbers" />
          </section>
          <section>
            <h2>Nationality <small v-if="stats.nationCount > stats.nations.length">Top {{ stats.nations.length }} of {{ stats.nationCount }}</small></h2>
            <RankBars :rows="stats.nations" />
          </section>
          <section v-if="stats.causes.length">
            <h2>Causes of death</h2>
            <RankBars :rows="stats.causes" tone="deaths" />
          </section>
        </template>
        <p v-else class="empty">No expedition to this peak is in the data.</p>

        <section v-if="peak.route || peak.note || peak.about">
          <h2>Background</h2>
          <p v-if="peak.route">Most used route: {{ peak.route }}</p>
          <p v-if="peak.note">{{ peak.note }}</p>
          <p v-for="paragraph in peak.about" :key="paragraph">{{ paragraph }}</p>
        </section>
      </div>

      <footer>
        <button class="button" @click="store.step(store.westToEast, -1)"><AppIcon name="west" /> West</button>
        <span>Next peak along the range</span>
        <button class="button" @click="store.step(store.westToEast, 1)">East <AppIcon name="east" /></button>
      </footer>
    </article>
  `,
}
