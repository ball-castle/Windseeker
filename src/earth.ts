import * as T from 'three'
import { horizon } from './horizon'
import { Land, pathDistance } from './land'
import { clamp, hash, smooth, v3 } from './math'
import { Finish, Sculpt } from './mesh'
import type { Painter } from './renderer'

const cells = 38
function gridIndex(stride: number) {
  const idx: number[] = []
  const id = (x: number, z: number) => z * (cells + 1) + x
  for (let j = 0; j < cells; j += stride)
    for (let i = 0; i < cells; i += stride) {
      const l = Math.min(cells, i + stride),
        b = Math.min(cells, j + stride)
      const k = id(i, j)
      idx.push(k, id(i, b), id(l, j), id(l, j), id(i, b), id(l, b))
    }
  const span = (cells + 1) ** 2
  for (let edge = 0; edge < 4; edge++) {
    for (let i = 0; i < cells; i += stride) {
      const j = Math.min(cells, i + stride)
      const top = (k: number) =>
        edge === 0 ? id(0, k) : edge === 1 ? id(cells, k) : edge === 2 ? id(k, 0) : id(k, cells)
      const a = span + edge * (cells + 1)
      idx.push(top(i), top(j), a + i, top(j), a + j, a + i)
    }
  }
  return new T.Uint16BufferAttribute(idx, 1)
}
const patches = [gridIndex(1), gridIndex(2), gridIndex(4)]
export class Earth {
  private parts: { geo: T.BufferGeometry; bounds: T.Sphere }[] = []
  constructor(
    public land: Land,
    painter: Painter
  ) {
    const values = land.data,
      coords = land.coords,
      N = coords.length
    const norm = v3()
    for (let zi = 0; zi < N - 1; zi += cells)
      for (let xi = 0; xi < N - 1; xi += cells) {
        const g = new Sculpt()
        const add = (x: number, z: number, skirt = false) => {
          const l = Math.max(0, x - 1),
            r = Math.min(N - 1, x + 1),
            b = Math.max(0, z - 1),
            t = Math.min(N - 1, z + 1)
          const px = coords[x],
            pz = coords[z],
            py = values[x + z * N]
          const n = values[l + z * N],
            s = values[r + z * N],
            a = values[x + b * N],
            d = values[x + t * N]
          norm.set((n - s) / (coords[r] - coords[l]), 1, (a - d) / (coords[t] - coords[b])).normalize()
          const ao = clamp(0.94 - 0.078 * (a + d + n + s - 4 * py), 0.52, 1.12)
          const q = px > 113 && px < 305 && pz > 32 && pz < 249 ? pathDistance(px, pz) : 100
          const trail = 1 - smooth(1.4, 3.7, q)
          g.vert(
            px,
            py - (skirt ? 22 : 0),
            pz,
            norm.x,
            norm.y,
            norm.z,
            0xffffff,
            Finish.Soil,
            trail,
            ao,
            0.92 + hash(x, z) * 0.13
          )
        }
        for (let j = 0; j <= cells; j++) for (let i = 0; i <= cells; i++) add(xi + i, zi + j)
        for (let i = 0; i <= cells; i++) add(xi, zi + i, true)
        for (let i = 0; i <= cells; i++) add(xi + cells, zi + i, true)
        for (let i = 0; i <= cells; i++) add(xi + i, zi, true)
        for (let i = 0; i <= cells; i++) add(xi + i, zi + cells, true)
        const geometry = g.geometry()
        geometry.setIndex(patches[0])
        const patch = new T.Mesh(geometry, painter.surface)
        patch.name = '山脉'
        painter.scene.add(patch)
        this.parts.push({ geo: geometry, bounds: geometry.boundingSphere! })
      }
    horizon(painter)
  }
  update(eye: T.Vector3, quality: number) {
    for (const p of this.parts) {
      const d = p.bounds.distanceToPoint(eye)
      const lod = d < 118 * quality ? 0 : d < 274 * quality ? 1 : 2
      if (p.geo.index !== patches[lod]) p.geo.setIndex(patches[lod])
    }
  }
}
