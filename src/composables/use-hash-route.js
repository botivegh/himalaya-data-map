import { onBeforeUnmount, onMounted, watch } from 'vue'
import { usePeaksStore } from '../stores/peaks-store.js'
import { useUiStore } from '../stores/ui-store.js'

/** Links such as #/peak/EVER work on a static bucket, with no server rewrites. */
export function useHashRoute() {
  const peaks = usePeaksStore()
  const ui = useUiStore()

  function read() {
    const [, page, id] = location.hash.split('/')
    ui.aboutOpen = page === 'about'
    if (page !== 'about') peaks.select(page === 'peak' ? id : null)
  }

  const currentHash = () => {
    if (ui.aboutOpen) return '#/about'
    return peaks.selectedId ? `#/peak/${peaks.selectedId}` : '#/'
  }

  onMounted(() => window.addEventListener('hashchange', read))
  onBeforeUnmount(() => window.removeEventListener('hashchange', read))

  watch(() => peaks.status === 'ready', (ready) => ready && read(), { immediate: true })
  watch(currentHash, (hash) => {
    if (peaks.status === 'ready' && location.hash !== hash) location.hash = hash
  })
}
