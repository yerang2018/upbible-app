import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createBibleIndex } from './bible-model.ts';
import { bookRange, isFinished, passesEnd, portionFrom, portionOn, readVerse, restoreDaily, secondsOf, streakOf } from './daily-reading.ts';

const { verses } = createBibleIndex(JSON.parse(readFileSync(new URL('../data/krv.json', import.meta.url), 'utf8')));
const mark = verses.findIndex(verse => verse.bookName === '마가복음');

test('66권 모두 빠짐없이 3분 안팎으로 나뉩니다', () => {
  for (let at = 0; at < verses.length;) {
    const { from, to } = portionFrom(verses, at, '2027-01-01');
    assert.equal(from, at);
    assert.equal(verses[from].bookId, verses[to].bookId);
    const seconds = verses.slice(from, to + 1).reduce((sum, verse) => sum + secondsOf(verse.text), 0);
    assert.ok(seconds < 270, `${verses[from].id} ${seconds}초`);
    if (to !== bookRange(verses, from)[1]) assert.ok(seconds >= 180);
    at = to + 1;
  }
});

test('마지막 절 다음으로 넘기면 끝나고, 다음 날은 이어서 시작합니다', () => {
  let state = { portion: null, days: [] };
  const portion = portionOn(state, verses, mark, '2027-01-01');
  assert.equal(portion.from, mark);
  assert.equal(passesEnd(portion, portion.to + 1), false);
  for (let index = portion.from; index <= portion.to; index += 1) state = readVerse(state, state.portion ?? portion, index);
  assert.ok(isFinished(state.portion));
  assert.ok(passesEnd(state.portion, portion.to + 1));
  assert.deepEqual(state.days, ['2027-01-01']);
  assert.equal(portionOn(state, verses, mark, '2027-01-03').from, portion.to + 1);
});

test('다 못 읽은 날도 읽은 날이고, 읽은 다음 절부터 이어집니다', () => {
  const first = portionOn({ portion: null, days: [] }, verses, mark, '2027-01-01');
  const state = readVerse({ portion: null, days: [] }, first, mark);
  assert.equal(streakOf(state.days, '2027-01-01'), 1);
  assert.equal(portionOn(state, verses, mark, '2027-01-02').from, mark + 1);
});

test('연속 일수는 오늘 읽기 전에는 어제까지 세고, 하루 빠지면 다시 셉니다', () => {
  const days = ['2026-12-30', '2026-12-31', '2027-01-01'];
  assert.equal(streakOf(days, '2027-01-01'), 3);
  assert.equal(streakOf(days, '2027-01-02'), 3);
  assert.equal(streakOf(days, '2027-01-03'), 0);
});

test('성경 끝에서는 처음으로 돌아가고, 깨진 기록은 버립니다', () => {
  assert.equal(portionFrom(verses, verses.length, '2027-01-01').from, 0);
  assert.deepEqual(restoreDaily({ portion: { date: 'x' }, days: ['2027-01-01', 3] }, verses.length), { portion: null, days: ['2027-01-01'] });
  assert.deepEqual(restoreDaily(null, verses.length), { portion: null, days: [] });
});
