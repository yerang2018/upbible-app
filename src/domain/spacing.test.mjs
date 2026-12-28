import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

// 화면 여백은 8, 16, 24만 씁니다(2026-12-26 예랑님 요청). 묶음 안은 8, 카드 안쪽은 16, 묶음 사이와 화면 가장자리는 24입니다.
const allowed = new Set([0, 8, 16, 24]);
// 버튼 모양 자체를 이루는 아주 작은 틈만 예외로 둡니다.
const exceptions = new Set([
  'components/Segmented.tsx padding 3',
  'components/FontSizeControl.tsx padding 4',
  'components/ListeningOptions.tsx padding 3',
  'components/ReadingLook.tsx padding 3',
  'components/VerseStory.tsx gap 4',
  'screens/VerseFeedScreen.tsx gap 4', // 오른쪽 세로 버튼은 그대로 두기로 함
  'app/(tabs)/_layout.tsx marginTop 4',
]);

test('화면 여백은 8, 16, 24만 씁니다', () => {
  const root = new URL('../', import.meta.url);
  const wrong = [];
  for (const file of readdirSync(root, { recursive: true })) {
    if (!/\.tsx?$/.test(file) || file.startsWith('widgets/')) continue;
    const source = readFileSync(new URL(file.split('/').map(encodeURIComponent).join('/'), root), 'utf8');
    for (const [, name, value] of source.matchAll(/\b((?:margin|padding)[A-Za-z]*|gap|rowGap|columnGap): ?(-?[\d.]+)/g)) {
      if (!allowed.has(Math.abs(Number(value))) && !exceptions.has(`${file} ${name} ${value}`)) wrong.push(`${file} ${name} ${value}`);
    }
  }
  assert.deepEqual(wrong, []);
});
