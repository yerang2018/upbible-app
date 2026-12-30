import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { canUseEmergency, countVerse, initialLock, isOpen, openForEmergency, openMinutes, restoreLock, versesLeft } from './app-lock.ts';

const locked = { ...initialLock, enabled: true };
const readAll = (state, ids, now) => ids.reduce((current, id) => countVerse(current, id, now).state, state);

test('서로 다른 다섯 절을 읽으면 15분 열리고 다시 잠긴다', () => {
  const four = readAll(locked, ['a', 'b', 'c', 'd'], 1000);
  assert.equal(versesLeft(four), 1);
  assert.equal(isOpen(four, 1000), false);
  const { state, opened } = countVerse(four, 'e', 1000);
  assert.equal(opened, true);
  assert.equal(isOpen(state, 1000 + openMinutes * 60000 - 1), true);
  assert.equal(isOpen(state, 1000 + openMinutes * 60000), false);
  assert.equal(versesLeft(state), 5);
});
test('같은 절을 되풀이해도 한 번만 센다', () => {
  assert.equal(versesLeft(readAll(locked, ['a', 'a', 'a'], 0)), 4);
});
test('열려 있거나 잠금을 끈 동안 읽은 절은 쌓이지 않는다', () => {
  const opened = { ...locked, openUntil: 5000 };
  assert.equal(countVerse(opened, 'a', 1000).state, opened);
  assert.equal(countVerse(initialLock, 'a', 1000).state, initialLock);
});
test('급할 때 열기는 하루 한 번이다', () => {
  const used = openForEmergency(locked, '2026-12-26', 1000);
  assert.equal(isOpen(used, 2000), true);
  assert.equal(canUseEmergency(used, '2026-12-26'), false);
  assert.equal(openForEmergency(used, '2026-12-26', 9e9), null);
  assert.equal(canUseEmergency(used, '2026-12-27'), true);
});
test('깨진 저장값은 잠금 꺼짐으로 되돌린다', () => {
  assert.deepEqual(restoreLock('x'), initialLock);
  assert.deepEqual(restoreLock({ enabled: true, openUntil: 'x', read: ['a', 'a', 3], emergencyDate: 'x' }), { ...locked, read: ['a'] });
});

// 꺼 둔 쇼츠 잠금의 Screen Time 부품이 앱 파일에 들어가 애플 자동 심사에서 반려된 적이 있습니다(2026-12-30).
test('쇼츠 잠금을 켜기 전에는 Screen Time 부품이 앱에 들어가지 않는다', () => {
  const root = new URL('../../', import.meta.url);
  const turnedOn = existsSync(new URL('src/services/app-lock.ios.tsx', root));
  const excluded = JSON.parse(readFileSync(new URL('package.json', root), 'utf8')).expo?.autolinking?.exclude ?? [];
  assert.equal(excluded.includes('react-native-device-activity'), !turnedOn); // 구현과 부품은 함께 넣고 함께 뺍니다.
  if (turnedOn) return;
  const users = readdirSync(new URL('src', root), { recursive: true }).filter(name => /\.tsx?$/.test(name)
    && /['"](react-native-device-activity|\.\/app-lock-device)['"]/.test(readFileSync(new URL(`src/${name}`, root), 'utf8')));
  assert.deepEqual(users, ['services/app-lock-device.tsx']);
});
