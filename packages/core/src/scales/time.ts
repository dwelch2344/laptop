import type { Scale } from '../types.js'

const SECOND = 1000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const WEEK = 7 * DAY
const MONTH = 30 * DAY
const YEAR = 365 * DAY

interface TimeInterval {
  ms: number
  step: number
  floor: (d: Date) => Date
  format: (d: Date) => string
}

const TIME_INTERVALS: TimeInterval[] = [
  { ms: SECOND, step: 1, floor: (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()), format: (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}` },
  { ms: SECOND, step: 5, floor: (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), Math.floor(d.getSeconds() / 5) * 5), format: (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}` },
  { ms: SECOND, step: 15, floor: (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), Math.floor(d.getSeconds() / 15) * 15), format: (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}` },
  { ms: MINUTE, step: 1, floor: (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()), format: (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}` },
  { ms: MINUTE, step: 5, floor: (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), Math.floor(d.getMinutes() / 5) * 5), format: (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}` },
  { ms: MINUTE, step: 15, floor: (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), Math.floor(d.getMinutes() / 15) * 15), format: (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}` },
  { ms: HOUR, step: 1, floor: (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()), format: (d) => `${pad(d.getHours())}:00` },
  { ms: HOUR, step: 3, floor: (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(d.getHours() / 3) * 3), format: (d) => `${pad(d.getHours())}:00` },
  { ms: DAY, step: 1, floor: (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()), format: (d) => `${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}` },
  { ms: WEEK, step: 1, floor: (d) => { const day = new Date(d.getFullYear(), d.getMonth(), d.getDate()); day.setDate(day.getDate() - day.getDay()); return day }, format: (d) => `${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}` },
  { ms: MONTH, step: 1, floor: (d) => new Date(d.getFullYear(), d.getMonth(), 1), format: (d) => `${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}` },
  { ms: MONTH, step: 3, floor: (d) => new Date(d.getFullYear(), Math.floor(d.getMonth() / 3) * 3, 1), format: (d) => `Q${Math.floor(d.getMonth() / 3) + 1} ${d.getFullYear()}` },
  { ms: YEAR, step: 1, floor: (d) => new Date(d.getFullYear(), 0, 1), format: (d) => `${d.getFullYear()}` },
]

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function pad(n: number): string {
  return n < 10 ? `0${n}` : `${n}`
}

export class TimeScale implements Scale<Date, number> {
  private _domain: [Date, Date] = [new Date(0), new Date()]
  private _range: [number, number] = [0, 1]

  domain(): [Date, Date]
  domain(d: [Date, Date]): this
  domain(d?: [Date, Date]): [Date, Date] | this {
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

  map(value: Date): number {
    const [d0, d1] = this._domain
    const [r0, r1] = this._range
    const t0 = d0.getTime()
    const t1 = d1.getTime()
    if (t1 === t0) return (r0 + r1) / 2
    const t = (value.getTime() - t0) / (t1 - t0)
    return r0 + t * (r1 - r0)
  }

  invert(value: number): Date {
    const [d0, d1] = this._domain
    const [r0, r1] = this._range
    if (r1 === r0) return new Date((d0.getTime() + d1.getTime()) / 2)
    const t = (value - r0) / (r1 - r0)
    return new Date(d0.getTime() + t * (d1.getTime() - d0.getTime()))
  }

  ticks(count = 10): Date[] {
    const [d0, d1] = this._domain
    const span = d1.getTime() - d0.getTime()
    const targetInterval = span / count

    let interval = TIME_INTERVALS[TIME_INTERVALS.length - 1]
    for (const ti of TIME_INTERVALS) {
      if (ti.ms * ti.step >= targetInterval * 0.7) {
        interval = ti
        break
      }
    }

    const ticks: Date[] = []
    let current = interval.floor(new Date(d0.getTime()))
    while (current.getTime() <= d1.getTime() && ticks.length < count * 2) {
      if (current.getTime() >= d0.getTime()) {
        ticks.push(new Date(current))
      }
      current = new Date(current.getTime() + interval.ms * interval.step)
    }
    return ticks
  }

  tickFormat(): (d: Date) => string {
    const [d0, d1] = this._domain
    const span = d1.getTime() - d0.getTime()
    const targetInterval = span / 10

    let interval = TIME_INTERVALS[TIME_INTERVALS.length - 1]
    for (const ti of TIME_INTERVALS) {
      if (ti.ms * ti.step >= targetInterval * 0.7) {
        interval = ti
        break
      }
    }
    return interval.format
  }

  copy(): TimeScale {
    const s = new TimeScale()
    s._domain = [new Date(this._domain[0]), new Date(this._domain[1])]
    s._range = [...this._range]
    return s
  }
}

export function timeScale(): TimeScale {
  return new TimeScale()
}
