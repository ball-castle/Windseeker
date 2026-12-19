import { clamp, v3 } from './math'
import type { Anchor } from './land'
import type { Point3 } from './journey'

export const trialStart: Anchor = { x: 0, y: 124, z: 30, yaw: 0, pitch: 0.044 }
const path = [
  [0, 125, 0],
  [17, 134, -24],
  [53, 143, -21],
  [91, 139, -3],
  [98, 122, 46],
  [106, 98, 99],
  [134, 76, 152],
  [185, 51, 184],
  [225, 35, 179],
  [243, 24, 146],
  [234, 17, 104],
  [231, 14, 62],
]
export const gates = path.map(([x, y, z], i) => {
  const next = path[i + 1] || path[i]
  const prev = path[i - 1] || [trialStart.x, trialStart.y, trialStart.z]
  const normal = v3(next[0] - prev[0], 0, next[2] - prev[2]).normalize()
  return { x, y, z, normal, radius: i === path.length - 1 ? 7.45 : 8.38 }
})
export type Gate = (typeof gates)[number]

// Intersect the character's swept torso with a shallow disk, even on frames
// in which a full-speed dash moves from one side to the other.
export function crossing(a: Point3, b: Point3, gate: Gate) {
  const { x, y, z, radius, normal: n } = gate
  const front = (a.x - x) * n.x + (a.z - z) * n.z
  const back = (b.x - x) * n.x + (b.z - z) * n.z
  if (Math.min(front, back) > 1.16 || Math.max(front, back) < -1.16) return -1
  const u = Math.abs(front - back) < 1e-7 ? 1 : clamp(front / (front - back))
  const side = (a.x + (b.x - a.x) * u - x) * n.z - (a.z + (b.z - a.z) * u - z) * n.x
  const h = a.y + (b.y - a.y) * u + 0.93 - y
  return side * side + h * h < (radius + 0.18) ** 2 ? u : -1
}
export function clockText(time: number) {
  const n = Math.floor(time * 100 + 0.00001)
  const pad = (v: number) => String(v).padStart(2, '0')
  return pad(Math.floor(n / 6000)) + ':' + pad(Math.floor(n / 100) % 60) + '.' + pad(n % 100)
}

export class Trial {
  active = false
  passed = 0
  elapsed = 0
  flash = 0
  private previous = v3()
  get current() {
    return this.active ? gates[this.passed] : undefined
  }
  begin() {
    this.active = true
    this.passed = 0
    this.flash = this.elapsed = 0
    this.previous.set(trialStart.x, trialStart.y, trialStart.z)
  }
  cancel() {
    this.active = false
    this.passed = 0
    this.flash = 0
  }
  advance(dt: number, pos: Point3, flying: boolean) {
    this.flash = Math.max(0, this.flash - dt)
    const gate = this.current
    if (!gate) return
    const u = flying ? crossing(this.previous, pos, gate) : -1
    this.previous.set(pos.x, pos.y, pos.z)
    if (u < 0) {
      if (this.passed) this.elapsed += dt
      return
    }
    this.passed++
    this.flash = 0.56
    if (this.passed === gates.length) {
      this.elapsed += dt * u
      this.active = false
      return 'finish'
    }
    this.elapsed += dt * (this.passed === 1 ? 1 - u : 1)
    return 'pass'
  }
}
