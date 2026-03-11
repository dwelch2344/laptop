// High-level chart presets — convenience wrappers around core grove API
import {
  grove,
  line,
  bar,
  area,
  scatter,
  donut,
  gauge,
  heatmap,
  treemap,
  sparkline,
  type DataSource,
  type Mapping,
  type GroveConfig,
  type LineOptions,
  type BarOptions,
  type AreaOptions,
  type ScatterOptions,
  type DonutOptions,
  type GaugeOptions,
  type HeatmapOptions,
  type TreemapOptions,
  type SparklineOptions,
} from '@grove-charts/core'

interface ChartPresetConfig extends Omit<GroveConfig, 'layers'> {
  data: DataSource
  mapping: Mapping
}

export function lineChart(target: string | HTMLElement, config: ChartPresetConfig & LineOptions) {
  const { data, mapping, curve, stroke, color, dash, ...rest } = config
  return grove(target, { ...rest, data, mapping, layers: [line({ curve, stroke, color, dash })] }).render()
}

export function barChart(target: string | HTMLElement, config: ChartPresetConfig & BarOptions) {
  const { data, mapping, color, horizontal, stacked, radius, gap, ...rest } = config
  return grove(target, { ...rest, data, mapping, layers: [bar({ color, horizontal, stacked, radius, gap })] }).render()
}

export function areaChart(target: string | HTMLElement, config: ChartPresetConfig & AreaOptions) {
  const { data, mapping, curve, opacity, color, stroke, y, y0, ...rest } = config
  return grove(target, {
    ...rest, data, mapping,
    layers: [area({ curve, opacity, color, y, y0 }), line({ curve, stroke: stroke ?? 2, color })],
  }).render()
}

export function scatterChart(target: string | HTMLElement, config: ChartPresetConfig & ScatterOptions) {
  const { data, mapping, color, radius, opacity, stroke: sStroke, strokeWidth, ...rest } = config
  return grove(target, { ...rest, data, mapping, layers: [scatter({ color, radius, opacity, stroke: sStroke, strokeWidth })] }).render()
}

export function donutChart(target: string | HTMLElement, config: ChartPresetConfig & DonutOptions) {
  const { data, mapping, innerRadius, padAngle, cornerRadius, labels, ...rest } = config
  return grove(target, { ...rest, data, mapping, layers: [donut({ innerRadius, padAngle, cornerRadius, labels })] }).render()
}

export function pieChart(target: string | HTMLElement, config: ChartPresetConfig & DonutOptions) {
  return donutChart(target, { ...config, innerRadius: 0 })
}

export function gaugeChart(target: string | HTMLElement, config: ChartPresetConfig & GaugeOptions) {
  const { data, mapping, min, max, startAngle, endAngle, thickness, color, trackColor, label, ...rest } = config
  return grove(target, { ...rest, data, mapping, layers: [gauge({ min, max, startAngle, endAngle, thickness, color, trackColor, label })] }).render()
}

export function heatmapChart(target: string | HTMLElement, config: ChartPresetConfig & HeatmapOptions) {
  const { data, mapping, colorLow, colorHigh, radius, gap, ...rest } = config
  return grove(target, { ...rest, data, mapping, layers: [heatmap({ colorLow, colorHigh, radius, gap })] }).render()
}

export function treemapChart(target: string | HTMLElement, config: ChartPresetConfig & TreemapOptions) {
  const { data, mapping, labels, gap, ...rest } = config
  return grove(target, { ...rest, data, mapping, layers: [treemap({ labels, gap })] }).render()
}

export function sparklineChart(target: string | HTMLElement, config: ChartPresetConfig & SparklineOptions) {
  const { data, mapping, color, stroke, fill, fillOpacity, ...rest } = config
  return grove(target, {
    ...rest, data, mapping,
    layers: [sparkline({ color, stroke, fill, fillOpacity })],
    axes: {},
  }).render()
}

// Re-export everything from core for convenience
export * from '@grove-charts/core'
