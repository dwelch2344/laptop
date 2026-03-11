import type { AxisConfig, AxisPosition, RenderElement, Scale, Theme } from '../types.js'
import { TimeScale } from '../scales/time.js'

export interface AxisRenderConfig {
  scale: Scale
  position: AxisPosition
  config: AxisConfig
  theme: Theme
  width: number
  height: number
  plotX: number
  plotY: number
}

export function renderAxis(cfg: AxisRenderConfig): RenderElement[] {
  const { scale, position, config, theme, width, height, plotX, plotY } = cfg
  const elements: RenderElement[] = []
  const tickCount = config.ticks ?? 8
  const ticks = scale.ticks(tickCount)
  const showGrid = config.grid !== false

  const formatter = resolveFormatter(config.format, scale)

  const isHorizontal = position === 'top' || position === 'bottom'
  const groupKey = `axis-${position}`

  // Axis line
  if (isHorizontal) {
    const y = position === 'bottom' ? plotY + height : plotY
    elements.push({
      type: 'line',
      key: `${groupKey}-line`,
      attrs: {
        x1: plotX,
        y1: y,
        x2: plotX + width,
        y2: y,
        stroke: theme.axisLine,
        'stroke-width': 1,
      },
    })
  } else {
    const x = position === 'right' ? plotX + width : plotX
    elements.push({
      type: 'line',
      key: `${groupKey}-line`,
      attrs: {
        x1: x,
        y1: plotY,
        x2: x,
        y2: plotY + height,
        stroke: theme.axisLine,
        'stroke-width': 1,
      },
    })
  }

  // Ticks and labels
  for (let i = 0; i < ticks.length; i++) {
    const tick = ticks[i]
    const pos = scale.map(tick as never)
    const label = formatter(tick)

    if (isHorizontal) {
      const x = plotX + pos
      const y = position === 'bottom' ? plotY + height : plotY

      // Grid line
      if (showGrid) {
        elements.push({
          type: 'line',
          key: `${groupKey}-grid-${i}`,
          attrs: {
            x1: x, y1: plotY,
            x2: x, y2: plotY + height,
            stroke: theme.gridLine,
            'stroke-width': 1,
          },
        })
      }

      // Tick mark
      elements.push({
        type: 'line',
        key: `${groupKey}-tick-${i}`,
        attrs: {
          x1: x, y1: y,
          x2: x, y2: y + (position === 'bottom' ? 6 : -6),
          stroke: theme.axisLine,
          'stroke-width': 1,
        },
      })

      // Label
      elements.push({
        type: 'text',
        key: `${groupKey}-label-${i}`,
        text: label,
        attrs: {
          x,
          y: y + (position === 'bottom' ? 20 : -12),
          'text-anchor': 'middle',
          fill: theme.textMuted,
          'font-size': theme.fontSize.label,
          'font-family': theme.fontFamily,
        },
      })
    } else {
      const x = position === 'right' ? plotX + width : plotX
      const y = plotY + pos

      // Grid line
      if (showGrid) {
        elements.push({
          type: 'line',
          key: `${groupKey}-grid-${i}`,
          attrs: {
            x1: plotX, y1: y,
            x2: plotX + width, y2: y,
            stroke: theme.gridLine,
            'stroke-width': 1,
          },
        })
      }

      // Tick mark
      elements.push({
        type: 'line',
        key: `${groupKey}-tick-${i}`,
        attrs: {
          x1: x, y1: y,
          x2: x + (position === 'right' ? 6 : -6), y2: y,
          stroke: theme.axisLine,
          'stroke-width': 1,
        },
      })

      // Label
      elements.push({
        type: 'text',
        key: `${groupKey}-label-${i}`,
        text: label,
        attrs: {
          x: x + (position === 'right' ? 12 : -8),
          y,
          'text-anchor': position === 'right' ? 'start' : 'end',
          'dominant-baseline': 'central',
          fill: theme.textMuted,
          'font-size': theme.fontSize.label,
          'font-family': theme.fontFamily,
        },
      })
    }
  }

  // Axis title
  if (config.label) {
    if (isHorizontal) {
      elements.push({
        type: 'text',
        key: `${groupKey}-title`,
        text: config.label,
        attrs: {
          x: plotX + width / 2,
          y: position === 'bottom' ? plotY + height + 36 : plotY - 28,
          'text-anchor': 'middle',
          fill: theme.text,
          'font-size': theme.fontSize.base,
          'font-family': theme.fontFamily,
          'font-weight': theme.fontWeight.bold,
        },
      })
    } else {
      elements.push({
        type: 'text',
        key: `${groupKey}-title`,
        text: config.label,
        attrs: {
          x: position === 'right' ? plotX + width + 40 : plotX - 40,
          y: plotY + height / 2,
          'text-anchor': 'middle',
          'dominant-baseline': 'central',
          fill: theme.text,
          'font-size': theme.fontSize.base,
          'font-family': theme.fontFamily,
          'font-weight': theme.fontWeight.bold,
          transform: `rotate(-90, ${position === 'right' ? plotX + width + 40 : plotX - 40}, ${plotY + height / 2})`,
        },
      })
    }
  }

  return elements
}

function resolveFormatter(
  format: string | ((value: unknown) => string) | undefined,
  scale: Scale,
): (value: unknown) => string {
  if (typeof format === 'function') return format
  if (format === 'monthYear' || format === 'month') {
    return (v) => {
      if (v instanceof Date) {
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
        return format === 'monthYear'
          ? `${months[v.getMonth()]} ${v.getFullYear()}`
          : months[v.getMonth()]
      }
      return String(v)
    }
  }
  if (scale instanceof TimeScale) {
    return scale.tickFormat()
  }
  return (v) => {
    if (typeof v === 'number') {
      if (Math.abs(v) >= 1e6) return `${(v / 1e6).toFixed(1)}M`
      if (Math.abs(v) >= 1e3) return `${(v / 1e3).toFixed(1)}K`
      return v % 1 === 0 ? String(v) : v.toFixed(1)
    }
    return String(v)
  }
}
