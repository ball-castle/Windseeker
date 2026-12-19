import { type Land, LAKE, peaks } from './land'
import type { Layout } from './layout'
import { clamp, hash, mix, rng, smooth, TAU } from './math'
import { type Journey, type Site } from './journey'
import type { Motion } from './motion'

const extent = 500,
  size = 1440,
  step = (extent * 2) / size
type Rect = { x: number; y: number; w: number; h: number; site: Site }
const fonts = '"KaiTi","STKaiti","Kaiti SC","SimSun",serif'

// Orthographic relief drawn from exactly the same height field used for walking.
// Build on first use. The ink contour layer and brushwork stay cached while panning.
function paint(land: Land, plan: Layout) {
  const paper = document.createElement('canvas')
  paper.width = paper.height = size
  const c = paper.getContext('2d')!
  const pic = c.createImageData(size, size),
    out = pic.data
  const relief = new Float32Array(size * size)
  for (let row = 0, k = 0; row < size; row++)
    for (let col = 0; col < size; col++, k++) relief[k] = land.height(col * step - extent, row * step - extent)
  const rand = rng(816)
  for (let row = 0, k = 0; row < size; row++)
    for (let col = 0; col < size; col++, k++) {
      const x = col * step - extent,
        z = row * step - extent
      const h = relief[k],
        dx = (relief[k + 1] ?? h) - h,
        dz = (relief[k + size] ?? h) - h
      const slope = Math.sqrt(dx * dx + dz * dz)
      const dot = (dx * 0.55 + dz * 0.72 + 0.43) / Math.hypot(slope, 1)
      const rise = smooth(7, 214, h)
      const shore = smooth(4, 11, h)
      const contour = Math.abs(h / 18 - Math.round(h / 18)) * 18
      const ridge = (1 - smooth(0.08, 0.7 + 0.39 * slope, contour)) * (10 + 10 * rise)
      const pigment = rand(-4, 4) + Math.sin(z * 3.9) * 1.6
      let r, g, b
      if (h < LAKE + 0.08) {
        const tide = (Math.sin((h + 0.2 * hash(col, row)) * 7) + 1) * 4 + smooth(0.5, 4, h) * 17
        const foam = smooth(3.35, 4, h) * 68
        r = 16 + foam
        g = 66 + foam + tide
        b = 77 + foam + tide
      } else {
        const light = (dot - 0.27) * (0.63 + rise * 0.52)
        r = 50 + light * 74 + rise * 97 - ridge + (1 - shore) * 67
        g = 78 + light * 68 + rise * 91 - ridge + (1 - shore) * 50
        b = 74 + light * 60 + rise * 67 - ridge + (1 - shore) * 21
      }
      const mask = 1 - smooth(378, 435, Math.hypot(x, z - 32)) * 0.82
      out[k * 4] = mix(12, r + pigment, mask)
      out[k * 4 + 1] = mix(31, g + pigment, mask)
      out[k * 4 + 2] = mix(36, b + pigment, mask)
      out[k * 4 + 3] = 255
    }
  c.putImageData(pic, 0, 0)
  c.setTransform(1 / step, 0, 0, 1 / step, size / 2, size / 2)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  function line(x: number, z: number, X: number, Z: number, color: string, width: number) {
    c.strokeStyle = color
    c.lineWidth = width
    c.beginPath()
    c.moveTo(x, z)
    c.lineTo(X, Z)
    c.stroke()
  }
  // Fine little pine trees and touches of gold on the ridges.
  for (let i = 0; i < 3600; i++) {
    const x = rand(-390, 390),
      z = rand(-340, 395),
      h = land.height(x, z)
    if (h < 6 || land.slope(x, z) > 1.57 || Math.hypot(x, z - 32) > 385) continue
    const s = rand(1.2, 3.8)
    c.fillStyle = i % 4 ? '#122d2eb3' : '#c1b67970'
    c.beginPath()
    c.moveTo(x - s * 0.58, z)
    c.lineTo(x, z - s * 1.7)
    c.lineTo(x + s * 0.58, z)
    c.fill()
    line(x, z, x, z + s * 0.49, '#152e32a8', 0.58)
  }
  for (const p of peaks) {
    if (p.top < 126 || Math.hypot(p.x, p.z) > 375) continue
    const x = p.x,
      z = p.z,
      s = p.rx * 0.36
    c.strokeStyle = '#ecdcac94'
    c.lineWidth = 0.88
    c.beginPath()
    c.moveTo(x - s, z + 2)
    c.lineTo(x - s * 0.57, z - s * 0.33)
    c.lineTo(x - s * 0.27, z)
    c.lineTo(x, z - s * 0.68)
    c.lineTo(x + s * 0.71, z + 2)
    c.stroke()
  }
  for (const t of plan.terraces) {
    c.fillStyle = '#b59c658c'
    c.strokeStyle = '#e2c493bc'
    c.lineWidth = 0.65
    c.fillRect(t.x - t.w / 2, t.z - t.d / 2, t.w, t.d)
    c.strokeRect(t.x - t.w / 2, t.z - t.d / 2, t.w, t.d)
  }
  const lakeRoute = [
    [163, 159],
    [188, 166],
    [239, 166],
    [268, 143],
    [284, 108],
    [268, 68],
    [235, 49],
    [187, 50],
    [152, 87],
    [148, 133],
    [165, 160],
  ]
  c.setLineDash([2, 3])
  for (let i = 1; i < lakeRoute.length; i++) {
    const [x, z] = lakeRoute[i - 1],
      [a, b] = lakeRoute[i]
    line(x, z, a, b, '#f5dec0a0', 1.12)
  }
  c.setLineDash([])
  for (const r of plan.roads) {
    line(r.x0, r.z0, r.x1, r.z1, '#3b302b', Math.min(7, r.w) + 0.8)
    line(r.x0, r.z0, r.x1, r.z1, r.type === 'sky' ? '#d1a665' : '#d4c49d', Math.min(7, r.w))
    if (r.type === 'sky' || r.type === 'step')
      for (let k = 0; k < r.len; k += 2.4) {
        const w = Math.min(6, r.w) * 0.5
        const [x, , z] = r.at(k / r.len, w),
          [a, , b] = r.at(k / r.len, -w)
        line(x, z, a, b, '#754e39', 0.52)
      }
  }
  for (const h of plan.halls) {
    c.save()
    c.translate(h.x, h.z)
    c.rotate(-h.yaw)
    const w = h.w * 0.53,
      d = h.d * 0.54
    c.fillStyle = '#482d22'
    c.fillRect(-w + 0.9, -d + 1, w * 2, d * 2)
    c.fillStyle = '#9b5437'
    c.strokeStyle = '#f0c77c'
    c.lineWidth = 1
    c.fillRect(-w, -d, w * 2, d * 2)
    c.strokeRect(-w, -d, w * 2, d * 2)
    line(-w * 0.56, 0, w * 0.56, 0, '#ffda8e', 1.37)
    for (const a of [-1, 1]) for (const b of [-1, 1]) line(w * 0.56 * a, 0, w * a, d * b, '#ebc77e', 0.62)
    c.restore()
  }
  c.strokeStyle = '#e9c88d85'
  c.lineWidth = 0.85
  c.setLineDash([2, 6])
  c.beginPath()
  c.arc(0, 32, 413, 0, TAU)
  c.stroke()
  return paper
}

export class Atlas {
  private paper?: HTMLCanvasElement
  private cx = 53
  private cz = 1
  private zoom = 1
  private scale = 1
  private hits: Rect[] = []
  private press?: { x: number; y: number; u: number; v: number; id: number }
  constructor(
    private canvas: HTMLCanvasElement,
    private player: Motion,
    private journey: Journey,
    private plan: Layout,
    private select: (s: Site) => void,
    public selected: Site
  ) {
    canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault()
        this.magnify(
          Math.exp(-e.deltaY * 0.0011),
          e.offsetX - canvas.clientWidth / 2,
          e.offsetY - canvas.clientHeight / 2
        )
      },
      { passive: false }
    )
    canvas.addEventListener('pointerdown', (e) => {
      canvas.setPointerCapture(e.pointerId)
      this.press = { x: e.offsetX, y: e.offsetY, u: this.cx, v: this.cz, id: e.pointerId }
    })
    canvas.addEventListener('pointermove', (e) => {
      const p = this.press
      if (!p) {
        canvas.style.cursor = this.hit(e.offsetX, e.offsetY) ? 'pointer' : 'grab'
        return
      }
      if (e.pointerId !== p.id) return
      canvas.style.cursor = 'grabbing'
      this.cx = clamp(p.u - (e.offsetX - p.x) / this.scale, -393, 393)
      this.cz = clamp(p.v - (e.offsetY - p.y) / this.scale, -360, 425)
      this.draw()
    })
    canvas.addEventListener('pointerup', (e) => {
      const p = this.press
      if (!p || e.pointerId !== p.id) return
      if (Math.hypot(p.x - e.offsetX, p.y - e.offsetY) < 6) {
        const s = this.hit(e.offsetX, e.offsetY)
        if (s) this.select(s.site)
      }
      this.press = undefined
      canvas.style.cursor = 'grab'
    })
    canvas.addEventListener('lostpointercapture', () => (this.press = undefined))
  }
  private hit(x: number, y: number) {
    return this.hits.find((r) => Math.abs(r.x - x) <= r.w * 0.5 && Math.abs(r.y - y) <= r.h * 0.5)
  }
  magnify(amount: number, x = 0, y = 0) {
    const before = this.zoom
    this.zoom = clamp(this.zoom * amount, 0.61, 3.8)
    this.cx = clamp(this.cx + (x / this.scale) * (1 - before / this.zoom), -393, 393)
    this.cz = clamp(this.cz + (y / this.scale) * (1 - before / this.zoom), -360, 425)
    this.draw()
  }
  center(here = false) {
    this.cx = here ? this.player.pos.x : 55
    this.cz = here ? this.player.pos.z : 0
    this.zoom = here ? 1.54 : 1
    this.draw()
  }
  draw() {
    const canvas = this.canvas,
      w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    this.paper ??= paint(this.player.space.land, this.plan)
    const ratio = Math.min(2, devicePixelRatio || 1)
    const width = Math.round(w * ratio),
      height = Math.round(h * ratio)
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    const c = canvas.getContext('2d')!
    c.setTransform(ratio, 0, 0, ratio, 0, 0)
    const s = (this.scale = this.zoom * Math.min(w / 566, h / 486)),
      u = w * 0.5 - this.cx * s,
      v = h * 0.5 - this.cz * s
    c.fillStyle = '#0e2024'
    c.fillRect(0, 0, w, h)
    c.drawImage(this.paper, u - extent * s, v - extent * s, 2 * extent * s, 2 * extent * s)
    const edge = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.27, w / 2, h / 2, Math.hypot(w, h) * 0.55)
    edge.addColorStop(0, '#00151c00')
    edge.addColorStop(1, '#00151cae')
    c.fillStyle = edge
    c.fillRect(0, 0, w, h)
    const p = this.player
    const x = u + p.pos.x * s,
      y = v + p.pos.z * s
    const tgt = this.journey.target
    if (tgt) {
      c.save()
      c.setLineDash([3, 6])
      c.strokeStyle = '#ffdc8c'
      c.lineWidth = 2
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(u + tgt.x * s, v + tgt.z * s)
      c.stroke()
      c.restore()
    }
    this.hits = []
    const labels: Rect[] = []
    const size = w < 535 ? 13 : 16
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    c.font = size + 'px ' + fonts
    const sites = this.journey.mapSites
    const sitesInOrder = [this.selected, ...sites.filter((t) => t !== this.selected)]
    for (const site of sitesInOrder) {
      const a = u + site.x * s,
        b = v + site.z * s
      const selected = this.selected === site,
        seen = this.journey.seen.has(site.id)
      const color = selected ? '#ffdd92' : seen ? '#fcf4d7' : '#c7d3c8'
      const radius = selected ? 8 : 5
      if (a < 0 || a > w || b < 0 || b > h) continue
      c.save()
      c.translate(a, b)
      c.beginPath()
      c.arc(0, 0, radius + 3, 0, TAU)
      c.fillStyle = '#11252bc9'
      c.fill()
      c.strokeStyle = color
      c.lineWidth = 1
      c.stroke()
      c.rotate(Math.PI / 4)
      c.fillStyle = seen || selected ? color : '#254146'
      c.fillRect(-radius * 0.65, -radius * 0.65, radius * 1.3, radius * 1.3)
      c.strokeRect(-radius * 0.65, -radius * 0.65, radius * 1.3, radius * 1.3)
      c.restore()
      this.hits.push({ x: a, y: b, w: 25, h: 25, site })
      const tw = size * site.name.length + 14,
        th = size + 8
      const sign = site.id === 'valley' || site.id === 'isle' || site.id === 'west' || site.id === 'path' ? -1 : 1
      const dir = site.id === 'bridge' || site.id === 'path' ? 1 : -1
      const tries = [
        [sign, 0],
        [0, dir],
        [-sign, 0],
        [0, -dir],
        [sign, dir],
        [-sign, dir],
        [sign, -dir],
        [-sign, -dir],
        [0, dir * 1.44],
        [0, -dir * 1.44],
      ]
      for (const [dx, dy] of tries) {
        const X = a + dx * (tw / 2 + 15),
          Y = b + dy * (th / 2 + 14)
        if (X < tw / 2 || X > w - tw / 2 || Y < th / 2 + 2 || Y > h - th / 2 - 2) continue
        if (labels.some((r) => Math.abs(r.x - X) < (tw + r.w) * 0.5 + 2 && Math.abs(r.y - Y) < th + 2)) continue
        if (
          sites.some(
            (t) => t !== site && Math.abs(X - u - t.x * s) < tw / 2 + 10 && Math.abs(Y - v - t.z * s) < th / 2 + 10
          )
        )
          continue
        const l = { x: X, y: Y, w: tw, h: th, site }
        labels.push(l)
        this.hits.push(l)
        c.fillStyle = selected ? '#ead2a0' : '#0b2025cc'
        c.fillRect(X - tw / 2, Y - th / 2, tw, th)
        c.fillStyle = selected ? '#142b30' : color
        c.fillText(site.name, X, Y + 1)
        break
      }
    }
    c.save()
    c.translate(x, y)
    c.rotate(p.yaw)
    const wedge = c.createRadialGradient(0, 0, 0, 0, 0, 57)
    wedge.addColorStop(0, '#72fcf7a6')
    wedge.addColorStop(1, '#6cf6ed00')
    c.beginPath()
    c.moveTo(0, 0)
    c.arc(0, 0, 57, -2.12, -1.02)
    c.closePath()
    c.fillStyle = wedge
    c.fill()
    c.beginPath()
    c.moveTo(0, -12)
    c.lineTo(7, 7)
    c.lineTo(0, 4)
    c.lineTo(-7, 7)
    c.closePath()
    c.strokeStyle = '#0c353b'
    c.lineWidth = 3
    c.stroke()
    c.fillStyle = '#8ffff8'
    c.fill()
    c.restore()
  }
}
