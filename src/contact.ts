import { DataTexture, LinearFilter, RedFormat, UnsignedByteType } from 'three'
import type { Room } from './chambers'

// One tile per occupied storey, in its own floor coordinates. The apron is
// wider than the wall, so bilinear samples cannot leak to the next storey.
export class ContactAtlas {
  static readonly columns = 8
  private readonly stride = 192
  private readonly width = ContactAtlas.columns * this.stride
  private readonly pixels = new Uint8Array(this.width ** 2).fill(255)
  readonly texture = new DataTexture(this.pixels, this.width, this.width, RedFormat, UnsignedByteType)
  constructor() {
    this.texture.name = '室内软阴影'
    this.texture.magFilter = this.texture.minFilter = LinearFilter
    this.texture.needsUpdate = true
  }
  paint(
    r: Room,
    tile: number,
    x: number,
    z: number,
    w: number,
    d: number,
    height: number,
    round = false,
    open = false
  ) {
    if (tile >= ContactAtlas.columns ** 2) throw Error('Room atlas capacity exceeded')
    const n = this.stride
    const px = (n * 0.47) / r.a,
      pz = (n * 0.47) / r.b
    const cx = x * px + n * 0.5,
      cy = z * pz + n * 0.5
    const shift = ((tile % 8) + Math.floor(tile / 8) * this.width) * n
    const blur = 0.14 + Math.min(0.565, height * 0.196)
    const dx = (w * 0.55 + blur * 1.65) * px,
      dy = (d * 0.55 + blur * 1.65) * pz
    const A = w * 0.419,
      B = d * 0.419
    const soft = open ? 0.25 : round ? 0.447 : 0.54
    for (let j = Math.max(0, Math.floor(cy - dy)); j < Math.min(n, cy + dy); j++) {
      const zz = Math.abs((j + 0.5 - cy) / pz)
      for (let i = Math.max(0, Math.floor(cx - dx)); i < Math.min(n, cx + dx); i++) {
        const xx = Math.abs((i + 0.5 - cx) / px)
        let u = Math.max(0, xx - A),
          v = Math.max(0, zz - B)
        if (round) {
          u = Math.max(0, Math.sqrt(xx * xx + zz * zz) - A * 0.8)
          v = 0
        }
        const q = u * u + v * v
        const foot = open ? (xx - A) ** 2 + (zz - B * 0.832) ** 2 : q
        const s = soft * Math.exp((-q * 1.65) / (blur * blur)) + (open ? 0.53 : 0.273) * Math.exp(-foot * 48)
        const address = shift + i + j * this.width
        this.pixels[address] = Math.max(26, Math.round(this.pixels[address] * (1 - s)))
      }
    }
  }
}
