import type { Layer, LayerContext, RenderElement } from '../types.js'
import { resolveAccessor } from '../utils.js'

export interface GaugeOptions {
  min?: number
  max?: number
  startAngle?: number
  endAngle?: number
  thickness?: number
  color?: string
  trackColor?: string
  label?: boolean
}

function polarToCart(cx: number, cy: number, r: number, angle: number): { x: number; y: number } {
  return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) }
}

function arcPath(cx: number, cy: number, r: number, start: number, end: number): string {
  const s = polarToCart(cx, cy, r, start)
  const e = polarToCart(cx, cy, r, end)
  const largeArc = end - start > Math.PI ? 1 : 0
  return `M${s.x},${s.y} A${r},${r},0,${largeArc},1,${e.x},${e.y}`
}

export function gauge(options: GaugeOptions = {}): Layer {
  const min = options.min ?? 0
  const max = options.max ?? 100
  const startAngle = options.startAngle ?? Math.PI * 0.75
  const endAngle = options.endAngle ?? Math.PI * 2.25
  const thickness = options.thickness ?? 20

  return {
    type: 'gauge',
    prepare(ctx: LayerContext): RenderElement[] {
      const valueField = ctx.mapping.value ?? ctx.mapping.y
      const getValue = resolveAccessor<number>(valueField)

      const value = ctx.data.length > 0 ? getValue(ctx.data[0], 0) : min
      const fraction = Math.max(0, Math.min(1, (value - min) / (max - min)))

      const cx = ctx.width / 2
      const cy = ctx.height * 0.6
      const outerR = Math.min(cx, cy) * 0.85

      const valueAngle = startAngle + fraction * (endAngle - startAngle)
      const trackColor = options.trackColor ?? ctx.theme.gridLine
      const fillColor = options.color ?? ctx.theme.palette[0]

      const elements: RenderElement[] = []

      // Track
      elements.push({
        type: 'path',
        key: 'gauge-track',
        attrs: {
          d: arcPath(cx, cy, outerR - thickness / 2, startAngle, endAngle),
          fill: 'none',
          stroke: trackColor,
          'stroke-width': thickness,
          'stroke-linecap': 'round',
        },
      })

      // Value arc
      if (fraction > 0.001) {
        elements.push({
          type: 'path',
          key: 'gauge-value',
          attrs: {
            d: arcPath(cx, cy, outerR - thickness / 2, startAngle, valueAngle),
            fill: 'none',
            stroke: fillColor,
            'stroke-width': thickness,
            'stroke-linecap': 'round',
          },
        })
      }

      // Value label
      if (options.label !== false) {
        elements.push({
          type: 'text',
          key: 'gauge-label',
          text: String(Math.round(value)),
          attrs: {
            x: cx,
            y: cy + 5,
            'text-anchor': 'middle',
            'dominant-baseline': 'central',
            fill: ctx.theme.text,
            'font-size': ctx.theme.fontSize.title * 2,
            'font-family': ctx.theme.fontFamily,
            'font-weight': ctx.theme.fontWeight.bold,
          },
        })
      }

      return elements
    },
  }
}
