import { CanvasTexture, LinearMipmapLinearFilter } from 'three'
import { TAU, rng } from './math'
import { Finish as F, type Point, type Sculpt } from './mesh'

type Brush = CanvasRenderingContext2D
// The red channel of this atlas is a sculpted height, in linear space.
// Each stroke has a shoulder and a crown. The relief is lit by the same
// moving light as the surrounding stonework.
function stroke(c: Brush, width: number, low = 51, high = 204) {
  c.lineJoin = c.lineCap = 'round'
  for (const [w, h] of [
    [1.18, 0],
    [1, 0.32],
    [0.82, 0.61],
    [0.57, 0.864],
    [0.29, 1],
  ]) {
    const v = Math.floor(low + (high - low) * h)
    c.lineWidth = w * width
    c.strokeStyle = 'rgb(' + v + ',0,0)'
    c.stroke()
  }
}
function disc(c: Brush, x: number, y: number, r: number, width: number) {
  c.beginPath()
  c.arc(x, y, r, 0, TAU)
  stroke(c, width)
}
function petal(c: Brush, x: number, y: number, r: number, n: number, tilt = 0) {
  c.save()
  c.translate(x, y)
  c.rotate(tilt)
  for (let i = 0; i < n; i++) {
    c.rotate(TAU / n)
    c.beginPath()
    c.moveTo(0, -r * 0.16)
    c.bezierCurveTo(-r * 0.191, -r * 0.44, -r * 0.142, -r * 0.691, 0, -r)
    c.bezierCurveTo(r * 0.142, -r * 0.691, r * 0.191, -r * 0.44, 0, -r * 0.16)
    stroke(c, r * 0.051)
    c.beginPath()
    c.moveTo(0, -r * 0.24)
    c.quadraticCurveTo(-r * 0.036, -r * 0.45, 0, -r * 0.73)
    stroke(c, r * 0.036)
  }
  disc(c, 0, 0, r * 0.19, r * 0.071)
  disc(c, 0, 0, r * 0.057, r * 0.073)
  c.restore()
}
function curl(c: Brush, x: number, y: number, s: number, angle: number) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(s, s)
  c.beginPath()
  c.moveTo(-87, 12)
  c.bezierCurveTo(-46, 27, -54, -15, -19, -17)
  c.bezierCurveTo(-37, -51, 18, -54, 23, -33)
  c.bezierCurveTo(71, -58, 93, -9, 52, 13)
  c.bezierCurveTo(33, 46, -32, 24, -16, -3)
  c.bezierCurveTo(-7, -14, 33, -16, 29, 2)
  c.bezierCurveTo(27, 12, 1, 13, 8, 4)
  stroke(c, 9)
  c.beginPath()
  c.moveTo(-69, 24)
  c.bezierCurveTo(-36, 32, -47, 5, -24, 4)
  c.moveTo(-82, 32)
  c.bezierCurveTo(-18, 39, 1, 51, 57, 24)
  stroke(c, 4)
  c.restore()
}
function border(c: Brush, w: number, h: number) {
  for (const pad of [7, 19, 51, 58]) {
    c.beginPath()
    c.rect(pad, pad, w - 2 * pad, h - 2 * pad)
    stroke(c, pad === 19 ? 11 : 6)
  }
  const line = (length: number) => {
    const n = Math.round((length - 48) / 38)
    const d = (length - 48) / n
    for (let j = 0; j < n; j++) {
      const x = 24 + j * d
      c.beginPath()
      c.moveTo(x, 44)
      for (const [dx, y] of [
        [0, 26],
        [0.76, 26],
        [0.76, 41],
        [0.33, 41],
        [0.33, 32],
        [0.5, 32],
      ])
        c.lineTo(x + dx * d, y)
      stroke(c, 4)
    }
  }
  c.save()
  for (let i = 0; i < 4; i++) {
    const L = i % 2 === 0 ? w : h
    line(L)
    c.translate(L, 0)
    c.rotate(Math.PI / 2)
  }
  c.restore()
}
function scales(c: Brush, points: number[][]) {
  let prev = points[0]
  const tip = points.at(-1)!
  // Back-lit serpentine spine and tapering tail, swept from the shoulder.
  for (let i = 1; i < points.length; i++) {
    const p = points[i]
    c.beginPath()
    c.moveTo(prev[0], prev[1])
    c.lineTo(p[0], p[1])
    stroke(c, 44 * (1 - (i / points.length) * 0.9), 59, 183)
    prev = p
  }
  for (let i = points.length - 2; i >= 1; i -= 2) {
    const [x, y] = points[i],
      a = points[i + 1]
    const angle = Math.atan2(a[1] - y, a[0] - x),
      r = 17 * (1 - (i / points.length) * 0.79)
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.beginPath()
    c.moveTo(-3, -r)
    c.bezierCurveTo(r, -r * 0.55, r, r * 0.55, -3, r)
    stroke(c, Math.max(2, r * 0.206), 101, 236)
    c.beginPath()
    c.moveTo(-3, r)
    c.lineTo(-7, r * 1.71)
    c.lineTo(4, r)
    stroke(c, 3.4, 92, 207)
    c.restore()
  }
  petal(c, tip[0], tip[1], 24, 7)
}
function dragon(c: Brush, mirror: boolean) {
  c.save()
  c.translate(256, 513)
  if (mirror) c.rotate(Math.PI)
  const p: number[][] = []
  for (let i = 0; i <= 92; i++) {
    const t = i / 92
    p.push([-69 + 132 * Math.sin(t * 8.04) - 11 * Math.sin(t * 14), -109 - 280 * t + 29 * Math.cos(t * 9.19)])
  }
  scales(c, p)
  c.translate(-71, -82)
  c.rotate(0.59)
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    c.beginPath()
    c.moveTo(13, -11)
    c.bezierCurveTo(59, -39, 29, -52, 63, -65)
    c.moveTo(46, -39)
    c.lineTo(71, -37)
    c.moveTo(51, -56)
    c.lineTo(41, -71)
    stroke(c, 7)
    for (let j = 0; j < 4; j++) {
      c.beginPath()
      c.moveTo(15, 8 - j * 5)
      c.quadraticCurveTo(63, 9 - j * 13, 57 + j * 7, -22 - j * 12)
      stroke(c, 4.5)
    }
    c.beginPath()
    c.moveTo(0, -39)
    c.quadraticCurveTo(39, -32, 21, 4)
    c.bezierCurveTo(17, 23, 28, 29, 6, 39)
    stroke(c, 13)
    c.beginPath()
    c.moveTo(8, 23)
    c.bezierCurveTo(35, 33, 54, 8, 78, 23)
    c.bezierCurveTo(97, 39, 81, 61, 66, 52)
    stroke(c, 4)
    disc(c, 14, -6, 6, 5)
    disc(c, 12, 23, 4, 4)
    c.restore()
  }
  c.restore()
}
export function reliefAtlas() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const c = canvas.getContext('2d')!
  c.fillStyle = '#570000'
  c.fillRect(0, 0, 1024, 1024)
  const rand = rng(5812)
  c.save()
  border(c, 512, 1024)
  for (let j = 0; j < 19; j++) {
    const side = j % 2 === 0 ? -1 : 1
    curl(c, 256 + side * rand(66, 143), 107 + j * 45, rand(0.48, 0.913), rand(-0.58, 0.57))
  }
  disc(c, 256, 512, 74, 8)
  petal(c, 256, 512, 58, 10, 0.61)
  dragon(c, false)
  dragon(c, true)
  c.restore()
  for (let j = 0; j < 2; j++) {
    c.save()
    c.translate(512, 512 * j)
    border(c, 512, 512)
    c.translate(256, 256)
    if (j === 0) {
      for (let a = 0; a < 4; a++) {
        c.rotate(TAU / 4)
        curl(c, 116, 138, 0.92, 0.041)
      }
      for (const r of [103, 116, 123]) disc(c, 0, 0, r, 5)
      petal(c, 0, 0, 94, 12)
    } else {
      for (const r of [129, 173, 187]) disc(c, 0, 0, r, 10)
      for (let a = 0; a < 28; a++) {
        c.rotate(TAU / 28)
        disc(c, 0, -152, 12, 9)
      }
      petal(c, 0, 0, 117, 13)
    }
    c.restore()
  }
  const tex = new CanvasTexture(canvas)
  tex.anisotropy = 4
  tex.minFilter = LinearMipmapLinearFilter
  tex.name = '御路双龙与莲瓣浮雕'
  return tex
}

export function carving(
  g: Sculpt,
  id: 'dragon' | 'lotus' | 'seal',
  a: Point,
  b: Point,
  c: Point,
  d: Point,
  color: number
) {
  const x = id === 'dragon' ? 0 : 0.5,
    y = id === 'dragon' || id === 'seal' ? 0 : 0.5
  const u = x + 0.003,
    U = x + 0.497,
    v = y + 0.003,
    V = y + (id === 'dragon' ? 0.997 : 0.497)
  const start = g.size * 2
  g.poly(a, b, c, d, color, F.Relief)
  g.uv.splice(start, 8, u, v, U, v, U, V, u, V)
}
