import * as T from 'three'
import { UNIT } from './scale'
import { type Motion } from './motion'
import { clamp, damping, mix, smooth, TAU } from './math'
import { Finish as F, paint } from './mesh'
import type { Painter } from './renderer'
import {
  Fabric,
  joint,
  piece,
  type FabricPaint,
  teal,
  jade,
  darkTeal,
  deep,
  gold,
  goldLight,
  pearl,
  blueWhite,
  hair,
  glint,
  raven,
  coral,
  trim,
  circlet,
  gem,
} from './tailor'
import * as figure from './figure'

interface Limbs {
  s: number
  arm: T.Group
  elbow: T.Group
  thigh: T.Group
  knee: T.Group
}
type Tail = { mesh: Fabric; side: number; type: 'sash' | 'ribbon' | 'cord' | 'hair' | 'lock' | 'tie' | 'mantle' }
const gradient = (a: number, b: number, t: number) => paint(a).clone().lerp(paint(b), clamp(t))
const skirtPaint: FabricPaint = (u, v, i, j) => {
  const side = Math.abs(Math.sin(u * TAU))
  let base = gradient(0xedeadf, 0x8cb5b5, smooth(0.3, 1, v))
  if (side < 0.37) base = gradient(darkTeal, deep, v)
  if (i === 30 || i === 28) base = paint(gold)
  if (i === 29 || i === 27) base = paint(darkTeal)
  if (i < 27 && i > 23 && j % 6 === 0) base = paint(goldLight)
  if (j % 36 === 4 || j % 36 === 32) base = paint(goldLight)
  if (i === 0) base = paint(deep)
  return [base, F.Silk]
}
const wingPaint: FabricPaint = (u, v, i, _j) => {
  const side = Math.abs(u - 0.5) * 2
  if (side > 0.93 || i === 24) return [gold, F.Silk]
  if (side > 0.79 || i === 22) return [teal, F.Silk]
  if (i === 21 || i === 4) return [goldLight, F.Silk]
  if (side < 0.17 && i > 15) return [jade, F.Silk]
  return [gradient(blueWhite, 0x5aa7a4, v * v), F.Silk]
}
const lockPaint: FabricPaint = (_u, _v, _i, j) => [j % 5 === 0 ? glint : j % 3 === 1 ? hair : raven, F.Silk]

export class Hero {
  readonly root = new T.Group()
  private center: T.Group
  private chest: T.Group
  private skull: T.Group
  private legs: Limbs[] = []
  private robe: Fabric
  private tails: Tail[] = []
  private charm: T.Group
  private wind = 0
  private tilt = 0
  private balance = 0
  hand(side: number, out: T.Vector3) {
    const arm = this.legs[side < 0 ? 0 : 1]
    return arm.elbow.localToWorld(out.set(0, -0.344, 0))
  }
  constructor(painter: Painter) {
    painter.scene.add(this.root)
    this.root.scale.setScalar(UNIT)
    this.root.name = '御风 · 行者'
    const core = (this.center = joint(this.root, 0, 0.91, 0))
    const chest = (this.chest = joint(core, 0, 0, 0))
    piece(painter, chest, '交领云纹袍', figure.torso)
    const head = (this.skull = joint(chest, 0, 0.579, -0.004))
    piece(painter, head, '发冠', figure.head)
    this.robe = new Fabric(painter, core, 72, 30, skirtPaint, '水纹下裳', true)
    const tail = (
      parent: T.Object3D,
      s: number,
      type: Tail['type'],
      across: number,
      along: number,
      paint: FabricPaint,
      reverse = true
    ) => {
      this.tails.push({ mesh: new Fabric(painter, parent, across, along, paint, type, reverse), side: s, type })
    }
    tail(head, 0, 'hair', 23, 26, lockPaint)
    for (const s of [-1, 1]) {
      const arm = joint(chest, 0.198 * s, 0.479, 0)
      const elbow = joint(arm, 0, -0.295, 0)
      piece(painter, arm, '臂', (g) => figure.upperArm(g, s))
      piece(painter, elbow, '流云袖', (g) => figure.lowerArm(g, s))
      const thigh = joint(core, s * 0.092, 0.001, 0),
        knee = joint(thigh, 0, -0.418, 0)
      piece(painter, thigh, '裤', figure.thigh)
      piece(painter, knee, '履', figure.shin)
      this.legs.push({ s, arm, elbow, thigh, knee })
      tail(core, s, 'sash', 12, 24, wingPaint)
      tail(core, s, 'ribbon', 6, 23, (_u, v, _i, j) => [
        j === 0 || j === 6 ? gold : gradient(0x276e72, 0x0d4d59, v),
        F.Silk,
      ])
      tail(core, s, 'cord', 3, 21, (_u, _v, i, _j) => [i > 19 ? coral : goldLight, F.Silk])
      tail(head, s, 'lock', 8, 25, lockPaint)
      tail(head, s, 'tie', 5, 22, (_u, _v, _i, j) => [
        j === 0 || j === 5 ? goldLight : s > 0 ? teal : coral,
        F.Silk,
      ])
      tail(chest, s, 'mantle', 12, 24, (_u, v, i, j) => [
        j === 0 || j === 12 || i === 23
          ? goldLight
          : j === 1 || j === 11 || i === 22
            ? darkTeal
            : gradient(pearl, 0x93c9c6, v),
        F.Silk,
      ])
    }
    const charm = (this.charm = joint(core, 0.09, 0.066, 0.154))
    piece(painter, charm, '玉佩', (g) => {
      trim(
        g,
        [
          [0, 0, 0],
          [0.031, -0.039, 0.013],
          [0.038, -0.113, 0.018],
          [0.03, -0.182, 0.034],
        ],
        0.0042,
        gold
      )
      circlet(g, 0.03, -0.209, 0.038, 0.029, 0.0061, goldLight)
      gem(g, [0.03, -0.21, 0.039], 0.013, jade)
      for (let j = 0; j < 7; j++) {
        const d = (j - 3) * 0.004
        trim(
          g,
          [
            [0.03, -0.24, 0.038],
            [0.03 + d, -0.284, 0.044],
            [0.034 + d * 1.3, -0.35 + 0.003 * j, 0.069],
          ],
          0.0023,
          j % 2 ? coral : 0xc65434,
          F.Silk
        )
      }
    })
  }
  animate(p: Motion, t: number, dt: number) {
    const air = p.airBlend,
      walk = p.moveBlend * (1 - air),
      run = p.runBlend,
      dash = p.dashBlend
    const jump = p.mode === 'jump' ? 1 : 0
    const breath = Math.sin(t * 1.73)
    const step = Math.sin(p.stride)
    const stride = mix(0.39, 0.78, run) * walk
    const wind = (this.wind = mix(this.wind, clamp(p.speed / 19 + Math.max(0, p.vel.y) * 0.013), damping(4.4, dt)))
    this.balance = mix(this.balance, p.banking, damping(5.6, dt))
    this.tilt = mix(this.tilt, clamp(p.vel.y / 10, -1, 1), damping(4, dt))
    const turn = this.balance
    const sway = Math.sin(t * 1.84) * 0.022 + 0.014 * Math.cos(t * 3.05) + 0.022
    const bob = air * (0.067 * Math.sin(t * 2.5) + 0.12)
    const forward = air * p.moveBlend
    this.root.position.copy(p.pos)
    this.root.rotation.y = -p.facing
    this.center.position.y =
      0.91 -
      0.021 * walk -
      0.136 * p.dip +
      walk * (0.024 + 0.018 * run) * Math.sin(p.stride * 2 - 0.62) +
      bob +
      0.004 * breath
    this.center.rotation.set(-0.083 * forward - 0.153 * dash, 0, turn * 0.83 * air)
    this.chest.rotation.set(
      -0.017 - 0.105 * run * walk - 0.254 * forward - 0.17 * dash - 0.13 * p.dip + 0.008 * breath,
      -0.24 * step * stride + air * (-0.165 + 0.083 * forward),
      0.036 * step * walk + turn * 0.28 + 0.035 * air
    )
    this.skull.rotation.set(
      0.031 + 0.096 * run * walk + 0.18 * forward + 0.22 * dash + 0.058 * this.tilt,
      0.14 * step * stride + 0.06 * Math.sin(t * 1.19) * (1 - walk),
      -0.019 * breath - turn * 0.29
    )
    this.charm.rotation.set(
      -0.14 - 0.5 * wind - 0.1 * Math.sin(t * 3.8),
      0.08,
      0.21 * step * walk + 0.11 * Math.sin(t * 2.44)
    )
    for (const { s, arm, elbow, thigh, knee } of this.legs) {
      const phase = p.stride + (s === 1 ? 0 : Math.PI)
      const forwardStep = Math.sin(phase) * stride
      const bend = Math.max(0, Math.cos(phase)) ** 1.7 * walk
      const idleLeg = s * 0.042
      const leg = 0.06 + forwardStep + 0.39 * bend + idleLeg * (1 - walk)
      const flyLeg =
        -0.086 - 0.44 * forward - 0.52 * dash + s * (0.202 - 0.143 * dash) + 0.054 * Math.sin(t * 2.35 + s)
      thigh.rotation.x = mix(leg, flyLeg, air) + jump * (s > 0 ? 0.47 : -0.19) + 0.34 * p.dip
      thigh.rotation.z = s * (0.026 + air * 0.04 + 0.047 * dash)
      knee.rotation.x =
        mix(-0.115 - bend * (0.74 + 0.8 * run), -0.29 - s * 0.107 - 0.08 * Math.sin(t * 2 + s), air) -
        jump * (s > 0 ? 0.66 : 0.36) -
        0.72 * p.dip
      arm.rotation.order = 'ZXY'
      const strideArm = -forwardStep * (0.89 + 0.27 * run) - 0.13 - 0.29 * walk
      const flightArm = -0.16 - 0.55 * forward - 0.33 * dash + 0.292 * s + 0.09 * Math.sin(t * 1.77 + s)
      arm.rotation.x = mix(strideArm, flightArm, air) + 0.043 * s + 0.016 * breath
      arm.rotation.z =
        s *
        mix(
          0.196 + 0.021 * breath + 0.076 * walk + 0.56 * jump,
          0.8 + 0.39 * forward - 0.51 * dash - 0.194 * s + 0.117 * Math.sin(t * 2.3 + s),
          air
        )
      arm.rotation.y = s * (0.12 + 0.13 * walk + 0.19 * air)
      elbow.rotation.x = mix(
        0.274 + 0.18 * walk + 0.53 * run * walk + 0.04 * breath,
        0.36 + 0.155 * s + 0.101 * Math.sin(t * 2.1 + s) - 0.22 * forward,
        air
      )
      elbow.rotation.z = s * mix(-0.08, 0.12 - 0.34 * dash - 0.088 * s, air)
    }
    const fold = step * stride
    this.robe.update((out, u, v) => {
      const a = u * TAU,
        c = Math.cos(a),
        s = Math.sin(a)
      const pleat = (0.014 * Math.sin(a * 13 + 0.8 * v) + 0.007 * Math.sin(a * 22 + t * 1.7 * v)) * (0.24 + v)
      const spread = 1 + wind * 0.67 + air * 0.17
      const hips = smooth(0.018, 0.19, v) * (1 - smooth(0.33, 0.64, v))
      const rx = 0.157 + 0.119 * v * spread + pleat + 0.036 * hips
      const rz = 0.121 + (0.08 + 0.116 * walk + 0.09 * air) * v + pleat + 0.038 * hips
      const x = s * rx + sway * v ** 2 + turn * 0.34 * v * v
      const sweep = (0.085 + 0.49 * air) * wind + 0.135 * air + 0.18 * dash
      const swing = -s * fold * v * 0.51
      const z = rz * c + swing + sweep * v * v + 0.03 * v * Math.sin(t * 3.19 + a * 3)
      const hem = 0.105 * walk + 0.055 * air + 0.246 * wind + 0.049 * dash
      const y =
        0.065 - 0.921 * v + v * v * (hem + 0.016 * Math.cos(5 * a + t * 2.1) + 0.052 * s * s + 0.051 * s * fold)
      out.set(x, y, z)
    })
    for (const { mesh, side: s, type } of this.tails) {
      mesh.update((out, u, v) => {
        const w = u * 2 - 1,
          q = v * v,
          bend = Math.sin(t * 2.45 - v * 4.7 + s)
        const drift = (sway + 0.073 * bend + 0.021 * s + turn * 0.58) * q
        const gust = wind * (0.83 + 0.36 * dash)
        const curl = 0.048 * Math.sin(t * 3.77 - v * 6.3 + s) * q
        if (type === 'hair' || type === 'lock') {
          const lock = type === 'lock'
          const r = (1 - 0.45 * v) * (1 - 0.93 * smooth(0.72, 1, v))
          const wave = Math.sin(t * 2.81 - v * 6.43) * 0.031
          const dx = lock ? s * (0.054 + 0.081 * v) + s * wave * v : 0
          const a = TAU * u
          const width = (lock ? 0.021 : 0.062) * r * (0.93 + 0.07 * Math.sin(8 * a + v * 2))
          const length = lock ? 0.87 : 1.094
          const y = 0.253 - length * v + (0.17 * air + 0.36 * gust) * q + 0.025 * wave * v + curl * 0.48
          const z =
            0.097 +
            0.132 * smooth(0, 0.34, v) +
            wave * v +
            0.094 * v +
            0.59 * gust * q +
            0.063 * Math.sin(t * 2 + v * 3) * v
          out.set(dx + drift * 0.88 + Math.sin(a) * width, y, z + Math.cos(a) * width * 0.84)
        } else if (type === 'tie') {
          const y = 0.245 - v * (s < 0 ? 0.88 : 1.02) + (0.202 * air + 0.43 * gust) * q + curl
          const z = 0.122 + 0.19 * v + 0.19 * smooth(0, 0.45, v) + 0.54 * gust * q + 0.054 * bend * v
          out.set(
            s * (0.044 + 0.145 * v) + drift + w * 0.011 * (1 + 0.32 * v),
            y,
            z + 0.009 * w * Math.cos(t * 2 + 4 * v)
          )
        } else if (type === 'mantle') {
          const rx = 0.128 + 0.121 * v + 0.136 * q
          const width = (0.036 + 0.056 * v) * (1 - 0.57 * smooth(0.87, 1, v))
          const x = s * rx + drift * 0.72 + w * width
          const y = 0.494 - 1.21 * v + (0.216 * air + 0.447 * gust) * q + curl + 0.046 * w * s * v
          const z =
            0.081 + 0.177 * smooth(0, 0.62, v) + 0.11 * v + 0.91 * gust * q + 0.081 * bend * q + 0.044 * s * w * v
          out.set(x, y, z)
        } else if (type === 'sash') {
          const x = s * (0.104 + 0.131 * v + 0.141 * wind * q) + w * (0.052 + 0.029 * v) + drift * 0.45
          const y = 0.031 - 0.869 * v + (0.081 * air + 0.53 * gust) * q + 0.076 * w * s * q + curl * 0.64
          const z = 0.114 + 0.109 * v + 0.74 * gust * q + 0.055 * bend * q - s * fold * v * 0.33 - 0.039 * w * s
          out.set(x, y, z)
        } else {
          const slim = type === 'cord'
          const length = slim ? 0.734 : 0.86
          const x = s * (0.139 + 0.16 * v + 0.185 * q * (0.59 + gust)) + drift * 0.83 + w * (slim ? 0.006 : 0.024)
          const y = 0.072 - length * v + (0.203 * air + 0.386 * gust) * q + curl + 0.015 * w
          const z = 0.058 + 0.042 * v + 0.154 * q + 0.82 * gust * q + 0.079 * bend * q + w * 0.015
          out.set(x, y, z)
        }
      })
    }
  }
}
