import { chromium } from 'playwright-core'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const out = 'artifacts/' + (process.argv[2] || 'trial')
await mkdir(out, { recursive: true })
const browser = await chromium.launch({
  channel: process.env.CHANNEL || 'chrome',
  headless: true,
  args: ['--enable-gpu', '--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const record = { errors: [], passed: [], ok: false }
try {
  const page = await browser.newPage({ viewport: { width: 1300, height: 752 }, locale: 'zh-CN' })
  page.on('console', (m) => {
    if (m.type() === 'error') record.errors.push(m.text().slice(0, 750))
  })
  page.on('pageerror', (e) => record.errors.push(e.message))
  const keyboard = page.keyboard
  const down = (k) => keyboard.down(k),
    up = (k) => keyboard.up(k),
    tap = (k) => keyboard.press(k)
  const shot = (n) => page.screenshot({ path: out + '/' + n + '.jpg', quality: 92, timeout: 40000 })
  const wait = (fn, a, ms = 19000) => page.waitForFunction(fn, a, { timeout: ms })
  const pose = () =>
    page.evaluate(() => {
      const p = wind.player,
        t = wind.ui.trial
      return {
        x: p.pos.x,
        y: p.pos.y,
        z: p.pos.z,
        yaw: p.yaw,
        pitch: p.pitch,
        mode: p.mode,
        speed: p.speed,
        passed: t.passed,
        sec: t.elapsed,
        active: t.active,
        target: t.current,
      }
    })
  const face = async (g) => {
    const p = await pose()
    const a = Math.atan2(g.x - p.x, p.z - g.z) - p.yaw
    const dx = Math.atan2(Math.sin(a), Math.cos(a)) / 0.0038
    const gap = Math.hypot(g.x - p.x, g.z - p.z)
    const dy = (Math.atan2(p.y + 2.41 - g.y, gap) - p.pitch) / 0.0038
    const u = dx < 0 ? 1090 : 190
    await page.mouse.move(u, 360)
    await page.mouse.down()
    await page.mouse.move(u + dx, 360 + dy, { steps: Math.max(1, Math.ceil(Math.abs(dx) / 36)) })
    await page.mouse.up()
  }
  const lift = async (y) => {
    const dy = y - (await pose()).y
    if (Math.abs(dy) < 1.61) return
    const k = dy > 0 ? 'Space' : 'q'
    await down(k)
    try {
      await wait(([y, dy]) => (wind.player.pos.y - y) * Math.sign(dy) > -1.77, [y, dy])
    } finally {
      await up(k)
    }
  }
  const pause = async () => {
    await tap('Escape')
    const t = (await pose()).sec
    await page.waitForTimeout(374)
    assert.equal((await pose()).sec, t)
    await tap('Escape')
  }
  await page.goto('http://127.0.0.1:5173/?q=' + (process.env.Q || 'balanced'))
  await wait(() => document.querySelector('#world')?.dataset.ready === '1', null, 90000)
  await page.waitForTimeout(880)
  await tap('m')
  await shot('map')
  await page.click('button[data-do="trial"]')
  await wait(() => wind.ui.trial.active)
  await page.waitForTimeout(1210)
  assert.equal((await pose()).sec, 0)
  await shot('start')
  await tap('g')
  assert.equal((await pose()).active, false)
  await tap('g')
  assert.equal((await pose()).active, true)
  try {
    for (let i = 0; i < 12; i++) {
      const p = await pose()
      const g = p.target
      assert.equal(p.passed, i)
      assert.equal(p.mode, 'flight')
      await face(g)
      if ([2, 4, 6, 8, 11].includes(i)) {
        await page.waitForTimeout(360)
        await shot('toward-' + (i + 1))
      }
      if (i === 3) await pause()
      await down('w')
      const vertical = lift(g.y - 0.93)
      try {
        await wait((index) => wind.ui.trial.passed > index, i, 19000)
      } finally {
        await up('w')
        await vertical
      }
      await wait(() => wind.player.speed < 0.47 && Math.abs(wind.player.vel.y) < 0.6)
      const s = await pose()
      record.passed.push(s)
      console.log('gate', s.passed, Math.round(s.x), Math.round(s.y), Math.round(s.z), s.sec.toFixed(2) + 's')
    }
  } catch (error) {
    console.log('failure at', await pose())
    await shot('failure')
    throw error
  }
  await shot('complete')
  const best = await page.evaluate(() => wind.journal.best)
  assert.ok(best > 1 && best < 145)
  await tap('m')
  await shot('saved')
  assert.ok((await page.textContent('#trial-best')).includes('最佳'))
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('windseeker.travel.v1')).best), best)
  await tap('m')
  await tap('f')
  await wait(() => wind.player.mode === 'ground')
  await down('d')
  await page.waitForTimeout(670)
  await up('d')
  const walk = await pose()
  assert.equal(walk.mode, 'ground')
  await shot('walk')
  assert.ok(Math.hypot(walk.x - record.passed[11].x, walk.z - record.passed[11].z) > 0.5)
  assert.deepEqual(record.errors, [])
  record.ok = true
  console.log('PASS all gates, pause, cancel, best time and return to free movement')
} finally {
  await writeFile(out + '/trial.json', JSON.stringify(record, null, 2))
  await browser.close()
}
