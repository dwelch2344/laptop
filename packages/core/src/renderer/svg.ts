import type { Renderer, RenderElement, AnimationConfig } from '../types.js'
import { AnimationEngine } from '../animation/engine.js'

const SVG_NS = 'http://www.w3.org/2000/svg'

export class SvgRenderer implements Renderer {
  type = 'svg' as const
  private svg: SVGSVGElement | null = null
  private elementMap = new Map<string, SVGElement>()
  private animationEngine = new AnimationEngine()
  private prevElements: RenderElement[] = []

  mount(container: HTMLElement, width: number, height: number): void {
    this.svg = document.createElementNS(SVG_NS, 'svg')
    this.svg.setAttribute('width', String(width))
    this.svg.setAttribute('height', String(height))
    this.svg.setAttribute('viewBox', `0 0 ${width} ${height}`)
    this.svg.style.display = 'block'
    this.svg.style.overflow = 'visible'
    container.appendChild(this.svg)

    this.animationEngine.setFrameCallback((elements) => {
      this.renderImmediate(elements)
    })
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
    if (!this.svg) return

    const usedKeys = new Set<string>()

    for (const el of elements) {
      usedKeys.add(el.key)
      let svgEl = this.elementMap.get(el.key)

      if (!svgEl || svgEl.tagName.toLowerCase() !== el.type) {
        if (svgEl) svgEl.remove()
        svgEl = this.createElement(el)
        this.elementMap.set(el.key, svgEl)
        this.svg.appendChild(svgEl)
      }

      this.updateElement(svgEl, el)
    }

    // Remove orphaned elements
    for (const [key, svgEl] of this.elementMap) {
      if (!usedKeys.has(key)) {
        svgEl.remove()
        this.elementMap.delete(key)
      }
    }
  }

  private createElement(el: RenderElement): SVGElement {
    const svgEl = document.createElementNS(SVG_NS, el.type === 'arc' ? 'path' : el.type)
    svgEl.setAttribute('data-key', el.key)
    return svgEl
  }

  private updateElement(svgEl: SVGElement, el: RenderElement): void {
    for (const [attr, value] of Object.entries(el.attrs)) {
      svgEl.setAttribute(attr, String(value))
    }

    if (el.style) {
      for (const [prop, value] of Object.entries(el.style)) {
        (svgEl as SVGElement & { style: CSSStyleDeclaration }).style.setProperty(
          prop.replace(/([A-Z])/g, '-$1').toLowerCase(),
          String(value),
        )
      }
    }

    if (el.text && svgEl instanceof SVGTextElement) {
      svgEl.textContent = el.text
    }

    if (el.children) {
      // Handle children for groups
      if (svgEl instanceof SVGGElement) {
        while (svgEl.children.length > el.children.length) {
          svgEl.lastChild?.remove()
        }
        for (let i = 0; i < el.children.length; i++) {
          const child = el.children[i]
          let childEl = svgEl.children[i] as SVGElement | undefined
          if (!childEl || childEl.tagName.toLowerCase() !== child.type) {
            if (childEl) childEl.remove()
            childEl = this.createElement(child)
            if (i < svgEl.children.length) {
              svgEl.insertBefore(childEl, svgEl.children[i])
            } else {
              svgEl.appendChild(childEl)
            }
          }
          this.updateElement(childEl, child)
        }
      }
    }
  }

  clear(): void {
    if (this.svg) {
      while (this.svg.firstChild) {
        this.svg.firstChild.remove()
      }
    }
    this.elementMap.clear()
    this.prevElements = []
  }

  resize(width: number, height: number): void {
    if (this.svg) {
      this.svg.setAttribute('width', String(width))
      this.svg.setAttribute('height', String(height))
      this.svg.setAttribute('viewBox', `0 0 ${width} ${height}`)
    }
  }

  destroy(): void {
    this.animationEngine.stop()
    this.clear()
    this.svg?.remove()
    this.svg = null
  }
}
