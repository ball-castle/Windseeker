import * as T from 'three'
import { Land, LAKE, SPRING, springChannel } from './land'
import { v3, rng, clamp } from './math'
import { FX_LAYER, type Painter } from './renderer'
import type { Motion } from './motion'
import { Sculpt, Finish as F } from './mesh'
import { alabaster, brass, stone } from './stone'
import air from './glsl/air.glsl?raw'
import light from './glsl/light.glsl?raw'
import waterSource from './glsl/water.frag?raw'
import waterfallSource from './glsl/falls.frag?raw'

const waterVertex = `
  varying vec3 wPos;
  uniform float time;
  void main(){
    wPos=(modelMatrix*vec4(position,1.)).xyz;
    wPos.y+=.027*sin(time*1.1+wPos.x*.46+wPos.z*.29)+.012*sin(wPos.z*.8-time*1.9);
    gl_Position=projectionMatrix*viewMatrix*vec4(wPos,1.);
  }
`
const fallsVertex = `
  uniform float time;
  attribute float flow;
  varying float speed;
  varying vec3 wPos;
  varying vec2 st;
  void main(){
    st=uv;
    speed=flow;
    wPos=position;
    float t=uv.y-time*speed;
    float wave=sin(t*26.5+position.x*.666)+.6*sin(t*13.5+position.x*.9);
    float stream=sin(t*58.+position.x*4.58)+.43*sin(t*89.-position.x*2.1);
    wPos.x+=wave*.194*uv.y+.092*stream*uv.y;
    wPos.z+=uv.y*wave*.43+.077*stream*uv.y+.174*sin(position.x*1.28);
    gl_Position=projectionMatrix*viewMatrix*vec4(wPos,1.);
  }
`
type Fall = { x: number; top: number; z: number; end: number; reach: number; width: number; rate: number }
export const falls: Fall[] = []
const addFall = (x: number, z: number, top: number, width: number, reach: number, end = 3.62, rate = 0.27) =>
  falls.push({ x, z, top, width, reach, end, rate })
for (const s of [-1, 1]) {
  addFall(14.8 * s, -34.21, 117.64, 3.7, 13.2)
  addFall(20.8 * s, -34.21, 117.64, 6.3, 14.8)
  addFall(27.47 * s, -34.21, 117.64, 2.9, 12)
}
const lip = SPRING.y - 0.048
addFall(220.86, 32.6, lip, 4.8, 10.6, 3.95, 0.311)
addFall(224.33, 32.8, lip, 3.38, 9.48, 3.74, 0.323)
addFall(230.88, 32.5, lip, 9.71, 14.8, 3.74, 0.292)
addFall(236.25, 32.7, lip, 3.57, 12.4, 3.74, 0.33)
addFall(241.58, 32.7, lip, 3.02, 10.74, 3.74, 0.308)

function surface(painter: Painter, land: Land) {
  const dim = 768,
    data = new Uint8Array(dim * dim)
  for (let i = 0; i < dim; i++)
    for (let j = 0; j < dim; j++) {
      const x = ((j + 0.5) * 552) / dim - 128,
        z = ((i + 0.5) * 552) / dim - 128
      const base = Math.abs(x - SPRING.x) < 19 && Math.abs(z - SPRING.z) < 23.7 ? 76 : 0
      data[i * dim + j] = Math.round(clamp((land.height(x, z) - base) / 12) * 255)
    }
  const bedMap = new T.DataTexture(data, dim, dim, T.RedFormat, T.UnsignedByteType)
  bedMap.minFilter = bedMap.magFilter = T.LinearFilter
  bedMap.needsUpdate = true
  const wakes = Array.from({ length: 6 }, () => v3(0, 0, -100))
  const pool = (x: number, y: number, z: number, w: number, d: number, spring = 0) => {
    const mat = new T.ShaderMaterial({
      uniforms: {
        ...painter.shared,
        bedMap: { value: bedMap },
        spring: { value: spring },
        wakes: { value: wakes },
      },
      vertexShader: waterVertex,
      fragmentShader: air + light + waterSource,
    })
    const geo = new T.PlaneGeometry(w, d, spring ? 16 : 122, spring ? 54 : 122)
    if (spring) {
      const pos = geo.getAttribute('position')
      for (let j = 0; j < pos.count; j++) {
        const bend = springChannel(z - pos.getY(j))
        pos.setX(j, bend.x - x + ((pos.getX(j) * 2) / w) * (bend.r + 2.5))
      }
    }
    const mesh = new T.Mesh(geo, mat)
    mesh.position.set(x, y, z)
    mesh.rotation.x = -Math.PI * 0.5
    mesh.layers.set(FX_LAYER)
    mesh.renderOrder = 100
    mesh.name = '澄潭'
    painter.scene.add(mesh)
  }
  pool(0, LAKE, 0, 1240, 1240)
  pool(SPRING.x, SPRING.y, SPRING.z, SPRING.w, SPRING.d, 1)
  return wakes
}
function curtains(painter: Painter) {
  const p: number[] = [],
    uv: number[] = [],
    flow: number[] = [],
    tri: number[] = []
  const random = rng(7718)
  const stonework = new Sculpt()
  for (const f of falls) {
    const { x, top, z, end, width, reach, rate } = f
    if (top > 90 && end < 10) {
      stonework.box(x, top - 0.32, z + 0.25, width + 0.83, 0.47, 1.05, stone, F.Marble)
      stonework.box(x, top - 0.56, z + 0.3, width + 0.47, 0.081, 1.06, brass, F.Gold)
      for (const s of [-1, 1])
        stonework.box(x + s * (width * 0.5 + 0.16), top - 0.118, z + 0.3, 0.32, 0.62, 1.13, alabaster, F.Marble)
    }
    const make = (left: number, w: number, depth: number, scale: number, seed: number) => {
      const start = flow.length,
        N = Math.max(4, Math.ceil(w * 3.2)),
        M = 42
      for (let j = 0; j <= M; j++)
        for (let i = 0; i <= N; i++) {
          const u = i / N,
            v = j / M
          const a = left + w * ((u - 0.5) * (1 + 0.24 * v) + 0.5)
          const b = top - (top - end) * v ** 1.77
          const q = z + reach * scale * (1 - Math.exp(-v * 2.6)) + 0.29 * Math.sin(a * 2.4) * v + depth
          p.push(a, b, q)
          uv.push(u, v)
          flow.push(rate * seed)
          const k = start + j * (N + 1) + i
          if (i < N && j < M) tri.push(k, k + 1, k + N + 1, k + N + 1, k + 1, k + N + 2)
        }
    }
    make(x - width * 0.5, width, 0, 1, 1)
    for (let c = 0; c < 5; c++) {
      const k = random(0.08, 0.37)
      make(x - width * 0.5 + width * random(0, 1 - k), width * k, 0.05, random(0.76, 1.17), random(0.91, 1.3))
    }
  }
  stonework.build(painter.scene, painter.surface, '玉泉')
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('flow', new T.Float32BufferAttribute(flow, 1))
  geo.setIndex(tri)
  const mat = new T.ShaderMaterial({
    uniforms: painter.shared,
    vertexShader: fallsVertex,
    fragmentShader: air + waterfallSource,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
  })
  mat.forceSinglePass = true
  const obj = new T.Mesh(geo, mat)
  obj.layers.set(2)
  obj.renderOrder = 10
  obj.name = '飞瀑'
  painter.scene.add(obj)
}
function spray(painter: Painter) {
  const random = rng(205)
  const points: number[] = [],
    seeds: number[] = []
  for (const f of falls) {
    for (let j = 0; j < 42; j++) {
      const x = f.x + random(-0.61, 0.61) * f.width
      const y = f.end + 0.52
      points.push(x, y, f.z + f.reach * random(0.78, 1.01))
      seeds.push(random(), random(), random(), random())
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('seed', new T.Float32BufferAttribute(seeds, 4))
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: painter.shared,
    vertexShader: `
      attribute vec4 seed;
      uniform float time;
      uniform vec2 resolution;
      varying vec2 scroll;
      varying float opacity;
      void main(){
        float t=fract(seed.x+time*(.17+.21*seed.z));
        vec3 p=position;
        p.y+=t*(2.+seed.z*5.3);
        p.x+=(seed.w-.4)*t*6.;
        p.z+=t*seed.y*6.;
        vec4 view=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp((1.8+4.4*t)*resolution.y/max(1.,-view.z),1.,620.);
        scroll=seed.yz+t*.08;
        opacity=sin(3.14159*t)*.39;
      }`,
    fragmentShader: `
      varying vec2 scroll;
      varying float opacity;
      uniform float night;
      uniform sampler2D fields;
      void main(){
        vec2 q=gl_PointCoord-.5;
        float n=texture2D(fields,q*.25+scroll).r;
        float a=opacity*(1.-smoothstep(.0,.46,length(q)+(n-.5)*.32));
        gl_FragColor=vec4(vec3(.78,.885,.96)*(1.-.77*night),a);
      }`,
  })
  const mesh = new T.Points(geo, mat)
  mesh.layers.set(FX_LAYER)
  mesh.renderOrder = 23
  mesh.name = '水雾'
  painter.scene.add(mesh)
}
export class Water {
  private wakes: T.Vector3[]
  private last = -2
  private index = 0
  constructor(painter: Painter, land: Land) {
    painter.renderReflection = true
    this.wakes = surface(painter, land)
    curtains(painter)
    spray(painter)
  }
  update(p: Motion, t: number) {
    if (p.surface === 'water' && p.pos.y - p.floor < 0.76 && t - this.last > (p.speed < 0.03 ? 0.94 : 0.184)) {
      this.last = t
      this.wakes[this.index].set(p.pos.x, p.pos.z, t)
      this.index = (this.index + 1) % this.wakes.length
    }
  }
}
