import type { Layer, LayerContext, RenderElement, Datum } from '../types.js'
import { resolveAccessor } from '../utils.js'

export type CurveType = 'linear' | 'monotone' | 'step' | 'basis'

export interface LineOptions {
  curve?: CurveType
  stroke?: number
  color?: string
  dash?: number[]
  y?: string
  axis?: string
}

function buildLinearPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return ''
  let d = `M${points[0].x},${points[0].y}`
  for (let i = 1; i < points.length; i++) {
    d += `L${points[i].x},${points[i].y}`
  }
  return d
}

function buildStepPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return ''
  let d = `M${points[0].x},${points[0].y}`
  for (let i = 1; i < points.length; i++) {
    const midX = (points[i - 1].x + points[i].x) / 2
    d += `H${midX}V${points[i].y}H${points[i].x}`
  }
  return d
}

function buildMonotonePath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return ''
  if (points.length === 1) return `M${points[0].x},${points[0].y}`
  if (points.length === 2) return buildLinearPath(points)

  let d = `M${points[0].x},${points[0].y}`

  // Compute tangents using Fritsch-Carlson method
  const n = points.length
  const tangents: number[] = new Array(n)

  for (let i = 0; i < n; i++) {
    if (i === 0) {
      tangents[i] = (points[1].y - points[0].y) / (points[1].x - points[0].x || 1)
    } else if (i === n - 1) {
      tangents[i] = (points[n - 1].y - points[n - 2].y) / (points[n - 1].x - points[n - 2].x || 1)
    } else {
      const d0 = (points[i].y - points[i - 1].y) / (points[i].x - points[i - 1].x || 1)
      const d1 = (points[i + 1].y - points[i].y) / (points[i + 1].x - points[i].x || 1)
      tangents[i] = (d0 + d1) / 2
      if (d0 * d1 <= 0) tangents[i] = 0
    }
  }

  for (let i = 1; i < n; i++) {
    const dx = (points[i].x - points[i - 1].x) / 3
    d += `C${points[i - 1].x + dx},${points[i - 1].y + tangents[i - 1] * dx}`
    d += ` ${points[i].x - dx},${points[i].y - tangents[i] * dx}`
    d += ` ${points[i].x},${points[i].y}`
  }

  return d
}

function buildBasisPath(points: { x: number; y: number }[]): string {
  if (points.length < 3) return buildLinearPath(points)
  let d = `M${points[0].x},${points[0].y}`
  for (let i = 1; i < points.length - 1; i++) {
    const x0 = points[i - 1].x, y0 = points[i - 1].y
    const x1 = points[i].x, y1 = points[i].y
    const x2 = points[i + 1].x, y2 = points[i + 1].y
    d += `C${(2 * x0 + x1) / 3},${(2 * y0 + y1) / 3}`
    d += ` ${(x0 + 2 * x1) / 3},${(y0 + 2 * y1) / 3}`
    d += ` ${(x0 + 4 * x1 + x2) / 6},${(y0 + 4 * y1 + y2) / 6}`
  }
  const last = points[points.length - 1]
  d += `L${last.x},${last.y}`
  return d
}

function buildPath(points: { x: number; y: number }[], curve: CurveType): string {
  switch (curve) {
    case 'monotone': return buildMonotonePath(points)
    case 'step': return buildStepPath(points)
    case 'basis': return buildBasisPath(points)
    default: return buildLinearPath(points)
  }
}

export function line(options: LineOptions = {}): Layer {
  const curve = options.curve ?? 'linear'
  const strokeWidth = options.stroke ?? 2

  return {
    type: 'line',
    prepare(ctx: LayerContext): RenderElement[] {
      const getX = resolveAccessor(ctx.mapping.x)
      const yField = options.y ?? ctx.mapping.y
      const getY = resolveAccessor(yField)
      const colorField = ctx.mapping.color

      // Group by color if color mapping exists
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

        const pathData = buildPath(points, curve)
        const attrs: Record<string, string | number> = {
          d: pathData,
          fill: 'none',
          stroke: group.color,
          'stroke-width': strokeWidth,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        }

        if (options.dash) {
          attrs['stroke-dasharray'] = options.dash.join(',')
        }

        elements.push({
          type: 'path',
          key: `line-${key}`,
          attrs,
        })
      }

      return elements
    },
  }
}
