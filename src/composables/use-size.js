import { onBeforeUnmount, onMounted, reactive, ref } from 'vue'

/** Live size of an element, so SVG charts draw in real pixels. */
export function useSize() {
  const element = ref(null)
  const size = reactive({ width: 0, height: 0 })
  const observer = new ResizeObserver(([entry]) => {
    size.width = entry.contentRect.width
    size.height = entry.contentRect.height
  })
  onMounted(() => observer.observe(element.value))
  onBeforeUnmount(() => observer.disconnect())
  return { element, size }
}
