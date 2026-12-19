import * as T from 'three'
import { chambers, localPoint, type Room } from './chambers'
import { Sculpt } from './mesh'
import { clamp } from './math'
import { inlay } from './inlay'
import type { Hall, Layout } from './layout'
import type { Space } from './space'
import type { Painter } from './renderer'
import {
  bench,
  carpet,
  floorLantern,
  pendant,
  scroll,
  shelf,
  stool,
  teaSet,
  vase,
  writingDesk,
  type Craft,
} from './furniture'
import { bell, drum, starGlobe, brazier, zither, altarTable, materia } from './treasures'
import { ContactAtlas } from './contact'
import { buildStairs } from './spiral'
import { drapes } from './drapes'
import { chamberWall } from './chambers'

const art = {
  shelfBlue: shelf(1286),
  shelfGreen: shelf(477),
  shelfRed: shelf(6213),
  bamboo: scroll('bamboo'),
  plum: scroll('plum'),
  herbs: scroll('herbs'),
  poem: scroll('poem'),
  panorama: scroll('landscape'),
  starMap: scroll('stars'),
  peonies: vase(true),
  jar: vase(false),
  bench,
  carpet,
  floorLantern,
  pendant,
  stool,
  teaSet,
  writingDesk,
  bell,
  drum,
  starGlobe,
  brazier,
  zither,
  altarTable,
  materia,
  compass: (g: Sculpt) => inlay(g, 1.86, true),
} satisfies Record<string, Craft>
type ObjectName = keyof typeof art
const sizes: Partial<Record<ObjectName, [number, number, number]>> = {
  shelfBlue: [2.59, 0.59, 3.31],
  shelfGreen: [2.59, 0.59, 3.31],
  shelfRed: [2.59, 0.59, 3.31],
  materia: [2.92, 0.73, 3.57],
  bench: [2.47, 0.59, 0.63],
  floorLantern: [0.43, 0.43, 2.24],
  bell: [3.6, 1.55, 4.39],
  drum: [3.53, 1.76, 3.89],
  brazier: [1.93, 1.92, 2.26],
  starGlobe: [2.94, 2.94, 4.04],
  peonies: [0.51, 0.51, 1.16],
  jar: [0.52, 0.52, 0.9],
  teaSet: [2.14, 0.84, 0.745],
  writingDesk: [2.13, 0.84, 1.35],
  zither: [2.14, 0.84, 1.19],
  altarTable: [2.14, 0.84, 1.51],
}
type Place = (
  id: ObjectName,
  x: number,
  z: number,
  yaw?: number,
  scale?: number,
  dy?: number,
  solid?: boolean
) => void

function downstairs(r: Room, put: Place) {
  const { a, b, ceil, floor, kind, well } = r
  const H = ceil - floor
  const large = a > 6.45
  const monument = kind === 'bell' || kind === 'drum'
  const cosmos = kind === 'astronomy'
  const herbs = kind === 'apothecary'
  const music = kind === 'music'
  const meditation = kind === 'meditation'
  const size = clamp((a - 0.44) / 5.41, 0.74, 1.43)
  const rear = -b + 0.334
  if (large && !well && kind === 'library') {
    // Keep a broad central aisle. Study bays line the outer walls and the
    // reading tables look onto the main scroll.
    for (const s of [-1, 1]) {
      for (let j = 0; j < 3; j++)
        put(j % 2 ? 'shelfGreen' : 'shelfRed', s * (6.91 + j * 2.188), rear + 0.422, 0, 0.811)
      for (const t of [-1, 1]) {
        const x = s * (a * 0.575)
        const z = t * 3.08 + 0.442
        put('writingDesk', x, z, Math.PI)
        put('carpet', x, z + 0.279, 0, 0.667, 0.018)
        put('stool', x, z + 1.084)
        put('floorLantern', x + s * 1.646, z, 0.04, 0.823)
      }
      put('teaSet', s * (a * 0.843), b - 0.968, 0)
      put('peonies', s * (a * 0.754), b - 1.012)
    }
  }
  const wideHeight = Math.min(4.27, Math.max(2.77, H * 0.491))
  // Leave the centre of the atrium free for flight, even on small peaks.
  if (well > 0) put('compass', 0, 0, 0, Math.min(1, well * 0.592), 0.018)
  else put('carpet', 0, 0.47, Math.PI * 0.5, Math.min(1.43, b * 0.38), 0.013)
  if (monument) {
    put(kind, 0, -b + 1.26, 0, 0.865)
    put('carpet', 0, -b + 1.46, 0, 1.09, 0.014)
    for (const s of [-1, 1]) put(s > 0 ? 'plum' : 'bamboo', s * 2.87, rear, 0, 0.881, 3.11)
  } else if (cosmos) {
    put('starMap', 0, rear, 0, Math.min(1.39, size), wideHeight + 0.59)
    put('starGlobe', 0, -b + 2.17, 0, Math.min(1, size))
    for (const s of [-1, 1]) {
      const z = b * 0.13
      put('writingDesk', s * (a - 2.324), z, -s * Math.PI * 0.5, 0.94)
      put('stool', s * (a - 3.24), z, 0, 0.79)
    }
  } else if (herbs) {
    put('herbs', 0, rear, 0, 1.06, wideHeight)
    const sx = Math.min(1, (a - 1.368) / 3.34)
    for (const s of [-1, 1]) put('materia', s * (a * 0.59), -b + 0.72, 0, sx)
    put('brazier', 0, -b + 1.52, 0, Math.min(0.96, (b - 0.68) / 3.16))
  } else if (music) {
    put('panorama', 0, rear, 0, Math.min(1.22, size), wideHeight)
    put('zither', 0, -b + 1.637, 0, 1.41)
    put('stool', 0, -b + 2.792, 0, 0.81)
    for (const s of [-1, 1]) put('peonies', s * 2.16, -b + 1.371, 0, 1.16)
  } else if (meditation) {
    put('poem', 0, rear, 0, 1.12, wideHeight)
    put('altarTable', 0, -b + 1.08, 0, 1.26)
    for (const s of [-1, 1]) {
      put(s < 0 ? 'bamboo' : 'plum', s * 1.853, rear, 0, 0.87, wideHeight - 0.13)
      put('stool', s * 1.87, -b + 2.1, 0, 0.866)
    }
  } else {
    const panel = Math.min(1.438, size + 0.12)
    put('panorama', 0, rear, 0, panel, wideHeight)
    put('writingDesk', 0, -b + 1.716, 0, Math.min(1.41, size + 0.25))
    put('stool', 0, -b + 0.762, 0, 0.764)
    put('carpet', 0, -b + 1.741, 0, 1.22, 0.016)
    for (const s of [-1, 1]) {
      const dx = Math.min(a - 1.43, panel * 2.66 + 1.5)
      put(s < 0 ? 'shelfRed' : 'shelfBlue', dx * s, -b + 0.7, 0, large ? 1.17 : 0.914)
      if (a > 7.87) put(s < 0 ? 'plum' : 'poem', s * (a - 1.75), rear, 0, 0.881, wideHeight - 0.12)
      put('peonies', s * 2.277, -b + 0.79, 0, 1.04)
    }
  }
  for (const s of [-1, 1]) {
    const theta = (-s * Math.PI) / 2
    // Cabinets and scrolls stand off the wall just far enough to clear the
    // skirting. Keep the two leaves of the entry doors clear.
    const storage = kind === 'library' || kind === 'study' || herbs || cosmos
    const shelfCount = b > 5.34 ? 3 : b > 4.13 ? 2 : 1
    const shelfWidth = herbs ? 2.92 : 2.68
    const shelfScale = Math.min(1.18, (b * 2 - 2.55) / (shelfCount * shelfWidth))
    const span = shelfWidth * shelfScale
    if (storage) {
      for (let j = 0; j < shelfCount; j++) {
        const id = herbs ? 'materia' : (j + (s > 0 ? 1 : 0)) % 2 === 0 ? 'shelfBlue' : 'shelfGreen'
        put(id, s * (a - 0.312 - 0.354 * shelfScale), 0.259 + span * (j - (shelfCount - 1) / 2), theta, shelfScale)
      }
      if (large && (kind !== 'library' || well)) {
        put(kind === 'library' ? 'writingDesk' : 'teaSet', s * (a * 0.621), b * 0.211, theta, 1)
        put('stool', s * (a * 0.621 - 1.01), b * 0.211, 0, 0.813)
        put('carpet', s * (a * 0.621 - 0.46), b * 0.211, theta, 0.876, 0.015)
      }
    } else {
      put(s < 0 ? 'bamboo' : music ? 'poem' : 'plum', s * (a - 0.34), -0.15, theta, 0.94, Math.max(2.55, H * 0.433))
      if (!monument) put('bench', s * (a - 0.71), 0.04, theta, 1)
      else put('peonies', s * (a - 0.866), 0.43, theta, 1)
    }
    const X = large ? Math.min(a * 0.485, 4.2) : a - 0.98
    const L = H > 8.1 ? 1.161 : 0.904
    put('floorLantern', s * X, b - 1.24, 0, L)
    if (a > 5.99 || monument) put('floorLantern', s * (monument ? 2.57 : 2.906), -b + 1.824, 0, 1.035)
    for (const k of [-1, 1]) {
      const x = a > 6.12 ? Math.max(3.45, a * 0.604) : a - 0.91
      const scale = clamp(H * 0.159, 0.78, 1.43)
      put('pendant', s * x, k * (b - 1.11), 0, scale, H - 0.254)
    }
  }
}
function gallery(r: Room, put: Place) {
  const { a, b, ceil, floor, i, kind, gap } = r
  const h = ceil - floor
  const scrollSize = Math.min(0.977, h / 4.52)
  const type = kind === 'astronomy' ? 'starMap' : i % 2 ? 'panorama' : 'poem'
  put(type, 0, -b + 0.33, 0, scrollSize, h * 0.5)
  for (const s of [-1, 1]) {
    const theta = (-s * Math.PI) / 2
    const tall = a > 4.26 && h > 3.51
    if (tall) {
      const sx = Math.min(0.921, (h - 0.38) / 3.56, (b * 2 - 1.34) / 3)
      const count = b > 4.03 ? 2 : 1
      for (let j = 0; j < count; j++) {
        put(
          kind === 'apothecary' ? 'materia' : (i + j + s) % 2 === 0 ? 'shelfRed' : 'shelfGreen',
          s * (a - 0.68),
          (j - (count - 1) * 0.5) * sx * 2.76,
          theta,
          sx
        )
      }
    } else put(s > 0 ? 'plum' : 'bamboo', s * (a - 0.335), 0, theta, scrollSize, h * 0.49)
    const size = Math.min(0.914, h / 3.45)
    put('pendant', s * (a - 0.791), b - 0.839, 0, size, h - 0.29)
    if (b - gap > 2.28) put('floorLantern', s * (gap + 0.757), -b + 0.83, 0, Math.min(0.832, h / 3.57))
  }
  if (b - gap > 2.46 && a > 4.08) put(i % 2 ? 'teaSet' : 'writingDesk', 0, -b + 1.01, 0, 0.814)
}
function porch(h: Hall, put: Place) {
  if (h.style === 'kiosk') {
    const dx = h.w * 0.285
    put('teaSet', -dx, 0, Math.PI * 0.5, h.w < 9 ? 0.864 : 1.077)
    put('carpet', -dx, 0, Math.PI * 0.5, h.w < 9 ? 0.764 : 0.92)
    for (const s of [-1, 1]) {
      put('stool', -dx, 1.36 * s, 0, 0.728)
      put('pendant', s * h.w * 0.321, -h.d * 0.297, 0, 0.842, h.h - 0.37)
    }
    put('bench', dx, 0.11, -Math.PI / 2, h.w < 9 ? 0.823 : 1.13)
    put('peonies', dx, -h.d * 0.224, 0, 0.871)
  } else if (h.style === 'gallery') {
    const n = h.w > 18 ? 4 : 1
    for (let i = 0; i < n; i++) {
      const x = h.w * 0.683 * ((i + 0.5) / n - 0.5)
      put('bench', x, -h.d * 0.288, 0, 1.04)
      put('pendant', x, -h.d * 0.27, 0, 0.721, h.h - 0.27)
      if (n > 1) put(i % 2 ? 'jar' : 'peonies', x - 1.913, -h.d * 0.279, 0, 0.878)
    }
  } else if (h.style === 'gate') {
    for (const k of [-1, 1]) put('pendant', k * h.w * 0.25, 0.0, 0, h.h * 0.105, h.h - 0.191)
  } else if (h.style === 'sanctum') {
    for (const s of [-1, 1]) {
      put('starMap', 21.725 * s, 0, -s * Math.PI * 0.5, 2.168, 11.87)
      for (const k of [-1, 1]) {
        put('pendant', s * 13.955, k * 6.15, 0, 2.61, 21.828)
        put(k < 0 ? 'peonies' : 'jar', s * 13.52, k * 4.615, 0, 1.986)
      }
    }
  }
}

// Build each prop once. Rooms reuse the same buffers, and only nearby
// interiors enter the draw list. Contact shapes remain active at any distance.
export function furnishing(painter: Painter, plan: Layout, space: Space) {
  const contact = new ContactAtlas()
  let roomIndex = -1
  painter.shared.roomShadow.value = contact.texture
  const library = new Map<ObjectName, { geo: T.BufferGeometry; lights: number[][] }>()
  const placed: { group: T.Group; h: Hall; floor: number; ceil: number }[] = []
  const furnish = (h: Hall, r?: Room, upper?: Room) => {
    if (r) roomIndex++
    const g = new T.Group()
    g.name = (h.plaque || '亭廊') + ' · 陈设 ' + ((r?.i || 0) + 1)
    const floor = r?.floor ?? h.y
    g.rotation.y = h.yaw
    g.position.set(h.x, floor, h.z)
    const put: Place = (id, x, z, yaw = 0, scale = 1, dy = 0, solid = true) => {
      if (id === 'teaSet') scale = 0.71
      else if (id === 'writingDesk') scale = 0.704
      else if (id === 'zither') scale = 0.629
      else if (id === 'bench') scale = 0.664
      else if (id === 'stool') scale = 0.615
      else if (id === 'peonies' || id === 'jar' || id === 'altarTable') scale *= 0.769
      else if (id === 'floorLantern') scale *= 0.819
      else if (id === 'materia' || id.startsWith('shelf')) scale = Math.min(scale, 0.82)
      if (r?.stair) {
        const { outer } = r.stair
        const rotated = Math.abs(Math.sin(yaw)) > 0.5
        const w = (sizes[id]?.[rotated ? 1 : 0] ?? 0.95) * scale * 0.5
        const d = (sizes[id]?.[rotated ? 0 : 1] ?? 0.95) * scale * 0.5
        const distance = Math.hypot(Math.max(0, Math.abs(x) - w), Math.max(0, Math.abs(z) - d))
        if (
          distance < outer + 0.187 &&
          id !== 'compass' &&
          id !== 'carpet' &&
          id !== 'bell' &&
          id !== 'drum' &&
          id !== 'starGlobe'
        )
          return
        if (x < 0 && z > 0 && Math.abs(Math.atan2(-x, z) - 0.76) < 0.47 && dy < 1.85) return
      }
      let asset = library.get(id)
      if (!asset) {
        const pen = new Sculpt()
        art[id](pen)
        asset = { geo: pen.geometry(), lights: pen.lights }
        library.set(id, asset)
      }
      const obj = new T.Mesh(asset.geo, painter.surface)
      obj.position.set(x, dy, z)
      obj.rotation.y = yaw
      obj.scale.setScalar(scale)
      obj.name = id
      if (asset.lights.length) obj.userData.lamps = asset.lights
      g.add(obj)
      const dim = sizes[id]
      if (r && dy < 0.15) {
        if (id === 'stool') contact.paint(r, roomIndex, x, z, scale, scale, 0.44, true)
        else if (dim) {
          const [w, d, height] = dim,
            across = Math.abs(Math.sin(yaw)) > 0.5
          const round = ['peonies', 'jar', 'brazier', 'starGlobe', 'floorLantern'].includes(id)
          const open = ['bench', 'teaSet', 'zither', 'writingDesk', 'altarTable', 'bell', 'drum'].includes(id)
          contact.paint(
            r,
            roomIndex,
            x,
            z,
            (across ? d : w) * scale,
            (across ? w : d) * scale,
            height * scale,
            round,
            open
          )
        }
      }
      if (!solid || !dim) return
      const [w, d, height] = dim
      const p = localPoint(h, x, z)
      const rotated = Math.abs(Math.sin(yaw + h.yaw)) > 0.5
      const W = (rotated ? d : w) * scale,
        D = (rotated ? w : d) * scale,
        Y = floor + dy,
        top = Y + height * scale
      if (id === 'bench') {
        space.deck(p.x, p.z, W, D, top, 'wood', Y)
      } else {
        space.box(p.x, p.z, W, D, Y, top, height > 1.42)
        if (height > 1) space.deck(p.x, p.z, W, D, top, 'wood', Y + 0.021)
      }
    }
    if (r) {
      if (!r.i) downstairs(r, put)
      else gallery(r, put)
    } else porch(h, put)
    if (r && !r.stair && r.i === 0) {
      const cloth = new Sculpt()
      drapes(cloth, r)
      cloth.build(g, painter.surface, '织金帷幕')
      const width = r.a > 9.77 ? 3.465 : 2.06
      const axis = clamp(
        r.a * (r.kind === 'music' ? 0.612 : r.kind === 'library' || r.kind === 'study' ? 0.521 : 0.553),
        3.39,
        7.84
      )
      for (const s of [-1, 1])
        chamberWall(
          space,
          h,
          s * (axis + width * 0.737),
          -r.b + (r.a > 9.77 ? 2.632 : 1.486),
          0.39,
          0.39,
          floor,
          r.ceil
        )
    }
    if (r?.stair) {
      const stairs = new Sculpt().frame(0, -floor, 0)
      buildStairs(stairs, r, upper)
      if (stairs.size) stairs.build(g, painter.surface, '盘云螺旋梯 · ' + (r.i + 1))
    }
    painter.scene.add(g)
    placed.push({ group: g, h, floor, ceil: r?.ceil ?? floor + h.h })
  }
  for (const h of plan.halls) {
    const set = chambers(h)
    if (set.length) for (const room of set) furnish(h, room, set[room.i + 1])
    else furnish(h)
  }
  return (eye: T.Vector3, factor: number) => {
    for (const { group, h, floor, ceil } of placed) {
      const dx = Math.max(0, Math.abs(eye.x - h.x) - Math.max(h.w, h.d) * 0.53)
      const dz = Math.max(0, Math.abs(eye.z - h.z) - Math.max(h.w, h.d) * 0.53)
      const dy = Math.max(0, floor - eye.y, eye.y - ceil)
      const limit = (h.style === 'tower' || h.style === 'hall' ? 22 : 31) * factor + 5
      group.visible = dx * dx + dz * dz + dy * dy * 2.43 < limit * limit
    }
  }
}
