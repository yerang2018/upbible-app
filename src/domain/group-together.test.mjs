import assert from 'node:assert/strict';
import { test } from 'node:test';

import { nudgeText, readToday, streakNow, togetherDays } from './group-together.ts';

const today = '2026-12-30';
const reader = (day, verses, date) => ({ day, today: verses, date });

test('오늘 한 절이라도 읽은 사람만 오늘 읽은 것으로 봅니다', () => {
  assert.equal(readToday(reader(3, 12, today), today), true);
  assert.equal(readToday(reader(3, 0, today), today), false);
  assert.equal(readToday(reader(3, 12, '2026-12-29'), today), false);
  assert.equal(readToday(reader(3, 12, null), today), false);
});

test('이틀 넘게 소식이 없으면 연속이 끊긴 것으로 봅니다', () => {
  assert.equal(streakNow(reader(9, 0, '2026-12-28'), today), 9);
  assert.equal(streakNow(reader(9, 0, '2026-12-27'), today), 0);
  assert.equal(streakNow(reader(9, 0, null), today), 0);
});

test('함께 이어 온 날은 모두의 연속 가운데 가장 짧은 것입니다', () => {
  assert.equal(togetherDays([reader(12, 33, today), reader(23, 41, today), reader(15, 0, '2026-12-29')], today), 12);
});

test('한 사람이라도 끊기면 함께 이어 온 날은 0입니다', () => {
  assert.equal(togetherDays([reader(12, 33, today), reader(4, 0, null)], today), 0);
  assert.equal(togetherDays([reader(12, 33, today), reader(0, 0, today)], today), 0);
});

test('혼자 있는 방은 함께 이어 온 날을 세지 않습니다', () => {
  assert.equal(togetherDays([reader(12, 33, today)], today), 0);
  assert.equal(togetherDays([], today), 0);
});

test('같이 읽자는 한마디에는 친구의 별명과 방 이름이 들어갑니다', () => {
  const text = nudgeText('새벽', '수요일 소그룹');
  assert.match(text, /새벽 님/);
  assert.match(text, /수요일 소그룹/);
});
