import type { EasingFn } from '../types.js'

export const easeLinear: EasingFn = (t) => t

export const easeIn: EasingFn = (t) => t * t

export const easeOut: EasingFn = (t) => t * (2 - t)

export const easeInOut: EasingFn = (t) =>
  t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t

export const easeCubicOut: EasingFn = (t) => {
  const t1 = t - 1
  return t1 * t1 * t1 + 1
}

export const easeCubicInOut: EasingFn = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2

export const easeElasticOut: EasingFn = (t) => {
  if (t === 0 || t === 1) return t
  return Math.pow(2, -10 * t) * Math.sin((t - 0.075) * (2 * Math.PI) / 0.3) + 1
}

export const spring: EasingFn = (t) => {
  const stiffness = 100
  const damping = 10
  return 1 - Math.exp(-damping * t) * Math.cos(Math.sqrt(stiffness) * t)
}

export const bounce: EasingFn = (t) => {
  if (t < 1 / 2.75) return 7.5625 * t * t
  if (t < 2 / 2.75) { const t2 = t - 1.5 / 2.75; return 7.5625 * t2 * t2 + 0.75 }
  if (t < 2.5 / 2.75) { const t2 = t - 2.25 / 2.75; return 7.5625 * t2 * t2 + 0.9375 }
  const t2 = t - 2.625 / 2.75
  return 7.5625 * t2 * t2 + 0.984375
}
