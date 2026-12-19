import { clamp } from './math'
import { emptyControls, type Motion } from './motion'

export class Input {
  private held = new Set<string>()
  private events = new Set<string>()
  private drag = false
  private pointer = -1
  private stickX = 0
  private stickZ = 0
  private gamepadButtons = new Set<number>()
  private lastX = 0
  private lastY = 0
  enabled = true
  cameraOnly = false
  sensitivity = 1
  action: (key: string) => void = () => {}
  constructor(
    el: HTMLCanvasElement,
    private motion: Motion
  ) {
    addEventListener('keydown', (e) => {
      if (e.ctrlKey) return
      if (e.metaKey || e.altKey) return
      if (this.enabled && (e.code === 'Space' || e.code.startsWith('Arrow') || e.code === 'Tab')) e.preventDefault()
      if (e.repeat) return
      if (this.enabled) {
        this.held.add(e.code)
        this.events.add(e.code)
      }
      this.action(e.code)
    })
    addEventListener('keyup', (e) => {
      this.held.delete(e.code)
    })
    addEventListener('blur', () => this.clear())
    document.addEventListener('visibilitychange', () => this.clear())
    el.addEventListener('contextmenu', (e) => e.preventDefault())
    el.addEventListener('pointerdown', (e) => {
      if (!this.enabled || this.drag) return
      this.pointer = e.pointerId
      this.drag = true
      el.setPointerCapture(e.pointerId)
      this.lastX = e.clientX
      this.lastY = e.clientY
      el.focus({ preventScroll: true })
    })
    el.addEventListener('pointermove', (e) => {
      if (!this.enabled) return
      const lock = document.pointerLockElement === el
      if (!lock && (!this.drag || this.pointer !== e.pointerId)) return
      const x = lock ? e.movementX : e.clientX - this.lastX,
        y = lock ? e.movementY : e.clientY - this.lastY
      this.lastX = e.clientX
      this.lastY = e.clientY
      this.turn(x, y)
    })
    const release = (e: PointerEvent) => {
      if (this.pointer === e.pointerId) this.drag = false
    }
    el.addEventListener('pointerup', release)
    el.addEventListener('lostpointercapture', release)
    el.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault()
        if (this.enabled) motion.zoom = clamp(motion.zoom * Math.exp(e.deltaY * 0.00064), 0.6, 1.78)
      },
      { passive: false }
    )
  }
  turn(x: number, y: number) {
    const scale = this.sensitivity * 0.0038
    this.motion.turn(x * scale, y * scale)
  }
  clear() {
    this.held.clear()
    this.events.clear()
    this.drag = false
    this.stickX = this.stickZ = 0
  }
  touch(buttons: HTMLElement, stick: HTMLElement) {
    const knob = stick.querySelector('i')!
    for (const btn of buttons.querySelectorAll<HTMLElement>('[data-key]')) {
      const code = btn.dataset.key!
      btn.addEventListener('pointerdown', (e) => {
        if (!this.enabled) return
        e.preventDefault()
        btn.setPointerCapture(e.pointerId)
        this.held.add(code)
        this.events.add(code)
        btn.classList.add('pressed')
      })
      btn.addEventListener('lostpointercapture', () => {
        this.held.delete(code)
        btn.classList.remove('pressed')
      })
    }
    let drag = -1
    const move = (e: PointerEvent) => {
      if (drag !== e.pointerId || !this.enabled) return
      const r = stick.getBoundingClientRect()
      const x = e.clientX - r.x - r.width / 2,
        y = e.clientY - r.y - r.height / 2
      const d = Math.max(r.width * 0.35, Math.hypot(x, y))
      this.stickX = x / d
      this.stickZ = -y / d
      knob.style.transform = 'translate(' + (x / d) * r.width * 0.35 + 'px,' + (y / d) * r.width * 0.35 + 'px)'
    }
    stick.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return
      e.preventDefault()
      stick.setPointerCapture(e.pointerId)
      drag = e.pointerId
      move(e)
    })
    stick.addEventListener('pointermove', move)
    stick.addEventListener('lostpointercapture', () => {
      drag = -1
      this.stickX = this.stickZ = 0
      knob.style.transform = ''
    })
  }
  private pad() {
    const pads = navigator.getGamepads?.()
    if (!pads) return
    for (const pad of pads)
      if (pad && pad.connected && pad.mapping === 'standard') {
        const b = pad.buttons
        for (const [n, k] of [
          [9, 'Escape'],
          [8, 'KeyM'],
          [3, 'KeyP'],
          [1, 'Backspace'],
          [12, 'KeyG'],
        ] as const) {
          if (b[n]?.pressed && !this.gamepadButtons.has(n)) this.action(k)
        }
        const fly = b[2]?.pressed && !this.gamepadButtons.has(2)
        const jump = b[0]?.pressed && !this.gamepadButtons.has(0)
        this.gamepadButtons.clear()
        for (let i = 0; i < b.length; i++) if (b[i].pressed) this.gamepadButtons.add(i)
        const axis = (n: number) => {
          const a = pad.axes[n] || 0
          return Math.sign(a) * clamp((Math.abs(a) - 0.16) / 0.84)
        }
        return {
          x: axis(0),
          z: -axis(1),
          orbit: axis(2),
          tilt: axis(3),
          fly,
          jump,
          fast: b[7]?.pressed || b[10]?.pressed,
          lift: Math.max(b[0]?.value ?? 0, b[5]?.value ?? 0) - (b[4]?.value ?? 0),
        }
      }
  }
  read() {
    const pressed = (key: string) => Number(this.held.has(key))
    const c = emptyControls()
    const pad = this.pad()
    if (this.enabled) {
      c.x = pressed('KeyD') - pressed('KeyA') || this.stickX
      c.z = pressed('KeyW') - pressed('KeyS') || this.stickZ
      c.lift = Math.max(pressed('Space'), pressed('KeyE')) - Math.max(pressed('KeyQ'), pressed('KeyC'))
      c.fast = this.held.has('ShiftLeft') || this.held.has('ShiftRight')
      c.slow = this.held.has('KeyX')
      c.jump = this.events.has('Space')
      c.fly = this.events.has('KeyF')
      c.orbit = pressed('ArrowRight') - pressed('ArrowLeft')
      c.tilt = pressed('ArrowDown') - pressed('ArrowUp')
      if (pad && this.enabled) {
        c.x ||= pad.x
        c.z ||= pad.z
        c.lift ||= pad.lift
        c.fly ||= pad.fly
        c.jump ||= pad.jump
        c.fast ||= pad.fast
        c.orbit ||= pad.orbit * this.sensitivity
        c.tilt ||= pad.tilt * this.sensitivity
      }
      if (this.cameraOnly) {
        const v = emptyControls()
        v.orbit = c.orbit
        v.tilt = c.tilt
        this.events.clear()
        return v
      }
    }
    this.events.clear()
    return c
  }
}
