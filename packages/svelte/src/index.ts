// Svelte wrapper for Grove
// This provides a factory function since Svelte components are typically .svelte files.
// For vanilla JS/TS Svelte usage, this wrapper creates and manages a Grove instance.

import {
  grove as createGrove,
  type DataSource,
  type Mapping,
  type Layer,
  type GroveConfig,
  type AnimationConfig,
  type TooltipConfig,
  type Theme,
  type GroveEventHandler,
  Grove as GroveInstance,
  line,
  bar,
  area,
  scatter,
  donut,
  gauge,
  heatmap,
  treemap,
  sparkline,
} from '@grove-charts/core'

export interface GroveActionOptions {
  data: DataSource
  mapping: Mapping
  layers?: Layer[]
  axes?: GroveConfig['axes']
  theme?: string | Theme
  animate?: AnimationConfig | false
  tooltip?: boolean | TooltipConfig
  crosshair?: 'x' | 'y' | 'xy'
  aspect?: number
  height?: number
  width?: number
  renderer?: 'svg' | 'canvas'
  onClick?: GroveEventHandler
  onHover?: GroveEventHandler
}

/**
 * Svelte action for creating a Grove chart.
 *
 * Usage:
 * ```svelte
 * <div use:groveAction={{
 *   data: myData,
 *   mapping: { x: 'date', y: 'value' },
 *   layers: [line({ curve: 'monotone' })],
 *   theme: 'midnight'
 * }} />
 * ```
 */
export function groveAction(node: HTMLElement, options: GroveActionOptions) {
  let instance: GroveInstance | null = null

  function create(opts: GroveActionOptions) {
    if (instance) instance.destroy()

    const g = createGrove(node, {
      data: opts.data,
      mapping: opts.mapping,
      layers: opts.layers,
      axes: opts.axes,
      theme: opts.theme,
      animate: opts.animate,
      tooltip: opts.tooltip,
      renderer: opts.renderer,
      aspect: opts.aspect,
      height: opts.height,
      width: opts.width,
    })

    if (opts.crosshair) g.crosshair(opts.crosshair)
    if (opts.onClick) g.on('click', opts.onClick)
    if (opts.onHover) g.on('hover', opts.onHover)

    g.render()
    instance = g
  }

  create(options)

  return {
    update(newOptions: GroveActionOptions) {
      create(newOptions)
    },
    destroy() {
      instance?.destroy()
      instance = null
    },
  }
}

// Re-export layers
export { line, bar, area, scatter, donut, gauge, heatmap, treemap, sparkline }

// Re-export core types
export type { DataSource, Mapping, Layer, Theme, AnimationConfig, GroveConfig } from '@grove-charts/core'
