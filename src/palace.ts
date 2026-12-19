import * as T from 'three'
import type { Painter } from './renderer'
import type { Space } from './space'
import { Finish as F, Sculpt, Pieces, type Point } from './mesh'
import { brass, stone, alabaster, white, ash, timber, lantern } from './stone'
import { brazier } from './treasures'
import { artwork } from './joinery'
import { carving } from './relief'
import { rng, TAU } from './math'

const enamel = 0x275259,
  patina = 0x546e62,
  bronze = 0x8c6236
function arcade(g: Sculpt, w: number, ground: number) {
  // Stepped cornice over an arcade of dark recessed niches. The projections
  // coincide with the waterfalls and their stone spouts.
  for (const [drop, depth, h, c, m] of [
    [1.31, 0.69, 0.61, alabaster, F.Marble],
    [1.76, 0.73, 0.164, brass, F.Bronze],
    [2.38, 0.3, 0.927, ash, F.Marble],
    [2.98, 0.65, 0.227, white, F.Marble],
    [3.22, 0.57, 0.168, bronze, F.Bronze],
    [12.98, 0.615, 0.425, stone, F.Marble],
    [13.48, 0.849, 0.426, alabaster, F.Marble],
    [13.86, 0.845, 0.229, brass, F.Bronze],
    [14.37, 0.738, 0.662, stone, F.Marble],
  ]) {
    g.box(0, ground - drop, 0.257, w, h, depth, c, m)
  }
  const bays = Math.round(w / 5.68),
    unit = w / bays
  const y = ground - 11.978,
    H = 7.714
  for (let j = 0; j <= bays; j++) {
    const x = (j - bays * 0.5) * unit
    g.box(x, y + H * 0.499, 0.446, 1.211, H + 0.465, 1.091, stone, F.Marble)
    g.box(x, y + H * 0.49, 1.034, 0.659, H - 0.6, 0.182, ash, F.Marble)
    for (const s of [-1, 1]) g.box(x + s * 0.451, y + H * 0.5, 1.038, 0.098, H - 0.44, 0.147, alabaster, F.Marble)
    for (const [h, k] of [
      [-0.52, 1.701],
      [-0.22, 1.491],
      [0.186, 1.335],
      [H - 0.116, 1.411],
      [H + 0.256, 1.664],
      [H + 0.659, 1.914],
    ]) {
      g.box(x, y + h, 0.484, k, 0.331, 1.416, alabaster, F.Marble)
      g.box(x, y + h + 0.138, 0.467, k + 0.074, 0.079, 1.528, brass, F.Bronze)
    }
    const r = 0.411
    for (let i = 0; i < 4; i++) {
      const h = y + 0.61 + 1.823 * i
      carving(
        g,
        'seal',
        [x - r, h, 1.146],
        [x + r, h, 1.146],
        [x + r, h + 0.906, 1.146],
        [x - r, h + 0.906, 1.146],
        0xd2b992
      )
    }
    if (j === bays) continue
    const a = x + 0.623,
      b = x + unit - 0.623,
      mid = (a + b) * 0.5
    g.box(mid, y + 4.01, 0.211, b - a, 8.38, 0.491, 0x435054, F.Marble)
    artwork(
      g,
      'lotus',
      [x, ground - 2.87, 0.528],
      [x + unit, ground - 2.87, 0.528],
      [x + unit, ground - 1.89, 0.528],
      [x, ground - 1.89, 0.528],
      0xc7b58d
    )
    const at = (u: number, v: number, d = 0.566): Point => [a + (b - a) * u, y + v, d]
    carving(g, 'dragon', at(0.141, 0.69), at(0.859, 0.69), at(0.859, 6.555), at(0.141, 6.555), 0xabb0a5)
    for (const side of [0, 1]) {
      g.beam(at(side, 5.68, 0.691), at(0.5, 7.58, 0.691), 0.373, 0.427, stone, F.Marble)
      g.beam(at(side, 5.29, 0.724), at(0.5, 7.19, 0.724), 0.217, 0.139, brass, F.Bronze)
    }
    g.box(mid, y + 0.58, 0.546, b - a, 0.21, 0.393, alabaster, F.Marble)
  }
}

function tripod(g: Sculpt) {
  g.cylinder(0, 0.135, 0, 1.618, 0.27, ash, F.Marble, 12, 1.601)
  g.cylinder(0, 0.316, 0, 1.509, 0.125, brass, F.Bronze, 12, 1.417)
  g.cylinder(0, 0.461, 0, 1.438, 0.148, stone, F.Marble, 12, 1.31)
  g.cylinder(0, 0.56, 0, 1.342, 0.095, alabaster, F.Marble, 12)
  g.frame(0, 0.61, 0)
  brazier(g)
  for (let j = 0; j < 16; j++) {
    const a = (j * TAU) / 16
    const point = (r: number, y: number, t = 0): Point => [Math.sin(a + t) * r, y, Math.cos(a + t) * r]
    g.rod(point(0.781, 0.671), point(0.932, 0.898), 0.024, bronze, F.Bronze, 6)
    g.rod(point(0.787, 1.817), point(0.513, 2.117), 0.038, brass, F.Bronze, 6, 0.023)
    const u = (s: number, v: number) => point(0.995, v, s)
    carving(g, 'seal', u(-0.179, 0.93), u(0.179, 0.93), u(0.179, 1.255), u(-0.179, 1.255), 0xc0a364)
    for (const s of [-1, 1])
      g.poly(point(1.076, 0.685), point(0.934, 0.943, s * 0.18), point(1.076, 1.122), undefined, patina, F.Bronze)
  }
  for (const s of [-1, 1]) {
    const a: Point = [s * 1.234, 1.381, 0]
    const b: Point = [s * 1.367, 2.23, 0]
    g.rod(a, b, 0.102, enamel, F.Bronze, 9, 0.07)
    g.ball(s * 1.362, 2.184, 0, 0.178, 0.149, 0.163, bronze, F.Bronze, 9, 5)
    g.line([b, [s * 1.524, 2.35, 0], [s * 1.53, 2.586, 0], [s * 1.362, 2.427, 0]], 0.038, brass, F.Gold)
  }
}
function smoke(painter: Painter) {
  const geo = new T.BufferGeometry()
  const rand = rng(3278)
  const seeds: number[] = []
  for (let i = 0; i < 77; i++) seeds.push(i / 77, rand(), rand())
  geo.setAttribute('position', new T.Float32BufferAttribute(seeds, 3))
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time: painter.shared.time, resolution: painter.shared.resolution, night: painter.shared.night },
    vertexShader: `
      uniform float time;
      uniform vec2 resolution;
      varying float density;
      void main(){
        float t=fract(position.x+time*.143);
        float k=t*(1.-.21*position.y);
        float phase=t*10.-time*1.2;
        vec3 p=vec3(t*t*1.34+sin(phase)*.27*t,k*3.32,cos(phase*.775)*.33*k);
        p.xz+=(position.yz-.5)*(.119+.59*t);
        p.y+=3.031;
        vec4 v=modelViewMatrix*vec4(p,1.);
        density=(1.-t)*(1.-t)*.245*smoothstep(.85,4.,-v.z);
        gl_PointSize=clamp(resolution.y*(.376+k*1.697)/max(.35,-v.z),1.,196.);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: `
      varying float density;
      uniform float night;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float k=exp(-dot(p,p)*22.);
        gl_FragColor=vec4(mix(vec3(1.16,1.04,.927),vec3(.21,.317,.483),night),k*density);
      }`,
  })
  return { geo, mat }
}
export function ceremonial(painter: Painter, space: Space) {
  const facade = new Pieces(painter.scene, painter.surface, '须弥座 · 石窟')
  arcade(facade.pen.frame(0, 0, -34), 115.6, 118)
  facade.flush(312)
  for (const s of [-1, 1]) {
    const g = facade.pen
    for (let i = 0; i < 4; i++) {
      const x = s * (24.16 + i * 9.57)
      g.box(x, 124.32, -86.674, 8.47, 6.366, 0.478, ash, F.Marble)
      const pt = (u: number, v: number): Point => [x + u, 124.371 + v, -86.411]
      carving(g, 'lotus', pt(-2.871, -2.856), pt(2.871, -2.856), pt(2.871, 2.856), pt(-2.871, 2.856), 0xdfd3bb)
      for (const k of [-1, 1]) {
        g.box(x + k * 3.278, 124.671, -86.136, 0.403, 6.832, 0.582, alabaster, F.Marble)
        g.box(x + k * 3.278, 127.718, -86.133, 0.658, 0.394, 0.646, brass, F.Bronze)
      }
      g.box(x, 128.012, -86.183, 8.67, 0.404, 0.87, white, F.Marble)
      g.box(x, 128.413, -86.383, 8.91, 0.36, 0.87, timber, F.Wood)
    }
    facade.flush(111)
  }
  const altar = new Sculpt()
  tripod(altar)
  const burner = altar.geometry()
  const plume = smoke(painter)
  const pieces: T.Group[] = []
  for (const s of [-1, 1])
    for (const [u, y, z, k] of [
      [6.448, 118, -36.48, 1.078],
      [10.34, 130, -89.77, 1.581],
      [11.6, 152, -157.35, 1.03],
      [-92.47, 109, -70.416, 0.956],
    ]) {
      if (u < 0 && s < 0) continue
      const x = u * s
      const group = new T.Group()
      group.position.set(x, y, z)
      group.scale.setScalar(k)
      const obj = new T.Mesh(burner, painter.surface)
      obj.userData.lamps = altar.lights
      group.add(obj)
      const incense = new T.Points(plume.geo, plume.mat)
      incense.layers.set(1)
      incense.frustumCulled = false
      group.add(incense)
      group.name = '石台 · 三足熏炉'
      pieces.push(group)
      painter.scene.add(group)
      space.pole(x, z, 1.59 * k, y, y + 0.575 * k, false)
      space.pole(x, z, 1.086 * k, y, y + 2.986 * k, true)
      space.deck(x, z, 1.32 * k, 1.32 * k, y + 3.04 * k, 'stone', y + 0.06)
      if (z === -89.77) for (let i = 0; i < 3; i++) lantern(facade.pen, x + (i + 1) * 2.642 * s, y, z, 0.729)
    }
  facade.flush(126)
  return (eye: T.Vector3, lod: number) => {
    facade.update(eye, lod)
    for (const g of pieces) g.visible = g.position.distanceTo(eye) < 137 * lod
  }
}
