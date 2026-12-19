import { CatmullRomCurve3, InstancedMesh, Object3D } from 'three'
import type { Painter } from './renderer'
import { v3, TAU, mix, smooth } from './math'
import { Finish as F, Sculpt, type Point } from './mesh'
import type { Space } from './space'

const feather = 0xfff6de,
  shadow = 0xc8ced0,
  black = 0x182331,
  tip = 0x293247
function crane() {
  const g = new Sculpt()
  // The body, neck and legs trail along the local positive Z axis.
  g.ball(0, 0, 0, 0.158, 0.155, 0.401, feather, F.Plain, 10, 6)
  g.ball(0, 0.036, 0.241, 0.139, 0.119, 0.309, shadow, F.Plain, 9, 4)
  const neck: Point[] = [
    [0, 0.014, -0.248],
    [0, 0.038, -0.405],
    [0, 0.081, -0.514],
    [0, 0.134, -0.63],
    [0, 0.146, -0.823],
  ]
  for (let j = 0; j < neck.length - 1; j++) {
    const r = j === 0 ? 0.084 : 0.047
    g.rod(neck[j], neck[j + 1], r, j < 1 ? feather : black, F.Plain, 8, 0.045, false)
  }
  g.ball(0, 0.172, -0.84, 0.066, 0.064, 0.109, black, F.Plain, 8, 5)
  g.ball(0, 0.212, -0.853, 0.057, 0.031, 0.069, 0xdd3420, F.Plain, 8, 5)
  g.rod([0, 0.165, -0.909], [0, 0.143, -1.128], 0.036, 0xc8a876, F.Plain, 6, 0.003)
  for (const side of [-1, 1]) {
    g.ball(side * 0.055, 0.179, -0.866, 0.014, 0.014, 0.014, 0x090606)
    g.rod([side * 0.039, 0.163, -0.804], [side * 0.039, 0.139, -0.606], 0.015, feather, F.Plain, 5, 0.024)
    g.rod([side * 0.058, -0.067, 0.21], [side * 0.063, -0.123, 1.008], 0.014, black, F.Plain, 5, 0.009)
    for (const k of [-1, 1])
      g.rod(
        [side * 0.063, -0.123, 0.997],
        [side * 0.063 + 0.032 * k, -0.129, 1.083],
        0.009,
        black,
        F.Plain,
        4,
        0.003
      )
    for (let j = 0; j < 4; j++) {
      const px = 0.032 * j
      g.poly(
        [side * px, 0.081, 0.23],
        [side * (px + 0.054), 0.054, 0.203],
        [side * (0.018 + px), -0.023, 0.646 - 0.032 * j],
        [side * px, -0.034, 0.661 - 0.02 * j],
        j < 2 ? black : shadow,
        F.Plain
      )
    }
    // A cambered leading edge, layered coverts, and individually tapered
    // primaries. Only the plumage flexes at the shoulder and wrist.
    const sample = (u: number, v: number): Point => {
      const reach = 0.088 + 1.13 * u
      const lead = -0.19 - 0.215 * Math.sin(u * 2.65) + 0.17 * u ** 3
      const width = (0.614 + 0.078 * Math.sin(u * 3.9)) * (1 - 0.84 * u ** 3)
      return [side * reach, 0.044 + 0.089 * Math.sin(Math.PI * v) + 0.028 * Math.sin(Math.PI * u), lead + v * width]
    }
    for (let j = 0; j < 14; j++)
      for (let k = 0; k < 4; k++) {
        const u = j / 14,
          v = k / 4
        g.poly(
          sample(u, v),
          sample(u + 1 / 14, v),
          sample(u + 1 / 14, v + 0.25),
          sample(u, v + 0.25),
          k === 3 ? shadow : feather,
          F.Crane,
          1,
          v3(0, 1, 0)
        )
      }
    for (let j = 0; j < 15; j++) {
      const u = j / 15
      const layer = (f: number, d: number): Point => {
        const w = (1 - d ** 2 * 0.83) * 0.09
        const [x, y, z] = sample(u, 0.58)
        const sweep = smooth(0.48, 1, u)
        const x1 = x + side * (w * f + 0.136 * d + 0.329 * sweep * d)
        const reach = 0.41 - 0.125 * sweep
        const z1 = z + reach * d - 0.27 * sweep * f * w
        return [x1, y - d * d * 0.114 + 0.019 * Math.sin(d * Math.PI), z1]
      }
      for (let k = 0; k < 3; k++) {
        const v = k / 3
        g.poly(
          layer(-1, v),
          layer(1, v),
          layer(1, v + 1 / 3),
          layer(-1, v + 1 / 3),
          k === 0 ? shadow : j > 8 || k === 2 ? (j % 3 ? black : tip) : feather,
          F.Crane,
          1,
          v3(0, 1, 0)
        )
      }
    }
  }
  return g.geometry()
}

type FlightPath = { path: Point[]; count: number; speed: number; spacing: number; size: number; offset: number }
const routes: FlightPath[] = [
  {
    path: [
      [-61, 143, 21],
      [-33, 135, -9],
      [-3, 134, -18],
      [37, 139, -11],
      [56, 147, 25],
      [31, 143, 58],
      [-6, 141, 87],
      [-45, 148, 71],
    ],
    count: 5,
    speed: 8.2,
    spacing: 3.95,
    size: 1.16,
    offset: 0.131,
  },
  {
    path: [
      [181, 11, 117],
      [180, 15, 85],
      [199, 18, 64],
      [225, 17, 63],
      [251, 12, 86],
      [238, 10, 124],
      [216, 8, 137],
      [201, 8, 136],
    ],
    count: 4,
    speed: 6.6,
    spacing: 3.19,
    size: 1,
    offset: 0.538,
  },
  {
    path: [
      [-145, 192, 38],
      [-138, 213, -105],
      [-72, 221, -150],
      [97, 234, -175],
      [175, 194, -73],
      [131, 166, 26],
      [23, 190, 149],
    ],
    count: 7,
    speed: 11.4,
    spacing: 6.9,
    size: 1.31,
    offset: 0.634,
  },
]

export function cranes(painter: Painter, space: Space) {
  const geo = crane()
  const frame = new Object3D(),
    point = v3(),
    look = v3(),
    forward = v3()
  const flocks = routes.map((r) => {
    const path = new CatmullRomCurve3(
      r.path.map((t) => v3(...t)),
      true
    )
    const mesh = new InstancedMesh(geo, painter.surface, r.count)
    mesh.frustumCulled = false
    mesh.name = '归鹤'
    mesh.layers.set(2)
    painter.scene.add(mesh)
    return { mesh, path, r, len: path.getLength() }
  })
  return (t: number) => {
    for (const { mesh, path, r, len } of flocks) {
      const phase = (t * r.speed) / len + r.offset
      for (let i = 0; i < r.count; i++) {
        const rank = Math.ceil(i * 0.5)
        const side = i === 0 ? 0 : i % 2 === 0 ? 1 : -1
        const u = (phase + 1 - (rank * r.spacing * 0.92 + side * 0.52) / len) % 1
        path.getPointAt(u, point)
        path.getPointAt((u + 0.016) % 1, look)
        forward.subVectors(look, point).normalize()
        const yaw = Math.atan2(forward.x, -forward.z)
        const shift = side * r.spacing * rank * 0.85
        point.x += Math.cos(yaw) * shift
        point.z += Math.sin(yaw) * shift
        point.y += 0.74 * Math.sin(t * 0.86 + 2.2 * i) + 0.41 * side * rank
        point.y = Math.max(point.y, space.sample(point.x, point.z).ground + 3.7)
        const bank = 0.14 * Math.sin(TAU * u * 2) - 0.1
        frame.position.copy(point)
        frame.rotation.set(Math.asin(forward.y), -yaw, bank, 'YXZ')
        frame.scale.setScalar(r.size * mix(0.91, 1.08, ((i * 17) % 11) / 11))
        frame.updateMatrix()
        mesh.setMatrixAt(i, frame.matrix)
      }
      mesh.instanceMatrix.needsUpdate = true
    }
  }
}
