import type { Layer, LayerContext, RenderElement } from '../types.js'
import { resolveAccessor, groupBy } from '../utils.js'

export interface BarOptions {
  color?: string
  y?: string
  horizontal?: boolean
  stacked?: boolean
  radius?: number
  gap?: number
}

export function bar(options: BarOptions = {}): Layer {
  return {
    type: 'bar',
    prepare(ctx: LayerContext): RenderElement[] {
      const getX = resolveAccessor(ctx.mapping.x)
      const yField = options.y ?? ctx.mapping.y
      const getY = resolveAccessor(yField)
      const colorField = ctx.mapping.color
      const borderRadius = options.radius ?? ctx.theme.borderRadius

      const elements: RenderElement[] = []

      if (colorField && !options.stacked) {
        // Grouped bars
        const getColor = resolveAccessor<string>(colorField)
        const categories = [...new Set(ctx.data.map((d, i) => String(getX(d, i))))]
        const series = [...new Set(ctx.data.map((d, i) => getColor(d, i)))]
        const grouped = groupBy(ctx.data, (d) => String(getX(d, 0)))

        const bandwidth = ctx.xScale.bandwidth?.() ?? ctx.width / categories.length
        const groupWidth = bandwidth / series.length
        const gap = options.gap ?? 1

        for (const [catKey, items] of grouped) {
          for (let s = 0; s < items.length; s++) {
            const d = items[s]
            const seriesKey = getColor(d, 0)
            const seriesIdx = series.indexOf(seriesKey)
            const color = ctx.colorScale ? ctx.colorScale.map(seriesKey) : ctx.theme.palette[seriesIdx % ctx.theme.palette.length]
            const baseX = ctx.xScale.map(catKey as never)
            const x = baseX + seriesIdx * groupWidth + gap / 2
            const yVal = getY(d, 0) as number
            const y = ctx.yScale.map(yVal as never)
            const yZero = ctx.yScale.map(0 as never)
            const barHeight = Math.abs(yZero - y)

            elements.push({
              type: 'rect',
              key: `bar-${catKey}-${seriesKey}`,
              attrs: {
                x,
                y: Math.min(y, yZero),
                width: Math.max(0, groupWidth - gap),
                height: barHeight,
                fill: color,
                rx: borderRadius,
              },
            })
          }
        }
      } else if (colorField && options.stacked) {
        // Stacked bars
        const getColor = resolveAccessor<string>(colorField)
        const categories = [...new Set(ctx.data.map((d, i) => String(getX(d, i))))]
        const series = [...new Set(ctx.data.map((d, i) => getColor(d, i)))]
        const grouped = groupBy(ctx.data, (d) => String(getX(d, 0)))

        const bandwidth = ctx.xScale.bandwidth?.() ?? ctx.width / categories.length
        const gap = options.gap ?? 2

        for (const [catKey, items] of grouped) {
          let stackBase = ctx.yScale.map(0 as never)

          for (const d of items) {
            const seriesKey = getColor(d, 0)
            const seriesIdx = series.indexOf(seriesKey)
            const color = ctx.colorScale ? ctx.colorScale.map(seriesKey) : ctx.theme.palette[seriesIdx % ctx.theme.palette.length]
            const baseX = ctx.xScale.map(catKey as never)
            const yVal = getY(d, 0) as number
            const barHeight = Math.abs(ctx.yScale.map(0 as never) - ctx.yScale.map(yVal as never))

            elements.push({
              type: 'rect',
              key: `bar-${catKey}-${seriesKey}`,
              attrs: {
                x: baseX + gap / 2,
                y: stackBase - barHeight,
                width: Math.max(0, bandwidth - gap),
                height: barHeight,
                fill: color,
                rx: borderRadius,
              },
            })

            stackBase -= barHeight
          }
        }
      } else {
        // Simple bars
        const bandwidth = ctx.xScale.bandwidth?.() ?? ctx.width / ctx.data.length
        const gap = options.gap ?? 2
        const color = options.color ?? ctx.theme.palette[0]

        for (let i = 0; i < ctx.data.length; i++) {
          const d = ctx.data[i]
          const xVal = getX(d, i)
          const yVal = getY(d, i) as number
          const x = ctx.xScale.map(xVal as never)
          const y = ctx.yScale.map(yVal as never)
          const yZero = ctx.yScale.map(0 as never)
          const barHeight = Math.abs(yZero - y)

          elements.push({
            type: 'rect',
            key: `bar-${i}`,
            attrs: {
              x: x + gap / 2,
              y: Math.min(y, yZero),
              width: Math.max(0, bandwidth - gap),
              height: barHeight,
              fill: color,
              rx: borderRadius,
            },
          })
        }
      }

      return elements
    },
  }
}
