import { pathDistance, peaks, summits, springChannel } from './land'
import { clamp, dist, rng, TAU, v3 } from './math'
import { Finish as F, Sculpt, type Point, shade } from './mesh'
import { Scatter } from './scatter'
import type { Space } from './space'
import type { Painter } from './renderer'
import type { Layout } from './layout'

export interface Crag {
  x: number
  y: number
  z: number
  size: number
}

function rockTemplate(seed: number, small = false, round = false, reduced = false) {
  const rand = rng(seed),
    g = new Sculpt()
  const n = small ? 6 : round ? 9 : 12
  const profile = round
    ? [
        [-1, 0.3],
        [-0.41, 0.86],
        [0.09, 1],
        [0.65, 0.85],
        [0.91, 0.47],
        [1, 0.044],
      ]
    : small
      ? [
          [-1, 0.53],
          [-0.21, 1],
          [0.68, 0.83],
          [1, 0.31],
        ]
      : [
          [-1, 0.91],
          [-0.49, 1],
          [-0.21, 1],
          [0.02, 0.86],
          [0.048, 0.93],
          [0.43, 0.95],
          [0.77, 0.91],
          [0.797, 0.84],
          [0.95, 0.65],
          [1, 0.34],
        ]
  const col = round ? 0x787973 : 0x7b7f7b
  const offset = rand(-0.14, 0.14),
    lean = rand(-0.24, 0.24)
  const angles = Array.from({ length: n }, (_, i) => ((i + rand(-0.36, 0.36)) * TAU) / n)
  const widths = Array.from({ length: n }, () => rand(0.77, 1.15))
  let rings = profile.map(([level, r], _j) => {
    return angles.map((a, i): Point => {
      const scale = r * widths[i] * (1 + rand(-0.076, 0.079))
      const x = Math.cos(a) * scale + level * offset,
        z = Math.sin(a) * scale + lean * level
      const y = level + r * (rand(-0.052, 0.052) + x * 0.085 + 0.077 * z)
      return [x, y, z]
    })
  })
  if (reduced) {
    rings = rings
      .filter((_, i) => i === 0 || i === 2 || i === 6 || i === 9)
      .map((row) => row.filter((_, i) => i % 2 === 0))
  }
  const sides = rings[0].length
  const lo: Point = [0, -1.03, 0],
    hi: Point = [offset, 0.997, lean]
  const addFace = (a: Point, b: Point, c: Point, d: Point | undefined, t: number) => {
    const h = v3(...b)
      .sub(v3(...a))
      .cross(v3(...c).sub(v3(...a)))
      .normalize()
    const avg = v3(...a)
      .add(v3(...b))
      .add(v3(...c))
      .multiplyScalar(1 / 3)
    if (h.dot(avg) < 0) h.negate()
    const ao = clamp(0.87 + avg.y * 0.24 + rand(-0.063, 0.071), 0.38, 1.13)
    const tint = shade(col, ao)
    const vert = (p: Point) => {
      const n = v3(p[0], p[1] * (round ? 1 : 0.27), p[2])
        .normalize()
        .lerp(h, round ? 0.54 : 0.79)
        .normalize()
      return g.vert(...p, n.x, n.y, n.z, tint, F.Rock, t, 0)
    }
    const k = vert(a)
    vert(b)
    vert(c)
    if (d) {
      vert(d)
      g.face(k, k + 1, k + 2, k + 3)
    } else g.tri(k, k + 1, k + 2)
  }
  for (let j = 0; j < rings.length; j++)
    for (let i = 0; i < sides; i++) {
      const a = rings[j][i],
        b = rings[j][(i + 1) % sides]
      if (j > 0) addFace(a, b, rings[j - 1][(i + 1) % sides], rings[j - 1][i], j)
      else addFace(a, b, lo, undefined, j)
      if (j === rings.length - 1) addFace(a, hi, b, undefined, j)
    }
  return g.geometry()
}

export function geology(painter: Painter, space: Space, layout: Layout) {
  const rand = rng(553201)
  const stone = new Scatter(painter.scene, 94)
  const crag = stone.template(rockTemplate(3535), painter.surface, '岩柱', 0, 0, {
    after: 143,
    geometry: rockTemplate(3535, false, false, true),
  })
  const crag2 = stone.template(rockTemplate(7354), painter.surface, '层岩', 0, 0, {
    after: 143,
    geometry: rockTemplate(7354, false, false, true),
  })
  const boulder = stone.template(rockTemplate(23553, false, true), painter.surface, '青石', 194, 0, {
    after: 58,
    geometry: rockTemplate(23553, true),
  })
  const pebble = stone.template(rockTemplate(6033, true), painter.surface, '卵石', 59, 1)
  const land = space.land
  const outcrops: Crag[] = []
  const body = (x: number, y: number, z: number, sx: number, sy: number, sz: number, rot: number) => {
    // Elliptical approximation of the weathered cap. Standing on a stone
    // should not force a player back down to the terrain underneath it.
    const r = Math.max(sx, sz),
      s = Math.sin(rot),
      c = Math.cos(rot)
    space.deck(
      x,
      z,
      2 * r,
      2 * r,
      (px, pz) => {
        const u = ((px - x) * c - (pz - z) * s) / sx,
          v = ((px - x) * s + (pz - z) * c) / sz
        const k = u * u + v * v
        return k > 0.82 ? -1000 : y + sy * (0.982 - 0.21 * k - 0.33 * k * k * k)
      },
      'rock'
    )
  }
  const slab = (x: number, y: number, z: number, r: number, h: number, d: number, rot: number, contact = true) => {
    // Preserve the source of the river when the surrounding summit cuts
    // change which random buttresses survive. Keep their actual geometry
    // and the collision ellipse on the north side of the spring.
    if (x > 213 && x < 251 && z < 6 && z > -21) z = Math.min(z, 0.35 - Math.max(r, d))
    const top = y + h
    h = Math.max(h, (top - land.height(x, z) + 0.3 * r) * 0.647)
    y = top - h
    stone.put(
      rand() > 0.47 ? crag : crag2,
      x,
      y,
      z,
      rot,
      r,
      h,
      d,
      shade(rand() > 0.48 ? 0xbcc8c7 : 0xe1d4bd, rand(0.63, 1.36))
    )
    if (contact) body(x, y, z, r, h, d, rot)
  }
  function onRoad(x: number, z: number, buffer: number) {
    for (const r of layout.roads) {
      const u = (x - r.x0) * r.dx + (z - r.z0) * r.dz
      if (u < -buffer || u > r.len + buffer) continue
      if (Math.abs((x - r.x0) * r.dz - (z - r.z0) * r.dx) < buffer + r.w * 0.5) return true
    }
    for (const t of layout.terraces)
      if (Math.abs(t.x - x) < t.w * 0.5 + buffer && Math.abs(t.z - z) < t.d * 0.5 + buffer) return true
    return false
  }
  // Granite buttresses break up the broad silhouette of the height field.
  for (const p of peaks) {
    const near = dist(p.x, p.z) < 415
    const n = near ? Math.floor(rand(13, 29)) : Math.floor(rand(4, 10))
    for (let i = 0; i < n; i++) {
      const a = ((i + rand(-0.2, 0.2)) / n) * TAU
      const k = rand(0.36, 1.09)
      const x = p.x + Math.cos(a) * p.rx * k,
        z = p.z + Math.sin(a) * p.rz * k
      const r = rand(0.125, 0.31) * Math.min(p.rx, p.rz)
      if (near && onRoad(x, z, r * 0.8)) continue
      if (x > 119 && z > 32 && z < 244 && x < 303 && pathDistance(x, z) < r + 5) continue
      if (x > 201 && x < 256 && z > 0 && z < 58) continue
      const y = land.height(x, z)
      if (y < 17) continue
      const cliff = clamp(land.slope(x, z, r * 0.54), 0.3, 4)
      const h = Math.min(0.86 * y, rand(1.4, 2.3) * r * cliff ** 0.65 + r * 0.7)
      const top = Math.min(p.top + 7, y + h * rand(0.64, 1.15))
      const angle = a + rand(-0.46, 0.46)
      slab(x, top - h, z, r, h, r * rand(0.63, 1.27), angle, near)
      if (near && i % 3 === 1) {
        outcrops.push({ x, y: top, z, size: r })
        const u = x + Math.cos(a) * r * 0.91,
          v = z + Math.sin(a) * r * 0.91
        slab(u, top - h * 0.9, v, r * 0.54, h * 0.67, r * 0.66, angle)
      }
    }
  }
  // Fluted columns and broken ledges beneath the inhabited summits.
  for (let i = 0; i < summits.length; i++) {
    const [x, z, y, w, d] = summits[i]
    if (i === 12) continue
    for (const along of [true, false])
      for (const s of [-1, 1]) {
        const L = along ? w : d,
          N = Math.ceil(L / 5)
        for (let j = 0; j < N; j++) {
          const a = (j + 0.5) / N - 0.5,
            b = rand(-1.9, 3.3)
          const xx = x + (along ? a * w : s * (w / 2 + b)),
            zz = z + (along ? s * (d / 2 + b) : a * d)
          if (x === 0 && z === 45 && s > 0 && along && Math.abs(xx) < 7) continue
          if (i === 2 && Math.abs(xx) < 8.7) continue
          if (z === -83 && s === 1 && along && Math.abs(xx) > 11 && Math.abs(xx) < 32) continue
          const r = rand(2.8, 6),
            h = rand(16, 38)
          let cap = y - rand(4.2, 13.2)
          if (z === -83 && zz < -86) cap += 8
          if (land.height(xx, zz) > cap + 1 && rand() > 0.47) continue
          slab(xx, cap - h, zz, r, h, r * 1.27, rand(-0.27, 0.27))
          if (j % 3 === 1) outcrops.push({ x: xx, y: cap, z: zz, size: r })
        }
      }
  }
  // Jagged canyon framing the falls. The rocky lip is continuous with
  // the upper stream; narrow isolated shelves take pines and ferns.
  slab(230, 78, -8.08, 8.12, 17.7, 8.12, 0.02)
  for (const side of [-1, 1])
    for (let i = 0; i < 36; i++) {
      const h = rand(8, 29),
        dx = rand(15, 38)
      const x = 231 + side * dx,
        z = rand(25, 44)
      const top = clamp(84 - (dx - 15) * 1.73 + rand(-11, 12) - Math.max(0, z - 33) * 3, 9, 89)
      const r = rand(2.1, 6.6)
      const low = land.height(x, z)
      const high = Math.max(top, low + rand(1.1, 9))
      const ht = Math.max(h, (high - low) * 0.62)
      slab(x, high - ht, z, r, ht, r * rand(0.72, 1.21), rand(-1, 1))
      if (i % 2) outcrops.push({ x, y: high, z, size: r })
    }
  for (let i = 0; i < 13; i++) {
    const x = 214 + i * 2.7,
      top = rand(76.36, 79.09)
    slab(x, top - 6.4, 33.2, rand(1.38, 2.87), 6.4, rand(0.6, 1.51), rand(-0.28, 0.28))
  }
  for (let k = 0; k < 30; k++) {
    const x = 210 + rand(0, 44),
      z = rand(34, 40)
    if (x > 218 && x < 244 && rand() > 0.22) continue
    const h = rand(3, 12),
      top = land.height(x, z) + rand(1, 6)
    slab(x, top - h, z, rand(1.08, 3.86), h, rand(1.3, 2.9), rand(-1.3, 1.3))
  }
  const cobble = (x: number, z: number, r: number, collide = true) => {
    const y = land.height(x, z)
    const h = rand(0.47, 0.97) * r,
      d = rand(0.64, 1.18) * r,
      rot = rand(0, TAU)
    const cy = y - h * rand(0.06, 0.49) - Math.min(1.07 * r, land.slope(x, z) * r * 0.14)
    const tiny = r < 0.54
    stone.put(
      tiny ? pebble : boulder,
      x,
      cy,
      z,
      rot,
      r,
      h,
      d,
      shade(rand() > 0.52 ? 0xd6d6cb : 0x9eacb0, rand(0.66, 1.33))
    )
    if (collide && r > 0.55) body(x, cy, z, r, h, d, rot)
  }
  for (let i = 0; i < 3750; i++) {
    const x = rand(103, 313),
      z = rand(23, 275)
    const y = land.height(x, z)
    if (y < 1.46 || y > 61 || onRoad(x, z, 1) || pathDistance(x, z) < 2.08) continue
    const wet = Math.abs(y - 4) < 2.28
    if (!wet && rand() < 0.72) continue
    const r = rand(0.12, 1) ** 2 * (wet ? 2.62 : 2.19)
    cobble(x, z, r)
    if (r > 0.78)
      for (let j = 0; j < 5; j++) {
        const t = rand(0, TAU),
          rad = rand(0.64, 1.7) * r
        cobble(x + Math.cos(t) * rad, z + Math.sin(t) * rad, rand(0.08, 0.47) * r)
      }
  }
  for (let i = 0; i < 775; i++) {
    const a = rand(0, TAU),
      r = rand(66, 393)
    const x = Math.sin(a) * r,
      z = Math.cos(a) * r
    if (onRoad(x, z, 4) || (x > 93 && x < 315 && z > 25 && z < 310)) continue
    const y = land.height(x, z)
    if (y > 18) cobble(x, z, rand(1.3, 5.8))
  }
  // Broken riverbank at the head of the cataract.
  for (const side of [-1, 1])
    for (let j = 0; j < 64; j++) {
      const z = rand(-6, 32),
        bend = springChannel(z)
      const x = bend.x + side * (bend.r + rand(-2.07, 2.76))
      const r = rand(0.43, 1.73)
      const y = land.height(x, z)
      if (y < 80.6) {
        const height = Math.max(0.36, 79.53 - y) + r * 0.53,
          rot = rand(0, TAU)
        stone.put(boulder, x, y - 0.08, z, rot, r, height, r * 0.88, shade(0xced6cb, rand(0.77, 1.26)))
        if (r > 0.48) body(x, y - 0.08, z, r, height, r * 0.88, rot)
      } else cobble(x, z, r)
    }
  slab(239.23, 75.14, 33.04, 1.51, 5.84, 2.11, 0.11)
  slab(218.41, 72.26, 32.61, 1.19, 8.08, 2.12, 0.11)
  slab(243.24, 74.1, 32.16, 1.83, 7.25, 2.04, -0.17)
  // Shadowed ravine underneath the suspension bridge. Keep the six
  // currents and the landing in the centre unobstructed.
  for (let k = 0; k < 29; k++) {
    const x = (k - 14) * 2.47,
      base = rand(-3, 7),
      h = rand(19, 64)
    const z = -30.4 + rand(-0.51, 1.1)
    slab(x, base, z, rand(1.99, 4.22), h, rand(1.35, 2.51), rand(-0.23, 0.23))
    slab(x, base + h * 0.63, z - 1.19, rand(2.46, 5.78), rand(12, 41), rand(2.38, 3.96), rand(-0.23, 0.23))
  }
  for (let k = 0; k < 55; k++) {
    const a = rand(-1.96, 1.96)
    const x = 44 * Math.sin(a),
      z = -13 + 18.6 * Math.cos(a)
    if (Math.abs(x) < 8.4) continue
    const top = rand(8, 27) + Math.abs(Math.sin(5 * a)) * 8
    const r = rand(1.42, 5.68)
    slab(x, -1.1, z, r, top, rand(1.32, 4.8), rand(-0.3, 0.3))
    for (let j = 0; j < 4; j++) {
      const u = x * 0.86 + rand(-2, 2),
        v = (z + 13) * 0.83 - 13 + rand(-2.2, 2.2)
      if (Math.abs(u) > 11.19) cobble(u, v, rand(0.48, 3.94))
    }
  }
  for (const side of [-1, 1])
    for (let i = 0; i < 17; i++) {
      const x = side * rand(8.61, 12.5),
        z = rand(-29, -23.6),
        r = rand(1.28, 3.62)
      slab(x, 2, z, r, rand(2, 18), r * rand(0.67, 0.96), rand(-0.62, 0.62))
    }
  stone.finish()
  return { stone, outcrops }
}
