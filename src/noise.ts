import {
  Data3DTexture,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGBAFormat,
  UnsignedByteType,
} from 'three'
import { clamp, mix, rng } from './math'

// Periodic, fractured strata. Distances to the two nearest centres give a
// fissure mask, while the centre index varies the hue of each rock plate.
export function stratumMap() {
  const n = 512,
    cells = 13,
    rand = rng(2389)
  const out = new Uint8Array(n * n * 4)
  const pts = Array.from({ length: cells * cells }, () => [rand(0.02, 0.98), rand(0.01, 0.99), rand(0.012, 0.997)])
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const X = (x * cells) / n,
        Y = (y * cells) / n
      const a = Math.floor(X),
        b = Math.floor(Y)
      let nearest = 100,
        next = 100,
        id = 0,
        dx = 0,
        dy = 0
      for (let j = b - 1; j <= b + 1; j++)
        for (let i = a - 1; i <= a + 1; i++) {
          const q = pts[((j + cells) % cells) * cells + ((i + cells) % cells)]
          const u = X - i - q[0],
            v = Y - j - q[1],
            d = u * u + v * v
          if (d < nearest) {
            next = nearest
            nearest = d
            id = q[2]
            dx = u
            dy = v
          } else if (d < next) next = d
        }
      const edge = Math.sqrt(next) - Math.sqrt(nearest)
      const k = 4 * (y * n + x)
      out[k] = Math.round(clamp(edge * 2.2) * 255)
      out[k + 1] = Math.round(id * 255)
      out[k + 2] = Math.round(clamp(0.5 + dx * 0.52) * 255)
      out[k + 3] = Math.round(clamp(0.5 + dy * 0.52) * 255)
    }
  const tex = new DataTexture(out, n, n, RGBAFormat, UnsignedByteType)
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.minFilter = LinearMipmapLinearFilter
  tex.magFilter = LinearFilter
  tex.generateMipmaps = true
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

// Seamless multi-octave fields generated at load time. One fetch supplies
// albedo variation, fine grain, a ridged mineral pattern and raw noise.
export function makeFields(n = 512) {
  const data = new Uint8Array(n * n * 4),
    random = rng(9028)
  const layer = Float32Array.from({ length: n * n }, () => random())
  function tile(x: number, z: number, res: number, offset = 0) {
    const u = (x * res) / n,
      v = (z * res) / n
    const a = Math.floor(u),
      b = Math.floor(v)
    let fx = u - a,
      fz = v - b
    fx = fx * fx * (3 - 2 * fx)
    fz = fz * fz * (3 - 2 * fz)
    const x0 = (a + offset) % res,
      x1 = (x0 + 1) % res
    const y0 = ((b + offset) % res) * n,
      y1 = ((b + offset + 1) % res) * n
    return mix(mix(layer[y0 + x0], layer[y0 + x1], fx), mix(layer[y1 + x0], layer[y1 + x1], fx), fz)
  }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = (j * n + i) * 4
      const a = tile(i, j, 8),
        b = tile(i, j, 16),
        c = tile(i, j, 32),
        d = tile(i, j, 64),
        e = tile(i, j, 128),
        f = tile(i, j, 256)
      const grain = layer[k / 4]
      data[k] = Math.round(
        255 * clamp((a * 0.48 + b * 0.24 + c * 0.14 + d * 0.078 + e * 0.04 + f * 0.022 - 0.5) * 1.37 + 0.5)
      )
      data[k + 1] = Math.round(255 * (c * 0.35 + d * 0.22 + e * 0.18 + f * 0.15 + grain * 0.1))
      data[k + 2] = Math.round(255 * Math.abs(b * 0.45 + c * 0.22 + d * 0.16 + e * 0.1 + f * 0.07 - 0.5) * 1.96)
      data[k + 3] = Math.round(255 * grain)
    }
  const tex = new DataTexture(data, n, n, RGBAFormat, UnsignedByteType)
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.minFilter = LinearMipmapLinearFilter
  tex.magFilter = LinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}

// Rasterise periodic collections of rounded cells into two density channels.
// Each cell only visits voxels within its influence radius.
function billows(n: number, cells: number, seed: number) {
  const random = rng(seed),
    step = n / cells
  const volume = new Uint8Array(n * n * n)
  for (let i = 0; i < cells; i++)
    for (let j = 0; j < cells; j++)
      for (let k = 0; k < cells; k++) {
        const x = (i + random(0.08, 0.92)) * step,
          y = (j + random(0.08, 0.92)) * step,
          z = (k + random(0.08, 0.92)) * step
        const r = step * random(0.82, 1.24)
        for (let a = Math.floor(x - r); a <= x + r; a++)
          for (let b = Math.floor(y - r); b <= y + r; b++) {
            const d = (a - x) ** 2 + (b - y) ** 2
            if (d > r * r) continue
            const offset = ((a + n) % n) + ((b + n) % n) * n
            for (let c = Math.floor(z - r); c <= z + r; c++) {
              const f = 1 - (d + (c - z) ** 2) / (r * r)
              if (f <= 0) continue
              const idx = offset + ((c + n) % n) * n * n
              volume[idx] = Math.max(volume[idx], 255 * f * f)
            }
          }
      }
  return volume
}
export function makeVolume(n = 64) {
  const data = new Uint8Array(n * n * n * 4),
    random = rng(991)
  const low = billows(n, 6, 584),
    high = billows(n, 15, 751)
  const raw = Float32Array.from({ length: n * n * n }, () => random())
  function cell(x: number, y: number, z: number, res: number) {
    const u = (x * res) / n,
      v = (y * res) / n,
      w = (z * res) / n
    const a = Math.floor(u),
      b = Math.floor(v),
      c = Math.floor(w)
    let fx = u - a,
      fy = v - b,
      fz = w - c
    fx = fx * fx * (3 - 2 * fx)
    fy = fy * fy * (3 - 2 * fy)
    fz = fz * fz * (3 - 2 * fz)
    const x1 = (a + 1) % res,
      y0 = b * n,
      y1 = ((b + 1) % res) * n,
      z0 = c * n * n,
      z1 = ((c + 1) % res) * n * n
    const h = mix(mix(raw[z0 + y0 + a], raw[z0 + y0 + x1], fx), mix(raw[z0 + y1 + a], raw[z0 + y1 + x1], fx), fy)
    const l = mix(mix(raw[z1 + y0 + a], raw[z1 + y0 + x1], fx), mix(raw[z1 + y1 + a], raw[z1 + y1 + x1], fx), fy)
    return mix(h, l, fz)
  }
  for (let z = 0; z < n; z++)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const k = (x + n * (y + n * z)) * 4
        const a = cell(x, y, z, 4),
          b = cell(x, y, z, 8),
          c = cell(x, y, z, 16),
          d = cell(x, y, z, 32)
        data[k] = 255 * clamp(0.5 + 1.32 * (0.51 * a + 0.27 * b + 0.15 * c + 0.07 * d - 0.5))
        data[k + 1] = low[k / 4]
        data[k + 2] = high[k / 4]
        data[k + 3] = 255 * clamp(0.5 + 1.4 * (0.53 * c + 0.3 * d + 0.17 * raw[k / 4] - 0.5))
      }
  const tex = new Data3DTexture(data, n, n, n)
  tex.format = RGBAFormat
  tex.type = UnsignedByteType
  tex.wrapS = tex.wrapT = tex.wrapR = RepeatWrapping
  tex.minFilter = tex.magFilter = LinearFilter
  tex.unpackAlignment = 1
  tex.needsUpdate = true
  return tex
}
