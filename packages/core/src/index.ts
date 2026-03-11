// Main API
export { Grove, grove } from './grove.js'

// Types
export type {
  Datum,
  DataSource,
  Mapping,
  FieldOrAccessor,
  Accessor,
  Point,
  Rect,
  Padding,
  Scale,
  ScaleType,
  ScaleConfig,
  Layer,
  LayerFactory,
  LayerContext,
  RenderElement,
  AnimationConfig,
  EasingFn,
  Theme,
  AxisConfig,
  AxisPosition,
  TooltipConfig,
  BrushConfig,
  ZoomConfig,
  RendererType,
  Renderer,
  GroveConfig,
  SeriesConfig,
  GroveEvent,
  GroveEventType,
  GroveEventHandler,
} from './types.js'

// Scales
export {
  LinearScale,
  linearScale,
  LogScale,
  logScale,
  TimeScale,
  timeScale,
  BandScale,
  bandScale,
  OrdinalScale,
  ordinalScale,
  PointScale,
  pointScale,
} from './scales/index.js'

// Layers
export {
  line,
  bar,
  area,
  scatter,
  donut,
  pie,
  heatmap,
  treemap,
  gauge,
  sparkline,
  annotationLine,
  annotationBand,
} from './layers/index.js'
export type {
  LineOptions,
  CurveType,
  BarOptions,
  AreaOptions,
  ScatterOptions,
  DonutOptions,
  HeatmapOptions,
  TreemapOptions,
  GaugeOptions,
  SparklineOptions,
  AnnotationLineOptions,
  AnnotationBandOptions,
} from './layers/index.js'

// Animation
export {
  AnimationEngine,
  easeLinear,
  easeIn,
  easeOut,
  easeInOut,
  easeCubicOut,
  easeCubicInOut,
  easeElasticOut,
  spring,
  bounce,
} from './animation/index.js'

// Theme
export {
  defineTheme,
  getTheme,
  registerTheme,
  applyThemeCssVars,
  daylight,
  midnight,
  dusk,
  ocean,
  ember,
} from './theme/index.js'

// Layout
export { computeLayout, observeResize } from './layout/index.js'

// Renderer
export { SvgRenderer, CanvasRenderer, createRenderer } from './renderer/index.js'

// Interactions
export { InteractionManager } from './interactions/index.js'

// Utils
export { resolveAccessor, extent, niceTicks, clamp, lerp, groupBy } from './utils.js'
