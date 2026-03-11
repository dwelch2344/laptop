import type { Layer, LayerContext, RenderElement } from '../types.js'
import { resolveAccessor, extent } from '../utils.js'

export interface SparklineOptions {
  color?: string
  stroke?: number
  fill?: boolean
  fillOpacity?: number
}

export function sparkline(options: SparklineOptions = {}): Layer {
  const strokeWidth = options.stroke ?? 1.5
  const showFill = options.fill ?? false
  const fillOpacity = options.fillOpacity ?? 0.15

  return {
    type: 'sparkline',
    prepare(ctx: LayerContext): RenderElement[] {
      const getY = resolveAccessor<number>(ctx.mapping.y)

      const yValues = ctx.data.map((d, i) => getY(d, i))
      const [yMin, yMax] = extent(yValues)
      const yRange = yMax - yMin || 1

      const points = ctx.data.map((d, i) => {
        const x = (i / Math.max(1, ctx.data.length - 1)) * ctx.width
        const y = ctx.height - ((getY(d, i) - yMin) / yRange) * ctx.height
        return { x, y }
      })

      if (points.length === 0) return []

      const color = options.color ?? ctx.theme.palette[0]
      let linePath = `M${points[0].x},${points[0].y}`
      for (let i = 1; i < points.length; i++) {
        linePath += `L${points[i].x},${points[i].y}`
      }

      const elements: RenderElement[] = []

      if (showFill) {
        const areaPath = `${linePath}L${points[points.length - 1].x},${ctx.height}L${points[0].x},${ctx.height}Z`
        elements.push({
          type: 'path',
          key: 'sparkline-area',
          attrs: {
            d: areaPath,
            fill: color,
            opacity: fillOpacity,
            stroke: 'none',
          },
        })
      }

      elements.push({
        type: 'path',
        key: 'sparkline-line',
        attrs: {
          d: linePath,
          fill: 'none',
          stroke: color,
          'stroke-width': strokeWidth,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        },
      })

      return elements
    },
  }
}
