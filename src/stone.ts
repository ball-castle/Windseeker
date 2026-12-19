import { type Layout, type Road, type Terrace } from './layout'
import { mix, rng } from './math'
import { Finish as F, Pieces, type Point, Sculpt, shade } from './mesh'
import type { Painter } from './renderer'
import { inlay } from './inlay'
import { carving } from './relief'

export const white = 0xf2e7d3,
  alabaster = 0xd3c9b8,
  stone = 0xaca795,
  ash = 0x787776,
  joint = 0x55433a
export const gold = 0xf1b957,
  brass = 0xaa7741,
  ink = 0x24373e,
  red = 0x8b3826,
  timber = 0x60311e
const rand = rng(8385)

export function platform(g: Sculpt, t: Terrace) {
  const { x, y, z, w, d, depth, garden } = t
  g.box(x, y - depth * 0.5 - 0.01, z, w - 0.32, depth - 0.08, d - 0.32, stone, F.Marble)
  g.box(x, y - 0.16, z, w, 0.32, d, garden ? 0xc1bdab : 0xe1d9c8, F.Paving)
  g.box(x, y - 0.39, z, w + 0.12, 0.14, d + 0.12, white, F.Marble)
  g.box(x, y - 0.54, z, w - 0.14, 0.18, d - 0.14, brass, F.Gold)
  g.box(x, y - 0.82, z, w - 0.24, 0.32, d - 0.24, ash, F.Marble)
  if (garden) return
  for (const s of [-1, 1]) {
    g.box(x, y + 0.009, z + s * (d * 0.5 - 0.54), w - 1, 0.021, 0.27, ash, F.Marble)
    g.box(x + s * (w * 0.5 - 0.54), y + 0.009, z, 0.27, 0.021, d - 1, ash, F.Marble)
    g.box(x, y + 0.017, z + s * (d * 0.5 - 0.54), w - 0.9, 0.019, 0.058, gold, F.Gold)
    g.box(x + s * (w * 0.5 - 0.54), y + 0.017, z, 0.058, 0.019, d - 0.9, gold, F.Gold)
  }
  for (const alongX of [false, true]) {
    const a = alongX ? w : d,
      b = alongX ? d : w,
      N = Math.floor(a / 4.1)
    for (const s of [-1, 1]) {
      for (let k = 0; k <= N; k++) {
        const q = (k / N - 0.5) * (a - 1.3)
        const px = x + (alongX ? q : s * (b * 0.5 - 0.24)),
          pz = z + (alongX ? s * (b * 0.5 - 0.24) : q)
        g.box(px, y - depth * 0.54, pz, 0.88, depth - 0.92, 0.88, alabaster, F.Marble)
        g.box(px, y - 1.1, pz, 1.06, 0.21, 1.06, white, F.Marble)
        g.box(px, y - 1.31, pz, 0.95, 0.16, 0.95, brass, F.Gold)
      }
    }
  }
}

export function post(g: Sculpt, x: number, y: number, z: number, h: number, scale = 1, bead = true) {
  const w = 0.28 * scale
  g.box(x, y + h * 0.45, z, w, h * 0.93, w, alabaster, F.Marble)
  g.box(x, y + 0.09, z, w * 1.36, 0.18, w * 1.36, white, F.Marble)
  g.box(x, y + h * 0.84, z, w * 1.13, 0.09, w * 1.13, brass, F.Gold)
  g.box(x, y + h * 0.95, z, w * 1.27, 0.14, w * 1.27, white, F.Marble)
  if (bead) {
    g.cylinder(x, y + h + 0.074, z, w * 0.6, 0.15, alabaster, F.Marble, 8, w * 0.31)
    g.ball(x, y + h + 0.2, z, w * 0.45, w * 0.52, w * 0.45, white, F.Marble, 8, 4)
  }
}

export function lantern(g: Sculpt, x: number, y: number, z: number, s = 1, ground = true) {
  const width = 0.54 * s
  if (ground) {
    g.box(x, y + 0.1 * s, z, 0.85 * s, 0.21 * s, 0.85 * s, stone, F.Marble)
    g.box(x, y + 0.24 * s, z, 0.72 * s, 0.11 * s, 0.72 * s, white, F.Marble)
    g.cylinder(x, y + 0.65 * s, z, 0.245 * s, 0.78 * s, ash, F.Marble, 8, 0.158 * s)
    g.cylinder(x, y + 0.91 * s, z, 0.18 * s, 0.12 * s, gold, F.Gold, 8, 0.24 * s)
    g.box(x, y + 1.03 * s, z, width * 1.4, 0.13 * s, width * 1.4, alabaster, F.Marble)
    y += s * 1.1
  }
  g.box(x, y + 0.32 * s, z, width, 0.64 * s, width, 0xffba58, F.Light)
  g.lamp(x, y + 0.32 * s, z, 2.5 * s + 0.58)
  for (const ax of [-1, 1])
    for (const az of [-1, 1]) {
      g.box(
        x + width * 0.48 * ax,
        y + 0.32 * s,
        z + width * 0.48 * az,
        s * 0.048,
        0.64 * s,
        0.048 * s,
        ink,
        F.Bronze
      )
    }
  for (const t of [0, 0.14, 0.5, 0.64]) g.box(x, y + t * s, z, width * 1.09, 0.052 * s, width * 1.09, brass, F.Gold)
  g.box(x, y + 0.704 * s, z, width * 1.6, 0.105 * s, width * 1.6, ink, F.Bronze)
  g.cylinder(x, y + 0.867 * s, z, 0.55 * s, 0.23 * s, ink, F.Bronze, 4, 0.16 * s)
  g.ball(x, y + 1.036 * s, z, 0.081 * s, 0.132 * s, 0.081 * s, gold, F.Gold, 8, 4)
}

export function fence(g: Sculpt, a: Point, b: Point, h = 1.15, spacing = 2.65, bead = true) {
  const dx = b[0] - a[0],
    dz = b[2] - a[2],
    len = Math.hypot(dx, dz),
    N = Math.max(1, Math.round(len / spacing))
  const pt = (u: number, height: number): Point => [a[0] + u * dx, mix(a[1], b[1], u) + height, a[2] + u * dz]
  for (let i = 0; i <= N; i++) {
    const [x, y, z] = pt(i / N, 0)
    post(g, x, y, z, h, h * 0.87, bead)
    if (i < N) {
      const t = (i + 0.5) / N
      g.beam(pt(i / N, 0.19 * h), pt((i + 1) / N, 0.19 * h), 0.23 * h, 0.18 * h, white, F.Marble)
      g.beam(pt(i / N, 0.78 * h), pt((i + 1) / N, 0.78 * h), 0.18 * h, 0.14 * h, white, F.Marble)
      g.beam(pt(i / N, 0.68 * h), pt((i + 1) / N, 0.68 * h), 0.126 * h, 0.055 * h, brass, F.Gold)
      g.beam(pt(t, 0.2 * h), pt(t, 0.73 * h), 0.12 * h, 0.12 * h, alabaster, F.Marble)
      g.beam(pt(t - 0.19 / N, 0.24 * h), pt(t - 0.19 / N, 0.73 * h), 0.105 * h, 0.105 * h, alabaster, F.Marble)
      g.beam(pt(t + 0.19 / N, 0.24 * h), pt(t + 0.19 / N, 0.73 * h), 0.105 * h, 0.105 * h, alabaster, F.Marble)
    }
  }
}

function stoneStairs(g: Sculpt, r: Road) {
  const { N, w, dx, dz, len } = r
  for (let i = 0; i < N; i++) {
    const [x, y, z] = r.at((i + 0.5) / N)
    const run = len / N + 0.004
    g.box(
      x,
      y - 0.175,
      z,
      Math.abs(dx) * run + Math.abs(dz) * w,
      0.35,
      Math.abs(dz) * run + Math.abs(dx) * w,
      i % 6 === 0 ? white : alabaster,
      F.Marble
    )
  }
  for (const s of [-1, 1]) {
    const edge = s * (w * 0.5 - 0.18)
    const [x, y, z] = r.at(0, edge),
      [ex, ey, ez] = r.at(1, edge)
    g.beam([x, y - 0.26, z], [ex, ey - 0.26, ez], 0.62, 0.84, stone, F.Marble)
    g.beam([x, y + 0.17, z], [ex, ey + 0.17, ez], 0.56, 0.065, white, F.Marble)
    if (w > 5 || len > 16) fence(g, [x, y + 0.18, z], [ex, ey + 0.18, ez], w > 6 ? 1.16 : 0.93, 3, w > 6)
    if (w >= 9 || (len > 19 && w > 4)) {
      const n = Math.ceil(len / 16)
      for (let j = 0; j < n; j++) {
        const u = (j + 0.5) / n
        lantern(g, mix(x, ex, u), mix(y, ey, u) + 0.26, mix(z, ez, u), w > 6 ? 1.16 : 0.81)
      }
    }
  }
  const a = r.at(0),
    b = r.at(1)
  a[1] -= 1.2
  b[1] -= 1.2
  g.beam(a, b, w - 0.25, 1.94, ash, F.Marble)
  if (w > 14) {
    const p = r.at(0),
      q = r.at(1)
    const half = w * 0.067
    g.beam(p, q, 2 * half, 0.25, alabaster, F.Marble)
    const count = Math.max(1, Math.round(len / (half * 3.85)))
    const at = (t: number, x: number): Point => {
      const v = r.at(t, x)
      v[1] += 0.174
      return v
    }
    for (let i = 0; i < count; i++) {
      const a = i / count,
        b = (i + 1) / count,
        radius = half - 0.083
      carving(g, 'dragon', at(a, -radius), at(a, radius), at(b, radius), at(b, -radius), 0xe1d1b4)
    }
    for (const s of [-1, 1]) {
      const u = r.at(0, s * half),
        v = r.at(1, s * half)
      g.beam(u, v, 0.167, 0.325, 0x998161, F.Bronze)
      g.beam(at(0, s * half), at(1, s * half), 0.08, 0.056, brass, F.Gold)
    }
  }
}
function suspension(g: Sculpt, r: Road) {
  const { N, len, w, dx, dz } = r
  const front = w > 5
  const part = (t: number, x: number, h: number): Point => {
    const a = r.at(t, x)
    a[1] += h
    return a
  }
  for (let i = 0; i < N; i++) {
    const t = (i + 0.5) / N
    const [x, y, z] = r.at(t)
    const run = len / N - 0.006
    g.box(
      x,
      y - 0.105,
      z,
      Math.abs(dx) * run + Math.abs(dz) * w,
      0.205,
      Math.abs(dz) * run + Math.abs(dx) * w,
      shade(0x946041, rand(0.8, 1.12)),
      F.Wood
    )
    if (i % 5 === 0)
      g.box(
        x,
        y - 0.31,
        z,
        Math.abs(dx) * 0.22 + Math.abs(dz) * (w + 0.61),
        0.26,
        Math.abs(dz) * 0.22 + Math.abs(dx) * (w + 0.61),
        timber,
        F.Wood
      )
    if (front)
      for (const s of [-1, 1]) {
        const [x, y, z] = r.at(t, s * (w / 2 - 0.39))
        g.cylinder(x, y + 0.01, z, 0.043, 0.034, brass, F.Gold, 6)
      }
  }
  const posts = Math.round(len / 2.58)
  for (const s of [-1, 1]) {
    const offset = s * (w * 0.5 - 0.055)
    for (let j = 0; j <= posts; j++) {
      const t = j / posts
      const [x, y, z] = r.at(t, offset)
      const end = j === 0 || j === posts
      const a = end ? 0.39 : 0.17,
        h = end ? 3.72 : 1.41
      g.box(x, y + h * 0.5 - 0.18, z, a, h + 0.36, a, timber, F.Wood)
      g.box(x, y + h - 0.22, z, a * 1.17, 0.16, a * 1.17, brass, F.Gold)
      g.cylinder(x, y + h + 0.11, z, a * 0.83, 0.22, gold, F.Gold, 6, a * 0.21)
      if (end) {
        g.box(x, y + 0.34, z, 0.72, 0.8, 0.72, stone, F.Marble)
        g.box(x, y + 0.82, z, 0.81, 0.12, 0.81, white, F.Marble)
        lantern(g, x, y + h - 0.97, z, 0.78, false)
      }
      if (j < posts) {
        const t2 = (j + 1) / posts
        g.beam(part(t, offset, 1.04), part(t2, offset, 1.04), 0.124, 0.156, red, F.Wood)
        g.beam(part(t, offset, 0.25), part(t2, offset, 0.25), 0.12, 0.135, timber, F.Wood)
        g.beam(part(t, offset, -0.28), part(t2, offset, -0.28), 0.26, 0.35, timber, F.Wood)
        g.beam(part(t, offset, 1.138), part(t2, offset, 1.138), 0.11, 0.034, brass, F.Gold)
        const cable = (u: number) => 0.98 + 2.6 * (u * 2 - 1) ** 2
        g.rod(
          part(t, s * (w * 0.5 + 0.17), cable(t)),
          part(t2, s * (w * 0.5 + 0.17), cable(t2)),
          0.065,
          0x3b3637,
          F.Bronze,
          8,
          0.065,
          false
        )
        g.rod(
          part(t, s * (w * 0.5 + 0.17), -0.24),
          part(t, s * (w * 0.5 + 0.17), cable(t)),
          0.036,
          0x524235,
          F.Bronze,
          6,
          0.034,
          false
        )
        const mid = (t + t2) * 0.5
        g.beam(part(mid, offset, 0.26), part(mid, offset, 1.06), 0.072, 0.072, brass, F.Gold)
        if (front && j % 3 === 1) lantern(g, x, y + 1.26, z, 0.52, false)
      }
    }
  }
}
function archBridge(g: Sculpt, r: Road) {
  const pt = (u: number, z: number, h: number): Point => {
    const p = r.at(u, z)
    p[1] += h
    return p
  }
  for (let i = 0; i < r.N; i++) {
    const a = i / r.N,
      b = (i + 1) / r.N
    g.beam(pt(a, 0, -0.32), pt(b, 0, -0.32), r.w, 0.665, shade(alabaster, i % 5 ? 0.87 : 1), F.Paving)
    const k = (u: number) => -3.31 + 2.24 * Math.sin(u * Math.PI)
    g.beam(pt(a, 0, k(a) / 2), pt(b, 0, k(b) / 2), r.w - 0.55, -k((a + b) / 2) - 0.21, stone, F.Marble)
    for (const s of [-1, 1]) {
      g.beam(pt(a, s * (r.w / 2 - 0.22), k(a)), pt(b, s * (r.w / 2 - 0.22), k(b)), 0.45, 0.48, white, F.Marble)
      g.beam(
        pt(a, s * (r.w / 2 - 0.24), k(a) + 0.29),
        pt(b, s * (r.w / 2 - 0.24), k(b) + 0.29),
        0.49,
        0.115,
        brass,
        F.Gold
      )
      g.beam(pt(a, s * (r.w / 2 - 0.13), -0.34), pt(b, s * (r.w / 2 - 0.13), -0.34), 0.42, 0.16, white, F.Marble)
      g.beam(pt(a, s * (r.w / 2 - 0.59), 0.031), pt(b, s * (r.w / 2 - 0.59), 0.031), 0.09, 0.063, ash, F.Marble)
    }
  }
  for (const side of [-1, 1]) {
    const z = side * (r.w * 0.5 - 0.1)
    for (let i = 0; i < 8; i++) fence(g, pt(i / 8, z, 0), pt((i + 1) / 8, z, 0), 1.18, 3.1)
    for (const t of [0, 0.5, 1]) lantern(g, ...pt(t, z, 0), 1.07)
  }
}
export function foundation(painter: Painter, plan: Layout) {
  const blocks = new Pieces(painter.scene, painter.surface, '云台')
  for (const [x, y, z, r] of [
    [0, 112, 29, 4.75],
    [0, 121, -63, 6.31],
    [0, 130, -90, 2.83],
    [51, 112, 55, 2.48],
    [-106, 103, 26, 4.24],
    [263, 9, 96, 2.91],
  ]) {
    inlay(blocks.pen.frame(x, y, z), r)
    blocks.flush(66)
  }
  for (const t of plan.terraces) {
    platform(blocks.pen, t)
    blocks.flush()
    for (const rail of plan.rails) if (rail.t === t) fence(blocks.pen, rail.a, rail.b, 1.06, 3.17, rail.beads)
    blocks.flush(164)
  }
  for (const r of plan.roads) {
    switch (r.type) {
      case 'pier':
        continue
      case 'sky':
        suspension(blocks.pen, r)
        break
      case 'step':
        stoneStairs(blocks.pen, r)
        break
      case 'stone':
        archBridge(blocks.pen, r)
        break
      case 'walk': {
        const [x, y, z] = r.at(0.5)
        blocks.pen.box(x, y - 0.49, z, r.len, 0.98, r.w, alabaster, F.Paving)
        for (const s of [-1, 1]) fence(blocks.pen, r.at(0, s * (r.w / 2 - 0.1)), r.at(1, s * (r.w / 2 - 0.1)))
      }
    }
    blocks.flush()
  }
  return blocks
}
