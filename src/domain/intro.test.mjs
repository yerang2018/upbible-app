import assert from 'node:assert/strict';
import { test } from 'node:test';
import { introDue, longAway } from './intro.ts';

test('인트로는 앱을 새로 켤 때마다 나옵니다', () => {
  assert.equal(introDue(null), true);
});

test('켜 둔 채 잠깐 다녀온 사람에게는 나오지 않고, 오래 떠나 있다 돌아오면 나옵니다', () => {
  assert.equal(introDue(60_000), false);
  assert.equal(introDue(longAway - 1), false);
  assert.equal(introDue(longAway), true);
  assert.equal(introDue(longAway * 9), true);
});
