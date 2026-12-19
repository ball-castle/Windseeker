import { chromium } from 'playwright-core'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const folder = 'artifacts/' + (process.argv[2] || 'ride')
await mkdir(folder, { recursive: true })
const browser = await chromium.launch({
  channel: process.env.CHANNEL || 'chrome',
  headless: true,
  args: [
    '--enable-gpu',
    '--ignore-gpu-blocklist',
    '--disable-background-timer-throttling',
    '--disable-backgrounding-occluded-windows',
  ],
})
const report = { errors: [], results: [], performance: [] }
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 860 }, locale: 'zh-CN' })
  page.on('console', (m) => {
    if (m.type() === 'error') report.errors.push(m.text().slice(0, 1300))
    if (m.type() !== 'debug') console.log(m.text().slice(0, 1800))
  })
  page.on('pageerror', (err) => report.errors.push(err.message))
  await page.goto('http://127.0.0.1:5173/?q=' + (process.env.Q || 'high'))
  await page.waitForSelector('canvas[data-ready="1"]', { timeout: 45000 })
  await page.waitForTimeout(1120)
  const tap = (key) => page.keyboard.press(key, { delay: 60 })
  const down = (key) => page.keyboard.down(key)
  const up = (key) => page.keyboard.up(key)
  const wait = async (fn) =>
    page.waitForFunction(fn, null, { timeout: 19000 }).catch(async (error) => {
      await shot('failure')
      throw error
    })
  const data = async () =>
    page.evaluate(() => {
      const w = window.wind,
        p = w.player
      return {
        x: +p.pos.x.toFixed(3),
        y: +p.pos.y.toFixed(3),
        z: +p.pos.z.toFixed(3),
        yaw: p.yaw,
        mode: p.mode,
        speed: p.speed,
        vertical: p.vel.y,
        ground: p.floor,
        fps: w.fps,
        feet: p.surface,
      }
    })
  const shot = async (label) => {
    const current = await data()
    console.log(label, JSON.stringify(current))
    report.results.push({ label, ...current })
    await page.screenshot({ path: folder + '/' + label + '.jpg', quality: 94 })
    return current
  }
  let s = await shot('start')
  await down('w')
  await wait(() => window.wind.player.pos.z < 26)
  s = await shot('walk')
  assert.ok(s.speed > 2)
  await down('Shift')
  await wait(() => window.wind.player.pos.z <= 12)
  s = await shot('run')
  await up('Shift')
  await up('w')
  assert.ok(s.speed > 6)
  await tap('Space')
  await wait(() => window.wind.player.pos.y - window.wind.player.floor > 1)
  s = await shot('jump')
  await wait(() => window.wind.player.mode === 'ground')
  await tap('f')
  await down('Space')
  await wait(() => window.wind.player.pos.y > 127)
  await up('Space')
  await page.waitForTimeout(1050)
  const hover = await shot('hover')
  assert.ok(Math.abs(hover.vertical) < 0.1)
  await down('ArrowRight')
  await wait(() => window.wind.player.yaw > 0.88)
  await up('ArrowRight')
  await page.waitForTimeout(360)
  s = await shot('turn')
  assert.ok(Math.abs(s.y - hover.y) < 0.11)
  await down('Shift')
  await down('w')
  await wait(() => window.wind.player.speed > 36)
  s = await shot('wind')
  await up('w')
  await up('Shift')
  await page.waitForTimeout(1050)
  await tap('f')
  await wait(() => window.wind.player.mode === 'ground')
  s = await shot('landed')
  assert.ok(Math.abs(s.y - s.ground) < 0.03)
  await down('d')
  await page.waitForTimeout(920)
  await up('d')
  const end = await shot('resume')
  assert.ok(Math.hypot(s.x - end.x, s.z - end.z) > 0.8)
  await tap('1')
  await page.waitForTimeout(720)
  await page.mouse.move(128, 413)
  await page.mouse.down()
  await page.mouse.move(957, 390, { steps: 25 })
  await page.mouse.up()
  await page.waitForTimeout(320)
  await shot('front')
  await tap('2')
  await page.waitForTimeout(920)
  await shot('valley')
  assert.deepEqual(report.errors, [])
  report.pass = true
} finally {
  await writeFile(folder + '/ride.json', JSON.stringify(report, null, 2))
  await browser.close()
}
