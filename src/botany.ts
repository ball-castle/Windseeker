import * as T from 'three'
import { clamp, mix, rng, TAU, v3 } from './math'
import { Finish as F, Sculpt, type Tint } from './mesh'

export const enum Plant {
  Pine,
  Broad,
  Blossom,
  Maple,
  Bamboo,
  Canopy,
  Reed,
  Fern,
  Meadow,
  Flowers,
  Plum,
  Cypress,
  Vine,
  Bush,
  Sprig,
  Lotus,
}
const grid = 4
const tile = 384
const shades = Array.from({ length: 256 }, (_, i) => 'rgb(' + i + ',' + i + ',' + i + ')')
// All cutout textures are grown here from individual strokes, leaf pairs,
// branch segments and flowers. Grey values encode light inside the crown.
export function leafAtlas() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = grid * tile
  const c = canvas.getContext('2d')!
  const random = rng(221522)
  function rgb(v: number) {
    return shades[Math.round(clamp(v, 0.03, 1) * 255)]
  }
  function stem(x: number, y: number, X: number, Y: number, w: number, v: number) {
    c.strokeStyle = rgb(v)
    c.lineWidth = w
    c.lineCap = 'round'
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(X, Y)
    c.stroke()
  }
  // Long pointed lanceolate leaves and shorter elliptical lobes.
  function petal(x: number, y: number, a: number, l: number, w: number, v: number, curl = 0.11) {
    const s = Math.sin(a),
      co = Math.cos(a),
      b = l * curl
    c.beginPath()
    c.moveTo(x, y)
    c.quadraticCurveTo(x + l * 0.49 * co - s * (w + b), y + l * 0.49 * s + co * (w + b), x + l * co, y + l * s)
    c.quadraticCurveTo(x + l * 0.5 * co + s * (w - b), y + l * 0.5 * s - co * (w - b), x, y)
    c.fillStyle = rgb(v)
    c.fill()
  }
  function blossom(x: number, y: number, l: number, v: number) {
    const a = random(0, TAU)
    for (let j = 0; j < 5; j++) petal(x, y, a + (j * TAU) / 5, l, l * 0.77, v * random(0.81, 1.16))
    c.fillStyle = rgb(0.45)
    c.beginPath()
    c.arc(x, y, l * 0.15, 0, TAU)
    c.fill()
  }
  function leafMass(id: Plant) {
    const pine = id === Plant.Pine || id === Plant.Cypress
    const flowers = id === Plant.Blossom || id === Plant.Plum
    const maple = id === Plant.Maple
    const count = id === Plant.Plum ? 31 : pine ? 83 : 74
    for (let i = 0; i < count; i++) {
      const a = random(0, TAU),
        r = Math.sqrt(random()) * 135
      const dx = r * Math.cos(a),
        dy = r * Math.sin(a)
      const x = 190 + dx,
        y = 189 + dy * (id === Plant.Pine ? 0.78 : 1)
      const brightness = random(0.64, 1.12) * (0.98 - (0.34 * (dy + 130)) / 260)
      if (i < 38) {
        const X = mix(x, 191, 0.41) + random(-18, 18),
          Y = mix(y, 312, 0.35)
        stem(192, 315, X, Y, random(1.4, 4), 0.13)
        stem(X, Y, x, y, random(0.7, 2.3), 0.24)
      }
      const n = pine ? 42 : id === Plant.Plum ? 5 : 24
      for (let j = 0; j < n; j++) {
        const ang = random(0, TAU)
        const d = random(4, 38),
          u = x + d * Math.cos(ang),
          v = y + d * Math.sin(ang)
        const l = random(5, 17)
        const tone = brightness * random(0.56, 1.12)
        if (pine) {
          for (let k = 0; k < 6; k++) {
            const bend = random(-1.76, 1.76)
            petal(u, v, -Math.PI * 0.5 + bend, l * random(0.82, 1.61), random(1.1, 3.65), tone * random(0.74, 1.22))
          }
        } else if (flowers) blossom(u, v, l * 0.55, tone * 1.21)
        else if (maple) {
          for (let k = -2; k <= 2; k++) petal(u, v, ang + 0.49 * k, l * (1.16 - 0.15 * Math.abs(k)), l * 0.36, tone)
        } else petal(u, v, ang, l * 1.18, l * random(0.37, 0.76), tone)
      }
    }
  }
  function bamboo(count: number) {
    for (let j = 0; j < count; j++) {
      const s = j % 2 === 0 ? -1 : 1
      const w = random(71, 153),
        h = random(106, 276),
        z = random(0, 1)
      const startX = 188 + random(-16, 16)
      let x = startX,
        y = 356
      const n = 11
      for (let i = 1; i <= n; i++) {
        const t = i / n
        const px = startX + s * w * t ** 1.12,
          py = 356 - h * (1 - (1 - t) ** 2) - Math.sin(t * 2.74) * 38
        stem(x, y, px, py, (1.2 + z * 2) * (1.2 - t), 0.33)
        if (i > 1) {
          for (const k of [-1, 1]) {
            const a = (s > 0 ? 0 : Math.PI) + s * (k > 0.0 ? random(0.31, 1.55) : random(-1.37, -0.18))
            const l = random(36, 85) * (1 - 0.36 * t)
            petal(px, py, a, l, random(5.5, 12.5), random(0.44, 0.99), s * k * 0.14)
          }
        }
        x = px
        y = py
      }
    }
  }
  function fern() {
    for (let j = 0; j < 7; j++) {
      const s = j % 2 ? 1 : -1,
        q = random(0.14, 0.93)
      let x = 191,
        y = 363
      for (let i = 0; i <= 24; i++) {
        const t = i / 24
        const xx = 192 + s * t * (155 * q + 17),
          yy = 361 - (1 - (1 - t) ** 2) * (268 - 91 * q) + t * t * q * 69
        stem(x, y, xx, yy, 3 - t * 2, 0.67)
        for (let k = -1; k <= 1; k += 2)
          petal(xx, yy, Math.atan2(yy - y, xx - x) + k * 0.84, 8 + 25 * Math.sin(Math.PI * t), 5.2, random(0.5, 1))
        x = xx
        y = yy
      }
    }
  }
  function meadow(flowers: boolean, reed: boolean) {
    for (let i = 0; i < (flowers ? 34 : 90); i++) {
      const x = random(45, 333),
        h = random(90, 310),
        s = random(-68, 68)
      const xx = x + s,
        yy = 379 - h
      if (reed && i % 4 === 0) {
        stem(x, 379, xx, yy, 2, 0.57)
        for (let j = 0; j < 28; j++) {
          const t = j / 28
          petal(
            xx + s * t * 0.29,
            yy - 59 * t,
            -Math.PI * 0.5 + random(-0.43, 0.43),
            random(13, 36),
            random(1, 3),
            random(0.59, 1)
          )
        }
      } else if (flowers) {
        stem(x, 382, xx, yy, 2.4, 0.27)
        for (let j = 0; j < 8; j++) {
          const t = random(0.27, 0.76)
          petal(
            mix(x, xx, t),
            mix(378, yy, t),
            -Math.PI * 0.5 + (j % 2 ? 1 : -1) * random(0.22, 1.36),
            random(18, 54),
            random(6, 12),
            0.4
          )
        }
        blossom(xx, yy, random(6, 16), random(0.56, 1))
      } else {
        petal(x, 381, Math.atan2(-h, s), Math.hypot(h, s), random(3, 12), random(0.39, 0.94), random(-0.31, 0.31))
      }
    }
  }
  function vine() {
    for (let i = 0; i < 16; i++) {
      const h = random(129, 348)
      const x = random(26, 349)
      let px = x,
        py = 8
      for (let j = 1; j < 29; j++) {
        const t = j / 28,
          y = t * h + 7,
          u = x + Math.sin(t * 8 + x) * 6 + t * 18
        stem(px, py, u, y, 1.2, 0.37)
        petal(
          u,
          y,
          Math.PI / 2 + (j % 2 ? 1 : -1) * random(0.21, 1.56),
          random(12, 29) * (1 - t * 0.46),
          random(4, 11),
          random(0.42, 0.93)
        )
        px = u
        py = y
      }
    }
  }
  for (let id = 0; id < 16; id++) {
    c.save()
    c.translate((id % grid) * tile, Math.floor(id / grid) * tile)
    c.beginPath()
    c.rect(4, 4, tile - 8, tile - 8)
    c.clip()
    if (id === Plant.Bamboo || id === Plant.Canopy) bamboo(id === Plant.Bamboo ? 4 : 11)
    else if (id === Plant.Fern) fern()
    else if (id === Plant.Flowers || id === Plant.Meadow || id === Plant.Reed)
      meadow(id === Plant.Flowers, id === Plant.Reed)
    else if (id === Plant.Vine) vine()
    else leafMass(id)
    c.restore()
  }
  const texture = new T.CanvasTexture(canvas)
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.anisotropy = 4
  texture.name = '草木图谱'
  return texture
}

/** A curved tuft oriented around a real branch. The four corners receive
 * different normals and occlusion, keeping tree canopies rounded in light. */
export function tuft(
  g: Sculpt,
  id: Plant,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  angle: number,
  tilt: number,
  col: Tint,
  ao = 1,
  bend = 0.052
) {
  const k = g.size,
    s = Math.sin(angle),
    c = Math.cos(angle)
  const st = Math.sin(tilt),
    ct = Math.cos(tilt)
  const n = v3(-s * ct, st, c * ct)
  const blossom = id === Plant.Blossom || id === Plant.Plum
  const hanging = id === Plant.Vine
  const row = Math.floor(id / grid),
    column = id % grid
  const vert = (u: number, v: number) => {
    const i = u - 0.5,
      j = v - 0.5
    const f = (1 - 4 * (i * i + j * j)) * bend
    const px = x + c * w * i + s * st * h * j + n.x * f * w
    const py = y + ct * h * j + n.y * f * h
    const pz = z + s * w * i - c * st * h * j + n.z * f * w
    const norm = v3(c * i + 0.36 * n.x, 0.52 + j * 0.52, s * i + 0.36 * n.z).normalize()
    const tx = (column + 0.01 + 0.98 * u) / grid,
      ty = (grid - row - 0.99 + v * 0.98) / grid
    g.vert(
      px,
      py,
      pz,
      norm.x,
      norm.y,
      norm.z,
      col,
      blossom ? F.Petal : F.Leaf,
      tx,
      ty,
      ao * (0.43 + 0.69 * (hanging ? 1 - v : v))
    )
  }
  vert(0, 0)
  vert(1, 0)
  vert(1, 1)
  vert(0, 1)
  if (bend > 0.012) {
    vert(0.5, 0.5)
    g.tri(k, k + 1, k + 4)
    g.tri(k + 1, k + 2, k + 4)
    g.tri(k + 2, k + 3, k + 4)
    g.tri(k + 3, k, k + 4)
  } else g.face(k, k + 1, k + 2, k + 3)
}
