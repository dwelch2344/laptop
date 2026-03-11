import type { Renderer, RenderElement, AnimationConfig } from '../types.js'
import { AnimationEngine } from '../animation/engine.js'

export class CanvasRenderer implements Renderer {
  type = 'canvas' as const
  private canvas: HTMLCanvasElement | null = null
  private ctx: CanvasRenderingContext2D | null = null
  private animationEngine = new AnimationEngine()
  private prevElements: RenderElement[] = []
  private dpr = 1

  mount(container: HTMLElement, width: number, height: number): void {
    this.dpr = window.devicePixelRatio || 1
    this.canvas = document.createElement('canvas')
    this.canvas.style.display = 'block'
    this.setSize(width, height)
    this.ctx = this.canvas.getContext('2d')
    container.appendChild(this.canvas)

    this.animationEngine.setFrameCallback((elements) => {
      this.renderImmediate(elements)
    })
  }

  private setSize(width: number, height: number): void {
    if (!this.canvas) return
    this.canvas.width = width * this.dpr
    this.canvas.height = height * this.dpr
    this.canvas.style.width = `${width}px`
    this.canvas.style.height = `${height}px`
    this.ctx?.scale(this.dpr, this.dpr)
  }

  render(elements: RenderElement[], animate?: AnimationConfig): void {
    if (animate && this.prevElements.length > 0) {
      this.animationEngine.transition(this.prevElements, elements, animate)
    } else {
      this.renderImmediate(elements)
    }
    this.prevElements = elements
  }

  private renderImmediate(elements: RenderElement[]): void {
    if (!this.ctx || !this.canvas) return
    this.ctx.clearRect(0, 0, this.canvas.width / this.dpr, this.canvas.height / this.dpr)

    for (const el of elements) {
      this.drawElement(el)
    }
  }

  private drawElement(el: RenderElement): void {
    const ctx = this.ctx
    if (!ctx) return

    ctx.save()

    const a = el.attrs
    const opacity = typeof a.opacity === 'number' ? a.opacity : 1
    ctx.globalAlpha = opacity

    switch (el.type) {
      case 'rect': {
        const x = Number(a.x ?? 0)
        const y = Number(a.y ?? 0)
        const w = Number(a.width ?? 0)
        const h = Number(a.height ?? 0)
        const rx = Number(a.rx ?? 0)

        if (a.fill && a.fill !== 'none') {
          ctx.fillStyle = String(a.fill)
          if (rx > 0) {
            this.roundRect(ctx, x, y, w, h, rx)
            ctx.fill()
          } else {
            ctx.fillRect(x, y, w, h)
          }
        }
        if (a.stroke && a.stroke !== 'none') {
          ctx.strokeStyle = String(a.stroke)
          ctx.lineWidth = Number(a['stroke-width'] ?? 1)
          if (rx > 0) {
            this.roundRect(ctx, x, y, w, h, rx)
            ctx.stroke()
          } else {
            ctx.strokeRect(x, y, w, h)
          }
        }
        break
      }

      case 'circle': {
        const cx = Number(a.cx ?? 0)
        const cy = Number(a.cy ?? 0)
        const r = Number(a.r ?? 0)
        ctx.beginPath()
        ctx.arc(cx, cy, r, 0, Math.PI * 2)
        if (a.fill && a.fill !== 'none') {
          ctx.fillStyle = String(a.fill)
          ctx.fill()
        }
        if (a.stroke && a.stroke !== 'none') {
          ctx.strokeStyle = String(a.stroke)
          ctx.lineWidth = Number(a['stroke-width'] ?? 1)
          ctx.stroke()
        }
        break
      }

      case 'path':
      case 'arc': {
        const d = String(a.d ?? '')
        if (d) {
          const path = new Path2D(d)
          if (a.fill && a.fill !== 'none') {
            ctx.fillStyle = String(a.fill)
            ctx.fill(path)
          }
          if (a.stroke && a.stroke !== 'none') {
            ctx.strokeStyle = String(a.stroke)
            ctx.lineWidth = Number(a['stroke-width'] ?? 1)
            ctx.lineCap = 'round'
            ctx.lineJoin = 'round'
            ctx.stroke(path)
          }
        }
        break
      }

      case 'line': {
        ctx.beginPath()
        ctx.moveTo(Number(a.x1 ?? 0), Number(a.y1 ?? 0))
        ctx.lineTo(Number(a.x2 ?? 0), Number(a.y2 ?? 0))
        ctx.strokeStyle = String(a.stroke ?? '#000')
        ctx.lineWidth = Number(a['stroke-width'] ?? 1)
        if (a['stroke-dasharray']) {
          const dashes = String(a['stroke-dasharray']).split(/[\s,]+/).map(Number)
          ctx.setLineDash(dashes)
        }
        ctx.stroke()
        break
      }

      case 'text': {
        const x = Number(a.x ?? 0)
        const y = Number(a.y ?? 0)
        const fontSize = Number(a['font-size'] ?? 12)
        const fontFamily = String(a['font-family'] ?? 'system-ui')
        const fontWeight = String(a['font-weight'] ?? 'normal')
        ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`
        ctx.textAlign = (a['text-anchor'] === 'middle' ? 'center' : a['text-anchor'] === 'end' ? 'right' : 'left') as CanvasTextAlign
        ctx.textBaseline = String(a['dominant-baseline'] ?? 'alphabetic') === 'central' ? 'middle' : 'alphabetic'
        ctx.fillStyle = String(a.fill ?? '#000')
        ctx.fillText(el.text ?? '', x, y)
        break
      }

      case 'group': {
        if (el.children) {
          for (const child of el.children) {
            this.drawElement(child)
          }
        }
        break
      }
    }

    ctx.restore()
  }

  private roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
    ctx.beginPath()
    ctx.moveTo(x + r, y)
    ctx.lineTo(x + w - r, y)
    ctx.quadraticCurveTo(x + w, y, x + w, y + r)
    ctx.lineTo(x + w, y + h - r)
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
    ctx.lineTo(x + r, y + h)
    ctx.quadraticCurveTo(x, y + h, x, y + h - r)
    ctx.lineTo(x, y + r)
    ctx.quadraticCurveTo(x, y, x + r, y)
    ctx.closePath()
  }

  clear(): void {
    if (this.ctx && this.canvas) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)
    }
    this.prevElements = []
  }

  resize(width: number, height: number): void {
    this.setSize(width, height)
  }

  destroy(): void {
    this.animationEngine.stop()
    this.canvas?.remove()
    this.canvas = null
    this.ctx = null
  }
}
