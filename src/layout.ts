import { SPRING, springChannel, summits, trail } from './land'
import { clamp, dist, mix } from './math'
import { eaves, roofLevel } from './roofs'
import type { Deck, Space } from './space'

import { boundaries, type Rail } from './terraces'
import { chambers, houseName, tierContact } from './chambers'
import { TOWER_TAPER } from './scale'

export interface Road {
  x0: number
  z0: number
  x1: number
  z1: number
  y0: number
  y1: number
  w: number
  len: number
  dx: number
  dz: number
  type: 'step' | 'sky' | 'stone' | 'walk' | 'pier'
  N: number
  height: (u: number) => number
  at: (u: number, side?: number) => [number, number, number]
}
export interface Terrace {
  x: number
  y: number
  z: number
  w: number
  d: number
  depth: number
  garden: boolean
}
export type HallStyle = 'gate' | 'hall' | 'tower' | 'kiosk' | 'gallery' | 'sanctum'
export interface Hall {
  x: number
  y: number
  z: number
  w: number
  d: number
  h: number
  tiers: number
  style: HallStyle
  plaque?: string
  yaw: number
}
export interface Layout {
  terraces: Terrace[]
  roads: Road[]
  halls: Hall[]
  rails: Rail[]
}
export type XYZ = [number, number, number]
export function road(a: XYZ, b: XYZ, w: number, type: Road['type']): Road {
  const [x0, y0, z0] = a,
    [x1, y1, z1] = b
  const len = dist(x1 - x0, z1 - z0),
    dx = (x1 - x0) / len,
    dz = (z1 - z0) / len
  const N =
    type === 'step'
      ? Math.max(1, Math.ceil(Math.abs(y1 - y0) / 0.112))
      : Math.ceil(len / (type === 'sky' ? 0.4 : 0.8))
  function height(u: number) {
    const t = clamp(u)
    const y = mix(y0, y1, t)
    switch (type) {
      case 'sky':
        return y - len * 0.075 * 4 * t * (1 - t)
      case 'stone':
        return y + Math.sin(Math.PI * t) * 3.5
      default:
        return y
    }
  }
  return {
    x0,
    z0,
    x1,
    z1,
    y0,
    y1,
    w,
    len,
    dx,
    dz,
    type,
    N,
    height,
    at(u: number, s = 0) {
      return [mix(x0, x1, u) - s * dz, height(u), mix(z0, z1, u) + s * dx]
    },
  }
}

export function layout(space: Space): Layout {
  const terraces: Terrace[] = [],
    roads: Road[] = [],
    halls: Hall[] = []
  space.deck(
    SPRING.x,
    SPRING.z,
    SPRING.w,
    SPRING.d,
    (x, z) => {
      const channel = springChannel(z)
      return Math.abs(x - channel.x) < channel.r + 2.5 ? SPRING.y : -Infinity
    },
    'water',
    SPRING.y - 5
  )
  function pad(x: number, z: number, y: number, w: number, d: number, depth = 6, garden = false) {
    const base = Math.max(2, y - depth)
    terraces.push({ x, y, z, w, d, depth: y - base, garden })
    space.deck(x, z, w, d, y, 'stone', base)
  }
  function path(a: XYZ, b: XYZ, w: number, type: Road['type']) {
    const r = road(a, b, w, type)
    roads.push(r)
    const [x, , z] = r.at(0.5)
    const u = (x: number, z: number) => clamp(((x - r.x0) * r.dx + (z - r.z0) * r.dz) / r.len)
    const fn: Deck['top'] = (x, z) => r.height(u(x, z))
    const low: Deck['bottom'] = (x, z) =>
      fn(x, z) -
      (type === 'sky'
        ? 0.48
        : type === 'stone'
          ? 3.53 - 2.24 * Math.sin(Math.PI * u(x, z))
          : type === 'walk'
            ? 0.98
            : type === 'pier'
              ? 0.36
              : 2.12)
    space.deck(
      x,
      z,
      Math.abs(r.dx) * r.len + Math.abs(r.dz) * w + 0.08,
      Math.abs(r.dz) * r.len + Math.abs(r.dx) * w + 0.08,
      fn,
      type === 'sky' || type === 'pier' ? 'wood' : 'stone',
      low
    )
    if (type === 'sky' || type === 'stone') {
      for (const s of [-1, 1]) {
        for (let i = 0; i < Math.ceil(r.len / 2); i++) {
          const [px, py, pz] = r.at((i + 0.5) / Math.ceil(r.len / 2), w * 0.5 * s)
          space.box(px, pz, Math.abs(r.dx) * 2 + 0.1, Math.abs(r.dz) * 2 + 0.1, py - 0.1, py + 0.88, false)
        }
      }
    }
  }
  function house(
    x: number,
    z: number,
    y: number,
    w: number,
    d: number,
    h: number,
    style: HallStyle,
    tiers = 1,
    plaque?: string,
    yaw = 0
  ) {
    const hall = { x, y, z, w, d, h, style, tiers, plaque, yaw }
    if (!plaque && (style === 'tower' || style === 'hall')) hall.plaque = plaque = houseName(hall)
    halls.push(hall)
    const across = Math.abs(Math.sin(yaw)) > 0.5
    const width = across ? d : w,
      depth = across ? w : d
    const roofs = eaves(hall)
    const rooms = chambers(hall, roofs)
    for (const r of roofs) {
      const i = r.tier
      const scale = style === 'tower' ? TOWER_TAPER ** i : 1 - 0.185 * i
      const low = i === 0 ? y : roofs[i - 1].y + 0.11 * h
      if (i > 0 && !rooms[i]) {
        space.box(x, z, width * 0.732 * scale, depth * 0.675 * scale, low, r.y)
      } else if (style === 'sanctum') {
        const side = w * 0.447 * 0.813,
          end = d * 0.424 * 0.79,
          opening = 5.508
        for (const s of [-1, 1]) {
          space.box(x + s * side, z, 0.45, end * 2, y, r.y)
          for (const k of [-1, 1])
            space.box(x + s * (side + opening) * 0.5, z + end * k, side - opening, 0.53, y, r.y)
          space.box(x, z + s * end, opening * 2, 1.14, y + 16.15, r.y)
        }
        // The armillary sphere hangs above the central passage.
        space.box(x, z, 9.35, 9.35, y + 6.63, y + 18.36)
      }
      if (plaque && i === 0) {
        const length = h * 0.165 * (plaque.length * 0.94 + 0.58) + 0.38
        const shift = d * 0.424 + 0.87 * h * 0.044
        space.box(
          x + Math.sin(yaw) * shift,
          z + Math.cos(yaw) * shift,
          across ? 0.52 : length,
          across ? length : 0.52,
          y + h * 0.696,
          y + h * 0.875
        )
      }
      const surface = (px: number, pz: number) => roofLevel(r, across ? pz - z : px - x, across ? px - x : pz - z)
      if (rooms[i]) tierContact(space, rooms[i], rooms[i + 1], r, surface)
      else
        space.deck(
          x,
          z,
          2 * (across ? r.zSpan : r.xSpan),
          2 * (across ? r.xSpan : r.zSpan),
          surface,
          'tile',
          r.y - r.thickness
        )
    }
  }

  for (let i = 0; i < summits.length; i++) {
    const [x, z, y, w, d] = summits[i]
    if (i === 1) continue
    pad(x, z, y, w, d, 9, i === 12)
  }
  pad(0, -45, 118, 118, 22, 16)
  pad(0, -63, 121, 118, 14, 16)
  pad(0, -109.5, 130, 118, 45, 19)
  pad(-40.5, -78.5, 121, 37, 17, 12)
  pad(40.5, -78.5, 121, 37, 17, 12)
  path([0, 112, 18], [0, 118, -34], 7.9, 'sky')
  path([0, 118, -50], [0, 121, -56], 33, 'step')
  path([0, 121, -70], [0, 130, -87], 44, 'step')
  path([0, 130, -119], [0, 152, -154], 16.8, 'step')
  path([-59, 121, -66], [-75, 109, -66], 7, 'step')
  path([59, 121, -66], [74, 132, -66], 7, 'step')
  path([-19, 112, 33], [-92, 103, 33], 4.5, 'sky')
  path([-94, 103, 10], [-94, 109, -45], 3.7, 'sky')
  path([76.75, 132, -59.5], [76.75, 98, -21], 4.5, 'sky')
  path([19, 112, 55], [48, 112, 55], 4.5, 'walk')
  pad(51, 55, 112, 11, 11, 11)
  for (let i = 1; i < trail.length; i++) {
    const [x, y, z] = trail[i - 1],
      [ex, ey, ez] = trail[i]
    if (i > 1) pad(x, z, y, 6, 6, 4, true)
    const a = Math.sign(ex - x) * 3,
      b = Math.sign(ez - z) * 3
    path([x + a, y, z + b], [ex - a, ey, ez - b], 4.2, 'step')
  }
  pad(170, 159, 8, 9, 9, 3, true)
  path([174.5, 8, 159], [181.5, 6.32, 159], 3.87, 'step')
  path([184, 7.28, 156], [184, 4.88, 149], 3.13, 'step')
  path([184, 4.88, 149], [184, 4.88, 131], 3.22, 'pier')
  path([185.53, 4.88, 136.91], [187.54, 4.67, 136.91], 1.36, 'pier')
  space.deck(188.07, 134.23, 2.14, 6.77, 4.67, 'wood', 3.52)
  space.deck(
    188.07,
    134.03,
    2.39,
    3.96,
    (px) => 6.68 + 0.83 * Math.sqrt(1 - clamp(((px - 188.07) / 1.21) ** 2)),
    'wood',
    6.81
  )
  path([269.5, 9, 96], [279.5, 7.39, 96], 3.61, 'step')
  pad(248.3, 96, 5.23, 5, 5, 4, true)
  path([256.5, 9, 96], [250.8, 5.23, 96], 3.89, 'step')
  path([192, 7.6, 166], [232, 7.6, 166], 5.8, 'stone')
  // Three gates, advancing roof lines, and two different heights of side halls.
  house(0, -45, 118, 53.4, 14.1, 19.5, 'gate', 2, '太清仙门')
  house(0, -104, 130, 61.2, 27.2, 25.5, 'sanctum', 2, '上清宝殿')
  house(0, -176.5, 152, 38, 31, 15.3, 'tower', 6, '九霄台')
  for (const s of [-1, 1]) {
    house(s * 44.4, -44, 118, 23.9, 18.3, 12.6, 'tower', 3)
    house(s * 49.6, -72, 121, 22.8, 10.7, 9.5, 'gallery', 1, undefined, (-s * Math.PI) / 2)
    house(s * 47.2, -100, 130, 19.6, 16.9, 13.15, 'hall', 1, undefined, (-s * Math.PI) / 2)
    house(s * 47.2, -121, 130, 21.5, 17.2, 11.7, 'tower', 3)
    house(s * 13.1, 44, 112, 11.7, 6.3, 5.8, 'gallery', 1, undefined, (-s * Math.PI) / 2)
  }
  house(0, 62, 112, 18, 7.4, 9.2, 'gate', 1, '望阙台', Math.PI)
  house(51, 55, 112, 8.1, 8.1, 5.4, 'kiosk')
  house(101, -89, 132, 32, 27, 15.6, 'tower', 5, '摘星阁')
  house(-103, -83, 109, 45, 25, 16.6, 'hall', 2, '藏云殿')
  house(-103, -54, 109, 24, 8, 10.6, 'gate', 1)
  house(-106, 26, 103, 14, 12, 7.4, 'kiosk', 2, '观澜亭')
  house(68, -3, 98, 21.2, 20.2, 9.8, 'tower', 3)
  house(-158, -158, 143, 24.7, 23.8, 12.6, 'tower', 5)
  house(132, -151, 166, 23, 21.2, 11.3, 'tower', 4)
  house(-188, -25, 122, 29.4, 17.4, 11.8, 'hall', 2)
  house(-64, 118, 121, 21.8, 21.1, 10.3, 'tower', 4)
  house(42, -213, 185, 22.2, 21.2, 10.9, 'tower', 4)
  house(263, 96, 9, 8.8, 8.8, 5.7, 'kiosk', 1, '听泉亭', -Math.PI / 2)
  const rails = boundaries({ terraces, roads }, space)
  return { terraces, roads, halls, rails }
}
