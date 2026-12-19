import { clamp, fbm, hash, mix, noise, smooth, TAU } from './math'
import { Finish, Sculpt, shade } from './mesh'
import type { Painter } from './renderer'

// Long ridges with folded spurs give the world several overlapping silhouettes.
// Sampling a circle in noise space makes the surface periodic without a seam.
export function horizon(painter: Painter) {
  const sectors = 12,
    segments = 54,
    angular = sectors * segments,
    depth = 23
  const layers = [
    [638, 153, 66, 126, 0x56666a],
    [871, 192, 110, 161, 0x6f858d],
    [1178, 264, 157, 210, 0x8299ad],
    [1648, 363, 220, 259, 0x95a7bb],
  ]
  for (let j = 0; j < layers.length; j++) {
    const [radius, width, base, range, tint] = layers[j]
    const col = shade(tint, 0.95)
    const points = new Float32Array(angular * (depth + 1) * 3)
    const idx = (i: number, k: number) => (clamp(k, 0, depth) * angular + ((i + angular) % angular)) * 3
    for (let i = 0; i < angular; i++) {
      const a = (i * TAU) / angular,
        cos = Math.cos(a),
        sin = Math.sin(a)
      const x = cos * 6.8 + 47 * j + 21,
        z = sin * 6.8 - 13 * j + 117
      const peaks = fbm(x, z)
      const needles = Math.pow(1 - Math.abs(noise(x * 3.19, z * 3.19) * 2 - 1), 2.16)
      const ridge = noise(x * 2 + 1, z * 2 + 6)
      const h = base + range * clamp((peaks - 0.29) * 1.27 + needles * 0.13 + ridge * 0.31)
      const loc = noise(x * 0.77, z * 0.77) * 0.27 + noise(x * 3.32, z * 3.32) * 0.089
      const crest = 0.331 + loc
      const w = width * (0.84 + 0.4 * noise(x * 2.1, z * 2.1))
      const valley = sin < 0 ? smooth(0.014, 0.24, Math.abs(cos - 0.612 * sin)) : 1
      const level = (0.42 + 0.58 * valley) * h
      for (let k = 0; k <= depth; k++) {
        const u = k / depth
        const shift = (u - crest) * (0.67 + 0.62 * noise(x + u, z + u))
        const r = radius + w * (u * 2 - 1) + width * (noise(x * 1.4 + u, z * 1.4) - 0.5) * 0.39
        const along = (ridge - 0.5) * u * 0.056 + 0.006 * (noise(x * 3 + u, z * 4) - 0.5)
        const rough = fbm(x * 4 + u * 5.44, z * 4 + u * 3.24) - 0.5
        const slope = 1 - clamp(Math.abs(shift) * 2.31)
        const stretch = clamp(slope + rough * 0.36 - 0.04)
        const rise = mix(slope, stretch, 0.91) ** (0.76 + peaks * 0.51)
        const lo = -14 + smooth(0, 0.23, u) * (28 + base * 0.23)
        const py = mix(lo, level + rough * 44, rise) + (hash(i, k + j * 7) - 0.5) * 8.7 * rise
        const t = idx(i, k)
        points[t] = cos * r - sin * along * radius
        points[t + 1] = py
        points[t + 2] = 32 + sin * r + cos * along * radius
      }
    }
    for (let a = 0; a < sectors; a++) {
      const pen = new Sculpt(),
        p = points
      for (let k = 0; k <= depth; k++)
        for (let i = 0; i <= segments; i++) {
          const u = a * segments + i
          const l = idx(u - 1, k),
            r = idx(u + 1, k),
            d = idx(u, k - 1),
            b = idx(u, k + 1)
          const sx = p[r] - p[l],
            sy = p[r + 1] - p[l + 1],
            sz = p[r + 2] - p[l + 2]
          const tx = p[b] - p[d],
            ty = p[b + 1] - p[d + 1],
            tz = p[b + 2] - p[d + 2]
          const x = sy * tz - sz * ty,
            y = sz * tx - sx * tz,
            z = sx * ty - sy * tx
          const len = (y < 0 ? -1 : 1) / Math.max(0.001, Math.hypot(x, y, z))
          const m = idx(u, k)
          const tint = 0.61 + 0.49 * smooth(55, 302, p[m + 1])
          pen.vert(p[m], p[m + 1], p[m + 2], x * len, y * len, z * len, col, Finish.Snow, 0, 0, tint)
          if (i > 0 && k > 0) {
            const q = pen.size - 1
            pen.face(q - segments - 2, q - segments - 1, q, q - 1)
          }
        }
      const peak = pen.build(painter.scene, painter.surface, '叠嶂')
      peak.layers.set(2)
    }
  }
}
