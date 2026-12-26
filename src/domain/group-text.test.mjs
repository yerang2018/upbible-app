import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { blockedWords, isCleanGroupText } from './group-text.ts';

test('방 이름과 별명의 나쁜 말을 막는다', () => {
  for (const text of ['씨발', '시 발', '병1신', 'F.u.c.k', '이 새끼']) assert.equal(isCleanGroupText(text), false, text);
  for (const text of ['우리 소그룹', '예랑', '청년부 1조', '말씀 읽는 새벽', 'Grace']) assert.equal(isCleanGroupText(text), true, text);
});

test('서버 규칙의 목록이 앱과 같다', () => {
  const sql = readFileSync(new URL('../../supabase/migrations/202612260001_reading_groups.sql', import.meta.url), 'utf8');
  assert.equal(sql.split(`!~* '${blockedWords}'`).length - 1, 2);
});
