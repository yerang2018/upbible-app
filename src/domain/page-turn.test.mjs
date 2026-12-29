import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultTurn, restoreTurn, tapped, turns, wordCurve } from './page-turn.ts';

test('넘기는 효과는 여섯 가지이고, 맨 위는 기본, 둘째는 착 붙는 카드이며, 고르지 않았으면 다이얼입니다', () => {
  assert.equal(turns.length, 6);
  assert.equal(new Set(turns.map(turn => turn.id)).size, 6);
  assert.deepEqual(turns.slice(0, 2).map(turn => turn.id), ['plain', 'snap']);
  assert.equal(restoreTurn('plain'), 'plain');
  assert.equal(defaultTurn, 'dial');
  for (const saved of [null, undefined, '', 'gather', 3]) assert.equal(restoreTurn(saved), 'dial');
  assert.equal(restoreTurn('calendar'), 'calendar');
  assert.equal(restoreTurn('shrink'), 'snap'); // 없앤 효과를 골라 둔 사람
});

test('다이얼은 절반을 넘는 순간, 카드는 자리 잡는 순간 한 번만 울립니다', () => {
  assert.equal(tapped('dial', 3.4, 3), null);
  assert.equal(tapped('dial', 3.6, 3), 4);
  assert.equal(tapped('dial', 3.9, 4), null);
  assert.equal(tapped('snap', 3.6, 3), null);
  assert.equal(tapped('snap', 3.97, 3), 4);
  assert.equal(tapped('snap', 3.03, 3), null);
});

test('어절은 자리 잡았을 때 모두 제자리에 다 보이고, 넘어가면 모두 사라집니다', () => {
  for (const order of [0, 0.3, 0.97]) {
    const { at, shown, shift } = wordCurve(order, 40);
    assert.ok(at.every((value, index) => index === 0 || value >= at[index - 1]), `${order}`);
    assert.ok(at[4] <= 0 && at[5] >= 0); // 지금 자리(0)에서는 나타나기가 끝났고 사라지기는 시작 전입니다.
    assert.deepEqual([shown[4], shown[5], shift[4] === 0, shift[5] === 0], [1, 1, true, true]);
    assert.deepEqual([shown[0], shown[9]], [0, 0]);
    assert.ok(at[0] >= -1 && at[9] <= 1);
  }
});
