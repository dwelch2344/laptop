import type { Layer, LayerContext, RenderElement, Datum } from '../types.js'
import { resolveAccessor } from '../utils.js'
import type { CurveType } from './line.js'

export interface AreaOptions {
  curve?: CurveType
  opacity?: number
  color?: string
  stroke?: number
  y?: string
  y0?: string | number
}

function buildAreaPath(
  points: { x: number; y: number }[],
  baseline: number,
  curve: CurveType,
): string {
  if (points.length === 0) return ''

  // Top line
  let d = `M${points[0].x},${points[0].y}`
  if (curve === 'monotone' && points.length > 2) {
    const n = points.length
    const tangents: number[] = new Array(n)
    for (let i = 0; i < n; i++) {
      if (i === 0) tangents[i] = (points[1].y - points[0].y) / (points[1].x - points[0].x || 1)
      else if (i === n - 1) tangents[i] = (points[n - 1].y - points[n - 2].y) / (points[n - 1].x - points[n - 2].x || 1)
      else {
        const d0 = (points[i].y - points[i - 1].y) / (points[i].x - points[i - 1].x || 1)
        const d1 = (points[i + 1].y - points[i].y) / (points[i + 1].x - points[i].x || 1)
        tangents[i] = d0 * d1 <= 0 ? 0 : (d0 + d1) / 2
      }
    }
    for (let i = 1; i < n; i++) {
      const dx = (points[i].x - points[i - 1].x) / 3
      d += `C${points[i - 1].x + dx},${points[i - 1].y + tangents[i - 1] * dx}`
      d += ` ${points[i].x - dx},${points[i].y - tangents[i] * dx}`
      d += ` ${points[i].x},${points[i].y}`
    }
  } else if (curve === 'step') {
    for (let i = 1; i < points.length; i++) {
      const midX = (points[i - 1].x + points[i].x) / 2
      d += `H${midX}V${points[i].y}H${points[i].x}`
    }
  } else {
    for (let i = 1; i < points.length; i++) {
      d += `L${points[i].x},${points[i].y}`
    }
  }

  // Close to baseline
  d += `L${points[points.length - 1].x},${baseline}`
  d += `L${points[0].x},${baseline}Z`

  return d
}

export function area(options: AreaOptions = {}): Layer {
  const curve = options.curve ?? 'linear'
  const opacity = options.opacity ?? 0.3

  return {
    type: 'area',
    prepare(ctx: LayerContext): RenderElement[] {
      const getX = resolveAccessor(ctx.mapping.x)
      const yField = options.y ?? ctx.mapping.y
      const getY = resolveAccessor(yField)
      const colorField = ctx.mapping.color

      const baseline = typeof options.y0 === 'number'
        ? ctx.yScale.map(options.y0 as never)
        : ctx.yScale.map(0 as never)

      const groups = new Map<string, { data: Datum[]; color: string }>()

      if (colorField) {
        const getColor = resolveAccessor<string>(colorField)
        for (let i = 0; i < ctx.data.length; i++) {
          const d = ctx.data[i]
          const key = getColor(d, i)
          if (!groups.has(key)) {
            const color = ctx.colorScale ? ctx.colorScale.map(key) : ctx.theme.palette[groups.size % ctx.theme.palette.length]
            groups.set(key, { data: [], color })
          }
          groups.get(key)!.data.push(d)
        }
      } else {
        groups.set('default', {
          data: ctx.data,
          color: options.color ?? ctx.theme.palette[0],
        })
      }

      const elements: RenderElement[] = []

      for (const [key, group] of groups) {
        const points = group.data.map((d, i) => ({
          x: ctx.xScale.map(getX(d, i) as never),
          y: ctx.yScale.map(getY(d, i) as never),
        }))

        const pathData = buildAreaPath(points, baseline, curve)

        elements.push({
          type: 'path',
          key: `area-${key}`,
          attrs: {
            d: pathData,
            fill: group.color,
            opacity,
            stroke: 'none',
          },
        })
      }

      return elements
    },
  }
}
