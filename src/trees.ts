import * as T from 'three'
import { pathDistance } from './land'
import { clamp, dist, noise, rng, TAU, v3 } from './math'
import { Finish as F, Sculpt, type Point, paint, shade } from './mesh'
import { Plant, tuft } from './botany'
import { Scatter } from './scatter'
import { brass, white, stone, alabaster } from './stone'
import type { Space } from './space'
import type { Crag } from './geology'
import type { Painter } from './renderer'
import type { Layout } from './layout'

type Species = 'pine' | 'juniper' | 'plum' | 'peach' | 'maple' | 'green' | 'yellow'
const crowns: Record<Species, [Plant, number, number]> = {
  pine: [Plant.Pine, 0x1d4639, 0x568058],
  juniper: [Plant.Cypress, 0x19433b, 0x447c61],
  maple: [Plant.Maple, 0x96342b, 0xf48639],
  plum: [Plant.Blossom, 0xc9516a, 0xffc4d1],
  peach: [Plant.Blossom, 0xe98d9e, 0xffe6e8],
  green: [Plant.Broad, 0x395d2e, 0x92ab53],
  yellow: [Plant.Broad, 0xcb761b, 0xfce263],
}
const pt = (p: T.Vector3): Point => [p.x, p.y, p.z]

function tree(species: Species, seed: number, detail: boolean) {
  const g = new Sculpt(),
    rand = rng(seed)
  const [kind, shadow, lit] = crowns[species]
  const pine = species === 'pine' || species === 'juniper'
  const flower = species === 'peach' || species === 'plum'
  const barkTint = pine ? 0x48332c : flower ? 0x503530 : 0x514036
  const growth = rand(-0.25, 0.29),
    slope = rand(-0.23, 0.22)
  const crown = pine ? 0.88 : 0.79
  const radius = pine ? 0.046 : 0.053
  const trunk: T.Vector3[] = []
  const stages = detail ? 9 : 5
  const tube = (a: T.Vector3, b: T.Vector3, r: number, q: number, s = 5) => {
    const dir = v3()
      .subVectors(b, a)
      .normalize()
      .multiplyScalar(r * 0.21)
    g.rod(pt(a.clone().sub(dir)), pt(b.clone().add(dir)), r, barkTint, F.Bark, s, q, false)
  }
  for (let i = 0; i <= stages; i++) {
    const t = i / stages
    const w = Math.pow(t, 1.4)
    const x = growth * w + 0.043 * Math.sin(t * 11.6) + rand(-0.033, 0.033) * t
    const z = slope * w + 0.022 * Math.sin(t * 9.5) + rand(-0.046, 0.046) * t
    const a = v3(x, crown * t - 0.053 * (1 - t), z)
    trunk.push(a)
    if (i > 0) {
      const r = radius * (1 - (i - 1) / stages) ** 1.28
      const r2 = radius * (1 - t) ** 1.28
      tube(trunk[i - 1], a, r * (i === 1 ? 1.73 : 1), r2 * (1 + rand(0, 0.22)), detail ? 9 : 5)
    }
  }
  if (detail)
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + rand(-0.17, 0.17)
      const u = v3(Math.cos(a), 0, Math.sin(a))
      const q = trunk[1].clone().multiplyScalar(0.84)
      const m = u.clone().multiplyScalar(0.066).setY(0.015)
      tube(q, m, 0.031, 0.024, 6)
      tube(m, u.multiplyScalar(rand(0.086, 0.158)).setY(-0.021), 0.024, 0.005, 6)
    }
  function leaves(x: number, y: number, z: number, r: number, b: number) {
    const size = pine ? 0.94 : 1.05
    const n = detail ? (pine ? 11 : 8) : 4
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU)
      const q = i === 0 ? 0 : rand(0.11, 0.57) * r
      const dx = Math.sin(a) * q,
        dz = Math.cos(a) * q,
        dy = rand(-0.34, 0.34) * r * (pine ? 0.41 : 1)
      const dimension = r * rand(0.91, 1.75) * size
      const tilt = pine ? rand(0.56, 1.57) : rand(-0.76, 1.48)
      const tint = paint(shadow)
        .clone()
        .lerp(paint(lit), clamp(0.45 + (dy / r) * 0.97 + rand(-0.35, 0.35) + 0.14 * (y - 0.5)))
      tuft(
        g,
        kind,
        x + dx,
        y + dy,
        z + dz,
        dimension,
        dimension * (pine ? 0.54 : 0.87),
        a,
        tilt,
        tint,
        b * rand(0.77, 1.16),
        detail ? 0.055 : 0
      )
    }
  }
  const branches = detail ? (pine ? 14 : 12) : pine ? 9 : 6
  for (let j = 0; j < branches; j++) {
    const t = j / branches
    const parent = trunk[Math.round((0.32 + t * 0.57) * stages)]
    const a = 2.39996 * j + rand(-0.34, 0.34)
    const span = (pine ? 0.418 : 0.44) * (1 - t * (pine ? 0.68 : 0.41)) * rand(0.71, 1.16)
    const rise = pine ? rand(0.039, 0.115) : rand(0.18, 0.34)
    const outward = v3(Math.sin(a), 0, Math.cos(a)),
      side = v3(-outward.z, 0, outward.x)
    const joint = parent
      .clone()
      .addScaledVector(outward, span * 0.42)
      .addScaledVector(side, rand(-0.052, 0.052))
    joint.y += pine ? rand(-0.044, 0.023) : rise * 0.28
    const tip = parent.clone().addScaledVector(outward, span)
    tip.y += rise
    const radius = pine ? 0.017 : 0.022,
      r = radius * (1 - t * 0.72)
    if (detail) {
      tube(parent, joint, r, r * 0.71, 6)
      const q = joint.clone().lerp(tip, 0.61).addScaledVector(side, rand(-0.028, 0.028))
      q.y -= 0.022
      tube(joint, q, r * 0.8, r * 0.43)
      tube(q, tip, r * 0.43, 0.0019)
      const n = pine ? 4 : 3
      for (let k = 0; k < n; k++) {
        const s = k % 2 ? 1 : -1
        const root = joint.clone().lerp(q, k / n)
        const b = root
          .clone()
          .addScaledVector(side, rand(0.05, 0.144) * s)
          .addScaledVector(outward, 0.056)
        b.y += pine ? rand(0.046, 0.112) : rand(0.101, 0.203)
        const m = root.clone().lerp(b, 0.55).addScaledVector(outward, -0.026)
        tube(root, m, r * 0.52, r * 0.3)
        tube(m, b, r * 0.3, 0.0017)
        leaves(b.x, b.y, b.z, pine ? rand(0.081, 0.157) : rand(0.112, 0.198), rand(0.67, 0.97))
      }
    } else tube(parent, tip, r, 0.003, 4)
    leaves(tip.x, tip.y, tip.z, rand(0.13, 0.21) * (detail ? 0.86 : 1.25), 1)
  }
  const end = trunk[stages]
  if (pine) tube(trunk[stages - 1], end.clone().add(v3(0.019, 0.113, 0.008)), 0.011, 0.0025)
  leaves(end.x, end.y + 0.024, end.z, pine ? 0.21 : 0.32, 1.085)
  return g.geometry()
}
function thicket(seed: number) {
  const g = new Sculpt(),
    rand = rng(seed)
  const bark = 0x43382f
  for (let i = 0; i < 4; i++) {
    const a = i * 2.34
    const x = i ? Math.sin(a) * 0.28 : 0,
      z = i ? Math.cos(a) * 0.29 : 0
    const scale = i ? rand(0.57, 0.86) : 1
    g.rod([x, -0.14, z], [x, 0.86 * scale, z], 0.031 * scale, bark, F.Bark, 4, 0.007, false)
    for (let j = 0; j < 4; j++) {
      const y = (0.34 + j * 0.155) * scale,
        r = 0.35 - j * 0.053
      const col = paint(0x164535).clone().lerp(paint(0x568653), rand(0.16, 0.76))
      for (let k = 0; k < 3; k++) {
        const p = k * 2.095 + j * 0.53
        tuft(
          g,
          Plant.Cypress,
          x + Math.cos(p) * r * 0.24,
          y,
          z + Math.sin(p) * r * 0.24,
          r * 1.94 * scale,
          r * 1.5 * scale,
          p,
          rand(0.27, 1.3),
          col,
          0.7 + j * 0.1,
          0
        )
      }
    }
  }
  return g.geometry()
}

export function trees(painter: Painter, space: Space, layout: Layout, outcrops: Crag[]) {
  const scatter = new Scatter(painter.scene, 109),
    rand = rng(121032)
  const models = new Map<string, ReturnType<typeof scatter.template>>()
  function instance(type: Species, detail: boolean, seed: number) {
    const key = type + (detail ? 'tree' : 'copse') + seed
    let prefab = models.get(key)
    if (!prefab) {
      prefab = scatter.template(
        tree(type, 9575 + seed * 732 + (detail ? 551 : 0), detail),
        painter.plants,
        key,
        detail ? 271 : 333
      )
      models.set(key, prefab)
    }
    return prefab
  }
  const terraceTrees = new Sculpt()
  const flowers: Point[] = []
  const scatterTree = (
    species: Species,
    x: number,
    y: number,
    z: number,
    h: number,
    detail = true,
    pot = false,
    angle = rand(0, TAU)
  ) => {
    const r = h * rand(0.82, 1.09)
    if (pot) {
      const k = clamp(h * 0.156, 0.92, 2.7)
      terraceTrees.cylinder(x, y + 0.14, z, k, 0.28, stone, F.Marble, 12, k * 0.95)
      terraceTrees.cylinder(x, y + 0.317, z, k * 0.94, 0.15, alabaster, F.Marble, 12, k * 0.975)
      terraceTrees.cylinder(x, y + 0.428, z, k, 0.091, brass, F.Gold, 12, k * 0.978)
      terraceTrees.cylinder(x, y + 0.524, z, k * 0.966, 0.12, white, F.Marble, 12)
      terraceTrees.cylinder(x, y + 0.601, z, k * 0.85, 0.072, 0x505537, F.Rock, 12)
      space.pole(x, z, k * 0.93, y, y + 0.63)
      y += 0.58
    }
    const seed = detail && rand() > 0.5 ? 1 : 0
    scatter.put(instance(species, detail, seed), x, y, z, angle, r, h, r, shade(0xffffff, rand(0.78, 1.16)))
    if (detail) space.pole(x, z, 0.039 * h, y, y + h * 0.38, false)
    if (species === 'peach' || species === 'plum' || species === 'maple') flowers.push([x, y + 0.68 * h, z])
  }
  const garden = (species: Species, x: number, z: number, y: number, h: number, angle?: number) =>
    scatterTree(species, x, y, z, h, true, true, angle)
  garden('pine', -11.3, 22.4, 112, 10.8, 1.27)
  garden('peach', 10.9, 22.6, 112, 9.86, -0.6)
  garden('plum', -12.6, 54, 112, 8.4)
  garden('pine', 11.6, 66, 112, 10.3)
  for (const s of [-1, 1]) {
    garden(s > 0 ? 'pine' : 'plum', s * 29.9, -36.18, 118, 5.5)
    garden('pine', s * 56.97, -36.52, 118, 6.72)
    garden('peach', s * 32.3, -64.75, 121, 9.72)
    garden('pine', s * 34.6, -117.6, 130, 9.87)
    garden('maple', s * 24.69, -159.4, 152, 10.3)
    garden('pine', s * 10.6 - 103, -66.1, 109, 6.74)
    garden(s > 0 ? 'plum' : 'pine', s * 17 + 101, -71, 132, 8.32)
  }
  garden('plum', -99, 33, 103, 5.87)
  garden('pine', -115.3, 16.8, 103, 7.16)
  const grove = scatter.template(thicket(1817), painter.plants, '远林', 468)
  // Ledges are planted at the higher of the two physically intersecting caps.
  for (const o of outcrops) {
    if (rand() > 0.67 || o.y < 17) continue
    const x = o.x,
      z = o.z
    if (likelyRoad(x, z, layout, 2.2)) continue
    if (x > 50 && x < 307 && z > 24 && z < 223 && pathDistance(x, z) < 2.6) continue
    const h = space.sample(x, z).ground
    const near = dist(x, z) < 213
    if (h - o.y > 2.4) continue
    const height = rand(2.61, 6.54) * clamp(o.size / 4, 0.5, 1.41)
    if (near && rand() < 0.39) scatterTree(rand() > 0.94 ? 'maple' : 'pine', x, h - 0.24, z, height, false)
    else scatter.put(grove, x, h - 0.19, z, rand(0, TAU), height, height, height, shade(0xffffff, rand(0.63, 1.12)))
  }
  for (let j = 0; j < 3500; j++) {
    const x = rand(-413, 395),
      z = rand(-368, 409)
    const h = space.land.height(x, z)
    if (h < 7.2 || h > 220 || space.land.slope(x, z) > 1.28) continue
    if (likelyRoad(x, z, layout, 3) || (x > 118 && x < 295 && z > 32 && z < 268)) continue
    if (noise(x * 0.033, z * 0.033) < 0.31) continue
    if (x > 206 && x < 259 && z > -20 && z < 46) continue
    const size = rand(3.9, 10.2)
    scatter.put(grove, x, h - 0.43, z, rand(0, TAU), size, size, size, shade(0xffffff, rand(0.62, 1.2)))
  }
  // The valley has warm broadleaf trees among the darker needle evergreens.
  for (let i = 0; i < 815; i++) {
    const x = rand(91, 330),
      z = rand(12, 262)
    const y = space.land.height(x, z)
    if (y < 5 || y > 76 || pathDistance(x, z) < 3.25 || space.land.slope(x, z) > 0.79) continue
    if (likelyRoad(x, z, layout, 3.1)) continue
    if (x > 106 && x < 188 && z > 125 && z < 200) continue
    if (x > 196 && x < 259 && z < 65) continue
    if (noise(x * 0.047, z * 0.043) < 0.44) continue
    const size = rand(4.86, 11.27)
    const species = rand() < 0.14 ? 'maple' : rand() < 0.55 ? 'green' : 'pine'
    scatterTree(species, x, y - 0.17, z, size, dist(x - 212, z - 115) < 109 && rand() < 0.18)
  }
  for (const [x, z, h, kind] of [
    [159, 150, 9, 'peach'],
    [183, 174, 9.2, 'maple'],
    [188, 157.6, 7.72, 'pine'],
    [188, 182, 10.52, 'pine'],
    [237, 156, 11, 'peach'],
    [244, 148, 7, 'plum'],
    [273, 102, 13.12, 'pine'],
    [266, 115, 8.76, 'plum'],
    [279, 78, 11.24, 'yellow'],
    [172, 66, 8.8, 'peach'],
    [160, 97, 7.31, 'pine'],
    [134, 122, 9.2, 'maple'],
    [117, 167, 10.8, 'pine'],
    [143, 167, 8.48, 'plum'],
    [132, 187, 9.4, 'maple'],
  ] as const) {
    const y = space.land.height(x, z)
    scatterTree(kind, x, y - 0.14, z, h)
  }
  for (const [x, z, h, kind] of [
    [219.7, 6, 6.91, 'pine'],
    [222.6, 18, 7.8, 'pine'],
    [217.3, 26.65, 5.88, 'maple'],
    [241.5, 15, 8.86, 'pine'],
    [241.9, 4, 5.9, 'plum'],
    [245, 27.73, 7.24, 'pine'],
  ] as const)
    scatterTree(kind, x, space.sample(x, z).ground - 0.34, z, h)
  terraceTrees.build(painter.scene, painter.surface, '花台')
  scatter.finish()
  return { scatter, flowers }
}
export function likelyRoad(x: number, z: number, layout: Layout, buffer: number) {
  for (const t of layout.terraces)
    if (Math.abs(t.x - x) < t.w * 0.5 + buffer && Math.abs(t.z - z) < t.d * 0.5 + buffer) return true
  for (const r of layout.roads) {
    const u = (x - r.x0) * r.dx + (z - r.z0) * r.dz
    if (u < -buffer || u > r.len + buffer) continue
    if (Math.abs((x - r.x0) * r.dz - (z - r.z0) * r.dx) < buffer + r.w * 0.5) return true
  }
  return false
}
