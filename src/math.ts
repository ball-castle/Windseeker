import { Color, Vector3 } from 'three'

export const TAU = Math.PI * 2
export const v3 = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x)
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const damping = (s: number, dt: number) => 1 - Math.exp(-s * dt)
export const angleDelta = (to: number, from: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from))
export const dist = (a: number, b: number) => Math.sqrt(a * a + b * b)
export const color = (hex: number | string) => new Color(hex)

export function rng(seed: number) {
  return (min = 0, max = 1) => {
    let t = (seed += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return min + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (max - min)
  }
}

export function hash(x: number, z: number) {
  let h = Math.imul(x, 0x1f1f1f1f) ^ Math.imul(z, 0x65656565)
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d)
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39)
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296
}

export function noise(x: number, z: number) {
  const u = Math.floor(x),
    v = Math.floor(z)
  const fx = x - u,
    fz = z - v
  const a = fx * fx * (3 - 2 * fx),
    b = fz * fz * (3 - 2 * fz)
  return mix(mix(hash(u, v), hash(u + 1, v), a), mix(hash(u, v + 1), hash(u + 1, v + 1), a), b)
}
export function fbm(x: number, z: number) {
  return (
    noise(x, z) * 0.53 +
    noise(x * 2.02 + 2.8, z * 2.02) * 0.26 +
    noise(x * 4.1, z * 4.1 + 6) * 0.14 +
    noise(x * 8.5, z * 8.5) * 0.07
  )
}

export function segment(x: number, z: number, ax: number, az: number, bx: number, bz: number) {
  const dx = bx - ax,
    dz = bz - az
  const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))
  return dist(x - ax - t * dx, z - az - t * dz)
}
