import {
  BufferGeometry,
  Float32BufferAttribute,
  Points,
  ShaderMaterial,
  AdditiveBlending,
  NormalBlending,
} from 'three'
import { rng, TAU } from './math'
import type { Painter } from './renderer'
import type { Point } from './mesh'
import type { Space } from './space'

const vertex = `
attribute vec4 seed;
uniform float time;
uniform vec2 resolution;
uniform float night;
varying vec3 tone;
varying float alpha;
varying vec2 slant;
void main(){
  vec3 p=position;
  float t=time*(.78+seed.x*.53);
  float phase=seed.y*6.28318;
  float size;
  #ifdef FIREFLY
    float a=phase+t*.65;
    p+=vec3(sin(a)*1.43,sin(2.1*a)*.69,cos(a*1.23)*1.73);
    float blink=.5+.5*sin(phase+3.6*t+sin(t*1.57)*.84);
    alpha=(.09+.91*blink)*night;
    size=.11+.17*seed.w;
    tone=mix(vec3(.39,1.79,.82),vec3(2.,1.4,.34),seed.z);
    slant=vec2(0.);
  #else
    float fall=fract(t*.099+seed.y);
    float a=1.35*t+phase;
    p.y-=fall*seed.w;
    p.x+=fall*3.98+sin(a)*.61+sin(a*2.34)*.17;
    p.z+=.81*cos(a*.97)+sin(a*.63)*.86;
    p.y+=.28*sin(a*2.11);
    size=.061+.055*seed.z;
    tone=mix(vec3(.82,.254,.291),vec3(1.76,1.011,1.187),seed.x)*(1.-night*.68);
    alpha=smoothstep(.0,.09,fall)*(1.-smoothstep(.87,1.,fall));
    slant=vec2(cos(a),sin(a));
  #endif
  vec4 eye=viewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*eye;
  float d=-eye.z;
  alpha*=smoothstep(.7,1.6,d)*(1.-smoothstep(35.,69.,d));
  if(alpha<.006)gl_Position.z=2.*abs(gl_Position.w)+1.;
  gl_PointSize=clamp(size*resolution.y/max(.1,d),1.,42.);
}`
const fragment = `
varying vec3 tone;
varying float alpha;
varying vec2 slant;
void main(){
  vec2 p=gl_PointCoord-.5;
  #ifdef FIREFLY
    float d=length(p);
    gl_FragColor=vec4(tone,alpha*(exp(-11.*d)+1.44*exp(-26.*d)));
  #else
    p=mat2(slant.x,slant.y,-slant.y,slant.x)*p;
    p.x*=1.48+abs(slant.x)*1.92;
    p.y-=.12*p.x*p.x;
    float s=1.-smoothstep(.333,.461,length(p));
    gl_FragColor=vec4(tone*(1.+p.y*.22),alpha*s);
  #endif
}`
export function motes(painter: Painter, space: Space, flowers: Point[]) {
  const rand = rng(5132)
  function emit(firefly: boolean) {
    const positions: number[] = [],
      attributes: number[] = []
    const mote = (x: number, y: number, z: number, fall: number) => {
      positions.push(x, y, z)
      attributes.push(rand(), rand(), rand(), fall)
    }
    if (!firefly) {
      for (const [x, y, z] of flowers) {
        if (x * x + z * z > 345 ** 2) continue
        const count = Math.abs(x) < 62 && z > -140 && z < 70 ? 98 : 27
        const floor = space.sample(x, z, y).ground
        for (let j = 0; j < count; j++) {
          const a = rand(0, TAU),
            r = rand(0.3, 3.43),
            h = y + rand(-0.39, 2.03)
          mote(x + r * Math.cos(a) - 0.63, h, z + r * Math.sin(a), Math.max(1.82, h - floor + 0.12))
        }
      }
    } else {
      for (let i = 0; i < 1050; i++) {
        const x = rand(106, 293),
          z = rand(42, 216)
        const floor = space.sample(x, z).ground
        if (floor < 47) mote(x, floor + rand(1, 4.2), z, rand())
      }
      for (let j = 0; j < 430; j++) {
        const x = rand(-39, 39),
          z = rand(-134, 86)
        const floor = space.sample(x, z).ground
        if (floor > 90 && floor < 137) mote(x, floor + rand(1, 5), z, rand())
      }
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(positions, 3))
    g.setAttribute('seed', new Float32BufferAttribute(attributes, 4))
    const m = new ShaderMaterial({
      defines: firefly ? { FIREFLY: 1 } : {},
      uniforms: painter.shared,
      vertexShader: vertex,
      fragmentShader: fragment,
      depthWrite: false,
      transparent: true,
      blending: firefly ? AdditiveBlending : NormalBlending,
    })
    const points = new Points(g, m)
    points.frustumCulled = false
    points.layers.set(1)
    points.name = firefly ? '水萤' : '落英'
    points.renderOrder = 35
    painter.scene.add(points)
    return points
  }
  emit(false)
  const lights = emit(true)
  return () => {
    lights.visible = painter.shared.night.value > 0.03
  }
}
