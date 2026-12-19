import './hud.css'
import './panes.css'
import './course.css'
import { Atlas } from './atlas'
import type { Input } from './controls'
import { icon } from './icons'
import { markup, groundHints, airHints } from './interface'
import {
  closest,
  distance,
  first,
  hiddenPool,
  type Journey,
  levels,
  realms,
  sites,
  times,
  type Site,
  valleyStart,
} from './journey'
import { metres } from './scale'
import type { Layout } from './layout'
import { chambers, houseName, type Room } from './chambers'
import { angleDelta, clamp, TAU, v3 } from './math'
import type { Motion } from './motion'
import type { Painter, Quality } from './renderer'
import type { Soundscape } from './sound'
import { Trial, gates, clockText, trialStart } from './course'

type Panel = 'play' | 'map' | 'settings' | 'photo'
function el<T extends HTMLElement = HTMLElement>(id: string) {
  return document.getElementById(id) as T
}
function value(id: string, text: string) {
  const node = el(id)
  if (node.textContent !== text) node.textContent = text
}
function compass(yaw: number) {
  const canvas = el<HTMLCanvasElement>('compass'),
    g = canvas.getContext('2d')!
  const half = canvas.width * 0.5,
    unit = canvas.width / 141
  g.clearRect(0, 0, canvas.width, canvas.height)
  g.save()
  g.translate(half, 57)
  const fade = g.createLinearGradient(-half, 0, half, 0)
  fade.addColorStop(0, '#fbebc800')
  fade.addColorStop(0.23, '#fff6dfc0')
  fade.addColorStop(0.5, '#fffadd')
  fade.addColorStop(0.77, '#fff6dfc0')
  fade.addColorStop(1, '#fbebc800')
  g.strokeStyle = fade
  g.lineWidth = 1.5
  g.beginPath()
  g.moveTo(-half, 0)
  g.lineTo(half, 0)
  g.stroke()
  const angle = (yaw / TAU) * 360
  const label = ['北', '东北', '东', '东南', '南', '西南', '西', '西北']
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = '30px "STKaiti","KaiTi","Songti SC","SimSun",serif'
  const center = Math.round(angle / 5)
  for (let n = center - 14; n <= center + 14; n++) {
    const x = (n * 5 - angle) * unit
    if (n % 9 === 0) {
      const i = (((n / 9) % 8) + 8) % 8
      g.fillStyle = fade
      g.fillText(label[i], x, -25)
    }
    const len = n % 9 === 0 ? 14 : n % 3 === 0 ? 9 : 5
    g.beginPath()
    g.moveTo(x, 0)
    g.lineTo(x, len)
    g.stroke()
  }
  g.fillStyle = '#ffe5a8'
  g.beginPath()
  g.moveTo(0, 4)
  g.lineTo(7, 16)
  g.lineTo(0, 25)
  g.lineTo(-7, 16)
  g.closePath()
  g.fill()
  g.restore()
}

export class HUD {
  readonly trial = new Trial()
  private panel: Panel = 'play'
  private atlas: Atlas
  private lastYaw = -100
  private hints = 18
  private airborne = false
  private toastTime = 0
  private offTimer = 0
  private hidden = false
  private destination = v3()
  hideAvatar = false
  debug = false
  repaint = true
  get playing() {
    return this.panel === 'play'
  }
  get framing() {
    return this.panel === 'photo'
  }
  get prefs() {
    return this.journey.settings
  }
  private rooms: Room[]
  constructor(
    private root: HTMLElement,
    private painter: Painter,
    private p: Motion,
    private input: Input,
    private journey: Journey,
    private sound: Soundscape,
    plan: Layout
  ) {
    root.innerHTML = markup()
    document.addEventListener('pointerlockchange', () => {
      this.input.clear()
      if (this.playing) this.notice(document.pointerLockElement ? '已锁定视角 · L 释放鼠标' : '已释放鼠标')
    })
    this.rooms = plan.halls.flatMap((h) => chambers(h))
    this.atlas = new Atlas(el('chart'), p, journey, plan, (s) => this.pick(s), first)
    const list = el<HTMLSelectElement>('site-list')
    list.onchange = () => this.pick(journey.mapSites.find((s) => s.id === list.value)!)
    input.touch(el('touch'), el('stick'))
    input.sensitivity = this.prefs.sensitivity
    input.action = (key) => this.key(key)
    const volume = el<HTMLInputElement>('volume'),
      sense = el<HTMLInputElement>('sensitivity')
    volume.oninput = () => {
      this.prefs.volume = +volume.value / 100
      this.prefs.muted = false
      this.sync()
    }
    sense.oninput = () => {
      input.sensitivity = this.prefs.sensitivity = +sense.value / 100
      this.sync()
    }
    root.addEventListener('click', (event) => {
      const node = (event.target as Element).closest('button')
      if (!node) return
      const { pick, value, do: action } = node.dataset
      if (pick === 'sun') this.setTime(Number(value))
      if (pick === 'quality' && value && Object.hasOwn(levels, value)) {
        this.prefs.quality = value as Quality
        painter.setQuality(this.prefs.quality)
        this.repaint = true
        this.sync()
      }
      if (action) this.command(action)
      node.blur()
    })
    el('settings').addEventListener('click', (e) => {
      if (e.target === el('settings')) this.open('play')
    })
    addEventListener('resize', () => {
      this.lastYaw = -100
      if (this.panel === 'map') this.atlas.draw()
      this.repaint = true
    })
    document.addEventListener('fullscreenchange', () => this.sync())
    this.sync()
    this.open('play')
    this.tick(0)
  }
  private key(key: string) {
    if (key === 'Backquote') {
      this.debug = !this.debug
      return
    }
    if (key === 'Escape' || key === 'Backspace') {
      this.open(this.playing ? 'settings' : 'play')
      return
    }
    if (key === 'KeyM') {
      this.open(this.panel === 'map' ? 'play' : 'map')
      return
    }
    if (key === 'KeyP') {
      this.open(this.framing ? 'play' : 'photo')
      return
    }
    if (key === 'KeyV') {
      this.command('mute')
      return
    }
    if (key === 'KeyG' && (this.playing || this.panel === 'map')) {
      this.command('trial')
      return
    }
    if (key === 'KeyL' && this.playing) {
      if (document.pointerLockElement) document.exitPointerLock()
      else {
        const canvas = this.painter.canvas
        if (canvas.requestPointerLock) {
          try {
            const result = canvas.requestPointerLock()
            result?.catch(() => this.notice('无法锁定鼠标，可按住拖动环视'))
          } catch {
            this.notice('无法锁定鼠标，可按住拖动环视')
          }
        } else this.notice('此浏览器支持拖动环视')
      }
      return
    }
    if (key === 'KeyT') {
      this.command('sun')
      return
    }
    if (key === 'Digit1' || key === 'Digit2' || key === 'KeyR') {
      this.travel(key === 'Digit2' ? valleyStart : first)
      return
    }
    if (this.framing) {
      if (key === 'Enter') this.command('save')
      if (key === 'KeyH') this.command('avatar')
      return
    }
    if (!this.playing) return
    if (key === 'KeyH') {
      this.hidden = !this.hidden
      this.open('play')
      if (!this.hidden) this.hints = 8
    }
    if (key === 'Slash') this.open('settings')
  }
  private command(action: string) {
    const a = this.atlas
    switch (action) {
      case 'menu':
        this.open('settings')
        break
      case 'map':
        this.open('map')
        break
      case 'photo':
        this.open('photo')
        break
      case 'close':
        this.open('play')
        break
      case 'nearer':
        a.magnify(1.3)
        break
      case 'farther':
        a.magnify(1 / 1.3)
        break
      case 'center':
        a.center(true)
        break
      case 'fit':
        a.center()
        break
      case 'guide': {
        this.trial.cancel()
        this.journey.target = this.journey.target === a.selected ? undefined : a.selected
        this.hidden = false
        this.open('play')
        this.notice(this.journey.target ? '循金色星标前往' + a.selected.name : '已取消指引')
        break
      }
      case 'go':
        this.travel(a.selected)
        break
      case 'trial':
        this.toggleTrial()
        break
      case 'home':
        this.travel(first)
        break
      case 'sun':
        this.setTime((this.prefs.sun + 1) % times.length)
        break
      case 'mute':
        this.prefs.muted = !this.prefs.muted
        this.sync()
        if (this.playing) this.notice(this.prefs.muted ? '静音' : '声音已开启')
        break
      case 'hints':
        this.prefs.hints = !this.prefs.hints
        this.hints = 18
        this.sync()
        break
      case 'music':
        this.prefs.music = !this.prefs.music
        this.sync()
        break
      case 'fullscreen':
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
        else if (document.fullscreenEnabled)
          document.documentElement.requestFullscreen().catch(() => this.notice('当前窗口不支持全屏'))
        break
      case 'reframe':
        this.p.zoom = 1
        this.p.pitch = 0.045
        this.p.yaw = this.p.facing
        this.p.camera(0, true)
        this.repaint = true
        break
      case 'in':
      case 'out':
        this.p.zoom = clamp(this.p.zoom * (action === 'in' ? 0.81 : 1.23), 0.44, 2.64)
        break
      case 'avatar':
        this.hideAvatar = !this.hideAvatar
        this.sync()
        break
      case 'save':
        this.photograph()
        break
    }
  }
  private pick(s: Site) {
    const j = this.journey
    this.atlas.selected = s
    value('atlas-region', realms[s.region] + '  ·  ' + metres(distance(s, this.p.pos)) + ' 米')
    value('atlas-site', s.name)
    value('atlas-label', j.seen.has(s.id) ? '已游历' : j.canTravel(s) ? '可前往' : '待寻访')
    value('atlas-description', s.note)
    const btn = el<HTMLButtonElement>('travel')
    btn.disabled = !j.canTravel(s)
    btn.textContent = btn.disabled ? '尚未抵达' : '前往'
    el<HTMLSelectElement>('site-list').value = s.id
    this.root.querySelector('[data-do="guide"]')!.textContent = j.target === s ? '取消指引' : '指引'
    for (const option of el<HTMLSelectElement>('site-list').options) {
      const item = j.mapSites.find((a) => a.id === option.value)!
      option.textContent = (j.seen.has(item.id) ? '◆  ' : '◇  ') + item.name
    }
    this.atlas.draw()
  }
  private open(panel: Panel) {
    const previous = this.panel
    this.panel = panel
    if (!this.playing && document.pointerLockElement) document.exitPointerLock()
    if (!this.playing) el('notice').classList.remove('active')
    this.input.clear()
    this.input.enabled = this.playing || this.framing
    this.input.cameraOnly = this.framing
    if (!this.framing) this.hideAvatar = false
    el('play-ui').hidden = !this.playing || this.hidden
    el('atlas').hidden = panel !== 'map'
    el('settings').hidden = panel !== 'settings'
    el('photo').hidden = !this.framing
    this.repaint = true
    if (panel === 'map') {
      const count = this.journey.count
      const bonus = this.journey.seen.has(hiddenPool.id)
      const list = el<HTMLSelectElement>('site-list')
      if (bonus && list.options.length === sites.length) list.add(new Option(hiddenPool.name, hiddenPool.id))
      el('visited-bar').style.width = (count / sites.length) * 100 + '%'
      value('status-visits', '游历足迹  ' + count + ' / ' + sites.length + (bonus ? '  ·  别景 一处' : ''))
      value('storage', this.journey.canSave ? '走近景点即可解锁传送' : '当前窗口仅保留本次游历的记录')
      const running = this.trial.active
      const best = this.journey.best
      value('trial-title', running ? '结束试炼' : '逐风试炼')
      value(
        'trial-best',
        running
          ? '留在此处，自由游历'
          : best
            ? '最佳 ' + clockText(best) + ' · 再试一次'
            : '望阙台出发 · 穿越十二道风环'
      )
      this.pick(this.journey.target || closest(this.p.pos, this.journey.mapSites).nearest)
      this.atlas.center()
    }
    if (panel === 'settings' || panel === 'photo') this.sync()
    if (previous !== panel && this.playing) this.painter.canvas.focus({ preventScroll: true })
  }
  private sync() {
    const prefs = this.prefs
    for (const btn of this.root.querySelectorAll<HTMLButtonElement>('[data-pick]')) {
      const using = btn.dataset.pick === 'sun' ? prefs.sun : this.painter.quality
      btn.setAttribute('aria-pressed', String(String(using) === btn.dataset.value))
    }
    el<HTMLInputElement>('volume').value = String(prefs.volume * 100)
    el<HTMLInputElement>('sensitivity').value = String(prefs.sensitivity * 100)
    value('volume-label', Math.round(prefs.volume * 100) + '%')
    value('sensitivity-label', prefs.sensitivity.toFixed(2) + '×')
    value('music', prefs.music ? '乐曲 开' : '乐曲 关')
    value('hint-option', prefs.hints ? '按键提示 开' : '按键提示 关')
    value('photo-time', times[prefs.sun])
    value('photo-avatar', this.hideAvatar ? '显示人物' : '隐去人物')
    el('fullscreen').hidden = !document.fullscreenEnabled
    el('fullscreen').innerHTML = icon('full') + (document.fullscreenElement ? '退出全屏' : '全屏')
    this.root.querySelector('[data-do="mute"]')!.innerHTML = icon(prefs.muted ? 'mute' : 'sound')
    this.journey.save()
  }
  private setTime(k: number) {
    this.prefs.sun = k
    this.painter.setSun(k)
    if (this.playing) this.notice(times[k])
    this.repaint = true
    this.sync()
  }
  private travel(site: Site) {
    if (!this.journey.canTravel(site)) return
    this.trial.cancel()
    this.journey.target = undefined
    this.p.zoom = 1
    this.p.reset(site)
    this.open('play')
    this.toastTime = 0
    this.hints = 4.7
    if (this.journey.seen.has(site.id)) this.notice(site.name)
  }
  private toggleTrial() {
    this.toastTime = 0
    this.hidden = false
    this.open('play')
    if (this.trial.active) {
      this.trial.cancel()
      this.notice('已结束试炼')
      return
    }
    this.journey.target = undefined
    this.p.zoom = 1
    this.p.reset(trialStart, true)
    this.trial.begin()
    this.hints = 9
    this.sound.chime('turn')
    this.notice('穿过金色风环开始计时')
  }
  private raceTick(dt: number) {
    const run = this.trial
    el('trial-run').hidden = !run.active
    if (!run.active && !run.flash) return
    const event = run.advance(dt, this.p.pos, this.p.flying)
    if (event === 'pass') this.sound.chime('turn')
    if (event === 'finish') {
      el('trial-run').hidden = true
      const record = !this.journey.best || this.journey.best > run.elapsed
      if (record) {
        this.journey.best = run.elapsed
        this.journey.save()
      }
      this.sound.chime('complete')
      this.toastTime = 7
      value('toast-top', record ? '逐风试炼 · 新纪录' : '逐风试炼 · 十二环尽过')
      value('toast-name', clockText(run.elapsed))
      value('toast-foot', '最佳 ' + clockText(this.journey.best) + '  ·  G 再试')
    } else if (run.active && !this.hidden) {
      value('gate-count', run.passed + ' / ' + gates.length)
      value('trial-time', clockText(run.elapsed))
      value('trial-note', !this.p.flying ? '按 F 重新御风' : run.passed ? 'G 结束试炼' : '穿过首环起计')
    }
  }
  private photograph() {
    this.painter.draw()
    this.painter.canvas.toBlob((blob) => {
      if (!blob) {
        this.notice('图片保存失败')
        return
      }
      const a = document.createElement('a'),
        url = URL.createObjectURL(blob)
      a.href = url
      a.download =
        '御风问仙_' + this.journey.locate(this.p.pos).name + '_' + times[this.prefs.sun] + '_' + Date.now() + '.png'
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 10000)
      this.notice('已生成无界面图片')
    }, 'image/png')
  }
  notice(text: string) {
    value('notice', text)
    const n = el('notice')
    n.classList.add('active')
    clearTimeout(this.offTimer)
    this.offTimer = window.setTimeout(() => n.classList.remove('active'), 2050)
  }
  private announce(site: Site) {
    const n = this.journey.count,
      secret = site === hiddenPool,
      done = n === sites.length
    this.toastTime = 4
    value('toast-top', secret ? '偶遇别景' : done ? '十二景尽览' : '新景入册')
    value('toast-name', site.name)
    value('toast-foot', secret ? '云下莲开  ·  已记入山河图' : '游历足迹   ' + n + ' / ' + sites.length)
    this.sound.chime(done || secret ? 'complete' : 'visit')
  }
  private guidance() {
    const gate = this.trial.current
    const target = gate || this.journey.target,
      widget = el('waypoint')
    widget.hidden = !target
    if (!target) {
      value('goal', '')
      return
    }
    const p = this.p
    const d = distance(p.pos, target)
    const bearing = Math.atan2(target.x - p.pos.x, p.pos.z - target.z)
    const delta = angleDelta(bearing, p.yaw)
    const aim = delta > 0.92 ? '向右转 · ' : delta < -0.92 ? '向左转 · ' : ''
    const dy = target.y - p.pos.y - (gate ? 0.93 : 0)
    const level = Math.abs(dy) > (gate ? 3.5 : 10) ? (dy > 0 ? '　↑ ' : '　↓ ') + metres(Math.abs(dy)) + ' 米' : ''
    const name = 'name' in target ? target.name : '第 ' + (this.trial.passed + 1) + ' 环'
    value('goal', aim + name + ' · ' + metres(d) + ' 米' + level)
    const v = this.destination.set(target.x, target.y + (gate ? 0 : 3), target.z).project(this.painter.camera)
    if (gate && v.z <= 1 && Math.abs(v.x) < 0.89 && Math.abs(v.y) < 0.69 && d < 68) {
      widget.hidden = true
      return
    }
    const x = clamp(v.z > 1 ? Math.sign(delta) : v.x, -0.86, 0.86)
    const y = clamp(v.z > 1 ? 0.02 : v.y, -0.68, 0.63)
    widget.style.left = 50 + 50 * x + '%'
    widget.style.top = 50 - 50 * y + '%'
    widget.querySelector('span')!.textContent = name
  }
  tick(dt: number) {
    const p = this.p
    const a = this.journey.locate(p.pos)
    const here = this.rooms.find((r) => {
      if (p.pos.y < r.floor - 0.185 || p.pos.y >= r.roof.y + r.h.h * 0.235) return false
      const cross = Math.abs(Math.sin(r.h.yaw)) > 0.5
      return (
        Math.abs(p.pos.x - r.h.x) < (cross ? r.b : r.a) + 0.38 &&
        Math.abs(p.pos.z - r.h.z) < (cross ? r.a : r.b) + 0.38
      )
    })
    value('realm', realms[a.region])
    value('place', here ? houseName(here.h) + (here.stair ? ' · ' + '一二三四五六'[here.i] + '层' : '') : a.name)
    if (a.arrived) {
      const guided = this.journey.target === a.arrived
      if (this.journey.visit(a.arrived) && !this.trial.active) this.announce(a.arrived)
      else if (guided) this.notice('已抵达' + a.arrived.name)
    }
    if (p.events.includes('edge')) this.notice('前方风势过强，请转身')
    this.raceTick(dt)
    this.toastTime = Math.max(0, this.toastTime - dt)
    el('toast').classList.toggle('active', this.toastTime > 0)
    if (this.hidden) return
    if (Math.abs(p.yaw - this.lastYaw) > 0.0025) {
      compass(p.yaw)
      this.lastYaw = p.yaw
    }
    this.guidance()
    if (this.airborne !== p.flying) {
      this.airborne = p.flying
      this.hints = this.airborne ? 10 : 5
      el('hints').innerHTML = this.airborne ? airHints : groundHints
      el('flight').classList.toggle('active', p.flying)
      this.root.querySelector('[data-key="Space"]')!.innerHTML = p.flying ? icon('up') : '跃'
      this.root.querySelector('[data-key="KeyF"]')!.textContent = p.flying ? '落' : '飞'
      el('touch').classList.toggle('in-air', p.flying)
    }
    if (p.flying) {
      value(
        'mode',
        p.mode === 'landing'
          ? '着陆中'
          : p.speed > 26
            ? '疾风'
            : p.speed < 0.2 && Math.abs(p.vel.y) < 0.2
              ? '悬停'
              : '御风'
      )
      value('altitude', '离地 ' + metres(p.pos.y - p.floor) + ' 米')
    }
    this.hints = Math.max(0, this.hints - dt)
    el('hints').classList.toggle('active', this.hints > 0 && this.prefs.hints)
  }
}
