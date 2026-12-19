import { chromium } from 'playwright-core'
import { writeFile, mkdir } from 'node:fs/promises'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-gpu', '--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const dir = 'artifacts/' + (process.argv[2] || 'flight-cost')
await mkdir(dir, { recursive: true })
try {
  const page = await browser.newPage({
    viewport: { width: +process.env.WIDTH || 1360, height: +process.env.HEIGHT || 790 },
  })
  page.on('pageerror', (e) => console.log(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 800))
  })
  await page.goto('http://127.0.0.1:5173/?clean&q=' + (process.env.Q || 'high'))
  await page.waitForSelector('#world[data-ready="1"]', { timeout: 85000 })
  await page.waitForTimeout(1100)
  const result = await page.evaluate(async () => {
    const w = wind,
      p = w.player,
      r = w.painter,
      g = r.gpu,
      c = g.getContext()
    const ext = c.getExtension('EXT_disjoint_timer_query_webgl2')
    const base = g.render.bind(g)
    const stage = () => {
      const v = g.getRenderTarget()
      return v === r.hdr
        ? 'world'
        : v === r.far.target
          ? 'far'
          : v === r.near.target
            ? 'near'
            : v === r.mist
              ? 'clouds'
              : v === r.reflect
                ? 'lake'
                : 'rest'
    }
    const results = {}
    for (const [name, altitude, angle] of [
      ['valley', 166, 0.284],
      ['shore', 61, 0.21],
      ['summit', 172, 0.26],
    ]) {
      const y = altitude
      p.reset(
        { x: 0, z: 29, y, yaw: Math.atan2(170, -130) + (name === 'summit' ? Math.PI : 0), pitch: angle },
        true
      )
      const queries = [],
        times = [],
        stages = {}
      let record = { j: 0 }
      g.render = function (...args) {
        const key = stage()
        let q = null
        const before = g.info.render.triangles
        if (ext && record.j >= 8 && (record.j % 3 === 0 || key === 'far' || key === 'lake' || key === 'near')) {
          q = c.createQuery()
          c.beginQuery(ext.TIME_ELAPSED_EXT, q)
        }
        const a = performance.now()
        base(...args)
        if (q) {
          c.endQuery(ext.TIME_ELAPSED_EXT)
          queries.push([key, q])
        }
        const s = (stages[key] ??= { cpu: 0, triangles: 0, gpu: 0, n: 0, queries: 0 })
        s.cpu += performance.now() - a
        s.triangles += g.info.render.triangles - before
        s.n++
        record[key] = (record[key] || 0) + 1
      }
      let last = performance.now()
      for (let j = 0; j < 152; j++) {
        const u = name === 'summit' ? 1 - j / 152 : j / 152
        p.pos.set(u * 170, y, 29 + 130 * u)
        p.dashBlend = 0.98
        p.moveBlend = 0.95
        record = { j }
        const now = await new Promise(requestAnimationFrame)
        times.push({ ...record, ms: now - last, draws: g.info.render.calls, tris: g.info.render.triangles })
        last = now
      }
      g.render = base
      for (const [key, q] of queries) {
        if (c.getQueryParameter(q, c.QUERY_RESULT_AVAILABLE)) {
          const ns = c.getQueryParameter(q, c.QUERY_RESULT)
          stages[key].gpu += ns / 1e6
          stages[key].queries++
        }
        c.deleteQuery(q)
      }
      const profile = {}
      for (const [key, s] of Object.entries(stages))
        profile[key] = {
          gpu: +(s.gpu / Math.max(1, s.queries)).toFixed(2),
          cpu: +(s.cpu / s.n).toFixed(2),
          n: s.n,
          triangles: Math.round(s.triangles / s.n),
        }
      const t = times.slice(10).sort((a, b) => a.ms - b.ms)
      const stats = {
        fps: Math.round((1000 * t.length) / t.reduce((u, v) => u + v.ms, 0)),
        median: +t[71].ms.toFixed(1),
        p95: +t[134].ms.toFixed(1),
        triangles: Math.round(t.reduce((u, v) => u + v.tris, 0) / t.length),
      }
      results[name] = { stats, profile, times }
    }
    return results
  })
  for (const [n, v] of Object.entries(result)) console.log(n, JSON.stringify(v.stats), JSON.stringify(v.profile))
  await writeFile(dir + '/raw.json', JSON.stringify(result))
} finally {
  await browser.close()
}
