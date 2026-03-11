import type { Layer, LayerContext, RenderElement } from '../types.js'
import { resolveAccessor } from '../utils.js'

export interface DonutOptions {
  innerRadius?: number
  padAngle?: number
  cornerRadius?: number
  labels?: boolean
}

function describeArc(
  cx: number, cy: number,
  outerR: number, innerR: number,
  startAngle: number, endAngle: number,
): string {
  const largeArc = endAngle - startAngle > Math.PI ? 1 : 0

  const outerStartX = cx + outerR * Math.cos(startAngle)
  const outerStartY = cy + outerR * Math.sin(startAngle)
  const outerEndX = cx + outerR * Math.cos(endAngle)
  const outerEndY = cy + outerR * Math.sin(endAngle)

  const innerStartX = cx + innerR * Math.cos(endAngle)
  const innerStartY = cy + innerR * Math.sin(endAngle)
  const innerEndX = cx + innerR * Math.cos(startAngle)
  const innerEndY = cy + innerR * Math.sin(startAngle)

  if (innerR === 0) {
    return [
      `M${outerStartX},${outerStartY}`,
      `A${outerR},${outerR},0,${largeArc},1,${outerEndX},${outerEndY}`,
      `L${cx},${cy}`,
      'Z',
    ].join('')
  }

  return [
    `M${outerStartX},${outerStartY}`,
    `A${outerR},${outerR},0,${largeArc},1,${outerEndX},${outerEndY}`,
    `L${innerStartX},${innerStartY}`,
    `A${innerR},${innerR},0,${largeArc},0,${innerEndX},${innerEndY}`,
    'Z',
  ].join('')
}

export function donut(options: DonutOptions = {}): Layer {
  const innerRadiusFactor = options.innerRadius ?? 0.5
  const padAngle = options.padAngle ?? 0.02

  return {
    type: 'donut',
    prepare(ctx: LayerContext): RenderElement[] {
      const valueField = ctx.mapping.value ?? ctx.mapping.y
      const labelField = ctx.mapping.label ?? ctx.mapping.x
      const getValue = resolveAccessor<number>(valueField)
      const getLabel = resolveAccessor<string>(labelField)

      const cx = ctx.width / 2
      const cy = ctx.height / 2
      const outerR = Math.min(cx, cy) * 0.9
      const innerR = outerR * innerRadiusFactor

      const total = ctx.data.reduce((sum, d, i) => sum + getValue(d, i), 0)
      if (total === 0) return []

      const elements: RenderElement[] = []
      let currentAngle = -Math.PI / 2

      for (let i = 0; i < ctx.data.length; i++) {
        const d = ctx.data[i]
        const value = getValue(d, i)
        const fraction = value / total
        const sliceAngle = fraction * Math.PI * 2

        const startAngle = currentAngle + padAngle / 2
        const endAngle = currentAngle + sliceAngle - padAngle / 2

        const color = ctx.colorScale
          ? ctx.colorScale.map(getLabel(d, i))
          : ctx.theme.palette[i % ctx.theme.palette.length]

        const pathData = describeArc(cx, cy, outerR, innerR, startAngle, endAngle)

        elements.push({
          type: 'path',
          key: `donut-${i}`,
          attrs: {
            d: pathData,
            fill: color,
            stroke: ctx.theme.background,
            'stroke-width': 2,
          },
        })

        // Optional labels
        if (options.labels) {
          const midAngle = (startAngle + endAngle) / 2
          const labelR = (outerR + innerR) / 2
          const lx = cx + labelR * Math.cos(midAngle)
          const ly = cy + labelR * Math.sin(midAngle)

          elements.push({
            type: 'text',
            key: `donut-label-${i}`,
            text: `${(fraction * 100).toFixed(0)}%`,
            attrs: {
              x: lx,
              y: ly,
              'text-anchor': 'middle',
              'dominant-baseline': 'central',
              fill: ctx.theme.background,
              'font-size': ctx.theme.fontSize.label,
              'font-family': ctx.theme.fontFamily,
              'font-weight': ctx.theme.fontWeight.bold,
            },
          })
        }

        currentAngle += sliceAngle
      }

      return elements
    },
  }
}

export function pie(options: Omit<DonutOptions, 'innerRadius'> = {}): Layer {
  return donut({ ...options, innerRadius: 0 })
}
