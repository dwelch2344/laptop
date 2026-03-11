import type { Scale } from '../types.js'
import { clamp, lerp, niceTicks } from '../utils.js'

export class LinearScale implements Scale<number, number> {
  private _domain: [number, number] = [0, 1]
  private _range: [number, number] = [0, 1]
  private _nice = false
  private _clamp = false

  domain(): [number, number]
  domain(d: [number, number]): this
  domain(d?: [number, number]): [number, number] | this {
    if (!d) return this._domain
    this._domain = d
    return this
  }

  range(): [number, number]
  range(r: [number, number]): this
  range(r?: [number, number]): [number, number] | this {
    if (!r) return this._range
    this._range = r
    return this
  }

  nice(enabled = true): this {
    this._nice = enabled
    return this
  }

  clampValues(enabled = true): this {
    this._clamp = enabled
    return this
  }

  map(value: number): number {
    const [d0, d1] = this._domain
    const [r0, r1] = this._range
    if (d1 === d0) return (r0 + r1) / 2
    const t = (value - d0) / (d1 - d0)
    const result = lerp(r0, r1, t)
    return this._clamp ? clamp(result, Math.min(r0, r1), Math.max(r0, r1)) : result
  }

  invert(value: number): number {
    const [d0, d1] = this._domain
    const [r0, r1] = this._range
    if (r1 === r0) return (d0 + d1) / 2
    const t = (value - r0) / (r1 - r0)
    return lerp(d0, d1, t)
  }

  ticks(count = 10): number[] {
    const [min, max] = this._domain
    return niceTicks(min, max, count)
  }

  copy(): LinearScale {
    const s = new LinearScale()
    s._domain = [...this._domain]
    s._range = [...this._range]
    s._nice = this._nice
    s._clamp = this._clamp
    return s
  }
}

export function linearScale(): LinearScale {
  return new LinearScale()
}
