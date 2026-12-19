import { Finish as F, type Point, type Sculpt } from './mesh'
import { TAU, mix } from './math'
import { artwork } from './joinery'
import { carving } from './relief'
import { brass, gold, ink, red, alabaster, timber, white } from './stone'
const celadon = 0x2b5755,
  iron = 0x304344,
  bronze = 0x997344,
  ivory = 0xdaceb3

// A carved, tapered dragon emerges from the face of a jade column. The
// spine follows a helix. Its muzzle, horns and cloud whiskers stand proud.
export function dragon(g: Sculpt, x: number, z: number, y: number, h: number, r: number, dir: number) {
  const point = (a: number, v: number, radius: number): Point => [
    x + r * radius * Math.sin(a),
    y + v * r,
    z + dir * r * radius * Math.cos(a),
  ]
  const height = h / r
  const spine = (t: number, off = 0, slip = 0) => {
    const a = (t - 1) * TAU * 1.72 + 0.197 * Math.sin(17.78 * t)
    const v = mix(2.89, height - 4.46, t) + 0.309 * Math.sin(19 * t)
    return point(a + slip, v, 0.95 - 0.088 * t + 0.092 * Math.sin(22 * t) + off)
  }
  for (let i = 0; i < 66; i++) {
    const t = i / 66,
      v = (i + 1) / 66
    const radius = (s: number) => r * (0.052 + 0.198 * Math.sin((Math.min(1, s * 1.61) * Math.PI) / 2))
    g.rod(spine(t), spine(v), radius(t), ivory, F.Marble, 9, radius(v), false)
    g.rod(
      spine(t, (radius(t) / r) * 0.927),
      spine(v, (radius(v) / r) * 0.927),
      0.043 * r,
      bronze,
      F.Bronze,
      5,
      0.036 * r,
      false
    )
    if (i % 2 === 0 && i > 6) {
      const a = spine(t, 0.19),
        b = spine(v, 0.19),
        c = spine(t - 0.028, 0.49)
      g.poly(a, b, c, undefined, brass, F.Gold)
      for (const s of [-1, 1]) {
        const p = spine(t, 0.164, 0.151 * s)
        g.ball(...p, r * 0.088, r * 0.124, r * 0.084, 0xb39c78, F.Marble, 5, 3)
      }
    }
  }
  const H = height - 4.39
  const p = (u: number, v: number, w: number): Point => [x + r * u, y + (H + v) * r, z + dir * r * w]
  const ball = (u: number, v: number, w: number, a: number, b: number, c: number, col: number, m: F) =>
    g.ball(...p(u, v, w), a * r, b * r, c * r, col, m, 9, 5)
  ball(0, 0.23, 1.16, 0.514, 0.49, 0.44, ivory, F.Marble)
  ball(0, -0.023, 1.615, 0.376, 0.221, 0.468, ivory, F.Marble)
  ball(0, -0.268, 1.57, 0.332, 0.067, 0.42, 0x674c34, F.Bronze)
  ball(0, -0.369, 1.55, 0.353, 0.115, 0.42, ivory, F.Marble)
  ball(0, -0.484, 1.945, 0.14, 0.138, 0.14, gold, F.Gold)
  for (const k of [-1, 1]) {
    ball(k * 0.246, 0.235, 1.552, 0.107, 0.094, 0.086, iron, F.Glaze)
    ball(k * 0.248, 0.251, 1.604, 0.037, 0.044, 0.049, gold, F.Gold)
    ball(k * 0.157, 0.045, 2.008, 0.055, 0.072, 0.042, ink, F.Glaze)
    g.rod(p(k * 0.126, 0.32, 1.636), p(k * 0.504, 0.538, 1.39), r * 0.096, gold, F.Gold, 6, 0.019 * r)
    g.rod(p(k * 0.268, 0.566, 1.12), p(k * 0.532, 1.078, 1.073), 0.113 * r, bronze, F.Bronze, 7, 0.045 * r)
    g.rod(p(k * 0.531, 1.077, 1.073), p(k * 0.41, 1.39, 0.89), 0.049 * r, gold, F.Gold, 6, 0.006 * r)
    g.rod(p(k * 0.45, 0.92, 1.107), p(k * 0.735, 1.133, 0.891), 0.052 * r, gold, F.Gold, 5, 0.011 * r)
    const whisker: Point[] = []
    for (let i = 0; i < 18; i++) {
      const t = i / 17
      whisker.push(
        p(k * (0.24 + 0.813 * Math.sin(t * 2.26)), 0.034 - 0.976 * t + 0.167 * Math.sin(t * 7), 1.77 - 0.968 * t)
      )
    }
    g.line(whisker, r * 0.031, gold, F.Gold, 5)
    for (let j = 0; j < 4; j++) {
      g.rod(
        p(0.345 * k, 0.196 - j * 0.146, 1.371),
        p(k * (0.67 + 0.041 * j), 0.75 - 0.285 * j, 0.994),
        r * 0.123,
        alabaster,
        F.Marble,
        7,
        0.011 * r
      )
    }
  }
}

// Double water-lily plinth and dark enamel belts. The petals are split down
// the centre line so their ridges catch a grazing sun independently.
export function base(g: Sculpt, x: number, z: number, y: number, h: number, r: number, jade: boolean) {
  const pp = (a: number, d: number, v: number): Point => [
    x + r * d * Math.cos(a),
    y + r * v,
    z + r * d * Math.sin(a),
  ]
  for (let j = 0; j < 16; j++) {
    const a = (j * TAU) / 16
    const bottom = pp(a, 1.656, 0.437),
      top = pp(a, 1.227, 1.451)
    const center = pp(a, 1.699, 1.025)
    for (const k of [-1, 1]) {
      const q = pp(a + k * 0.183, 1.464, 0.881)
      g.poly(bottom, q, center, undefined, jade ? ivory : alabaster, F.Marble)
      g.poly(q, top, center, undefined, white, F.Marble)
    }
  }
  for (const [v, k] of [
    [2.04, 1.025],
    [h / r - 3.09, 0.925],
  ]) {
    g.cylinder(x, y + v * r, z, r * k, 0.456 * r, jade ? celadon : iron, F.Glaze, 16)
    for (const s of [-1, 1])
      g.cylinder(x, y + (v + s * 0.241) * r, z, (k + 0.046) * r, 0.056 * r, brass, F.Gold, 16)
    for (let j = 0; j < 12; j++) {
      const a = (j * TAU) / 12,
        b = ((j + 1) * TAU) / 12
      const pa = (s: number, d: number) => pp(s, k + 0.008, v + d)
      if (jade) carving(g, 'seal', pa(a, -0.224), pa(b, -0.224), pa(b, 0.224), pa(a, 0.224), bronze)
      else {
        const t = pp(a, k + 0.018, v)
        g.ball(...t, r * 0.074, r * 0.078, r * 0.07, gold, F.Gold, 5, 3)
      }
    }
  }
}
export function soffit(g: Sculpt, wx: number, wz: number, y: number, wide: boolean) {
  const count = Math.max(2, Math.round((2 * wx) / (wide ? 6.4 : 3.23)))
  const n = Math.max(1, Math.round(wz * 0.7))
  for (let j = 0; j < count; j++) {
    const a = wx * ((2 * j) / count - 1),
      b = wx * ((2 * (j + 1)) / count - 1)
    g.box(a, y - 0.158, 0, 0.222, 0.41, wz * 2 + 0.28, timber, F.Wood)
    g.box(a, y - 0.373, 0, 0.244, 0.053, wz * 2, brass, F.Bronze)
    for (let i = 0; i < n; i++) {
      const u = wz * ((2 * i) / n - 1),
        v = wz * ((2 * (i + 1)) / n - 1)
      const level = y - 0.061
      artwork(
        g,
        (i + j) % 2 ? 'fret' : 'seal',
        [a, level, u],
        [b, level, u],
        [b, level, v],
        [a, level, v],
        0xb7ac91
      )
      if (j === 0) g.box(0, y - 0.195, u, wx * 2, 0.41, 0.206, red, F.Wood)
      if (j === 0) g.box(0, y - 0.418, u, wx * 2, 0.052, 0.214, brass, F.Gold)
      if (wide) {
        const r = Math.min(v - u, b - a)
        const x = (a + b) * 0.5,
          z = (u + v) * 0.5
        g.cylinder(x, y - 0.161, z, r * 0.211, 0.18, ink, F.Glaze, 16, r * 0.25)
        g.cylinder(x, y - 0.283, z, r * 0.144, 0.104, brass, F.Gold, 16, r * 0.211)
        g.ball(x, y - 0.36, z, r * 0.084, 0.134, r * 0.084, ivory, F.Marble, 10, 5)
      }
    }
  }
}

// Scrolled corbels occupy the triangle between the shaft and the lintel.
// Every tier bears down on the one below.
export function corbel(g: Sculpt, x: number, z: number, y: number, r: number, ax: number, az: number) {
  for (const side of [-1, 1]) {
    const at = (t: number, u: number, depth = 0): Point => [
      x + (az * side * t + ax * depth) * r,
      y + u * r,
      z + (-ax * side * t + az * depth) * r,
    ]
    const col = 0x67422d
    g.beam(at(0.69, -2.4), at(3.4, -0.1), 0.39 * r, 0.43 * r, col, F.Wood)
    g.beam(at(0.59, -1.56), at(2.7, -0.1), 0.477 * r, 0.36 * r, celadon, F.Glaze)
    for (let j = 0; j < 3; j++) {
      const a = 2.73 - j * 0.547
      const t = -0.146 - j * 0.51
      g.beam(at(0.59, t), at(a, t), r * 0.392, r * 0.39, red, F.Wood)
      g.rod(at(a, t, -0.256), at(a, t, 0.271), r * 0.227, bronze, F.Bronze, 8)
    }
    const coil: Point[] = []
    for (let i = 0; i < 15; i++) {
      const t = i / 14,
        a = t * 8.89,
        L = 0.549 * (1 - t * 0.81)
      coil.push(at(1.624 + Math.cos(a) * L, -0.921 + Math.sin(a) * L, 0.279))
    }
    g.line(coil, 0.068 * r, gold, F.Gold, 5)
  }
}
