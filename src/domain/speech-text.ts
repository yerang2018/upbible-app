// 소리로 들을 때 읽을 문장입니다. 장이 바뀌면 어디를 읽는지 먼저 말해 줍니다.
export function speechText(verse: { bookName: string; chapter: number; verse: number; text: string }, first: boolean) {
  const unit = verse.bookName === '시편' ? '편' : '장';
  const place = first ? `${verse.bookName} ${verse.chapter}${unit} ${verse.verse}절. ` : verse.verse === 1 ? `${verse.bookName} ${verse.chapter}${unit}. ` : '';
  return place + verse.text;
}

// 아이폰에 더 자연스러운 한국어 목소리(고품질, 프리미엄)를 받아 둔 사람에게는 그 목소리를 씁니다.
// 받아 둔 것이 없으면 undefined를 돌려주어 아이폰의 기본 한국어 목소리로 읽습니다.
export function betterVoice(voices: readonly { identifier: string; language: string; quality?: string }[]): string | undefined {
  const rank = (voice: { identifier: string; quality?: string }) =>
    /premium/i.test(voice.identifier) ? 3 : /enhanced/i.test(voice.identifier) || voice.quality === 'Enhanced' ? 2 : 1;
  const best = voices
    .filter(voice => /^ko([-_]|$)/i.test(voice.language) && !/eloquence|novelty/i.test(voice.identifier))
    .sort((a, b) => rank(b) - rank(a))[0];
  return best && rank(best) > 1 ? best.identifier : undefined;
}
