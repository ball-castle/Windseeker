import { Finish as F, type Sculpt, type Point, shade } from './mesh'
import { artwork, painting, type Motif } from './joinery'
import { ink, brass, gold, red, timber } from './stone'
import { rng, TAU } from './math'

export type Craft = (g: Sculpt) => void
export const dark = 0x39201c,
  rose = 0x702e21,
  ebony = 0x422921,
  cedar = 0x944f2a,
  jade = 0x337674
export const porcelain = 0xd4e4db,
  lapis = 0x245577,
  sand = 0xe9cf96,
  buff = 0xf5deb0,
  bronze = 0x886037
const leaves = 0x446c39
type Ring = [number, number, number?, F?]
export function lathe(g: Sculpt, x: number, y: number, z: number, c: number, m: F, levels: Ring[], n = 16) {
  for (let i = 1; i < levels.length; i++) {
    const [low, a] = levels[i - 1],
      [top, b, tint = c, mat = m] = levels[i]
    g.cylinder(x, y + (low + top) * 0.5, z, a, top - low, tint, mat, n, b, i === 1 || i === levels.length - 1)
  }
}
export function hoop(
  g: Sculpt,
  center: Point,
  r: number,
  line: number,
  c: number,
  m: F,
  plane: 'xy' | 'zy' | 'xz' = 'xy',
  n = 16
) {
  const path: Point[] = []
  for (let j = 0; j <= n; j++) {
    const t = (j * TAU) / n,
      a = r * Math.cos(t),
      b = r * Math.sin(t)
    path.push([
      center[0] + (plane === 'zy' ? 0 : a),
      center[1] + (plane === 'xz' ? 0 : b),
      center[2] + (plane === 'xy' ? 0 : plane === 'xz' ? b : a),
    ])
  }
  g.line(path, line, c, m, 5)
}
function stitched(g: Sculpt, x: number, y: number, z: number, w: number, d: number, c: number) {
  const h = 0.077
  g.box(x, y + h * 0.5, z, w - 0.021, h, d - 0.024, sand, F.Brocade)
  for (const k of [0, h]) g.box(x, y + k, z, w, 0.011, d, c, F.Brocade)
  g.box(x - w * 0.429, y + 0.039, z, 0.025, 0.096, d + 0.008, c, F.Brocade)
  g.box(x + w * 0.304, y + h + 0.008, z - d * 0.119, w * 0.189, 0.006, d * 0.637, buff, F.Brocade)
  for (let i = 0; i < 5; i++)
    g.box(x - w * 0.384, y + 0.083, z - d * 0.4 + i * d * 0.2, w * 0.124, 0.009, 0.008, sand, F.Silk)
  g.box(x + w * 0.281, y + 0.039, z + d * 0.5 - 0.008, w * 0.308, 0.042, 0.008, buff, F.Brocade)
}
export function manuscript(g: Sculpt, x: number, y: number, z: number, w: number, d: number) {
  g.box(x, y + 0.009, z, w, 0.018, d, buff, F.Brocade)
  for (const s of [-1, 1]) {
    const u = x + s * w * 0.5
    g.rod([u, y + 0.076, z - d * 0.6], [u, y + 0.076, z + d * 0.6], 0.032, brass, F.Gold, 9)
    g.rod([u, y + 0.076, z - d * 0.5], [u, y + 0.076, z + d * 0.5], 0.077, sand, F.Brocade, 14)
    g.rod([u, y + 0.076, z - d * 0.512], [u, y + 0.076, z - d * 0.437], 0.079, jade, F.Brocade, 12)
    g.rod([u, y + 0.076, z + d * 0.433], [u, y + 0.076, z + d * 0.514], 0.079, jade, F.Brocade, 12)
    g.box(x, y + 0.023, z + d * 0.41 * s, w - 0.1, 0.008, 0.011, red, F.Brocade)
  }
  const rand = rng(4324)
  for (let j = 0; j < 12; j++) {
    const h = rand(0.15, 0.72) * d
    for (let k = 0; k < 8; k++) {
      const px = x + (j - 5.5) * w * 0.064
      g.box(
        px,
        y + 0.024,
        z - d * 0.32 + (h * (k + 0.5)) / 8,
        rand(0.011, 0.032),
        0.004,
        h * 0.084,
        0x483327,
        F.Brocade
      )
    }
  }
}
export const scroll =
  (id: Motif): Craft =>
  (g) => {
    const wide = id === 'landscape' || id === 'stars'
    const w = wide ? 4.86 : 1.27,
      h = wide ? 3.02 : 2.98
    g.box(0, 0, 0, w + 0.32, h + 0.68, 0.043, jade, F.Brocade)
    painting(g, id, 0, 0, 0.029, w, h)
    for (const s of [-1, 1]) {
      g.box(s * (w * 0.5 + 0.041), 0, 0.024, 0.024, h + 0.68, 0.023, gold, F.Gold)
      g.box(0, s * (h * 0.5 + 0.051), 0.025, w + 0.32, 0.039, 0.024, gold, F.Gold)
      const Y = s * (h * 0.5 + 0.34)
      g.rod([-w * 0.5 - 0.27, Y, 0], [w * 0.5 + 0.27, Y, 0], 0.061, ebony, F.Wood, 12)
      for (const k of [-1, 1])
        g.rod([k * (w * 0.5 + 0.214), Y, 0], [k * (w * 0.5 + 0.306), Y, 0], 0.074, gold, F.Gold, 10)
      g.rod([s * w * 0.4, h * 0.5 + 0.35, -0.014], [0, h * 0.5 + 0.67, -0.014], 0.014, brass, F.Gold, 5)
    }
  }
export const shelf =
  (seed: number): Craft =>
  (g) => {
    const rand = rng(seed)
    const colors = [0x214053, 0x475a5b, 0x2f6282, 0x9e532c, 0x724232, 0x235864, 0x424253]
    const W = 2.54,
      H = 3.28,
      D = 0.598
    g.box(0, H / 2, -0.27, W, H, 0.066, dark, F.Wood)
    for (const s of [-1, 1]) {
      g.box(s * (W * 0.5 - 0.055), H / 2, 0, 0.106, H, D, rose, F.Wood)
      g.box(s * (W * 0.5 - 0.077), H / 2, D * 0.5, 0.021, H, 0.017, brass, F.Gold)
      g.box(s * 1.06, 0.097, 0, 0.18, 0.197, D * 0.866, ebony, F.Wood)
    }
    for (const [y, w] of [
      [0.17, 2.65],
      [H, 2.64],
      [H + 0.088, 2.72],
    ]) {
      g.box(0, y, 0, w, 0.092, D + 0.064, rose, F.Wood)
      g.box(0, y + 0.031, 0.337, w, 0.021, 0.025, brass, F.Gold)
    }
    for (let j = 0; j < 3; j++) {
      const x = (j - 1) * 0.79
      g.box(x, 0.509, 0.16, 0.763, 0.52, 0.275, cedar, F.Wood)
      g.box(x, 0.514, 0.302, 0.613, 0.395, 0.027, rose, F.Wood)
      g.ball(x, 0.541, 0.334, 0.042, 0.045, 0.058, brass, F.Gold, 8, 5)
      hoop(g, [x, 0.497, 0.369], 0.055, 0.009, gold, F.Gold, 'xy', 10)
    }
    for (let j = 0; j < 5; j++) {
      const y = 0.813 + j * 0.487
      g.box(0, y, 0, W - 0.16, 0.073, D, cedar, F.Wood)
      g.box(0, y, 0.307, W - 0.16, 0.019, 0.022, brass, F.Gold)
      for (const s of [-1, 1]) g.box(0.392 * s, y + 0.242, 0, 0.056, 0.47, D - 0.029, rose, F.Wood)
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 0.79
        if (rand() < 0.23) {
          const n = rand() < 0.48 ? 3 : 6
          for (let k = 0; k < n; k++) {
            const a = x + 0.179 * ((k % 3) - 1),
              b = y + 0.119 + Math.floor(k / 3) * 0.149
            g.rod([a, b, -0.18], [a, b, 0.25], 0.072, k % 2 ? sand : 0xceb586, F.Brocade, 8)
            g.rod([a, b, 0.25], [a, b, 0.288], 0.031, ebony, F.Wood, 6)
            g.rod([a, b, 0.142], [a, b, 0.187], 0.074, jade, F.Brocade, 8)
          }
        } else {
          const count = Math.floor(rand(2, 6))
          for (let k = 0; k < count; k++) {
            const col = colors[Math.floor(rand(0, colors.length))]
            const b = y + 0.082 + 0.079 * k,
              px = x + rand(-0.03, 0.03),
              w = rand(0.48, 0.647),
              z = rand(0.05, 0.087)
            g.box(px, b, z, w, 0.073, 0.407, col, F.Brocade)
            g.box(px, b, z + 0.204, w * 0.876, 0.045, 0.011, sand, F.Brocade)
            g.box(px + 0.04, b + 0.034, z + 0.209, w * 0.911, 0.013, 0.009, col, F.Brocade)
            if (k % 2 === 0) g.box(px - w * 0.27, b, z + 0.22, w * 0.076, 0.079, 0.018, 0xead6ad, F.Brocade)
          }
        }
      }
    }
  }
export const sideboard: Craft = (g) => {
  for (const s of [-1, 1])
    for (const k of [-1, 1]) {
      const x = s * 0.89,
        z = k * 0.29
      g.box(x, 0.479, z, 0.084, 0.91, 0.084, rose, F.Wood)
      g.box(x, 0.056, z, 0.124, 0.112, 0.124, ebony, F.Wood)
      g.box(x, 0.121, z, 0.118, 0.032, 0.118, brass, F.Gold)
      g.beam([x, 0.476, z], [x - s * 0.253, 0.84, z], 0.048, 0.074, rose, F.Wood)
    }
  for (const s of [-1, 1]) {
    g.box(0, 0.726, s * 0.29, 1.81, 0.084, 0.064, timber, F.Wood)
    g.box(0, 0.838, s * 0.29, 1.85, 0.059, 0.071, brass, F.Gold)
    g.box(s * 0.89, 0.274, 0, 0.073, 0.079, 0.59, rose, F.Wood)
    for (let j = 0; j < 5; j++) g.box((j - 2) * 0.21, 0.79, s * 0.29, 0.056, 0.134, 0.056, timber, F.Wood)
  }
  g.box(0, 0.921, 0, 2.14, 0.152, 0.84, rose, F.Wood)
  g.box(0, 0.955, 0, 2.16, 0.026, 0.862, brass, F.Gold)
  g.box(0, 0.998, 0, 2.01, 0.04, 0.76, cedar, F.Wood)
}
export const writingDesk: Craft = (g) => {
  sideboard(g)
  const y = 1.023
  manuscript(g, 0, y, 0.027, 0.935, 0.63)
  for (let i = 0; i < 3; i++)
    stitched(g, -0.773 + 0.018 * i, y + 0.09 * i, -0.108, 0.443, 0.382, i === 1 ? 0x284e6b : 0x355857)
  // An inkstone, brush cup and a bamboo brush laid across the edge.
  lathe(
    g,
    0.784,
    y,
    -0.21,
    ebony,
    F.Wood,
    [
      [0, 0.072],
      [0.23, 0.089],
      [0.245, 0.092, brass, F.Gold],
    ],
    12
  )
  for (let j = 0; j < 6; j++) {
    const a = (j * TAU) / 6
    const x = 0.784 + 0.096 * Math.sin(a),
      z = -0.21 + 0.078 * Math.cos(a),
      h = y + 0.44 + 0.031 * j
    const end: Point = [x, h, z]
    g.rod([0.784, y + 0.097, -0.21], end, 0.011, 0xd49c4f, F.Wood, 6)
    g.rod(end, [x, h + 0.097, z], 0.021, ink, F.Bark, 6, 0.002)
  }
  g.box(0.729, y + 0.031, 0.196, 0.281, 0.06, 0.175, 0x303432, F.Glaze)
  g.ball(0.73, y + 0.066, 0.198, 0.113, 0.015, 0.052, 0x11151a, F.Glaze, 12, 4)
  g.rod([0.416, y + 0.088, 0.014], [0.853, y + 0.093, 0.354], 0.012, cedar, F.Wood, 7)
}
export const stool: Craft = (g) => {
  lathe(
    g,
    0,
    0,
    0,
    0xbc8849,
    F.Brocade,
    [
      [0, 0.41],
      [0.046, 0.533],
      [0.146, 0.558],
      [0.235, 0.47],
      [0.248, 0.21],
    ],
    28
  )
  for (let i = 0; i < 8; i++)
    g.ring(0, 0.251 - i * 0.0063, 0, 0.19 + i * 0.043, 0.019, i === 7 ? 0x703421 : sand, F.Silk, 36)
  g.cylinder(0, 0.258, 0, 0.082, 0.024, red, F.Brocade, 12)
}
export const carpet: Craft = (g) => {
  artwork(g, 'carpet', [-2, 0.009, 0.817], [2, 0.009, 0.817], [2, 0.009, -0.817], [-2, 0.009, -0.817])
  for (const s of [-1, 1])
    for (let i = 0; i < 34; i++) {
      const z = i * 0.047 - 0.78
      g.box(2.049 * s, 0.007, z, 0.097, 0.012, 0.027, i % 3 ? buff : 0xb37e3e, F.Brocade)
    }
}
export const floorLantern: Craft = (g) => {
  lathe(
    g,
    0,
    0,
    0,
    ebony,
    F.Wood,
    [
      [0, 0.27],
      [0.089, 0.27],
      [0.16, 0.192, brass, F.Gold],
      [0.23, 0.162],
      [0.27, 0.132, brass, F.Gold],
      [0.64, 0.073],
      [1.08, 0.101],
      [1.21, 0.14, gold, F.Gold],
      [1.32, 0.294],
      [1.38, 0.331, brass, F.Gold],
      [1.45, 0.279],
      [1.57, 0.22, gold, F.Gold],
      [2.119, 0.22, 0xffaa4b, F.Light],
      [2.16, 0.26, red, F.Wood],
      [2.21, 0.33, brass, F.Gold],
      [2.37, 0.113, jade, F.Glaze],
      [2.51, 0.029, gold, F.Gold],
    ],
    8
  )
  for (let i = 0; i < 8; i++) {
    const x = 0.218 * Math.sin((i * TAU) / 8),
      z = 0.218 * Math.cos((i * TAU) / 8)
    g.rod([x, 1.46, z], [x, 2.17, z], 0.017, rose, F.Wood, 6)
    if (i % 2 === 1) {
      g.rod([x * 1.4, 1.41, z * 1.4], [x * 1.4, 1.14, z * 1.4], 0.012, gold, F.Gold, 5)
      g.rod([x * 1.4, 1.16, z * 1.4], [x * 1.4, 0.905, z * 1.4], 0.033, red, F.Silk, 6, 0.046)
    }
  }
  g.lamp(0, 1.79, 0, 1.37)
}
export const pendant: Craft = (g) => {
  g.cylinder(0, -0.41, 0, 0.021, 0.82, gold, F.Gold, 6)
  lathe(
    g,
    0,
    -2.06,
    0,
    0xfa8342,
    F.Light,
    [
      [0, 0.105],
      [0.071, 0.193, gold, F.Gold],
      [0.135, 0.216, rose, F.Wood],
      [0.281, 0.411],
      [0.49, 0.466],
      [0.749, 0.456],
      [0.99, 0.346],
      [1.14, 0.21],
      [1.214, 0.213, rose, F.Wood],
      [1.28, 0.123, gold, F.Gold],
    ],
    16
  )
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12
    const at = (r: number, h: number): Point => [r * Math.sin(a), -2.06 + h, r * Math.cos(a)]
    g.line(
      [at(0.217, 0.135), at(0.417, 0.281), at(0.47, 0.49), at(0.46, 0.75), at(0.353, 0.99), at(0.21, 1.14)],
      0.013,
      red,
      F.Wood,
      5
    )
  }
  g.cylinder(0, -2.13, 0, 0.059, 0.16, gold, F.Gold, 8, 0.027)
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4
    g.rod(
      [0, -2.17, 0],
      [0.072 * Math.cos(a), -2.64 - 0.036 * Math.sin(a), 0.072 * Math.sin(a)],
      0.013,
      0xc33d28,
      F.Silk,
      5,
      0.027
    )
  }
  g.lamp(0, -1.5, 0, 2.26)
}
export const vase =
  (flowers: boolean): Craft =>
  (g) => {
    lathe(
      g,
      0,
      0,
      0,
      porcelain,
      F.Porcelain,
      [
        [0, 0.119],
        [0.063, 0.14],
        [0.24, 0.235],
        [0.36, 0.26],
        [0.48, 0.238],
        [0.625, 0.107],
        [0.81, 0.09],
        [0.886, 0.131],
        [0.906, 0.155, lapis, F.Porcelain],
      ],
      20
    )
    for (const y of [0.096, 0.52, 0.716])
      g.cylinder(0, y, 0, y > 0.66 ? 0.106 : y > 0.38 ? 0.211 : 0.172, 0.033, lapis, F.Porcelain, 20)
    for (let i = 0; i < 12; i++) {
      const a = (TAU * i) / 12
      g.ball(0.244 * Math.sin(a), 0.35, 0.244 * Math.cos(a), 0.023, 0.078, 0.023, lapis, F.Porcelain, 6, 4)
    }
    if (!flowers) return
    const rand = rng(327)
    for (let n = 0; n < 6; n++) {
      const a = (n * TAU) / 6,
        r = rand(0.22, 0.71),
        h = rand(1.27, 2.01)
      const at = (t: number): Point => [Math.cos(a) * r * t, 0.73 + (h - 0.73) * t, Math.sin(a) * r * t]
      g.rod(at(0), at(1), 0.017, timber, F.Bark, 6, 0.006)
      for (let j = 0; j < 7; j++) {
        const [x, y, z] = at(0.45 + 0.086 * j)
        const u = rand(-0.16, 0.16),
          b = rand(0.018, 0.17),
          p: Point = [x + u, y + 0.106, z + b]
        g.rod([x, y, z], p, 0.009, ebony, F.Bark, 5, 0.003)
        if (j % 2 === 0) {
          const tint = n % 2 ? 0xeb7886 : 0xffd9c8
          const turn = a + j * 2.314
          for (let k = 0; k < 10; k++) {
            const t = (k * TAU) / 5 + turn + (k >= 5 ? 0.53 : 0)
            const r = k < 5 ? 0.089 : 0.054,
              depth = k < 5 ? 0.035 : 0.058
            const petal = (v: number, side: number, lift: number): Point => [
              p[0] + r * Math.cos(t) * v - side * 0.041 * Math.sin(t),
              p[1] + v * depth + lift,
              p[2] + r * Math.sin(t) * v + side * 0.041 * Math.cos(t),
            ]
            const c = shade(tint, rand(0.709, 1.226))
            const ridge = petal(0.641, 0, -0.004)
            for (const s of [-1, 1]) {
              g.poly(p, petal(0.53, s, 0.01), petal(0.862, s * 0.621, 0.016), ridge, c, F.Silk)
              g.poly(ridge, petal(0.862, s * 0.621, 0.016), petal(1, 0, 0.004), undefined, c, F.Silk)
            }
          }
          g.ball(p[0], p[1] + 0.033, p[2], 0.024, 0.026, 0.024, 0xffbd56, F.Silk, 6, 3)
        } else {
          const v = a + j * 2.4
          const end: Point = [p[0] + Math.cos(v) * 0.159, p[1] + 0.074, p[2] + Math.sin(v) * 0.159]
          const mid: Point = [(end[0] + p[0]) / 2, p[1] + 0.07, (end[2] + p[2]) / 2]
          for (const k of [-1, 1]) {
            const side: Point = [mid[0] + Math.sin(v) * k * 0.046, mid[1] - 0.034, mid[2] - Math.cos(v) * k * 0.046]
            g.poly(p, side, end, mid, shade(leaves, k > 0 ? 1.23 : 0.72), F.Silk)
          }
        }
      }
    }
  }
export const bench: Craft = (g) => {
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) g.box(1.06 * s, 0.273, 0.191 * k, 0.115, 0.53, 0.115, ebony, F.Wood)
    g.box(1.06 * s, 0.215, 0, 0.099, 0.12, 0.49, brass, F.Wood)
    g.box(0, 0.407, 0.199 * s, 2.18, 0.16, 0.092, rose, F.Wood)
    g.box(0, 0.452, 0.255 * s, 2.23, 0.033, 0.039, brass, F.Gold)
  }
  g.box(0, 0.558, 0, 2.54, 0.138, 0.61, cedar, F.Wood)
  g.box(0, 0.629, 0, 2.48, 0.024, 0.575, rose, F.Wood)
}
export const teaSet: Craft = (g) => {
  const first = g.size
  sideboard(g)
  // Tea is taken on floor cushions. Lower the underframe without flattening
  // the tray, porcelain rims or the clay handle.
  for (let i = first; i < g.size; i++) g.p[3 * i + 1] *= 0.56
  const service = g.size
  g.box(0, 1.047, 0, 1.26, 0.061, 0.588, ebony, F.Wood)
  for (let i = 0; i < 16; i++) g.box((i - 7.5) * 0.068, 1.082, 0, 0.044, 0.029, 0.48, cedar, F.Wood)
  lathe(
    g,
    -0.136,
    1.097,
    -0.04,
    0x8c4228,
    F.Porcelain,
    [
      [0, 0.104],
      [0.049, 0.17],
      [0.159, 0.211],
      [0.23, 0.178],
      [0.268, 0.124],
      [0.285, 0.141],
      [0.331, 0.036],
      [0.377, 0.045],
    ],
    18
  )
  hoop(g, [-0.359, 1.26, -0.048], 0.119, 0.024, 0x7a3421, F.Porcelain, 'xy', 14)
  g.line(
    [
      [0.018, 1.15, -0.041],
      [0.122, 1.23, -0.04],
      [0.166, 1.325, -0.038],
      [0.241, 1.362, -0.038],
    ],
    0.042,
    0x843622,
    F.Porcelain,
    8
  )
  for (let i = 0; i < 4; i++) {
    const x = i < 2 ? 0.426 : -0.533,
      z = i % 2 ? 0.137 : -0.125
    lathe(
      g,
      x,
      1.111,
      z,
      porcelain,
      F.Porcelain,
      [
        [0, 0.042],
        [0.038, 0.078],
        [0.107, 0.094],
        [0.116, 0.097, jade, F.Glaze],
      ],
      13
    )
    g.cylinder(x, 1.229, z, 0.086, 0.007, 0xb26726, F.Glaze, 14)
  }
  g.cylinder(0.828, 1.131, 0.02, 0.136, 0.232, lapis, F.Porcelain, 12, 0.12)
  g.cylinder(0.828, 1.277, 0.02, 0.13, 0.056, brass, F.Gold, 12)
  for (let i = service; i < g.size; i++) {
    g.p[3 * i + 1] = 0.57 + (g.p[3 * i + 1] - 1.018) * 0.86
    g.p[3 * i] *= 0.88
    g.p[3 * i + 2] *= 0.88
  }
}
