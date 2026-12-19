import * as T from 'three'
import { smooth, v3 } from './math'
import { makeFields, makeVolume, stratumMap } from './noise'
import { leafAtlas } from './botany'
import { scrollAtlas } from './scrolls'
import { reliefAtlas } from './relief'
import { LAKE, SPRING } from './land'
import type { Motion } from './motion'
import air from './glsl/air.glsl?raw'
import light from './glsl/light.glsl?raw'
import surfaceVertex from './glsl/surface.vert?raw'
import surfaceFragment from './glsl/surface.frag?raw'
import foliageSource from './glsl/botany.frag?raw'
import post from './glsl/post.glsl?raw'
import antiAlias from './glsl/antialias.glsl?raw'
import clouds from './glsl/mist.frag?raw'
import glowPass from './glsl/glow.frag?raw'
import finishPass from './glsl/finish.frag?raw'

export type Shared = Record<string, T.IUniform>
export type Quality = 'low' | 'balanced' | 'high' | 'ultra'
export const options = {
  low: {
    pixels: 990000,
    pixelRatio: 1,
    near: 1024,
    far: 2048,
    volume: 0.32,
    samples: 15,
    msaa: 0,
    ao: 0,
    reflection: 0.32,
    lod: 0.58,
  },
  balanced: {
    pixels: 1740000,
    pixelRatio: 1.25,
    near: 1536,
    far: 3072,
    volume: 0.44,
    samples: 24,
    msaa: 0,
    ao: 0.72,
    reflection: 0.48,
    lod: 0.81,
  },
  high: {
    pixels: 2650000,
    pixelRatio: 1.5,
    near: 2048,
    far: 4096,
    volume: 0.55,
    samples: 32,
    msaa: 4,
    ao: 0.95,
    reflection: 0.58,
    lod: 1,
  },
  ultra: {
    pixels: 5390000,
    pixelRatio: 2,
    near: 3072,
    far: 4096,
    volume: 0.73,
    samples: 47,
    msaa: 4,
    ao: 1.06,
    reflection: 0.85,
    lod: 1.5,
  },
}
export const WORLD_LAYER = 0,
  FX_LAYER = 1,
  SKY_LAYER = 2,
  PLAYER_LAYER = 3
function target(depth = false, fp = true) {
  const rt = new T.WebGLRenderTarget(1, 1, {
    type: fp ? T.HalfFloatType : T.UnsignedByteType,
    depthBuffer: depth,
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
  })
  if (depth) rt.depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType)
  return rt
}
function shadowTarget() {
  const rt = new T.WebGLRenderTarget(1, 1, { format: T.RedFormat, type: T.UnsignedByteType })
  const z = (rt.depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType))
  z.compareFunction = T.LessEqualCompare
  z.minFilter = z.magFilter = T.LinearFilter
  return rt
}
const screenVertex = `
varying vec2 screenUV;
void main(){
  screenUV=uv;
  gl_Position=vec4(position.xy,0.,1.);
}`
const blurFragment = `
varying vec2 screenUV;
uniform sampler2D inputImage;
uniform vec2 axis;
void main(){
  vec4 c=texture2D(inputImage,screenUV)*.227027;
  c+=(texture2D(inputImage,screenUV+axis*1.384615)+texture2D(inputImage,screenUV-axis*1.384615))*.316216;
  c+=(texture2D(inputImage,screenUV+axis*3.230769)+texture2D(inputImage,screenUV-axis*3.230769))*.070270;
  gl_FragColor=c;
}`
function fullscreen(frag: string, uniforms: Shared) {
  const mat = new T.ShaderMaterial({
    uniforms,
    vertexShader: screenVertex,
    fragmentShader: frag,
    depthTest: false,
    depthWrite: false,
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat)
  quad.frustumCulled = false
  return quad
}
function shadowMaterial(shared: Shared) {
  return new T.ShaderMaterial({
    uniforms: shared,
    side: T.DoubleSide,
    colorWrite: false,
    vertexShader: surfaceVertex,
    fragmentShader: `
      uniform sampler2D leaves;
      varying vec2 texCoord;
      varying float kind;
      void main(){
        if(kind>6.5 && kind<8.5 && texture2D(leaves,texCoord).a<.39)discard;
        gl_FragColor=vec4(1.);
      }`,
  })
}
function skyDome(shared: Shared) {
  const mat = new T.ShaderMaterial({
    uniforms: shared,
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 dir;
      void main(){
        dir=position;
        vec4 p=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);
        gl_Position=p.xyww;
      }`,
    fragmentShader:
      air +
      `
      varying vec3 dir;
      void main(){gl_FragColor=vec4(upperSky(normalize(dir)),1.);}`,
  })
  const obj = new T.Mesh(new T.SphereGeometry(100, 32, 20), mat)
  obj.layers.set(SKY_LAYER)
  obj.frustumCulled = false
  obj.renderOrder = 2000
  return obj
}
export function litMaterial(shared: Shared, avatar = false) {
  return new T.ShaderMaterial({
    uniforms: shared,
    defines: avatar ? { AVATAR: 1 } : {},
    vertexShader: surfaceVertex,
    fragmentShader: air + light + surfaceFragment,
    side: T.DoubleSide,
  })
}

class Cascade {
  target = shadowTarget()
  matrix = new T.Matrix4()
  camera: T.OrthographicCamera
  constructor(
    public radius: number,
    private depth: number
  ) {
    this.camera = new T.OrthographicCamera(-radius, radius, radius, -radius, 0.1, depth)
  }
  place(p: T.Vector3, sun: T.Vector3) {
    const c = this.camera
    c.position.copy(p).addScaledVector(sun, this.depth * 0.52)
    c.lookAt(p)
    c.updateMatrixWorld()
    // Snap the light's translation to a texel, preventing crawling shadows.
    const unit = (2 * this.radius) / this.target.width
    const m = c.matrixWorldInverse.elements
    m[12] = Math.round(m[12] / unit) * unit
    m[13] = Math.round(m[13] / unit) * unit
    c.matrixWorld.copy(c.matrixWorldInverse).invert()
    c.matrixAutoUpdate = false
    c.matrix.copy(c.matrixWorld)
    this.matrix.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)
    c.matrixAutoUpdate = true
    c.position.setFromMatrixPosition(c.matrixWorld)
  }
}

export class Painter {
  readonly gpu: T.WebGLRenderer
  readonly scene = new T.Scene()
  readonly camera = new T.PerspectiveCamera(54, 1, 0.09, 2800)
  readonly shared: Shared
  readonly surface: T.ShaderMaterial
  readonly people: T.ShaderMaterial
  readonly plants: T.ShaderMaterial
  private depthOnly: T.ShaderMaterial
  private far = new Cascade(356, 1480)
  private gorge = new Cascade(193, 870)
  private near = new Cascade(31, 610)
  private actor = new Cascade(4.6, 27)
  private lastShadow = v3(1e5, 0, 0)
  private lastMirror = v3(1e5, 0, 0)
  private mirrorDir = v3()
  private mirrorTime = -100
  private shadowTime = -100
  private waterEye = new T.PerspectiveCamera()
  private reflect: T.WebGLRenderTarget
  private hdr: T.WebGLRenderTarget
  private mist: T.WebGLRenderTarget
  private glowA: T.WebGLRenderTarget
  private glowB: T.WebGLRenderTarget
  private cloudPass: T.Mesh
  private brightPass: T.Mesh
  private blur: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>
  private grade: T.Mesh
  private direction = v3()
  private projection = v3()
  private anchored = v3(68, 91, 9)
  private lakeCenter = v3(201, 48, 127)
  private dirtySun = true
  private counter = 0
  private width = 0
  private height = 0
  private q: Quality = 'high'
  private floatColor = false
  private sunPreset = 0
  private valleyDirection = v3(0.69, 1.01, 0.48).normalize()
  private principal = v3()
  renderReflection = false
  renderScale = 1
  get quality() {
    return this.q
  }
  get config() {
    return options[this.q]
  }
  get stats() {
    return this.gpu.info.render
  }
  // Submit the expensive programs before building the land and the city.
  // Precompile into an offscreen linear target, just like the actual scene.
  prepare() {
    const g = this.gpu,
      c = this.camera
    const staging = new T.Scene()
    const proxy = new T.PlaneGeometry(1, 1)
    for (const mat of [this.depthOnly, this.surface, this.plants, this.people]) {
      staging.add(new T.Mesh(proxy, mat))
      if (mat === this.people) continue
      for (const colored of [false, true]) {
        const instance = new T.InstancedMesh(proxy, mat, 1)
        if (colored) instance.setColorAt(0, new T.Color(1, 1, 1))
        staging.add(instance)
      }
    }
    for (const m of [this.cloudPass, this.brightPass, this.blur]) staging.add(m.clone())
    const screen = g.compileAsync(this.grade, c, this.scene)
    g.setRenderTarget(this.mist)
    const world = g.compileAsync(staging, c, this.scene)
    g.setRenderTarget(null)
    g.getContext().flush()
    return Promise.all([world, screen]).then(() => {
      proxy.dispose()
    })
  }
  prepareScene() {
    this.gpu.setRenderTarget(this.mist)
    const ready = this.gpu.compileAsync(this.scene, this.camera)
    this.gpu.setRenderTarget(null)
    return ready
  }
  constructor(
    public canvas: HTMLCanvasElement,
    quality: Quality = 'high'
  ) {
    const renderer = (this.gpu = new T.WebGLRenderer({
      canvas,
      alpha: false,
      antialias: false,
      powerPreference: 'high-performance',
      stencil: false,
    }))
    renderer.info.autoReset = false
    renderer.autoClear = true
    this.floatColor = renderer.extensions.has('EXT_color_buffer_float')
    this.hdr = target(true, this.floatColor)
    this.reflect = target(true, this.floatColor)
    this.mist = target(false, this.floatColor)
    this.glowA = target(false, this.floatColor)
    this.glowB = target(false, this.floatColor)
    const c = this.camera
    c.layers.enable(FX_LAYER)
    c.layers.enable(SKY_LAYER)
    c.layers.enable(PLAYER_LAYER)
    this.actor.camera.layers.set(PLAYER_LAYER)
    this.waterEye.layers.set(WORLD_LAYER)
    this.waterEye.layers.enable(SKY_LAYER)
    const u = (this.shared = {
      time: { value: 0 },
      night: { value: 0 },
      dusk: { value: 0 },
      valley: { value: 0 },
      sunDir: { value: v3() },
      sunColor: { value: v3() },
      exposure: { value: 1 },
      lens: { value: new T.Vector2() },
      plane: { value: new T.Vector2(c.near, c.far) },
      fields: { value: makeFields() },
      graniteField: { value: stratumMap() },
      cloudVolume: { value: makeVolume() },
      leaves: { value: leafAtlas() },
      lampField: { value: null },
      paintings: { value: scrollAtlas() },
      reliefs: { value: reliefAtlas() },
      roomOrigin: { value: new T.Vector4() },
      roomSpan: { value: new T.Vector4() },
      roomRotation: { value: new T.Vector2(1, 0) },
      roomShadow: { value: null },
      roomTile: { value: new T.Vector2() },
      shelter: { value: null },
      farShadow: { value: this.far.target.depthTexture },
      nearShadow: { value: this.near.target.depthTexture },
      gorgeShadow: { value: this.gorge.target.depthTexture },
      gorgeMatrix: { value: this.gorge.matrix },
      gorgeDir: { value: this.valleyDirection },
      bounce: { value: 1 },
      actorShadow: { value: this.actor.target.depthTexture },
      actorMatrix: { value: this.actor.matrix },
      actorStep: { value: 1 / 512 },
      farMatrix: { value: this.far.matrix },
      nearMatrix: { value: this.near.matrix },
      shadowStep: { value: new T.Vector2() },
      shadows: { value: 2 },
      hero: { value: v3() },
      heroHeight: { value: 0 },
      avatarFade: { value: 1 },
      mirror: { value: 0 },
      waterLevel: { value: LAKE },
      reflection: { value: this.reflect.texture },
      useReflection: { value: 0 },
      waterMatrix: { value: new T.Matrix4() },
      basis: { value: new T.Matrix3() },
      depthMap: { value: this.hdr.depthTexture },
      colorMap: { value: this.hdr.texture },
      skyMist: { value: this.mist.texture },
      glow: { value: this.glowA.texture },
      resolution: { value: new T.Vector2() },
      cloudSize: { value: new T.Vector2() },
      sunUV: { value: new T.Vector2() },
      sunFront: { value: 0 },
      count: { value: 32 },
      aoStrength: { value: 0.95 },
      grain: { value: 0.005 },
      edgeAA: { value: 0 },
      vignette: { value: 0.22 },
      haste: { value: 0 },
      bloom: { value: 0.135 },
    })
    this.surface = litMaterial(u)
    this.people = litMaterial(u, true)
    this.plants = new T.ShaderMaterial({
      uniforms: u,
      vertexShader: surfaceVertex,
      fragmentShader: air + light + foliageSource,
      side: T.DoubleSide,
    })
    this.depthOnly = shadowMaterial(u)
    this.scene.add(skyDome(u))
    this.cloudPass = fullscreen(air + post + clouds, u)
    this.brightPass = fullscreen(air + post + glowPass, u)
    this.blur = fullscreen(blurFragment, { inputImage: { value: null }, axis: { value: new T.Vector2() } })
    this.grade = fullscreen(air + post + antiAlias + finishPass, u)
    this.setSun(0)
    this.setQuality(quality)
  }
  setSun(i: number) {
    this.sunPreset = i
    const u = this.shared
    u.bounce.value = i === 0 ? 1 : 0
    u.gorgeShadow.value = i === 0 ? this.gorge.target.depthTexture : this.far.target.depthTexture
    const presets = [
      { dir: [-0.507, 0.256, -0.86], sun: [1.285, 0.918, 0.592], night: 0, dusk: 0, exposure: 0.85 },
      { dir: [0.8, 0.73, 0.37], sun: [1.12, 1.035, 0.94], night: 0, dusk: 0, exposure: 0.84 },
      { dir: [-0.48, 0.21, -0.86], sun: [1.42, 0.73, 0.37], night: 0, dusk: 1, exposure: 0.98 },
      { dir: [0.427, 0.333, -0.82], sun: [0.147, 0.23, 0.459], night: 1, dusk: 0.25, exposure: 1.29 },
    ]
    const preset = presets[i] || presets[0]
    u.sunDir.value.fromArray(preset.dir).normalize()
    u.sunColor.value.fromArray(preset.sun)
    u.night.value = preset.night
    u.dusk.value = preset.dusk
    u.exposure.value = preset.exposure
    this.dirtySun = true
  }
  setQuality(q: Quality) {
    this.q = q
    const k = this.config,
      u = this.shared
    this.renderScale = 1
    this.dirtySun = true
    this.far.target.setSize(k.far, k.far)
    this.gorge.target.setSize(k.far * 0.5, k.far * 0.5)
    this.near.target.setSize(k.near, k.near)
    const actorSize = q === 'low' ? 256 : q === 'ultra' ? 768 : 512
    this.actor.target.setSize(actorSize, actorSize)
    u.actorStep.value = 1 / actorSize
    u.shadowStep.value.set(1 / k.near, 1 / k.far)
    u.aoStrength.value = k.ao
    u.count.value = k.samples
    const samples = this.floatColor ? k.msaa : 0
    u.edgeAA.value = samples > 0 ? 0 : 0.89
    if (samples !== this.hdr.samples) {
      this.hdr.samples = samples
      this.hdr.dispose()
    }
    this.resize()
  }
  resize() {
    const w = Math.max(1, this.canvas.clientWidth),
      h = Math.max(1, this.canvas.clientHeight)
    const k = this.config
    const ratio = Math.min(k.pixelRatio, devicePixelRatio, Math.sqrt(k.pixels / (w * h))) * this.renderScale
    this.width = Math.round(w * ratio)
    this.height = Math.round(h * ratio)
    const x = this.width,
      y = this.height
    this.gpu.setSize(x, y, false)
    this.hdr.setSize(x, y)
    this.mist.setSize(Math.ceil(x * k.volume), Math.ceil(y * k.volume))
    this.reflect.setSize(Math.ceil(x * k.reflection), Math.ceil(y * k.reflection))
    this.mirrorTime = -100
    this.glowA.setSize(Math.ceil(x / 5), Math.ceil(y / 5))
    this.glowB.setSize(Math.ceil(x / 5), Math.ceil(y / 5))
    this.shared.resolution.value.set(x, y)
    this.shared.cloudSize.value.set(this.mist.width, this.mist.height)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
  }
  follow(p: Motion, time: number) {
    const cam = this.camera,
      u = this.shared
    cam.position.copy(p.eye)
    cam.lookAt(p.look)
    cam.fov = p.fov
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    u.time.value = time
    u.hero.value.copy(p.pos)
    u.heroHeight.value = p.pos.y - p.floor
    u.avatarFade.value = smooth(0.37, 1.23, p.boomLength)
    u.haste.value = p.dashBlend
    u.valley.value =
      u.bounce.value * smooth(56, 159, p.pos.x) * (1 - smooth(77, 182, p.pos.y)) * smooth(-58, 42, p.pos.z)
    this.principal.copy(u.sunDir.value).lerp(this.valleyDirection, u.valley.value).normalize()
    const t = Math.tan((cam.fov * Math.PI) / 360)
    u.lens.value.set(t * cam.aspect, t)
    u.basis.value.setFromMatrix4(cam.matrixWorld)
    const sun = this.projection.copy(u.sunDir.value).add(cam.position).project(cam)
    u.sunUV.value.set(0.5 + 0.5 * sun.x, 0.5 + 0.5 * sun.y)
    u.sunFront.value = smooth(0.2, 0.76, cam.getWorldDirection(this.direction).dot(u.sunDir.value))
  }
  private shadows() {
    const s = this.scene,
      u = this.shared,
      g = this.gpu
    s.overrideMaterial = this.depthOnly
    if (this.dirtySun) {
      this.far.place(this.anchored, u.sunDir.value)
      g.setRenderTarget(this.far.target)
      g.render(s, this.far.camera)
      if (this.sunPreset === 0) {
        this.gorge.place(this.lakeCenter, this.valleyDirection)
        g.setRenderTarget(this.gorge.target)
        g.render(s, this.gorge.camera)
      }
      this.mirrorTime = -100
    }
    const close = u.heroHeight.value < 32
    u.shadows.value = close ? 2 : 1
    if (
      this.dirtySun ||
      (close && (this.lastShadow.distanceToSquared(u.hero.value) > 67 || u.time.value - this.shadowTime > 4.5))
    ) {
      this.near.place(u.hero.value, this.principal)
      g.setRenderTarget(this.near.target)
      g.render(s, this.near.camera)
      this.lastShadow.copy(u.hero.value)
      this.shadowTime = u.time.value
      this.dirtySun = false
    }
    this.actor.place(u.hero.value, this.principal)
    g.setRenderTarget(this.actor.target)
    g.render(s, this.actor.camera)
    s.overrideMaterial = null
  }
  private reflection() {
    const c = this.camera,
      m = this.waterEye,
      u = this.shared
    u.useReflection.value = 0
    if (
      !this.renderReflection ||
      c.position.y > 114 ||
      (c.position.x < 36 && c.position.y > 86) ||
      c.position.z < -90
    )
      return
    u.useReflection.value = 1
    const spring =
      c.position.y > SPRING.y && Math.abs(c.position.x - SPRING.x) < 36 && Math.abs(c.position.z - SPRING.z) < 46
    const level = spring ? SPRING.y : LAKE
    if (u.waterLevel.value !== level) this.mirrorTime = -100
    u.waterLevel.value = level
    const f = c.getWorldDirection(this.direction)
    const age = u.time.value - this.mirrorTime
    const movement = this.lastMirror.distanceToSquared(c.position)
    const d = f.dot(this.mirrorDir)
    if (age < 0.32 && d > 0.996 && movement < 0.026) return
    if (age < 0.046 && d > 0.982 && movement < 7.5) return
    this.mirrorDir.copy(f)
    this.lastMirror.copy(c.position)
    this.mirrorTime = u.time.value
    m.position.copy(c.position)
    m.position.y = level * 2 - c.position.y
    f.y *= -1
    m.up.set(0, 1, 0)
    m.lookAt(f.add(m.position))
    m.fov = c.fov + 9
    m.aspect = c.aspect
    m.near = c.near
    m.far = c.far
    m.updateProjectionMatrix()
    m.updateMatrixWorld()
    u.waterMatrix.value.multiplyMatrices(m.projectionMatrix, m.matrixWorldInverse)
    u.mirror.value = 1
    this.gpu.setRenderTarget(this.reflect)
    this.gpu.render(this.scene, m)
    u.mirror.value = 0
  }
  draw() {
    const g = this.gpu,
      c = this.camera
    g.info.reset()
    this.counter++
    this.shadows()
    this.reflection()
    g.setRenderTarget(this.hdr)
    g.render(this.scene, c)
    g.setRenderTarget(this.mist)
    g.render(this.cloudPass, c)
    g.setRenderTarget(this.glowA)
    g.render(this.brightPass, c)
    const blur = this.blur.material.uniforms
    for (const r of [1.14, 3.44]) {
      g.setRenderTarget(this.glowB)
      blur.inputImage.value = this.glowA.texture
      blur.axis.value.set(r / this.glowA.width, 0)
      g.render(this.blur, c)
      g.setRenderTarget(this.glowA)
      blur.inputImage.value = this.glowB.texture
      blur.axis.value.set(0, r / this.glowA.height)
      g.render(this.blur, c)
    }
    g.setRenderTarget(null)
    g.render(this.grade, c)
  }
}
