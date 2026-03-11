import type { Padding, Rect } from '../types.js'
import { defaultPadding } from '../utils.js'

export interface LayoutConfig {
  width?: number
  height?: number
  aspect?: number
  padding?: Partial<Padding>
}

export interface Layout {
  outerWidth: number
  outerHeight: number
  padding: Padding
  plotArea: Rect
}

export function computeLayout(container: { width: number; height: number }, config: LayoutConfig): Layout {
  const outerWidth = config.width ?? container.width
  let outerHeight: number
  if (config.height) {
    outerHeight = config.height
  } else if (config.aspect) {
    outerHeight = outerWidth / config.aspect
  } else {
    outerHeight = container.height
  }

  const padding = defaultPadding(config.padding)

  const plotArea: Rect = {
    x: padding.left,
    y: padding.top,
    width: Math.max(0, outerWidth - padding.left - padding.right),
    height: Math.max(0, outerHeight - padding.top - padding.bottom),
  }

  return { outerWidth, outerHeight, padding, plotArea }
}

export function observeResize(
  element: HTMLElement,
  callback: (entry: { width: number; height: number }) => void,
): () => void {
  const ro = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const { width, height } = entry.contentRect
      callback({ width, height })
    }
  })
  ro.observe(element)
  return () => ro.disconnect()
}
