import { Plant, tuft } from './botany'
import { mix, noise, rng, TAU } from './math'
import { Finish as F, type Point, Sculpt, paint, shade } from './mesh'
import { Scatter } from './scatter'
import type { Space } from './space'
import type { Layout } from './layout'
import type { Painter } from './renderer'
import { likelyRoad } from './trees'
import { pathDistance } from './land'

function stem(seed: number, detail: boolean) {
  const g = new Sculpt(),
    rand = rng(seed)
  const lean = rand(-0.68, 0.86),
    bow = rand(-0.68, 1.05)
  const height = rand(8.8, 12.24)
  const w = rand(0.071, 0.115)
  const n = detail ? 18 : 8
  const tint = paint(0x50773a).lerp(paint(0x76823e), rand(0.0, 1))
  const at = (v: number): Point => [lean * v + bow * v * v, height * v - 0.29, 0.26 * Math.sin(v * 3.12) * v]
  for (let i = 0; i < n; i++) {
    const a = i / n,
      b = (i + 1) / n,
      p = at(a),
      q = at(b)
    const r = w * (1 - 0.81 * a ** 2)
    const c = shade(tint, 0.76 + 0.27 * a)
    g.rod(p, q, r, c, F.Bark, detail ? 7 : 4, w * (1 - 0.81 * b ** 2), false)
    if (detail) {
      g.rod(p, at(a + 0.0034), r * 1.035, 0x303f1b, F.Bark, 7, r * 1.04, false)
      g.rod(at(a + 0.0034), at(a + 0.0051), r * 1.16, 0x9c9d5c, F.Bark, 7, r * 1.09, false)
    }
    if (a < 0.29 || (a < 0.55 && rand() < 0.61)) continue
    const theta = i * 2.4 + seed
    const span = (1.1 + Math.sin(a * 3.1)) * rand(0.46, 0.95)
    const s = Math.sin(theta),
      t = Math.cos(theta)
    const root: Point = [p[0] + s * span * 0.34, p[1] + span * 0.52, p[2] + t * span * 0.34]
    const tip: Point = [p[0] + s * span, p[1] + span * 0.87, p[2] + t * span]
    g.rod(p, root, 0.021, tint, F.Bark, 4, 0.013, false)
    g.rod(root, tip, 0.014, tint, F.Bark, 4, 0.005, false)
    const count = detail ? 4 : 2
    for (let j = 0; j < count; j++) {
      const a = j / count,
        radius = rand(0.67, 1.35)
      const x = mix(root[0], tip[0], a),
        y = mix(root[1], tip[1], a),
        z = mix(root[2], tip[2], a)
      const phi = theta + (j % 2 ? -0.8 : 0.87)
      const col = paint(0x315927).lerp(paint(0x8eb94d), rand(0.06, 0.96))
      tuft(
        g,
        Plant.Bamboo,
        x + s * 0.19,
        y + 0.19,
        z + t * 0.19,
        1.34 * radius,
        radius,
        phi,
        rand(-0.5, 1.01),
        col,
        rand(0.84, 1.17),
        0
      )
    }
  }
  const [x, y, z] = at(1)
  for (let j = 0; j < 5; j++)
    tuft(
      g,
      Plant.Canopy,
      x + 0.61 * Math.sin(j * 1.3),
      y - 0.36,
      z + 0.53 * Math.cos(j * 1.3),
      2.2,
      1.76,
      j * 2.4,
      rand(0.1, 1.4),
      0x61973b,
      0.91,
      0.036
    )
  return g.geometry()
}

export function bamboo(painter: Painter, space: Space, layout: Layout) {
  const grove = new Scatter(painter.scene, 53)
  const types = Array.from({ length: 4 }, (_, i) =>
    grove.template(
      stem(371 + i * 23, i < 2),
      painter.plants,
      '修竹',
      i < 2 ? 137 : 220,
      0,
      i < 2 ? { after: 35, geometry: stem(371 + i * 23, false) } : undefined
    )
  )
  const rand = rng(143051)
  // Gaps in the bamboo line up with the old path and the foot of the stairs.
  const plots = [
    [139, 158, 34, 28, 232],
    [158, 185, 26, 31, 176],
    [188, 203, 16, 29, 102],
    [146, 111, 16, 27, 104],
    [162, 73, 15, 19, 82],
    [268, 148, 18, 27, 107],
    [247, 189, 18, 25, 146],
    [121, 194, 21, 28, 92],
    [264, 63, 10, 21, 72],
    [91, 143, 11, 32, 94],
    [55, 149, 19, 12, 62],
    [101, 184, 15, 18, 60],
    [150, 149, 11, 7, 68],
    [132, 165, 12, 7, 59],
    [165, 171, 12, 6, 63],
    [184, 178, 15, 6, 58],
    [154, 93, 11, 23, 113],
    [268, 117, 12, 22, 83],
    [197, 63, 16, 9, 80],
    [279, 135, 7, 12, 50],
  ]
  for (const [cx, cz, rx, rz, n] of plots) {
    for (let j = 0; j < n; j++) {
      const t = rand(0, TAU),
        r = Math.sqrt(rand())
      const x = cx + rx * r * Math.cos(t),
        z = cz + rz * r * Math.sin(t)
      const h = space.land.height(x, z)
      if (h < 5.54 || space.land.slope(x, z) > 0.73) continue
      const d = pathDistance(x, z)
      if (d < 2.4 || likelyRoad(x, z, layout, 0.96)) continue
      if (x > 158 && z < 157 && z > 134 && x > 165 - (z - 143) * 0.6) continue
      if (noise(x * 0.19, z * 0.13) < 0.2) continue
      const near = x > 112 && x < 202 && z > 118 && z < 208
      const index = (near && rand() < 0.77 ? 0 : 2) + (j % 2)
      const s = rand(0.64, 1.21)
      grove.put(types[index], x, h, z, rand(0, TAU), s, s, s, shade(0xffffff, rand(0.65, 1.28)))
      if (near || d < 5) space.pole(x, z, 0.084 * s, h, h + 5.1 * s, false)
    }
  }
  grove.finish()
  return grove
}
