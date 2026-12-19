import * as T from 'three'
import { mix, rng, smooth, TAU, v3 } from './math'
import type { Painter } from './renderer'
import type { Hero } from './hero'
import type { Motion } from './motion'
import qi from './glsl/qi.frag?raw'

const planeVertex = `
varying vec2 tex;
void main(){
  tex=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const effect = { transparent: true, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }
function circle(painter: Painter, burst = false) {
  const mat = new T.ShaderMaterial({
    ...effect,
    uniforms: {
      time: painter.shared.time,
      strength: { value: 0 },
      cycle: { value: 0 },
      glow: { value: 0 },
      launch: { value: burst ? 1 : 0 },
      hue: { value: burst ? v3(1.98, 1.47, 0.72) : v3(0.46, 1.16, 1.54) },
    },
    vertexShader: planeVertex,
    fragmentShader: qi,
  })
  mat.forceSinglePass = true
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), mat)
  mesh.rotation.x = -Math.PI * 0.5
  mesh.layers.set(1)
  mesh.renderOrder = 62
  mesh.name = '御风'
  mesh.visible = false
  painter.scene.add(mesh)
  return mesh
}

const history = 44
const strandCount = 7
function longTrail(painter: Painter) {
  const geo = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(history * strandCount * 6), 3).setUsage(
    T.DynamicDrawUsage
  )
  const uv: number[] = [],
    idx: number[] = [],
    colors: number[] = []
  for (let j = 0; j < strandCount; j++) {
    const offset = j * history * 2
    for (let i = 0; i < history; i++) {
      const u = i / (history - 1)
      uv.push(u, 0, u, 1)
      const k = offset + i * 2
      if (i > 0) idx.push(k - 2, k - 1, k, k, k - 1, k + 1)
      const c = j < 2 ? [0.48, 1.34, 1.68] : j < 4 ? [2.05, 1.53, 0.78] : [0.51, 1.24, 1.52]
      colors.push(...c, ...c)
    }
  }
  geo.setIndex(idx)
  geo.setAttribute('position', positions)
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('tint', new T.Float32BufferAttribute(colors, 3))
  const mat = new T.ShaderMaterial({
    ...effect,
    uniforms: { strength: { value: 0 }, time: painter.shared.time },
    vertexShader: `
      varying vec3 tone;
      varying vec2 coord;
      varying float attenuation;
      attribute vec3 tint;
      void main(){
        coord=uv;tone=tint;
        attenuation=smoothstep(1.3,5.3,length(cameraPosition-position));
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: `
      uniform float strength;
      uniform float time;
      varying vec3 tone;
      varying vec2 coord;
      varying float attenuation;
      void main(){
        float s=abs(coord.y-.5)*2.;
        float tapered=pow(1.-coord.x,1.63)*smoothstep(.0,.056,coord.x);
        float edge=exp(-s*7.)+.185*(1.-s);
        float ripples=.88+.12*sin(64.*coord.x-11.*time);
        gl_FragColor=vec4(tone,strength*edge*tapered*ripples*attenuation);
      }`,
  })
  mat.forceSinglePass = true
  const mesh = new T.Mesh(geo, mat)
  mesh.layers.set(1)
  mesh.frustumCulled = false
  mesh.name = '流风'
  mesh.renderOrder = 64
  painter.scene.add(mesh)
  return { mesh, positions }
}

function sparks(painter: Painter) {
  const n = 144,
    rand = rng(80325)
  const geo = new T.BufferGeometry(),
    pts: number[] = [],
    seeds: number[] = []
  for (let i = 0; i < n; i++) {
    const phi = rand(0, TAU),
      r = rand(0.07, 0.6)
    pts.push(Math.cos(phi) * r, rand(-0.12, 0.75), Math.sin(phi) * r)
    seeds.push(rand(), rand(), rand(), rand())
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  geo.setAttribute('seed', new T.Float32BufferAttribute(seeds, 4))
  const mat = new T.ShaderMaterial({
    ...effect,
    uniforms: {
      time: painter.shared.time,
      resolution: painter.shared.resolution,
      origin: painter.shared.hero,
      velocity: { value: v3() },
      strength: { value: 0 },
      rapid: { value: 0 },
    },
    vertexShader: `
      uniform vec3 origin;
      uniform vec3 velocity;
      uniform float time;
      uniform vec2 resolution;
      uniform float rapid;
      attribute vec4 seed;
      varying float alpha;
      varying float tint;
      void main(){
        float t=fract(time*(.51+.56*seed.w)+seed.y);
        float phi=t*4.5+seed.x*6.283;
        vec3 p=position+origin;
        p.y+=t*(.42+seed.w*.93);
        p.xz+=vec2(cos(phi),sin(phi))*(.31+t*(.32+rapid*.47));
        p-=velocity*t*.27;
        vec4 v=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp((.013+.069*seed.z)*resolution.y/max(1.,-v.z),1.,18.);
        tint=seed.w;
        alpha=sin(t*3.14159)*smoothstep(.71,3.9,-v.z);
      }`,
    fragmentShader: `
      uniform float strength;
      varying float alpha;
      varying float tint;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float d=length(p);
        float s=exp(-d*8.)+exp(-d*16.)*2.;
        vec3 col=mix(vec3(.25,1.09,1.27),vec3(1.72,1.38,.59),step(.68,tint));
        gl_FragColor=vec4(col,min(1.,s*strength*alpha));
      }`,
  })
  const obj = new T.Points(geo, mat)
  obj.frustumCulled = false
  obj.layers.set(1)
  obj.renderOrder = 68
  obj.name = '流萤'
  painter.scene.add(obj)
  return obj
}
export class Wind {
  private trail: ReturnType<typeof longTrail>
  private motes: ReturnType<typeof sparks>
  private pulse: ReturnType<typeof circle>
  private silk: ReturnType<typeof circle>
  private start = -99
  private radius = 2
  private last = -10
  private tracks = Array.from({ length: 3 }, () => Array.from({ length: history }, () => v3()))
  private tip = [v3(), v3(), v3()]
  private lastAnchor = v3()
  private tangent = v3()
  private across = v3()
  constructor(
    painter: Painter,
    private hero: Hero
  ) {
    this.trail = longTrail(painter)
    this.motes = sparks(painter)
    this.pulse = circle(painter, true)
    this.silk = circle(painter)
  }
  hide() {
    this.trail.mesh.visible = this.motes.visible = this.pulse.visible = this.silk.visible = false
  }
  update(p: Motion, t: number) {
    const active = p.airBlend,
      fast = p.dashBlend,
      travel = smooth(0.45, 15, p.vel.length())
    if (p.events.includes('takeoff') || p.events.includes('land')) {
      this.start = t
      this.radius = p.events.includes('takeoff') ? 2.61 : 1.97
      this.pulse.position.copy(p.pos)
      this.pulse.position.y = Math.max(p.floor + 0.083, p.pos.y + 0.042)
    }
    const u = this.pulse.material.uniforms
    u.cycle.value = (t - this.start) / 0.98
    this.pulse.visible = u.cycle.value < 1
    if (this.pulse.visible) {
      this.pulse.scale.setScalar(this.radius)
      u.glow.value = fast
      u.strength.value = 0.86
    }
    const silk = this.silk
    silk.visible = active > 0.03
    if (silk.visible) {
      silk.position.copy(p.pos)
      silk.position.y += 0.062
      silk.scale.setScalar(0.83 + fast * 0.354)
      silk.material.uniforms.strength.value = active * (0.71 - 0.36 * travel)
      silk.material.uniforms.glow.value = fast
    }
    this.motes.visible = active > 0.04
    if (this.motes.visible) {
      const m = this.motes.material.uniforms
      m.velocity.value.copy(p.vel)
      m.rapid.value = fast
      m.strength.value = active * (0.68 + 0.33 * travel)
    }
    const { mesh, positions } = this.trail
    this.hero.hand(-1, this.tip[0])
    this.hero.hand(1, this.tip[1])
    this.tip[2].copy(p.pos)
    this.tip[2].y += 0.139
    if (t - this.last > (1 / 1000) * 12) {
      const reset = this.lastAnchor.distanceToSquared(p.pos) > 18 || t - this.last > 0.15 || active < 0.02
      for (let i = 0; i < 3; i++) {
        const track = this.tracks[i]
        if (reset) for (const a of track) a.copy(this.tip[i])
        else {
          const a = track.pop()!
          track.unshift(a.copy(this.tip[i]))
        }
      }
      this.last = t
      this.lastAnchor.copy(p.pos)
    }
    const strength = active * travel
    mesh.visible = strength > 0.012
    if (!mesh.visible) return
    mesh.material.uniforms.strength.value = strength * (0.75 + 0.35 * fast)
    const yaw = p.facing,
      cs = Math.cos(yaw),
      sn = Math.sin(yaw)
    for (let j = 0; j < strandCount; j++) {
      const k = j < 4 ? j % 2 : 2,
        side = j % 2 ? 1 : -1
      const path = this.tracks[k],
        tip = this.tip[k]
      const distance = j < 2 ? 0.83 : j < 4 ? 0.58 : 0.47
      const thick = j < 2 ? 0.117 : j < 4 ? 0.044 : j === 6 ? 0.174 : 0.069
      for (let i = 0; i < history; i++) {
        const s = i / (history - 1)
        const id = s * (history - 1) * distance
        const node = path[Math.floor(id)]
        const next = path[Math.ceil(id)],
          tx = id % 1
        const along = (1 - Math.cos(s * 2.4)) * 0.5
        const flutter = Math.sin(s * 8 - t * 4.6 + j) * s * 0.235
        const dx = (j === 6 ? 0 : side) * (along * (0.6 + 0.59 * fast) + flutter + (j >= 2 && j < 4 ? 0.154 : 0))
        const dy = -along * 0.21 + 0.19 * s * Math.cos(t * 4.2 - s * 10 + j * 0.83)
        const x = (i === 0 ? tip.x : mix(node.x, next.x, tx)) + cs * dx
        const y = (i === 0 ? tip.y : mix(node.y, next.y, tx)) + dy
        const z = (i === 0 ? tip.z : mix(node.z, next.z, tx)) + sn * dx
        const norm = this.tangent
          .subVectors(path[Math.min(history - 1, Math.ceil(id) + 1)], path[Math.max(0, Math.floor(id) - 1)])
          .normalize()
        const w = this.across.subVectors(p.eye, node).cross(norm).normalize()
        w.multiplyScalar(thick * 0.73 * (1 - s * 0.64))
        const pos = (j * history + i) * 2
        positions.setXYZ(pos, x + w.x, y + w.y, z + w.z)
        positions.setXYZ(pos + 1, x - w.x, y - w.y, z - w.z)
      }
    }
    positions.needsUpdate = true
  }
}
