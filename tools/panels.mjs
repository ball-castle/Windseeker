import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { mkdir, writeFile } from 'node:fs/promises'
const out = 'artifacts/' + (process.argv[2] || 'ui')
await mkdir(out, { recursive: true })
const browser = await chromium.launch({
  channel: process.env.CHANNEL || 'chrome',
  headless: true,
  args: ['--enable-gpu', '--ignore-gpu-blocklist', '--disable-backgrounding-occluded-windows'],
})
const errors = []
try {
  const page = await browser.newPage({
    locale: 'zh-CN',
    viewport: { width: 1280, height: 760 },
    acceptDownloads: true,
  })
  page.setDefaultTimeout(12000)
  page.on('pageerror', (e) => {
    console.log(e.message)
    errors.push(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text().slice(0, 650))
      errors.push(m.text().slice(0, 900))
    }
  })
  const press = (k) => page.keyboard.press(k)
  const wait = (n) => page.waitForTimeout(n)
  const click = (k) => page.locator(k).filter({ visible: true }).first().click()
  const shoot = async (name, delay = 400) => {
    await wait(delay)
    await page.screenshot({ path: out + '/' + name + '.jpg', quality: 94 })
    console.log(
      name,
      await page.evaluate(() => ({
        panel: wind.ui.panel,
        mode: wind.player.mode,
        visited: [...wind.journal.seen],
        fps: Math.round(wind.fps),
      }))
    )
  }
  await page.goto('http://127.0.0.1:5173/')
  await page.waitForSelector('#world[data-ready="1"]', { timeout: 60000 })
  await shoot('start', 1320)
  await click('[data-do=map]')
  await shoot('map')
  await page.selectOption('#site-list', 'falls')
  assert.ok(await page.isDisabled('#travel'))
  await shoot('falls')
  await click('[data-do=guide]')
  await shoot('guide', 2700)
  assert.equal(await page.evaluate(() => wind.journal.target.id), 'falls')
  await press('f')
  await wait(460)
  await press('Escape')
  const pos = () => page.evaluate(() => wind.player.pos.toArray())
  const a = await pos()
  await shoot('settings', 620)
  assert.deepEqual(await pos(), a)
  await click('[data-pick=quality][data-value=balanced]')
  await click('[data-pick=sun][data-value="2"]')
  await click('[data-do=music]')
  assert.equal(await page.evaluate(() => wind.sound.ready), true)
  const signal = await page.evaluate(async () => {
    const { ctx, master } = wind.sound
    const ana = ctx.createAnalyser()
    master.connect(ana)
    const array = new Float32Array(ana.fftSize)
    await new Promise((r) => setTimeout(r, 310))
    ana.getFloatTimeDomainData(array)
    master.disconnect(ana)
    ana.disconnect()
    return Math.sqrt(array.reduce((s, x) => s + x * x, 0) / array.length)
  })
  console.log('RMS', signal)
  assert.ok(signal > 0.0001 && signal < 0.95)
  await press('Escape')
  await shoot('hover', 1030)
  await press('p')
  await shoot('photo')
  await page.mouse.move(730, 230)
  await page.mouse.down()
  await page.mouse.move(817, 265, { steps: 5 })
  await page.mouse.up()
  await click('[data-do=avatar]')
  await shoot('landscape')
  const next = page.waitForEvent('download')
  await click('[data-do=save]')
  const download = await next
  await download.saveAs(out + '/postcard.png')
  await press('p')
  await press('2')
  await shoot('valley', 1540)
  assert.ok(await page.evaluate(() => wind.journal.seen.has('valley')))
  await press('m')
  await page.selectOption('#site-list', 'home')
  await click('#travel')
  await wait(240)
  assert.deepEqual(await pos(), [0, 112, 29])
  await press('h')
  assert.equal(await page.isVisible('#play-ui'), false)
  await press('h')
  await page.reload()
  await page.waitForSelector('#world[data-ready="1"]', { timeout: 60000 })
  assert.deepEqual(
    await page.evaluate(() => [
      wind.journal.settings.sun,
      wind.painter.quality,
      wind.journal.settings.music,
      wind.journal.seen.has('valley'),
    ]),
    [2, 'balanced', false, true]
  )
  await shoot('restored', 1400)
  assert.deepEqual(errors, [])
  console.log('PASS')
} finally {
  await writeFile(out + '/errors.json', JSON.stringify(errors))
  await browser.close()
}
