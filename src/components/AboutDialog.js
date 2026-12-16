import { onMounted, ref, watch } from 'vue'
import { usePeaksStore } from '../stores/peaks-store.js'
import { useUiStore } from '../stores/ui-store.js'
import AppIcon from './AppIcon.js'

/** The native <dialog> gives focus handling, Escape and the backdrop for free. */
export default {
  name: 'AboutDialog',
  components: { AppIcon },
  setup() {
    const store = usePeaksStore()
    const ui = useUiStore()
    const dialog = ref(null)
    const sync = () => (ui.aboutOpen ? dialog.value.showModal() : dialog.value.close())
    onMounted(() => ui.aboutOpen && sync())
    watch(() => ui.aboutOpen, sync, { flush: 'post' })
    return { store, ui, dialog }
  },
  template: /* html */ `
    <dialog ref="dialog" class="about" @close="ui.aboutOpen = false" @click.self="ui.aboutOpen = false">
      <div>
        <button class="icon-button close" aria-label="Close" @click="ui.aboutOpen = false"><AppIcon name="close" /></button>
        <h1>About this map</h1>
        <p>
          The numbers come from the <a href="https://www.himalayandatabase.com/" target="_blank" rel="noopener">Himalayan Database</a>,
          which records expeditions in the Nepal Himalaya. This map uses expedition members up to spring {{ store.meta.lastYear }}.
        </p>
        <h2>How to read it</h2>
        <ul>
          <li>“Climbers” are expedition members, including hired staff. A person counts once for each expedition.</li>
          <li>An outlined peak had no recorded summit at that time.</li>
          <li>In the timeline, a ring shows how many climbers were on a peak that year. A red ring means that at least one person died. On the skyline, peaks with climbers have a blue face.</li>
          <li>{{ store.meta.unmapped }} peaks in the database are not on the map, because no reliable position was found.</li>
          <li>The terrain is drawn 15% taller than it is, and more from far away.</li>
        </ul>
        <h2>Sources</h2>
        <ul>
          <li>Expedition members: Himalayan Database, as published by <a href="https://github.com/rfordatascience/tidytuesday/tree/main/data/2020/2020-09-22" target="_blank" rel="noopener">TidyTuesday</a></li>
          <li>
            Positions: OpenStreetMap contributors,
            <a href="https://peakvisor.com/adm/nepal.html" target="_blank" rel="noopener">PeakVisor</a>,
            <a href="https://www.explorehimalaya.com/peak-climbing-resources/identified-peaks-of-nepal/" target="_blank" rel="noopener">Explore Himalaya</a>,
            <a href="https://www.culturaltreks.com/expedition-information/peak-openedfor-expedition-2.html" target="_blank" rel="noopener">Cultural Treks</a>
          </li>
          <li>Everest photo: <a href="https://commons.wikimedia.org/wiki/File:Everest_North_Face_toward_Base_Camp_Tibet_Luca_Galuzzi_2006.jpg" target="_blank" rel="noopener">Luca Galuzzi</a>, CC BY-SA 2.5, resized</li>
        </ul>
        <p>Made by Boti Vegh. <a href="https://github.com/botivegh/himalaya-data-map" target="_blank" rel="noopener">See the code on GitHub</a>.</p>
      </div>
    </dialog>
  `,
}
