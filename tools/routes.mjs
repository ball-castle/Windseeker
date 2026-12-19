import { chromium } from 'playwright-core'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const folder = 'artifacts/' + (process.argv[2] || 'contacts')
await mkdir(folder, { recursive: true })
const chrome = await chromium.launch({
  channel: process.env.CHANNEL || 'chrome',
  headless: true,
  args: ['--enable-gpu', '--ignore-gpu-blocklist'],
})
try {
  const page = await chrome.newPage({ viewport: { width: 900, height: 560 }, locale: 'zh-CN' })
  page.on('pageerror', (e) => console.error(e))
  await page.goto('http://127.0.0.1:5173/?q=balanced')
  await page.waitForSelector('#world[data-ready="1"]', { timeout: 65000 })
  const report = await page.evaluate(async () => {
    const w = wind,
      errors = [],
      p = w.player
    const { sites } = await import('/src/journey.ts')
    const { emptyControls } = await import('/src/motion.ts')
    const { WALK_SPEED, RUN_SPEED } = await import('/src/scale.ts')
    const def = emptyControls()
    const step = (seconds, controls) => {
      const frames = Math.ceil(seconds * 40)
      for (let i = 0; i < frames; i++) p.tick(seconds / frames, { ...def, ...controls })
    }
    const position = () => p.pos.toArray().map((x) => +x.toFixed(2))
    let roads = 0,
      checkpoints = 0
    for (const r of w.plan.roads)
      for (const sign of [-1, 1])
        for (const offset of [-0.45, 0, 0.45]) {
          const [x, y, z] = r.at(sign > 0 ? 0 : 1, offset)
          const [X, Y, Z] = r.at(sign > 0 ? 1 : 0, offset)
          p.reset({ x, y, z, yaw: Math.atan2(r.dx * sign, -r.dz * sign), pitch: 0.08 })
          step(r.len / WALK_SPEED, { z: 1 })
          if (p.pos.distanceTo({ x: X, y: Y, z: Z }) > 0.61)
            errors.push({ road: r.type, start: [x, y, z], target: [X, Y, Z], at: position() })
          roads++
        }
    for (const a of sites) {
      p.reset(a)
      step(0.2, {})
      if (p.pos.distanceTo(a) > 0.18 || p.boomLength < 1.31)
        errors.push({ site: a.id, position: position(), boom: p.boomLength })
      checkpoints++
    }
    const travel = (points, label) => {
      const [x, y, z] = points[0]
      p.reset({ x, y, z, yaw: 0, pitch: 0.05 })
      for (const [x, y, z] of points.slice(1)) {
        const dx = x - p.pos.x,
          dz = z - p.pos.z
        p.yaw = Math.atan2(dx, -dz)
        step(Math.hypot(dx, dz) / RUN_SPEED, { z: 1, fast: true })
        step(0.36, {})
        if (p.pos.distanceTo({ x, y, z }) > 0.73 || p.mode !== 'ground') {
          errors.push({ path: label, target: [x, y, z], at: position(), mode: p.mode })
          break
        }
        checkpoints++
      }
    }
    for (const [label, points] of Object.entries({
      north: [
        [0, 112, 29],
        [0, 118, -39],
        [0, 121, -59],
        [0, 130, -103],
        [0, 152, -159],
      ],
      descent: [
        [0, 112, 29],
        [0, 112, 69],
        [0, 99, 96],
        [36, 83, 96],
        [36, 60, 142],
        [83, 40, 142],
        [83, 24, 180],
        [126, 10, 180],
        [126, 8, 159],
        [170, 8, 159],
      ],
      east: [
        [170, 8, 159],
        [181.5, 6.32, 159],
        [191.7, 7.6, 166],
        [212, 11.1, 166],
        [233, 7.6, 166],
      ],
      vessel: [
        [170, 8, 159],
        [181.5, 6.32, 159],
        [184, 7.28, 156],
        [184, 4.88, 136.91],
        [188.07, 4.67, 136.91],
        [188.07, 4.67, 134],
      ],
      tea: [
        [279.5, 7.39, 96],
        [263, 9, 96],
        [248.3, 5.23, 96],
      ],
    })) {
      travel(points, label)
      travel([...points].reverse(), label + '-reverse')
    }
    const invalid = []
    let meshes = 0
    const geometries = new Set()
    w.painter.scene.traverse((o) => {
      if (!o.geometry || geometries.has(o.geometry)) return
      geometries.add(o.geometry)
      meshes++
      for (const [name, attr] of Object.entries(o.geometry.attributes))
        if (!attr.array.every(Number.isFinite)) invalid.push([o.name, name])
      if (o.geometry.index?.array.some((k) => k >= o.geometry.attributes.position.count))
        invalid.push([o.name, 'index'])
    })
    return { errors, roads, checkpoints, meshes, invalid }
  })
  console.log(JSON.stringify(report).slice(0, 5000))
  await writeFile(folder + '/report.json', JSON.stringify(report, null, 2))
  assert.equal(report.errors.length, 0)
  assert.equal(report.invalid.length, 0)
} finally {
  await chrome.close()
}
