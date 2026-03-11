import type { Layer, LayerContext, RenderElement } from '../types.js'
import { resolveAccessor } from '../utils.js'

export interface ScatterOptions {
  color?: string
  radius?: number
  opacity?: number
  stroke?: string
  strokeWidth?: number
}

export function scatter(options: ScatterOptions = {}): Layer {
  return {
    type: 'scatter',
    prepare(ctx: LayerContext): RenderElement[] {
      const getX = resolveAccessor(ctx.mapping.x)
      const getY = resolveAccessor(ctx.mapping.y)
      const colorField = ctx.mapping.color
      const sizeField = ctx.mapping.size
      const getColor = colorField ? resolveAccessor<string>(colorField) : null
      const getSize = sizeField ? resolveAccessor<number>(sizeField) : null

      const baseRadius = options.radius ?? ctx.theme.pointRadius
      const opacity = options.opacity ?? 0.8
      const elements: RenderElement[] = []

      for (let i = 0; i < ctx.data.length; i++) {
        const d = ctx.data[i]
        const cx = ctx.xScale.map(getX(d, i) as never)
        const cy = ctx.yScale.map(getY(d, i) as never)

        let color = options.color ?? ctx.theme.palette[0]
        if (getColor) {
          const key = getColor(d, i)
          color = ctx.colorScale ? ctx.colorScale.map(key) : ctx.theme.palette[0]
        }

        let r = baseRadius
        if (getSize && ctx.sizeScale) {
          r = ctx.sizeScale.map(getSize(d, i))
        }

        const attrs: Record<string, string | number> = {
          cx,
          cy,
          r,
          fill: color,
          opacity,
        }

        if (options.stroke) {
          attrs.stroke = options.stroke
          attrs['stroke-width'] = options.strokeWidth ?? 1
        }

        elements.push({
          type: 'circle',
          key: `scatter-${i}`,
          attrs,
        })
      }

      return elements
    },
  }
}
