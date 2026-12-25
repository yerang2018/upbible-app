import test from 'node:test';
import assert from 'node:assert/strict';
import { betterVoice, speechText } from './speech-text.ts';

const verse = (chapter, number) => ({ bookName: '창세기', chapter, verse: number, text: '본문' });

test('처음과 장이 바뀔 때만 어디를 읽는지 말한다', () => {
  assert.equal(speechText(verse(1, 3), true), '창세기 1장 3절. 본문');
  assert.equal(speechText(verse(1, 4), false), '본문');
  assert.equal(speechText(verse(2, 1), false), '창세기 2장. 본문');
});

test('시편은 장이 아니라 편으로 말한다', () => {
  const psalm = (chapter, number) => ({ bookName: '시편', chapter, verse: number, text: '본문' });
  assert.equal(speechText(psalm(23, 1), true), '시편 23편 1절. 본문');
  assert.equal(speechText(psalm(24, 1), false), '시편 24편. 본문');
  assert.equal(speechText(psalm(24, 2), false), '본문');
});

test('받아 둔 고품질 한국어 목소리가 있으면 가장 좋은 것을 고른다', () => {
  const compact = { identifier: 'com.apple.voice.compact.ko-KR.Yuna', language: 'ko-KR', quality: 'Default' };
  const enhanced = { identifier: 'com.apple.voice.enhanced.ko-KR.Yuna', language: 'ko-KR', quality: 'Enhanced' };
  const premium = { identifier: 'com.apple.voice.premium.ko-KR.Yuna', language: 'ko-KR', quality: 'Default' };
  const english = { identifier: 'com.apple.voice.premium.en-US.Ava', language: 'en-US', quality: 'Enhanced' };
  const toy = { identifier: 'com.apple.eloquence.ko-KR.Grandma', language: 'ko-KR', quality: 'Enhanced' };
  assert.equal(betterVoice([compact, english, toy]), undefined);
  assert.equal(betterVoice([compact, enhanced, english]), enhanced.identifier);
  assert.equal(betterVoice([enhanced, compact, premium, toy]), premium.identifier);
  assert.equal(betterVoice([]), undefined);
});
