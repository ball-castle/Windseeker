import type { Terrace, Layout, XYZ } from './layout'
import { mix } from './math'
import type { Space } from './space'

export interface Rail {
  a: XYZ
  b: XYZ
  beads: boolean
  t: Terrace
}
// Cut openings from the edges of terraces wherever a road joins or another
// part of the court continues at the same height. Both the rail and its
// collider are built from this list, including the long side bridges.
export function boundaries(area: Pick<Layout, 'roads' | 'terraces'>, world: Space) {
  const rails: Rail[] = []
  for (const t of area.terraces) {
    if (t.garden || t.w < 9 || t.d < 9) continue
    for (const alongX of [true, false])
      for (const sign of [-1, 1]) {
        const length = (alongX ? t.w : t.d) - 0.87
        const side = (alongX ? t.d : t.w) * 0.5
        const pt = (u: number, inset = 0.438): XYZ => [
          t.x + (alongX ? u : sign * (side - inset)),
          t.y,
          t.z + (alongX ? sign * (side - inset) : u),
        ]
        const clear = (u: number) => {
          const [x, , z] = pt(u, -0.18)
          for (const a of area.terraces) {
            if (t === a || a.y < t.y - 0.3) continue
            if (Math.abs(a.x - x) < a.w * 0.5 + 0.18 && Math.abs(a.z - z) < a.d * 0.5 + 0.18) return false
          }
          for (const r of area.roads) {
            const ax = x - r.x0,
              az = z - r.z0
            const tangent = ax * r.dx + az * r.dz
            if (tangent < -1.1 || tangent > r.len + 1.1) continue
            if (Math.abs(r.height(tangent / r.len) - t.y) > 16) continue
            if (Math.abs(ax * r.dz - az * r.dx) < r.w * 0.5 + 0.35) return false
          }
          return true
        }
        const n = Math.ceil(length / 0.27)
        let start: number | undefined
        for (let j = 0; j <= n; j++) {
          const u = mix(-length * 0.5, length * 0.5, j / n)
          const on = j < n && clear(u)
          if (on && start === undefined) start = u
          if (!on && start !== undefined) {
            if (u - start > 0.94) {
              const a = pt(start),
                b = pt(u)
              rails.push({ a, b, beads: t.y <= 132 && Math.abs(t.x) < 90, t })
              world.box(
                (a[0] + b[0]) * 0.5,
                (a[2] + b[2]) * 0.5,
                Math.abs(a[0] - b[0]) + 0.16,
                Math.abs(a[2] - b[2]) + 0.16,
                t.y - 0.09,
                t.y + 0.96,
                true
              )
            }
            start = undefined
          }
        }
      }
  }
  return rails
}
