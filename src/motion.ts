import { type Anchor, HOME } from './land'
import { angleDelta, clamp, damping, dist, mix, smooth, v3 } from './math'
import { WALK_HEIGHT, type Space, type Surface } from './space'
import { WALK_SPEED, RUN_SPEED, UNIT } from './scale'

export type Mode = 'ground' | 'jump' | 'flight' | 'landing'
export type Controls = {
  x: number
  z: number
  lift: number
  fast: boolean
  slow: boolean
  jump: boolean
  fly: boolean
  orbit: number
  tilt: number
}
export function emptyControls(): Controls {
  return { x: 0, z: 0, lift: 0, fast: false, slow: false, jump: false, fly: false, orbit: 0, tilt: 0 }
}
export type MotionEvent = 'takeoff' | 'jump' | 'land' | 'dash' | 'step' | 'edge'
export class Motion {
  readonly pos = v3()
  readonly vel = v3()
  readonly eye = v3()
  readonly look = v3()
  private readonly boomDir = v3()
  private readonly focus = v3()
  yaw = 0
  pitch = 0.05
  facing = 0
  zoom = 1
  fov = 54
  boomLength = 5
  mode: Mode = 'ground'
  surface: Surface = 'stone'
  floor = 0
  stride = 0
  speed = 0
  airBlend = 0
  moveBlend = 0
  banking = 0
  runBlend = 0
  dashBlend = 0
  dip = 0
  private coyote = 0
  private liftTime = 0
  private jumpBuffer = 0
  private cooldown = 0
  private aboveEdge = false
  private previousYaw = 0
  private time = 0
  private verticalLag = 0
  private shelter = 0
  events: MotionEvent[] = []
  constructor(public readonly space: Space) {
    this.reset(HOME)
  }
  get flying() {
    return this.mode === 'flight' || this.mode === 'landing'
  }
  reset(a: Anchor, flying = false) {
    const { ground, surface } = this.space.sample(a.x, a.z, a.y)
    this.mode = flying ? 'flight' : 'ground'
    this.surface = surface
    this.floor = ground
    this.pos.set(a.x, flying ? Math.max(ground + 0.2, a.y) : ground, a.z)
    this.vel.set(0, 0, 0)
    this.yaw = this.facing = this.previousYaw = a.yaw
    this.pitch = a.pitch
    this.airBlend = flying ? 1 : 0
    this.stride = this.speed = this.moveBlend = this.banking = this.runBlend = this.dashBlend = this.dip = 0
    this.coyote = 0.09
    this.liftTime = this.jumpBuffer = this.cooldown = this.verticalLag = 0
    this.events.length = 0
    this.aboveEdge = false
    this.camera(1, true)
  }
  turn(x: number, y: number) {
    this.yaw += x
    this.pitch = clamp(this.pitch + y, -1.05, 1.4)
  }
  private takeOff() {
    this.mode = 'flight'
    this.liftTime = 0.46
    this.vel.y = Math.max(4.4, this.vel.y)
    this.jumpBuffer = 0
    this.events.push('takeoff')
  }
  tick(dt: number, input: Controls) {
    this.events.length = 0
    // Keep contacts stable during a slow frame. Edge-triggered actions are
    // processed exactly once even when the simulation is subdivided.
    const n = Math.max(1, Math.ceil(dt * 120))
    for (let i = 0; i < n; i++) this.step(dt / n, input, i === 0)
    this.camera(dt, false)
  }
  private step(dt: number, c: Controls, first: boolean) {
    this.time += dt
    this.turn(c.orbit * 2.08 * dt, c.tilt * 1.49 * dt)
    const yr = angleDelta(this.yaw, this.previousYaw) / dt
    this.previousYaw = this.yaw
    this.coyote -= dt
    this.liftTime = Math.max(0, this.liftTime - dt)
    this.cooldown = Math.max(0, this.cooldown - dt)
    this.jumpBuffer -= dt
    if (first && c.fly) {
      if (!this.flying) this.takeOff()
      else {
        this.mode = this.mode === 'landing' ? 'flight' : 'landing'
        this.liftTime = 0
      }
    } else if (first && c.jump) {
      if (this.mode === 'jump' && this.coyote <= 0) this.takeOff()
      else if (!this.flying) this.jumpBuffer = 0.13
    }
    if (!this.flying && this.jumpBuffer > 0 && this.coyote > 0) {
      this.jumpBuffer = 0
      this.coyote = 0
      this.mode = 'jump'
      this.vel.y = 6.25
      this.events.push('jump')
    }
    const v = this.vel,
      p = this.pos
    const mag = clamp(dist(c.x, c.z))
    const scale = 1 / Math.max(1, dist(c.x, c.z))
    const sin = Math.sin(this.yaw),
      cos = Math.cos(this.yaw)
    const sx = (sin * c.z + cos * c.x) * scale,
      sz = (-cos * c.z + sin * c.x) * scale
    const fast = c.fast && (mag > 0.1 || Math.abs(c.lift) > 0.1)
    const speed = this.flying ? (fast ? 43 : c.slow ? 4.1 : 17.5) : fast ? RUN_SPEED : c.slow ? 1.62 : WALK_SPEED
    const acceleration = this.flying ? (fast ? 4.2 : 5.8) : this.mode === 'jump' ? 6.5 : 16.5
    const alpha = damping(acceleration, dt)
    v.x = mix(v.x, sx * speed, alpha)
    v.z = mix(v.z, sz * speed, alpha)
    if (this.flying) {
      if (c.lift > 0 && this.mode === 'landing') this.mode = 'flight'
      const rising = this.liftTime > 0 && c.lift >= 0
      const lift = this.mode === 'landing' ? -1 : c.lift
      const gap = Math.max(0, p.y - this.floor)
      const descend = this.mode === 'landing' ? 14 + 17 * smooth(5, 35, gap) : 14
      const rate = lift > 0 ? (fast ? 23 : 10.8) : fast ? Math.max(27, descend) : descend
      const desired = rising
        ? Math.max(6.1, lift * rate)
        : lift * (lift < 0 ? mix(2.6, rate, smooth(0.15, 6, gap)) : rate)
      v.y = mix(v.y, desired, damping(lift < 0 ? 8.2 : 6.6, dt))
      if (gap < 1 && lift < 0) v.y = Math.max(v.y, -(2.8 + gap * 4.8))
      if (p.y > 334) v.y = Math.min(v.y, Math.max(0, (350 - p.y) * 1.65))
    } else v.y = this.mode === 'ground' ? 0 : Math.max(-30, v.y - 15.6 * dt)
    const rad = dist(p.x, p.z - 32)
    if (rad > 391) {
      const nx = p.x / rad,
        nz = (p.z - 32) / rad
      const out = Math.max(0, nx * v.x + nz * v.z)
      const k = smooth(391, 426, rad) * out
      v.x -= k * nx
      v.z -= k * nz
      if (!this.aboveEdge) this.events.push('edge')
      this.aboveEdge = true
    } else if (rad < 375) this.aboveEdge = false
    const px = p.x,
      pz = p.z,
      py = p.y
    const { ground, surface, ceiling } = this.space.move(p, v.x * dt, v.z * dt, this.mode !== 'ground', v.y * dt)
    this.floor = ground
    this.surface = surface
    const groundSnap = this.mode === 'ground' && py - ground <= 0.5
    p.y = Math.min(350, py + v.y * dt)
    if (p.y + WALK_HEIGHT >= ceiling && v.y > 0) {
      p.y = ceiling - WALK_HEIGHT
      v.y = 0
      this.liftTime = 0
    }
    if (p.y <= ground + 0.002 || groundSnap) {
      p.y = ground
      if (this.mode === 'ground') this.verticalLag += py - p.y
      if (this.mode === 'jump' || this.mode === 'landing' || (this.flying && c.lift < 0)) {
        if (v.y < -0.5) {
          this.events.push('land')
          this.dip = clamp(-v.y / 9, 0.36, 1)
        }
        this.mode = 'ground'
      } else if (this.flying && c.lift >= 0) {
        p.y = ground + 0.02
        v.y = Math.max(0, v.y)
      }
      if (this.mode === 'ground') {
        v.y = 0
        this.coyote = 0.11
      }
    } else if (this.mode === 'ground') {
      this.mode = 'jump'
      this.coyote = 0.085
    }
    const actual = dist(p.x - px, p.z - pz) / dt
    this.speed = mix(this.speed, actual, damping(12, dt))
    let target = this.facing
    if (mag > 0.05) target = Math.atan2(sx, -sz)
    else if (this.flying) target = this.yaw
    const turn = angleDelta(target, this.facing)
    this.facing += turn * damping(this.flying ? 8.8 : 15.2, dt)
    const dash = this.flying && this.speed > 24
    if (dash && this.dashBlend < 0.1 && !this.cooldown) {
      this.events.push('dash')
      this.cooldown = 1
    }
    this.banking = mix(
      this.banking,
      clamp(-turn * 0.75 - yr * 0.06, -0.54, 0.54) * smooth(2, 12, this.speed),
      damping(5.7, dt)
    )
    this.airBlend = mix(this.airBlend, this.flying ? 1 : 0, damping(6, dt))
    this.moveBlend = mix(this.moveBlend, smooth(0.04, this.flying ? 11 : 2.35, this.speed), damping(11, dt))
    this.runBlend = mix(this.runBlend, smooth(3.54, 7.46, this.speed), damping(8, dt))
    this.dashBlend = mix(this.dashBlend, clamp((this.speed - 17) / 26), damping(5.1, dt))
    this.dip *= Math.exp(-7 * dt)
    this.verticalLag = clamp(this.verticalLag * Math.exp(-19 * dt), -0.36, 0.36)
    if (this.mode === 'ground') {
      const old = Math.floor(this.stride / Math.PI)
      this.stride += (this.speed * dt * mix(3.38, 2.03, this.runBlend)) / UNIT
      if (Math.floor(this.stride / Math.PI) !== old) this.events.push('step')
    }
  }
  camera(dt: number, reset = false) {
    const cos = Math.cos(this.pitch),
      air = this.airBlend
    this.boomDir.set(-Math.sin(this.yaw) * cos, Math.sin(this.pitch), Math.cos(this.yaw) * cos)
    const extension = air * (1.4 + this.moveBlend * 0.8 + this.dashBlend * 1.35)
    const cap = this.space.ceiling(this.pos.x, this.pos.z, this.pos.y)
    const cover = 1 - smooth(11, 17, cap - this.pos.y)
    this.shelter = mix(this.shelter, cover, reset ? 1 : damping(4, dt))
    const length = (mix(7.43, 5.4, this.shelter) + extension * (1 - this.shelter * 0.8)) * this.zoom
    const height =
      mix(mix(2.19, 2.39, air), 1.8, this.shelter) +
      0.44 * this.dashBlend -
      0.53 * smooth(0.55, 1.37, this.pitch) +
      0.525 * smooth(0.13, 0.8, -this.pitch)
    const fp = this.focus.copy(this.pos)
    fp.y += height + this.verticalLag - 0.12 * this.dip + 0.035 * Math.sin(this.time * 2) * air
    fp.y = Math.min(fp.y, cap - 0.18)
    const allowed = this.space.boom(fp, this.boomDir, length)
    if (reset || allowed < this.boomLength) this.boomLength = allowed
    else this.boomLength = mix(this.boomLength, allowed, damping(6, dt))
    this.eye.copy(fp).addScaledVector(this.boomDir, this.boomLength)
    this.eye.y = Math.max(this.eye.y, this.space.land.height(this.eye.x, this.eye.z) + 0.24)
    this.look.copy(this.eye).addScaledVector(this.boomDir, -1)
    this.fov = mix(
      this.fov,
      50 + 4 * this.shelter + 2 * this.runBlend + 8 * air + 10 * this.dashBlend,
      reset ? 1 : damping(4.5, dt)
    )
  }
}
