import * as T from 'three'
import { Finish as F, Sculpt, type Point } from './mesh'
import { TAU, smooth, rng } from './math'
import { inlay } from './inlay'
import { gold, brass, lantern, alabaster } from './stone'
import type { Space } from './space'
import type { Painter } from './renderer'

const jade = 0x286764,
  basalt = 0x434c4f,
  pearl = 0xfed787
const origin = -19,
  height = 6.24
const stone = 0x869496

function altar(space: Space) {
  const g = new Sculpt().frame(0, 0, origin)
  const steps = 9
  // The stair is circular, with a separate collision height for each tread.
  for (let i = 0; i < steps; i++) {
    const r = 8.82 - i * 0.49,
      y = height - (steps - 1 - i) * 0.28
    g.cylinder(0, y - 0.189, 0, r, 0.378, i % 3 === 0 ? jade : stone, F.Marble, 64)
    g.ring(0, y + 0.008, 0, r - 0.144, 0.033, gold, F.Gold, 64)
    if (i % 3 === 2) g.cylinder(0, y - 0.078, 0, r + 0.035, 0.048, brass, F.Gold, 64)
  }
  space.deck(
    0,
    origin,
    17.64,
    17.64,
    (x, z) => {
      const t = Math.hypot(x, z - origin)
      if (t > 8.82) return -Infinity
      return height - 0.28 * Math.max(0, steps - 1 - Math.floor((8.82 - t) / 0.49))
    },
    'stone',
    3.27
  )
  inlay(g.frame(0, height + 0.011, origin), 4.37, true)
  g.frame(0, 0, origin)
  for (const s of [-1, 1]) {
    lantern(g, s * 3.52, height, 2.89, 1.03)
    space.pole(s * 3.52, origin + 2.89, 0.33, height, height + 1.41)
    for (let k = 0; k < 3; k++) {
      const x = s * (6.93 + k * 2.03),
        z = -2.87 + k * 4.38,
        top = 16.16 - 3.35 * k
      const base = 4.18
      const h = top - base
      g.cylinder(x, base + h * 0.5, z, 0.62, h, stone, F.Marble, 8, 0.47)
      g.cylinder(x, base + 0.99, z, 0.94, 2, basalt, F.Rock, 8, 0.81)
      for (const t of [base + 2, top - 1.36, top - 0.48]) {
        g.cylinder(x, t, z, 0.78, 0.23, jade, F.Glaze, 8)
        for (const side of [-1, 1]) g.cylinder(x, t + 0.137 * side, z, 0.81, 0.046, gold, F.Gold, 8)
      }
      for (let j = 0; j < 8; j++) {
        const a = (j * TAU) / 8
        const line = (r: number, y: number): Point => [x + Math.sin(a) * r, y, z + Math.cos(a) * r]
        g.rod(line(0.61, base + 1.98), line(0.509, top - 0.56), 0.038, brass, F.Gold, 6, 0.031, false)
      }
      g.cylinder(x, top - 0.164, z, 0.954, 0.306, alabaster, F.Marble, 8, 0.91)
      g.cylinder(x, top + 0.088, z, 0.664, 0.264, brass, F.Gold, 8, 0.419)
      g.ball(x, top + 0.486, z, 0.358, 0.552, 0.358, 0x60cfdc, F.Light, 10, 8)
      const wz = origin + z
      space.pole(x, wz, 0.63, 3.8, top + 0.57, true)
      space.deck(x, wz, 1.55, 1.55, top + 0.96, 'stone', top - 0.3)
    }
  }
  return g
}

// A thin gilded wheel against the north cliff. Light strokes are geometry,
// so their silhouettes remain sharp in the water and at oblique angles.
function wheel() {
  const g = new Sculpt()
  const pt = (a: number, r: number, y = 0): Point => [Math.sin(a) * r, y, Math.cos(a) * r]
  for (const r of [3.94, 4.06, 5.19, 5.67, 5.81, 6.94, 7.06]) {
    g.ring(0, 0, 0, r, 0.068, r < 5 ? 0x5bd2c8 : pearl, F.Light, 112)
  }
  for (let i = 0; i < 72; i++) {
    const a = (i * TAU) / 72
    const main = i % 6 === 0
    const k = main ? 0.48 : 0.22
    g.rod(pt(a, 5.86), pt(a, 5.86 + k), 0.032, pearl, F.Light, 5)
    if (!main) continue
    for (const s of [-1, 1]) {
      const arc: Point[] = []
      for (let j = 0; j < 13; j++) {
        const u = j / 12
        arc.push(pt(a + s * Math.sin(Math.PI * u) * 0.147, 4.19 + 2.63 * u))
      }
      g.line(arc, 0.045, pearl, F.Light, 5)
    }
    g.ball(...pt(a, 5.45), 0.11, 0.086, 0.11, 0x82e7e3, F.Light, 8, 5)
    g.poly(pt(a, 6.93), pt(a - 0.046, 7.18), pt(a, 7.92), pt(a + 0.046, 7.18), gold, F.Light)
  }
  return g
}
function petal() {
  const g = new Sculpt(),
    rows = 22,
    cols = 10
  for (let i = 0; i <= rows; i++) {
    const u = i / rows
    const width = 0.033 + 0.43 * Math.pow(Math.max(0, Math.sin(u * Math.PI)), 0.73)
    for (let j = 0; j <= cols; j++) {
      const v = (j / cols) * 2 - 1
      const x = v * width,
        y = 0.14 + u * u * 0.51 - 0.22 * Math.sin(u * Math.PI) + v * v * width * 0.39
      const z = u * 1.39 + 0.053 - 0.09 * v * v * width
      const k = g.vert(x, y, z, 0, 1, 0, 0xffffff, F.Lotus, u, v)
      if (i < rows && j < cols) g.face(k, k + cols + 1, k + cols + 2, k + 1)
    }
  }
  const geometry = g.geometry()
  geometry.computeVertexNormals()
  return geometry
}

export function grotto(painter: Painter, space: Space) {
  const group = new T.Group()
  group.name = '照心潭'
  painter.scene.add(group)
  altar(space).build(group, painter.surface, '水中玉台')
  const halo = wheel().build(group, painter.surface, '流光刻纹')
  halo.position.set(0, 13.3, -24.34)
  halo.scale.setScalar(0.836)
  halo.rotation.x = Math.PI * 0.5
  halo.layers.set(2)
  const buds = new T.InstancedMesh(petal(), painter.surface, 24)
  buds.name = '照心莲'
  buds.layers.set(2)
  buds.boundingSphere = new T.Sphere(new T.Vector3(), 6)
  buds.instanceMatrix.setUsage(T.DynamicDrawUsage)
  group.add(buds)
  const stamens = new Sculpt()
  stamens.ball(0, 0.51, 0, 0.56, 0.42, 0.56, 0xffdb8f, F.Light, 20, 10)
  for (let i = 0; i < 44; i++) {
    const a = (i * TAU) / 44,
      r = i % 2 ? 0.429 : 0.73
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r
    const tip: Point = [x, 1.13 + 0.142 * Math.cos(5 * a), z]
    stamens.rod([x * 0.45, 0.24, z * 0.45], tip, 0.016, gold, F.Gold, 5)
    stamens.ball(...tip, 0.05, 0.092, 0.05, pearl, F.Light, 6, 4)
  }
  const heart = stamens.build(group, painter.surface, '莲心')
  heart.layers.set(2)
  const dust = new Sculpt(),
    rand = rng(8646)
  for (let j = 0; j < 192; j++) {
    const r = rand(0.29, 6.84),
      a = rand(0, TAU),
      size = rand(0.011, 0.058)
    dust.ball(
      Math.cos(a) * r,
      rand(-2.65, 6.34),
      Math.sin(a) * r,
      size,
      size * 1.5,
      size,
      j % 2 ? 0x7bdde2 : pearl,
      F.Light,
      5,
      3
    )
  }
  const glints = dust.build(group, painter.surface, '潭中流萤')
  glints.layers.set(2)
  const pose = new T.Object3D()
  return (t: number) => {
    const eye = painter.camera.position
    group.visible = eye.y < 103 && Math.hypot(eye.x, eye.z - origin) < 137
    if (!group.visible) return
    const hero = painter.shared.hero.value as T.Vector3
    const near = 1 - smooth(3, 18, Math.hypot(hero.x, hero.z - origin, hero.y - height))
    halo.rotation.y = t * 0.042
    const lift = 10.2 + 0.22 * Math.sin(t * 0.84) + near * 0.58
    buds.position.set(0, lift, origin - 1.2)
    heart.position.copy(buds.position)
    glints.position.copy(buds.position)
    heart.rotation.y = t * 0.28
    glints.rotation.set(0.13 * Math.sin(t * 0.38), t * 0.138, 0.13 * Math.cos(t * 0.46))
    for (let i = 0; i < 24; i++) {
      const j = Math.floor(i / 8),
        a = ((i % 8) * TAU) / 8 + j * 0.385 + t * 0.153
      const size = 2.26 - j * 0.404
      const angle = 0.54 + j * 0.377 - near * (0.66 - 0.087 * j) + 0.052 * Math.sin(t * 1.18 + i)
      pose.rotation.set(-angle, a, 0, 'YXZ')
      pose.position.set(0.181 * Math.sin(a), j * 0.019, 0.181 * Math.cos(a))
      pose.scale.setScalar(size)
      pose.updateMatrix()
      buds.setMatrixAt(i, pose.matrix)
    }
    buds.instanceMatrix.needsUpdate = true
  }
}
