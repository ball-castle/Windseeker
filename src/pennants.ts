import { Finish as F, Pieces, type Point, type Sculpt } from './mesh'
import type { Painter } from './renderer'
import type { Space } from './space'
import { brass, gold, ink, red, white } from './stone'
import { TAU } from './math'

// Each cloth is a subdivided sheet, with dyed borders and a tapered swallow
// tail. The same vertex deformation is used by the colour and shadow passes.
function cloth(g: Sculpt, x: number, y: number, z: number, side: number, scale: number, dark: boolean) {
  const steps = 25
  const widths = [0, 0.044, 0.078, 0.119, 0.145, 0.25, 0.375, 0.5, 0.625, 0.75, 0.855, 0.881, 0.922, 0.956, 1]
  const tint = (col: number, row: number, u: number, v: number) => {
    const edge = Math.min(col, widths.length - 2 - col)
    if (edge === 0 || edge === 3 || row === 1 || row === steps - 3) return 0xf1c875
    if (edge <= 2 || row === 0 || row >= steps - 2) return dark ? 0x722528 : 0x195967
    const d = Math.abs(u - 0.5) * 2
    if (v > 0.49 && Math.abs(v - 0.7 - 0.12 * Math.sin(8 * d)) < 0.024) return 0xffda91
    return dark ? 0x993627 : 0xf0e4c4
  }
  const p = (u: number, v: number): Point => [
    x - side * (0.28 + u * 1.39) * scale,
    y - (v * 4.83 - v ** 7 * 0.57 * (1 - 2 * Math.abs(u - 0.5))) * scale,
    z + scale * 0.048 * Math.sin(u * 11 + v * 7),
  ]
  for (let row = 0; row < steps; row++)
    for (let col = 0; col < widths.length - 1; col++) {
      const t0 = row / steps,
        t1 = (row + 1) / steps,
        u = widths[col],
        w = widths[col + 1]
      const c = tint(col, row, (u + w) * 0.5, (t0 + t1) * 0.5)
      const k = g.size
      for (const [a, b] of [
        [u, t0],
        [u, t1],
        [w, t1],
        [w, t0],
      ]) {
        const shade = 1 - 0.12 * Math.cos(a * 12.56 + b * 4.4)
        g.vert(...p(a, b), 0, 0, 1, c, F.Banner, a, b, shade)
      }
      g.face(k, k + 1, k + 2, k + 3)
    }
}
function standard(g: Sculpt, x: number, y: number, z: number, side: number, s: number, dark: boolean) {
  const px = (dx: number) => x - side * dx * s
  const rod = (v: number, r: number, h: number, c: number, m: F, r2 = r) =>
    g.cylinder(x, y + v * s, z, r * s, h * s, c, m, 10, r2 * s)
  g.box(x, y + 0.13 * s, z, 1.05 * s, 0.27 * s, 1.05 * s, white, F.Marble)
  rod(0.48, 0.53, 0.47, ink, F.Glaze, 0.31)
  rod(0.8, 0.37, 0.2, brass, F.Gold)
  rod(4.33, 0.117, 7.04, red, F.Wood, 0.093)
  for (const h of [0.96, 1.15, 1.3, 6.73, 7.29, 7.55]) rod(h, 0.155, 0.09, gold, F.Gold)
  rod(7.91, 0.16, 0.46, brass, F.Gold, 0.052)
  g.ball(x, y + 8.14 * s, z, 0.128 * s, 0.218 * s, 0.128 * s, 0xf5ba56, F.Gold)
  g.rod([px(-0.31), y + 7.18 * s, z], [px(2.03), y + 7.18 * s, z], 0.069 * s, ink, F.Glaze, 9)
  g.ball(px(2.06), y + 7.18 * s, z, 0.105 * s, 0.105 * s, 0.105 * s, gold, F.Gold)
  const points: Point[] = []
  for (let j = 0; j < 7; j++) {
    const t = j / 6
    points.push([px(1.87 * t), y + s * (7.88 - 0.66 * t - 0.114 * Math.sin(Math.PI * t)), z])
  }
  g.line(points, 0.024 * s, brass, F.Gold, 5)
  for (let i = 0; i < 6; i++) {
    const a = i / 5
    g.box(px(0.28 + 1.39 * a), y + 7.067 * s, z, 0.071 * s, 0.27 * s, 0.054 * s, brass, F.Gold)
  }
  const t = 7.61 * s
  for (let i = 0; i < 8; i++) {
    const a = (TAU * i) / 8
    g.ball(
      x + 0.145 * s * Math.sin(a),
      y + t,
      z + 0.145 * s * Math.cos(a),
      s * 0.071,
      s * 0.201,
      s * 0.071,
      gold,
      F.Gold,
      6,
      3
    )
  }
  cloth(g, x, y + 6.96 * s, z, side, s, dark)
}
export function pennants(painter: Painter, space: Space) {
  const parts = new Pieces(painter.scene, painter.surface, '迎风幡')
  for (const [px, y, z, s, dark] of [
    [8.27, 112, 19.15, 0.92, 0],
    [11.71, 118, -35.7, 1, 1],
    [18.93, 121, -67.86, 1.21, 0],
    [21.3, 130, -89.21, 1.25, 1],
    [8.51, 152, -156.6, 0.96, 0],
  ]) {
    for (const sign of [-1, 1]) {
      standard(parts.pen, px * sign, y, z, sign, s, !!dark)
      space.pole(px * sign, z, 0.23 * s, y, y + s * 8.24)
    }
    parts.flush(155)
  }
  return parts
}
