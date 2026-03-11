import {
  defineComponent,
  ref,
  onMounted,
  onUnmounted,
  watch,
  h,
  type PropType,
} from 'vue'
import {
  grove as createGrove,
  type DataSource,
  type Mapping,
  type Layer,
  type GroveConfig,
  type AnimationConfig,
  type TooltipConfig,
  type Theme,
  Grove as GroveInstance,
  line,
  bar,
  area,
  scatter,
  donut,
  gauge,
  heatmap,
  treemap,
  sparkline,
} from '@grove-charts/core'

export const Grove = defineComponent({
  name: 'Grove',
  props: {
    data: { type: Array as PropType<DataSource>, required: true },
    mapping: { type: Object as PropType<Mapping>, required: true },
    layers: { type: Array as PropType<Layer[]>, default: () => [] },
    axes: { type: Object as PropType<Record<string, unknown>>, default: () => ({}) },
    theme: { type: [String, Object] as PropType<string | Theme>, default: 'daylight' },
    animate: { type: [Object, Boolean] as PropType<AnimationConfig | false>, default: undefined },
    tooltip: { type: [Boolean, Object] as PropType<boolean | TooltipConfig>, default: false },
    crosshair: { type: String as PropType<'x' | 'y' | 'xy'>, default: undefined },
    aspect: { type: Number, default: undefined },
    height: { type: Number, default: undefined },
    width: { type: Number, default: undefined },
    renderer: { type: String as PropType<'svg' | 'canvas'>, default: 'svg' },
  },
  emits: ['click', 'hover'],
  setup(props, { emit }) {
    const containerRef = ref<HTMLDivElement | null>(null)
    let instance: GroveInstance | null = null

    function buildAndRender() {
      if (instance) instance.destroy()
      if (!containerRef.value) return

      const g = createGrove(containerRef.value, {
        data: props.data,
        mapping: props.mapping,
        layers: props.layers,
        axes: props.axes as GroveConfig['axes'],
        theme: props.theme,
        animate: props.animate,
        tooltip: props.tooltip,
        renderer: props.renderer,
        aspect: props.aspect,
        height: props.height,
        width: props.width,
      })

      if (props.crosshair) g.crosshair(props.crosshair)
      g.on('click', (e) => emit('click', e))
      g.on('hover', (e) => emit('hover', e))
      g.render()
      instance = g
    }

    onMounted(buildAndRender)
    onUnmounted(() => instance?.destroy())
    watch(() => [props.data, props.mapping, props.theme, props.layers], buildAndRender, { deep: true })

    return () => h('div', { ref: containerRef, style: { width: '100%', height: '100%' } })
  },
})

// Re-export layers for convenience
export { line, bar, area, scatter, donut, gauge, heatmap, treemap, sparkline }

// Re-export core types
export type { DataSource, Mapping, Layer, Theme, AnimationConfig, GroveConfig } from '@grove-charts/core'
