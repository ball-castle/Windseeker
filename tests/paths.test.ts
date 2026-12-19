import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { layout } from '../src/layout'
import { SPRING, springChannel } from '../src/land'
import { geology } from '../src/geology'
import { grotto } from '../src/grotto'
import { Journey, hiddenPool, sites } from '../src/journey'
import { Space } from '../src/space'
import { Motion, emptyControls } from '../src/motion'
import { WALK_SPEED } from '../src/scale'
import type { Painter } from '../src/renderer'

const space = new Space(),
  plan = layout(space)
const painter = { scene: new T.Scene(), surface: new T.MeshBasicMaterial() } as unknown as Painter
geology(painter, space, plan)
grotto(painter, space)
test('the hidden altar can be approached on foot and revisited without changing the twelve-site count', () => {
  const j = new Journey(),
    m = new Motion(space)
  assert.equal(j.mapSites.includes(hiddenPool), false)
  m.reset({ x: 0, y: 4, z: -5, yaw: 0, pitch: -0.24 })
  assert.equal(m.surface, 'water')
  for (let i = 0; i < (13.3 * 60) / WALK_SPEED; i++) m.tick(1 / 60, { ...emptyControls(), z: 1 })
  assert.ok(m.pos.z < -17)
  assert.equal(m.pos.y, hiddenPool.y)
  assert.equal(m.surface, 'stone')
  assert.equal(j.locate(m.pos).arrived, hiddenPool)
  j.visit(hiddenPool)
  assert.equal(j.mapSites.length, sites.length + 1)
  assert.equal(j.count, 1)
  m.reset(hiddenPool)
  assert.equal(m.pos.y, hiddenPool.y)
  m.tick(1 / 60, { ...emptyControls(), fly: true })
  assert.equal(m.flying, true)
})
test('the high river and lower lake each have a walkable surface at the rendered height', () => {
  // The first few metres are buried under the headwall where the river starts.
  assert.equal(space.sample(230, -2, SPRING.y).surface, 'rock')
  for (let z = 1; z < 33; z += 0.5) {
    const { x } = springChannel(z)
    const contact = space.sample(x, z, SPRING.y)
    assert.equal(contact.surface, 'water')
    assert.equal(contact.ground, SPRING.y)
  }
  assert.equal(space.sample(231, 62, 7).ground, 4)
  const m = new Motion(space)
  m.reset({ x: 231, y: 99, z: 12, yaw: Math.PI, pitch: 0.12 }, true)
  m.tick(1 / 60, { ...emptyControls(), fly: true })
  for (let k = 0; k < 180; k++) m.tick(1 / 60, emptyControls())
  assert.equal(m.mode, 'ground')
  assert.equal(m.pos.y, SPRING.y)
  for (let k = 0; k < (18.5 * 60) / WALK_SPEED; k++) m.tick(1 / 60, { ...emptyControls(), z: 1 })
  assert.ok(m.pos.z > 30)
  assert.equal(m.pos.y, SPRING.y)
  assert.equal(m.surface, 'water')
  assert.ok(m.eye.y > SPRING.y)
})
test('roads remain clear of terrain and procedural cliff geometry along their full length', () => {
  const errors: string[] = []
  for (const r of plan.roads) {
    assert.ok(r.N > 0)
    let max = 0.19,
      where = ''
    for (let i = 0; i <= 200; i++)
      for (const off of [-0.62, 0, 0.62]) {
        const [x, y, z] = r.at(i / 200, off)
        const at = space.sample(x, z, y),
          diff = Math.abs(at.ground - y)
        if (diff > max) {
          max = diff
          where = JSON.stringify({ x, y, z, diff, material: at.surface })
        }
      }
    if (where) errors.push(where)
  }
  assert.deepEqual(errors, [])
})
test('a walking character traverses every road in both directions', () => {
  const m = new Motion(space)
  const errors = []
  for (const r of plan.roads)
    for (const sign of [-1, 1]) {
      const [x, y, z] = r.at(sign > 0 ? 0 : 1)
      const [endX, _, endZ] = r.at(sign > 0 ? 1 : 0)
      const yaw = Math.atan2(r.dx * sign, -r.dz * sign)
      m.reset({ x, y, z, yaw, pitch: 0.1 })
      for (let i = 0; i < Math.ceil((r.len / WALK_SPEED) * 30); i++) m.tick(1 / 30, { ...emptyControls(), z: 1 })
      if (Math.hypot(m.pos.x - endX, m.pos.z - endZ) > 0.57)
        errors.push({ start: [x, y, z], end: [endX, endZ], actual: m.pos.toArray() })
    }
  assert.deepEqual(errors, [])
})
test('generated cliffs have finite geometry and valid indices', () => {
  const seen = new Set<T.BufferGeometry>()
  painter.scene.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return
    const g = obj.geometry as T.BufferGeometry
    if (seen.has(g)) return
    seen.add(g)
    for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite))
    assert.ok(g.index!.array.every((i) => i < g.getAttribute('position').count))
  })
  assert.ok(seen.size >= 3)
})
