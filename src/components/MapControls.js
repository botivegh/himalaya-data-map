import { LIGHTS } from '../constants/map.js'
import { usePeaksStore } from '../stores/peaks-store.js'
import { useUiStore } from '../stores/ui-store.js'
import AppIcon from './AppIcon.js'

export default {
  name: 'MapControls',
  components: { AppIcon },
  emits: ['orbit', 'overview', 'refocus', 'capture'],
  setup: () => ({ peaks: usePeaksStore(), ui: useUiStore(), LIGHTS }),
  template: /* html */ `
    <div class="controls">
      <div class="control-group" role="group" aria-label="Light">
        <button
          v-for="light in LIGHTS" :key="light.id" class="icon-button" :title="light.label" :aria-label="light.label"
          :aria-pressed="ui.light === light.id" @click="ui.light = light.id"
        ><AppIcon :name="light.id" /></button>
      </div>
      <div class="control-group">
        <button class="icon-button" title="Turn the view" aria-label="Turn the view" :aria-pressed="ui.orbiting" @click="$emit('orbit')"><AppIcon name="orbit" /></button>
        <button v-if="peaks.selected" class="icon-button" title="Back to this peak" aria-label="Back to this peak" @click="$emit('refocus')"><AppIcon name="target" /></button>
        <button class="icon-button" title="Show the whole range" aria-label="Show the whole range" @click="$emit('overview')"><AppIcon name="overview" /></button>
      </div>
      <div class="control-group">
        <button class="icon-button" title="Save a picture" aria-label="Save a picture" @click="$emit('capture')"><AppIcon name="camera" /></button>
        <button class="icon-button" title="About the data" aria-label="About the data" @click="ui.aboutOpen = true"><AppIcon name="info" /></button>
      </div>
    </div>
  `,
}
