import { Finish as F, Sculpt, type Point } from './mesh'
import type { Room } from './chambers'
import { brass, gold, ink, red, timber } from './stone'
import { clamp, mix, TAU } from './math'
import { artwork } from './joinery'
import { carving } from './relief'

/** Pleated silk, tied back in front of the rear screen. The ripples are
 * geometry. Brocade hems, rope knots and tassels have a separate profile. */
export function drapes(g: Sculpt, r: Room) {
  const { a, b, ceil, floor, kind } = r
  const large = a > 9.77
  const height = ceil - floor
  const main = kind === 'library' || kind === 'study'
  const k = kind === 'music' ? 0.612 : main ? 0.521 : 0.553
  const axis = clamp(a * k, 3.39, 7.84)
  const drop = Math.min(height - 0.714, large ? 9.179 : 7.116)
  const width = large ? 3.465 : 2.06
  const z = -b + (large ? 2.632 : 1.486)
  const top = drop + 0.383
  const redSilk = kind === 'music' || main
  const silk = redSilk ? 0x822a24 : 0x285653
  g.rod([-axis - width * 0.786, top, z], [axis + width * 0.786, top, z], 0.088, timber, F.Wood, 12)
  for (const s of [-1, 1]) {
    const X = axis * s
    const band = drop * 0.344
    const knot = X + s * width * 0.163
    const at = (u: number, t: number): Point => {
      const v = Math.abs(t - 0.657)
      const envelope = 0.089 + 0.912 * (t < 0.657 ? (v / 0.657) ** 1.48 : 0.67 * (v / 0.343) ** 0.78)
      const wave = Math.sin(TAU * (4.49 * u + 0.09 * Math.sin(t * 8.4)))
      const w = (u - 0.5) * width * envelope
      const flare = s * width * (0.17 * Math.sin(t * 2.4) - 0.079 * Math.cos(t * TAU))
      return [
        X + w + flare,
        top - drop * t - t ** 8 * (0.23 * Math.sin(u * 3.1) + 0.067 * wave),
        z + wave * envelope * 0.174 - 0.052 * t * t,
      ]
    }
    const rows = 17,
      cols = 30
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= cols; i++) {
        const u = i / cols,
          t = j / rows,
          p = at(u, t)
        const a = at(u + 0.005, t),
          c = at(u - 0.005, t)
        const ny = 0.157 * Math.sin(t * 8)
        const n = g.vert(
          ...p,
          c[2] - a[2],
          ny * 0.021,
          a[0] - c[0],
          silk,
          F.Damask,
          u,
          t,
          0.79 + 0.175 * Math.sin(TAU * 4.49 * u) + 0.23 * t
        )
        if (i > 0 && j > 0) g.face(n - cols - 2, n - cols - 1, n, n - 1)
      }
    }
    for (let i = 0; i < 9; i++) {
      const q = at(i / 8, 0)
      g.cylinder(q[0], top + 0.062, z, 0.047, 0.258, brass, F.Gold, 6)
    }
    const [x, y] = at(0.5, 0.657)
    for (const k of [-1, 1]) g.box(x, y + 0.066 * k, z, width * 0.127, 0.101, 0.167, brass, F.Gold)
    g.rod([knot, band + 0.25, z + 0.107], [x + 0.13 * s, y, z + 0.061], 0.036, gold, F.Gold, 6)
    g.ball(knot, band + 0.212, z + 0.111, 0.132, 0.161, 0.115, ink, F.Glaze, 8, 6)
    for (let j = 0; j < 11; j++) {
      const u = (TAU * j) / 11
      g.rod(
        [knot, band + 0.134, z + 0.116],
        [knot + 0.124 * Math.cos(u), band - 0.38 - 0.033 * Math.cos(u), z + 0.127 + 0.121 * Math.sin(u)],
        0.022,
        gold,
        F.Silk,
        5,
        0.034
      )
    }
    g.rod([X + s * width * 0.719, top, z], [X + s * width * 0.719, height - 0.108, z], 0.064, brass, F.Bronze, 7)
    // A standing cypress screen with carved foot extends the depth of the room.
    const x0 = (axis + width * 0.737) * s
    const rad = large ? 0.233 : 0.163
    const col = large ? 0x58241b : 0x63251e
    g.box(x0, height * 0.495, z - 0.04, rad * 2.09, height - 0.136, rad * 2.09, col, F.Wood)
    for (const h of [0.249, 0.361, top - 0.04, top + 0.092])
      g.box(x0, h, z - 0.04, rad * 2.37, 0.079, rad * 2.37, brass, F.Gold)
    for (let j = 0; j < 4; j++) {
      const H = 0.583 + 0.504 * j
      const p = (k: number, v: number): Point => [x0 + k * rad, H + v, z + rad * 1.09 - 0.038]
      carving(g, 'seal', p(-1, -0.209), p(1, -0.209), p(1, 0.21), p(-1, 0.21), 0xb17d43)
    }
  }
  const n = large ? 5 : 3,
    len = (2 * axis) / n
  for (let j = 0; j < n; j++) {
    const u = -axis + j * len
    const at = (t: number, v: number): Point => [
      u + t * len,
      top + 0.051 - 0.365 * v - (v * 0.284 + 0.179) * Math.sin(t * Math.PI),
      z + 0.157 + 0.087 * Math.sin(t * Math.PI),
    ]
    for (let i = 0; i < 10; i++) {
      const a = i / 10,
        b = a + 0.1
      g.poly(at(a, 1), at(b, 1), at(b, 0), at(a, 0), silk, F.Brocade)
      g.beam(at(a, 1), at(b, 1), 0.029, 0.043, gold, F.Silk)
    }
    g.box(u + len * 0.5, top + 0.238, z, len + 0.015, 0.362, 0.267, red, F.Wood)
    const A = u,
      B = u + len,
      T = top + 0.238,
      D = z + 0.151
    artwork(g, 'lotus', [A, T - 0.156, D], [B, T - 0.156, D], [B, T + 0.156, D], [A, T + 0.156, D])
    g.ball(u, top - 0.31, D, 0.114, 0.161, 0.105, gold, F.Gold, 9, 5)
    g.rod([u, top - 0.458, D], [u, top - 0.921, D], 0.047, red, F.Silk, 8, 0.094)
  }
  if (large) {
    for (const s of [-1, 1]) {
      const px = s * mix(axis + width * 0.737, a - 0.29, 0.56)
      g.box(px, top + 0.16, z, a - axis - width * 0.71, 0.326, 0.306, red, F.Wood)
    }
  }
}
