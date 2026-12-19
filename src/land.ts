import { clamp, dist, fbm, hash, mix, noise, rng, segment, smooth } from './math'

export const LAKE = 4
export const SPRING = { x: 231, z: 10.6, y: 79.64, w: 36, d: 45.2 }
export function springChannel(z: number) {
  const spill = smooth(13, 32, z)
  const x = 231.1 + (1 - spill) * (2.68 * Math.sin(z * 0.189) - 0.71 * Math.cos(z * 0.53))
  const r = mix(6.28 + 1.08 * Math.cos(z * 0.392) + 1.63 * Math.sin(z * 0.151), 12.41, spill)
  return { x, r }
}
export const HOME = { x: 0, y: 112, z: 29, yaw: 0, pitch: -0.046 }
export const VALLEY = { x: 170, y: 8, z: 159, yaw: 0.765, pitch: -0.082 }
export type Anchor = { x: number; y: number; z: number; yaw: number; pitch: number }

export interface Peak {
  x: number
  z: number
  rx: number
  rz: number
  top: number
  seed: number
  shape: number
}
// World coordinates. The first islands form the inhabited ridge.
export const summits: [number, number, number, number, number][] = [
  // x, z, altitude of court, width, depth
  [0, 45, 112, 38, 54],
  [0, -83, 118, 118, 98],
  [0, -176.5, 152, 65, 45],
  [-103, -74, 109, 56, 58],
  [101, -84, 132, 54, 49],
  [-106, 27, 103, 28, 34],
  [68, -5, 98, 24, 32],
  [-158, -158, 143, 27, 36],
  [132, -151, 166, 28, 38],
  [-188, -25, 122, 35, 36],
  [-64, 118, 121, 25, 27],
  [42, -213, 185, 25, 35],
  [263, 96, 9, 13, 13],
]
export const trail = [
  [0, 112, 69],
  [0, 99, 96],
  [36, 83, 96],
  [36, 60, 142],
  [83, 40, 142],
  [83, 24, 180],
  [126, 10, 180],
  [126, 8, 159],
  [170, 8, 159],
] as const

export const peaks: Peak[] = []
function peak(x: number, z: number, rx: number, rz: number, top: number, shape = 1) {
  peaks.push({ x, z, rx, rz, top, seed: hash(x, z) * 35, shape })
}
peak(-66, -202, 45, 36, 228)
peak(-121, -118, 20, 19, 136)
peak(-142, -112, 28, 28, 159)
peak(-35, -179, 21, 29, 183)
peak(-90, -142, 25, 28, 153)
peak(44, -149, 20, 34, 185)
peak(75, -165, 28, 32, 193)
peak(114, -126, 16, 17, 158)
peak(144, -79, 29, 32, 149)
peak(170, -67, 25, 20, 152)
peak(100, -28, 24, 26, 116)
peak(112, -2, 17, 14, 88)
peak(65, -30, 16, 16, 80)
peak(-154, 34, 42, 39, 171)
peak(-137, 65, 24, 24, 132)
peak(-89, 62, 16, 23, 91)
peak(-24, 82, 16, 21, 87)
peak(43, 56, 21, 19, 107)
peak(-96, 145, 50, 56, 174)
peak(0, 183, 59, 43, 105)
peak(41, 194, 29, 39, 62)
peak(123, 56, 18, 29, 71)
peak(105, 75, 20, 31, 67)
peak(156, 21, 24, 25, 88)
peak(193, 8, 19, 27, 99)
peak(173, 3, 16, 25, 115)
peak(203, -28, 36, 44, 148)
peak(233, -18, 37, 34, 124)
peak(257, -28, 42, 34, 155)
peak(275, 5, 32, 40, 129)
peak(282, 45, 27, 26, 80)
peak(300, 83, 24, 38, 68)
peak(338, 107, 37, 49, 106)
peak(317, 153, 30, 27, 84)
peak(277, 198, 28, 34, 59)
peak(291, 182, 19, 21, 46)
peak(135, 253, 37, 40, 65)
peak(88, 250, 51, 34, 110)
peak(150, 235, 28, 28, 46)
peak(283, 270, 54, 57, 99)
const random = rng(203055)
for (let i = 0; i < 125; i++) {
  const a = random(0, Math.PI * 2),
    r = random(236, 610)
  const x = Math.cos(a) * r,
    z = 40 + Math.sin(a) * r
  const s = random(21, 68)
  if (x > 55 && z > -160 && x < 380 + s && z < 320 + s) continue
  if (x > -158 && z < -108 && z > -235 && x < 160) continue
  const depth = s * random(0.6, 1.27)
  const height = random(105, 235) + r * 0.055
  const sunrise = z < -84 ? 1 - smooth(31, 106, Math.abs(x + 0.65 * (34 - z))) : 0
  peak(x, z, s, depth, height * (1 - 0.49 * sunrise), random(0.6, 1.5))
}

// A grid keeps the expensive cliff field generation proportional to the local density.
const cells = new Map<number, Peak[]>()
function key(x: number, z: number) {
  return Math.floor(x / 48) * 1024 + Math.floor(z / 48)
}
for (const p of peaks) {
  for (let x = p.x - p.rx * 1.9; x < p.x + p.rx * 1.9 + 48; x += 48) {
    for (let z = p.z - p.rz * 1.9; z < p.z + p.rz * 1.9 + 48; z += 48) {
      const k = key(x, z)
      if (!cells.has(k)) cells.set(k, [])
      cells.get(k)!.push(p)
    }
  }
}

export function riverX(z: number) {
  return 212 + Math.sin((z - 166) * 0.05) * 10 + Math.sin((z - 166) * 0.023) * 9
}

export function basin(x: number, z: number) {
  return (
    dist((x - 215 + 3 * Math.sin(z * 0.13)) / 61, (z - 101 + 3 * Math.sin(x * 0.16)) / 56) +
    (noise(x * 0.084, z * 0.084) - 0.5) * 0.095
  )
}

export function pathDistance(x: number, z: number) {
  return Math.min(
    segment(x, z, 163, 159, 188, 166),
    segment(x, z, 188, 166, 239, 166),
    segment(x, z, 237, 166, 268, 143),
    segment(x, z, 268, 143, 284, 108),
    segment(x, z, 284, 108, 268, 68),
    segment(x, z, 268, 68, 235, 49),
    segment(x, z, 235, 49, 187, 50),
    segment(x, z, 187, 50, 152, 87),
    segment(x, z, 152, 87, 148, 133),
    segment(x, z, 148, 133, 165, 160),
    segment(x, z, 175, 162, 165, 198),
    segment(x, z, 165, 198, 182, 215)
  )
}

export function routeHeight(x: number, z: number) {
  let nearest = 1e6,
    y = 0
  for (let i = 1; i < trail.length; i++) {
    const [ax, ay, az] = trail[i - 1],
      [bx, by, bz] = trail[i]
    const dx = bx - ax,
      dz = bz - az,
      len = dist(dx, dz)
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (len * len))
    const d = dist(x - ax - dx * t, z - az - dz * t)
    if (d < nearest) {
      nearest = d
      y = mix(ay, by, clamp((t * len - 3) / (len - 6)))
    }
  }
  return { d: nearest, y }
}
function heightField(x: number, z: number) {
  const rough = fbm(x * 0.036 + 7, z * 0.036)
  const wide = fbm(x * 0.009, z * 0.009 + 12)
  const rock = noise(x * 0.23, z * 0.23 + 10)
  const highland = 1 - smooth(0, 1, Math.min((x - 16) / 134, (z + 141) / 185))
  const earth = 3 + wide * wide * 19 + (rough - 0.5) * 5 + (rock - 0.5) * 0.54
  let h = earth + highland * (wide * 55 + (rough - 0.5) * 22)
  const list = cells.get(key(x, z))
  if (list)
    for (let i = 0; i < list.length; i++) {
      const p = list[i],
        dx = (x - p.x) / p.rx,
        dz = (z - p.z) / p.rz
      const rad = dx * dx + dz * dz
      if (rad > 3.15) continue
      const k = Math.sqrt(rad)
      const f = clamp(
        1.24 - k * 0.92 + (rough - 0.5) * 0.52 + (rock - 0.5) * 0.09 + 0.078 * Math.sin(dx * 6 + dz * 7 + p.seed)
      )
      const t = Math.pow(f, p.shape)
      const cliffs =
        t * 0.37 +
        smooth(0, 1, t) * 0.36 +
        smooth(0.23, 0.35, t) * 0.081 +
        smooth(0.56, 0.69, t) * 0.112 +
        smooth(0.8, 0.89, t) * 0.077
      h = Math.max(h, earth + (p.top - earth) * cliffs + ((rough - 0.5) * 12 + (rock - 0.5) * 5) * t)
    }
  // The basin, river, approach to the falls and broken shore.
  if (x > 68 && z > -40) {
    const b = basin(x, z)
    const river = Math.abs(x - riverX(z)) / (9 + rough * 6)
    const pool = dist((x - 229) / 28, (z - 50) / 21)
    const beach = Math.min(b, pool * 0.3 + 0.7)
    const water = Math.min(beach, z > 115 ? river * 0.24 + 0.76 : 99)
    const floor = 1.6 + (rough - 0.5) * 3 + smooth(0.77, 1.17, water) * 6.6 + (rock - 0.5) * 0.46
    h = mix(floor, h, smooth(1.16, 1.62, water))
    if (z < 68 && x > 169 && x < 275) {
      const cliff = 1 - smooth(0, 1, Math.max((Math.abs(x - 232) - 17) / 18, (z - 31 - rough * 4) / 5))
      h = mix(h, 79 + (rough - 0.5) * 8 + (rock - 0.5) * 2, cliff)
      if (z <= 35 && z > -20 && x > 201 && x < 261) {
        const bend = springChannel(z)
        const edge = Math.max(Math.abs(x - bend.x) - bend.r, -z - 7.3) + (rock - 0.5) * 1.39
        const bank = smooth(-1.8, 2.9, edge)
        const bottom = 77.51 + (rough - 0.5) * 2.1 + (rock - 0.5) * 0.7
        const lift = 3.83 + smooth(0, 7, edge) * (3.27 + 5.6 * rough + rock * 3.15)
        const stream = mix(bottom, SPRING.y + lift, bank)
        const cut = (1 - smooth(3.3, 10.6, edge)) * (1 - smooth(33, 35, z))
        h = mix(h, stream, cut)
      }
    }
    // Walkable natural path around the water.
    if (x > 120 && z > 32 && z < 245 && x < 310) {
      const d = pathDistance(x, z)
      const path = 7.05 + Math.sin(x * 0.07 + z * 0.05) * 0.76 + (rough - 0.5) * 2
      const cut = smooth(0.94, 1.13, water) * (1 - smooth(2, 12, d))
      h = mix(h, path, cut)
      const bridge = Math.max(Math.abs(x - 212) - 23, Math.abs(z - 166) - 3)
      if (bridge < 9) h = mix(h, mix(1.2, 7.6, smooth(10, 19, Math.abs(x - 212))), 1 - smooth(0, 9, bridge))
    }
  }
  if (x > -46 && x < 200 && z > 35 && z < 225) {
    const t = routeHeight(x, z)
    const rockD = t.d + (rough - 0.5) * 9
    const y = t.y - 1.5 - Math.max(0, rockD - 3) * 0.56
    h = mix(Math.max(h, y - 9), h, smooth(8, 30, rockD))
    h = mix(y, h, smooth(3.7, 14, rockD))
    h = Math.min(h, t.y - 1 + clamp((t.d - 3) * 0.12) * 240)
  }
  for (let i = 0; i < summits.length; i++) {
    const [px, pz, y, w, d] = summits[i]
    const dx = Math.abs(x - px) - w * 0.5,
      dz = Math.abs(z - pz) - d * 0.5
    if (dx > 48 || dz > 48) continue
    const max = Math.max(dx, dz)
    const edge = dist(Math.max(dx + 6, 0), Math.max(dz + 6, 0)) - 6 + Math.min(0, max + 6)
    const k = edge + (rough - 0.5) * 12 + (rock - 0.5) * 4
    const top = y - 3.2
    h = Math.max(h, mix(top, h, smooth(-1, 27, k)) - smooth(0, 4, k) * Math.max(0, 18 - k) * 0.5)
    h = mix(top, h, smooth(-3, 4, max))
  }
  if (x > -65 && x < 65 && z < -26 && z > -139) {
    const inner = Math.max(Math.abs(x) - 59, Math.abs(z + 83) - 49)
    const rise = mix(smooth(69, 91, -z), smooth(87, 93, -z), smooth(19, 22, Math.abs(x)))
    const court = 115 + 3 * smooth(50, 59, -z) + 9 * rise
    h = mix(court, h, smooth(-1, 5, inner))
  }
  // A deep pool below the sky bridge. The main waterfall clears the stone
  // wall and becomes a narrow gorge beneath the sea of clouds.
  if (x > -65 && x < 74 && z > -34 && z < 24) {
    const margin = dist(x / 53, (z + 13) / 22) + (rough - 0.5) * 0.24 + (rock - 0.5) * 0.068
    const basin = mix(1.54 + rough * 2, h, smooth(0.77, 1.24, margin))
    const bank = clamp((z + 34) / 6)
    const gorge = mix(h, basin, smooth(0, 1, bank))
    h = Math.min(h, gorge + (1 - bank) * 6 * (rock - 0.5))
  }
  if (Math.abs(x) < 19 && z <= -112 && z >= -156) {
    const step = 130 + 22 * clamp((-z - 119) / 35)
    h = Math.min(h, step - 1.8 + smooth(5, 18, Math.abs(x)) * 23)
  }
  if (x > -12 && x < 181 && z > 68 && z < 194) {
    const r = routeHeight(x, z)
    h = Math.min(h, r.y - 1.12 + smooth(3.1, 10, r.d) * 14)
  }
  // Match the last stair treads with the meadow. Trim the upper bank
  // gradually beneath the jetty and the teahouse approach.
  if (x > 167 && x < 196 && z > 138 && z < 170) {
    const ramp = 6.32 + Math.min(1.68, Math.max(0, 181.5 - x) * 0.24)
    const border = Math.max(174.5 - x, x - 181.5, Math.abs(z - 159) - 2.38)
    h = mix(h, ramp - 0.032, 1 - smooth(0, 2.9, border))
    const shore = Math.max(Math.abs(x - 184) - 2.16, 149 - z, z - 156)
    const lower = mix(4.88, 7.28, clamp((z - 149) / 7))
    h = mix(h, lower - 0.09, 1 - smooth(0, 2.9, shore))
  }
  if (x > 266 && x < 288 && z > 86 && z < 106) {
    const edge = Math.max(269.5 - x, x - 279.5, Math.abs(z - 96) - 2.24)
    h = mix(h, 7.34 + 1.61 * clamp((279.5 - x) / 10), 1 - smooth(0, 3.35, edge))
  }
  return h
}

// The same triangles are sampled by the renderer and by the character controller.
const scale = 1.5
const coordinates: number[] = []
for (let i = -304; i <= 304; i++) {
  const a = Math.abs(i)
  coordinates.push(Math.sign(i) * (Math.min(a, 192) * scale + Math.max(0, a - 192) * 3))
}
const size = coordinates.length,
  middle = (size - 1) / 2
const ix = (x: number) =>
  middle + Math.sign(x) * (Math.min(Math.abs(x), 288) / scale + Math.max(0, Math.abs(x) - 288) / 3)
export class Land {
  readonly coords = coordinates
  readonly data = new Float32Array(size * size)
  constructor() {
    for (let zi = 0; zi < size; zi++)
      for (let xi = 0; xi < size; xi++) this.data[xi + zi * size] = heightField(coordinates[xi], coordinates[zi])
  }
  height(x: number, z: number) {
    const u = clamp(ix(x), 0, size - 1.001),
      v = clamp(ix(z), 0, size - 1.001)
    const i = Math.floor(u),
      j = Math.floor(v)
    const a = u - i,
      b = v - j,
      n = i + j * size,
      g = this.data
    const h0 = g[n],
      h1 = g[n + 1],
      h2 = g[n + size],
      h3 = g[n + size + 1]
    return a + b < 1 ? h0 + (h1 - h0) * a + (h2 - h0) * b : h3 + (h2 - h3) * (1 - a) + (h1 - h3) * (1 - b)
  }
  slope(x: number, z: number, r = 1) {
    return (
      dist(this.height(x + r, z) - this.height(x - r, z), this.height(x, z + r) - this.height(x, z - r)) / (r * 2)
    )
  }
}
