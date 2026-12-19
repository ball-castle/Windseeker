import { test } from 'node:test'
import assert from 'node:assert/strict'
import { crossing, Trial, clockText, gates, trialStart } from '../src/course'
import { v3 } from '../src/math'
import { layout } from '../src/layout'
import { Space } from '../src/space'
import { geology } from '../src/geology'
import type { Painter } from '../src/renderer'
import * as T from 'three'

test('swept gates detect rapid passes from either side without collecting a near miss', () => {
  for (const gate of gates) {
    const center = v3(gate.x, gate.y - 0.93, gate.z)
    const a = center.clone().addScaledVector(gate.normal, -4)
    const b = center.clone().addScaledVector(gate.normal, 6)
    assert.ok(Math.abs(crossing(a, b, gate) - 0.4) < 1e-6)
    assert.ok(Math.abs(crossing(b, a, gate) - 0.6) < 1e-6)
    a.y += gate.radius + 1
    b.y += gate.radius + 1
    assert.equal(crossing(a, b, gate), -1)
  }
})
test('the course starts timing on the first pass and cancels in place', () => {
  const trial = new Trial()
  trial.begin()
  trial.advance(17, trialStart, true)
  assert.equal(trial.elapsed, 0)
  trial.advance(1, { ...gates[0], y: gates[0].y - 0.93 }, false)
  assert.equal(trial.passed, 0)
  trial.cancel()
  assert.equal(trial.current, undefined)
  trial.begin()
  for (const [i, g] of gates.entries()) {
    const result = trial.advance(1, { x: g.x, y: g.y - 0.93, z: g.z }, true)
    assert.equal(result, i === gates.length - 1 ? 'finish' : 'pass')
  }
  assert.equal(trial.active, false)
  assert.equal(trial.elapsed, gates.length - 1)
  assert.equal(clockText(91.67), '01:31.67')
  assert.equal(clockText(0.14), '00:00.14')
})
test('each aerial corridor clears the actual terrain, rocks and roofs', () => {
  const s = new Space(),
    plan = layout(s)
  const painter = { scene: new T.Scene(), surface: new T.MeshBasicMaterial() } as unknown as Painter
  geology(painter, s, plan)
  let prev = trialStart
  for (const [i, g] of gates.entries()) {
    const n = g.normal
    for (let j = 0; j <= 60; j++)
      for (const side of [-4, 0, 4]) {
        const t = j / 60
        const x = prev.x + (g.x - prev.x) * t + n.z * side
        const z = prev.z + (g.z - prev.z) * t - n.x * side
        const y = prev.y + (g.y - prev.y) * t
        assert.ok(s.sample(x, z).ground + 6.5 < y, 'approach to ' + (i + 1))
      }
    for (let j = -80; j <= 80; j++) {
      const v = (g.radius * j) / 80
      const y = g.y - Math.sqrt(Math.max(0, g.radius * g.radius - v * v))
      assert.ok(s.sample(g.x + n.z * v, g.z - n.x * v).ground + 0.85 < y, 'lower rim of ' + (i + 1))
    }
    prev = { x: g.x, y: g.y, z: g.z, yaw: 0, pitch: 0 }
  }
})
