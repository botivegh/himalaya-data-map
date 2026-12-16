import { computed, ref } from 'vue'
import AboutDialog from './components/AboutDialog.js'
import BottomDock from './components/BottomDock.js'
import IntroCard from './components/IntroCard.js'
import MapControls from './components/MapControls.js'
import MapView from './components/MapView.js'
import PeakPanel from './components/PeakPanel.js'
import SearchBox from './components/SearchBox.js'
import { useHashRoute } from './composables/use-hash-route.js'
import { usePeaksStore } from './stores/peaks-store.js'
import { useUiStore } from './stores/ui-store.js'

export default {
  name: 'App',
  components: { AboutDialog, BottomDock, IntroCard, MapControls, MapView, PeakPanel, SearchBox },
  setup() {
    const peaks = usePeaksStore()
    const ui = useUiStore()
    const map = ref(null)
    const showIntro = computed(() => !peaks.selected && peaks.year === null && !peaks.playing)

    peaks.load()
    useHashRoute()

    async function savePicture() {
      const url = URL.createObjectURL(await map.value.capture())
      const place = (peaks.selected?.name ?? 'overview').toLowerCase().replace(/\W+/g, '-')
      const link = document.createElement('a')
      Object.assign(link, { href: url, download: `himalaya-${place}.png` }).click()
      URL.revokeObjectURL(url)
    }
    return { peaks, ui, map, showIntro, savePicture }
  },
  template: /* html */ `
    <main v-if="peaks.status === 'ready'" :class="{ 'has-panel': peaks.selected }">
      <MapView ref="map" />
      <div class="side">
        <SearchBox />
        <Transition name="slide" mode="out-in">
          <PeakPanel v-if="peaks.selected" :peak="peaks.selected" />
          <IntroCard v-else-if="showIntro" />
        </Transition>
      </div>
      <MapControls
        @orbit="map.setOrbit(!ui.orbiting)" @overview="map.overview()" @refocus="map.refocus()" @capture="savePicture"
      />
      <BottomDock />
      <AboutDialog />
    </main>

    <Transition name="fade">
      <div v-if="peaks.status === 'error' || ui.mapStatus === 'error'" class="cover" role="alert">
        <p v-if="peaks.status === 'error'">The peak data did not load. Check the connection and reload the page.</p>
        <p v-else>Mapbox refused the access token. Check the token and its URL restrictions.</p>
      </div>
      <div v-else-if="ui.mapStatus === 'loading'" class="cover">
        <svg viewBox="0 0 60 52" aria-hidden="true"><path d="M30 5 55 46H5Z" pathLength="1" /></svg>
        <p>Loading the Himalaya</p>
      </div>
    </Transition>
  `,
}
