import assert from 'node:assert/strict'
import { test } from 'node:test'
import { HOME, trail } from '../src/land'
import { layout } from '../src/layout'
import { Motion, emptyControls, type Controls } from '../src/motion'
import { Space, WALK_HEIGHT } from '../src/space'
import { RUN_SPEED, WALK_SPEED } from '../src/scale'

const space = new Space()
const world = layout(space)
function advance(m: Motion, seconds: number, controls: Partial<Controls> = {}, hz = 60) {
  const count = Math.ceil(seconds * hz)
  for (let i = 0; i < count; i++)
    m.tick(seconds / count, {
      ...emptyControls(),
      ...controls,
      fly: i === 0 && !!controls.fly,
      jump: i === 0 && !!controls.jump,
    })
}

test('walk and sprint across the hanging bridge and up the stairways', () => {
  const m = new Motion(space)
  assert.equal(m.pos.y, 112)
  advance(m, 1, { z: 1 })
  assert.ok(Math.abs(m.speed - WALK_SPEED) < 0.1)
  advance(m, 118 / RUN_SPEED, { z: 1, fast: true })
  assert.ok(m.pos.z < -89, JSON.stringify(m.pos))
  assert.equal(m.pos.y, 130)
  assert.equal(m.mode, 'ground')
})
test('jump, second jump, hover, descend, walk again', () => {
  const m = new Motion(space)
  advance(m, 0.22, { jump: true })
  assert.equal(m.mode, 'jump')
  advance(m, 0.26, { jump: true, lift: 1 })
  assert.ok(m.flying)
  advance(m, 1.4)
  const h = m.pos.y
  advance(m, 2, { orbit: 1 })
  assert.ok(Math.abs(h - m.pos.y) < 0.003)
  assert.ok(Math.abs(m.yaw) > 4)
  advance(m, 2, { lift: -1 })
  assert.equal(m.mode, 'ground')
  assert.equal(m.pos.y, 112)
  advance(m, 1, { x: 1 })
  assert.ok(Math.abs(m.pos.x) > 1)
})
test('flight can be engaged and disengaged without jumping', () => {
  const m = new Motion(space)
  advance(m, 3, { fly: true, lift: 1 })
  assert.ok(m.pos.y > 140)
  advance(m, 5, { fly: true })
  assert.equal(m.mode, 'ground')
  assert.equal(m.pos.y, 112)
})
test('there is a walkable continuous downhill route from terrace to valley', () => {
  const m = new Motion(space)
  for (const [x, y, z] of trail) {
    const d = Math.hypot(m.pos.x - x, m.pos.z - z)
    m.yaw = Math.atan2(x - m.pos.x, m.pos.z - z)
    advance(m, d / RUN_SPEED, { z: 1, fast: true })
    advance(m, 0.5)
    assert.ok(m.pos.distanceTo({ x, y, z } as any) < 0.6, JSON.stringify({ p: m.pos, x, y, z }))
    assert.equal(m.mode, 'ground')
  }
})
test('stone bridge follows the arch over running water', () => {
  const m = new Motion(space)
  m.reset({ ...HOME, x: 192, z: 166, yaw: Math.PI * 0.5 })
  advance(m, 20.5 / RUN_SPEED, { z: 1, fast: true })
  assert.ok(m.pos.y > 10.9 && m.pos.y < 11.2, JSON.stringify(m.pos))
  advance(m, 20 / RUN_SPEED, { z: 1, fast: true })
  assert.ok(m.pos.x > 231 && Math.abs(m.pos.y - 7.6) < 0.25)
  assert.equal(m.mode, 'ground')
})
test('high-speed controls are independent of frame rate', () => {
  const traces = [24, 30, 60, 144].map((hz) => {
    const m = new Motion(space)
    advance(m, 1.5, { fly: true, lift: 1, fast: true }, hz)
    advance(m, 2, { z: 1, x: 1, fast: true }, hz)
    advance(m, 1, {}, hz)
    return m.pos
  })
  for (const p of traces) assert.ok(p.distanceTo(traces[0]) < 0.16)
})
test('all road midpoints have matching floor heights', () => {
  for (const r of world.roads) {
    const [x, y, z] = r.at(0.5)
    const g = space.sample(x, z, y).ground
    assert.ok(Math.abs(y - g) < 0.12, JSON.stringify({ x, y, z, g }))
  }
})
test('takeoff under the suspended bridge stops at the timbers, then clears the side', () => {
  const m = new Motion(space)
  m.reset({ ...HOME, y: 100, z: -8 }, true)
  const underside = space.ceiling(0, -8, m.pos.y)
  assert.ok(underside > 106 && underside < 115)
  advance(m, 2, { lift: 1, fast: true })
  assert.ok(Math.abs(m.pos.y + WALK_HEIGHT - underside) < 0.025)
  assert.equal(m.mode, 'flight')
  advance(m, 0.52, { x: 1 })
  assert.ok(m.pos.x > 4.1)
  advance(m, 2.1, { lift: 1 })
  assert.ok(m.pos.y > underside + 12)
})
test('the stone arch has enough space to walk on the water below it', () => {
  const m = new Motion(space)
  m.reset({ ...HOME, x: 212, z: 166, y: 4 })
  assert.equal(m.surface, 'water')
  assert.equal(m.pos.y, 4)
  advance(m, 5.6 / WALK_SPEED, { z: 1 })
  assert.ok(m.pos.z < 161)
})
test('automatic landing brakes at the surface and can be cancelled', () => {
  const m = new Motion(space)
  m.reset({ ...HOME, y: 261 }, true)
  advance(m, 1.2, { fly: true })
  assert.ok(m.vel.y < -28)
  advance(m, 2, { fly: true })
  assert.ok(m.flying && Math.abs(m.vel.y) < 0.05)
  advance(m, 6, { fly: true })
  assert.equal(m.mode, 'ground')
  assert.equal(m.pos.y, HOME.y)
})
test('the central path runs through the celestial hall to the last peak', () => {
  const m = new Motion(space)
  advance(m, 189 / RUN_SPEED, { z: 1, fast: true })
  assert.ok(m.pos.z < -157, JSON.stringify(m.pos))
  assert.equal(m.mode, 'ground')
  assert.equal(m.pos.y, 152)
  advance(m, 189 / RUN_SPEED, { z: -1, fast: true })
  assert.ok(Math.abs(m.pos.z - HOME.z) < 1.2, JSON.stringify(m.pos))
})
