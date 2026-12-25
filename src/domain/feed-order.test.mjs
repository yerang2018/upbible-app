import assert from 'node:assert/strict';
import test from 'node:test';
import { shuffled } from './feed-order.ts';

const ids = Array.from({ length: 200 }, (_, index) => `v${index}`);

test('랜덤 순서에도 모든 절이 한 번씩 들어 있고 원본은 바뀌지 않습니다', () => {
  const before = [...ids];
  assert.deepEqual([...shuffled(ids, 7)].sort(), [...ids].sort());
  assert.deepEqual(ids, before);
});
test('씨앗이 같으면 같은 순서, 다르면 다른 순서입니다', () => {
  assert.deepEqual(shuffled(ids, 7), shuffled(ids, 7));
  assert.notDeepEqual(shuffled(ids, 7), shuffled(ids, 8));
  assert.notDeepEqual(shuffled(ids, 7), ids);
});
test('빈 목록과 한 절도 처리합니다', () => {
  assert.deepEqual(shuffled([], 1), []);
  assert.deepEqual(shuffled(['a'], 1), ['a']);
});
