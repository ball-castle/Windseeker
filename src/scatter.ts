import * as T from 'three'
import { paint, type Tint } from './mesh'

export interface Instance {
  x: number
  y: number
  z: number
  yaw: number
  sx: number
  sy: number
  sz: number
  tint: Tint
}
type Prefab = {
  geometry: T.BufferGeometry
  material: T.Material
  range: number
  layer: number
  label: string
  lod?: { after: number; geometry: T.BufferGeometry }
}
type Cell = { model: Prefab; slots: Instance[] }
const matrix = new T.Matrix4()
/** Spatially partitioned instancing. One compact transform per plant or rock. */
export class Scatter {
  private bins = new Map<string, Cell>()
  private id = new Map<Prefab, number>()
  private ranges: { mesh: T.InstancedMesh; model: Prefab; box: T.Box3 }[] = []
  constructor(
    private scene: T.Scene,
    private size = 76
  ) {}
  template(
    geometry: T.BufferGeometry,
    material: T.Material,
    label: string,
    range = 0,
    layer = 0,
    lod?: Prefab['lod']
  ) {
    const model = { geometry, material, range, layer, label, lod }
    this.id.set(model, this.id.size)
    return model
  }
  put(
    model: Prefab,
    x: number,
    y: number,
    z: number,
    yaw: number,
    sx: number,
    sy = sx,
    sz = sx,
    tint: Tint = 0xffffff
  ) {
    const key = this.id.get(model) + '_' + Math.floor(x / this.size) + '_' + Math.floor(z / this.size)
    let bin = this.bins.get(key)
    if (!bin) this.bins.set(key, (bin = { model, slots: [] }))
    bin.slots.push({ x, y, z, yaw, sx, sy, sz, tint })
  }
  finish() {
    for (const { model, slots } of this.bins.values()) {
      const mesh = new T.InstancedMesh(model.geometry, model.material, slots.length)
      let i = 0
      for (const p of slots) {
        const c = Math.cos(p.yaw),
          s = Math.sin(p.yaw)
        matrix.set(c * p.sx, 0, s * p.sz, p.x, 0, p.sy, 0, p.y, -s * p.sx, 0, c * p.sz, p.z, 0, 0, 0, 1)
        mesh.setMatrixAt(i, matrix)
        mesh.setColorAt(i, paint(p.tint))
        i++
      }
      mesh.name = model.label
      mesh.layers.set(model.layer)
      mesh.computeBoundingSphere()
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      this.scene.add(mesh)
      if (model.range > 0 || model.lod) {
        mesh.computeBoundingBox()
        this.ranges.push({ mesh, model, box: mesh.boundingBox! })
      }
    }
    this.bins.clear()
  }
  update(eye: T.Vector3, lod: number) {
    for (const { mesh, model, box } of this.ranges) {
      const d = box.distanceToPoint(eye)
      mesh.visible = !model.range || d < model.range * lod
      if (model.lod) mesh.geometry = d < model.lod.after * lod ? model.geometry : model.lod.geometry
    }
  }
}
