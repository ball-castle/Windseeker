import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Mesh,
  type Material,
  type Object3D,
  Vector3,
  Sphere,
} from 'three'
import { color, TAU, v3 } from './math'

export const enum Finish {
  Plain,
  Rock,
  Soil,
  Marble,
  Wood,
  Gold,
  Roof,
  Leaf,
  Petal,
  Light,
  Bark,
  Paving,
  Glaze,
  Silk,
  Bronze,
  Grass,
  Snow,
  Banner,
  Crane,
  Lotus,
  Mural,
  Screen,
  Floorboard,
  Brocade,
  Porcelain,
  Relief,
  Herb,
  Damask,
}
export type Tint = number | Color
const cache = new Map<number, Color>()
export function paint(c: Tint) {
  if (c instanceof Color) return c
  let v = cache.get(c)
  if (!v) cache.set(c, (v = color(c)))
  return v
}
export const shade = (c: Tint, k: number) => paint(c).clone().multiplyScalar(k)
export type Point = [number, number, number]
const aa = v3(),
  bb = v3(),
  nn = v3()
const normal = (p: Point, q: Point, r: Point) => {
  aa.set(q[0] - p[0], q[1] - p[1], q[2] - p[2])
  bb.set(r[0] - p[0], r[1] - p[1], r[2] - p[2])
  return nn.crossVectors(aa, bb).normalize()
}
const faceNormals = [v3(0, 1, 0), v3(0, -1, 0), v3(1, 0, 0), v3(-1, 0, 0), v3(0, 0, 1), v3(0, 0, -1)]
/**
 * Build static pieces in a local orthogonal frame. Every surface carries a
 * finish ID, so hundreds of different colours and finishes share one draw.
 */
export class Sculpt {
  readonly lights: [number, number, number, number][] = []
  p: number[] = []
  n: number[] = []
  c: number[] = []
  uv: number[] = []
  f: number[] = []
  idx: number[] = []
  private tx = 0
  private ty = 0
  private tz = 0
  private co = 1
  private si = 0
  private local = false
  get size() {
    return this.f.length
  }
  lamp(x: number, y: number, z: number, power: number) {
    this.lights.push([this.tx + x * this.co + z * this.si, this.ty + y, this.tz - x * this.si + z * this.co, power])
  }
  frame(x = 0, y = 0, z = 0, angle = 0) {
    this.tx = x
    this.ty = y
    this.tz = z
    this.co = Math.cos(angle)
    this.si = Math.sin(angle)
    this.local = x !== 0 || y !== 0 || z !== 0 || angle !== 0
    return this
  }
  vert(
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    col: Tint,
    m = 0,
    u = 0,
    v = 0,
    ao = 1
  ) {
    if (this.local) {
      this.p.push(this.tx + x * this.co + z * this.si, this.ty + y, this.tz - x * this.si + z * this.co)
      this.n.push(nx * this.co + nz * this.si, ny, -nx * this.si + nz * this.co)
    } else {
      this.p.push(x, y, z)
      this.n.push(nx, ny, nz)
    }
    const t = paint(col)
    this.c.push(t.r * ao, t.g * ao, t.b * ao)
    this.uv.push(u, v)
    return this.f.push(m) - 1
  }
  tri(a: number, b: number, c: number) {
    this.idx.push(a, b, c)
  }
  face(a: number, b: number, c: number, d: number) {
    this.idx.push(a, b, d, b, c, d)
  }
  poly(a: Point, b: Point, c: Point, d: Point | undefined, col: Tint, m = 0, ao = 1, n?: Vector3) {
    const k = this.size
    const { x, y, z } = n ?? normal(a, b, c)
    this.vert(...a, x, y, z, col, m, 0, 0, ao)
    this.vert(...b, x, y, z, col, m, 1, 0, ao)
    this.vert(...c, x, y, z, col, m, 1, 1, ao)
    if (d) {
      this.vert(...d, x, y, z, col, m, 0, 1, ao)
      this.face(k, k + 1, k + 2, k + 3)
    } else this.tri(k, k + 1, k + 2)
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, col: Tint, m = 0, ao = 1) {
    const x0 = x - w / 2,
      x1 = x + w / 2,
      y0 = y - h / 2,
      y1 = y + h / 2,
      z0 = z - d / 2,
      z1 = z + d / 2
    const a: Point = [x0, y0, z0],
      b: Point = [x1, y0, z0],
      c: Point = [x1, y0, z1],
      e: Point = [x0, y0, z1]
    const f: Point = [x0, y1, z0],
      g: Point = [x1, y1, z0],
      j: Point = [x1, y1, z1],
      k: Point = [x0, y1, z1]
    this.poly(k, j, g, f, col, m, ao, faceNormals[0])
    this.poly(a, b, c, e, col, m, ao * 0.84, faceNormals[1])
    this.poly(c, b, g, j, col, m, ao, faceNormals[2])
    this.poly(a, e, k, f, col, m, ao, faceNormals[3])
    this.poly(e, c, j, k, col, m, ao, faceNormals[4])
    this.poly(b, a, f, g, col, m, ao, faceNormals[5])
  }
  // A flat rectangular beam oriented along an arbitrary segment.
  beam(a: Point, b: Point, w: number, h: number, col: Tint, m = 0, ao = 1) {
    const dir = v3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()
    const x = Math.abs(dir.y) > 0.99995 ? v3(1, 0, 0) : v3(dir.z, 0, -dir.x).normalize()
    const y = v3()
      .crossVectors(dir, x)
      .multiplyScalar(h * 0.5)
    x.multiplyScalar(w * 0.5)
    const p = (a: Point, u: number, v: number): Point => [
      a[0] + u * x.x + v * y.x,
      a[1] + u * x.y + v * y.y,
      a[2] + u * x.z + v * y.z,
    ]
    const a0 = p(a, -1, -1),
      a1 = p(a, 1, -1),
      a2 = p(a, 1, 1),
      a3 = p(a, -1, 1)
    const b0 = p(b, -1, -1),
      b1 = p(b, 1, -1),
      b2 = p(b, 1, 1),
      b3 = p(b, -1, 1)
    this.poly(a3, b3, b2, a2, col, m, ao)
    this.poly(a1, b1, b0, a0, col, m, ao * 0.8)
    this.poly(a0, b0, b3, a3, col, m, ao)
    this.poly(a2, b2, b1, a1, col, m, ao)
    this.poly(a1, a0, a3, a2, col, m, ao)
    this.poly(b0, b1, b2, b3, col, m, ao)
  }
  // A round or tapering beam. The ring is shared between triangles.
  rod(a: Point, b: Point, r: number, col: Tint, m = 0, sides = 8, r2 = r, cap = true, ao = 1) {
    const dir = v3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const L = dir.length()
    if (L < 1e-5) return
    dir.multiplyScalar(1 / L)
    const x = Math.abs(dir.y) > 0.99999 ? v3(1, 0, 0) : v3(dir.z, 0, -dir.x).normalize()
    const y = v3().crossVectors(dir, x)
    const j = this.size
    for (let i = 0; i < sides; i++) {
      const s = Math.sin((TAU * i) / sides),
        c = Math.cos((TAU * i) / sides)
      const xx = c * x.x + s * y.x,
        yy = c * x.y + s * y.y,
        zz = c * x.z + s * y.z
      const slope = (r - r2) / L
      const nx = xx + dir.x * slope,
        ny = yy + dir.y * slope,
        nz = zz + dir.z * slope
      this.vert(a[0] + xx * r, a[1] + yy * r, a[2] + zz * r, nx, ny, nz, col, m, i / sides, 0, ao * 0.9)
      this.vert(b[0] + xx * r2, b[1] + yy * r2, b[2] + zz * r2, nx, ny, nz, col, m, i / sides, 1, ao)
      const u = j + i * 2,
        v = j + ((i + 1) % sides) * 2
      this.face(u, v, v + 1, u + 1)
    }
    if (cap) {
      const k = this.size
      for (let i = 0; i < sides; i++) {
        const n = (j + i * 2) * 3
        for (let side = 0; side < 2; side++) {
          const o = n + side * 3,
            sign = side ? 1 : -1
          this.p.push(this.p[o], this.p[o + 1], this.p[o + 2])
          this.n.push(
            sign * (dir.x * this.co + dir.z * this.si),
            sign * dir.y,
            sign * (-dir.x * this.si + dir.z * this.co)
          )
          this.c.push(this.c[o], this.c[o + 1], this.c[o + 2])
          this.uv.push(0.5, 0.5)
          this.f.push(m)
        }
        if (i > 1) {
          this.tri(k, k + 2 * i, k + 2 * i - 2)
          this.tri(k + 1, k + 2 * i - 1, k + 2 * i + 1)
        }
      }
    }
  }
  cylinder(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    col: Tint,
    m = 0,
    sides = 12,
    r2 = r,
    cap = true,
    ao = 1
  ) {
    this.rod([x, y - h * 0.5, z], [x, y + h * 0.5, z], r, col, m, sides, r2, cap, ao)
  }
  ball(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: Tint,
    m = 0,
    sides = 10,
    rows = 6,
    ao = 1
  ) {
    const off = this.size
    for (let i = 0; i <= rows; i++) {
      const t = (i * Math.PI) / rows,
        st = Math.sin(t),
        ct = -Math.cos(t)
      for (let j = 0; j < sides; j++) {
        const a = (j * TAU) / sides,
          xx = st * Math.sin(a),
          zz = st * Math.cos(a)
        const inv = 1 / Math.sqrt((xx / w) ** 2 + (ct / h) ** 2 + (zz / d) ** 2)
        this.vert(
          x + xx * w,
          y + ct * h,
          z + zz * d,
          (xx * inv) / w,
          (ct * inv) / h,
          (zz * inv) / d,
          col,
          m,
          j / sides,
          i / rows,
          ao * (0.88 + 0.12 * ct)
        )
        if (i > 0) {
          const u = off + (i - 1) * sides + j,
            v = off + (i - 1) * sides + ((j + 1) % sides)
          if (i > 1) this.tri(u, v, u + sides)
          if (i < rows) this.tri(u + sides, v, v + sides)
        }
      }
    }
  }
  line(pts: Point[], r: number, col: Tint, m = 0, sides = 6, ao = 1) {
    for (let i = 1; i < pts.length; i++) this.rod(pts[i - 1], pts[i], r, col, m, sides, r, false, ao)
  }
  ring(x: number, y: number, z: number, r: number, width: number, col: Tint, m = 0, sides = 48) {
    const k = this.size
    for (let i = 0; i < sides; i++) {
      const a = (i * TAU) / sides,
        s = Math.sin(a),
        c = Math.cos(a)
      for (const radius of [r - width * 0.5, r + width * 0.5])
        this.vert(x + s * radius, y, z + c * radius, 0, 1, 0, col, m)
      const j = k + i * 2,
        l = k + ((i + 1) % sides) * 2
      this.face(j, j + 1, l + 1, l)
    }
  }
  geometry() {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(this.p, 3))
    g.setAttribute('normal', new Float32BufferAttribute(this.n, 3))
    g.setAttribute('color', new Float32BufferAttribute(this.c, 3))
    g.setAttribute('uv', new Float32BufferAttribute(this.uv, 2))
    g.setAttribute('finish', new BufferAttribute(new Uint8Array(this.f), 1))
    g.setIndex(this.idx)
    g.computeBoundingSphere()
    return g
  }
  build(parent: Object3D, mat: Material, name = '', limit = 0) {
    const mesh = new Mesh(this.geometry(), mat)
    mesh.name = name
    if (this.lights.length) mesh.userData.lamps = this.lights
    parent.add(mesh)
    if (limit) mesh.userData.limit = limit
    return mesh
  }
}

// A static batch is discarded on the CPU after uploading its arrays.
export class Pieces {
  private current = new Sculpt()
  private groups: { mesh: Mesh; range: number; sphere: Sphere }[] = []
  constructor(
    public parent: Object3D,
    public mat: Material,
    public name = 'world'
  ) {}
  get pen() {
    return this.current
  }
  flush(limit = 0) {
    if (!this.current.size) return
    const obj = this.current.build(this.parent, this.mat, this.name, limit)
    if (limit) this.groups.push({ mesh: obj, range: limit, sphere: obj.geometry.boundingSphere! })
    this.current = new Sculpt()
  }
  update(eye: Vector3, factor = 1) {
    for (const { mesh, range, sphere } of this.groups) mesh.visible = sphere.distanceToPoint(eye) < range * factor
  }
}
