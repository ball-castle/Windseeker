import { Group, Mesh, ShaderMaterial, DoubleSide, PlaneGeometry, AdditiveBlending } from 'three'
import type { Painter } from './renderer'
import { Finish as F, Sculpt, type Point } from './mesh'
import { rng, TAU } from './math'
import { inlay } from './inlay'
import { lantern, red, ink, gold, timber, brass } from './stone'
import type { Layout } from './layout'
import type { Space } from './space'

const lacquer = 0x45251f,
  teal = 0x194948,
  green = 0x427678,
  silk = 0x993320
const luminous = 0x73dfde
function wheel(g: Sculpt, r: number, n: number, accent: boolean) {
  const at = (a: number, radius: number, z = 0): Point => [Math.cos(a) * radius, Math.sin(a) * radius, z]
  for (const k of [-1, 1]) {
    const pts = Array.from({ length: 97 }, (_, i) => at((TAU * i) / 96, r + k * 0.069))
    g.line(pts, 0.029, gold, F.Gold, 6)
  }
  for (let j = 0; j < n; j++) {
    const a = (TAU * j) / n
    g.beam(at(a, r), at(a + TAU / n, r), 0.127, 0.083, accent ? teal : brass, F.Bronze)
    g.rod(
      at(a, r - 0.07),
      at(a, r + (j % 4 === 0 ? 0.187 : 0.093)),
      0.016,
      accent ? 0xf9b74a : 0xd79142,
      F.Light,
      5
    )
    if (j % 12 === 0) {
      g.ball(...at(a, r + 0.124), 0.088, 0.088, 0.088, gold, F.Gold)
      g.ball(...at(a, r + 0.211), 0.064, 0.064, 0.064, accent ? luminous : 0xffce70, F.Light, 8, 5)
    }
  }
}
export function sanctum(painter: Painter, area: Layout, space: Space) {
  const hall = area.halls.find((h) => h.style === 'sanctum')!
  const { x, y, z } = hall
  const k = hall.w / 36
  const g = new Sculpt()
  const placed = (g: Sculpt, name: string, dy = 0) => {
    const obj = g.build(painter.scene, painter.surface, name)
    obj.scale.setScalar(k)
    obj.position.set(x, y + dy * k, z)
  }
  g.box(0, 0.011, 0, 25.96, 0.013, 10.56, 0x34525a, F.Glaze)
  for (const s of [-1, 1]) {
    g.box(0, 0.022, s * 5.04, 25.9, 0.025, 0.119, gold, F.Gold)
    g.box(0, 0.022, s * 4.83, 25.9, 0.024, 0.085, brass, F.Gold)
    for (const k of [-1, 1]) {
      const px = s * 6.54,
        pz = k * 3.52
      g.box(px, 0.28, pz, 1.64, 0.54, 1.64, ink, F.Glaze)
      g.cylinder(px, 0.67, pz, 0.91, 0.28, brass, F.Gold, 8, 0.68)
      g.cylinder(px, 7.12, pz, 0.456, 13.2, red, F.Wood, 14, 0.348)
      for (const h of [0.89, 1.15, 11.76, 12.35]) {
        const r = h > 10 ? 0.45 : 0.53
        g.cylinder(px, h, pz, r, 0.14, gold, F.Gold, 14)
      }
      for (let i = 0; i < 3; i++)
        g.box(px, 12.57 + 0.68 * i, pz, 1.32 + i * 0.66, 0.67, 1.32 + i * 0.66, i % 2 ? brass : green, F.Wood)
      space.pole(x + px * 1.7, z + pz * 1.7, 1.12, y, y + 24.82, true)
      lantern(g, s * 4.89, 0.046, k * 3.48, 1.31)
      space.pole(x + s * 8.313, z + k * 5.916, 0.68, y, y + 4.76)
    }
    for (let j = 0; j < 6; j++) {
      const px = s * (3.76 + j * 1.69)
      for (const k of [-1, 1]) {
        const pz = k * 5.12
        g.box(px, 5.25, pz, 0.115, 10.5, 0.13, brass, F.Gold)
        const shade = j % 2 ? 0xf7ab49 : 0xad5622
        g.box(px + 0.84 * s, 5.94, k * 5.147, 1.46, 4.17, 0.13, shade, F.Light, 0.65)
        for (let q = 0; q < 5; q++) {
          const u = px + s * (0.13 + 0.353 * q)
          g.box(u, 5.94, k * 5.041, 0.053, 4.16, 0.071, lacquer, F.Wood)
        }
        for (let q = 0; q < 9; q++)
          g.box(px + s * 0.84, 4 + 0.47 * q, k * 5.01, 1.47, 0.056, 0.068, lacquer, F.Wood)
        g.box(px + s * 0.84, 8.26, k * 5.06, 1.67, 0.11, 0.14, brass, F.Gold)
      }
    }
    // Low altar tables flank an open central aisle.
    for (const k of [-1, 1]) {
      g.box(s * 9.86, 0.72, k * 2.49, 1.8, 1.4, 0.35, lacquer, F.Wood)
      const zz = k * 2.21
      g.box(s * 11.82, 6.01, zz, 1.68, 11.92, 0.096, lacquer, F.Wood)
      for (let j = 0; j < 4; j++) g.box(s * 11.83, 2.1 + j * 1.63, zz, 1.72, 0.088, 0.12, gold, F.Gold)
    }
    g.box(s * 9.86, 1.4, 0, 2.11, 0.28, 6.89, red, F.Wood)
    g.box(s * 9.86, 1.56, 0, 2.15, 0.084, 6.93, gold, F.Gold)
    space.box(x + s * 9.86 * k, z, 2.1 * k, 6.86 * k, y, y + 2.6 * k)
    for (let j = 0; j < 5; j++) {
      const a = -2.62 + 1.31 * j
      g.cylinder(s * 9.86, 1.77, a, 0.29, 0.32, brass, F.Gold, 8, 0.14)
      g.cylinder(s * 9.86, 2.06, a, 0.129, 0.41, silk, F.Wood, 9)
      g.ball(s * 9.86, 2.38, a, 0.073, 0.186, 0.073, 0xffb15a, F.Light)
    }
    g.box(0, 13.4, s * 3.68, 26, 0.61, 0.44, timber, F.Wood)
    g.box(s * 6.54, 13.74, 0, 0.51, 0.44, 11.71, timber, F.Wood)
  }
  placed(g, '上清殿 · 明间')
  const medallion = new Sculpt()
  inlay(medallion, 4.53, true)
  placed(medallion, '上清殿 · 星盘', 0.024)
  const dome = new Sculpt()
  const corner = (r: number, h: number, i: number): Point => [
    Math.sin((i * TAU) / 16) * r,
    h,
    Math.cos((i * TAU) / 16) * r,
  ]
  for (let j = 0; j < 6; j++) {
    const r = 4.68 - j * 0.57,
      v = 12.88 + j * 0.27
    for (let k = 0; k < 16; k++) {
      dome.poly(
        corner(r, v, k),
        corner(r, v, k + 1),
        corner(r - 0.57, v, k + 1),
        corner(r - 0.57, v, k),
        j % 2 ? teal : ink,
        F.Glaze
      )
      dome.poly(
        corner(r - 0.57, v, k),
        corner(r - 0.57, v, k + 1),
        corner(r - 0.57, v + 0.27, k + 1),
        corner(r - 0.57, v + 0.27, k),
        j % 2 ? red : green,
        F.Wood
      )
      dome.beam(corner(r - 0.57, v - 0.035, k), corner(r - 0.57, v - 0.035, k + 1), 0.09, 0.079, gold, F.Gold)
      dome.beam(corner(r, v - 0.03, k), corner(r - 0.57, v - 0.03, k), 0.05, 0.07, brass, F.Gold)
      if (j < 3) dome.ball(...corner((r - 0.25) * 0.982, v - 0.01, k + 0.5), 0.1, 0.088, 0.1, brass, F.Gold, 7, 4)
    }
  }
  for (let i = 0; i < 24; i++) {
    const a = (i * TAU) / 24
    const z0 = 4.364 * Math.cos(a),
      x0 = 4.364 * Math.sin(a)
    dome.rod([x0, 12.95, z0], [x0 * 0.51, 13.9, z0 * 0.51], 0.071, gold, F.Gold)
    if (i % 2 === 0) {
      const h = 10.69 + Math.cos(a * 4) * 0.42
      dome.rod([x0, 13, z0], [x0, h + 0.49, z0], 0.016, brass, F.Gold, 5)
      lantern(dome, x0, h, z0, 0.83, false)
      dome.rod([x0, h, z0], [x0, h - 0.79, z0], 0.042, red, F.Silk, 7, 0.074)
    }
  }
  placed(dome, '莲华藻井')
  const system = new Group()
  system.scale.setScalar(k)
  system.position.set(x, y + 7.08 * k, z)
  const core = new Sculpt()
  core.ball(0, 0, 0, 0.58, 0.58, 0.58, luminous, F.Light, 32, 18)
  const rand = rng(1456)
  for (let i = 0; i < 120; i++) {
    const phi = rand(0, TAU),
      r = rand(1, 3.57),
      a = rand(0.014, 0.045)
    core.ball(
      Math.sin(phi) * r,
      rand(-2.91, 2.87),
      Math.cos(phi) * r,
      a,
      a,
      a,
      i % 3 ? 0xffcb76 : luminous,
      F.Light,
      5,
      3
    )
  }
  const sky = core.build(system, painter.surface, '星辰')
  const rings: Mesh[] = []
  for (let j = 0; j < 4; j++) {
    const orbit = new Sculpt(),
      r = 3.12 - j * 0.56
    wheel(orbit, r, 72 - j * 12, j % 2 === 0)
    const mesh = orbit.build(system, painter.surface, '璇玑')
    rings.push(mesh)
  }
  const halo = new Mesh(
    new PlaneGeometry(9, 9),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
      vertexShader:
        'varying vec2 v;void main(){v=uv;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy;gl_Position=projectionMatrix*p;}',
      fragmentShader:
        'varying vec2 v;void main(){float a=length(v-.5);float k=exp(-a*12.)+exp(-a*26.)*1.5;gl_FragColor=vec4(.13,.78,1.,min(1.,k));}',
    })
  )
  halo.layers.set(1)
  halo.material.forceSinglePass = true
  system.add(halo)
  for (const m of [sky, ...rings]) m.layers.set(2)
  painter.scene.add(system)
  return (time: number) => {
    system.position.y = y + k * (7.18 + 0.17 * Math.sin(time * 0.6))
    sky.rotation.y = time * 0.068
    for (let j = 0; j < rings.length; j++) {
      const p = rings[j]
      p.rotation.set(
        0.21 + j * 0.71 + 0.18 * Math.sin(time * 0.3 + j),
        time * 0.26 * (j % 2 ? -0.81 : 1) + j * 0.42,
        time * (0.14 + j * 0.056)
      )
    }
  }
}
