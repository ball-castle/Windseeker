import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { layout } from '../src/layout'
import { Space } from '../src/space'
import { Motion, emptyControls } from '../src/motion'
import { WALK_SPEED } from '../src/scale'
import { polar, landing, start, span } from '../src/spiral'
import { chambers, houseName, localPoint } from '../src/chambers'
import { geology } from '../src/geology'
import { furnishing } from '../src/interiors'
import type { Painter } from '../src/renderer'
const space = new Space()
const plan = layout(space)
const scene = new T.Scene()
const painter = {
  scene,
  surface: new T.MeshBasicMaterial(),
  shared: { roomShadow: { value: null } },
} as unknown as Painter
geology(painter, space, plan)
furnishing(painter, plan, space)
const rooms = plan.halls.flatMap((h) => chambers(h))
const downstairs = rooms.filter((r) => r.i === 0)
test('walk to the top of every spiral stair and back down without flight or jumping', () => {
  const failures: unknown[] = []
  for (const r of downstairs) {
    if (!r.stair) continue
    const { h, stair } = r,
      levels = chambers(h)
    const p = new Motion(space)
    const points: [number, number, number][] = []
    const { axis } = stair
    const entry = start - landing * 0.5
    points.push([0, h.y, r.b + 1.21], [0, r.floor, r.b - 0.875])
    const first = polar(entry, axis, r.floor)
    points.push(first)
    for (const f of levels.slice(0, -1)) {
      const next = levels[f.i + 1]
      for (let i = 0; i <= 64; i++) {
        const a = (i * Math.PI) / 32
        const y = f.floor + (next.floor - f.floor) * Math.min(1, a / span)
        points.push(polar(start + a, axis, y))
      }
    }
    points.pop()
    const top = levels.at(-1)!
    points.splice(-3)
    points.push(polar(entry, axis, top.floor))
    points.push(polar(entry, stair.outer + 0.53, top.floor))
    p.reset({ x: h.x, z: h.z + r.b + 1.21, y: r.floor, yaw: 0, pitch: 0.14 })
    let err = false
    for (const [x, y, z] of points.concat(points.slice(0, -1).reverse())) {
      const dx = h.x + x - p.pos.x,
        dz = h.z + z - p.pos.z
      p.yaw = Math.atan2(dx, -dz)
      const frames = Math.round((Math.hypot(dx, dz) / WALK_SPEED) * 60)
      for (let k = 0; k < frames + 12; k++) {
        p.tick(1 / 60, { ...emptyControls(), z: k < frames ? 1 : 0 })
        if (p.mode !== 'ground') err = true
      }
      if (err || Math.hypot(p.pos.x - x - h.x, p.pos.z - z - h.z, p.pos.y - y) > 0.195) {
        failures.push({
          hall: h.plaque,
          want: [x, y, z],
          actual: [p.pos.x - h.x, p.pos.y, p.pos.z - h.z],
          airborne: err,
        })
        break
      }
    }
  }
  assert.deepEqual(failures, [])
})
test('the balustrade protects each upper gallery while its stair landing stays open', () => {
  for (const { h, i, stair, floor } of rooms) {
    if (!i || !stair) continue
    const walkInward = (theta: number) => {
      const [dx, , dz] = polar(theta, 1, 0)
      const radius = stair.outer + 0.64
      const pos = new T.Vector3(h.x + dx * radius, floor, h.z + dz * radius)
      for (let k = 0; k < 24; k++) {
        const { ground } = space.move(pos, -dx * 0.052, -dz * 0.052, false, 0)
        assert.ok(Math.abs(ground - floor) < 0.02, houseName(h) + ' ' + i)
      }
      return Math.hypot(pos.x - h.x, pos.z - h.z)
    }
    for (const a of [0.17, 0.43, 0.68]) {
      assert.ok(walkInward(start + a * span) > stair.outer + 0.15, houseName(h) + ' ' + i)
    }
    assert.ok(walkInward(start - landing * 0.5) < stair.outer - 0.4, houseName(h) + ' ' + i)
  }
})
test('a player can walk through every closed-building entrance and approach the atrium', () => {
  const p = new Motion(space)
  const mistakes = []
  for (const r of downstairs) {
    const { h, b } = r
    const { x, z } = localPoint(h, 0, b + 1.94)
    p.reset({ x, z, y: h.y, yaw: -h.yaw, pitch: 0.01 })
    const distance = b + 1.55
    for (let j = 0; j < Math.ceil((distance * 60) / WALK_SPEED); j++) p.tick(1 / 60, { ...emptyControls(), z: 1 })
    if (Math.abs(p.pos.y - r.floor) > 0.04 || Math.hypot(p.pos.x - h.x, p.pos.z - h.z) > 0.89)
      mistakes.push({ name: houseName(h), goal: [h.x, r.floor, h.z], actual: p.pos.toArray() })
  }
  assert.deepEqual(mistakes, [])
})
test('every tower has a continuous open shaft with landings on the upper levels', () => {
  const mistakes = []
  for (const r of downstairs) {
    if (!r.well) continue
    const h = r.h
    const p = new Motion(space)
    p.reset({ x: h.x, y: r.floor, z: h.z, yaw: 0, pitch: 0.15 })
    for (let j = 0; j < 250; j++) p.tick(1 / 60, { ...emptyControls(), lift: 1, fly: j === 0, fast: true })
    const top = chambers(h).at(-1)!
    if (p.pos.y < top.floor || p.pos.y > top.ceil)
      mistakes.push({ name: houseName(h), top: top.floor, actual: p.pos.toArray() })
    for (const f of chambers(h).slice(1)) {
      const z = h.z + f.gap + 0.52
      const sample = space.sample(h.x, z, f.floor)
      if (Math.abs(sample.ground - f.floor) > 0.03) mistakes.push([houseName(h), f.i, f.floor, sample])
    }
    for (let j = 0; j < 330; j++) p.tick(1 / 60, { ...emptyControls(), fly: j === 0 })
    if (Math.abs(p.pos.y - r.floor) > 0.04 || p.mode !== 'ground')
      mistakes.push([houseName(h), 'return', p.pos.toArray()])
  }
  assert.deepEqual(mistakes, [])
})
test('all room assets have valid normals, texture coordinates and index buffers', () => {
  const meshes = new Set<T.BufferGeometry>()
  scene.traverse((o) => {
    if (!(o instanceof T.Mesh) || meshes.has(o.geometry)) return
    const g = o.geometry as T.BufferGeometry
    meshes.add(g)
    for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite), o.name)
    assert.ok(g.index?.array.every((i) => i < g.getAttribute('position').count))
  })
  assert.ok(meshes.size > 25)
})
