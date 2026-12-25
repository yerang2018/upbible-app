import raw from './krv.json';
import { createBibleIndex } from '../domain/bible-model';

// 공개 데이터의 개역한글 66권을 포함합니다. 앱 실행 중에는 내려받지 않습니다.
export const books = raw;
export const bible = createBibleIndex(books);
// 성경 순서로 몇 번째 책인지(창세기 1 ~ 요한계시록 66). 녹음된 소리 파일 이름에 씁니다.
const bookNumbers = new Map(books.map((book, index) => [book.abbrev, index + 1]));
export const bookNumber = (bookId: string) => bookNumbers.get(bookId) ?? 0;
export const attribution = '성경전서 개역한글판';
export const attributionFull = '성경전서 개역한글판 © 대한성서공회 1961';
