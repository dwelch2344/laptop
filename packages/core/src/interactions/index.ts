import type {
  GroveEvent,
  GroveEventHandler,
  GroveEventType,
  Scale,
  Theme,
  TooltipConfig,
  Datum,
  Point,
} from '../types.js'

export class InteractionManager {
  private container: HTMLElement | null = null
  private handlers = new Map<GroveEventType, Set<GroveEventHandler>>()
  private tooltip: HTMLDivElement | null = null
  private crosshairAxis: 'x' | 'y' | 'xy' | null = null
  private tooltipConfig: TooltipConfig | null = null
  private data: Datum[] = []
  private xScale: Scale | null = null
  private theme: Theme | null = null
  private plotX = 0
  private plotWidth = 0

  mount(
    container: HTMLElement,
    config: {
      data: Datum[]
      xScale: Scale
      theme: Theme
      plotX: number
      plotWidth: number
    },
  ): void {
    this.container = container
    this.data = config.data
    this.xScale = config.xScale
    this.theme = config.theme
    this.plotX = config.plotX
    this.plotWidth = config.plotWidth

    container.addEventListener('mousemove', this.handleMouseMove)
    container.addEventListener('mouseleave', this.handleMouseLeave)
    container.addEventListener('click', this.handleClick)
  }

  enableTooltip(config: TooltipConfig | true): void {
    this.tooltipConfig = config === true ? {} : config
    if (!this.tooltip && this.container) {
      this.tooltip = document.createElement('div')
      this.tooltip.className = 'grove-tooltip'
      Object.assign(this.tooltip.style, {
        position: 'absolute',
        pointerEvents: 'none',
        opacity: '0',
        transition: 'opacity 0.15s, transform 0.15s',
        padding: '8px 12px',
        borderRadius: `${this.theme?.borderRadius ?? 4}px`,
        backgroundColor: this.theme?.surface ?? '#1e293b',
        color: this.theme?.text ?? '#f1f5f9',
        fontSize: `${this.theme?.fontSize.label ?? 11}px`,
        fontFamily: this.theme?.fontFamily ?? 'system-ui',
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        zIndex: '1000',
        whiteSpace: 'nowrap',
      })
      this.container.style.position = 'relative'
      this.container.appendChild(this.tooltip)
    }
  }

  enableCrosshair(axis: 'x' | 'y' | 'xy'): void {
    this.crosshairAxis = axis
  }

  getCrosshairAxis(): 'x' | 'y' | 'xy' | null {
    return this.crosshairAxis
  }

  on(type: GroveEventType, handler: GroveEventHandler): void {
    if (!this.handlers.has(type)) {
      this.handlers.set(type, new Set())
    }
    this.handlers.get(type)!.add(handler)
  }

  off(type: GroveEventType, handler: GroveEventHandler): void {
    this.handlers.get(type)?.delete(handler)
  }

  private emit(event: GroveEvent): void {
    const handlers = this.handlers.get(event.type)
    if (handlers) {
      for (const h of handlers) h(event)
    }
  }

  private getPosition(e: MouseEvent): Point {
    if (!this.container) return { x: 0, y: 0 }
    const rect = this.container.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }

  private findNearestDatum(pos: Point): Datum | undefined {
    if (!this.xScale || !this.data.length) return undefined
    const plotLocalX = pos.x - this.plotX
    if (plotLocalX < 0 || plotLocalX > this.plotWidth) return undefined

    const invertFn = this.xScale.invert
    if (!invertFn) {
      // For band/ordinal scales, find nearest by position
      const bandwidth = this.xScale.bandwidth?.() ?? this.plotWidth / this.data.length
      const idx = Math.floor(plotLocalX / bandwidth)
      return this.data[Math.min(idx, this.data.length - 1)]
    }

    // For continuous scales, use bisection
    // Simple nearest: map each datum x to pixel, find closest
    let nearest = this.data[0]
    let minDist = Infinity
    for (const d of this.data) {
      // We don't have the accessor here, so approximate by index position
      const idx = this.data.indexOf(d)
      const px = (idx / Math.max(1, this.data.length - 1)) * this.plotWidth
      const dist = Math.abs(px - plotLocalX)
      if (dist < minDist) {
        minDist = dist
        nearest = d
      }
    }
    return nearest
  }

  private handleMouseMove = (e: MouseEvent): void => {
    const pos = this.getPosition(e)
    const datum = this.findNearestDatum(pos)

    this.emit({ type: 'hover', datum, position: pos, nativeEvent: e })

    if (this.tooltip && datum && this.tooltipConfig) {
      const text = this.tooltipConfig.format
        ? this.tooltipConfig.format(datum)
        : Object.entries(datum).map(([k, v]) => `${k}: ${v}`).join('\n')

      if (this.tooltipConfig.html) {
        this.tooltip.innerHTML = text
      } else {
        this.tooltip.textContent = text
      }

      this.tooltip.style.opacity = '1'
      this.tooltip.style.left = `${pos.x + 12}px`
      this.tooltip.style.top = `${pos.y - 12}px`
      this.tooltip.style.transform = 'translateY(-100%)'
    }
  }

  private handleMouseLeave = (): void => {
    if (this.tooltip) {
      this.tooltip.style.opacity = '0'
    }
    this.emit({ type: 'hover', position: { x: -1, y: -1 } })
  }

  private handleClick = (e: MouseEvent): void => {
    const pos = this.getPosition(e)
    const datum = this.findNearestDatum(pos)
    this.emit({ type: 'click', datum, position: pos, nativeEvent: e })
  }

  destroy(): void {
    if (this.container) {
      this.container.removeEventListener('mousemove', this.handleMouseMove)
      this.container.removeEventListener('mouseleave', this.handleMouseLeave)
      this.container.removeEventListener('click', this.handleClick)
    }
    this.tooltip?.remove()
    this.tooltip = null
    this.handlers.clear()
  }
}
