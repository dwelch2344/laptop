import type { Layer, LayerContext, RenderElement } from '../types.js'

export interface AnnotationLineOptions {
  axis: 'x' | 'y'
  value: number | Date | string
  color?: string
  dash?: number[]
  width?: number
  label?: string
}

export interface AnnotationBandOptions {
  axis: 'x' | 'y'
  from: number | Date | string
  to: number | Date | string
  color?: string
  opacity?: number
  label?: string
}

export function annotationLine(options: AnnotationLineOptions): Layer {
  return {
    type: 'annotation-line',
    prepare(ctx: LayerContext): RenderElement[] {
      const color = options.color ?? ctx.theme.textMuted
      const width = options.width ?? 1
      const elements: RenderElement[] = []

      if (options.axis === 'x') {
        const x = ctx.xScale.map(options.value as never)
        const attrs: Record<string, string | number> = {
          x1: x, y1: 0, x2: x, y2: ctx.height,
          stroke: color, 'stroke-width': width,
        }
        if (options.dash) attrs['stroke-dasharray'] = options.dash.join(',')

        elements.push({ type: 'line', key: `annot-line-x-${options.value}`, attrs })

        if (options.label) {
          elements.push({
            type: 'text',
            key: `annot-label-x-${options.value}`,
            text: options.label,
            attrs: {
              x: x + 4,
              y: 12,
              fill: color,
              'font-size': ctx.theme.fontSize.label,
              'font-family': ctx.theme.fontFamily,
            },
          })
        }
      } else {
        const y = ctx.yScale.map(options.value as never)
        const attrs: Record<string, string | number> = {
          x1: 0, y1: y, x2: ctx.width, y2: y,
          stroke: color, 'stroke-width': width,
        }
        if (options.dash) attrs['stroke-dasharray'] = options.dash.join(',')

        elements.push({ type: 'line', key: `annot-line-y-${options.value}`, attrs })

        if (options.label) {
          elements.push({
            type: 'text',
            key: `annot-label-y-${options.value}`,
            text: options.label,
            attrs: {
              x: ctx.width - 4,
              y: y - 4,
              fill: color,
              'text-anchor': 'end',
              'font-size': ctx.theme.fontSize.label,
              'font-family': ctx.theme.fontFamily,
            },
          })
        }
      }

      return elements
    },
  }
}

export function annotationBand(options: AnnotationBandOptions): Layer {
  return {
    type: 'annotation-band',
    prepare(ctx: LayerContext): RenderElement[] {
      const color = options.color ?? ctx.theme.palette[0]
      const opacity = options.opacity ?? 0.1
      const elements: RenderElement[] = []

      if (options.axis === 'x') {
        const x1 = ctx.xScale.map(options.from as never)
        const x2 = ctx.xScale.map(options.to as never)
        elements.push({
          type: 'rect',
          key: `annot-band-x-${options.from}-${options.to}`,
          attrs: {
            x: Math.min(x1, x2),
            y: 0,
            width: Math.abs(x2 - x1),
            height: ctx.height,
            fill: color,
            opacity,
          },
        })
      } else {
        const y1 = ctx.yScale.map(options.from as never)
        const y2 = ctx.yScale.map(options.to as never)
        elements.push({
          type: 'rect',
          key: `annot-band-y-${options.from}-${options.to}`,
          attrs: {
            x: 0,
            y: Math.min(y1, y2),
            width: ctx.width,
            height: Math.abs(y2 - y1),
            fill: color,
            opacity,
          },
        })
      }

      if (options.label) {
        elements.push({
          type: 'text',
          key: `annot-band-label-${options.from}-${options.to}`,
          text: options.label,
          attrs: {
            x: options.axis === 'x'
              ? (ctx.xScale.map(options.from as never) + ctx.xScale.map(options.to as never)) / 2
              : ctx.width - 4,
            y: options.axis === 'y'
              ? (ctx.yScale.map(options.from as never) + ctx.yScale.map(options.to as never)) / 2
              : 12,
            'text-anchor': options.axis === 'x' ? 'middle' : 'end',
            fill: color,
            'font-size': ctx.theme.fontSize.label,
            'font-family': ctx.theme.fontFamily,
            'font-weight': ctx.theme.fontWeight.bold,
          },
        })
      }

      return elements
    },
  }
}
