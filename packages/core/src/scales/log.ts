import type { Scale } from '../types.js'

export class LogScale implements Scale<number, number> {
  private _domain: [number, number] = [1, 10]
  private _range: [number, number] = [0, 1]
  private _base = 10

  domain(): [number, number]
  domain(d: [number, number]): this
  domain(d?: [number, number]): [number, number] | this {
    if (!d) return this._domain
    this._domain = [Math.max(d[0], Number.EPSILON), d[1]]
    return this
  }

  range(): [number, number]
  range(r: [number, number]): this
  range(r?: [number, number]): [number, number] | this {
    if (!r) return this._range
    this._range = r
    return this
  }

  base(b: number): this {
    this._base = b
    return this
  }

  private log(x: number): number {
    return Math.log(x) / Math.log(this._base)
  }

  map(value: number): number {
    const [d0, d1] = this._domain
    const [r0, r1] = this._range
    const logD0 = this.log(d0)
    const logD1 = this.log(d1)
    if (logD1 === logD0) return (r0 + r1) / 2
    const t = (this.log(Math.max(value, Number.EPSILON)) - logD0) / (logD1 - logD0)
    return r0 + t * (r1 - r0)
  }

  invert(value: number): number {
    const [d0, d1] = this._domain
    const [r0, r1] = this._range
    const logD0 = this.log(d0)
    const logD1 = this.log(d1)
    if (r1 === r0) return (d0 + d1) / 2
    const t = (value - r0) / (r1 - r0)
    return Math.pow(this._base, logD0 + t * (logD1 - logD0))
  }

  ticks(count = 10): number[] {
    const [d0, d1] = this._domain
    const logMin = Math.floor(this.log(d0))
    const logMax = Math.ceil(this.log(d1))
    const ticks: number[] = []
    for (let p = logMin; p <= logMax && ticks.length < count; p++) {
      ticks.push(Math.pow(this._base, p))
    }
    return ticks
  }

  copy(): LogScale {
    const s = new LogScale()
    s._domain = [...this._domain]
    s._range = [...this._range]
    s._base = this._base
    return s
  }
}

export function logScale(): LogScale {
  return new LogScale()
}
