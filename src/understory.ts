import { Plant, tuft } from './botany'
import { clamp, noise, rng, TAU, v3 } from './math'
import type { Painter } from './renderer'
import type { Space } from './space'
import type { Layout } from './layout'
import { Finish as F, Sculpt, shade, type Point } from './mesh'
import { pathDistance, routeHeight } from './land'
import { likelyRoad } from './trees'
import { Scatter } from './scatter'

function ledge(seed: number, ivy: boolean) {
  const g = new Sculpt(),
    rand = rng(seed)
  for (let k = 0; k < 8; k++) {
    const x = rand(-1.4, 1.4),
      z = rand(-0.47, 0.51)
    const c = rand() > 0.5 ? 0x55783a : 0x386344
    tuft(
      g,
      Plant.Bush,
      x,
      rand(0.1, 0.77),
      z,
      rand(1.68, 2.77),
      rand(1.13, 2.07),
      rand(-1.63, 1.81),
      rand(-0.1, 1.6),
      c,
      rand(0.74, 1.23),
      0.04
    )
  }
  if (ivy)
    for (let k = 0; k < 7; k++) {
      const x = rand(-1.77, 1.66),
        z = rand(0.15, 0.54)
      const h = rand(1.98, 4.53)
      tuft(
        g,
        Plant.Vine,
        x,
        0.48 - h * 0.48,
        z,
        rand(0.87, 1.64),
        h,
        rand(-0.29, 0.29),
        0.13,
        rand() < 0.7 ? 0x61843d : 0x659345,
        1.16,
        0.018
      )
    }
  return g.geometry()
}

function tussock(seed: number) {
  const g = new Sculpt(),
    rand = rng(seed)
  for (let j = 0; j < 3; j++) {
    const a = (TAU * j) / 3 + rand(-0.33, 0.44)
    tuft(g, Plant.Meadow, Math.sin(a) * 0.22, 0.28, Math.cos(a) * 0.22, 1.49, 0.84, a, 0.1, 0x81983f, 1.09, 0)
  }
  return g.geometry()
}

export function understory(painter: Painter, space: Space, layout: Layout) {
  const rand = rng(93241),
    bed = space.land
  const plants = new Scatter(painter.scene, 76)
  const ivy = plants.template(ledge(7901, true), painter.plants, '垂萝', 236, 0, {
    after: 118,
    geometry: ledge(7901, false),
  })
  const glade = plants.template(tussock(251), painter.plants, '溪草', 73, 1)
  const cluster = plants.template(ledge(8411, false), painter.plants, '灌丛', 162, 0)
  // Project ledges onto the upper visible cap, keeping them clear of buildings.
  const normal = v3()
  for (let i = 0; i < 12900; i++) {
    const inner = i < 9100
    const x = inner ? rand(99, 343) : rand(-243, 200)
    const z = inner ? rand(-14, 270) : rand(-238, 195)
    const contact = space.sample(x, z)
    if (contact.surface !== 'grass' && contact.surface !== 'rock') continue
    const h = contact.ground
    if (h < 7.52 || h > 219 || noise(x * 0.064, z * 0.071) < rand(0.32, 0.57)) continue
    if (x > 211 && x < 250 && z > -18 && z < 54) continue
    if (likelyRoad(x, z, layout, 2.52)) continue
    const dx = space.sample(x - 0.74, z).ground - space.sample(x + 0.74, z).ground
    const dz = space.sample(x, z - 0.74).ground - space.sample(x, z + 0.74).ground
    normal.set(dx, 0, dz)
    const pitch = normal.length()
    if (pitch < 0.8 || pitch > 25.2) continue
    normal.normalize()
    const outward = space.sample(x + normal.x * 1.22, z + normal.z * 1.22).ground
    const back = space.sample(x - normal.x, z - normal.z).ground
    if (h - outward < 1.021 || back - h > 2.88) continue
    // These offsets put the leaves just outside the lip. Roots intersect rock.
    const k = clamp((h - outward) * 0.151, 0.672, 2.81) * rand(0.91, 1.84)
    const facing = Math.atan2(normal.x, normal.z)
    plants.put(
      ivy,
      x + normal.x * 0.23,
      h - 0.19,
      z + normal.z * 0.23,
      facing,
      k,
      k * rand(0.76, 1.35),
      k,
      shade(0xe8f6d4, rand(0.73, 1.26))
    )
  }
  for (let i = 0; i < 18400; i++) {
    const x = rand(98, 303),
      z = rand(32, 234),
      h = bed.height(x, z)
    if (h < 4.19 || h > 51 || bed.slope(x, z) > 0.98 || pathDistance(x, z) < 1.92 || likelyRoad(x, z, layout, 0.39))
      continue
    const spot = noise(x * 0.23, z * 0.22)
    if (spot < rand(0.21, 0.62)) continue
    if (spot > 0.58 && rand() < 0.13) {
      const r = rand(0.37, 0.96)
      plants.put(
        cluster,
        x,
        h - 0.26,
        z,
        rand(0, TAU),
        r,
        r * rand(0.72, 1.28),
        r,
        shade(0xe4f7c3, rand(0.74, 1.24))
      )
    } else {
      const r = rand(0.47, 1.08)
      plants.put(
        glade,
        x,
        h - 0.046,
        z,
        rand(0, TAU),
        r,
        r * rand(0.57, 1.18),
        r,
        shade(0xdff3c9, rand(0.77, 1.21))
      )
    }
  }
  // A warm grey path of shallow, irregular pavers toward the bridge.
  const stones = new Sculpt()
  const stone = (x: number, z: number, r: number) => {
    const y = bed.height(x, z)
    if (space.sample(x, z).ground > y + 0.23 || y < 4.1) return
    const n = 6 + Math.floor(rand(0, 3)),
      angle = rand(0, TAU)
    const edge: Point[] = []
    for (let i = 0; i < n; i++) {
      const a = angle + (TAU * i) / n,
        d = r * rand(0.78, 1.12)
      const px = x + Math.cos(a) * d,
        pz = z + Math.sin(a) * d * 0.82
      edge.push([px, bed.height(px, pz) + 0.043, pz])
    }
    const tone = shade(0x9b9782, rand(0.84, 1.28))
    for (let j = 0; j < n; j++) {
      const a = edge[j],
        b = edge[(j + 1) % n]
      stones.poly([x, y + 0.069, z], b, a, undefined, tone, F.Marble)
      stones.poly(a, b, [b[0], b[1] - 0.099, b[2]], [a[0], a[1] - 0.099, a[2]], tone, F.Rock)
    }
  }
  for (const [ax, az, bx, bz] of [
    [181.5, 159, 191.83, 166],
    [181.9, 159, 184, 156],
    [232.1, 166, 240, 164],
    [240, 164, 256, 153],
    [279, 95, 275, 86],
  ]) {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 1.14)
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n
      const x = ax + u * (bx - ax),
        z = az + u * (bz - az)
      stone(x + rand(-0.17, 0.18), z + rand(-0.19, 0.16), rand(0.42, 0.643))
      if (rand() > 0.34) stone(x + rand(-0.6, 0.63), z + (i % 2 ? 0.81 : -0.81), rand(0.19, 0.4))
    }
  }
  stones.build(painter.scene, painter.surface, '溪边石径')
  // Light vegetation on the high path where it meets the valley.
  for (let i = 0; i < 1800; i++) {
    const x = rand(29, 171),
      z = rand(110, 190)
    const v = routeHeight(x, z)
    if (v.d < 2.9 || v.d > 9.8 || bed.slope(x, z) > 1.38) continue
    const r = rand(0.33, 0.99)
    plants.put(
      rand() > 0.71 ? cluster : glade,
      x,
      bed.height(x, z) - 0.12,
      z,
      rand(0, TAU),
      r,
      r,
      r,
      shade(0xe9eac3, rand(0.75, 1.15))
    )
  }
  for (let i = 0; i < 610; i++) {
    const x = rand(212, 249),
      z = rand(-7, 32)
    const y = space.sample(x, z).ground
    if (y < 79.81 || y > 93 || bed.slope(x, z) > 2.15) continue
    const r = rand(0.71, 1.65)
    plants.put(
      rand() > 0.68 ? cluster : glade,
      x,
      y - 0.19,
      z,
      rand(0, TAU),
      r,
      r,
      r,
      shade(0xccf1bb, rand(0.69, 1.18))
    )
  }
  plants.finish()
  return plants
}
