import type { Scale } from '../types.js'

export class PointScale implements Scale<string, number> {
  private _domain: string[] = []
  private _range: [number, number] = [0, 1]
  private _padding = 0.5

  domain(): string[]
  domain(d: string[]): this
  domain(d?: string[]): string[] | this {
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

  padding(p: number): this {
    this._padding = p
    return this
  }

  step(): number {
    const n = this._domain.length
    if (n <= 1) return 0
    const [r0, r1] = this._range
    return (r1 - r0) / (n - 1 + 2 * this._padding)
  }

  map(value: string): number {
    const idx = this._domain.indexOf(value)
    if (idx === -1) return NaN
    const [r0] = this._range
    const stp = this.step()
    return r0 + this._padding * stp + idx * stp
  }

  ticks(): string[] {
    return [...this._domain]
  }

  copy(): PointScale {
    const s = new PointScale()
    s._domain = [...this._domain]
    s._range = [...this._range]
    s._padding = this._padding
    return s
  }
}

export function pointScale(): PointScale {
  return new PointScale()
}
