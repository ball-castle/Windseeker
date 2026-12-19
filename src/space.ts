import { Land, LAKE } from './land'
import { UNIT } from './scale'
import { clamp, dist, v3 } from './math'
import type { Vector3 } from 'three'

export type Surface = 'grass' | 'rock' | 'stone' | 'wood' | 'water' | 'tile'
export interface Deck {
  x: number
  z: number
  w: number
  d: number
  top: (x: number, z: number) => number
  material: Surface
  bottom: (x: number, z: number) => number
}
export interface Collider {
  x: number
  z: number
  w: number
  d: number
  low: number
  high: number
  round: boolean
  camera: boolean
}
type Row = { floors: Deck[]; walls: Collider[] }
export const WALK_HEIGHT = 1.8 * UNIT,
  BODY_RADIUS = 0.28 * UNIT,
  STEP = 0.298
const cell = (x: number, z: number) => Math.floor(x / 12) * 4096 + Math.floor(z / 12)

// Decks have separate upper and lower surfaces, so the space between a
// bridge and its river remains navigable from every direction.
export class Space {
  readonly land = new Land()
  private cells = new Map<number, Row>()
  readonly floors: Deck[] = []
  readonly walls: Collider[] = []
  private each(x: number, z: number, w: number, d: number, fn: (a: Row) => void) {
    for (let i = Math.floor((x - w * 0.5 - 1) / 12); i <= Math.floor((x + w * 0.5 + 1) / 12); i++)
      for (let j = Math.floor((z - d * 0.5 - 1) / 12); j <= Math.floor((z + d * 0.5 + 1) / 12); j++) {
        const k = i * 4096 + j
        let c = this.cells.get(k)
        if (!c) this.cells.set(k, (c = { floors: [], walls: [] }))
        fn(c)
      }
  }
  deck(
    x: number,
    z: number,
    w: number,
    d: number,
    y: number | Deck['top'],
    material: Surface = 'stone',
    bottom: number | Deck['bottom'] = -Infinity
  ) {
    const floor: Deck = {
      x,
      z,
      w,
      d,
      top: typeof y === 'number' ? () => y : y,
      material,
      bottom: typeof bottom === 'number' ? () => bottom : bottom,
    }
    this.floors.push(floor)
    this.each(x, z, w, d, (c) => c.floors.push(floor))
  }
  box(x: number, z: number, w: number, d: number, low: number, high: number, camera = true, round = false) {
    const obstacle = { x, z, w, d, low, high, round, camera }
    this.walls.push(obstacle)
    this.each(x, z, w, d, (c) => c.walls.push(obstacle))
  }
  pole(x: number, z: number, r: number, low: number, high: number, camera = false) {
    this.box(x, z, 2 * r, 2 * r, low, high, camera, true)
  }
  sample(x: number, z: number, y = Infinity) {
    const h = this.land.height(x, z)
    let ground = Math.max(LAKE, h),
      surface: Surface = h < LAKE ? 'water' : 'grass'
    const a = this.cells.get(cell(x, z))
    if (a)
      for (const f of a.floors) {
        if (Math.abs(x - f.x) > f.w * 0.5 || Math.abs(z - f.z) > f.d * 0.5) continue
        const top = f.top(x, z)
        if (top >= ground && (top <= y + STEP || y >= f.bottom(x, z))) {
          ground = top
          surface = f.material
        }
      }
    return { ground, surface }
  }
  ceiling(x: number, z: number, y: number) {
    const a = this.cells.get(cell(x, z))
    let result = Infinity
    if (a) {
      for (const f of a.floors) {
        if (Math.abs(x - f.x) > f.w * 0.5 || Math.abs(z - f.z) > f.d * 0.5) continue
        const low = f.bottom(x, z)
        if (low > y + 0.01 && low < result) result = low
      }
      for (const b of a.walls) {
        if (b.low <= y + 0.01 || b.low >= result || !b.camera) continue
        if (Math.abs(x - b.x) < b.w * 0.5 && Math.abs(z - b.z) < b.d * 0.5) result = b.low
      }
    }
    return result
  }
  // Resolve against nearby vertical faces. Solve both axes so walking into
  // a column at a shallow angle slides gently along its edge.
  move(pos: Vector3, dx: number, dz: number, air: boolean, dy: number) {
    let x = pos.x + dx,
      z = pos.z + dz
    const y = pos.y
    const a = this.cells.get(cell(x, z))
    const r = BODY_RADIUS
    if (a)
      for (const b of a.walls) {
        if (y + WALK_HEIGHT <= b.low || y >= b.high - 0.03) continue
        if (Math.abs(b.x - x) > b.w * 0.5 + r || Math.abs(b.z - z) > b.d * 0.5 + r) continue
        if (b.round) {
          const s = dist(x - b.x, z - b.z)
          if (s < b.w * 0.5 + r && s > 0.00001) {
            x = b.x + ((x - b.x) * (b.w * 0.5 + r)) / s
            z = b.z + ((z - b.z) * (b.w * 0.5 + r)) / s
          }
        } else {
          const sx = b.w * 0.5 + r - Math.abs(x - b.x),
            sz = b.d * 0.5 + r - Math.abs(z - b.z)
          if (sx < sz) x += x >= b.x ? sx : -sx
          else z += z >= b.z ? sz : -sz
        }
      }
    let g = this.sample(x, z, y)
    const permitted = (px: number, pz: number, sample: ReturnType<Space['sample']>) => {
      const natural = sample.surface === 'grass' || sample.surface === 'rock'
      const step = natural ? Math.min(STEP, dist(px - pos.x, pz - pos.z) * 1.38 + 0.001) : STEP
      const limit = air ? y + Math.max(0.071, dy + 0.046) : y + step
      if (sample.ground > limit) return false
      return this.ceiling(px, pz, y) >= Math.max(y, sample.ground) + WALK_HEIGHT - 0.002
    }
    if (!permitted(x, z, g)) {
      const ax = this.sample(x, pos.z, y),
        az = this.sample(pos.x, z, y)
      const clearZ = permitted(pos.x, z, az)
      if (permitted(x, pos.z, ax) && (!clearZ || Math.abs(dx) > Math.abs(dz))) {
        z = pos.z
        g = ax
      } else if (clearZ) {
        x = pos.x
        g = az
      } else {
        x = pos.x
        z = pos.z
        g = this.sample(x, z, y)
      }
    }
    pos.x = x
    pos.z = z
    return { ...g, ceiling: this.ceiling(x, z, y) }
  }
  isInside(x: number, y: number, z: number, r: number) {
    if (y < Math.max(this.land.height(x, z), LAKE) + r) return true
    const a = this.cells.get(cell(x, z))
    if (!a) return false
    for (const b of a.walls) {
      if (!b.camera || y < b.low - r || y > b.high + r) continue
      if (Math.abs(x - b.x) <= b.w * 0.5 + r && Math.abs(z - b.z) <= b.d * 0.5 + r) return true
    }
    for (const f of a.floors) {
      if (Math.abs(x - f.x) > f.w * 0.5 + r || Math.abs(z - f.z) > f.d * 0.5 + r) continue
      if (y < f.top(x, z) + r && y > f.bottom(x, z) - r) return true
    }
    return false
  }
  private ray = v3()
  boom(origin: Vector3, dir: Vector3, length: number) {
    const delta = 0.16
    for (let d = 0.19; d < length; d += delta) {
      const p = this.ray.copy(origin).addScaledVector(dir, d)
      if (this.isInside(p.x, p.y, p.z, 0.16)) return clamp(d - 0.17, 0.32, length)
    }
    return length
  }
}
