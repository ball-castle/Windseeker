import type { Hall } from './layout'
import { mix } from './math'
import { TOWER_TAPER } from './scale'
import { Finish as F, Sculpt, type Point } from './mesh'
import { eaves, elevation } from './roofs'
import { brass, red, gold, ink, white } from './stone'

// Keep the same roof function and silhouette as the near halls, but merge
// the tiny rafters, tiles and brackets into continuous bands beyond the court.
export function distantHall(h: Hall) {
  const pen = new Sculpt().frame(h.x, 0, h.z, h.yaw)
  const tower = h.style === 'tower',
    jade = h.style === 'gate' || h.style === 'sanctum' || h.style === 'hall'
  const roofs = eaves(h)
  for (const r of roofs) {
    const { xSpan: wx, zSpan: wz, thickness: th, ridge, tier: i, horn } = r
    const s = tower ? TOWER_TAPER ** i : 1 - 0.185 * i
    const x = h.w * 0.447 * s,
      z = h.d * 0.424 * s
    const low = i === 0 ? h.y : roofs[i - 1].y + 0.11 * h.h
    const height = r.y - low
    const closed = tower || h.style === 'hall' || i > 0
    if (closed) {
      pen.box(0, low + height * 0.5, 0, x * 1.69, height, z * 1.64, 0x432823, F.Wood)
      for (const band of [0.18, 0.712, 0.798])
        pen.box(0, low + height * band, 0, x * 1.76, 0.118, z * 1.71, brass, F.Gold)
      for (const k of [-1, 1])
        for (const j of [-1, 1]) {
          pen.box(
            k * x * 0.37,
            low + height * 0.477,
            j * z * 0.825,
            x * 0.253,
            height * 0.417,
            0.064,
            0xac6730,
            F.Light
          )
          pen.box(
            j * x * 0.847,
            low + height * 0.477,
            k * z * 0.36,
            0.064,
            height * 0.411,
            z * 0.23,
            0x9e592a,
            F.Light
          )
          pen.box(k * x * 0.37, low + height * 0.47, j * z * 0.842, 0.082, height * 0.497, 0.087, red, F.Wood)
          pen.box(j * x * 0.856, low + height * 0.47, k * z * 0.36, 0.095, height * 0.483, 0.076, red, F.Wood)
        }
    }
    if (i === 0 && h.style === 'sanctum')
      for (const sign of [-1, 1]) {
        pen.box(x * 0.51 * sign, low + height * 0.5, 0, x * 0.65, height, z * 1.58, 0x682b24, F.Wood)
        for (const j of [-1, 1])
          for (let k = 0; k < 4; k++) {
            pen.box(
              sign * (4.5 + k * 2.29),
              low + height * 0.472,
              j * z * 0.793,
              1.53,
              height * 0.42,
              0.092,
              k % 2 ? 0x342920 : 0xa75d29,
              k % 2 ? F.Glaze : F.Light
            )
          }
      }
    if (i > 0) {
      pen.box(0, low, 0, x * 2.3, 0.42, z * 2.31, red, F.Wood)
      pen.box(0, low + 0.28, 0, x * 2.35, 0.13, z * 2.35, brass, F.Gold)
    }
    pen.box(0, r.y - th * 0.93, 0, 2.16 * x, th * 1.78, 2.15 * z, 0x5f2c22, F.Wood)
    pen.box(0, r.y - th * 1.76, 0, 2.18 * x, 0.108, 2.18 * z, brass, F.Gold)
    const count = h.style === 'gallery' || h.style === 'sanctum' ? 7 : jade ? 5 : 3
    for (const sign of [-1, 1]) {
      for (let j = 0; j <= count; j++) {
        const px = x * ((2 * j) / count - 1),
          w = Math.min(0.79, height * 0.087)
        pen.box(
          px,
          low + 0.5 * height,
          z * sign,
          w,
          height,
          w,
          jade && i === 0 ? white : red,
          jade ? F.Marble : F.Wood
        )
      }
    }
    for (let face = 0; face < 4; face++) {
      const side = face < 2 ? -1 : 1,
        along = face % 2 === 0
      const at = (t: number, k: number, dy = 0): Point => {
        const x = mix(wx, ridge, k),
          z = wz * (1 - k)
        return [x * (along ? t : side), elevation(r, t, k) + dy, z * (along ? side : t)]
      }
      const cols = 8,
        rows = 4,
        base = pen.size
      const X = along ? 0 : side,
        Z = along ? side : 0
      for (let row = 0; row <= rows; row++)
        for (let j = 0; j <= cols; j++) {
          const u = (2 * j) / cols - 1,
            t = row / rows
          pen.vert(...at(u, t), X, 0.98, Z, 0x244553, F.Roof, u * wx, t * wz)
          if (row > 0 && j > 0) {
            const a = base + (row - 1) * (cols + 1) + j - 1
            pen.face(a, a + 1, a + cols + 2, a + cols + 1)
          }
        }
      for (let j = 0; j < cols; j++) {
        const u = (2 * j) / cols - 1,
          v = u + 2 / cols
        pen.poly(at(u, 0), at(u, 0, -0.43 * th), at(v, 0, -0.43 * th), at(v, 0), gold, F.Gold)
        pen.poly(at(u, 0, -0.43 * th), at(u, 0, -th), at(v, 0, -th), at(v, 0, -0.43 * th), ink, F.Glaze)
      }
    }
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        const pt = (t: number): Point => [a * mix(wx, ridge, t), elevation(r, 1, t) + th * 0.69, b * wz * (1 - t)]
        for (let j = 0; j < 4; j++)
          pen.rod(pt(j / 4), pt((j + 1) / 4), th * 0.51, gold, F.Gold, 4, th * 0.51, false)
        const [px, py, pz] = pt(0)
        pen.rod(
          [px, py, pz],
          [px + a * horn * 0.67, py + 0.99 * horn, pz + b * horn * 0.67],
          th * 0.74,
          gold,
          F.Gold,
          4,
          0.032,
          false
        )
      }
    if (ridge > 0) {
      pen.box(0, r.y + r.rise + th, 0, 2 * ridge, 1.42 * th, th, gold, F.Gold)
      for (const k of [-1, 1])
        pen.cylinder(k * ridge, r.y + r.rise + horn * 0.62, 0, th * 0.74, horn * 1.21, gold, F.Gold, 5, 0.025)
    } else if (r.apex) pen.cylinder(0, r.y + r.rise + 1.52, 0, th * 1.61, 3.26, gold, F.Gold, 7, 0.04)
  }
  return pen
}
