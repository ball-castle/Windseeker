import { chromium } from 'playwright-core'
import { mkdir, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
const folder = 'artifacts/' + (process.argv[2] || 'start')
await mkdir(folder, { recursive: true })
const browser = await chromium.launch({
  channel: process.env.CHANNEL || 'chrome',
  headless: true,
  args: ['--enable-gpu', '--ignore-gpu-blocklist'],
})
const report = { errors: [] }
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.on('console', (m) => {
    if (m.type() === 'error') report.errors.push(m.text())
  })
  page.on('pageerror', (e) => report.errors.push(e.message))
  await page.addInitScript(() => {
    window.steps = []
    window.slow = []
    const long = new PerformanceObserver((l) => {
      for (const e of l.getEntries()) slow.push(Math.round(e.duration))
    })
    long.observe({ entryTypes: ['longtask'] })
    document.addEventListener('DOMContentLoaded', () => {
      const mark = () => {
        const s = document.getElementById('status').textContent
        const t = performance.now()
        steps.push({ s, t: Math.round(t) })
      }
      mark()
      new MutationObserver(mark).observe(document.getElementById('status'), { childList: true })
    })
  })
  const q = '?q=' + (process.env.Q || 'high')
  await page.goto(
    process.env.FILE ? pathToFileURL(resolve(process.env.FILE)).href + q : 'http://127.0.0.1:5173/' + q,
    { waitUntil: 'domcontentloaded' }
  )
  await page.waitForSelector('canvas[data-ready="1"]', { timeout: 100000 })
  report.data = await page.evaluate(async () => {
    const ready = performance.now()
    await new Promise((r) => requestAnimationFrame(r))
    const animation = performance.now()
    const stats = {
      steps,
      slow,
      ready,
      animation,
      heap: performance.memory?.usedJSHeapSize,
      marks: performance.getEntriesByType('mark').map((m) => [m.name, Math.round(m.startTime)]),
    }
    if (typeof VideoEncoder === 'function')
      stats.h264 = (
        await VideoEncoder.isConfigSupported({
          codec: 'avc1.640028',
          width: 1920,
          height: 1080,
          bitrate: 11500000,
          framerate: 30,
        })
      ).supported
    if (typeof AudioEncoder === 'function')
      stats.aac = (
        await AudioEncoder.isConfigSupported({
          codec: 'mp4a.40.2',
          sampleRate: 48000,
          numberOfChannels: 2,
          bitrate: 160000,
        })
      ).supported
    return stats
  })
  await page.waitForTimeout(810)
  await page.keyboard.press('l')
  await page.waitForTimeout(240)
  report.locked = await page.evaluate(() => !!document.pointerLockElement)
  if (report.locked) {
    await page.mouse.move(621, 320)
    await page.mouse.move(724, 391, { steps: 6 })
    await page.waitForTimeout(250)
    if (!process.env.FILE) report.yaw = await page.evaluate(() => wind.player.yaw)
    await page.keyboard.press('l')
    await page.waitForTimeout(200)
    report.unlocked = await page.evaluate(() => !document.pointerLockElement)
  }
  await page.keyboard.press('Escape')
  await page.waitForTimeout(480)
  await page.screenshot({ path: folder + '/settings.jpg', quality: 91 })
} finally {
  console.log(JSON.stringify(report, null, 2))
  await writeFile(folder + '/startup.json', JSON.stringify(report, null, 2))
  await browser.close()
}
