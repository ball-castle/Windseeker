import { TOWER_TAPER } from './scale'
import { stairPlan, stairContacts } from './spiral'
import type { Hall } from './layout'
import { eaves, type Eave } from './roofs'
import type { Space } from './space'

export type Purpose =
  'library' | 'bell' | 'drum' | 'apothecary' | 'music' | 'astronomy' | 'study' | 'tea' | 'meditation'
export function purpose(h: Hall): Purpose {
  if (h.style === 'kiosk') return 'tea'
  if (h.z === -44) return h.x < 0 ? 'bell' : 'drum'
  if (h.z === -100) return h.x < 0 ? 'apothecary' : 'music'
  if (h.z === -121) return h.x < 0 ? 'study' : 'meditation'
  if (h.x === -103 || h.x === 0) return 'library'
  if (h.x === 101 || h.x === 42 || h.x === -158) return 'astronomy'
  if (h.x === -188) return 'study'
  if (h.x === 132) return 'apothecary'
  if (h.x === 68) return 'music'
  return 'meditation'
}
export function houseName(h: Hall) {
  if (h.plaque) return h.plaque
  if (h.z === -44) return h.x < 0 ? '晨钟楼' : '暮鼓楼'
  if (h.z === -100) return h.x < 0 ? '百草斋' : '听弦堂'
  if (h.z === -121) return h.x < 0 ? '砚雨楼' : '静心阁'
  if (h.style === 'gallery') return h.z === 44 ? '回风廊' : '白玉廊'
  if (h.x === -158) return '天枢阁'
  if (h.x === 132) return '青囊阁'
  if (h.x === -188) return '洗墨轩'
  if (h.x === -64) return '抱朴楼'
  if (h.x === 42) return '望辰台'
  if (h.x === 68) return '鸣琴阁'
  if (h.x === 51) return '望湖亭'
  return '藏云山门'
}

export function chambers(h: Hall, roofs = eaves(h)) {
  const tower = h.style === 'tower'
  if (!tower && h.style !== 'hall') return []
  const width = h.w * 0.447 * 0.813,
    depth = h.d * 0.424 * 0.79
  const stair = tower ? stairPlan(h) : null
  const well = stair?.outer ?? 0
  return roofs.slice(0, tower ? h.tiers : 1).map((roof, i) => {
    const s = tower ? TOWER_TAPER ** i : 1
    const a = width * s,
      b = depth * s
    const e = roofs[i - 1]
    const floor = i === 0 ? h.y + 0.173 : e.y + Math.max(h.h * 0.14, 0.415 * e.rise + 0.19 * e.horn + 0.217)
    const ceil = roof.y - 0.307
    const opening = Math.min(2.46, a * 0.45, Math.max(1.46, h.w * 0.123))
    const lintel = i ? Math.max(2.06, (ceil - floor) * 0.812) : Math.min(5.82, h.h * 0.655)
    const gap = i ? well : 0
    return { h, a, b, floor, ceil, opening, lintel, gap, well, i, roof, kind: purpose(h), stair }
  })
}
export type Room = ReturnType<typeof chambers>[number]

export function localPoint(h: Hall, x: number, z: number) {
  const c = Math.cos(h.yaw),
    s = Math.sin(h.yaw)
  return { x: h.x + c * x + s * z, z: h.z - s * x + c * z }
}

export function chamberWall(
  space: Space,
  h: Hall,
  x: number,
  z: number,
  w: number,
  d: number,
  low: number,
  high: number,
  camera = true
) {
  const p = localPoint(h, x, z)
  if (Math.abs(Math.sin(h.yaw)) > 0.5) space.box(p.x, p.z, d, w, low, high, camera)
  else space.box(p.x, p.z, w, d, low, high, camera)
}

// In between stories, the tiled skirt ends at the next timber gallery.
// Use one contact for the sloping outer eave and its level interior floor.
export function tierContact(
  space: Space,
  room: Room,
  upper: Room | undefined,
  roof: Eave,
  surface: (x: number, z: number) => number
) {
  const { h, a, b, opening, lintel, i, floor } = room
  const across = Math.abs(Math.sin(h.yaw)) > 0.5
  const lo = i ? floor - 0.19 : h.y
  for (const s of [-1, 1]) {
    chamberWall(space, h, a * s, 0, 0.39, 2 * b + 0.23, lo, roof.y)
    chamberWall(space, h, s * (a + opening) * 0.5, b, a - opening, 0.45, lo, roof.y)
    if (i === 0) {
      const w = Math.min(opening * 0.94, 1.74)
      for (let j = 0; j < 6; j++) {
        const u = (j + 0.5) / 6
        chamberWall(space, h, s * (opening + 0.32 * u * w), b + 0.948 * u * w, 0.191, w * 0.213, lo, floor + lintel)
      }
    }
  }
  chamberWall(space, h, 0, -b, 2 * a, 0.41, lo, roof.y)
  chamberWall(space, h, 0, b, 2 * opening, 0.43, floor + lintel, roof.y)
  if (i === 0)
    space.deck(h.x, h.z, 2 * (across ? b : a) + 0.79, 2 * (across ? a : b) + 0.79, floor, 'wood', h.y - 0.12)
  if (i > 0) chamberWall(space, h, 0, b, 2 * opening, 0.16, floor - 0.19, floor + 0.85, false)
  if (upper) stairContacts(space, room, upper)
  const occupied = (x: number, z: number) => {
    if (!upper) return true
    return (x - h.x) ** 2 + (z - h.z) ** 2 >= upper.gap ** 2
  }
  const level = (x: number, z: number) => {
    if (!occupied(x, z)) return -Infinity
    if (upper && Math.abs(x - h.x) < upper.a + 0.18 && Math.abs(z - h.z) < upper.b + 0.18) return upper.floor
    return surface(x, z)
  }
  const soffit = (x: number, z: number) => (occupied(x, z) ? room.ceil : Infinity)
  space.deck(
    h.x,
    h.z,
    2 * (across ? roof.zSpan : roof.xSpan),
    2 * (across ? roof.xSpan : roof.zSpan),
    level,
    upper ? 'wood' : 'tile',
    soffit
  )
}
