import {
  useEffect,
  useRef,
  createElement,
  type ReactElement,
  type ReactNode,
} from 'react'
import {
  grove as coreGrove,
  type DataSource,
  type Mapping,
  type Layer,
  type AxisConfig,
  type AnimationConfig,
  type TooltipConfig,
  type GroveEventHandler,
  type Theme,
  Grove as GroveInstance,
  line as createLine,
  bar as createBar,
  area as createArea,
  scatter as createScatter,
  donut as createDonut,
  gauge as createGauge,
  heatmap as createHeatmap,
  treemap as createTreemap,
  sparkline as createSparkline,
  type LineOptions,
  type BarOptions,
  type AreaOptions,
  type ScatterOptions,
  type DonutOptions,
  type GaugeOptions,
  type HeatmapOptions,
  type TreemapOptions,
  type SparklineOptions,
} from '@grove-charts/core'

// ─── Child component props (declarative layers) ────────────────────────────

function isLayerChild(child: unknown): boolean {
  if (child == null || typeof child !== 'object') return false
  const el = child as ReactElement
  return (
    typeof el.type === 'function' &&
    '_groveLayerFactory' in (el.type as unknown as Record<string, unknown>)
  )
}

function createLayerComponent<O>(
  name: string,
  factory: (opts?: O) => Layer,
) {
  const Component = (_props: O): null => null
  ;(Component as unknown as Record<string, unknown>)._groveLayerFactory = factory
  ;(Component as unknown as Record<string, unknown>).displayName = name
  return Component
}

// ─── Declarative layer components ───────────────────────────────────────────

export const Line = createLayerComponent<LineOptions>('Line', createLine)
export const Bar = createLayerComponent<BarOptions>('Bar', createBar)
export const Area = createLayerComponent<AreaOptions>('Area', createArea)
export const Scatter = createLayerComponent<ScatterOptions>('Scatter', createScatter)
export const Donut = createLayerComponent<DonutOptions>('Donut', createDonut)
export const Gauge = createLayerComponent<GaugeOptions>('Gauge', createGauge)
export const Heatmap = createLayerComponent<HeatmapOptions>('Heatmap', createHeatmap)
export const Treemap = createLayerComponent<TreemapOptions>('Treemap', createTreemap)
export const Sparkline = createLayerComponent<SparklineOptions>('Sparkline', createSparkline)

// ─── Axis component ────────────────────────────────────────────────────────

interface AxisProps extends AxisConfig {
  name?: string
}

export const Axis = (_props: AxisProps): null => null
;(Axis as unknown as Record<string, unknown>)._groveAxis = true

// ─── Main Grove component ──────────────────────────────────────────────────

export interface GroveProps {
  data: DataSource
  mapping: Mapping
  theme?: string | Theme
  animate?: AnimationConfig | false
  tooltip?: boolean | TooltipConfig
  crosshair?: 'x' | 'y' | 'xy'
  aspect?: number
  height?: number
  width?: number
  renderer?: 'svg' | 'canvas'
  className?: string
  style?: React.CSSProperties
  children?: ReactNode
  onClick?: GroveEventHandler
  onHover?: GroveEventHandler
}

export function Grove(props: GroveProps): ReactElement {
  const containerRef = useRef<HTMLDivElement>(null)
  const instanceRef = useRef<GroveInstance | null>(null)

  useEffect(() => {
    if (!containerRef.current) return

    const layers: Layer[] = []
    const axes: Record<string, AxisConfig> = {}

    const children = Array.isArray(props.children) ? props.children : [props.children]
    for (const child of children) {
      if (!child) continue
      if (isLayerChild(child)) {
        const el = child as ReactElement
        const factory = (el.type as unknown as Record<string, (opts?: unknown) => Layer>)._groveLayerFactory
        layers.push(factory(el.props as Record<string, unknown>))
      }
      if (
        child != null &&
        typeof child === 'object' &&
        'type' in (child as Record<string, unknown>) &&
        (child as ReactElement).type === Axis
      ) {
        const axisProps = (child as ReactElement<AxisProps>).props
        const name = axisProps.name ?? (axes.x ? 'y' : 'x')
        axes[name] = axisProps
      }
    }

    const instance = coreGrove(containerRef.current, {
      data: props.data,
      mapping: props.mapping,
      layers,
      axes,
      theme: props.theme,
      animate: props.animate,
      tooltip: props.tooltip,
      renderer: props.renderer,
      aspect: props.aspect,
      height: props.height,
      width: props.width,
    })

    if (props.crosshair) instance.crosshair(props.crosshair)
    if (props.onClick) instance.on('click', props.onClick)
    if (props.onHover) instance.on('hover', props.onHover)

    instance.render()
    instanceRef.current = instance

    return () => {
      instance.destroy()
      instanceRef.current = null
    }
  }, [props.data, props.mapping, props.theme, props.children, props.animate, props.tooltip, props.aspect, props.height, props.width, props.renderer])

  return createElement('div', {
    ref: containerRef,
    className: props.className,
    style: { width: '100%', height: '100%', ...props.style },
  })
}

// Re-export core
export {
  grove,
  type GroveConfig,
  type DataSource,
  type Mapping,
  type Layer,
  type Theme,
  type AnimationConfig,
} from '@grove-charts/core'
