import type { Layer, LayerContext, RenderElement } from '../types.js'
import { resolveAccessor } from '../utils.js'

export interface TreemapOptions {
  labels?: boolean
  gap?: number
}

interface TreemapNode {
  value: number
  label: string
  color: string
  index: number
}

function squarify(
  nodes: TreemapNode[],
  x: number, y: number, w: number, h: number,
  gap: number,
): { node: TreemapNode; x: number; y: number; w: number; h: number }[] {
  if (nodes.length === 0) return []
  if (nodes.length === 1) {
    return [{ node: nodes[0], x: x + gap / 2, y: y + gap / 2, w: w - gap, h: h - gap }]
  }

  const total = nodes.reduce((s, n) => s + n.value, 0)
  if (total === 0) return []

  // Simple slice-and-dice
  const results: { node: TreemapNode; x: number; y: number; w: number; h: number }[] = []
  let offset = 0

  const horizontal = w >= h

  for (const node of nodes) {
    const fraction = node.value / total
    if (horizontal) {
      const nodeW = fraction * w
      results.push({
        node,
        x: x + offset + gap / 2,
        y: y + gap / 2,
        w: nodeW - gap,
        h: h - gap,
      })
      offset += nodeW
    } else {
      const nodeH = fraction * h
      results.push({
        node,
        x: x + gap / 2,
        y: y + offset + gap / 2,
        w: w - gap,
        h: nodeH - gap,
      })
      offset += nodeH
    }
  }

  return results
}

export function treemap(options: TreemapOptions = {}): Layer {
  const gap = options.gap ?? 2
  const showLabels = options.labels ?? true

  return {
    type: 'treemap',
    prepare(ctx: LayerContext): RenderElement[] {
      const valueField = ctx.mapping.value ?? ctx.mapping.y
      const labelField = ctx.mapping.label ?? ctx.mapping.x
      const getValue = resolveAccessor<number>(valueField)
      const getLabel = resolveAccessor<string>(labelField)

      const nodes: TreemapNode[] = ctx.data
        .map((d, i) => ({
          value: getValue(d, i),
          label: String(getLabel(d, i)),
          color: ctx.colorScale
            ? ctx.colorScale.map(String(getLabel(d, i)))
            : ctx.theme.palette[i % ctx.theme.palette.length],
          index: i,
        }))
        .sort((a, b) => b.value - a.value)

      const rects = squarify(nodes, 0, 0, ctx.width, ctx.height, gap)
      const elements: RenderElement[] = []

      for (const rect of rects) {
        elements.push({
          type: 'rect',
          key: `treemap-${rect.node.index}`,
          attrs: {
            x: rect.x,
            y: rect.y,
            width: Math.max(0, rect.w),
            height: Math.max(0, rect.h),
            fill: rect.node.color,
            rx: ctx.theme.borderRadius,
          },
        })

        if (showLabels && rect.w > 30 && rect.h > 20) {
          elements.push({
            type: 'text',
            key: `treemap-label-${rect.node.index}`,
            text: rect.node.label,
            attrs: {
              x: rect.x + 6,
              y: rect.y + 16,
              fill: ctx.theme.background,
              'font-size': ctx.theme.fontSize.label,
              'font-family': ctx.theme.fontFamily,
              'font-weight': ctx.theme.fontWeight.bold,
            },
          })
        }
      }

      return elements
    },
  }
}
