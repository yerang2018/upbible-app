import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { acts } from '../data/quiz/acts.ts';
import { genesis } from '../data/quiz/genesis.ts';
import { john } from '../data/quiz/john.ts';
import { luke } from '../data/quiz/luke.ts';
import { mark } from '../data/quiz/mark.ts';
import { matthew } from '../data/quiz/matthew.ts';
import { proverbs } from '../data/quiz/proverbs.ts';
import { romans } from '../data/quiz/romans.ts';
import { wordGroups } from '../data/quiz/words.ts';
import { createBibleIndex } from './bible-model.ts';
import { makeQuiz as make } from './quiz.ts';

const quizSize = 3, makeQuiz = (seen, date, verses, questions, size = quizSize) => make(seen, date, verses, questions, size);

const bible = createBibleIndex(JSON.parse(readFileSync(new URL('../data/krv.json', import.meta.url), 'utf8')));
const placed = (book, list) => list.map(written => ({ written, places: written.proofs.map(({ place }) => bible.positionOf(`${book}:${place}`)) }));
const ready = placed('mc', mark), start = bible.positionOf('mc:1:1'), end = bible.positionOf('mc:16:20');
const books = [
  { name: '마가복음', id: 'mc', list: mark, ready, start, end },
  { name: '누가복음', id: 'lc', list: luke, ready: placed('lc', luke), start: bible.positionOf('lc:1:1'), end: bible.positionOf('lc:24:53') },
  { name: '요한복음', id: 'jo', list: john, ready: placed('jo', john), start: bible.positionOf('jo:1:1'), end: bible.positionOf('jo:21:25') },
  { name: '사도행전', id: 'atos', list: acts, ready: placed('atos', acts), start: bible.positionOf('atos:1:1'), end: bible.positionOf('atos:28:31') },
  { name: '로마서', id: 'rm', list: romans, ready: placed('rm', romans), start: bible.positionOf('rm:1:1'), end: bible.positionOf('rm:16:27') },
  { name: '잠언', id: 'pv', list: proverbs, ready: placed('pv', proverbs), start: bible.positionOf('pv:1:1'), end: bible.positionOf('pv:31:31') },
  { name: '마태복음', id: 'mt', list: matthew, ready: placed('mt', matthew), start: bible.positionOf('mt:1:1'), end: bible.positionOf('mt:28:20') },
  { name: '창세기', id: 'gn', list: genesis, ready: placed('gn', genesis), start: bible.positionOf('gn:1:1'), end: bible.positionOf('gn:50:26') },
];
const range = (from, count) => Array.from({ length: count }, (_, at) => from + at);
const day = at => new Date(Date.UTC(2027, 0, 1 + at)).toISOString().slice(0, 10);

for (const { name, id, list, ready, start, end } of books) {
  test(`${name} 문제의 근거가 적힌 절에 그대로 있습니다`, () => {
    for (const { proofs } of list) for (const { place, words } of proofs) {
      const verse = bible.find(`${id}:${place}`);
      assert.ok(verse, `${place} 절이 없습니다`);
      assert.ok(words && verse.text.includes(words), `${place}에 "${words}"가 없습니다`);
    }
  });
  test(`${name} 문제마다 보기가 서로 다르고, 짝은 셋입니다`, () => {
    for (const question of list) {
      if (question.kind === 'choice') assert.equal(new Set([question.answer, ...question.wrong]).size, 3, question.ask);
      if (question.kind === 'match') {
        assert.equal(question.pairs.length, 3);
        assert.equal(new Set(question.pairs.map(pair => pair.left)).size, 3);
        assert.equal(new Set(question.pairs.map(pair => pair.right)).size, 3);
      }
    }
    // 정답만 길면 읽지 않고도 찍어 맞힐 수 있습니다.
    for (const question of list) if (question.kind === 'choice' && question.answer.length - Math.max(...question.wrong.map(text => text.length)) >= 8) assert.fail(`정답만 깁니다: ${question.ask}`);
    const truths = list.filter(question => question.kind === 'truth'), yes = truths.filter(question => question.ok).length;
    assert.ok(Math.abs(yes / truths.length - 0.5) < 0.1, `맞다 ${yes} / ${truths.length}`);
  });
  test(`${name} 어디에서 하루 분량을 읽어도 세 문제가 나오고, 내용 문제가 들어 있습니다`, () => {
    for (let from = start; from + 25 <= end + 1; from += 1) {
      const seen = range(from, 25), quiz = makeQuiz(seen, day(from), bible.verses, ready);
      assert.equal(quiz.length, quizSize);
      assert.equal(quiz[0].kind, 'choice', bible.verses[from].id);
      // 이름만 이어지는 족보(창세기 5, 10, 11, 36장)에는 비울 낱말이 모자라 내용 문제가 대신 나올 수 있습니다.
      if (id !== 'gn') assert.equal(quiz[1].kind, 'blank', bible.verses[from].id);
      assert.notEqual(quiz[2].kind, 'blank', bible.verses[from].id);
    }
  });
}
test('오늘 읽은 절에서만 냅니다', () => {
  for (let from = start; from < end - 40; from += 7) {
    const seen = new Set(range(from, 33));
    for (const { verse } of makeQuiz([...seen], day(from), bible.verses, ready)) assert.ok(seen.has(verse));
  }
});
test('고른 수만큼 문제가 나오고, 수를 바꿔도 앞 문제는 그대로입니다', () => {
  for (let from = start; from < end - 60; from += 11) {
    const seen = range(from, 40), most = makeQuiz(seen, day(from), bible.verses, ready, 10);
    assert.equal(most.length, 10, bible.verses[from].id);
    for (const size of [1, 2, 5]) assert.deepEqual(makeQuiz(seen, day(from), bible.verses, ready, size), most.slice(0, size));
  }
});
test('같은 날에는 같은 문제가 나옵니다', () => {
  const seen = range(start, 33);
  assert.deepEqual(makeQuiz(seen, '2027-01-05', bible.verses, ready), makeQuiz(seen, '2027-01-05', bible.verses, ready));
});
test('하루씩 번갈아 짝 맞추기와 맞다 아니다가 나옵니다', () => {
  const seen = range(start, 45);
  assert.deepEqual(new Set([0, 1].map(at => makeQuiz(seen, day(at), bible.verses, ready)[2].kind)), new Set(['match', 'truth']));
});
test('빈칸은 답이 하나이고, 채우면 본문 그대로입니다', () => {
  const group = word => wordGroups.findIndex(list => list.includes(word));
  let made = 0, asked = 0;
  for (let from = 0; from + 33 < bible.verses.length; from += 97) {
    const quiz = makeQuiz(range(from, 33), day(from), bible.verses, []);
    asked += quizSize; made += quiz.length;
    for (const question of quiz) {
      const { text } = bible.verses[question.verse];
      assert.equal(question.kind, 'blank');
      assert.equal(question.before + question.answer + question.after, text);
      assert.equal(new Set(question.options).size, 3);
      assert.deepEqual(question.options.filter(option => text.includes(option)), [question.answer]);
      assert.equal(new Set(question.options.map(group)).size, 1);
    }
  }
  assert.ok(made / asked > 0.98, `${made} / ${asked}`); // 이름만 이어지는 족보에서는 문제가 적을 수 있습니다.
});
test('낱말이 겹치지 않습니다', () => assert.equal(new Set(wordGroups.flat()).size, wordGroups.flat().length));
