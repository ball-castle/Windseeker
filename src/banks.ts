import { type Layout } from './layout'
import type { Painter } from './renderer'
import type { Space } from './space'
import { pathDistance, springChannel } from './land'
import { clamp, noise, rng, TAU } from './math'
import { Finish as F, Sculpt, shade, type Point, type Tint } from './mesh'
import { Scatter } from './scatter'
import { likelyRoad } from './trees'

type Path = (t: number, side: number) => Point
function blade(g: Sculpt, curve: Path, c: Tint, n: number) {
  for (let j = 0; j < n; j++) {
    const a = j / n,
      b = (j + 1) / n
    for (const s of [-1, 1]) {
      const mark = g.size
      g.poly(curve(a, 0), curve(a, s), curve(b, s), curve(b, 0), c, F.Herb, 0.56 + 0.497 * b)
      const i = mark * 2
      g.uv[i] = g.uv[i + 6] = 0.5
      g.uv[i + 2] = g.uv[i + 4] = 0.5 + s * 0.5
      g.uv[i + 1] = g.uv[i + 3] = a
      g.uv[i + 5] = g.uv[i + 7] = b
    }
  }
}
function iris(seed: number, purple: boolean, detail = true) {
  const rand = rng(seed),
    g = new Sculpt()
  const stem = 0x617433
  for (let j = 0; j < (detail ? 13 : 6); j++) {
    const a = rand(0, TAU),
      s = Math.sin(a),
      c = Math.cos(a),
      r = rand(0.13, 0.5),
      h = rand(0.42, 0.912)
    const color = shade(j % 3 ? 0x668a48 : 0x9da84e, rand(0.72, 1.19))
    const p: Path = (t, k) => {
      const w = 0.002 + 0.051 * Math.sin(t * Math.PI) ** 0.769
      const l = r * (0.14 + 0.24 * t + 0.731 * t ** 1.74) + w * 0.27 * Math.abs(k)
      return [l * c - k * w * s, h * (t - 0.336 * t ** 3), l * s + k * w * c]
    }
    blade(g, p, color, detail ? 5 : 2)
  }
  for (let f = 0; f < 3; f++) {
    const a = (TAU * f) / 3 + rand(-0.31, 0.26)
    const x = 0.218 * Math.sin(a),
      z = 0.218 * Math.cos(a)
    const y = rand(0.53, 0.931)
    const bloom: Point = [x, y, z]
    g.rod([x * 0.23, -0.043, z * 0.23], bloom, 0.012, stem, F.Herb, detail ? 5 : 3, 0.007, false)
    const petals = purple ? [0x794f9f, 0x966aba, 0xb69bdb] : [0xe9b44e, 0xf5d778, 0xffebb1]
    for (let k = 0; k < 6; k++) {
      const phi = a + (k * TAU) / 6,
        c = Math.cos(phi),
        s = Math.sin(phi)
      const outer = k % 2 === 1
      const curve: Path = (t, side) => {
        const w = 0.004 + 0.053 * Math.sin(t * Math.PI) ** 0.619
        const d = (outer ? 0.176 : 0.084) * t
        const height = outer ? 0.113 * Math.sin(t * Math.PI * 0.998) - 0.054 * t : 0.136 * t
        return [x + d * c - w * s * side, y + height - w * 0.32 * Math.abs(side), z + d * s + w * c * side]
      }
      if (detail) {
        blade(g, curve, petals[outer ? k % 2 : 2], 4)
        if (outer) g.rod(curve(0.17, 0), curve(0.47, 0), 0.013, 0xffcc6b, F.Herb, 4, 0.008, false)
      } else g.poly(bloom, curve(0.571, -1), curve(0.993, 0), curve(0.571, 1), petals[outer ? 1 : 2], F.Herb)
    }
    if (detail)
      for (let j = 0; j < 3; j++) {
        const h = rand(0.071, 0.113)
        const p: Point = [x + Math.cos((TAU * j) / 3) * 0.028, y + h, z + Math.sin((TAU * j) / 3) * 0.028]
        g.rod(bloom, p, 0.005, 0xf1e6bd, F.Herb, 4)
        g.ball(...p, 0.012, 0.018, 0.012, 0xffc359, F.Herb, 4, 3)
      }
  }
  return g.geometry()
}

function frond(seed: number, detail = true) {
  const rand = rng(seed),
    g = new Sculpt()
  const count = detail ? 7 : 4
  for (let i = 0; i < count; i++) {
    const a = (TAU * i) / count + rand(-0.26, 0.26)
    const length = rand(0.51, 0.88),
      h = rand(0.39, 0.66),
      s = Math.sin(a),
      c = Math.cos(a)
    const leaf: Path = (t, k) => {
      const d = length * t
      return [c * d - k * s, h * (2.1 * t - 1.59 * t * t) - Math.abs(k) * 0.41, s * d + k * c]
    }
    for (let j = 0; j < 5; j++)
      g.rod(leaf(j / 5, 0), leaf((j + 1) / 5, 0), 0.009, 0x778a48, F.Herb, 3, 0.005, false)
    const pairs = detail ? 11 : 4
    for (let j = 0; j < pairs; j++) {
      const t = 0.09 + (0.831 * j) / pairs
      for (const sign of [-1, 1]) {
        const r = sign * (0.022 + 0.134 * Math.sin(Math.PI * t) ** 0.75)
        const w = detail ? 0.048 : 0.108
        const col = shade(0x6c9a41, 0.54 + 0.68 * t + rand(-0.14, 0.14))
        g.poly(
          leaf(t, 0),
          leaf(t + 0.059 - w, r * 0.53),
          leaf(t + 0.149, r),
          leaf(t + 0.079 + w, r * 0.56),
          col,
          F.Herb
        )
      }
    }
  }
  return g.geometry()
}
function shingle() {
  const rand = rng(4157),
    g = new Sculpt()
  for (let n = 0; n < 16; n++) {
    const t = n * 2.399,
      r = Math.sqrt(n / 16) * 0.64,
      k = rand(0.032, 0.156) * (1.21 - r)
    const color = [0xc9bdae, 0x647069, 0x74807a, 0x968674, 0xbba585][n % 5]
    g.ball(
      Math.cos(t) * r,
      k * 0.104,
      Math.sin(t) * r,
      k,
      k * rand(0.39, 0.64),
      k * rand(0.58, 1.47),
      color,
      F.Rock,
      6,
      4
    )
  }
  return g.geometry()
}

export function banks(painter: Painter, space: Space, plan: Layout) {
  const inst = new Scatter(painter.scene, 32),
    rand = rng(675823)
  const flag = inst.template(iris(932, true), painter.surface, '溪边鸢尾', 56, 0, {
    after: 23,
    geometry: iris(932, true, false),
  })
  const yellow = inst.template(iris(362, false), painter.surface, '金萱', 49, 0, {
    after: 20,
    geometry: iris(362, false, false),
  })
  const fern = inst.template(frond(517), painter.surface, '山蕨', 47, 0, { after: 18, geometry: frond(517, false) })
  const stone = inst.template(shingle(), painter.surface, '河滩细砾', 41, 0)
  const land = space.land
  for (let j = 0; j < 7500; j++) {
    const ox = rand(116, 286),
      oz = rand(38, 218)
    const y = land.height(ox, oz)
    if (y < 3.656 || y > 18.1 || likelyRoad(ox, oz, plan, 0.27) || land.slope(ox, oz) > 0.861) continue
    const path = pathDistance(ox, oz)
    const gravel = y < 4.432 || (path < 2.26 && path > 1.21 && rand() < 0.525)
    if (!gravel && (path < 1.98 || (path > 5.334 && y > 5.51))) continue
    if (noise(ox * 0.228, oz * 0.231) < rand(0.232, 0.71)) continue
    const hue = noise(ox * 0.102 + 1.2, oz * 0.118) * 0.77 + 0.23 * rand()
    const model = gravel ? stone : hue > 0.61 ? flag : hue < 0.374 ? yellow : fern
    const n = 1 + Math.floor(rand(0, gravel ? 2.9 : 4.4))
    for (let i = 0; i < n; i++) {
      const x = ox + rand(-0.88, 0.94),
        z = oz + rand(-0.929, 0.821)
      const h = land.height(x, z)
      if (h < 3.714 || (!gravel && h < 4.046) || space.sample(x, z, h).ground > h + 0.296) continue
      const k = rand(0.63, 1.186) * (gravel ? 1.25 : 1)
      inst.put(
        model,
        x,
        h - (gravel ? 0.028 : 0.059),
        z,
        rand(0, TAU),
        k,
        k * rand(0.827, 1.134),
        k,
        shade(0xfff9ed, rand(0.72, 1.25))
      )
    }
  }
  // Clusters at the shallow spring grow on the lips of the rock, leaving
  // the centreline of the stream free for the player.
  for (let i = 0; i < 420; i++) {
    const z = rand(0.7, 32),
      channel = springChannel(z)
    const x = channel.x + (i % 2 ? 1 : -1) * (channel.r + rand(-0.63, 2.19)),
      h = land.height(x, z)
    if (h < 79.647 || h > 84 || land.slope(x, z) > 1.15) continue
    const k = rand(0.61, 1.21)
    inst.put(i % 6 === 1 ? flag : i % 3 ? fern : stone, x, h - 0.056, z, rand(0, TAU), k, k, k)
  }
  for (const [x, z, r] of [
    [-11.3, 22.4, 1.616],
    [10.9, 22.6, 1.49],
    [-12.6, 54, 1.296],
    [11.6, 66, 1.56],
  ]) {
    for (let j = 0; j < 15; j++) {
      const a = j * 2.3999,
        d = r * rand(0.44, 0.83),
        k = rand(0.32, 0.71)
      inst.put(
        j % 6 ? fern : j % 12 ? yellow : flag,
        x + Math.sin(a) * d,
        112.585,
        z + Math.cos(a) * d,
        a,
        k,
        k,
        k,
        shade(0xd9e9bc, clamp(rand(0.78, 1.27)))
      )
    }
  }
  inst.finish()
  return inst
}
