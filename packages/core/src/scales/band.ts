import type { Scale } from '../types.js'

export class BandScale implements Scale<string, number> {
  private _domain: string[] = []
  private _range: [number, number] = [0, 1]
  private _paddingInner = 0.1
  private _paddingOuter = 0.05
  private _align = 0.5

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

  paddingInner(p: number): this {
    this._paddingInner = p
    return this
  }

  paddingOuter(p: number): this {
    this._paddingOuter = p
    return this
  }

  padding(p: number): this {
    this._paddingInner = p
    this._paddingOuter = p
    return this
  }

  align(a: number): this {
    this._align = a
    return this
  }

  bandwidth(): number {
    const n = this._domain.length
    if (n === 0) return 0
    const [r0, r1] = this._range
    const totalRange = r1 - r0
    const step = totalRange / (n + (n - 1) * this._paddingInner + 2 * this._paddingOuter)
    return step
  }

  step(): number {
    const bw = this.bandwidth()
    return bw > 0 ? bw * (1 + this._paddingInner) : 0
  }

  map(value: string): number {
    const idx = this._domain.indexOf(value)
    if (idx === -1) return NaN
    const [r0] = this._range
    const bw = this.bandwidth()
    const stp = this.step()
    return r0 + this._paddingOuter * bw + idx * stp
  }

  ticks(): string[] {
    return [...this._domain]
  }

  copy(): BandScale {
    const s = new BandScale()
    s._domain = [...this._domain]
    s._range = [...this._range]
    s._paddingInner = this._paddingInner
    s._paddingOuter = this._paddingOuter
    s._align = this._align
    return s
  }
}

export function bandScale(): BandScale {
  return new BandScale()
}
