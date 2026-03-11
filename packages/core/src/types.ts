// ─── Data ───────────────────────────────────────────────────────────────────

export type Datum = Record<string, unknown>
export type DataSource = Datum[]

export type Accessor<T = unknown> = (d: Datum, i: number) => T
export type FieldOrAccessor<T = unknown> = string | Accessor<T>

export interface Mapping {
  x: FieldOrAccessor
  y: FieldOrAccessor
  color?: FieldOrAccessor<string>
  size?: FieldOrAccessor<number>
  label?: FieldOrAccessor<string>
  value?: FieldOrAccessor<number>
  group?: FieldOrAccessor<string>
}

// ─── Geometry ───────────────────────────────────────────────────────────────

export interface Point {
  x: number
  y: number
}

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export interface Padding {
  top: number
  right: number
  bottom: number
  left: number
}

// ─── Scales ─────────────────────────────────────────────────────────────────

export interface Scale<D = unknown, R = number> {
  domain(): [D, D] | D[]
  domain(d: [D, D] | D[]): this
  range(): [R, R]
  range(r: [R, R]): this
  map(value: D): R
  invert?(value: R): D
  ticks(count?: number): D[]
  bandwidth?(): number
  copy(): Scale<D, R>
}

export type ScaleType = 'linear' | 'log' | 'time' | 'band' | 'ordinal' | 'point'

export interface ScaleConfig {
  type?: ScaleType
  min?: number | 'auto'
  max?: number | 'auto'
  nice?: boolean
  padding?: number
  paddingInner?: number
  paddingOuter?: number
  palette?: string[]
}

// ─── Layers ─────────────────────────────────────────────────────────────────

export interface LayerContext {
  data: Datum[]
  mapping: Mapping
  xScale: Scale
  yScale: Scale
  colorScale?: Scale<string, string>
  sizeScale?: Scale<number, number>
  width: number
  height: number
  theme: Theme
}

export interface RenderElement {
  type: 'path' | 'rect' | 'circle' | 'text' | 'group' | 'arc' | 'line'
  key: string
  attrs: Record<string, string | number>
  style?: Record<string, string | number>
  children?: RenderElement[]
  text?: string
}

export interface Layer {
  type: string
  prepare(ctx: LayerContext): RenderElement[]
  defaults?: Record<string, unknown>
}

export type LayerFactory = (options?: Record<string, unknown>) => Layer

// ─── Animation ──────────────────────────────────────────────────────────────

export type EasingFn = (t: number) => number

export interface AnimationConfig {
  enter?: {
    from?: Record<string, number>
    duration?: number
    stagger?: number
    easing?: EasingFn
  }
  update?: {
    duration?: number
    easing?: EasingFn
  }
  exit?: {
    to?: Record<string, number>
    duration?: number
    easing?: EasingFn
  }
}

// ─── Theme ──────────────────────────────────────────────────────────────────

export interface Theme {
  name: string
  palette: string[]
  background: string
  surface: string
  text: string
  textMuted: string
  gridLine: string
  axisLine: string
  fontFamily: string
  fontSize: { base: number; label: number; title: number }
  fontWeight: { normal: number; bold: number }
  borderRadius: number
  pointRadius: number
  strokeWidth: number
  padding: Padding
  duration: { enter: number; update: number; exit: number }
  easing: EasingFn
  hoverLift: number
  focusRing: string
}

// ─── Axis ───────────────────────────────────────────────────────────────────

export type AxisPosition = 'top' | 'bottom' | 'left' | 'right'

export interface AxisConfig {
  label?: string
  format?: string | ((value: unknown) => string)
  ticks?: number
  position?: AxisPosition
  grid?: boolean
}

// ─── Interactions ───────────────────────────────────────────────────────────

export interface TooltipConfig {
  format?: (d: Datum) => string
  html?: boolean
}

export interface BrushConfig {
  axis?: 'x' | 'y' | 'xy'
}

export interface ZoomConfig {
  axis?: 'x' | 'y' | 'xy'
  min?: number
  max?: number
}

// ─── Renderer ───────────────────────────────────────────────────────────────

export type RendererType = 'svg' | 'canvas'

export interface Renderer {
  type: RendererType
  mount(container: HTMLElement, width: number, height: number): void
  render(elements: RenderElement[], animate?: AnimationConfig): void
  clear(): void
  destroy(): void
  resize(width: number, height: number): void
}

// ─── Chart Config ───────────────────────────────────────────────────────────

export interface SeriesConfig {
  data: DataSource
  mapping: Mapping
}

export interface GroveConfig {
  data?: DataSource
  mapping?: Mapping
  layers?: Layer[]
  axes?: Record<string, AxisConfig>
  theme?: string | Theme
  renderer?: RendererType
  animate?: AnimationConfig | false
  aspect?: number
  height?: number
  width?: number
  tooltip?: boolean | TooltipConfig
  series?: Record<string, SeriesConfig>
  scales?: Record<string, ScaleConfig>
}

// ─── Event ──────────────────────────────────────────────────────────────────

export type GroveEventType = 'click' | 'hover' | 'brush' | 'zoom' | 'resize'
export type GroveEventHandler = (event: GroveEvent) => void

export interface GroveEvent {
  type: GroveEventType
  datum?: Datum
  data?: Datum[]
  nativeEvent?: Event
  position?: Point
}
