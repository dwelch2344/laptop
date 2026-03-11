import type { Scale } from '../types.js'

export class OrdinalScale implements Scale<string, string> {
  private _domain: string[] = []
  private _range: string[] = []

  domain(): string[]
  domain(d: string[]): this
  domain(d?: string[]): string[] | this {
    if (!d) return this._domain
    this._domain = d
    return this
  }

  range(): [string, string]
  range(r: string[]): this
  range(r?: string[]): [string, string] | string[] | this {
    if (!r) return this._range as [string, string]
    this._range = r
    return this
  }

  map(value: string): string {
    const idx = this._domain.indexOf(value)
    if (idx === -1 || this._range.length === 0) return this._range[0] ?? ''
    return this._range[idx % this._range.length]
  }

  ticks(): string[] {
    return [...this._domain]
  }

  copy(): OrdinalScale {
    const s = new OrdinalScale()
    s._domain = [...this._domain]
    s._range = [...this._range]
    return s
  }
}

export function ordinalScale(): OrdinalScale {
  return new OrdinalScale()
}
