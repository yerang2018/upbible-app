import assert from 'node:assert/strict';
import { test } from 'node:test';

import { nudgeText } from './group-together.ts';
import { appLink, inviteText, quizShareText, streakShareText } from './share-text.ts';

const texts = [
  quizShareText({ number: 5, place: '마가복음 1장 1~13절', marks: [true, false, null] }),
  streakShareText({ title: '7일 목표 달성!', days: 7, linked: true, total: 231 }),
  streakShareText({ title: '5칸을 채웠습니다', days: 5, linked: false, total: 120 }),
  inviteText('수요일 소그룹', 'ABCDE12345'),
  nudgeText('새벽', '수요일 소그룹'),
];

test('보내는 글은 모두 앱스토어 주소로 끝납니다', () => {
  for (const text of texts) assert.ok(text.endsWith(appLink), text);
});

test('앱스토어 주소는 글마다 한 번만 들어갑니다', () => {
  for (const text of texts) assert.equal(text.split(appLink).length, 2, text);
});

test('퀴즈 결과는 답 대신 맞고 틀린 칸만 네모로 보여 줍니다', () => {
  const text = quizShareText({ number: 5, place: '마가복음 1장 1~13절', marks: [true, false, null] });
  assert.match(text, /🟦🟥⬜/);
  assert.match(text, /3문제를 풀었어요/);
  assert.match(text, /5번째 날 · 마가복음 1장 1~13절/);
});

test('한 번에 다 맞힌 날은 그렇게 말합니다', () => {
  assert.match(quizShareText({ number: 2, place: '', marks: [true, true] }), /2문제를 한 번에 다 맞혔어요!\n🟦🟦\n2번째 날\n/);
});

test('이어 온 날을 자랑할 때만 연속 일수를 말합니다', () => {
  assert.match(texts[1], /7일 연속으로 말씀을 읽고 있어요\. 지금까지 231절을 읽었습니다\./);
  assert.doesNotMatch(texts[2], /연속/);
  assert.match(texts[2], /지금까지 120절을 읽었습니다\./);
});

test('초대하는 글에는 방 이름과 초대 코드가 들어갑니다', () => {
  assert.match(texts[3], /수요일 소그룹\n초대 코드: ABCDE12345\n/);
});
