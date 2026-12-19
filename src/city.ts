import * as T from 'three'
import { distantHall } from './distant'
import type { Layout, Hall } from './layout'
import { clamp, mix, smooth } from './math'
import { Finish as F, Pieces, Sculpt, type Point } from './mesh'
import { eaves, roof } from './roofs'
import { white, stone, alabaster, gold, brass, red, ink, timber, lantern } from './stone'
import type { Painter } from './renderer'
import type { Space } from './space'
import { chambers } from './chambers'
import { TOWER_TAPER } from './scale'
import { roomShell, slabWithWell, artwork } from './joinery'
import { carving } from './relief'
import { dragon, base, soffit, corbel } from './ornament'

const green = 0x265553,
  dark = 0x332827,
  vermilion = 0x862c21,
  gilt = 0xda9f4e
const columnShade = 0xe7ddc9

function pillar(g: Sculpt, c: Sculpt, x: number, z: number, y: number, h: number, r: number, jade: boolean) {
  const col = jade ? columnShade : vermilion
  const type = jade ? F.Marble : F.Wood
  const n = h > 8 ? 16 : 12
  const cyl = (v: number, w: number, height: number, tint: number, finish: F, top = w) => {
    g.cylinder(x, y + v * r, z, w * r, height * r, tint, finish, n, top * r)
  }
  const cap = (v: number, w: number, height: number, tint: number, finish: F) => {
    c.cylinder(x, y + v * r, z, w * r, height * r, tint, finish, n)
  }
  g.box(x, y + r * 0.15, z, r * 3.36, r * 0.32, r * 3.36, stone, F.Marble)
  cyl(0.51, 1.67, 0.49, alabaster, F.Marble, 1.41)
  cyl(0.89, 1.36, 0.36, brass, F.Gold, 1.28)
  cyl(1.26, 1.54, 0.43, white, F.Marble, 1.14)
  g.cylinder(x, y + (h + 1.32 * r) * 0.5, z, r, h - 1.36 * r, col, type, n, r * 0.89, false)
  const upper = h / r
  cyl(upper - 1.7, 1.11, 0.7, jade ? gold : gilt, F.Gold, 0.97)
  cyl(upper - 1.1, 1.18, 0.42, ink, F.Glaze, 1.25)
  g.box(x, y + h - 0.48 * r, z, 3 * r, r, 3 * r, red, F.Wood)
  for (const a of [1.53, 1.83, upper - 2.34, upper - 2.18]) cap(a, 1.04, 0.117, gold, F.Gold)
  base(c, x, z, y, h, r, jade)
}
function bracket(g: Sculpt, x: number, z: number, y: number, r: number, ax: number, az: number) {
  // Crossed cantilevers, each tier stepping outward below the roof.
  for (let i = 0; i < 3; i++) {
    const w = (1.4 + i * 0.5) * r,
      yy = y + i * 0.67 * r
    const xx = x + ax * r * 0.51 * i,
      zz = z + az * r * 0.51 * i
    const pt = (side: number, out: number, h: number): Point => [
      xx + az * side + ax * out,
      yy + h,
      zz - ax * side + az * out,
    ]
    g.beam(pt(-w, 0, 0), pt(w, 0, 0), r * 0.53, r * 0.47, i === 1 ? gilt : green, i === 1 ? F.Gold : F.Wood)
    for (const s of [-1, 1]) {
      g.beam(pt(w * s, 0, 0), pt(w * s * 1.31, 0, 0.49 * r), r * 0.49, r * 0.42, brass, F.Gold)
      g.box(...pt(w * s, 0, r * 0.42), 0.77 * r, 0.44 * r, 0.77 * r, red, F.Wood)
    }
    g.beam(pt(0, -r * 0.81, 0.19 * r), pt(0, w * 0.97, 0.19 * r), r * 0.72, r * 0.56, i === 1 ? red : green, F.Wood)
    g.box(...pt(0, w * 0.94, 0.19 * r), r * 0.57, r * 0.4, r * 0.57, gold, F.Gold)
  }
}
function wall(
  g: Sculpt,
  c: Sculpt,
  x0: number,
  y: number,
  z0: number,
  x1: number,
  z1: number,
  h: number,
  lit: boolean,
  detail: boolean
) {
  const len = Math.hypot(x1 - x0, z1 - z0)
  const dx = (x1 - x0) / len,
    dz = (z1 - z0) / len
  function p(t: number, v: number, r = 0): Point {
    return [mix(x0, x1, t) + r * dz, y + h * v, mix(z0, z1, t) - r * dx]
  }
  const n = Math.ceil(len / 2.3)
  const wood = 0x6b291f
  g.beam(p(0, 0.5), p(1, 0.5), 0.31, h, wood, F.Wood, 0.79)
  const frame = (
    x: number,
    z: number,
    v: number,
    r: number,
    col: number,
    width: number,
    height: number,
    mat = F.Wood
  ) => {
    g.beam(p(x, v, r), p(z, v, r), width, height, col, mat)
  }
  for (const k of [0.13, 0.26, 0.72, 0.81]) frame(0, 1, k, 0.193, brass, 0.113, 0.085, F.Gold)
  for (let i = 0; i < n; i++) {
    const a = i / n,
      b = (i + 1) / n
    const t0 = a + 0.067 / n,
      t1 = b - 0.067 / n
    const mat = lit && i % 3 !== 0 ? F.Screen : F.Glaze
    frame(
      t0,
      t1,
      0.49,
      0.16,
      mat === F.Screen ? (i % 3 === 1 ? 0xfebe73 : 0xab6742) : 0x362a25,
      0.088,
      0.426 * h,
      mat
    )
    if (mat === F.Screen) g.lamp(...p((t0 + t1) * 0.5, 0.49, 0.57), 1.29)
    g.box(...p(a, 0.5, 0.19), 0.13, h, 0.13, red, F.Wood)
    const carved = (v: number, size: number, id: 'lotus' | 'seal') => {
      const low = v - size / 2,
        high = v + size / 2
      carving(g, id, p(t1, low, 0.212), p(t0, low, 0.212), p(t0, high, 0.212), p(t1, high, 0.212), 0x8d4931)
      for (const f of [low, high]) frame(t0, t1, f, 0.214, brass, 0.053, 0.043, F.Bronze)
    }
    carved(0.193, 0.118, 'lotus')
    if (h > 4.2) carved(0.759, 0.071, 'seal')
    if (h > 5.7) {
      const height = Math.min(0.125 * h, 1.598) / h
      carved(0.062, height * 0.944, 'seal')
    }
    if (i % 2 === 0) {
      const t = (i + Math.min(2, n - i)) / n
      artwork(g, 'cloud', p(t, 0.854, 0.211), p(a, 0.854, 0.211), p(a, 0.916, 0.211), p(t, 0.916, 0.211), 0xc9b395)
    }
    if (!detail) continue
    for (let j = 0; j < 8; j++) {
      const t = mix(t0, t1, j / 7)
      c.beam(p(t, 0.27, 0.249), p(t, 0.704, 0.249), 0.047, 0.047, j % 2 ? timber : brass, F.Wood)
    }
    for (let j = 0; j < 6; j++) {
      const v = 0.29 + j * 0.078
      c.beam(p(t0, v, 0.245), p(t1, v, 0.245), 0.046, 0.051, timber, F.Wood)
    }
    const mid = (a + b) * 0.5
    c.ball(...p(mid, 0.195, 0.2), 0.098, 0.098, 0.098, gold, F.Gold, 7, 4)
    const points = [p(t0, 0.5, 0.28), p(mid, 0.63, 0.28), p(t1, 0.5, 0.28), p(mid, 0.37, 0.28), p(t0, 0.5, 0.28)]
    for (let j = 0; j < 4; j++) c.beam(points[j], points[j + 1], 0.048, 0.052, gilt, F.Gold)
  }
}
function interiors(g: Sculpt, c: Sculpt, hall: Hall, plan: Space) {
  const { x, y, z, w, d, h, style, yaw } = hall
  const sanctum = style === 'sanctum'
  const tower = style === 'tower',
    gate = style === 'gate',
    hallway = style === 'gallery',
    main = style === 'hall' || sanctum
  const palace = gate || main
  const open = gate || hallway || style === 'kiosk'
  const roofs = eaves(hall)
  const rooms = chambers(hall, roofs)
  const co = Math.cos(yaw),
    si = Math.sin(yaw)
  for (let i = 0; i < roofs.length; i++) {
    const r = roofs[i]
    roof(g, c, r, palace)
    const scale = tower ? TOWER_TAPER ** i : 1 - 0.185 * i
    const W = w * scale,
      D = d * scale
    const bottom = i === 0 ? y : roofs[i - 1].y + (tower ? h * 0.14 : h * 0.09)
    const height = r.y - bottom
    const R = clamp(height * 0.045, 0.169, sanctum ? 1.09 : gate ? 0.862 : 0.722)
    const wx = W * (i > 0 && !tower ? 0.41 : 0.447)
    const wz = D * (i > 0 && !tower ? 0.41 : 0.424)
    const beams = r.y - 0.88 * R
    const jade = (gate || main) && i === 0
    const room = rooms[i]
    if (i > 0 && !room) {
      g.box(0, bottom + 0.1, 0, wx * 2.33, 0.49, wz * 2.33, red, F.Wood)
      g.box(0, bottom + 0.34, 0, wx * 2.35, 0.1, wz * 2.35, brass, F.Gold)
    }
    if (!open || i > 0) {
      const a = wx * 0.813,
        b = wz * 0.79
      const H = height - 0.26
      if (room) {
        const half = room.opening
        // The front wall stops on each side of a fully modelled portal.
        wall(g, c, a, bottom, b, half, b, H, true, i === 0)
        wall(g, c, -half, bottom, b, -a, b, H, true, i === 0)
        wall(g, c, -a, bottom, -b, a, -b, H, true, i === 0)
        roomShell(g, c, room, bottom)
      } else if (sanctum && i === 0) {
        for (const s of [-1, 1]) {
          wall(g, c, a * s, bottom, b * s, 5.508 * s, b * s, H, true, true)
          wall(g, c, -5.508 * s, bottom, b * s, -a * s, b * s, H, true, true)
          wall(g, c, 5.508 * s, y + 16.15, b * s, -5.508 * s, b * s, H - 16.15, false, true)
          for (const sign of [-1, 1]) {
            g.box(5.508 * sign, y + 8.075, b * s, 0.59, 16.15, 1.14, red, F.Wood)
            for (const k of [-1, 1])
              g.box((5.508 + 0.218 * k) * sign, y + 8.075, b * s, 0.082, 16.15, 1.2, gold, F.Gold)
          }
          g.box(0, y + 16.25, b * s, 11.84, 0.55, 1.21, brass, F.Gold)
        }
      } else {
        wall(g, c, a, bottom, b, -a, b, H, true, i === 0)
        wall(g, c, -a, bottom, -b, a, -b, H, true, i === 0)
      }
      wall(g, c, a, bottom, -b, a, b, H, true, i === 0)
      wall(g, c, -a, bottom, b, -a, -b, H, true, i === 0)
      if (i === 0 && !sanctum && !room) g.box(0, y + 0.15, 0, a * 2 + 0.56, 0.3, b * 2 + 0.56, alabaster, F.Marble)
    }
    let coords: number[] = []
    if (sanctum)
      coords = [
        -wx,
        -wx * 0.82,
        -wx * 0.627,
        -wx * 0.443,
        -wx * 0.275,
        wx * 0.275,
        wx * 0.443,
        wx * 0.627,
        wx * 0.82,
        wx,
      ]
    else if (gate && hall.w > 35)
      coords = [
        -wx,
        -wx * 0.835,
        -wx * 0.674,
        -wx * 0.517,
        -wx * 0.353,
        wx * 0.353,
        wx * 0.517,
        wx * 0.674,
        wx * 0.835,
        wx,
      ]
    else if (gate) coords = [-wx, -wx * 0.76, -wx * 0.44, wx * 0.44, wx * 0.76, wx]
    else if (room) {
      const side = Math.max(room.opening + R * 1.41, wx * 0.307)
      const mid = (side + wx) * 0.5
      coords = wx - side > 5.1 ? [-wx, -mid, -side, side, mid, wx] : [-wx, -side, side, wx]
    } else {
      const n = hallway ? Math.max(2, Math.round(W / 4.25)) : Math.max(1, Math.floor(W / (tower ? 4.64 : 4.2)))
      const count = style === 'kiosk' && n % 2 === 0 ? n + 1 : n
      for (let j = 0; j <= count; j++) coords.push(((j * 2) / count - 1) * wx)
    }
    const col = (px: number, pz: number) => {
      if (i === 0) {
        pillar(g, c, px, pz, bottom, height - R * 1.55, R, jade)
        if (jade && height > 12 && Math.abs(pz) === wz && (Math.abs(px) < wx * 0.51 || Math.abs(px) === wx)) {
          const offset = sanctum && Math.abs(px) < wx * 0.32 ? 3.46 : 0
          dragon(c, px, pz, bottom, height - (1.55 + offset) * R, R, Math.sign(pz))
        }
        const X = x + px * co + pz * si,
          Z = z - px * si + pz * co
        plan.pole(X, Z, R * 1.255, bottom, bottom + height, true)
      } else {
        g.cylinder(px, bottom + height * 0.5, pz, R * 0.91, height, red, F.Wood, 12)
        g.cylinder(px, bottom + 0.41 * R, pz, R * 1.33, R * 0.937, ink, F.Glaze, 10, R * 0.945)
        g.cylinder(px, bottom + 1.05 * R, pz, R, R * 0.19, gilt, F.Gold, 10)
        g.cylinder(px, r.y - 1.76 * R, pz, R * 1.35, R * 0.84, gilt, F.Gold, 8)
      }
    }
    for (const sign of [-1, 1]) {
      for (const px of coords) {
        col(px, wz * sign)
        if (i === 0 || hall.plaque) bracket(c, px, wz * sign, r.y - 2.43 * R, R, 0, sign)
        if (i === 0 && (palace || hallway)) corbel(c, px, wz * sign, beams - R * 2.83, R, 0, sign)
      }
      const sideN = Math.max(1, Math.floor(D / 4.67))
      for (let j = 1; j < sideN; j++) {
        const pz = wz * ((j / sideN) * 2 - 1)
        col(sign * wx, pz)
        if (i === 0) bracket(c, sign * wx, pz, r.y - 2.4 * R, R, sign, 0)
      }
      // Ties above pillars, jade panels edged in gold, and carved supports.
      for (const side of [true, false]) {
        const radius = side ? wx : wz,
          offset = side ? wz : wx
        const beam = (low: number, width: number, depth: number, margin: number, tint: number, m: F) => {
          const L = 2 * radius + R * margin,
            H = width * R,
            D = depth * R
          g.box(
            side ? 0 : offset * sign,
            beams - low * R,
            side ? offset * sign : 0,
            side ? L : D,
            H,
            side ? D : L,
            tint,
            m
          )
        }
        beam(0.68, 1.46, 1.53, 3.6, vermilion, F.Wood)
        beam(2.17, 1.03, 1.38, 2.23, green, F.Glaze)
        beam(1.42, 0.18, 1.67, 2.83, brass, F.Gold)
        beam(2.78, 0.188, 1.47, 2.49, gold, F.Gold)
        const bands = Math.max(2, Math.round(radius * 1.03))
        for (let j = 0; j < bands; j++) {
          const center = radius * ((2 * (j + 0.5)) / bands - 1),
            length = (radius * 2) / bands
          const pi = (t: number, h: number): Point =>
            side
              ? [center + t * length, beams - h * R, sign * (offset + 0.741 * R)]
              : [sign * (offset + 0.741 * R), beams - h * R, center + t * length]
          artwork(
            g,
            j % 3 ? 'lotus' : 'cloud',
            pi(-0.5, 2.655),
            pi(0.5, 2.655),
            pi(0.5, 1.701),
            pi(-0.5, 1.701),
            0xe3d9bf
          )
          c.ball(...pi(0.5, 2.14), 0.16 * R, 0.164 * R, 0.164 * R, gold, F.Gold, 7, 4)
        }
      }
      if (i === 0) {
        for (let j = 0; j < coords.length - 1; j++) {
          const mid = (coords[j] + coords[j + 1]) * 0.5
          if (Math.abs(mid) < 0.11) continue
          const H = bottom + height - 0.86 - 5 * R
          lantern(c, mid, H, wz * sign + 0.12, R * 1.47, false)
          c.rod(
            [mid, H, wz * sign + 0.12],
            [mid, bottom + height - 2.4 * R, wz * sign + 0.12],
            0.024,
            brass,
            F.Bronze,
            5
          )
        }
      }
    }
    if (open && i === 0) soffit(c, wx, wz, r.y - 0.312, gate)
    if (room && rooms[i + 1])
      slabWithWell(g, r.y - 0.13, wx * 1.07, wz * 1.07, 0.3, room.well, dark, F.Wood, room.stair)
    else g.box(0, r.y - 0.13, 0, wx * 2.14, 0.3, wz * 2.14, dark, F.Wood)
  }
  if (hall.plaque) {
    const ph = h * 0.165,
      pw = ph * (hall.plaque.length * 0.94 + 0.58),
      zf = d * 0.424 + 0.87 * h * 0.044
    const py = y + h * 0.784
    g.box(0, py, zf, pw + 0.38, ph + 0.32, 0.27, brass, F.Gold)
    g.box(0, py, zf + 0.132, pw + 0.22, ph + 0.18, 0.14, 0x112d32, F.Glaze)
    for (const s of [-1, 1]) {
      g.box(s * pw * 0.5, py, zf + 0.219, 0.037, ph, 0.04, gold, F.Gold)
      g.box(0, py + s * ph * 0.5, zf + 0.219, pw, 0.034, 0.048, gold, F.Gold)
    }
  }
}

function inscription(painter: Painter, hall: Hall) {
  if (!hall.plaque) return
  const { x, y, z, d, h, plaque, yaw } = hall
  const height = h * 0.165,
    width = height * (plaque.length * 0.94 + 0.58)
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 224
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#ffdd87'
  ctx.font = '182px STKaiti, KaiTi, SimSun, serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const span = (canvas.width * 0.88) / plaque.length
  for (let i = 0; i < plaque.length; i++)
    ctx.fillText(plaque[i], canvas.width / 2 + (i - (plaque.length - 1) * 0.5) * span, 119, span * 0.94)
  const texture = new T.CanvasTexture(canvas)
  texture.anisotropy = 4
  const mat = new T.MeshBasicMaterial({ map: texture, alphaTest: 0.32, transparent: true, toneMapped: false })
  const label = new T.Mesh(new T.PlaneGeometry(width, height), mat)
  const shift = d * 0.424 + 0.87 * h * 0.044 + 0.26
  label.position.set(x + Math.sin(yaw) * shift, y + h * 0.784, z + Math.cos(yaw) * shift)
  label.rotation.y = yaw
  label.name = plaque
  label.layers.set(1)
  painter.scene.add(label)
}
export function buildCity(painter: Painter, area: Layout, space: Space) {
  const halls: { near: T.Mesh; far: T.Mesh; sphere: T.Sphere; range: number }[] = []
  const interiorsByFloor = area.halls.flatMap((h) => chambers(h))
  const deco = new Pieces(painter.scene, painter.surface, '雕梁')
  for (const h of area.halls) {
    const g = new Sculpt().frame(h.x, 0, h.z, h.yaw),
      c = deco.pen.frame(h.x, 0, h.z, h.yaw)
    interiors(g, c, h, space)
    inscription(painter, h)
    const near = g.build(painter.scene, painter.surface, '宫阙')
    const far = distantHall(h).build(painter.scene, painter.surface, '重楼')
    halls.push({
      near,
      far,
      sphere: near.geometry.boundingSphere!,
      range: h.style === 'sanctum' ? 202 : h.tiers >= 4 ? 161 : 141,
    })
    deco.flush(h.style === 'tower' && h.z === -44 ? 103 : 72)
  }
  return (eye: T.Vector3, quality: number) => {
    let nearest = 20,
      active: (typeof interiorsByFloor)[number] | undefined
    for (const room of interiorsByFloor) {
      const { h, a, b, ceil, floor } = room
      const across = Math.abs(Math.sin(h.yaw)) > 0.5
      const dx = Math.max(0, Math.abs(h.x - eye.x) - (across ? b : a))
      const dz = Math.max(0, Math.abs(h.z - eye.z) - (across ? a : b))
      const dy = Math.max(0, floor - eye.y, eye.y - ceil)
      const d = Math.hypot(dx, dz, dy * 1.35)
      if (d < nearest) {
        nearest = d
        active = room
      }
    }
    const u = painter.shared
    if (active) {
      const { h, a, b, ceil, floor, opening } = active
      u.roomOrigin.value.set(h.x, floor, h.z, 1 - smooth(8, 20, nearest))
      u.roomSpan.value.set(a, ceil - floor, b, opening)
      u.roomRotation.value.set(Math.cos(h.yaw), Math.sin(h.yaw))
      const tile = interiorsByFloor.indexOf(active)
      u.roomTile.value.set(tile % 8, Math.floor(tile / 8))
    } else u.roomOrigin.value.w = 0
    deco.update(eye, quality)
    for (const { near, far, sphere, range } of halls) {
      near.visible = sphere.distanceToPoint(eye) < range * quality
      far.visible = !near.visible
    }
  }
}
