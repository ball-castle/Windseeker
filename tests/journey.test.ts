import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Journey, sites, first, valleyStart, closest } from '../src/journey'
import { Space, WALK_HEIGHT } from '../src/space'
import { layout } from '../src/layout'
import { Motion, emptyControls } from '../src/motion'

const space = new Space()
layout(space)
test('each journal point has an accessible ground contact and overhead clearance', () => {
  const player = new Motion(space)
  for (const a of sites) {
    const { ground } = space.sample(a.x, a.z, a.y)
    assert.ok(Math.abs(ground - a.y) < 0.19, JSON.stringify({ a, ground }))
    assert.ok(space.ceiling(a.x, a.z, a.y) - ground > WALK_HEIGHT, a.id)
    player.reset(a)
    player.tick(0.06, emptyControls())
    assert.ok(player.pos.distanceTo(a as any) < 0.16, JSON.stringify({ a, actual: player.pos }))
    assert.equal(closest(player.pos).nearest.id, a.id)
  }
})
test('only base camps and discovered sites allow travel, even without storage', () => {
  const j = new Journey()
  assert.equal(j.canTravel(first), true)
  assert.equal(j.canTravel(valleyStart), true)
  assert.equal(j.seen.size, 1)
  const gate = sites[1]
  assert.equal(j.canTravel(gate), false)
  j.target = gate
  assert.equal(j.visit(gate), true)
  assert.equal(j.visit(gate), false)
  assert.equal(j.target, undefined)
  assert.equal(j.canTravel(gate), true)
  for (const s of sites) j.visit(s)
  assert.equal(j.seen.size, sites.length)
})
test('stone fencing is solid but leaves both approaches to each bridge clear', () => {
  const p = new Motion(space)
  p.reset({ ...first, x: 6 })
  for (let i = 0; i < 150; i++) p.tick(1 / 60, { ...emptyControls(), z: 1, fast: true })
  assert.ok(p.pos.z > 18 && p.pos.z < 19.5, JSON.stringify(p.pos))
  p.reset(first)
  for (let i = 0; i < 210; i++) p.tick(1 / 60, { ...emptyControls(), z: 1, fast: true })
  assert.ok(p.pos.z < 10 && p.surface === 'wood')
})
