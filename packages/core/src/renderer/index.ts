import type { Renderer, RendererType } from '../types.js'
import { SvgRenderer } from './svg.js'
import { CanvasRenderer } from './canvas.js'

export { SvgRenderer } from './svg.js'
export { CanvasRenderer } from './canvas.js'

export function createRenderer(type: RendererType = 'svg'): Renderer {
  return type === 'canvas' ? new CanvasRenderer() : new SvgRenderer()
}
