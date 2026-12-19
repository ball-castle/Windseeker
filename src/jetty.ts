import { type Layout, type Road } from './layout'
import { Finish as F, Sculpt, type Point, shade } from './mesh'
import { mix, rng, TAU } from './math'
import type { Painter } from './renderer'
import type { Space } from './space'
import { brass, red, ink, lantern, fence, gold } from './stone'

const wood = 0x8f5931,
  rail = 0x60351f,
  board = 0x995f36,
  stain = 0x522c21
const rope = 0xb38c52,
  silk = 0xac4624,
  cane = 0xc69e5b,
  blue = 0x254554
function jetty(g: Sculpt, r: Road, space: Space) {
  const rand = rng(r.len * 76)
  const n = Math.ceil(r.len / 0.298),
    gang = r.len < 6
  for (let j = 0; j < n; j++) {
    const t = (j + 0.5) / n
    const a = r.at(t, -r.w * 0.5),
      b = r.at(t, r.w * 0.5)
    a[1] -= 0.081
    b[1] -= 0.081
    g.beam(a, b, r.len / n - 0.012, 0.162, shade(board, rand(0.8, 1.23)), F.Wood)
    for (const s of [-1, 1]) {
      const [x, y, z] = r.at(t, s * (r.w * 0.5 - 0.19))
      g.cylinder(x, y + 0.006, z, 0.019, 0.017, ink, F.Bronze, 6)
    }
  }
  for (const s of [-1, 1]) {
    const offset = s * (r.w * 0.5 - 0.22)
    const a = r.at(0, offset),
      b = r.at(1, offset)
    a[1] -= 0.244
    b[1] -= 0.244
    g.beam(a, b, 0.18, 0.164, rail, F.Wood)
    if (gang) continue
    for (let j = 0; j <= 5; j++) {
      const [x, y, z] = r.at(j / 5, s * (r.w * 0.5 + 0.026))
      g.cylinder(x, 3.56, z, 0.139, 4.18, rail, F.Wood, 12, 0.124)
      g.cylinder(x, y + 0.722, z, 0.148, 0.037, cane, F.Wood, 12)
      for (let k = 0; k < 5; k++) g.cylinder(x, y + 0.363 + k * 0.039, z, 0.155, 0.033, rope, F.Wood, 12)
      space.pole(x, z, 0.164, 1.4, y + 0.77)
      if (j === 0 || j === 5 || (j === 2 && s < 0)) {
        lantern(g, x, y + 0.74, z, 0.73, false)
        g.cylinder(x, y + 0.743, z, 0.25, 0.048, brass, F.Gold, 10)
      }
      if (j > 0 && !(j === 4 && s > 0)) {
        const pts: Point[] = []
        for (let m = 0; m < 13; m++) {
          const t = m / 12,
            q = r.at((j - 1 + t) / 5, s * (r.w * 0.5 + 0.026))
          q[1] += 0.43 - 0.29 * (1 - (t * 2 - 1) ** 2)
          pts.push(q)
        }
        g.line(pts, 0.021, rope, F.Wood, 6)
      }
    }
  }
}

function longboat(g: Sculpt) {
  const planks = 25
  // Bent strakes form an enclosed hull with upturned bow and stern.
  function skin(t: number, v: number, side: number): Point {
    const s = Math.abs(t * 2 - 1)
    const width = (1.23 - 0.2 * s * s - 0.57 * s ** 6) * (0.64 + 0.36 * v)
    const y = -0.44 + 1.13 * v + 0.96 * s ** 4 * (0.47 + 0.53 * v)
    return [width * side, y, (t - 0.5) * 8.31]
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < planks; j++) {
      const a = j / planks,
        b = (j + 1) / planks
      for (let k = 0; k < 5; k++) {
        const v = k / 5,
          w = (k + 1) / 5
        const c = k === 0 ? ink : k === 4 ? red : k % 2 ? wood : rail
        g.poly(skin(a, v, s), skin(a, w, s), skin(b, w, s), skin(b, v, s), c, F.Wood)
      }
      g.beam(skin(a, 1, s), skin(b, 1, s), 0.124, 0.132, rail, F.Wood)
      g.beam(skin(a, 1.063, s), skin(b, 1.063, s), 0.138, 0.044, gold, F.Gold)
      g.beam(skin(a, 0.75, s), skin(b, 0.75, s), 0.041, 0.042, brass, F.Gold)
      if (a > 0.12 && b < 0.88) {
        const p = skin((a + b) / 2, 1, 1),
          d = (b - a) * 8.31
        if (s === 1) g.box(0, 0.607, p[2], 2 * p[0], 0.113, d - 0.013, j % 3 ? board : wood, F.Wood)
      }
      if (j < 5 || j >= planks - 5)
        g.poly(skin(a, 0.914, s), skin(b, 0.914, s), skin(b, 0.914, -s), skin(a, 0.914, -s), wood, F.Wood)
    }
    const t = s > 0 ? 1 : 0
    g.poly(skin(t, 0, -1), skin(t, 0, 1), skin(t, 1, 1), skin(t, 1, -1), stain, F.Wood)
    g.beam(skin(t, 1, -1), skin(t, 1, 1), 0.131, 0.132, brass, F.Gold)
    g.beam([s * 1.03, 0.73, -2.09], [s * 1.03, 0.73, 1.91], 0.27, 0.152, red, F.Wood)
    for (const k of [-1, 1]) {
      const z = k * 1.78 - 0.19
      g.box(s * 1.037, 1.759, z, 0.123, 2.08, 0.128, rail, F.Wood)
      g.box(s * 1.037, 1.034, z, 0.164, 0.171, 0.163, brass, F.Gold)
      g.box(s * 1.037, 2.18, z, 0.182, 0.097, 0.177, gold, F.Gold)
      g.rod([s * 0.878, 2.78, z], [s * 0.878, 1.94, z], 0.017, brass, F.Bronze, 6)
      g.ball(s * 0.878, 1.9, z, 0.139, 0.21, 0.139, 0xf86527, F.Light, 12, 6)
      g.lamp(s * 0.878, 1.9, z, 0.62)
      g.cylinder(s * 0.878, 1.71, z, 0.069, 0.04, gold, F.Gold, 8)
      g.cylinder(s * 0.878, 1.619, z, 0.033, 0.164, silk, F.Silk, 7, 0.019)
    }
    g.box(s * 1.042, 1.097, -0.21, 0.098, 0.53, 3.28, wood, F.Wood)
    g.box(s * 1.042, 1.379, -0.21, 0.131, 0.06, 3.41, brass, F.Gold)
    g.box(s * 1.046, 2.721, -0.19, 0.138, 0.177, 3.79, rail, F.Wood)
    for (let i = 0; i < 11; i++) g.box(s * 1.046, 2.027, -1.64 + i * 0.292, 0.071, 1.326, 0.049, rail, F.Wood)
  }
  // A curved, bamboo-ribbed awning. The roof's arc matches the landing surface.
  const arch = (i: number, z: number, dy = 0): Point => {
    const a = (i * Math.PI) / 22
    return [Math.cos(a) * 1.21, 2.68 + Math.sin(a) * 0.83 + dy, z]
  }
  for (let j = 0; j < 11; j++) {
    const z = -2.18 + j * 0.396
    for (let i = 0; i < 22; i++) {
      if (j !== 10)
        g.poly(
          arch(i, z),
          arch(i + 1, z),
          arch(i + 1, z + 0.396),
          arch(i, z + 0.396),
          j % 2 ? blue : 0x314e52,
          F.Glaze
        )
      g.rod(
        arch(i, z, 0.017),
        arch(i + 1, z, 0.017),
        j === 10 || j === 0 ? 0.044 : 0.025,
        j === 10 || j === 0 ? gold : cane,
        F.Wood,
        6,
        undefined,
        false
      )
    }
  }
  for (const s of [-1, 1]) {
    g.box(s * 1.202, 2.648, -0.199, 0.064, 0.105, 4.03, brass, F.Gold)
    g.box(s * 1.202, 2.569, -0.199, 0.062, 0.083, 4.01, red, F.Wood)
    g.box(0, 2.89, s * 1.8 - 0.19, 2.24, 0.128, 0.134, rail, F.Wood)
  }
  // A mooring rope, oar and a red hull knot.
  g.rod([1.09, 0.87, 1.46], [2.38, 0.12, 4.3], 0.044, cane, F.Wood, 8)
  g.beam([2.3, 0.16, 4.16], [2.66, -0.18, 4.97], 0.228, 0.066, wood, F.Wood)
  g.rod([-0.4, 1.16, -3.81], [-0.4, 2.52, -3.81], 0.06, rail, F.Wood, 8)
  lantern(g, -0.4, 2.46, -3.81, 0.47, false)
  g.cylinder(-0.4, 1.56, -3.81, 0.095, 0.23, silk, F.Silk, 10)
}

export function lakeside(painter: Painter, plan: Layout, space: Space) {
  const g = new Sculpt()
  for (const r of plan.roads) if (r.type === 'pier') jetty(g, r, space)
  for (const s of [-1, 1]) {
    const x = 188.07 + 1.038 * s
    space.box(x, 134.02, 0.162, 3.49, 4.67, 6.79)
    fence(g, [256.97, 9, 96 + 5.96 * s], [269.03, 9, 96 + 5.96 * s], 0.96, 3.24)
    space.box(263, 96 + 5.96 * s, 12.06, 0.18, 9, 9.81, false)
    for (const k of [-1, 1]) {
      const px = 263 + 6.02 * k
      fence(g, [px, 9, 96 + 5.86 * s], [px, 9, 96 + 2.19 * s], 0.96, 2.1)
      space.box(px, 96 + 4.026 * s, 0.18, 3.69, 9, 9.81, false)
      lantern(g, px, 9, 96 + s * 5.96, 1.08)
    }
    lantern(g, 246.42, 5.23, 96 + s * 1.99, 0.886)
    fence(g, [246.24, 5.23, 96 + s * 2.25], [250.46, 5.23, 96 + s * 2.25], 0.92, 2.1)
  }
  const ropePath: Point[] = []
  for (let i = 0; i < 11; i++) {
    const t = i / 10
    ropePath.push([
      mix(185.64, 187.65, t),
      mix(5.31, 5.48, t) - 0.47 * Math.sin(t * TAU * 0.5),
      mix(131, 130.49, t),
    ])
  }
  g.line(ropePath, 0.022, rope, F.Wood, 7)
  g.build(painter.scene, painter.surface, '听泉水榭 · 碧荷埠')
  const vessel = new Sculpt()
  longboat(vessel)
  const boat = vessel.build(painter.scene, painter.surface, '乌篷船')
  boat.position.set(188.07, 4, 134.23)
  return (time: number) => {
    boat.position.set(188.07, 4 + 0.026 * Math.sin(time * 1.87), 134.23)
    boat.rotation.x = 0.008 * Math.sin(time * 1.52)
    boat.rotation.z = 0.016 * Math.sin(time * 2.14)
  }
}
