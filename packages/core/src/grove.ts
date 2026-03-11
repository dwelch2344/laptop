import type {
  AnimationConfig,
  AxisConfig,
  DataSource,
  GroveConfig,
  GroveEventHandler,
  GroveEventType,
  Layer,
  Mapping,
  Renderer,
  RendererType,
  ScaleConfig,
  Theme,
  TooltipConfig,
  RenderElement,
  Scale,
} from './types.js'
import { computeLayout, observeResize } from './layout/index.js'
import { createRenderer } from './renderer/index.js'
import { getTheme, applyThemeCssVars, daylight } from './theme/index.js'
import { linearScale } from './scales/linear.js'
import { bandScale } from './scales/band.js'
import { timeScale } from './scales/time.js'
import { ordinalScale } from './scales/ordinal.js'
import { logScale } from './scales/log.js'
import { pointScale } from './scales/point.js'
import { renderAxis } from './axes/index.js'
import { InteractionManager } from './interactions/index.js'
import { resolveAccessor, extent } from './utils.js'

interface SeriesEntry {
  name: string
  data: DataSource
  mapping: Mapping
}

interface LayerEntry {
  layer: Layer
  options?: { series?: string }
}

export class Grove {
  private container: HTMLElement | null = null
  private _data: DataSource = []
  private _mapping: Mapping | null = null
  private _layers: LayerEntry[] = []
  private _axes: Record<string, AxisConfig> = {}
  private _theme: Theme = daylight
  private _rendererType: RendererType = 'svg'
  private _renderer: Renderer | null = null
  private _animate: AnimationConfig | false = {
    enter: { duration: 400, stagger: 15 },
    update: { duration: 300 },
    exit: { to: { opacity: 0 }, duration: 200 },
  }
  private _series: Map<string, SeriesEntry> = new Map()
  private _scaleConfigs: Record<string, ScaleConfig> = {}
  private _tooltipConfig: boolean | TooltipConfig = false
  private _crosshair: 'x' | 'y' | 'xy' | null = null
  private _aspect?: number
  private _height?: number
  private _width?: number
  private _resizeCleanup?: () => void
  private _interactionManager = new InteractionManager()
  private _eventHandlers: Array<{ type: GroveEventType; handler: GroveEventHandler }> = []

  constructor(target: string | HTMLElement, config?: GroveConfig) {
    if (typeof target === 'string') {
      this.container = document.querySelector(target)
    } else {
      this.container = target
    }

    if (config) {
      if (config.data) this._data = config.data
      if (config.mapping) this._mapping = config.mapping
      if (config.layers) this._layers = config.layers.map((l) => ({ layer: l }))
      if (config.axes) this._axes = config.axes
      if (config.theme) this._theme = getTheme(config.theme)
      if (config.renderer) this._rendererType = config.renderer
      if (config.animate !== undefined) this._animate = config.animate
      if (config.aspect) this._aspect = config.aspect
      if (config.height) this._height = config.height
      if (config.width) this._width = config.width
      if (config.tooltip) this._tooltipConfig = config.tooltip
      if (config.scales) this._scaleConfigs = config.scales
      if (config.series) {
        for (const [name, s] of Object.entries(config.series)) {
          this._series.set(name, { name, data: s.data, mapping: s.mapping })
        }
      }
    }
  }

  data(data: DataSource, mapping?: Mapping): this {
    this._data = data
    if (mapping) this._mapping = mapping
    return this
  }

  mapping(m: Mapping): this {
    this._mapping = m
    return this
  }

  series(name: string, data: DataSource, mapping: Mapping): this {
    this._series.set(name, { name, data, mapping })
    return this
  }

  layer(l: Layer, options?: { series?: string }): this {
    this._layers.push({ layer: l, options })
    return this
  }

  axis(name: string, config: AxisConfig = {}): this {
    this._axes[name] = config
    return this
  }

  scale(name: string, config: ScaleConfig): this {
    this._scaleConfigs[name] = config
    return this
  }

  theme(t: string | Theme): this {
    this._theme = getTheme(t)
    return this
  }

  animate(config: AnimationConfig | false): this {
    this._animate = config
    return this
  }

  tooltip(config: boolean | TooltipConfig): this {
    this._tooltipConfig = config
    return this
  }

  crosshair(axis: 'x' | 'y' | 'xy'): this {
    this._crosshair = axis
    return this
  }

  zoom(_config: { axis?: 'x' | 'y' | 'xy'; min?: number; max?: number }): this {
    // Zoom implemented via interaction manager
    return this
  }

  on(type: GroveEventType, handler: GroveEventHandler): this {
    this._eventHandlers.push({ type, handler })
    return this
  }

  render(): this {
    if (!this.container) return this

    const containerRect = this.container.getBoundingClientRect()
    const layout = computeLayout(
      { width: containerRect.width || 600, height: containerRect.height || 400 },
      {
        width: this._width,
        height: this._height,
        aspect: this._aspect,
        padding: this._theme.padding,
      },
    )

    // Apply theme
    applyThemeCssVars(this.container, this._theme)
    this.container.style.backgroundColor = this._theme.background

    // Create renderer
    if (!this._renderer) {
      this._renderer = createRenderer(this._rendererType)
      this._renderer.mount(this.container, layout.outerWidth, layout.outerHeight)
    } else {
      this._renderer.resize(layout.outerWidth, layout.outerHeight)
    }

    // Build all render elements
    const allElements: RenderElement[] = []

    // Render axes and layers per series or global data
    const entries = this._series.size > 0
      ? [...this._series.values()]
      : [{ name: 'default', data: this._data, mapping: this._mapping! }]

    for (const entry of entries) {
      if (!entry.mapping) continue
      const { xScale, yScale, colorScale, sizeScale } = this.buildScales(
        entry.data,
        entry.mapping,
        layout.plotArea.width,
        layout.plotArea.height,
      )

      // Render layers for this series
      for (const { layer, options } of this._layers) {
        if (options?.series && options.series !== entry.name) continue

        const ctx = {
          data: entry.data,
          mapping: entry.mapping,
          xScale,
          yScale,
          colorScale,
          sizeScale,
          width: layout.plotArea.width,
          height: layout.plotArea.height,
          theme: this._theme,
        }

        const layerElements = layer.prepare(ctx)

        // Offset elements to plot area
        for (const el of layerElements) {
          this.offsetElement(el, layout.plotArea.x, layout.plotArea.y)
        }

        allElements.push(...layerElements)
      }

      // Render axes
      this.renderAxes(xScale, yScale, layout, allElements)
    }

    // Render
    this._renderer.render(allElements, this._animate || undefined)

    // Setup interactions
    this.setupInteractions(layout)

    // Setup resize observer
    if (!this._resizeCleanup) {
      this._resizeCleanup = observeResize(this.container, () => {
        this.render()
      })
    }

    return this
  }

  private buildScales(
    data: DataSource,
    mapping: Mapping,
    width: number,
    height: number,
  ): {
    xScale: Scale
    yScale: Scale
    colorScale?: Scale<string, string>
    sizeScale?: Scale<number, number>
  } {
    const getX = resolveAccessor(mapping.x)
    const getY = resolveAccessor(mapping.y)

    const xValues = data.map((d, i) => getX(d, i))
    const yValues = data.map((d, i) => getY(d, i))

    // Determine x scale
    const xScale = this.inferScale('x', xValues, [0, width])
    const yScale = this.inferScale('y', yValues, [height, 0]) // inverted for SVG

    // Color scale
    let colorScale: Scale<string, string> | undefined
    if (mapping.color) {
      const getColor = resolveAccessor<string>(mapping.color)
      const colorValues = [...new Set(data.map((d, i) => getColor(d, i)))]
      const cs = ordinalScale()
      cs.domain(colorValues)
      cs.range(this._scaleConfigs.color?.palette ?? this._theme.palette)
      colorScale = cs as unknown as Scale<string, string>
    }

    // Size scale
    let sizeScale: Scale<number, number> | undefined
    if (mapping.size) {
      const getSize = resolveAccessor<number>(mapping.size)
      const sizeValues = data.map((d, i) => getSize(d, i))
      const [sMin, sMax] = extent(sizeValues)
      const ss = linearScale()
      ss.domain([sMin, sMax]).range([3, 20])
      sizeScale = ss as unknown as Scale<number, number>
    }

    return { xScale, yScale, colorScale, sizeScale }
  }

  private inferScale(axis: string, values: unknown[], range: [number, number]): Scale {
    const config = this._scaleConfigs[axis]

    // Check if values are dates
    if (values.length > 0 && values[0] instanceof Date) {
      const ts = timeScale()
      const dates = values as Date[]
      ts.domain([new Date(Math.min(...dates.map((d) => d.getTime()))), new Date(Math.max(...dates.map((d) => d.getTime())))])
      ts.range(range)
      return ts as unknown as Scale
    }

    // Check if values are strings (categorical)
    if (values.length > 0 && typeof values[0] === 'string') {
      const unique = [...new Set(values as string[])]
      if (config?.type === 'point') {
        const ps = pointScale()
        ps.domain(unique).range(range)
        return ps as unknown as Scale
      }
      const bs = bandScale()
      bs.domain(unique).range(range)
      if (config?.paddingInner !== undefined) bs.paddingInner(config.paddingInner)
      if (config?.paddingOuter !== undefined) bs.paddingOuter(config.paddingOuter)
      if (config?.padding !== undefined) bs.padding(config.padding)
      return bs as unknown as Scale
    }

    // Numeric
    if (config?.type === 'log') {
      const ls = logScale()
      const nums = values as number[]
      const [min, max] = extent(nums)
      ls.domain([config?.min === 'auto' || config?.min === undefined ? Math.max(min, Number.EPSILON) : config.min, config?.max === 'auto' || config?.max === undefined ? max : config.max])
      ls.range(range)
      return ls as unknown as Scale
    }

    const ls = linearScale()
    const nums = values as number[]
    const [dataMin, dataMax] = extent(nums)
    const min = config?.min === 'auto' || config?.min === undefined ? Math.min(0, dataMin) : config.min
    const max = config?.max === 'auto' || config?.max === undefined ? dataMax : config.max
    ls.domain([min, max * 1.05]).range(range)
    if (config?.nice) ls.nice()
    return ls as unknown as Scale
  }

  private offsetElement(el: RenderElement, dx: number, dy: number): void {
    if (typeof el.attrs.x === 'number') el.attrs.x += dx
    if (typeof el.attrs.y === 'number') el.attrs.y += dy
    if (typeof el.attrs.cx === 'number') el.attrs.cx += dx
    if (typeof el.attrs.cy === 'number') el.attrs.cy += dy
    if (typeof el.attrs.x1 === 'number') { el.attrs.x1 += dx; el.attrs.y1 = (el.attrs.y1 as number) + dy }
    if (typeof el.attrs.x2 === 'number') { el.attrs.x2 += dx; el.attrs.y2 = (el.attrs.y2 as number) + dy }
    if (el.children) {
      for (const child of el.children) {
        this.offsetElement(child, dx, dy)
      }
    }
  }

  private renderAxes(
    xScale: Scale,
    yScale: Scale,
    layout: ReturnType<typeof computeLayout>,
    elements: RenderElement[],
  ): void {
    const { plotArea } = layout

    // X axis
    if (this._axes.x || !Object.keys(this._axes).length) {
      const xAxisConfig = this._axes.x ?? {}
      elements.push(
        ...renderAxis({
          scale: xScale,
          position: xAxisConfig.position ?? 'bottom',
          config: xAxisConfig,
          theme: this._theme,
          width: plotArea.width,
          height: plotArea.height,
          plotX: plotArea.x,
          plotY: plotArea.y,
        }),
      )
    }

    // Y axis
    if (this._axes.y || !Object.keys(this._axes).length) {
      const yAxisConfig = this._axes.y ?? {}
      elements.push(
        ...renderAxis({
          scale: yScale,
          position: yAxisConfig.position ?? 'left',
          config: yAxisConfig,
          theme: this._theme,
          width: plotArea.width,
          height: plotArea.height,
          plotX: plotArea.x,
          plotY: plotArea.y,
        }),
      )
    }

    // Y2 axis
    if (this._axes.y2) {
      elements.push(
        ...renderAxis({
          scale: yScale, // Ideally separate scale for y2
          position: this._axes.y2.position ?? 'right',
          config: this._axes.y2,
          theme: this._theme,
          width: plotArea.width,
          height: plotArea.height,
          plotX: plotArea.x,
          plotY: plotArea.y,
        }),
      )
    }
  }

  private setupInteractions(layout: ReturnType<typeof computeLayout>): void {
    if (!this.container) return

    if (this._tooltipConfig) {
      this._interactionManager.mount(this.container, {
        data: this._data,
        xScale: this.buildScales(this._data, this._mapping!, layout.plotArea.width, layout.plotArea.height).xScale,
        theme: this._theme,
        plotX: layout.plotArea.x,
        plotWidth: layout.plotArea.width,
      })
      this._interactionManager.enableTooltip(this._tooltipConfig)
    }

    if (this._crosshair) {
      this._interactionManager.enableCrosshair(this._crosshair)
    }

    for (const { type, handler } of this._eventHandlers) {
      this._interactionManager.on(type, handler)
    }
  }

  update(data?: DataSource): this {
    if (data) this._data = data
    return this.render()
  }

  destroy(): void {
    this._resizeCleanup?.()
    this._renderer?.destroy()
    this._interactionManager.destroy()
    this._renderer = null
    this.container = null
  }
}

export function grove(target: string | HTMLElement, config?: GroveConfig): Grove {
  return new Grove(target, config)
}
