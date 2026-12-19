import { Data3DTexture, LinearFilter, RedFormat, Vector3, type Scene } from 'three'

// The two inhabited elevations share a volume with a metre per texel.
// Accumulating the diffuse light once also lights the moving robe and boat,
// without looping over hundreds of nearby lanterns in each fragment.
export function lampVolume(scene: Scene) {
  const W = 256,
    H = 128,
    D = 288
  const data = new Uint8Array(W * H * D)
  const p = new Vector3()
  scene.updateMatrixWorld()
  scene.traverse((o) => {
    const lights = o.userData.lamps
    if (!lights) return
    for (const [x, y, z, power] of lights) {
      p.set(x, y, z).applyMatrix4(o.matrixWorld)
      const lake = p.y < 40
      if (lake) p.add(new Vector3(-130, 2, 8))
      else p.add(new Vector3(136, -67, 208))
      const x0 = Math.floor(p.x),
        y0 = Math.floor(p.y),
        z0 = Math.floor(p.z)
      for (let k = Math.max(z0 - 8, 0); k <= Math.min(z0 + 8, D - 1); k++) {
        for (let j = Math.max(y0 - 8, lake ? 0 : 25); j <= Math.min(y0 + 8, lake ? 22 : H - 1); j++) {
          const yz = (j - p.y) ** 2 + (k - p.z) ** 2
          if (yz >= 64) continue
          for (let i = Math.max(x0 - 8, 0); i <= Math.min(x0 + 8, W - 1); i++) {
            const d2 = yz + (i - p.x) ** 2
            if (d2 >= 64) continue
            const f = (power * (1 - d2 / 64) ** 2) / (1.25 + d2)
            const n = i + W * (j + k * H)
            data[n] = Math.min(255, data[n] + Math.round(f * 116))
          }
        }
      }
    }
  })
  const field = new Data3DTexture(data, W, H, D)
  field.minFilter = field.magFilter = LinearFilter
  field.format = RedFormat
  field.unpackAlignment = 1
  field.needsUpdate = true
  return field
}
