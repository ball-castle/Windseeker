import { chromium } from 'playwright-core'
import { mkdir, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const folder = 'artifacts/' + (process.argv[2] || 'offline')
await mkdir(folder, { recursive: true })
const browser = await chromium.launch({
  channel: process.env.CHANNEL || 'chrome',
  headless: true,
  args: ['--enable-gpu', '--ignore-gpu-blocklist'],
})
const report = { errors: [], remote: [], screens: [] }
try {
  const page = await browser.newPage({
    viewport: { width: +process.env.WIDTH || 1440, height: +process.env.HEIGHT || 860 },
    offline: true,
  })
  page.on('console', (m) => {
    if (m.type() === 'error') report.errors.push(m.text().slice(0, 1200))
  })
  page.on('pageerror', (e) => report.errors.push(e.message))
  page.on('request', (req) => {
    if (/^https?:/.test(req.url())) report.remote.push(req.url())
  })
  const url = pathToFileURL(resolve(process.env.FILE || 'artifacts/WINDSEEKER.html'))
  if (process.env.Q) url.searchParams.set('q', process.env.Q)
  await page.goto(url.href, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('canvas[data-ready="1"]', { timeout: 50000 })
  report.loadTime = Math.round(await page.evaluate(() => performance.now()))
  report.debugHooks = await page.evaluate(() => typeof window.wind)
  assert.equal(report.debugHooks, 'undefined')
  const shot = async (name) => {
    const img = await page.screenshot({ path: folder + '/' + name + '.jpg', quality: 93 })
    report.screens.push({ name, bytes: img.length })
    assert.ok(img.length > 15000)
  }
  await page.waitForTimeout(1400)
  await shot('mountain')
  await page.keyboard.press('f')
  await page.keyboard.down('Space')
  await page.waitForTimeout(2400)
  await page.keyboard.up('Space')
  await page.keyboard.down('w')
  await page.waitForTimeout(1000)
  await page.keyboard.up('w')
  await page.waitForTimeout(530)
  await shot('flight')
  await page.keyboard.press('2')
  await page.waitForTimeout(1520)
  await shot('valley')
  assert.deepEqual(report.remote, [])
  assert.deepEqual(report.errors, [])
  report.pass = true
} finally {
  console.log(report)
  await writeFile(folder + '/result.json', JSON.stringify(report, null, 2))
  await browser.close()
}
