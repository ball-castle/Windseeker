import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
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
const label = process.argv[2] || 'first'
const out = 'artifacts/' + label
await mkdir(out, { recursive: true })
try {
  const page = await browser.newPage({
    viewport: { width: +process.env.WIDTH || 1440, height: +process.env.HEIGHT || 860 },
    deviceScaleFactor: 1,
  })
  const log = (msg) => console.log(msg)
  page.on('console', (m) => {
    if (m.type() !== 'debug') log(m.text().slice(0, 3400))
  })
  page.on('pageerror', (err) => console.log(err))
  await page.goto(
    process.env.URL ||
      'http://127.0.0.1:5173/?q=' +
        (process.env.Q || 'high') +
        (process.env.DEBUG ? '&debug' : '') +
        (process.env.HUD || process.env.DEBUG ? '' : '&clean')
  )
  await page.waitForFunction(() => document.querySelector('canvas#world')?.dataset.ready === '1', null, {
    timeout: 55000,
  })
  const data = await page.evaluate(() => {
    const w = window.wind,
      g = w.painter.gpu.getContext(),
      ext = g.getExtension('WEBGL_debug_renderer_info')
    return {
      renderer: g.getParameter(ext.UNMASKED_RENDERER_WEBGL),
      time: performance.now(),
      textures: w.painter.gpu.info.memory,
      cam: w.player.eye.toArray(),
    }
  })
  console.log(data)
  await page.waitForTimeout(1300)
  async function shot(name) {
    await page.screenshot({ path: out + '/' + name + '.jpg', quality: 94, timeout: 35000 })
    console.log(
      name,
      await page.evaluate(() => {
        const w = window.wind
        return {
          frames: w.frames,
          fps: w.fps.toFixed(1),
          draws: w.painter.stats.calls,
          triangles: w.painter.stats.triangles,
        }
      })
    )
  }
  const views = {
    home: [0, 112, 29, 0, -0.046, false],
    valley: [170, 8, 159, 0.765, -0.082, false],
    lake: [210, 7.6, 165, 0.12, 0.025, false],
    shore: [189, 9, 160, 0.32, 0.085, true],
    bridge: [0, 117, -8, 0, -0.047, false],
    gate: [0, 118, -38, 0, -0.17, false],
    court: [0, 121, -59, 0, -0.081, false],
    aisle: [0, 130, -90, 0, -0.26, false],
    armillary: [0, 130, -97, 0, -0.37, false],
    ceiling: [0, 130, -101, 1.26, -0.78, false],
    beyond: [0, 130, -108, 0, -0.34, false],
    platform: [2.4, 116, 28, -0.65, 0.83, true],
    high: [-53, 194, 50, 0.38, 0.49, true],
    air: [-39, 146, 52, 0.24, 0.196, true],
    east: [72, 138, 17, 2.03, 0.5, true],
    falls: [222, 14, 106, 0.2, -0.19, true],
    rear: [0, 112, 29, 3.14, 0.045, false],
    zenith: [44, 337, 37, 0.3, 1.23, true],
    creek: [181, 10, 175, 1.23, 0.03, true],
    west: [-87, 159, 55, -1.57, 0.42, true],
    fog: [-61, 107, 13, -0.48, 0.17, true],
    sky: [16, 208, 34, -0.71, -0.04, true],
    hero: [-4, 125, 39, 0.07, 0.124, true],
    long: [-172, 215, 67, 0.865, 0.34, true],
    dawn: [7, 153, 26, -0.84, 0.24, true],
    rise: [0, 120, 31, 0, 0.118, true],
    bamboo: [137, 8, 159, 1.55, 0.09, false],
    shorebird: [147, 58, 183, 1.08, 0.66, true],
    island: [220, 25, 133, 0.79, 0.31, true],
    flower: [191, 4.3, 140, 0.56, 0.09, true],
    bank: [210, 13, 187, 0.17, 0.23, true],
    weir: [193, 8, 166, 1.57, 0.006, false],
    ford: [217, 4, 193, -0.3, -0.086, false],
    rapids: [203, 27, 226, 0.24, 0.55, true],
    ravine: [149, 11, 93, 1.23, 0.071, true],
    pool: [227, 8.2, 71, 0.057, -0.55, true],
    footpath: [168, 8, 157, 1.86, 0.115, false],
    waterline: [231, 4, 62, 3.14, 0.028, false],
    under: [0, 4, -4, -0.22, -0.39, false],
    teahouse: [263, 9, 96, -0.74, -0.11, false],
    dock: [184, 4.88, 147, 0.2, 0.075, false],
    boat: [178.05, 7.4, 139, 1.24, 0.18, true],
    board: [184, 4.88, 136.91, 1.57, 0.217, false],
    tea: [230, 5.77, 108, 1.2, 0.035, true],
    way: [172, 8, 158.9, 1.57, 0.23, false],
    spring: [231, 79.64, 13, 3.14, 0.26, false],
    source: [230, 88, 38, 0.0, 0.54, true],
    plunge: [228, 109, 47, -0.05, 0.93, true],
    moon: [-40, 198, 92, 0.05, -0.165, true],
    hallwest: [-103, 109, -72, 0, -0.154, false],
    library: [-103, 109.173, -80.71, 0, 0.017, false],
    libraryside: [-108, 109.173, -82.27, -1.29, 0.111, false],
    book: [-113, 109.173, -82.21, -0.55, 0.206, false],
    librarydoor: [-103, 109, -75.51, 0, -0.066, false],
    eastgate: [101, 132, -75, 0, -0.207, false],
    orrery: [101, 132.173, -86, 0.0, -0.207, false],
    music: [47.2, 130.173, -100, 1.57, -0.098, false],
    medicine: [-47.2, 130.173, -100, -1.57, -0.08, false],
    chime: [-44.4, 118.173, -42.34, 0.0, -0.126, false],
    stair: [-45.95, 118.173, -39.52, -0.42, -0.299, false],
    landing: [-47.11, 119.85, -43.56, -0.06, -0.41, false],
    westbells: [-30, 118, -36.4, -0.38, -0.251, false],
    drum: [44.4, 118.173, -42.34, 0.0, -0.117, false],
    upper: [0.04, 165.95, -171.68, 0, 0.064, false],
    tower: [0, 152.173, -172.4, 0.0, -0.274, false],
    gallery: [49.6, 121, -59, 0, -0.089, false],
    vault: [0, 152.173, -176.5, 0.11, -1.023, false],
    crane: [0, 179, -176.5, 0.24, 1.013, true],
    ridge: [5, 149, -91, -0.124, 0.36, true],
    deep: [0, 18, -4, 0.0, 0.14, true],
    grotto: [0, 4, -7, 0, -0.26, false],
    altar: [-0.7, 6, -15, 0, -0.41, false],
    lotus: [2.1, 10, -17, -0.47, -0.048, true],
    lily: [-10, 21, -1, 0.45, 0.52, true],
    gorge: [0, 24, -13, -1.57, 0.29, true],
    steps: [3, 89, 103, 1.54, 0.38, true],
    knot: [188.07, 4.67, 134, 0.0, 0.07, false],
    vista: [-34.1, 137.88, 32.64, 0.315, 0.127, true],
    gods: [49.61, 156.02, 59.48, -0.38, 0.197, true],
    temple: [0, 121, -64.82, 0, -0.243, false],
    sidehall: [-14.8, 131.05, -63, 0.28, -0.221, true],
    skyhall: [-30, 144.9, -21, 0.336, -0.08, true],
    bells: [-44.4, 118.18, -38.52, -0.068, -0.227, false],
    staircase: [-46.88, 118.19, -42.29, -0.808, -0.17, false],
    spiral: [-44.45, 126.13, -43.75, -0.086, 0.814, true],
    skylight: [-44.4, 119.17, -44, 0.672, -1.019, false],
    reading: [-109.2, 109.173, -80.31, 0.862, -0.073, false],
    study: [-103, 109.173, -78.71, 0, -0.135, false],
    desk: [-103.8, 109.173, -86.15, 0.478, 0.064, false],
    herbs: [-45.41, 130.173, -100, -1.57, -0.11, false],
    musicroom: [45.43, 130.173, -100, 1.57, -0.104, false],
    cliff: [231, 8.25, 121, 0.068, -0.206, true],
    stonearch: [218.12, 10.26, 185.3, -0.164, 0.166, true],
    pond: [195.42, 7.76, 138.7, 0.33, -0.167, true],
    meadow: [152, 8, 161, 1.47, 0.05, false],
    custom: process.env.COORDS && JSON.parse(process.env.COORDS),
  }
  for (const name of process.argv.length > 3 ? process.argv.slice(3) : ['home']) {
    const a = views[name]
    await page.evaluate(
      ({ a, sun, zoom }) => {
        const w = window.wind
        if (sun !== undefined) w.painter.setSun(+sun)
        if (zoom !== undefined) w.player.zoom = +zoom
        if (a) w.player.reset({ x: a[0], y: a[1], z: a[2], yaw: a[3], pitch: a[4] }, a[5])
        w.render()
      },
      { a, sun: process.env.SUN, zoom: process.env.ZOOM }
    )
    await page.waitForTimeout(+process.env.SETTLE || 530)
    await shot(name)
  }
} finally {
  await browser.close()
}
