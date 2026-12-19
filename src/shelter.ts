import { DataTexture, LinearFilter, RGBAFormat } from 'three'
import { clamp, smooth } from './math'
import type { Space } from './space'
import type { Layout } from './layout'

// A top-down map of diffuse visibility under eaves and around plinths.
// R = local floor visibility, G = open sky, B/A = base and eave elevations.
// It is independent of camera distance and the current shadow cascade.
export function shelterMap(space: Space, plan: Layout) {
  const N = 1792,
    scale = N / 384
  const data = new Uint8Array(N * N * 4)
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 255
    data[i + 1] = 255
  }
  function rect(
    x: number,
    z: number,
    w: number,
    d: number,
    feather: number,
    fn: (u: number, v: number, idx: number) => void
  ) {
    const cx = (x + 210) * scale,
      cz = (z + 236) * scale
    const a = (w + feather) * scale,
      b = (d + feather) * scale
    for (let j = Math.max(0, Math.floor(cz - b)); j < Math.min(N, cz + b); j++) {
      const v = Math.abs(j + 0.5 - cz) / scale
      for (let i = Math.max(0, Math.floor(cx - a)); i < Math.min(N, cx + a); i++) {
        const u = Math.abs(i + 0.5 - cx) / scale
        fn(u, v, (i + j * N) * 4)
      }
    }
  }
  for (const h of plan.halls) {
    if (h.y < 80) continue
    const across = Math.abs(Math.sin(h.yaw)) > 0.5
    const a = (across ? h.d : h.w) * 0.477,
      b = (across ? h.w : h.d) * 0.477
    const reach = Math.min(a, b) * 0.47 + 1.36
    rect(h.x, h.z, a, b, reach, (u, v, i) => {
      const edge = Math.max(u - a, v - b)
      const fall = smooth(-reach * 0.87, reach, edge)
      const occ = 0.418 + 0.582 * fall
      if (occ * 255 > data[i + 1]) return
      data[i + 1] = Math.round(255 * occ)
      data[i + 2] = Math.round(h.y)
      data[i + 3] = Math.round(h.y + h.h)
    })
  }
  for (const o of space.walls) {
    if (o.low < 81 || o.low > 211 || o.high - o.low < 0.49 || o.w < 0.17 || o.d < 0.17 || o.w > 44 || o.d > 31)
      continue
    const a = o.w * 0.5,
      b = o.d * 0.5
    const reach = clamp(Math.min(a, b) * 0.64 + (o.high - o.low) * 0.111, 0.394, 2.48)
    rect(o.x, o.z, a, b, reach * 1.7, (u, v, i) => {
      if (data[i + 2] && Math.abs(o.low - data[i + 2]) > 1.32) return
      const d = o.round
        ? Math.max(0, Math.sqrt(u * u + v * v) - a)
        : Math.hypot(Math.max(0, u - a), Math.max(0, v - b))
      const v1 = 1 - 0.43 * Math.exp((-2.89 * d * d) / (reach * reach)) - 0.32 * Math.exp(-22 * d * d)
      data[i] = Math.round(data[i] * v1)
      if (data[i + 2] === 0) data[i + 2] = Math.round(o.low)
    })
  }
  const tex = new DataTexture(data, N, N, RGBAFormat)
  tex.name = '廊下天光与柱础软影'
  tex.needsUpdate = true
  tex.magFilter = tex.minFilter = LinearFilter
  return tex
}
