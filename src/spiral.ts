import type { Hall } from './layout'
import type { Room } from './chambers'
import type { Space } from './space'
import { TOWER_TAPER } from './scale'
import { clamp, mix, TAU } from './math'
import { Finish as F, type Point, type Sculpt } from './mesh'

export const start = 1.159,
  landing = 0.796,
  span = TAU - landing
export function stairPlan(h: Hall) {
  const last = TOWER_TAPER ** (h.tiers - 1)
  const outer = Math.min(5.24, last * Math.min(h.d * 0.424 * 0.79, h.w * 0.447 * 0.813) - 1.37)
  const inner = clamp(outer * 0.349, 1.07, 1.96)
  return { inner, outer, axis: (inner + outer) * 0.5, width: outer - inner }
}
export type StairPlan = ReturnType<typeof stairPlan>
export function polar(angle: number, r: number, y: number): Point {
  return [-r * Math.sin(angle), y, r * Math.cos(angle)]
}
export function angle(x: number, z: number) {
  return (Math.atan2(-x, z) - start + TAU) % TAU
}

// The model and collision use the same supports. Leave both passageways clear.
function* pillars(outer: number, rise: number) {
  for (let j = 0; j < 10; j++) {
    const t = (j + 0.31) / 10,
      a = start + span * t
    if (Math.abs(Math.sin(a)) < 0.42) continue
    const [x, , z] = polar(a, outer - 0.127, 0)
    yield { x, z, height: rise * t - 0.121, a }
  }
}

// The circular gallery and the sloping surface are a single continuous
// walk. At the angular seam the next storey starts at exactly this height.
export function stairContacts(space: Space, r: Room, upper: Room) {
  const { outer, inner } = r.stair!
  const { h, floor } = r
  const top = (x: number, z: number) => {
    x -= h.x
    z -= h.z
    const d = x * x + z * z
    if (d < inner * inner || d > outer * outer) return -Infinity
    const phase = angle(x, z)
    return mix(floor, upper.floor, Math.min(1, phase / span))
  }
  space.deck(h.x, h.z, 2 * outer + 0.016, 2 * outer + 0.016, top, 'wood', (x, z) => {
    const y = top(x, z)
    return Number.isFinite(y) ? y - 0.216 : Infinity
  })
  // A short flat landing in the sector immediately before the ascent.
  // Low posts bound both sides and leave the outer landing open.
  const n = Math.ceil((TAU * outer) / 0.324)
  for (let k = 0; k < n; k++) {
    const a = (k / n) * TAU
    const y = mix(floor, upper.floor, Math.min(1, a / span))
    for (const radius of [inner, outer]) {
      if (radius === outer && a > span - 0.019) continue
      const [x, , z] = polar(a + start, radius, y)
      space.pole(h.x + x, h.z + z, 0.073, y - 0.227, y + 0.939, false)
    }
  }
  // Keep the edge of each circular floor guarded above the flight below.
  for (let j = 0; j < n; j++) {
    const a = (j / n) * TAU
    if (a > span) break
    const [x, , z] = polar(a + start, outer + 0.033, upper.floor)
    space.pole(h.x + x, h.z + z, 0.057, upper.floor - 0.086, upper.floor + 0.918, false)
  }
  for (const { x, z, height } of pillars(outer, upper.floor - floor)) {
    space.pole(h.x + x, h.z + z, 0.13, floor, floor + height, true)
  }
}
const warm = 0x875039,
  dark = 0x492d24,
  red = 0x722f21,
  gold = 0xbb8d51,
  ink = 0x28433e
function spindle(g: Sculpt, a: number, r: number, y: number, big: boolean) {
  const [x, , z] = polar(a, r, y)
  const w = big ? 0.092 : 0.041
  g.cylinder(x, y + 0.432, z, w, 1.046, big ? red : dark, F.Wood, big ? 8 : 5, w * 0.86, false)
  if (!big) return
  g.cylinder(x, y + 0.072, z, w * 1.39, 0.189, ink, F.Glaze, 8)
  for (const h of [0.192, 0.831, 0.961]) g.cylinder(x, y + h, z, w * 1.135, 0.047, gold, F.Bronze, 8)
  g.ball(x, y + 1.064, z, w * 0.93, 0.119, w * 0.93, gold, F.Gold, 7, 4)
}
function rail(g: Sculpt, r: number, a: number, b: number, y: number, v: number, heavy = false, knot = false) {
  const beam = (dy: number, w: number, h: number, color: number, m: F) =>
    g.beam(polar(a, r, y + dy), polar(b, r, v + dy), w, h, color, m)
  beam(0.912, 0.133, 0.121, red, F.Wood)
  beam(0.982, 0.109, 0.026, gold, F.Bronze)
  beam(0.182, 0.087, 0.086, ink, F.Wood)
  spindle(g, a, r, y, heavy)
  if (!knot || (b - a) * r < 0.225) return
  // Brass lozenges set into the rails follow the pitch of the flight.
  const p = (t: number, offset: number) => polar(mix(a, b, t), r, mix(y, v, t) + offset)
  const corners = [p(0, 0.529), p(0.5, 0.809), p(1, 0.529), p(0.5, 0.237)]
  for (let j = 0; j < 4; j++) g.beam(corners[j], corners[(j + 1) % 4], 0.038, 0.032, gold, F.Bronze)
  const [x, mid, z] = p(0.5, 0.529)
  g.rod(corners[1], corners[3], 0.021, ink, F.Wood, 5, 0.021, false)
  g.ball(x, mid, z, 0.054, 0.096, 0.054, gold, F.Gold, 6, 3)
}
function lamp(g: Sculpt, a: number, r: number, y: number) {
  const [x, , z] = polar(a, r, y)
  g.cylinder(x, y + 1.113, z, 0.179, 0.12, ink, F.Glaze, 8)
  g.cylinder(x, y + 1.295, z, 0.141, 0.279, 0xffb353, F.Light, 8)
  g.cylinder(x, y + 1.483, z, 0.206, 0.145, gold, F.Bronze, 8, 0.078)
  g.ball(x, y + 1.589, z, 0.059, 0.078, 0.059, gold, F.Gold, 7, 4)
  for (const s of [-1, 1])
    for (const t of [-1, 1]) g.box(x + 0.095 * s, y + 1.292, z + 0.095 * t, 0.025, 0.271, 0.025, dark, F.Wood)
  g.lamp(x, y + 1.3, z, 0.884)
}
export function buildStairs(g: Sculpt, r: Room, upper?: Room) {
  const { inner, outer } = r.stair!
  if (r.i) {
    const n = Math.ceil((span * outer) / 0.293)
    for (let j = 0; j < n; j++) {
      const a = start + (span * j) / n,
        b = start + (span * (j + 1)) / n
      rail(g, outer + 0.033, a, b, r.floor, r.floor, j % 8 === 0, j % 4 === 1)
    }
    spindle(g, start + span, outer + 0.033, r.floor, true)
  }
  if (!upper) return
  const rise = upper.floor - r.floor
  const steps = Math.max(Math.ceil(rise / 0.157), Math.ceil((span * outer) / 0.357))
  function tread(a: number, b: number, y: number, base: number, c: number) {
    const p = (theta: number, k: number, v: number) => polar(theta, k, v)
    const face = (lo: number, hi: number, h: number, col: number, m: F) => {
      g.poly(p(a, lo, h), p(b, lo, h), p(b, hi, h), p(a, hi, h), col, m)
    }
    face(inner, outer, y, c, F.Floorboard)
    face(inner + 0.27, inner + 0.308, y + 0.006, gold, F.Bronze)
    face(outer - 0.324, outer - 0.282, y + 0.006, gold, F.Bronze)
    face(outer - 0.275, outer - 0.118, y + 0.005, ink, F.Wood)
    const mid = (a + b) / 2
    const diamond = (half: number, angle: number, dy: number, tint: number) => {
      const r = outer - 0.196
      g.poly(
        p(mid, r - half, dy),
        p(mid + angle, r, dy),
        p(mid, r + half, dy),
        p(mid - angle, r, dy),
        tint,
        F.Bronze
      )
    }
    diamond(0.064, (b - a) * 0.37, y + 0.009, gold)
    diamond(0.036, (b - a) * 0.21, y + 0.012, ink)
    face(inner, outer, base, dark, F.Wood)
    for (const t of [a, b]) {
      g.poly(p(t, inner, y), p(t, outer, y), p(t, outer, base), p(t, inner, base), dark, F.Wood)
    }
    for (const k of [inner, outer]) g.poly(p(a, k, y), p(b, k, y), p(b, k, base), p(a, k, base), red, F.Wood)
    g.beam(p(a, inner, y - 0.019), p(a, outer, y - 0.019), 0.035, 0.035, gold, F.Bronze)
  }
  for (let j = 0; j < steps; j++) {
    const a = start + (span * j) / steps,
      b = start + (span * (j + 1)) / steps
    const y = r.floor + (rise * j) / steps,
      v = r.floor + (rise * (j + 1)) / steps
    tread(a, b, (y + v) * 0.5, y - 0.21, j % 4 ? warm : 0x79442b)
    for (const k of [inner, outer]) {
      g.beam(polar(a, k, y - 0.156), polar(b, k, v - 0.156), 0.166, 0.262, ink, F.Wood)
      g.beam(polar(a, k, y - 0.264), polar(b, k, v - 0.264), 0.179, 0.038, gold, F.Bronze)
      if (k === outer || j % 2 === 0) {
        const t = k === outer ? 1 : Math.min(2, steps - j)
        rail(g, k, a, a + (b - a) * t, y, y + (v - y) * t, j % 12 === 0, k === outer ? j % 3 === 1 : j % 6 === 2)
      }
    }
    if (j % 24 === 0) lamp(g, a, inner, y)
  }
  const N = 14
  for (let j = 0; j < N; j++) {
    const a = start + span + (landing * j) / N,
      b = a + landing / N
    tread(a, b, upper.floor, upper.floor - 0.219, warm)
    if (j % 2 === 0) rail(g, inner, a, a + (2 * landing) / N, upper.floor, upper.floor, j === 0)
  }
  // The carved outer posts support the stair from below.
  for (const { x, z, height, a } of pillars(outer, rise)) {
    g.cylinder(x, r.floor + height * 0.5, z, 0.128, height, red, F.Wood, 9, 0.113)
    g.cylinder(x, r.floor + 0.113, z, 0.222, 0.226, ink, F.Marble, 8, 0.173)
    g.cylinder(x, r.floor + height - 0.146, z, 0.177, 0.126, gold, F.Bronze, 8, 0.202)
    if (height < 1.04) continue
    g.cylinder(x, r.floor + 0.267, z, 0.176, 0.068, gold, F.Bronze, 8, 0.143)
    g.cylinder(x, r.floor + height - 0.264, z, 0.148, 0.108, ink, F.Glaze, 8, 0.174)
    const y = r.floor + height
    const shoulder = polar(a, outer - 0.784, y - 0.136)
    g.beam([x, y - 0.136, z], shoulder, 0.178, 0.158, red, F.Wood)
    g.beam([x, y - 0.748, z], shoulder, 0.104, 0.114, ink, F.Wood)
    g.beam([x, y - 0.612, z], shoulder, 0.131, 0.029, gold, F.Bronze)
  }
}
