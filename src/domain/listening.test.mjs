import test from 'node:test';
import assert from 'node:assert/strict';
import { chapterAudio, deviceRate, isUnread, nextSpeed, readTimings, restoreChoice, speedLabel, speeds, verseAt, voices } from './listening.ts';

test('속도는 1배부터 2배까지 다섯 단계이고, 2배 다음은 1배로 돌아온다', () => {
  assert.deepEqual([...speeds], [1, 1.25, 1.5, 1.75, 2]);
  assert.equal(nextSpeed(1), 1.25);
  assert.equal(nextSpeed(1.75), 2);
  assert.equal(nextSpeed(2), 1);
  assert.equal(speedLabel(1.25), '1.25배');
});

test('목소리는 기본 목소리와 AI 목소리 네 가지다', () => {
  assert.deepEqual(voices.map(voice => voice.id), ['device', 'F5', 'F1', 'M5', 'M2']);
  assert.deepEqual(voices.filter(voice => voice.recorded).map(voice => voice.name), ['여성 1', '여성 2', '남성 1', '남성 2']);
});

test('저장한 선택을 되살리고, 쓸 수 없는 값은 안전한 값으로 바꾼다', () => {
  assert.deepEqual(restoreChoice(null, true), { voice: 'F5', speed: 1 });
  assert.deepEqual(restoreChoice(null, false), { voice: 'device', speed: 1 });
  assert.deepEqual(restoreChoice('{"voice":"M2","speed":1.5}', true), { voice: 'M2', speed: 1.5 });
  assert.deepEqual(restoreChoice('{"voice":"M2","speed":1.5}', false), { voice: 'device', speed: 1.5 });
  assert.deepEqual(restoreChoice('{"voice":"device","speed":3}', true), { voice: 'device', speed: 1 });
  assert.deepEqual(restoreChoice('{"voice":"남의 목소리","speed":"빠르게"}', true), { voice: 'F5', speed: 1 });
  assert.deepEqual(restoreChoice('깨진 값', true), { voice: 'F5', speed: 1 });
  assert.deepEqual(restoreChoice('null', false), { voice: 'device', speed: 1 });
});

test('기본 목소리의 속도 값은 배속이 오를수록 커지고, 아이폰은 따로 잰 값을 쓴다', () => {
  assert.equal(deviceRate(1, 'ios'), 1);
  assert.equal(deviceRate(2, 'ios'), 1.37);
  assert.equal(deviceRate(1, 'android'), 0.95);
  assert.equal(deviceRate(2, 'web'), 1.9);
  for (const platform of ['ios', 'android']) {
    const rates = speeds.map(speed => deviceRate(speed, platform));
    assert.deepEqual(rates, [...rates].sort((a, b) => a - b));
    assert.equal(new Set(rates).size, speeds.length);
  }
});

test('본문이 없는 절만 읽지 않는 절로 본다', () => {
  assert.equal(isUnread('(없음)'), true);
  assert.equal(isUnread('(18절에 포함되어 있음)'), true);
  assert.equal(isUnread(' (없음) '), true);
  assert.equal(isUnread('(셀라)'), false);
  assert.equal(isUnread('태초에 하나님이 천지를 창조하시니라'), false);
});

test('소리 파일 주소는 목소리, 구약·신약, 책과 장 번호로 정한다', () => {
  const base = 'https://example.com/audio';
  assert.deepEqual(chapterAudio(base, 'F5', 1, 1), { audio: `${base}/f5-ot/01-001.m4a`, timings: `${base}/timings/f5-01.json` });
  assert.deepEqual(chapterAudio(base, 'M2', 19, 119), { audio: `${base}/m2-ot/19-119.m4a`, timings: `${base}/timings/m2-19.json` });
  assert.equal(chapterAudio(base, 'F1', 39, 4).audio, `${base}/f1-ot/39-004.m4a`);
  assert.equal(chapterAudio(base, 'F1', 40, 1).audio, `${base}/f1-nt/40-001.m4a`);
  assert.equal(chapterAudio(base, 'M5', 66, 22).audio, `${base}/m5-nt/66-022.m4a`);
});

test('절 시작 시각은 모양이 맞을 때만 쓴다', () => {
  assert.deepEqual(readTimings({ voice: 'F5', book: 57, chapters: [[2418, 11516, 19582]] }), [[2418, 11516, 19582]]);
  assert.deepEqual(readTimings({ chapters: [[0, 10], [5, 5, 9]] }), [[0, 10], [5, 5, 9]]);
  assert.equal(readTimings(null), null);
  assert.equal(readTimings({}), null);
  assert.equal(readTimings({ chapters: [] }), null);
  assert.equal(readTimings({ chapters: [[]] }), null);
  assert.equal(readTimings({ chapters: [[10, 5]] }), null);
  assert.equal(readTimings({ chapters: [[0, '10']] }), null);
  assert.equal(readTimings({ chapters: [[-1, 10]] }), null);
  assert.equal(readTimings({ chapters: [[0, Number.NaN]] }), null);
  assert.equal(readTimings({ chapters: 'x' }), null);
});

test('재생 시각으로 지금 읽는 절을 찾는다', () => {
  const starts = [2400, 6100, 13500, 13500, 18300];
  assert.equal(verseAt(starts, 0), 0); // 장 소개를 읽는 동안은 첫 절
  assert.equal(verseAt(starts, 2400), 0);
  assert.equal(verseAt(starts, 6099), 0);
  assert.equal(verseAt(starts, 6100), 1);
  assert.equal(verseAt(starts, 13499), 1);
  assert.equal(verseAt(starts, 13500), 3); // 읽지 않는 절(시작 시각이 다음 절과 같음)은 건너뜀
  assert.equal(verseAt(starts, 999999), 4);
  assert.equal(verseAt([500], 0), 0);
});
