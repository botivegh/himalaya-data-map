import { computed } from 'vue'
import { formatNumber, formatShare } from '../../utils/format.js'

/** Horizontal bars with the value at the end. `total` switches the values to percentages. */
export default {
  name: 'RankBars',
  props: {
    rows: { type: Array, required: true }, // [label, value]
    total: { type: Number, default: null },
    tone: { type: String, default: 'summits' },
  },
  setup(props) {
    const bars = computed(() => {
      const max = props.total ?? Math.max(...props.rows.map(([, value]) => value))
      return props.rows.map(([label, value]) => ({
        label,
        width: `${max ? (value / max) * 100 : 0}%`,
        value: props.total === null ? formatNumber(value) : formatShare(value, props.total),
        title: `${label}: ${formatNumber(value)}`,
      }))
    })
    return { bars }
  },
  template: /* html */ `
    <dl class="rank-bars">
      <div v-for="bar in bars" :key="bar.label" :title="bar.title">
        <dt>{{ bar.label }}</dt>
        <dd>
          <span class="track"><span :class="'bar bg-' + tone" :style="{ width: bar.width }"></span></span>
          <span class="num">{{ bar.value }}</span>
        </dd>
      </div>
    </dl>
  `,
}
