import type { AnimationConfig, EasingFn, RenderElement } from '../types.js'
import { easeOut } from './easing.js'

interface AnimatedNode {
  key: string
  element: RenderElement
  fromAttrs: Record<string, number>
  toAttrs: Record<string, number>
  progress: number
  easing: EasingFn
  duration: number
  delay: number
  phase: 'enter' | 'update' | 'exit'
}

const ANIMATABLE_ATTRS = new Set([
  'x', 'y', 'width', 'height', 'r', 'cx', 'cy',
  'x1', 'y1', 'x2', 'y2', 'opacity', 'stroke-width',
])

function numericAttrs(attrs: Record<string, string | number>): Record<string, number> {
  const result: Record<string, number> = {}
  for (const [k, v] of Object.entries(attrs)) {
    if (ANIMATABLE_ATTRS.has(k) && typeof v === 'number') {
      result[k] = v
    }
  }
  return result
}

function interpolateAttrs(
  from: Record<string, number>,
  to: Record<string, number>,
  t: number,
): Record<string, number> {
  const result: Record<string, number> = {}
  const allKeys = new Set([...Object.keys(from), ...Object.keys(to)])
  for (const k of allKeys) {
    const a = from[k] ?? to[k] ?? 0
    const b = to[k] ?? from[k] ?? 0
    result[k] = a + (b - a) * t
  }
  return result
}

export class AnimationEngine {
  private nodes: Map<string, AnimatedNode> = new Map()
  private frameId: number | null = null
  private onFrame: ((elements: RenderElement[]) => void) | null = null

  setFrameCallback(cb: (elements: RenderElement[]) => void): void {
    this.onFrame = cb
  }

  transition(
    prev: RenderElement[],
    next: RenderElement[],
    config: AnimationConfig,
  ): void {
    const prevMap = new Map(prev.map((e) => [e.key, e]))
    const nextMap = new Map(next.map((e) => [e.key, e]))

    const enterDuration = config.enter?.duration ?? 400
    const updateDuration = config.update?.duration ?? 300
    const exitDuration = config.exit?.duration ?? 200
    const enterEasing = config.enter?.easing ?? easeOut
    const updateEasing = config.update?.easing ?? easeOut
    const exitEasing = config.exit?.easing ?? easeOut
    const stagger = config.enter?.stagger ?? 0

    let enterIndex = 0

    // Enter
    for (const [key, el] of nextMap) {
      if (!prevMap.has(key)) {
        const toAttrs = numericAttrs(el.attrs)
        const fromOverrides = config.enter?.from ?? {}
        const fromAttrs = { ...toAttrs, ...fromOverrides }
        this.nodes.set(key, {
          key,
          element: el,
          fromAttrs,
          toAttrs,
          progress: 0,
          easing: enterEasing,
          duration: enterDuration,
          delay: enterIndex * stagger,
          phase: 'enter',
        })
        enterIndex++
      }
    }

    // Update
    for (const [key, el] of nextMap) {
      if (prevMap.has(key)) {
        const prev = prevMap.get(key)!
        this.nodes.set(key, {
          key,
          element: el,
          fromAttrs: numericAttrs(prev.attrs),
          toAttrs: numericAttrs(el.attrs),
          progress: 0,
          easing: updateEasing,
          duration: updateDuration,
          delay: 0,
          phase: 'update',
        })
      }
    }

    // Exit
    for (const [key, el] of prevMap) {
      if (!nextMap.has(key)) {
        const fromAttrs = numericAttrs(el.attrs)
        const toOverrides = config.exit?.to ?? { opacity: 0 }
        this.nodes.set(key, {
          key,
          element: el,
          fromAttrs,
          toAttrs: { ...fromAttrs, ...toOverrides },
          progress: 0,
          easing: exitEasing,
          duration: exitDuration,
          delay: 0,
          phase: 'exit',
        })
      }
    }

    this.startLoop()
  }

  private startLoop(): void {
    if (this.frameId !== null) return
    let lastTime = performance.now()
    const tick = (now: number) => {
      const dt = now - lastTime
      lastTime = now
      let anyActive = false

      for (const [key, node] of this.nodes) {
        if (node.delay > 0) {
          node.delay -= dt
          anyActive = true
          continue
        }
        node.progress += dt / node.duration
        if (node.progress >= 1) {
          node.progress = 1
          if (node.phase === 'exit') {
            this.nodes.delete(key)
            continue
          }
        } else {
          anyActive = true
        }
      }

      // Build current frame elements
      const elements: RenderElement[] = []
      for (const node of this.nodes.values()) {
        const t = node.easing(Math.min(node.progress, 1))
        const interpolated = interpolateAttrs(node.fromAttrs, node.toAttrs, t)
        elements.push({
          ...node.element,
          attrs: {
            ...node.element.attrs,
            ...interpolated,
          },
        })
      }

      this.onFrame?.(elements)

      if (anyActive) {
        this.frameId = requestAnimationFrame(tick)
      } else {
        this.frameId = null
      }
    }
    this.frameId = requestAnimationFrame(tick)
  }

  stop(): void {
    if (this.frameId !== null) {
      cancelAnimationFrame(this.frameId)
      this.frameId = null
    }
    this.nodes.clear()
  }
}
