import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { letters } from '../src/content.ts'
import { art, ids, complete, scene, W, H } from '../src/scene.ts'
test('Each letter has a reachable sprite inside the room', () => {
  assert.deepEqual([...ids].sort(), Object.keys(letters).sort())
  for (const id of ids) {
    const [x, y, w, h] = scene[id]
    assert.ok(x - w / 2 >= 0 && x + w / 2 <= W && y - h >= 0 && y <= H)
    assert.ok(letters[id].body.trim() && letters[id].title && letters[id].name)
    const bytes = readFileSync('public/' + art(id))
    if (id !== 'window') {
      assert.ok(
        Math.abs(
          bytes.readUInt32BE(16) / bytes.readUInt32BE(20) / (w / h) - 1,
        ) < 0.02,
      )
      assert.ok(bytes.includes('tRNS') || bytes[25] === 6)
    }
  }
})
test('Midnight needs all eight unique letters and never requires the gift', () => {
  const required = ids.filter((id) => id !== 'gift')
  assert.equal(required.length, 8)
  assert.ok(complete(required))
  for (const item of required)
    assert.ok(!complete([...ids.filter((id) => id !== item), 'gift']))
})
