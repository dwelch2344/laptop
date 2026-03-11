import type { Layer, LayerContext, RenderElement } from '../types.js'
import { resolveAccessor, colorToRgba } from '../utils.js'

export interface HeatmapOptions {
  colorLow?: string
  colorHigh?: string
  radius?: number
  gap?: number
}

function interpolateColor(low: string, high: string, t: number): string {
  const lo = colorToRgba(low) ?? [255, 255, 255, 1]
  const hi = colorToRgba(high) ?? [0, 0, 0, 1]
  const r = Math.round(lo[0] + (hi[0] - lo[0]) * t)
  const g = Math.round(lo[1] + (hi[1] - lo[1]) * t)
  const b = Math.round(lo[2] + (hi[2] - lo[2]) * t)
  return `rgb(${r},${g},${b})`
}

export function heatmap(options: HeatmapOptions = {}): Layer {
  const gap = options.gap ?? 1

  return {
    type: 'heatmap',
    prepare(ctx: LayerContext): RenderElement[] {
      const getX = resolveAccessor(ctx.mapping.x)
      const getY = resolveAccessor(ctx.mapping.y)
      const valueField = ctx.mapping.value ?? ctx.mapping.color ?? ctx.mapping.y
      const getValue = resolveAccessor<number>(valueField)

      const colorLow = options.colorLow ?? ctx.theme.surface
      const colorHigh = options.colorHigh ?? ctx.theme.palette[0]

      // Get unique x and y values
      const xSet = new Set<string>()
      const ySet = new Set<string>()
      let minVal = Infinity
      let maxVal = -Infinity

      for (let i = 0; i < ctx.data.length; i++) {
        const d = ctx.data[i]
        xSet.add(String(getX(d, i)))
        ySet.add(String(getY(d, i)))
        const v = getValue(d, i)
        if (v < minVal) minVal = v
        if (v > maxVal) maxVal = v
      }

      const xs = [...xSet]
      const ys = [...ySet]
      const cellW = (ctx.width - gap * (xs.length - 1)) / xs.length
      const cellH = (ctx.height - gap * (ys.length - 1)) / ys.length
      const radius = options.radius ?? ctx.theme.borderRadius

      const elements: RenderElement[] = []
      const valRange = maxVal - minVal || 1

      for (let i = 0; i < ctx.data.length; i++) {
        const d = ctx.data[i]
        const xKey = String(getX(d, i))
        const yKey = String(getY(d, i))
        const val = getValue(d, i)
        const t = (val - minVal) / valRange

        const xi = xs.indexOf(xKey)
        const yi = ys.indexOf(yKey)

        elements.push({
          type: 'rect',
          key: `heatmap-${xi}-${yi}`,
          attrs: {
            x: xi * (cellW + gap),
            y: yi * (cellH + gap),
            width: cellW,
            height: cellH,
            fill: interpolateColor(colorLow, colorHigh, t),
            rx: radius,
          },
        })
      }

      return elements
    },
  }
}
