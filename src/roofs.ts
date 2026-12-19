import { clamp, mix, v3 } from './math'
import { TOWER_TAPER } from './scale'
import type { Hall } from './layout'
import { Finish as F, Sculpt, type Point } from './mesh'

export interface Eave {
  y: number
  xSpan: number
  zSpan: number
  rise: number
  horn: number
  ridge: number
  thickness: number
  tier: number
  apex: boolean
}

export function eaves(h: Hall) {
  const roofs: Eave[] = []
  const tower = h.style === 'tower',
    gate = h.style === 'gate',
    gallery = h.style === 'gallery'
  for (let i = 0; i < h.tiers; i++) {
    const s = tower ? Math.pow(TOWER_TAPER, i) : 1 - i * 0.185
    const wx = h.w * 0.5 * s,
      wz = h.d * 0.5 * s
    const end = i === h.tiers - 1
    const y = h.y + h.h * (1 + (tower ? i * 0.772 : i * 0.397))
    const span = Math.min(wx, wz)
    const eavesX = wx + (tower ? 0.223 : gallery ? 0.081 : gate ? 0.155 : 0.178) * span + 0.41
    const eavesZ = wz + (tower ? 0.253 : gallery ? 0.31 : gate ? 0.4 : 0.27) * span + 0.31
    const rise = end
      ? tower
        ? span * 0.94
        : gallery
          ? 2
          : span * 0.75 + 0.52
      : tower
        ? span * 0.54
        : span * 0.42 + 0.44
    const ridge = tower ? 0 : Math.max(wx * 0.31, wx - (gate ? 0.63 : 0.77) * wz)
    roofs.push({
      y,
      xSpan: eavesX,
      zSpan: eavesZ,
      rise,
      ridge,
      horn: clamp(span * 0.235, 0.69, 2.16),
      thickness: clamp(span * 0.063, 0.18, 0.51),
      tier: i,
      apex: end,
    })
  }
  return roofs
}

// A single continuous curved hip roof, including wing-like turned corners.
// The collision query and the four roof slopes use the same height function.
export function elevation(r: Eave, u: number, t: number) {
  const arc = r.rise * (0.29 * t + 0.71 * Math.max(0, t) ** 2.18)
  const up = r.horn * Math.abs(u) ** 4.2 * (1 - t) ** 2.06
  const ridge = (r.ridge > 0 ? 0.23 : 0) * r.horn * t ** 4 * Math.abs(u) ** 4
  return r.y + arc + up + ridge
}
export function roofLevel(r: Eave, x: number, z: number) {
  const v = clamp(Math.max(Math.abs(z) / r.zSpan, (Math.abs(x) - r.ridge) / (r.xSpan - r.ridge)))
  const t = 1 - v
  const long = Math.abs(z) / r.zSpan >= (Math.abs(x) - r.ridge) / (r.xSpan - r.ridge)
  const u = long
    ? Math.abs(x) / Math.max(0.0001, mix(r.xSpan, r.ridge, t))
    : Math.abs(z) / Math.max(0.0001, r.zSpan * v)
  return elevation(r, clamp(u), t) + 0.065
}

const roofBlue = 0x204553,
  ridgeGold = 0xe5b763,
  brass = 0xb97b34,
  deep = 0x352522,
  dark = 0x25444b
export function roof(g: Sculpt, fine: Sculpt, r: Eave, palace: boolean) {
  const { xSpan: wx, zSpan: wz, ridge, thickness: th, horn } = r
  const tile = palace ? 0x20515a : roofBlue
  const edge = !r.apex && ridge === 0 ? 0.471 : 1
  for (let face = 0; face < 4; face++) {
    const along = face % 2 === 0,
      s = face < 2 ? 1 : -1
    const span = along ? wx : wz
    const div = along ? 22 : 16,
      rows = 8
    function at(u: number, t: number, dy = 0): Point {
      const x = mix(wx, ridge, t),
        z = wz * (1 - t)
      return [along ? u * x : s * x, elevation(r, u, t) + dy, along ? s * z : z * u]
    }
    const start = g.size
    for (let j = 0; j <= rows; j++) {
      for (let k = 0; k <= div; k++) {
        const u = (2 * k) / div - 1,
          t = (edge * j) / rows,
          p = at(u, t)
        const v = at(u + 0.002, Math.min(0.999, t)),
          a = at(u - 0.002, Math.min(0.999, t))
        const lo = at(u, Math.max(0, t - 0.002)),
          hi = at(u, Math.min(1, t + 0.002))
        const n = v3(v[0] - a[0], v[1] - a[1], v[2] - a[2])
          .cross(v3(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]))
          .normalize()
        if (n.y < 0) n.negate()
        g.vert(...p, n.x, n.y, n.z, tile, F.Roof, u * span, t * wz, 1 - 0.26 * t)
        if (j > 0 && k > 0) {
          const a = start + (j - 1) * (div + 1) + k - 1
          g.face(a, a + 1, a + div + 2, a + div + 1)
        }
      }
    }
    for (let i = 0; i < div; i++) {
      const u = (i * 2) / div - 1,
        v = ((i + 1) * 2) / div - 1
      const border = (dy: number, h: number, col: number, m: F) => {
        g.poly(at(u, 0, dy), at(v, 0, dy), at(v, 0, dy - h), at(u, 0, dy - h), col, m)
      }
      border(0.045, th * 0.32, ridgeGold, F.Gold)
      border(0.045 - th * 0.32, th * 0.6, dark, F.Wood)
      border(0.045 - th * 0.92, th * 0.31, brass, F.Gold)
      for (let j = 0; j < 3; j++) {
        const b = (edge * j) / 3,
          e = (edge * (j + 1)) / 3
        g.poly(
          at(u, b, -th * 1.19),
          at(v, b, -th * 1.19),
          at(v, e, -th * 1.19),
          at(u, e, -th * 1.19),
          deep,
          F.Wood,
          0.76
        )
      }
    }
    // Round cap tiles and the row of carved rafter ends under the fascia.
    const count = Math.round((span * 2) / 0.32)
    for (let i = 0; i < count; i++) {
      const u = ((i - Math.floor(count * 0.5)) * 0.32) / span
      fine.rod(at(u, 0.011, 0.053), at(u, -0.003, 0.041), th * 0.226, brass, F.Gold, 6, th * 0.214, true)
      if (i % 2 === 0) fine.beam(at(u, 0.02, -th * 1.25), at(u, 0.23, -th * 1.38), 0.125, 0.125, 0x92502b, F.Wood)
      for (let j = 0; j < 3; j++) {
        const a = j * 0.153,
          b = (j + 1) * 0.153
        fine.rod(at(u, a, 0.024), at(u, b, 0.024), 0.043, tile, F.Glaze, 5, 0.038, false)
      }
    }
  }

  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const corner = (t: number, dy: number): Point => [
        sx * mix(wx, ridge, t),
        elevation(r, 1, t) + dy,
        sz * wz * (1 - t),
      ]
      const thick = th * 0.48
      for (let j = 0; j < 12; j++) {
        const t = (edge * j) / 12,
          b = (edge * (j + 1)) / 12
        g.rod(corner(t, th * 0.34), corner(b, th * 0.34), th * 0.69, dark, F.Glaze, 7, th * 0.69, false)
        g.rod(corner(t, th * 0.96), corner(b, th * 0.96), th * 0.31, ridgeGold, F.Gold, 6, th * 0.31, false)
      }
      const tip = corner(0, 0.22 * th)
      const curl: Point[] = []
      for (let j = 0; j <= 7; j++) {
        const t = j / 7,
          dist = horn * 0.58 * (1 - (1 - t) ** 2)
        curl.push([tip[0] + sx * dist, tip[1] + horn * (0.35 * t + 0.72 * t * t), tip[2] + sz * dist])
        if (j)
          g.rod(curl[j - 1], curl[j], th * (0.92 - t * 0.86), ridgeGold, F.Gold, 7, th * (0.87 - t * 0.84), false)
      }
      // A tiny suspended chime on each upturned eave.
      const q = corner(0.042, -th * 0.9)
      fine.rod(q, [q[0], q[1] - 0.66 * horn, q[2]], 0.016, brass, F.Bronze, 5)
      fine.cylinder(q[0], q[1] - 0.69 * horn, q[2], th * 0.55, th * 0.71, ridgeGold, F.Gold, 8, th * 0.27)
      fine.ball(q[0], q[1] - 0.89 * horn, q[2], 0.048, 0.084, 0.048, ridgeGold, F.Gold, 6, 4)
      // Little guardian ornaments rising along the sloping ridge.
      for (let j = 0; j < (palace ? 6 : 3); j++) {
        const t = 0.066 + j * 0.05
        const [x, y, z] = corner(t, th * 1.38)
        fine.cylinder(x, y, z, thick * 0.86, th * 0.85, brass, F.Gold, 6, thick * 0.55)
        fine.ball(
          x + sx * thick * 0.56,
          y + thick,
          z + sz * thick * 0.56,
          thick * 0.71,
          thick * 0.72,
          thick * 0.69,
          ridgeGold,
          F.Gold,
          6,
          4
        )
      }
    }
  if (ridge > 0) {
    const top = (u: number, h: number): Point => [u * ridge, elevation(r, u, 1) + h, 0]
    for (let i = 0; i < 10; i++) {
      const a = i * 0.2 - 1,
        b = a + 0.2
      g.beam(top(a, th * 0.76), top(b, th * 0.76), th * 1.75, th * 1.62, tile, F.Glaze)
      g.rod(top(a, th * 1.56), top(b, th * 1.56), th * 0.36, ridgeGold, F.Gold, 7, th * 0.36, false)
    }
    for (const s of [-1, 1]) {
      const q = top(s, th)
      for (let i = 0; i < 7; i++) {
        const tip = (u: number): Point => [q[0] + s * horn * (1.18 * u - 1.44 * u * u), q[1] + horn * 1.19 * u, 0]
        g.rod(
          tip(i / 7),
          tip((i + 1) / 7),
          th * (1.09 - i * 0.14),
          ridgeGold,
          F.Gold,
          8,
          th * (0.95 - i * 0.14),
          false
        )
      }
    }
  } else if (r.apex) {
    const y = r.y + r.rise
    const h = Math.max(2.3, Math.min(wx, wz) * 0.95)
    g.cylinder(0, y + h * 0.52, 0, h * 0.057, h * 1.1, brass, F.Gold, 10, h * 0.008)
    for (let i = 0; i < 6; i++) {
      const k = h * (0.139 - i * 0.014)
      g.cylinder(0, y + h * (0.14 + i * 0.1), 0, k, h * 0.074, ridgeGold, F.Gold, 10, k * 0.72)
    }
    g.ball(0, y + h * 0.82, 0, h * 0.061, h * 0.088, h * 0.061, ridgeGold, F.Gold, 9, 6)
  }
}
