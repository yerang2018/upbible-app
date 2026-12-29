import raw from './krv.json';
import { createBibleIndex } from '../domain/bible-model';

// 공개 데이터의 개역한글 66권을 포함합니다. 앱 실행 중에는 내려받지 않습니다.
export const books = raw;
export const bible = createBibleIndex(books);
// 성경 순서로 몇 번째 책인지(창세기 1 ~ 요한계시록 66). 녹음된 소리 파일 이름에 씁니다.
const bookNumbers = new Map(books.map((book, index) => [book.abbrev, index + 1]));
export const bookNumber = (bookId: string) => bookNumbers.get(bookId) ?? 0;
// 책마다 첫 절과 마지막 절이 전체에서 몇 번째인지. 길과 통독 진도를 책별로 셀 때 씁니다.
export type BookSpan = { id: string; name: string; first: number; last: number };
let counted = 0;
export const bookSpans: BookSpan[] = books.map(book => {
  const first = counted;
  counted += book.chapters.reduce((sum, chapter) => sum + chapter.length, 0);
  return { id: book.abbrev, name: book.name, first, last: counted - 1 };
});
const spans = new Map(bookSpans.map(span => [span.id, span]));
export const bookAt = (index: number) => spans.get(bible.verses[index].bookId) ?? bookSpans[0];
// 앱의 상징 구절입니다(2026-12-30 예랑님 요청). 시편 119:105 "주의 말씀은 내 발에 등이요 내 길에 빛이니이다".
// 본문은 여기에 적지 않고 성경 데이터에서 꺼냅니다. 인트로에서는 "말씀은"과 "등이요" 뒤에서 나눠 세 줄로 보여 줍니다.
const mottoText = books.find(book => book.abbrev === 'sl')?.chapters[118]?.[104] ?? '';
export const motto = { text: mottoText, lines: mottoText.split(/(?<=말씀은|이요) /), place: '시편 119:105', spoken: '시편 119편 105절' };
export const attribution = '성경전서 개역한글판';
export const attributionFull = '성경전서 개역한글판 © 대한성서공회 1961';
