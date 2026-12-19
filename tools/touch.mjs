import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
const out = 'artifacts/' + (process.argv[2] || 'touch')
await mkdir(out, { recursive: true })
const browser = await chromium.launch({
  channel: process.env.CHANNEL || 'chrome',
  headless: true,
  args: ['--enable-gpu', '--ignore-gpu-blocklist'],
})
const errors = []
try {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 844, height: 390 },
    locale: 'zh-CN',
  })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 800))
  })
  page.on('pageerror', (e) => {
    console.error(e)
    errors.push(e.message)
  })
  await page.goto('http://127.0.0.1:5173/')
  await page.waitForSelector('#world[data-ready="1"]', { timeout: 65000 })
  const tap = (selector) => page.locator(selector).filter({ visible: true }).first().tap()
  const wait = (n) => page.waitForTimeout(n)
  const shot = async (name, ms = 470) => {
    await wait(ms)
    await page.screenshot({ path: out + '/' + name + '.jpg', quality: 93 })
    console.log(
      name,
      await page.evaluate(() => ({
        width: innerWidth,
        height: innerHeight,
        mode: wind.player.mode,
        pos: wind.player.pos.toArray(),
        fps: Math.round(wind.fps),
      }))
    )
  }
  await shot('wide', 1250)
  await tap('[data-key=KeyF]')
  await shot('float', 1000)
  assert.equal(await page.evaluate(() => wind.player.mode), 'flight')
  const start = await page.evaluate(() => wind.player.pos.y)
  const box = await page.locator('#stick').boundingBox()
  const up = await page.locator('[data-key=Space]').boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + 13)
  await page.mouse.down()
  await wait(830)
  await page.mouse.up()
  await page.mouse.move(up.x + 25, up.y + 25)
  await page.mouse.down()
  await shot('lift', 900)
  await page.mouse.up()
  const moved = await page.evaluate(() => wind.player.pos.toArray())
  assert.ok(moved[1] > start + 4 && moved[2] < 24, JSON.stringify(moved))
  await tap('[data-do=map]')
  await shot('atlas')
  await tap('[data-do=close]')
  await tap('[data-do=menu]')
  await shot('prefs')
  await tap('[data-do=close]')
  await page.setViewportSize({ width: 390, height: 844 })
  await shot('portrait')
  await tap('[data-do=map]')
  await shot('tallmap')
  await tap('[data-do=close]')
  await tap('[data-do=photo]')
  await shot('tallphoto')
  await tap('[data-do=close]')
  await tap('[data-do=menu]')
  await shot('tallmenu')
  assert.deepEqual(errors, [])
  console.log('PASS')
} finally {
  await browser.close()
}
