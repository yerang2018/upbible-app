import assert from 'node:assert/strict';
import { test } from 'node:test';
import { colors, tints } from '../theme.ts';

const light = hex => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255)
  .map(part => part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4)
  .reduce((sum, part, index) => sum + part * [0.2126, 0.7152, 0.0722][index], 0);
const contrast = (a, b) => { const [low, high] = [light(a), light(b)].sort((x, y) => x - y); return (high + 0.05) / (low + 0.05); };

test('어떤 색으로 넘어가도 글자가 잘 읽힙니다', () => {
  assert.deepEqual(tints.map(tint => tint.name), ['연두색', '파란색', '보라색', '분홍색', '살구색', '노란색', '민트색']);
  for (const tint of tints) {
    for (const face of [tint.main, tint.mainPale, tint.mark, tint.mist, tint.stone]) assert.ok(contrast(tint.mainDeep, face) >= 4.5, `${tint.name} 글자`);
    assert.ok(contrast(tint.mainMid, colors.paper) >= 4.5, `${tint.name} 작은 글자`);
    assert.ok(contrast(tint.mainStrong, colors.paper) >= 3, `${tint.name} 큰 숫자`);
    assert.ok(contrast(colors.muted, tint.stone) >= 4.5, `${tint.name} 읽지 않은 칸`);
  }
});
