import './style.css'
import { Painter, type Quality } from './renderer'
import { Earth } from './earth'
import { Space } from './space'
import { layout } from './layout'
import { foundation } from './stone'
import { buildCity } from './city'
import { Motion } from './motion'
import { Input } from './controls'
import { VALLEY } from './land'
import { Hero } from './hero'
import { Water } from './water'
import { geology } from './geology'
import { trees } from './trees'
import { bamboo } from './bamboo'
import { meadow } from './meadow'
import { Wind } from './wind'
import { Journey } from './journey'
import { Soundscape } from './sound'
import { HUD } from './hud'
import { sanctum } from './sanctum'
import { pennants } from './pennants'
import { cranes } from './cranes'
import { motes } from './motes'
import { lakeside } from './jetty'
import { understory } from './understory'
import { lampVolume } from './lanterns'
import { grotto } from './grotto'
import { trialScene } from './trialScene'
import { furnishing } from './interiors'
import { ceremonial } from './palace'
import { shelterMap } from './shelter'
import { banks } from './banks'

const canvas = document.querySelector<HTMLCanvasElement>('#world')!
const hud = document.querySelector<HTMLElement>('#hud')!
const intro = document.getElementById('intro')!
const statusLine = document.getElementById('status')!
const params = new URLSearchParams(location.search)
async function progress(percent: number, note: string) {
  document.getElementById('progress')!.style.width = percent + '%'
  statusLine.textContent = note
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
}
async function main() {
  await progress(9, '绘山川')
  const journal = new Journey()
  const quality = params.get('q') as Quality
  const painter = new Painter(
    canvas,
    ['low', 'balanced', 'high', 'ultra'].includes(quality) ? quality : journal.settings.quality
  )
  if (import.meta.env.DEV) performance.mark('palette')
  painter.setSun(journal.settings.sun)
  const ready = painter.prepare()
  const space = new Space()
  const plan = layout(space)
  if (import.meta.env.DEV) performance.mark('layout')
  await progress(30, '叠远岫')
  const land = new Earth(space.land, painter)
  await progress(51, '起楼台')
  const stone = foundation(painter, plan)
  if (import.meta.env.DEV) performance.mark('foundations')
  const city = buildCity(painter, plan, space)
  if (import.meta.env.DEV) performance.mark('halls')
  const observatory = sanctum(painter, plan, space)
  await progress(57, '铺纸研墨')
  const furniture = furnishing(painter, plan, space)
  const podium = ceremonial(painter, space)
  const banners = pennants(painter, space)
  const ferry = lakeside(painter, plan, space)
  const lily = grotto(painter, space)
  painter.shared.lampField.value = lampVolume(painter.scene)
  await progress(64, '刻石成峰')
  const rocks = geology(painter, space, plan)
  if (import.meta.env.DEV) performance.mark('rocks')
  const forest = trees(painter, space, plan, rocks.outcrops)
  painter.shared.shelter.value = shelterMap(space, plan)
  const grove = bamboo(painter, space, plan)
  const thickets = understory(painter, space, plan)
  const wildflowers = banks(painter, space, plan)
  const pasture = meadow(painter, space, plan)
  const water = new Water(painter, space.land)
  if (import.meta.env.DEV) performance.mark('water')
  const flocks = cranes(painter, space)
  const pollen = motes(painter, space, forest.flowers)
  const player = new Motion(space)
  const avatar = new Hero(painter)
  const wind = new Wind(painter, avatar)
  const input = new Input(canvas, player)
  const sound = new Soundscape(journal.settings)
  if (params.get('view') === 'valley') player.reset(VALLEY)
  const ui = new HUD(hud, painter, player, input, journal, sound, plan)
  const windCourse = trialScene(painter, ui.trial)
  ui.debug = params.has('debug')
  if (params.has('clean')) hud.style.display = 'none'
  const debugText = document.createElement('div')
  debugText.className = 'debug'
  hud.append(debugText)
  let elapsed = 0,
    last = performance.now(),
    fps = 60,
    frames = 0
  const render = (dt = 0) => {
    painter.follow(player, elapsed)
    land.update(player.eye, painter.config.lod)
    stone.update(player.eye, painter.config.lod)
    city(player.eye, painter.config.lod)
    podium(player.eye, painter.config.lod)
    furniture(player.eye, painter.config.lod)
    observatory(elapsed)
    lily(elapsed)
    banners.update(player.eye, painter.config.lod)
    flocks(elapsed)
    ferry(elapsed)
    pollen()
    rocks.stone.update(player.eye, painter.config.lod)
    forest.scatter.update(player.eye, painter.config.lod)
    grove.update(player.eye, painter.config.lod)
    thickets.update(player.eye, painter.config.lod)
    wildflowers.update(player.eye, painter.config.lod)
    pasture.update(player.eye, painter.config.lod)
    avatar.animate(player, elapsed, dt)
    avatar.root.visible = !ui.hideAvatar
    if (ui.hideAvatar) wind.hide()
    else wind.update(player, elapsed)
    water.update(player, elapsed)
    windCourse(ui.framing)
    painter.draw()
  }
  addEventListener('resize', () => painter.resize())
  if (import.meta.env.DEV) {
    Object.assign(window, {
      wind: {
        painter,
        player,
        space,
        plan,
        input,
        render,
        ui,
        sound,
        journal,
        get fps() {
          return fps
        },
        get frames() {
          return frames
        },
      },
    })
  }
  await progress(78, '聚云海')
  await Promise.all([ready, painter.prepareScene()])
  await progress(94, '点天灯')
  render()
  if (import.meta.env.DEV) performance.mark('first draw')
  await progress(100, '御风而行')
  function frame(now: number) {
    const delta = Math.max(0.0001, (now - last) / 1000)
    const dt = Math.min(0.067, delta)
    last = now
    frames++
    fps = fps * 0.955 + 0.045 / delta
    const controls = input.read()
    if (ui.playing) {
      elapsed += dt
      player.tick(dt, controls)
    } else {
      player.events.length = 0
      if (ui.framing) {
        player.turn(controls.orbit * dt * 1.7, controls.tilt * dt * 1.24)
        player.camera(dt)
      }
    }
    if (ui.playing || ui.framing || ui.repaint) render(ui.playing ? dt : 0)
    ui.repaint = false
    if (ui.playing) ui.tick(dt)
    sound.update(player)
    if (ui.debug)
      debugText.textContent = [
        Math.round(fps) +
          ' FPS    ' +
          painter.stats.calls +
          ' draws    ' +
          Math.round(painter.stats.triangles / 1000) +
          'K faces',
        player.mode +
          ' ' +
          player.pos
            .toArray()
            .map((k) => k.toFixed(1))
            .join('   '),
      ].join('\n')
    else debugText.textContent = ''
    requestAnimationFrame(frame)
  }
  intro.classList.add('done')
  canvas.dataset.ready = '1'
  last = performance.now()
  requestAnimationFrame(frame)
}
main().catch((err) => {
  console.error(err)
  statusLine.textContent = '启动失败，请确认已启用 WebGL 2 与硬件加速。' + err.message
})
