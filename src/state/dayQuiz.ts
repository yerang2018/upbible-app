import { bible } from '../data/bible';
import { readyQuestions } from '../data/quiz';
import type { Step, Today } from '../domain/daily-reading';
import { makeQuiz } from '../domain/quiz';

// 채운 칸 하나의 복습 퀴즈입니다. 오늘은 실제로 읽은 절에서만, 지난 날은 그날 이어 읽은 첫 절부터 마지막 절까지에서 냅니다.
// 날짜가 같으면 늘 같은 문제가 나옵니다. 문제를 낼 수 없는 짧은 분량이면 빈 목록입니다.
export function quizOf(step: Step, { today }: Today, size: number) {
  const seen = today.date === step.date && today.seen.length > 0 ? today.seen : Array.from({ length: step.to - step.from + 1 }, (_, index) => step.from + index);
  return makeQuiz(seen, step.date, bible.verses, readyQuestions, size);
}

// 길의 몇 번째 칸인지. 책과 관계없이 읽은 날마다 한 칸이라, 길에서 보이는 숫자와 같습니다.
export const dayOf = (place: number) => place + 1;

// '마가복음 9장', '마가복음 9~10장'처럼 그날 읽은 곳을 짧게 부릅니다.
export function placeOf({ from, to }: Step) {
  const first = bible.verses[from], last = bible.verses[to];
  if (first.bookId !== last.bookId) return `${first.bookName} ${first.chapter}장부터 ${last.bookName} ${last.chapter}장`;
  return `${first.bookName} ${first.chapter === last.chapter ? first.chapter : `${first.chapter}~${last.chapter}`}장`;
}
