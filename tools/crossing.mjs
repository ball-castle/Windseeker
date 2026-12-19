import { chromium } from 'playwright-core'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const output = 'artifacts/' + (process.argv[2] || 'crossing')
await mkdir(output, { recursive: true })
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
const report = { pass: false, errors: [], moments: [] }
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 790 }, locale: 'zh-CN' })
  page.on('pageerror', (e) => report.errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') report.errors.push(m.text().slice(0, 700))
  })
  await page.goto('http://127.0.0.1:5173/?q=' + (process.env.Q || 'high'))
  await page.waitForSelector('#world[data-ready="1"]', { timeout: 65000 })
  const smallWait = (n) => page.waitForTimeout(n)
  const pos = () =>
    page.evaluate(() => {
      const s = wind.player
      return {
        x: s.pos.x,
        y: s.pos.y,
        z: s.pos.z,
        yaw: s.yaw,
        pitch: s.pitch,
        mode: s.mode,
        floor: s.floor,
        horizontal: s.speed,
        vertical: s.vel.y,
        height: s.pos.y - s.floor,
        frame: wind.frames,
        fps: Math.round(wind.fps),
        place: document.getElementById('place').textContent,
      }
    })
  const capture = async (label) => {
    const p = await pos()
    report.moments.push({ label, ...p })
    console.log(label, p.mode, p.x.toFixed(2), p.y.toFixed(2), p.z.toFixed(2), p.fps + 'fps')
    await page.screenshot({ path: output + '/' + label + '.jpg', quality: 93 })
  }
  const wait = (test, vars) =>
    page.waitForFunction(test, vars, { timeout: 24000 }).catch(async (e) => {
      await capture('timeout')
      throw e
    })
  const up = (k) => page.keyboard.up(k),
    down = (k) => page.keyboard.down(k)
  const face = async (x, z, pitch) => {
    const q = await pos()
    const a = Math.atan2(x - q.x, q.z - z) - q.yaw
    const dx = Math.atan2(Math.sin(a), Math.cos(a)) / 0.0038
    const dy = (pitch - q.pitch) / 0.0038
    const u = dx < 0 ? 1170 : 140
    await page.mouse.move(u, 360)
    await page.mouse.down()
    await page.mouse.move(u + dx, 360 + dy, { steps: Math.max(1, Math.ceil(Math.abs(dx) / 46)) })
    await page.mouse.up()
  }
  const gap = (p, x, z) => Math.hypot(p.x - x, p.z - z)
  const halt = () => wait(() => wind.player.speed < 0.11 && Math.abs(wind.player.vel.y) < 0.08)
  const approach = async (x, z, stop) => {
    await face(x, z, 0.33)
    await down('w')
    if (stop > 18) await down('Shift')
    else if (stop < 4) await down('x')
    await wait(([x, z, stop]) => Math.hypot(wind.player.pos.x - x, wind.player.pos.z - z) < stop, [x, z, stop])
    await up('w')
    await up('Shift')
    await up('x')
    await halt()
  }
  const fly = async (label, x, z, y, travelYaw) => {
    await page.keyboard.press('f')
    await down('Shift')
    await down('Space')
    await wait(() => wind.player.flying)
    await face(x, z, 0.28)
    await wait(() => wind.player.pos.y > 162)
    await up('Space')
    await up('Shift')
    await halt()
    await capture(label + '-ascent')
    await down('Shift')
    await down('w')
    await wait(([x, z]) => Math.hypot(wind.player.pos.x - x, wind.player.pos.z - z) < 146, [x, z])
    await capture(label + '-flight')
    await wait(([x, z]) => Math.hypot(wind.player.pos.x - x, wind.player.pos.z - z) < 40, [x, z])
    await up('w')
    await up('Shift')
    await halt()
    if (gap(await pos(), x, z) > 9) await approach(x, z, 8)
    if (gap(await pos(), x, z) > 2.5) await approach(x, z, 1.95)
    assert.ok(gap(await pos(), x, z) < 3.25)
    await face(x + Math.sin(travelYaw) * 120, z - 120 * Math.cos(travelYaw), 0.56)
    await smallWait(330)
    await capture(label + '-overlook')
    await page.keyboard.press('f')
    await wait(() => wind.player.mode === 'landing')
    await wait((y) => wind.player.pos.y - y < 32, y)
    await capture(label + '-descent')
    await wait(() => wind.player.mode === 'ground')
    await face(x + Math.sin(travelYaw) * 120, z - 120 * Math.cos(travelYaw), label === 'valley' ? -0.08 : 0)
    const landed = await pos()
    assert.ok(Math.abs(landed.y - y) < 0.1, JSON.stringify(landed))
    await capture(label + '-arrive')
    await down('d')
    await smallWait(440)
    await up('d')
    await halt()
    const walked = await pos()
    assert.ok(gap(walked, landed.x, landed.z) > 0.7 && walked.mode === 'ground')
    await capture(label + '-walk')
  }
  await smallWait(1280)
  await capture('home')
  await fly('valley', 170, 159, 8, 0.674)
  await fly('summit', 0, 29, 112, 0)
  assert.ok(await page.evaluate(() => wind.journal.seen.has('valley')))
  assert.deepEqual(report.errors, [])
  report.pass = true
  console.log('PASS round trip using keyboard and mouse, without warping')
} finally {
  await writeFile(output + '/report.json', JSON.stringify(report, null, 2))
  await browser.close()
}
