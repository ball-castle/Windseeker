import { chromium } from 'playwright-core'
import { writeFile, mkdir } from 'node:fs/promises'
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
const label = process.argv[2] || 'benchmark'
await mkdir('artifacts/' + label, { recursive: true })
try {
  const page = await browser.newPage({
    viewport: { width: +process.env.WIDTH || 1440, height: +process.env.HEIGHT || 860 },
  })
  page.on('pageerror', (e) => console.log(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text())
  })
  await page.addInitScript(() => {
    window.loadingMarks = []
    document.addEventListener('DOMContentLoaded', () => {
      new MutationObserver(() =>
        window.loadingMarks.push([document.getElementById('status')?.textContent, Math.round(performance.now())])
      ).observe(document.body, { subtree: true, childList: true })
    })
  })
  await page.goto('http://127.0.0.1:5173/?q=' + (process.env.Q || 'high'))
  await page.waitForSelector('canvas[data-ready="1"]', { timeout: 60000 })
  console.log(await page.evaluate(() => window.loadingMarks.slice(0, 12)))
  const results = {}
  for (const [name, a] of Object.entries({
    home: [0, 112, 29, 0, 0.045, false],
    air: [-53, 194, 50, 0.38, 0.49, true],
    valley: [170, 8, 159, 0.48, 0.045, false],
    path: [137, 8, 159, 1.55, 0.08, false],
    court: [0, 121, -59, 0, -0.05, false],
  })) {
    await page.evaluate((a) => {
      const w = window.wind
      w.player.reset({ x: a[0], y: a[1], z: a[2], yaw: a[3], pitch: a[4] }, a[5])
    }, a)
    await page.waitForTimeout(750)
    const r = await page.evaluate(async (count) => {
      const w = window.wind,
        p = w.painter,
        g = p.gpu,
        gl = g.getContext()
      const times = [],
        table = {},
        calls = {}
      const gpu = gl.getExtension('EXT_disjoint_timer_query_webgl2')
      const queries = []
      const base = g.render.bind(g),
        baseDraw = g.renderBufferDirect.bind(g)
      const stageName = () => {
        const rt = g.getRenderTarget()
        return rt === p.hdr
          ? 'scene'
          : rt === p.near.target
            ? 'shadow'
            : rt === p.reflect
              ? 'lake'
              : rt === p.mist
                ? 'mist'
                : rt === p.far.target
                  ? 'far'
                  : 'post'
      }
      g.render = function (...args) {
        let query = null
        if (gpu && times.length < 6) {
          query = gl.createQuery()
          gl.beginQuery(gpu.TIME_ELAPSED_EXT, query)
        }
        const name = stageName()
        const before = g.info.render.triangles
        base(...args)
        if (query) {
          gl.endQuery(gpu.TIME_ELAPSED_EXT)
          queries.push({ name, q: query })
        }
        if (times.length === 0) calls[name] = (calls[name] || 0) + g.info.render.triangles - before
      }
      g.renderBufferDirect = function (cam, scene, geometry, mat, object, group) {
        if (times.length === 0) {
          const name = stageName() + '/' + object.name.replace(/(tree|copse)[01]/, '')
          const triangles =
            ((object.count || 1) * (geometry.index?.count || geometry.attributes.position.count)) / 3
          table[name] = (table[name] || 0) + Math.round(triangles)
        }
        baseDraw(cam, scene, geometry, mat, object, group)
      }
      let last = performance.now()
      while (times.length < count) {
        const now = await new Promise(requestAnimationFrame)
        times.push(now - last)
        last = now
      }
      g.render = base
      g.renderBufferDirect = baseDraw
      const cost = {}
      for (const { name, q } of queries) {
        if (gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) {
          const dt = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6
          cost[name] = Math.round(((cost[name] || 0) + dt / 6) * 1000) / 1000
        }
        gl.deleteQuery(q)
      }
      const deltas = times.slice(11).sort((a, b) => a - b)
      return {
        fps: Math.round((1000 * deltas.length) / deltas.reduce((a, b) => a + b, 0)),
        median: deltas[Math.floor(deltas.length / 2)],
        p95: deltas[Math.floor(deltas.length * 0.95)],
        calls,
        cost,
        stats: { ...g.info.render },
        table: Object.fromEntries(
          Object.entries(table)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 16)
        ),
      }
    }, +process.env.SAMPLES || 90)
    console.log(name, JSON.stringify(r))
    results[name] = r
  }
  await writeFile('artifacts/' + label + '/profile.json', JSON.stringify(results, null, 2))
} finally {
  await browser.close()
}
