import { clamp, dist, rng, smooth } from './math'
import type { Motion } from './motion'
import type { Preferences } from './journey'

type Band = { gain: GainNode; filter: BiquadFilterNode; pan: StereoPannerNode }
const score = [
  [0, 7],
  [1, 12],
  [2.5, 14],
  [3, 16],
  [5.5, 9],
  [7, 7],
  [11, 2],
  [12, 4],
  [13.5, 7],
  [15, 9],
  [17, 4],
  [24, 0],
  [25, 7],
  [26, 12],
  [28, 9],
  [29.5, 7],
  [32, 4],
  [36, 2],
  [39, -3],
  [40, 2],
  [41, 7],
  [43, 0],
  [50, 7],
  [51, 9],
  [52, 14],
  [55, 12],
  [57, 7],
  [60, 4],
  [61, 2],
  [63, 0],
  [68, -5],
  [69, 0],
  [71, 7],
] as const

// All sounds come from filtered noise, synthetic resonators or plucked strings.
// No network access, decoding or playback before a user gesture.
export class Soundscape {
  private ctx?: AudioContext
  private master!: GainNode
  private room!: GainNode
  private music!: GainNode
  private noise!: AudioBuffer
  private air!: Band
  private current!: Band
  private spray!: Band
  private strings = new Map<number, AudioBuffer>()
  private measure = 0
  private nextNote = 0
  private birds = 0
  private random = rng(5137)
  private unsupported = false
  constructor(private prefs: Preferences) {
    const unlock = () => {
      if (!this.unsupported && !this.prefs.muted) {
        try {
          if (!this.ctx) this.start()
          if (this.ctx?.state === 'suspended') this.ctx.resume().catch(() => {})
        } catch {
          this.unsupported = true
        }
      }
    }
    addEventListener('pointerdown', unlock, { capture: true })
    addEventListener('keydown', unlock, { capture: true })
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return
      if (document.hidden) this.ctx.suspend().catch(() => {})
      else this.ctx.resume().catch(() => {})
    })
  }
  get ready() {
    return this.ctx?.state === 'running'
  }
  private start() {
    const c = (this.ctx = new AudioContext())
    const master = (this.master = c.createGain())
    master.gain.value = 0.001
    const limiter = c.createDynamicsCompressor()
    limiter.threshold.value = -13
    limiter.ratio.value = 5
    limiter.attack.value = 0.01
    master.connect(limiter).connect(c.destination)
    this.music = c.createGain()
    this.music.connect(master)
    // Stereo early reflections decay into the mountain echo.
    const impulse = c.createBuffer(2, Math.floor(c.sampleRate * 1.86), c.sampleRate)
    for (let a = 0; a < 2; a++) {
      const grain = impulse.getChannelData(a)
      for (let i = 0; i < grain.length; i++)
        grain[i] = this.random(-1, 1) * (1 - i / grain.length) ** 3.1 * smooth(0.014, 0.05, i / c.sampleRate)
    }
    const space = c.createConvolver()
    space.buffer = impulse
    this.room = c.createGain()
    this.room.gain.value = 0.31
    this.room.connect(space).connect(master)
    this.music.connect(this.room)
    this.noise = c.createBuffer(1, Math.floor(c.sampleRate * 3.2), c.sampleRate)
    const data = this.noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = this.random(-1, 1)
    const band = (hz: number, q: number): Band => {
      const src = c.createBufferSource()
      src.buffer = this.noise
      src.loop = true
      const filter = c.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.value = hz
      filter.Q.value = q
      const gain = c.createGain(),
        pan = c.createStereoPanner()
      gain.gain.value = 0
      src.connect(filter).connect(gain).connect(pan).connect(master)
      src.start(0, this.random(0, 3))
      return { gain, filter, pan }
    }
    this.air = band(264, 0.78)
    this.current = band(581, 0.49)
    this.spray = band(3615, 0.88)
    this.measure = c.currentTime + 0.66
    this.birds = this.measure + 4.5
  }
  private tone(hz: number, to: number, amplitude: number, life: number, delay = 0, attack = 0.012, pan = 0) {
    const c = this.ctx
    if (!c || this.prefs.muted) return
    const osc = c.createOscillator(),
      gain = c.createGain(),
      stereo = c.createStereoPanner()
    const t = c.currentTime + delay
    stereo.pan.value = pan
    osc.frequency.setValueAtTime(hz, t)
    osc.frequency.exponentialRampToValueAtTime(to, t + life * 0.69)
    gain.gain.setValueAtTime(0.00001, t)
    gain.gain.exponentialRampToValueAtTime(amplitude, t + attack)
    gain.gain.exponentialRampToValueAtTime(0.00001, t + life)
    osc.connect(gain).connect(stereo)
    stereo.connect(this.master)
    stereo.connect(this.room)
    osc.start(t)
    osc.stop(t + life + 0.01)
  }
  private burst(from: number, to: number, amplitude: number, life: number, attack = 0.008) {
    const c = this.ctx
    if (!c || this.prefs.muted) return
    const src = c.createBufferSource(),
      filter = c.createBiquadFilter(),
      gain = c.createGain()
    src.buffer = this.noise
    const t = c.currentTime
    filter.type = 'bandpass'
    filter.Q.value = 1.2
    filter.frequency.setValueAtTime(from, t)
    filter.frequency.exponentialRampToValueAtTime(to, t + life * 0.87)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(amplitude, t + attack)
    gain.gain.exponentialRampToValueAtTime(0.00001, t + life)
    src.connect(filter).connect(gain)
    gain.connect(this.master)
    gain.connect(this.room)
    src.start(t, this.random(0, 1))
    src.stop(t + life + 0.01)
  }
  private string(n: number, volume: number, when: number) {
    const c = this.ctx!
    if (!this.strings.has(n)) {
      // Fractional-delay Karplus–Strong loop with frequency-dependent damping.
      const freq = 196 * 2 ** (n / 12)
      const period = c.sampleRate / freq - 0.5,
        whole = Math.floor(period),
        fraction = period - whole
      const buffer = c.createBuffer(1, Math.floor(c.sampleRate * 3.9), c.sampleRate)
      const d = buffer.getChannelData(0)
      for (let i = 0; i <= whole + 2; i++) d[i] = this.random(-0.65, 0.65) + 0.35 * Math.sin((i * 6.283) / period)
      let dc = 0
      for (let i = whole + 3; i < d.length; i++) {
        const k = i - whole
        const input = 0.4976 * ((1 - fraction) * d[k] + d[k - 1] + fraction * d[k - 2])
        dc += 0.00026 * (input - dc)
        d[i] = input - dc
      }
      this.strings.set(n, buffer)
    }
    const src = c.createBufferSource()
    src.buffer = this.strings.get(n)!
    const gain = c.createGain(),
      stereo = c.createStereoPanner()
    stereo.pan.value = this.random(-0.36, 0.36)
    gain.gain.value = 0
    gain.gain.setValueAtTime(0, when)
    gain.gain.linearRampToValueAtTime(volume, when + 0.009)
    gain.gain.exponentialRampToValueAtTime(0.0002, when + 3.86)
    src.connect(gain).connect(stereo).connect(this.music)
    src.start(when)
  }
  chime(kind: 'visit' | 'turn' | 'complete' = 'visit') {
    if (!this.ready) return
    const steps =
      kind === 'turn' ? [784, 1175] : kind === 'complete' ? [392, 587, 784, 988, 1175, 1568] : [587, 784, 1175]
    steps.forEach((hz, i) => {
      this.tone(hz, hz * 0.999, 0.044, 1.64, 0.144 * i)
      this.tone(hz * 2.02, hz * 2.015, 0.009, 0.6, 0.144 * i)
    })
  }
  update(p: Motion) {
    const c = this.ctx
    if (!c || !this.ready || this.unsupported) return
    const time = c.currentTime
    const pref = this.prefs
    this.master.gain.setTargetAtTime(pref.muted ? 0 : pref.volume ** 1.6 * 1.18, time, 0.054)
    this.music.gain.setTargetAtTime(pref.music ? 1 : 0, time, 0.18)
    const { x, y, z } = p.pos,
      fast = clamp((p.speed + Math.abs(p.vel.y) * 0.66) / 43)
    const high = smooth(12, 170, y)
    const valleyFalls = Math.hypot(x - 231, z - 45, Math.max(0, y - 80))
    const highFalls = Math.hypot(Math.abs(x) - 18, z + 32, Math.max(0, y - 117))
    const river = x > 125 && z > 110 ? Math.abs(dist(x - 207, (z - 139) * 0.22) - 14) : 110
    const proximity = Math.min(valleyFalls, highFalls * 1.66)
    const water = (1 - smooth(1, 108, proximity)) ** 2
    const stream = (1 - smooth(6, 41, river)) * (1 - smooth(7, 19, y))
    const dx = valleyFalls < highFalls * 1.66 ? 231 - x : Math.sign(x) * 18 - x
    const dz = valleyFalls < highFalls * 1.66 ? 45 - z : -32 - z
    const side = (dx * Math.cos(p.yaw) + dz * Math.sin(p.yaw)) / Math.max(16, dist(dx, dz))
    this.current.pan.pan.setTargetAtTime(side * 0.65, time, 0.24)
    this.air.pan.pan.setTargetAtTime(0.18 * Math.sin(time * 0.43) - p.banking * 0.63, time, 0.21)
    this.air.gain.gain.setTargetAtTime(
      0.065 + 0.062 * high + 0.21 * fast + 0.016 * Math.sin(time * 0.65),
      time,
      0.19
    )
    this.air.filter.frequency.setTargetAtTime(156 + 63 * high + 68 * Math.sin(time * 0.28) + 440 * fast, time, 0.27)
    this.current.gain.gain.setTargetAtTime(0.014 + 0.315 * water + 0.062 * stream, time, 0.25)
    this.spray.gain.gain.setTargetAtTime(0.003 + 0.043 * water + 0.018 * stream, time, 0.27)
    if (pref.muted) return
    if (time >= this.measure + score[this.nextNote][0] * 0.56 - 0.1) {
      const [beat, n] = score[this.nextNote]
      if (pref.music && time - this.measure - beat * 0.56 < 0.6) {
        const when = Math.max(time, this.measure + beat * 0.56)
        this.string(n, this.random(0.128, 0.228), when)
        if (this.nextNote % 6 === 0) this.string(n - 12, 0.125, when + 0.048)
      }
      if (++this.nextNote === score.length) {
        this.nextNote = 0
        this.measure = time + this.random(7, 15)
      }
    }
    if (time > this.birds && y < 128 && pref.sun !== 3) {
      const pan = this.random(-0.8, 0.8),
        pitch = this.random(1720, 2530)
      this.tone(pitch * 0.8, pitch * 1.22, 0.013, 0.29, 0, 0.035, pan)
      this.tone(pitch * 1.13, pitch, 0.012, 0.16, 0.21, 0.024, pan)
      if (this.random() > 0.44) this.tone(pitch, pitch * 1.18, 0.008, 0.28, 0.49, 0.036, pan)
      this.birds = time + this.random(6, 18)
    }
    for (const event of p.events) {
      switch (event) {
        case 'takeoff':
          this.burst(145, 1700, 0.36, 1.1, 0.14)
          this.tone(293.7, 587.4, 0.033, 0.85, 0, 0.12)
          this.tone(587.4, 880, 0.016, 1.4, 0.1, 0.16)
          break
        case 'dash':
          this.burst(170, 1480, 0.34, 1.25, 0.22)
          break
        case 'jump':
          this.burst(189, 620, 0.19, 0.42)
          break
        case 'step':
        case 'land': {
          const heavy = event === 'land'
          const v = (heavy ? 1.55 : 0.68 + p.runBlend * 0.38) * this.random(0.87, 1.16)
          const pace = this.random(0.91, 1.08)
          if (p.surface === 'water') {
            this.burst(2700, 430, 0.13 * v, 0.43)
            this.tone(584 * pace, 800 * pace, 0.033 * v, 0.13, 0.07)
          } else {
            const wood = p.surface === 'wood',
              grass = p.surface === 'grass'
            this.burst(wood ? 470 : grass ? 1690 : 1040, 171, (grass ? 0.09 : 0.16) * v, grass ? 0.27 : 0.19)
            this.tone(
              (wood ? 212 : 135) * pace,
              wood ? 131 : 75,
              (grass ? 0.014 : wood ? 0.062 : 0.043) * v,
              0.15,
              0,
              0.004
            )
          }
          break
        }
      }
    }
  }
}
