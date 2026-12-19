import * as T from 'three'
import { Plant, tuft } from './botany'
import { noise, rng, TAU } from './math'
import { Finish as F, Sculpt, type Point, type Tint, paint, shade } from './mesh'
import { Scatter } from './scatter'
import type { Space } from './space'
import type { Layout } from './layout'
import type { Painter } from './renderer'
import { likelyRoad } from './trees'
import { pathDistance, routeHeight } from './land'

function blades(seed: number, reed = false) {
  const g = new Sculpt(),
    rand = rng(seed)
  const n = reed ? 18 : 20
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU),
      r = Math.sqrt(rand()) * (reed ? 0.34 : 0.43)
    const x = r * Math.cos(a),
      z = r * Math.sin(a)
    const h = rand(0.53, 1.15) * (reed ? 1 : 0.38)
    const width = rand(0.009, 0.029),
      s = Math.sin(a),
      c = Math.cos(a)
    const col = paint(reed ? 0x536c2b : 0x5b7e32).lerp(paint(reed ? 0xb5aa54 : 0xb0c85d), rand(0.0, 0.63))
    const tip: Point = [x + h * c * 0.34, h, z + h * s * 0.34]
    const k = g.size
    g.vert(x - s * width, -0.064, z + c * width, c, 0.44, s, col, F.Grass, 0, 0, 0.21)
    g.vert(x + s * width, -0.064, z - c * width, c, 0.37, s, col, F.Grass, 1, 0, 0.21)
    if (reed) {
      g.vert(
        x + h * c * 0.09 - s * width * 0.91,
        h * 0.61,
        z + h * s * 0.09 + c * width * 0.91,
        c,
        0.47,
        s,
        col,
        F.Grass,
        0,
        0.61,
        0.92
      )
      g.vert(
        x + h * c * 0.09 + s * width * 0.91,
        h * 0.61,
        z + h * s * 0.09 - c * width * 0.91,
        c,
        0.47,
        s,
        col,
        F.Grass,
        1,
        0.61,
        0.9
      )
      g.vert(...tip, c, 0.74, s, col, F.Grass, 0.5, 1, 1.26)
      g.face(k, k + 1, k + 3, k + 2)
      g.tri(k + 2, k + 3, k + 4)
    } else {
      g.vert(...tip, c, 0.73, s, col, F.Grass, 0.5, 1, 1.32)
      g.tri(k, k + 1, k + 2)
    }
  }
  return g.geometry()
}
function clump(kind: Plant, tint: Tint) {
  const g = new Sculpt()
  const count = kind === Plant.Fern ? 5 : 3
  for (let i = 0; i < count; i++) {
    const a = (TAU * i) / count
    const spread = kind === Plant.Fern ? 0.3 : 0.21
    const h = kind === Plant.Reed ? 1.43 : 0.95
    tuft(
      g,
      kind,
      Math.sin(a) * spread,
      0.38 * h,
      Math.cos(a) * spread,
      1.29,
      h,
      a,
      i % 2 ? -0.24 : 0.49,
      tint,
      1,
      0
    )
  }
  return g.geometry()
}
function wildflowers(col: Tint) {
  const g = new Sculpt(),
    rand = rng(811)
  for (let i = 0; i < 7; i++) {
    const a = rand(0, TAU),
      r = rand(0.054, 0.51)
    const h = rand(0.22, 0.51),
      x = Math.sin(a) * r,
      z = Math.cos(a) * r
    g.rod([x * 0.81, -0.031, z * 0.81], [x, h, z], 0.006, 0x6d9138, F.Bark, 3, 0.004, false)
    for (let j = 0; j < 5; j++) {
      const u = (j * TAU) / 5,
        l = 0.047
      const p: Point = [x + Math.cos(u) * l, h + 0.014 + rand(0, 0.031), z + Math.sin(u) * l]
      const w = 0.018
      const b: Point = [x + (p[0] - x) * 0.54 + Math.sin(u) * w, h + 0.016, z + (p[2] - z) * 0.54 - Math.cos(u) * w]
      const d: Point = [x + (p[0] - x) * 0.54 - Math.sin(u) * w, h + 0.016, z + (p[2] - z) * 0.54 + Math.cos(u) * w]
      g.poly([x, h, z], b, p, d, col, F.Plain, 1, v3up)
    }
    g.ball(x, h + 0.012, z, 0.019, 0.013, 0.019, 0xffc344, F.Plain, 5, 3)
  }
  return g.geometry()
}
const v3up = new T.Vector3(0, 1, 0)
function lotus(flower: boolean) {
  const g = new Sculpt()
  const n = 20
  for (let i = 0; i < n; i++) {
    const edge = (a: number): Point => [Math.cos(a) * 0.33, 0.055 + 0.021 * Math.sin(a * 6), Math.sin(a) * 0.3]
    const a = 0.17 + (i / n) * (TAU - 0.28),
      b = 0.17 + ((i + 1) / n) * (TAU - 0.28)
    const A = edge(a),
      B = edge(b)
    g.poly([0, 0.01, 0], A, B, undefined, i % 2 ? 0x47763b : 0x568741, F.Plain, 1, v3up)
    if (i % 2 === 0 && flower) g.rod([0, 0.013, 0], A, 0.0027, 0x88a74b, F.Plain, 3, 0.001, false)
  }
  if (flower) {
    g.rod([0.22, -0.26, 0.22], [0.22, 0.28, 0.19], 0.008, 0x5e833d, F.Plain, 6)
    g.ball(0.22, 0.259, 0.19, 0.047, 0.031, 0.047, 0xf8af3b, F.Plain)
    for (let i = 0; i < 18; i++) {
      const a = 2.4 * i,
        k = i / 18
      const l = 0.145 - 0.081 * k,
        h = 0.032 + 0.145 * k,
        w = 0.043 - 0.016 * k
      const point = (r: number, y: number, d: number): Point => [
        0.22 + Math.sin(a) * r + Math.cos(a) * d,
        0.241 + y,
        0.19 + Math.cos(a) * r - Math.sin(a) * d,
      ]
      const start = point(0, 0, 0),
        end = point(l, h, 0),
        b = point(l * 0.67, h * 0.42, w),
        d = point(l * 0.67, h * 0.42, -w)
      const center = point(l * 0.63, h * 0.18, 0)
      g.poly(start, b, center, undefined, 0xf9e2d8, F.Silk, 1, v3up)
      g.poly(start, center, d, undefined, 0xffc5cf, F.Silk, 1, v3up)
      g.poly(b, end, d, center, 0xf48faa, F.Silk, 1, v3up)
    }
  }
  return g.geometry()
}

export function meadow(painter: Painter, space: Space, layout: Layout) {
  const foliage = new Scatter(painter.scene, 47),
    rand = rng(71183)
  const grass = foliage.template(blades(294), painter.plants, '细草', 48, 1)
  const grove = foliage.template(clump(Plant.Meadow, 0x91aa49), painter.plants, '草坡', 91, 1)
  const fern = foliage.template(clump(Plant.Fern, 0x639044), painter.plants, '蕨', 67, 1)
  const reeds = foliage.template(blades(17, true), painter.plants, '碧苇', 101, 1)
  const silver = foliage.template(clump(Plant.Reed, 0xe3cd93), painter.plants, '芦花', 113, 1)
  const bush = foliage.template(clump(Plant.Bush, 0x689342), painter.plants, '灌木', 132)
  const blossoms = [0xfff2cb, 0xc8a2ff, 0xffb5b9].map((col) =>
    foliage.template(wildflowers(col), painter.plants, '野花', 53, 1)
  )
  const pad = foliage.template(lotus(false), painter.plants, '荷叶', 107, 1)
  const petal = foliage.template(lotus(true), painter.plants, '芙蕖', 86, 1)
  const bed = space.land
  // Dense pockets, with open strips on trails and an ecologically distinct shoreline.
  for (let i = 0; i < 54800; i++) {
    const x = rand(78, 316),
      z = rand(25, 257)
    const y = bed.height(x, z)
    if (y < 3.57 || y > 65 || bed.slope(x, z) > 0.91) continue
    const path = pathDistance(x, z)
    if (path < 1.46 || likelyRoad(x, z, layout, 0.21)) continue
    const edge = y < 5.18
    const density = noise(x * 0.14, z * 0.14)
    if (density < rand(0.01, 0.42)) continue
    if (edge) {
      if (density < 0.54 || rand() > 0.52) continue
      const s = rand(0.55, 1.22)
      foliage.put(
        rand() > 0.34 ? reeds : silver,
        x,
        y - 0.035,
        z,
        rand(0, TAU),
        s,
        s,
        s,
        shade(0xffffff, rand(0.77, 1.08))
      )
      continue
    }
    const s = rand(0.61, 1.17) * (0.65 + density)
    const sample = rand()
    const model = sample < 0.052 && density > 0.71 ? bush : sample < 0.128 ? fern : sample < 0.23 ? grove : grass
    const tone = shade(rand() > 0.58 ? 0xffffda : 0xb7ddbb, rand(0.74, 1.27))
    foliage.put(model, x, y - 0.032, z, rand(0, TAU), s, s, s, tone)
    if (density > 0.61 && rand() < 0.13) {
      const k = Math.floor(noise(x * 0.07, z * 0.07) * 2.98)
      foliage.put(blossoms[k], x, y, z, rand(0, TAU), s * 1.12)
    }
  }
  for (let i = 0; i < 3900; i++) {
    const x = rand(-10, 148),
      z = rand(85, 206)
    const r = routeHeight(x, z)
    if (r.d < 2.56 || r.d > 9.5 || bed.slope(x, z) > 1.1 || likelyRoad(x, z, layout, 0.08)) continue
    foliage.put(
      rand() > 0.59 ? fern : rand() > 0.87 ? bush : grass,
      x,
      bed.height(x, z),
      z,
      rand(0, TAU),
      rand(0.63, 1.4)
    )
  }
  for (const [x, z, n] of [
    [187, 140, 86],
    [202, 144, 44],
    [251, 105, 90],
    [239, 65, 70],
    [167, 105, 40],
    [224, 170, 39],
    [197, 196, 45],
  ]) {
    for (let j = 0; j < n; j++) {
      const t = rand(0, TAU),
        dist = rand(0, 6.6)
      const u = x + Math.cos(t) * dist,
        v = z + Math.sin(t) * dist * 0.64
      const y = bed.height(u, v)
      if (y > 3.91) continue
      const tint = shade(0xffffff, rand(0.63, 1.26))
      foliage.put(
        rand() > 0.77 ? petal : pad,
        u,
        4.019 + rand(0.01, 0.043),
        v,
        rand(0, TAU),
        rand(0.54, 1.32),
        rand(0.88, 1.22),
        rand(0.56, 1.42),
        tint
      )
    }
  }
  foliage.finish()
  return foliage
}
