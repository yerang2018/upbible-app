import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { topics } from '../data/topics.ts';
import { dailyVerseId, upcomingDates } from './daily-verse.ts';

test('같은 날은 같은 절, 다음 날은 다음 절이다', () => {
  const ids = ['a', 'b', 'c'];
  const days = upcomingDates('2026-12-31', 4);
  assert.deepEqual(days, ['2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
  const picked = days.map(day => dailyVerseId(ids, day));
  assert.equal(new Set(picked.slice(0, 3)).size, 3);
  assert.equal(picked[3], picked[0]);
});
test('주제별 말씀은 모두 성경 데이터에 있고 중복이 없다', () => {
  const books = JSON.parse(readFileSync(new URL('../data/krv.json', import.meta.url)));
  for (const topic of topics) {
    assert.ok(topic.verses.length >= 15, topic.name);
    assert.equal(new Set(topic.verses).size, topic.verses.length);
    for (const id of topic.verses) {
      const [book, chapter, verse] = id.split(':');
      assert.ok(books.find(item => item.abbrev === book)?.chapters[chapter - 1]?.[verse - 1], id);
    }
  }
});
