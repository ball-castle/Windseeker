import { Finish as F, shade, type Point } from './mesh'
import { gold, brass, ink, red, timber } from './stone'
import { rng, TAU, mix } from './math'
import {
  lathe,
  hoop,
  sideboard,
  jade,
  porcelain,
  buff,
  rose,
  dark,
  cedar,
  lapis,
  ebony,
  bronze,
  sand,
  type Craft,
} from './furniture'
import { painting } from './joinery'

const patina = 0x446c60

function trestle(g: Parameters<Craft>[0], top: number) {
  for (const s of [-1, 1]) {
    const x = 1.507 * s
    g.box(x, 0.146, 0, 0.61, 0.292, 1.414, ink, F.Marble)
    g.box(x, 0.31, 0, 0.49, 0.088, 1.253, brass, F.Gold)
    g.box(x, top * 0.5, 0, 0.31, top, 0.31, red, F.Wood)
    for (const y of [0.49, 0.71, top - 0.27, top - 0.5]) g.box(x, y, 0, 0.349, 0.082, 0.349, brass, F.Gold)
    for (const k of [-1, 1]) {
      g.beam([x, 0.292, 0.546 * k], [x, 1.29, 0], 0.132, 0.143, rose, F.Wood)
      g.beam([x, top - 0.767, 0.12 * k], [x - 0.571 * s, top - 0.158, 0.12 * k], 0.135, 0.127, timber, F.Wood)
    }
    g.cylinder(x, top + 0.219, 0, 0.154, 0.421, brass, F.Gold, 8, 0.083)
    g.ball(x, top + 0.463, 0, 0.129, 0.206, 0.128, gold, F.Gold, 8, 4)
  }
  g.box(0, top, 0, 3.962, 0.289, 0.329, rose, F.Wood)
  for (const s of [-1, 1]) {
    g.box(0, top + 0.12 * s, 0, 4.03, 0.04, 0.361, brass, F.Gold)
    g.box(s * 1.949, top, 0, 0.092, 0.318, 0.362, brass, F.Gold)
  }
  painting(g, 'cloud', 0, top, 0.171, 3.74, 0.213)
}
export const bell: Craft = (g) => {
  const H = 4.117
  trestle(g, H)
  hoop(g, [0, H - 0.357, 0], 0.263, 0.073, gold, F.Gold, 'xy', 23)
  for (const s of [-1, 1]) {
    hoop(g, [s * 0.237, H - 0.587, 0], 0.235, 0.063, brass, F.Gold, 'xy', 18)
    g.ball(s * 0.398, H - 0.615, 0, 0.143, 0.12, 0.136, brass, F.Gold)
  }
  lathe(
    g,
    0,
    1.051,
    0,
    0x82613a,
    F.Bronze,
    [
      [0, 1.107],
      [0.082, 1.136, brass, F.Gold],
      [0.183, 1.087],
      [0.55, 0.941, patina],
      [0.681, 0.909, brass],
      [1.69, 0.761],
      [1.88, 0.724, patina],
      [2.042, 0.615],
      [2.217, 0.461],
      [2.3, 0.237, gold, F.Gold],
    ],
    36
  )
  for (const [y, r] of [
    [1.166, 1.146],
    [1.326, 1.078],
    [1.581, 0.968],
    [1.763, 0.923],
    [2.239, 0.855],
    [2.743, 0.788],
    [2.852, 0.771],
    [3.047, 0.662],
  ]) {
    g.cylinder(0, y, 0, r, 0.036, brass, F.Gold, 32)
  }
  for (let i = 0; i < 30; i++) {
    const a = (i * TAU) / 30,
      c = Math.cos(a),
      s = Math.sin(a)
    for (let j = 0; j < 4; j++) {
      const h = 1.872 + j * 0.234,
        r = 0.911 - 0.038 * j
      g.ball(c * r, h, s * r, 0.051, 0.067, 0.051, j % 2 ? 0xb78443 : brass, F.Gold, 6, 4)
    }
    const seed: Point = [c * 1.047, 1.42, s * 1.047]
    g.ball(...seed, 0.066, 0.099, 0.067, brass, F.Gold, 7, 4)
    if (i % 5 === 0) {
      g.rod([c * 0.936, 1.745, s * 0.936], [c * 0.787, 2.741, s * 0.787], 0.022, gold, F.Gold, 6)
      g.ball(c * 0.852, 2.297, s * 0.852, 0.093, 0.137, 0.093, patina, F.Bronze, 8, 6)
    }
  }
  // A suspended wooden striker hangs just in front of the bell's lip.
  for (const s of [-1, 1]) {
    g.rod([0.689 * s, H + 0.041, 0], [0.689 * s, 1.47, 1.293], 0.025, 0xbba267, F.Bark, 7)
    g.rod([0.772 * s, 1.465, 1.293], [0.61 * s, 1.465, 1.293], 0.151, brass, F.Gold, 10)
  }
  g.rod([-1.18, 1.46, 1.293], [1.18, 1.46, 1.293], 0.133, cedar, F.Wood, 12)
}
export const drum: Craft = (g) => {
  const Y = 2.116
  trestle(g, 3.83)
  const band = (z: number, to: number, a: number, b: number, c: number, m: F = F.Wood) => {
    g.rod([0, Y, z], [0, Y, to], a, c, m, 36, b, true)
  }
  for (const s of [-1, 1]) {
    band(0, s * 0.37, 1.294, 1.251, 0x992722)
    band(s * 0.37, s * 0.73, 1.251, 1.131, 0x9d2824)
    band(s * 0.68, s * 0.739, 1.159, 1.15, brass, F.Gold)
    band(0.74 * s, 0.751 * s, 1.086, 1.086, 0xe4c38d, F.Brocade)
    for (const r of [0.21, 0.687, 0.77, 0.968, 1.031])
      hoop(g, [0, Y, s * 0.766], r, 0.014, 0x954134, F.Brocade, 'xy', 52)
    for (let j = 0; j < 44; j++) {
      const a = (j * TAU) / 44
      const x = Math.cos(a),
        y = Math.sin(a)
      g.ball(x * 1.109, Y + y * 1.109, s * 0.747, 0.046, 0.046, 0.035, gold, F.Gold, 6, 4)
      if (j % 2 === 0)
        g.rod([x * 1.283, Y + y * 1.283, 0], [x * 1.151, Y + y * 1.151, 0.667 * s], 0.023, rose, F.Wood, 6)
    }
  }
  for (let j = 0; j < 12; j++) {
    const a = (TAU * j) / 12
    const pt = (v: number, r: number): Point => [r * Math.cos(v), Y + r * Math.sin(v), 0.77]
    g.poly(pt(a, 0.16), pt(a + 0.09, 0.391), pt(a + 0.07, 0.624), pt(a - 0.217, 0.435), red, F.Silk)
  }
  for (const s of [-1, 1]) {
    g.rod([s * 0.48, 0.32, 1.062], [s * 0.75, 1.12, 1.14], 0.041, cedar, F.Wood, 8, 0.067)
    g.ball(s * 0.75, 1.12, 1.14, 0.113, 0.113, 0.113, red, F.Silk)
    g.box(s * 0.51, 0.257, 1.075, 0.286, 0.176, 0.294, ebony, F.Wood)
  }
}
export const materia: Craft = (g) => {
  const rand = rng(9663)
  g.box(0, 1.53, 0, 2.811, 2.87, 0.577, ebony, F.Wood)
  for (const y of [0.167, 2.933, 3.057]) {
    g.box(0, y, 0, 2.98, 0.131, 0.696, rose, F.Wood)
    g.box(0, y + 0.031, 0.349, 2.98, 0.026, 0.024, brass, F.Gold)
  }
  for (const s of [-1, 1]) {
    g.box(1.347 * s, 1.514, 0.296, 0.116, 3.024, 0.15, cedar, F.Wood)
    g.box(1.35 * s, 1.54, 0.373, 0.023, 2.764, 0.013, brass, F.Gold)
  }
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 8; j++) {
      const x = (i - 2.5) * 0.423,
        y = 0.409 + j * 0.326,
        z = rand(0.334, 0.362)
      g.box(x, y, z, 0.398, 0.306, 0.135, shade(cedar, rand(0.64, 1.1)), F.Wood)
      g.box(x, y, z + 0.07, 0.334, 0.228, 0.042, 0x63331e, F.Wood)
      g.box(x, y + 0.046, z + 0.096, 0.252, 0.09, 0.015, sand, F.Brocade)
      g.ball(x, y - 0.057, z + 0.115, 0.035, 0.028, 0.042, gold, F.Gold, 6, 3)
      const key = i + 6 * j,
        u = (1539 + 128 * (key % 4)) / 2048,
        v = 1 - (739 + (896 / 12) * Math.floor(key / 4)) / 2048
      const at = (k: number, t: number): Point => [x + k * 0.126, y + 0.046 + t * 0.058, z + 0.105]
      const start = g.uv.length
      g.poly(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), 0xffedcf, F.Mural)
      const U = u + 122 / 2048,
        V = v - 68 / 2048
      g.uv.splice(start, 8, u, V, U, V, U, v, u, v)
    }
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.507,
      y = 3.12
    lathe(
      g,
      x,
      y,
      0,
      i % 2 ? porcelain : 0x927243,
      F.Porcelain,
      [
        [0, 0.15],
        [0.083, 0.207],
        [0.29, 0.219],
        [0.399, 0.163],
        [0.44, 0.123, lapis],
        [0.48, 0.186, ink],
      ],
      12
    )
    g.box(x, y + 0.245, 0.218, 0.143, 0.162, 0.018, 0xe6c694, F.Brocade)
    g.box(x, y + 0.251, 0.232, 0.044, 0.118, 0.011, red, F.Wood)
  }
}
export const brazier: Craft = (g) => {
  for (let i = 0; i < 3; i++) {
    const a = (i * TAU) / 3,
      s = Math.sin(a),
      c = Math.cos(a)
    g.rod([s * 0.615, 0.083, c * 0.615], [s * 0.45, 0.736, c * 0.45], 0.123, patina, F.Bronze, 9, 0.19)
    g.ball(s * 0.615, 0.093, c * 0.615, 0.18, 0.079, 0.177, brass, F.Gold, 10, 5)
  }
  lathe(
    g,
    0,
    0,
    0,
    0x597969,
    F.Bronze,
    [
      [0.347, 0.31],
      [0.49, 0.61],
      [0.71, 0.803],
      [1.126, 0.972],
      [1.415, 0.897],
      [1.57, 0.68],
      [1.621, 0.805, brass, F.Gold],
      [1.78, 0.729],
      [1.801, 0.754, gold, F.Gold],
      [1.869, 0.734],
      [2.061, 0.469],
      [2.17, 0.217],
      [2.352, 0.124, brass, F.Gold],
    ],
    28
  )
  for (const [y, r] of [
    [0.615, 0.773],
    [0.902, 0.93],
    [1.27, 0.962],
    [1.453, 0.864],
    [1.799, 0.803],
    [2.05, 0.521],
  ])
    g.cylinder(0, y, 0, r, 0.051, brass, F.Gold, 32)
  for (const s of [-1, 1]) {
    hoop(g, [0.93 * s, 1.411, 0], 0.32, 0.078, bronze, F.Bronze, 'xy', 18)
    g.ball(s * 1.05, 1.744, 0, 0.16, 0.101, 0.105, brass, F.Gold, 9, 5)
  }
  for (let i = 0; i < 24; i++) {
    const a = (i * TAU) / 24
    const x = Math.sin(a),
      z = Math.cos(a)
    g.ball(0.637 * x, 1.942, 0.637 * z, 0.037, 0.074, 0.037, 0xff9342, F.Light, 5, 3)
    g.ball(0.961 * x, 1.104, 0.961 * z, 0.061, 0.109, 0.061, i % 2 ? brass : dark, F.Bronze, 7, 4)
  }
  g.cylinder(0, 2.337, 0, 0.206, 0.151, brass, F.Gold, 16, 0.211)
  g.cylinder(0, 2.42, 0, 0.143, 0.036, 0xff9f2d, F.Light, 16)
  g.lamp(0, 2.421, 0, 0.69)
}
export const zither: Craft = (g) => {
  sideboard(g)
  const pts = [
    [-0.968, 0.154],
    [-0.866, 0.161],
    [-0.791, 0.197],
    [-0.462, 0.208],
    [-0.404, 0.191],
    [-0.319, 0.185],
    [-0.216, 0.217],
    [0.527, 0.219],
    [0.651, 0.196],
    [0.807, 0.241],
    [0.98, 0.252],
  ]
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, w] = pts[i],
      [b, v] = pts[i + 1]
    const low = 1.074,
      top = 1.164
    for (const s of [-1, 1]) {
      g.poly([a, low, w * s], [b, low, v * s], [b, top, v * s], [a, top, w * s], 0x562823, F.Wood)
      g.poly([a, top, w * s], [b, top, v * s], [b, top + 0.022, 0], [a, top + 0.022, 0], 0x382123, F.Glaze)
    }
  }
  for (const s of [-1, 1]) {
    g.box(s * 0.887, 1.088, 0, 0.181, 0.117, 0.292, ebony, F.Wood)
    g.box(s * 0.89, 1.174, 0, 0.063, 0.1, 0.326, gold, F.Gold)
    g.box(s * 0.835, 1.052, 0, 0.144, 0.064, 0.296, 0x76322e, F.Brocade)
  }
  for (let i = 0; i < 7; i++) {
    const z = 0.038 * (i - 3)
    g.rod([-0.914, 1.202, z * 0.81], [0.935, 1.222, z], 0.0037, buff, F.Silk, 5)
    g.ball(0.945, 1.203, z, 0.014, 0.02, 0.012, gold, F.Gold, 6, 4)
  }
  for (let i = 0; i < 13; i++) g.ball((i - 6) * 0.121, 1.181, -0.148, 0.014, 0.011, 0.014, buff, F.Glaze, 6, 3)
}
export const starGlobe: Craft = (g) => {
  lathe(
    g,
    0,
    0,
    0,
    jade,
    F.Glaze,
    [
      [0, 0.949],
      [0.18, 0.941],
      [0.216, 0.824, brass, F.Gold],
      [0.34, 0.751],
      [0.54, 0.39],
      [0.961, 0.214],
      [1.147, 0.343, brass, F.Gold],
    ],
    16
  )
  const Y = 2.562
  const rand = rng(12832)
  g.ball(0, Y, 0, 0.52, 0.52, 0.52, 0x67d3da, F.Light, 24, 16)
  for (let j = 0; j < 5; j++) {
    const r = 1.589 - j * 0.209
    const at = (a: number, s = 0): Point => {
      const p = Math.cos(a) * (r + s),
        q = Math.sin(a) * (r + s)
      const az = j * 1.1
      return [
        p * Math.cos(az) + q * Math.sin(az) * Math.cos(j * 0.54),
        Y + q * Math.sin(j * 0.54),
        -p * Math.sin(az) + q * Math.cos(az) * Math.cos(j * 0.54),
      ]
    }
    for (let i = 0; i < 56; i++) {
      const a = (i * TAU) / 56,
        b = ((i + 1) * TAU) / 56
      g.rod(at(a), at(b), j === 0 ? 0.067 : 0.032, j % 2 ? gold : brass, F.Gold, 7, undefined, false)
      if (i % 7 === 0) g.ball(...at(a), 0.081, 0.081, 0.081, j % 2 ? 0x63d4ce : 0xffce79, F.Light, 8, 4)
      g.rod(at(a), at(a, i % 4 === 0 ? 0.139 : 0.077), 0.014, gold, F.Gold, 5, 0.01, false)
    }
  }
  for (let i = 0; i < 4; i++) {
    const a = (i * TAU) / 4,
      s = Math.sin(a),
      c = Math.cos(a)
    g.rod([s * 0.604, 0.29, c * 0.604], [s * 1.38, Y, c * 1.38], 0.071, patina, F.Bronze, 7, 0.039)
    g.cylinder(s * 1.154, Y - 0.59, c * 1.154, 0.106, 0.14, gold, F.Gold, 8, 0.072)
  }
  for (let j = 0; j < 73; j++) {
    const a = rand(0, TAU),
      r = rand(0.54, 1.43)
    g.ball(
      Math.cos(a) * r,
      Y + rand(-1.16, 1.19),
      Math.sin(a) * r,
      0.026,
      0.025,
      0.026,
      j % 2 ? 0xffb964 : 0xc4fbf5,
      F.Light,
      6,
      3
    )
  }
}
export const altarTable: Craft = (g) => {
  sideboard(g)
  for (let i = 0; i < 5; i++) {
    const x = mix(-0.841, 0.841, i / 4),
      h = i % 2 ? 0.331 : 0.207
    lathe(
      g,
      x,
      1.023,
      0,
      brass,
      F.Gold,
      [
        [0, 0.136],
        [0.04, 0.112],
        [0.186, 0.031],
        [0.22, 0.119],
        [0.25, 0.128],
      ],
      12
    )
    g.cylinder(x, 1.272 + h / 2, 0, 0.059, h, red, F.Wood, 10)
    g.ball(x, 1.335 + h, 0, 0.035, 0.074, 0.035, 0xffcc6b, F.Light, 8, 5)
  }
  g.lamp(0, 1.66, 0, 1.46)
}
