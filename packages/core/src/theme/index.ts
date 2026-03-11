import type { Theme } from '../types.js'
import { easeOut } from '../animation/easing.js'

const themeRegistry = new Map<string, Theme>()

export function defineTheme(config: Partial<Theme> & { name: string; extends?: Theme }): Theme {
  const base = config.extends ?? daylight
  const theme: Theme = {
    ...base,
    ...config,
    fontSize: { ...base.fontSize, ...config.fontSize },
    fontWeight: { ...base.fontWeight, ...config.fontWeight },
    padding: { ...base.padding, ...config.padding },
    duration: { ...base.duration, ...config.duration },
  }
  themeRegistry.set(theme.name, theme)
  return theme
}

export function getTheme(nameOrTheme: string | Theme): Theme {
  if (typeof nameOrTheme === 'object') return nameOrTheme
  return themeRegistry.get(nameOrTheme) ?? daylight
}

export function registerTheme(theme: Theme): void {
  themeRegistry.set(theme.name, theme)
}

export function applyThemeCssVars(el: HTMLElement, theme: Theme): void {
  const style = el.style
  style.setProperty('--grove-bg', theme.background)
  style.setProperty('--grove-surface', theme.surface)
  style.setProperty('--grove-text', theme.text)
  style.setProperty('--grove-text-muted', theme.textMuted)
  style.setProperty('--grove-grid', theme.gridLine)
  style.setProperty('--grove-axis', theme.axisLine)
  style.setProperty('--grove-font', theme.fontFamily)
  style.setProperty('--grove-font-size', `${theme.fontSize.base}px`)
  style.setProperty('--grove-radius', `${theme.borderRadius}px`)
  style.setProperty('--grove-focus-ring', theme.focusRing)
  theme.palette.forEach((color, i) => {
    style.setProperty(`--grove-color-${i}`, color)
  })
}

// ─── Built-in themes ────────────────────────────────────────────────────────

export const daylight: Theme = {
  name: 'daylight',
  palette: ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'],
  background: '#ffffff',
  surface: '#f8fafc',
  text: '#1e293b',
  textMuted: '#94a3b8',
  gridLine: '#e2e8f0',
  axisLine: '#cbd5e1',
  fontFamily: 'system-ui, -apple-system, sans-serif',
  fontSize: { base: 12, label: 11, title: 16 },
  fontWeight: { normal: 400, bold: 600 },
  borderRadius: 4,
  pointRadius: 4,
  strokeWidth: 2,
  padding: { top: 20, right: 20, bottom: 40, left: 50 },
  duration: { enter: 400, update: 300, exit: 200 },
  easing: easeOut,
  hoverLift: 2,
  focusRing: '#3b82f680',
}

export const midnight: Theme = {
  name: 'midnight',
  palette: ['#60a5fa', '#f87171', '#34d399', '#fbbf24', '#a78bfa', '#f472b6', '#22d3ee', '#a3e635'],
  background: '#0f172a',
  surface: '#1e293b',
  text: '#f1f5f9',
  textMuted: '#64748b',
  gridLine: '#1e293b',
  axisLine: '#334155',
  fontFamily: 'system-ui, -apple-system, sans-serif',
  fontSize: { base: 12, label: 11, title: 16 },
  fontWeight: { normal: 400, bold: 600 },
  borderRadius: 4,
  pointRadius: 4,
  strokeWidth: 2,
  padding: { top: 20, right: 20, bottom: 40, left: 50 },
  duration: { enter: 400, update: 300, exit: 200 },
  easing: easeOut,
  hoverLift: 2,
  focusRing: '#60a5fa80',
}

export const dusk: Theme = {
  name: 'dusk',
  palette: ['#818cf8', '#fb7185', '#5eead4', '#fcd34d', '#c084fc', '#f9a8d4', '#67e8f9', '#bef264'],
  background: '#1a1625',
  surface: '#2d2640',
  text: '#e8e0f0',
  textMuted: '#8b7fa8',
  gridLine: '#2d2640',
  axisLine: '#3d3555',
  fontFamily: 'system-ui, -apple-system, sans-serif',
  fontSize: { base: 12, label: 11, title: 16 },
  fontWeight: { normal: 400, bold: 600 },
  borderRadius: 6,
  pointRadius: 4,
  strokeWidth: 2,
  padding: { top: 20, right: 20, bottom: 40, left: 50 },
  duration: { enter: 500, update: 350, exit: 250 },
  easing: easeOut,
  hoverLift: 3,
  focusRing: '#818cf880',
}

export const ocean: Theme = {
  name: 'ocean',
  palette: ['#06b6d4', '#0ea5e9', '#2dd4bf', '#38bdf8', '#67e8f9', '#a5f3fc', '#7dd3fc', '#bae6fd'],
  background: '#0c1929',
  surface: '#132f4c',
  text: '#b2d4e8',
  textMuted: '#5090b0',
  gridLine: '#132f4c',
  axisLine: '#1a3f5c',
  fontFamily: 'system-ui, -apple-system, sans-serif',
  fontSize: { base: 12, label: 11, title: 16 },
  fontWeight: { normal: 400, bold: 600 },
  borderRadius: 8,
  pointRadius: 5,
  strokeWidth: 2.5,
  padding: { top: 20, right: 20, bottom: 40, left: 50 },
  duration: { enter: 600, update: 400, exit: 300 },
  easing: easeOut,
  hoverLift: 2,
  focusRing: '#06b6d480',
}

export const ember: Theme = {
  name: 'ember',
  palette: ['#f97316', '#ef4444', '#eab308', '#f59e0b', '#dc2626', '#fb923c', '#fbbf24', '#fca5a5'],
  background: '#1c1210',
  surface: '#2c1f1a',
  text: '#f5e6d8',
  textMuted: '#a08070',
  gridLine: '#2c1f1a',
  axisLine: '#3c2f2a',
  fontFamily: 'system-ui, -apple-system, sans-serif',
  fontSize: { base: 12, label: 11, title: 16 },
  fontWeight: { normal: 400, bold: 600 },
  borderRadius: 3,
  pointRadius: 4,
  strokeWidth: 2,
  padding: { top: 20, right: 20, bottom: 40, left: 50 },
  duration: { enter: 350, update: 250, exit: 180 },
  easing: easeOut,
  hoverLift: 2,
  focusRing: '#f9731680',
}

// Register all built-in themes
;[daylight, midnight, dusk, ocean, ember].forEach(registerTheme)
