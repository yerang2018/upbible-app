// 소리로 들을 때 읽을 문장입니다. 장이 바뀌면 어디를 읽는지 먼저 말해 줍니다.
export function speechText(verse: { bookName: string; chapter: number; verse: number; text: string }, first: boolean) {
  const place = first ? `${verse.bookName} ${verse.chapter}장 ${verse.verse}절. ` : verse.verse === 1 ? `${verse.bookName} ${verse.chapter}장. ` : '';
  return place + verse.text;
}
