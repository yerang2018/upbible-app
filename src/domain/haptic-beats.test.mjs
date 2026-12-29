import assert from 'node:assert/strict';
import { test } from 'node:test';
import { beats, maxBeats } from './haptic-beats.ts';

test('진동은 무엇이든 두 번까지만 울리고, 이어지는 진동은 0.2초 안에 끝납니다', () => {
  assert.equal(maxBeats, 2);
  for (const [name, pattern] of Object.entries(beats)) {
    assert.ok(pattern.length >= 1 && pattern.length <= maxBeats, `${name}: ${pattern.length}번`);
    assert.equal(pattern[0][0], 0, `${name}: 첫 진동은 바로 울립니다`);
    assert.ok(pattern[pattern.length - 1][0] <= 200, `${name}: 너무 늦게 끝납니다`);
  }
});

test('정답과 오답, 축하는 손끝으로 구별됩니다', () => {
  const shape = name => JSON.stringify(beats[name]);
  assert.equal(new Set(['success', 'miss', 'finish'].map(shape)).size, 3);
  assert.notEqual(shape('select'), shape('light'));
  assert.notEqual(shape('light'), shape('press'));
});
