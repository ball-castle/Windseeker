import * as T from 'three'
import { Trial, gates, trialStart } from './course'
import { FX_LAYER, type Painter } from './renderer'
import { v3 } from './math'
import fragmentShader from './glsl/ring.frag?raw'

export function trialScene(painter: Painter, trial: Trial) {
  const group = new T.Group()
  group.name = '逐风试炼'
  painter.scene.add(group)
  const plane = new T.PlaneGeometry(2.62, 2.62)
  const rings = gates.map((g, i) => {
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: { time: painter.shared.time, strength: { value: 0 }, flare: { value: 0 } },
      vertexShader: `
        varying vec2 dial;
        void main(){
          dial=position.xy;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader,
    })
    mat.forceSinglePass = true
    const ring = new T.Mesh(plane, mat)
    ring.position.set(g.x, g.y, g.z)
    ring.rotation.y = Math.atan2(g.normal.x, g.normal.z)
    ring.scale.setScalar(g.radius)
    ring.layers.set(FX_LAYER)
    ring.name = '风环 ' + (i + 1)
    group.add(ring)
    return ring
  })
  const curve = new T.CatmullRomCurve3([trialStart, ...gates].map((g) => v3(g.x, g.y, g.z)))
  const geometry = new T.BufferGeometry()
  const dots: number[] = [],
    stages: number[] = []
  const N = 15
  for (let i = 0; i < gates.length * N; i++) {
    const pos = curve.getPoint((i + 0.5) / (N * gates.length))
    dots.push(pos.x, pos.y - 0.83, pos.z)
    stages.push((i + 0.5) / N)
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(dots, 3))
  geometry.setAttribute('stage', new T.Float32BufferAttribute(stages, 1))
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { time: painter.shared.time, resolution: painter.shared.resolution, which: { value: 0 } },
    vertexShader: `
      attribute float stage;
      varying float strength;
      uniform float time;
      uniform float which;
      uniform vec2 resolution;
      void main(){
        vec4 view=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*view;
        float q=stage-which;
        strength=(1.-smoothstep(.8,1.98,q))*smoothstep(-.29,.012,q);
        strength*=smoothstep(5.,12.,-view.z)*(.57+.43*cos(time*4.7-stage*11.));
        gl_PointSize=clamp(.47*resolution.y/max(1.,-view.z),2.,22.);
      }`,
    fragmentShader: `
      varying float strength;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float fade=exp(-dot(p,p)*18.);
        gl_FragColor=vec4(1.3,.97,.39,fade*strength);
      }`,
  })
  const trail = new T.Points(geometry, mat)
  trail.layers.set(FX_LAYER)
  group.add(trail)
  return (hidden: boolean) => {
    group.visible = !hidden && (trial.active || trial.flash > 0)
    if (!group.visible) return
    trail.visible = trial.active
    mat.uniforms.which.value = trial.passed
    for (let i = 0; i < rings.length; i++) {
      const r = rings[i],
        gap = i - trial.passed
      const flare = gap === -1 ? trial.flash / 0.56 : 0
      r.visible = flare > 0 || (gap >= 0 && gap < 3)
      if (!r.visible) continue
      r.renderOrder = 32 - gap
      r.material.uniforms.strength.value = gap <= 0 ? 1 : gap === 1 ? 0.18 : 0
      r.material.uniforms.flare.value = flare
      r.scale.setScalar(gates[i].radius * (1 + (flare > 0 ? (1 - flare) * 0.47 : 0)))
    }
  }
}
