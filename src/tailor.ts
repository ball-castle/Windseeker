import * as T from 'three'
import { clamp, mix, TAU, v3 } from './math'
import { Finish as F, Sculpt, type Point, type Tint } from './mesh'
import { PLAYER_LAYER, type Painter } from './renderer'

export const pearl = 0xf4ede0,
  ivory = 0xfff8e4,
  blueWhite = 0xdbe5e1,
  silk = 0xf4eee1,
  pale = 0xb3d2cf
export const teal = 0x287474,
  jade = 0x42a49c,
  darkTeal = 0x124755,
  deep = 0x102e3f,
  navy = 0x122438
export const hair = 0x171926,
  raven = 0x0d0e16,
  glint = 0x32303e
export const gold = 0xecbd68,
  goldLight = 0xf5d793,
  brass = 0xbc853e,
  coral = 0xb53928
export const skin = 0xf3c2a1,
  rose = 0xb25953,
  boot = 0x221e29
export type Ring = [y: number, rx: number, rz: number, x?: number, z?: number]
export type ColorField = (i: number, t: number) => Tint

function normalGeo(p: Point, q: Point, l: Point, h: Point) {
  const u = v3(q[0] - p[0], q[1] - p[1], q[2] - p[2])
  const v = v3(h[0] - l[0], h[1] - l[1], h[2] - l[2])
  const n = u.cross(v).normalize()
  return n
}
// A profile is fitted with elliptical cuts. Used for anatomy, sleeves,
// hair knots and jewellery, and for tapered pieces of the robe.
export function tailor(
  g: Sculpt,
  rings: Ring[],
  color: Tint | ColorField,
  m = F.Silk,
  sides = 24,
  pleats = 0,
  closed = true
) {
  const k = g.size,
    N = rings.length
  const point = (i: number, u: number): Point => {
    const a = u * TAU
    const [h, rx, rz, dx = 0, dz = 0] = rings[clamp(i, 0, N - 1)]
    const f = 1 + pleats * (Math.sin(11 * a + i * 0.14) + 0.52 * Math.sin(19 * a - i * 0.17))
    return [dx + rx * Math.sin(a) * f, h, dz + rz * Math.cos(a) * f]
  }
  for (let i = 0; i < N; i++)
    for (let j = 0; j < sides; j++) {
      const u = j / sides
      const p = point(i, u),
        n = normalGeo(point(i, u - 0.001), point(i, u + 0.001), point(i - 1, u), point(i + 1, u))
      g.vert(...p, n.x, n.y, n.z, typeof color === 'function' ? color(i, u) : color, m, u, i / (N - 1))
      if (i > 0) {
        const a = k + (i - 1) * sides + j,
          b = k + (i - 1) * sides + ((j + 1) % sides)
        g.face(a, b, b + sides, a + sides)
      }
    }
  if (closed) {
    for (const i of [0, N - 1]) {
      const [h, , , x = 0, z = 0] = rings[i]
      for (let j = 0; j < sides; j++) {
        const a = point(i, j / sides),
          b = point(i, (j + 1) / sides)
        g.poly(
          [x, h, z],
          i ? b : a,
          i ? a : b,
          undefined,
          typeof color === 'function' ? color(i, j / sides) : color,
          m
        )
      }
    }
  }
}

export function strand(g: Sculpt, points: Point[], widths: number[], col: Tint, m = F.Silk, sides = 8) {
  const curve = new T.CatmullRomCurve3(points.map((p) => v3(...p)))
  const n = (points.length - 1) * 3
  const frames = curve.computeFrenetFrames(n, false)
  const start = g.size
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      j = t * (widths.length - 1)
    const w = mix(widths[Math.floor(j)], widths[Math.ceil(j)], j % 1)
    const p = curve.getPointAt(t),
      u = frames.normals[i],
      v = frames.binormals[i]
    for (let a = 0; a < sides; a++) {
      const theta = (a / sides) * TAU
      const norm = v3().copy(u).multiplyScalar(Math.cos(theta)).addScaledVector(v, Math.sin(theta))
      const q = v3().copy(p).addScaledVector(norm, w)
      g.vert(q.x, q.y, q.z, norm.x, norm.y, norm.z, col, m, a / sides, t)
      if (i > 0) {
        const e = start + (i - 1) * sides + a,
          f = start + (i - 1) * sides + ((a + 1) % sides)
        g.face(e, f, f + sides, e + sides)
      }
    }
  }
}
export function trim(g: Sculpt, points: Point[], w: number, col: Tint, m = F.Gold) {
  strand(g, points, [w, w], col, m, 6)
}
export function gem(g: Sculpt, p: Point, r: number, col = jade, outline = gold) {
  const [x, y, z] = p
  g.ball(x, y, z, r * 0.94, r * 1.2, r * 0.41, outline, F.Gold, 12, 6)
  g.ball(x, y, z + Math.sign(z) * r * 0.225, r * 0.66, r * 0.96, r * 0.37, col, F.Glaze, 12, 6)
}
export function circlet(g: Sculpt, x: number, y: number, z: number, r: number, w: number, col = gold) {
  const pts: Point[] = []
  for (let i = 0; i <= 28; i++) pts.push([x + r * Math.sin((TAU * i) / 28), y + r * Math.cos((TAU * i) / 28), z])
  g.line(pts, w, col, F.Gold, 6)
}
export function piece(painter: Painter, parent: T.Object3D, name: string, fn: (g: Sculpt) => void) {
  const g = new Sculpt()
  fn(g)
  const mesh = g.build(parent, painter.people, name)
  mesh.layers.set(PLAYER_LAYER)
  return mesh
}
export function joint(parent: T.Object3D, x: number, y: number, z: number) {
  const n = new T.Group()
  parent.add(n)
  n.position.set(x, y, z)
  return n
}

export type DressPoint = (out: T.Vector3, u: number, v: number) => void
export type FabricPaint = (u: number, v: number, i: number, j: number) => [Tint, F]
// A lightweight cloth grid. Its vertices follow the body and the filtered
// relative wind; normals are updated after the new surface has been shaped.
export class Fabric {
  readonly mesh: T.Mesh<T.BufferGeometry, T.Material>
  private pos: T.BufferAttribute
  private tool = v3()
  constructor(
    painter: Painter,
    parent: T.Object3D,
    private across: number,
    private along: number,
    paint: FabricPaint,
    name: string,
    reverse = false
  ) {
    const mesh = new Sculpt()
    for (let i = 0; i <= along; i++)
      for (let j = 0; j <= across; j++) {
        const t = i / along,
          u = j / across
        const [tint, finish] = paint(u, t, i, j)
        const k = mesh.vert(0, 0, 0, 0, 1, 0, tint, finish, u, t)
        if (i > 0 && j > 0) {
          if (!reverse) mesh.face(k - across - 2, k - across - 1, k, k - 1)
          else mesh.face(k - across - 2, k - 1, k, k - across - 1)
        }
      }
    const obj = (this.mesh = mesh.build(parent, painter.people, name))
    obj.layers.set(PLAYER_LAYER)
    obj.geometry.boundingSphere = new T.Sphere(v3(), 4)
    this.pos = obj.geometry.getAttribute('position') as T.BufferAttribute
    this.pos.setUsage(T.DynamicDrawUsage)
    ;(obj.geometry.attributes.normal as T.BufferAttribute).setUsage(T.DynamicDrawUsage)
  }
  update(fn: DressPoint) {
    const p = this.tool
    for (let i = 0, k = 0; i <= this.along; i++) {
      for (let j = 0; j <= this.across; j++, k++) {
        fn(p, j / this.across, i / this.along)
        this.pos.setXYZ(k, p.x, p.y, p.z)
      }
    }
    this.pos.needsUpdate = true
    this.mesh.geometry.computeVertexNormals()
  }
}
