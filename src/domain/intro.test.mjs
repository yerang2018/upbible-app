import assert from 'node:assert/strict';
import { test } from 'node:test';
import { introDue, longAway } from './intro.ts';

test('인트로는 하루에 처음 켤 때 한 번만 나옵니다', () => {
  assert.equal(introDue(null, '2026-12-30', null), true);
  assert.equal(introDue('2026-12-29', '2026-12-30', null), true);
  assert.equal(introDue('2026-12-30', '2026-12-30', null), false);
});

test('날이 바뀌었어도 잠깐 다녀온 사람에게는 나오지 않습니다', () => {
  assert.equal(introDue('2026-12-29', '2026-12-30', 60_000), false);
  assert.equal(introDue('2026-12-29', '2026-12-30', longAway), true);
  assert.equal(introDue('2026-12-30', '2026-12-30', longAway * 9), false);
});
