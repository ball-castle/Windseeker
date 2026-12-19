import { TAU } from './math'
import { Finish as F, type Point, type Sculpt } from './mesh'

const jade = 0x37605e,
  dark = 0x28434a,
  gilt = 0xe7bc68,
  umber = 0x926e44,
  pearl = 0xefdfb4
// Radiating stone tesserae with inset metal fillets. All bands have a slight
// vertical offset so they remain stable over the marble grid in close shots.
export function inlay(g: Sculpt, r: number, deep = false) {
  const at = (angle: number, rad: number, y: number): Point => [
    Math.sin(angle) * rad * r,
    y,
    Math.cos(angle) * rad * r,
  ]
  const annulus = (k: number, w: number, y: number, col: number, m = F.Gold) =>
    g.ring(0, y, 0, k * r, w * r, col, m, 112)
  g.cylinder(0, 0.007, 0, r, 0.018, deep ? dark : 0xc4bba0, F.Marble, 80)
  annulus(0.929, 0.142, 0.018, deep ? 0x162e3a : jade, F.Glaze)
  annulus(0.79, 0.123, 0.018, deep ? 0x455857 : 0xe0d4b9, F.Marble)
  annulus(0.675, 0.093, 0.018, deep ? 0x213f48 : 0x7d9590, F.Glaze)
  annulus(0.51, 0.209, 0.018, deep ? 0x18343a : 0xf0e5cc, F.Marble)
  annulus(0.316, 0.147, 0.018, deep ? 0x284c51 : 0xd8c9a5, F.Glaze)
  annulus(0.199, 0.064, 0.018, jade, F.Glaze)
  for (const band of [0.998, 0.978, 0.881, 0.858, 0.722, 0.706, 0.64, 0.622, 0.391, 0.364, 0.228, 0.178]) {
    annulus(band, 0.009, 0.021, band > 0.86 ? gilt : deep ? gilt : umber)
  }
  for (let j = 0; j < 64; j++) {
    const a = (TAU * j) / 64,
      b = TAU / 64
    const long = j % 8 === 0,
      h = long ? 0.034 : 0.019
    g.poly(
      at(a - b * 0.09, 0.893, 0.025),
      at(a + b * 0.09, 0.893, 0.025),
      at(a + b * 0.04, 0.961, 0.025),
      at(a - b * 0.04, 0.961, 0.025),
      long ? pearl : gilt,
      F.Gold
    )
    const points = [
      at(a + b * 0.13, 0.928, 0.024),
      at(a + b * 0.5, 0.928 + h, 0.024),
      at(a + b * 0.87, 0.928, 0.024),
      at(a + b * 0.5, 0.928 - h, 0.024),
    ]
    g.poly(points[0], points[1], points[2], points[3], j % 2 ? 0xcfa76a : 0xe8dfc0, F.Gold)
  }
  const signs = [7, 3, 5, 1, 0, 4, 2, 6]
  for (let j = 0; j < 8; j++) {
    const a = (TAU * j) / 8
    for (let row = 0; row < 3; row++) {
      const k = 0.746 + row * 0.043
      const line = (p: number, q: number) => {
        g.poly(
          at(a + p, k, 0.025),
          at(a + q, k, 0.025),
          at(a + q, k + 0.019, 0.025),
          at(a + p, k + 0.019, 0.025),
          deep ? pearl : 0x495456,
          F.Glaze
        )
      }
      if ((signs[j] >> row) & 1) line(-0.136, 0.136)
      else {
        line(-0.136, -0.026)
        line(0.026, 0.136)
      }
    }
    for (const side of [-1, 1]) {
      const points: Point[] = []
      for (let n = 0; n <= 9; n++) {
        const t = n / 9,
          phi = a + side * (0.33 * Math.sin(t * Math.PI) * (0.97 - 0.46 * t))
        points.push(at(phi, 0.285 + 0.334 * t, 0.028))
        if (n)
          g.poly(
            at(a, 0.285 + (0.334 * (n - 1)) / 9, 0.023),
            points[n - 1],
            points[n],
            at(a, 0.285 + 0.334 * t, 0.023),
            side > 0 ? (deep ? 0x185365 : 0x829998) : deep ? 0x285d60 : 0xb1bfb1,
            F.Glaze
          )
      }
      g.line(points, 0.005 * r, gilt, F.Gold, 5)
      g.poly(
        at(a, 0.213, 0.027),
        at(a + side * 0.116, 0.393, 0.028),
        at(a, 0.54, 0.027),
        undefined,
        side > 0 ? 0xffda86 : 0xad7637,
        F.Gold
      )
    }
    for (let i = 0; i < 6; i++) {
      const phi = a + (TAU * (i + 0.5)) / 48
      g.poly(
        at(phi, 0.65, 0.025),
        at(phi - 0.03, 0.676, 0.025),
        at(phi, 0.7, 0.025),
        at(phi + 0.03, 0.676, 0.025),
        gilt,
        F.Gold
      )
    }
    const b = a + TAU / 16
    g.poly(
      at(b, 0.73, 0.026),
      at(b - 0.081, 0.787, 0.026),
      at(b, 0.849, 0.026),
      at(b + 0.081, 0.787, 0.026),
      jade,
      F.Glaze
    )
    g.poly(
      at(b, 0.758, 0.028),
      at(b - 0.042, 0.787, 0.028),
      at(b, 0.823, 0.028),
      at(b + 0.042, 0.787, 0.028),
      gilt,
      F.Gold
    )
  }
  g.cylinder(0, 0.017, 0, 0.148 * r, 0.018, deep ? 0x6caead : 0xefdfbe, deep ? F.Light : F.Glaze, 32)
  annulus(0.149, 0.016, 0.03, gilt)
  for (let i = 0; i < 4; i++) {
    const a = (TAU * i) / 4
    g.poly(
      at(a, 0.135, 0.034),
      at(a + 0.7, 0.052, 0.034),
      at(a + Math.PI, 0.135, 0.034),
      at(a - 0.7, 0.052, 0.034),
      gilt,
      F.Gold
    )
  }
}
