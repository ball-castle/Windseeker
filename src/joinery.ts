import { Finish as F, type Sculpt, type Point } from './mesh'
import { ink, gold, brass, red, timber } from './stone'
import { TAU, mix } from './math'
import type { Room } from './chambers'
import type { StairPlan } from './spiral'

export const motifs = {
  lotus: [0, 0, 1024, 128],
  cloud: [1024, 0, 1024, 128],
  landscape: [0, 128, 1024, 608],
  stars: [1024, 128, 1024, 608],
  bamboo: [0, 736, 384, 896],
  poem: [384, 736, 384, 896],
  plum: [768, 736, 384, 896],
  herbs: [1152, 736, 384, 896],
  silk: [1536, 736, 512, 896],
  carpet: [0, 1632, 1024, 416],
  seal: [1024, 1632, 512, 416],
  fret: [1536, 1632, 512, 416],
} as const
export type Motif = keyof typeof motifs
const lacquer = 0x692a1b,
  vermilion = 0x973623,
  ebony = 0x34251e,
  teal = 0x235752

// Points are lower left, lower right, upper right, upper left when viewed
// from inside the room. Insets keep neighbouring images out of the mip chain.
export function artwork(g: Sculpt, id: Motif, a: Point, b: Point, c: Point, d: Point, tint = 0xffffff) {
  const [x, y, w, h] = motifs[id]
  const u = (x + 3) / 2048,
    v = 1 - (y + h - 3) / 2048,
    U = (x + w - 3) / 2048,
    V = 1 - (y + 3) / 2048
  const k = g.size
  g.poly(a, b, c, d, tint, F.Mural)
  const i = k * 2
  g.uv[i] = g.uv[i + 6] = u
  g.uv[i + 2] = g.uv[i + 4] = U
  g.uv[i + 1] = g.uv[i + 3] = v
  g.uv[i + 5] = g.uv[i + 7] = V
}
export function painting(g: Sculpt, id: Motif, x: number, y: number, z: number, w: number, h: number, side = 1) {
  const a = x - w * 0.5 * side,
    b = x + w * 0.5 * side
  artwork(g, id, [a, y - h / 2, z], [b, y - h / 2, z], [b, y + h / 2, z], [a, y + h / 2, z])
}
export function slabWithWell(
  g: Sculpt,
  y: number,
  a: number,
  b: number,
  d: number,
  r: number,
  c: number,
  m: F,
  stair?: StairPlan | null
) {
  if (stair) {
    const R = stair.outer
    const n = 72
    const point = (i: number, k: number, dy: number): Point => {
      const u = (i * TAU) / n,
        s = Math.sin(u),
        t = Math.cos(u)
      const rad = k ? R / Math.max(Math.abs(s), Math.abs(t)) : R
      return [s * rad, y + dy * d * 0.5, t * rad]
    }
    for (let i = 0; i < n; i++) {
      const pt = (j: number, k: number, h: number) => point(i + j, k, h)
      for (const sign of [-1, 1]) {
        const k = g.size
        for (const [da, dr] of [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ])
          g.vert(...pt(da, dr, sign), 0, sign, 0, c, m)
        g.face(k, k + 1, k + 2, k + 3)
      }
      g.poly(pt(0, 0, -1), pt(1, 0, -1), pt(1, 0, 1), pt(0, 0, 1), teal, F.Wood)
      g.beam(pt(0, 0, 1), pt(1, 0, 1), 0.061, 0.043, brass, F.Gold)
      g.beam(pt(0, 0, -1), pt(1, 0, -1), 0.081, 0.076, brass, F.Gold)
    }
  }
  for (const s of [-1, 1]) {
    g.box(s * (a + r) * 0.5, y, 0, a - r, d, 2 * b, c, m)
    g.box(0, y, s * (b + r) * 0.5, 2 * r, d, b - r, c, m)
  }
}
function door(c: Sculpt, x: number, b: number, y: number, H: number, s: number) {
  // The panels fold outwards. The pivot, projecting studs and handle ring are
  // modelled on the moving edge, so the joinery is visible from both sides.
  const w = Math.min(x * 0.94, 1.74)
  const pt = (u: number, v: number, d = 0): Point => [
    s * (x + 0.32 * u * w - d * 0.948),
    y + v,
    b + 0.948 * u * w + d * 0.32,
  ]
  const cross = (u: number, v: number, l: number, d: number, r: number, h: number, color: number, m: F = F.Wood) =>
    c.beam(pt(u, l, d), pt(v, l, d), r, h, color, m)
  cross(0.02, 1, H * 0.5, 0, 0.133, H - 0.07, lacquer)
  for (const t of [0.075, 0.94]) {
    c.beam(pt(t, 0.018, 0.048), pt(t, H - 0.03, 0.048), 0.116, 0.17, vermilion, F.Wood)
    c.rod(pt(t, 0.071, 0.151), pt(t, H - 0.06, 0.151), 0.014, gold, F.Gold, 5)
  }
  for (const k of [0.04, 0.23, 0.44, 0.857, 0.968]) {
    cross(0.019, 0.995, H * k, 0.052, 0.16, 0.122, vermilion)
    cross(0.04, 0.973, H * k + 0.034, 0.141, 0.028, 0.023, brass, F.Gold)
  }
  for (let i = 1; i <= 6; i++) {
    const k = 0.091 + 0.116 * i
    c.rod(pt(k, H * 0.46, 0.088), pt(k, H * 0.841, 0.088), 0.024, ebony, F.Wood, 5)
    for (const h of [0.142, 0.338, 0.91]) c.ball(...pt(k, H * h, 0.107), 0.044, 0.044, 0.044, gold, F.Gold, 6, 4)
  }
  for (const t of [0.52, 0.72, 0.784]) cross(0.064, 0.945, t * H, 0.108, 0.046, 0.042, brass, F.Gold)
  for (const k of [-1, 1]) {
    c.line(
      [pt(0.514, H * 0.47, 0.117), pt(0.52 + 0.31 * k, H * 0.656, 0.117), pt(0.514, H * 0.834, 0.117)],
      0.032,
      gold,
      F.Gold,
      6
    )
  }
  c.ball(...pt(0.778, H * 0.362, 0.138), 0.11, 0.116, 0.104, brass, F.Gold, 8, 5)
  const loop: Point[] = []
  for (let i = 0; i <= 14; i++) {
    const a = (i * TAU) / 14
    loop.push(pt(0.778 + (0.112 / w) * Math.cos(a), H * 0.362 - 0.136 + 0.145 * Math.sin(a), 0.208))
  }
  c.line(loop, 0.019, gold, F.Gold, 6)
}
function trimFront(g: Sculpt, c: Sculpt, room: Room) {
  const { opening: o, b, floor, lintel: H, ceil, i } = room
  const y = floor + H,
    d = ceil - y + 0.06
  g.box(0, y + d * 0.5, b, o * 2 + 0.32, d, 0.37, lacquer, F.Wood)
  g.box(0, y + 0.08, b, o * 2 + 0.65, 0.19, 0.51, teal, F.Glaze)
  for (const s of [-1, 1]) {
    g.box(s * (o + 0.039), floor + H * 0.5, b, 0.23, H + 0.06, 0.49, vermilion, F.Wood)
    g.box(s * (o - 0.015), floor + H * 0.5, b + 0.262, 0.062, H, 0.052, gold, F.Gold)
    if (i === 0) door(c, o, b, floor, H, s)
    for (const k of [-1, 1]) {
      const depth = b + k * 0.223
      if (s > 0 && d > 0.39) {
        const ht = Math.min(d - 0.25, 0.81)
        painting(g, 'lotus', 0, y + 0.18 + ht * 0.5, depth, 2 * o, ht, k)
        if (d > 1.32) {
          const gap = d - 0.26 - ht
          g.box(0, y + ht + 0.204 + gap * 0.5, depth, o * 2 - 0.12, gap, 0.035, 0x452117, F.Glaze)
          for (let j = 0; j < 11; j++) {
            const a = -o + (j * (2 * o)) / 10
            g.box(a, y + ht + 0.204 + gap * 0.5, depth + k * 0.023, 0.051, gap, 0.052, brass, F.Wood)
          }
        }
      }
    }
  }
  if (!i) {
    g.box(0, floor + 0.044, b, 2 * o, 0.089, 0.41, timber, F.Wood)
    g.box(0, floor + 0.085, b, 2 * o, 0.025, 0.19, gold, F.Gold)
  } else {
    g.box(0, floor + 0.87, b, 2 * o, 0.13, 0.19, red, F.Wood)
    g.box(0, floor + 0.939, b, 2 * o, 0.025, 0.194, brass, F.Gold)
    g.box(0, floor + 0.19, b, 2 * o, 0.18, 0.143, vermilion, F.Wood)
    for (let j = 0; j < 9; j++)
      g.box((j / 4 - 1) * o, floor + 0.49, b, 0.06, 0.86, 0.06, j % 2 ? brass : ink, F.Wood)
  }
}

// Recessed lower panelling, silk windows and the underside of each gallery.
export function roomShell(g: Sculpt, c: Sculpt, room: Room, bottom: number) {
  const { a, b, opening, ceil, floor, well, gap, i, roof } = room
  const H = ceil - floor
  if (gap) {
    const thickness = Math.max(0.39, floor - bottom + 0.37)
    slabWithWell(g, floor - thickness * 0.5, a + 0.27, b + 0.27, thickness, gap, 0x603728, F.Floorboard, room.stair)
    for (const s of [-1, 1]) {
      g.box(s * gap, floor - 0.05, 0, 0.187, 0.15, gap * 2 + 0.12, brass, F.Gold)
      g.box(0, floor - 0.05, s * gap, gap * 2 - 0.082, 0.147, 0.173, brass, F.Gold)
      const drop = floor - room.h.y - room.h.h * (1 + (i - 1) * 0.772) + 0.36
      g.box(s * (gap + 0.062), floor - drop * 0.5, 0, 0.128, drop, gap * 2 + 0.12, teal, F.Glaze)
      g.box(0, floor - drop * 0.5, s * (gap + 0.062), gap * 2, 0.13 + drop, 0.128, teal, F.Glaze)
      for (const end of [-1, 1]) {
        g.box(s * (gap + 0.065), floor + 0.315, end * (gap + 0.07), 0.15, 0.666, 0.15, red, F.Wood)
        g.cylinder(s * (gap + 0.065), floor + 0.688, end * (gap + 0.07), 0.143, 0.11, gold, F.Gold, 8, 0.059)
      }
    }
  } else {
    g.box(0, floor - 0.102, 0, 2 * a + 0.79, 0.204, 2 * b + 0.79, 0x965537, F.Floorboard)
  }
  trimFront(g, c, room)
  const r = !roof.apex && well > 0 ? well : 0
  const edge = (side: boolean, s: number) => {
    const A = side ? b : a,
      B = side ? a : b
    const box = (x: number, y: number, off: number, w: number, h: number, d: number, color: number, m: F) => {
      g.box(side ? s * (B - off) : x, y, side ? x : s * (B - off), side ? d : w, h, side ? w : d, color, m)
    }
    for (const k of [0, 0.18, 0.84, 1]) {
      const y = floor + 0.147 + (H - 0.294) * k
      const w = 2 * A - 0.22
      if (side || s < 0 || y > floor + room.lintel)
        box(0, y, 0.199, w, k === 1 ? 0.25 : 0.105, 0.162, k === 0 ? ebony : timber, F.Wood)
    }
    const n = Math.max(3, Math.round((A * 2 - 0.57) / 1.69))
    const width = (A * 2 - 0.59) / n
    const mid = floor + H * 0.511
    for (let j = 0; j < n; j++) {
      const x = width * (j + 0.5 - n * 0.5)
      if (!side && s > 0 && Math.abs(x) - width * 0.5 <= opening + 0.097) continue
      const pale = (j + 1) % 3 !== 1
      const tall = H * 0.44
      box(x, mid, 0.182, width - 0.043, tall, 0.081, pale ? 0xfabc64 : 0xd89457, F.Screen)
      box(x - width * 0.5, mid, 0.237, 0.082, tall + 0.24, 0.087, lacquer, F.Wood)
      box(x, mid - tall * 0.5 - 0.092, 0.214, width, 0.144, 0.18, teal, F.Glaze)
      box(x, mid - tall * 0.5 - 0.034, 0.312, width, 0.03, 0.025, brass, F.Gold)
      box(x, mid + tall * 0.5 + 0.052, 0.236, width, 0.105, 0.109, red, F.Wood)
      if (!i) {
        for (let k = 1; k <= 4; k++) {
          const px = x + width * (k / 5 - 0.5)
          box(px, mid, 0.243, 0.047, tall, 0.064, timber, F.Wood)
        }
        for (const h of [0.17, 0.28, 0.69, 0.77])
          box(x, mid + tall * (h - 0.5), 0.249, width, 0.047, 0.061, ebony, F.Wood)
        box(x, floor + H * 0.131, 0.192, width - 0.157, H * 0.17, 0.086, 0x552d21, F.Wood)
        for (const k of [-1, 1])
          box(x, floor + H * (0.131 + 0.074 * k), 0.24, width - 0.199, 0.041, 0.052, brass, F.Gold)
      }
    }
    const y = ceil - 0.266
    box(0, y, 0.32, A * 2, 0.412, 0.36, lacquer, F.Wood)
    box(0, y - 0.219, 0.342, A * 2, 0.061, 0.382, brass, F.Gold)
    const count = Math.max(1, Math.round(A * 0.63))
    for (let j = 0; j < count; j++) {
      const w = (2 * A - 0.72) / count,
        u = -A + 0.36 + j * w
      const p = (dx: number, dy: number): Point =>
        side ? [s * (B - 0.511), y + dy, u + dx] : [u + dx, y + dy, s * (B - 0.511)]
      artwork(g, j % 2 ? 'lotus' : 'cloud', p(0, -0.18), p(w, -0.18), p(w, 0.18), p(0, 0.18))
    }
  }
  for (const s of [-1, 1]) {
    edge(true, s)
    edge(false, s)
  }
  // Exposed tie beams turn at the four corners of the open skylight.
  const n = Math.max(2, Math.ceil(a / 1.25))
  for (let j = 0; j <= n; j++) {
    const x = ((2 * j) / n - 1) * (a - 0.32)
    if (r && Math.abs(x) < r + 0.12) {
      for (const s of [-1, 1]) g.box(x, ceil - 0.116, (b + r) * 0.5 * s, 0.174, 0.25, b - r, ebony, F.Wood)
    } else g.box(x, ceil - 0.116, 0, 0.174, 0.25, b * 2, ebony, F.Wood)
  }
  for (const s of [-1, 1]) {
    const z = r ? r + 0.14 : b * 0.61
    const beam = (p: number, q: number) => {
      g.box((p + q) * 0.5, ceil - 0.263, s * z, q - p, 0.246, 0.296, lacquer, F.Wood)
      g.box((p + q) * 0.5, ceil - 0.38, s * z, q - p, 0.035, 0.314, brass, F.Gold)
    }
    beam(-a, a)
    if (r) g.box(s * (r + 0.14), ceil - 0.255, 0, 0.296, 0.24, r * 2, teal, F.Glaze)
    for (let j = 0; j < 4; j++) {
      const x = s * mix(Math.max(opening + 0.24, a * 0.48), a - 0.42, j / 3)
      c.box(x, ceil - 0.53, z, 0.22, 0.29, 0.22, brass, F.Gold)
    }
  }
}
