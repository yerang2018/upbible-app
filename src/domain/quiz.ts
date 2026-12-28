import { wordGroups as groups } from '../data/quiz/words.ts';

// 오늘 읽은 절에서만 내는 복습 퀴즈입니다(2026-12-29 예랑님 요청). 화면·저장과 떨어진 계산만 둡니다.
// 내용 고르기, 맞다 아니다, 짝 맞추기는 사람이 쓴 문제에서 고르고, 빈칸 채우기는 본문에서 바로 만듭니다.
// 몇 문제를 풀지는 읽기 목표를 정할 때 스스로 고릅니다.

export type Proof = { place: string; words: string }; // '장:절'과, 그 절에서 답이 되는 말
export type Written =
  | { kind: 'choice'; ask: string; answer: string; wrong: string[]; proofs: Proof[] }
  | { kind: 'truth'; say: string; ok: boolean; proofs: Proof[] }
  | { kind: 'match'; pairs: { left: string; right: string }[]; proofs: Proof[] };
export type Kind = Written['kind'] | 'blank';

export const choice = (place: string, words: string, ask: string, answer: string, ...wrong: string[]): Written =>
  ({ kind: 'choice', ask, answer, wrong, proofs: [{ place, words }] });
export const truth = (place: string, words: string, say: string, ok: boolean): Written => ({ kind: 'truth', say, ok, proofs: [{ place, words }] });
// 한 짝은 [왼쪽, 오른쪽, 장:절, 그 절의 말, …]. 근거가 두 절이면 이어서 적습니다.
export const match = (...pairs: string[][]): Written => ({ kind: 'match', pairs: pairs.map(([left, right]) => ({ left, right })),
  proofs: pairs.flatMap(([, , ...rest]) => Array.from({ length: rest.length / 2 }, (_, at) => ({ place: rest[at * 2], words: rest[at * 2 + 1] }))) });

type Verse = { bookId: string; text: string };
type Base = { verse: number; words: string }; // 답을 보여 줄 절과, 그 절에서 진하게 보여 줄 말
export type Question = Base & (
  | { kind: 'choice'; ask: string; options: string[]; answer: string }
  | { kind: 'truth'; ask: string; options: string[]; answer: string }
  | { kind: 'blank'; before: string; after: string; options: string[]; answer: string }
  | { kind: 'match'; pairs: { left: string; right: string }[]; rights: string[] });

// 날짜가 같으면 늘 같은 문제가 나와, 중간에 나갔다 와도 이어서 풀 수 있습니다.
function randomFrom(seed: string) {
  let value = 2166136261;
  for (const letter of seed) value = Math.imul(value ^ letter.charCodeAt(0), 16777619);
  return () => {
    value = value + 0x6D2B79F5 | 0;
    let mixed = Math.imul(value ^ value >>> 15, 1 | value);
    mixed = mixed + Math.imul(mixed ^ mixed >>> 7, 61 | mixed) ^ mixed;
    return ((mixed ^ mixed >>> 14) >>> 0) / 4294967296;
  };
}
type Random = () => number;
function shuffle<T>(list: readonly T[], random: Random) {
  const mixed = [...list];
  for (let at = mixed.length - 1; at > 0; at -= 1) {
    const other = Math.floor(random() * (at + 1));
    [mixed[at], mixed[other]] = [mixed[other], mixed[at]];
  }
  return mixed;
}

const endings = new Set(('을 를 이 가 은 는 의 에 과 와 도 로 으로 에게 에서 께서 까지 부터 이라 이요 이니 라 요 니 마다 보다 이나 나 이며 며 처럼 같이 로다 이로다 ' +
  '들 들은 들이 들을 들의 들과 들도 들에게 들로 들아 야 아 여 이여').split(' ').concat(''));
const words = groups.flatMap((group, at) => group.map(word => ({ word, at }))).sort((left, right) => right.word.length - left.word.length);
// 뒤에 붙은 조사로 답이 드러나지 않게, 받침이 같은 낱말끼리만 보기로 냅니다. ㄹ 받침은 '로'가 붙으므로 따로 봅니다.
const finalOf = (word: string) => { const final = (word.charCodeAt(word.length - 1) - 0xAC00) % 28; return final === 0 ? 0 : final === 8 ? 1 : 2; };
type Spot = { word: string; group: number; start: number };

// 본문에서 비울 낱말을 찾습니다. 같은 말이 그 절에 또 나오면 답이 보이므로 쓰지 않습니다.
function spotsIn(text: string): Spot[] {
  const spots: Spot[] = [];
  for (const found of text.matchAll(/[가-힣]+/g)) {
    const known = words.find(({ word }) => found[0].startsWith(word) && endings.has(found[0].slice(word.length)));
    if (known && text.split(known.word).length === 2) spots.push({ word: known.word, group: known.at, start: found.index });
  }
  return spots;
}
export function blankAt(verse: number, text: string, near: readonly string[], random: Random): Question | null {
  for (const { word, group, start } of shuffle(spotsIn(text), random)) {
    const fits = (other: string) => finalOf(other) === finalOf(word) && !text.includes(other) && !other.includes(word) && !word.includes(other);
    // 하나는 오늘 읽은 다른 절에 나온 말에서 골라, 읽지 않고는 맞히기 어렵게 합니다.
    const close = shuffle(groups[group].filter(other => fits(other) && near.some(line => line.includes(other))), random).slice(0, 1);
    const far = shuffle(groups[group].filter(other => fits(other) && !close.includes(other)), random).slice(0, 2 - close.length);
    if (close.length + far.length < 2) continue;
    return { kind: 'blank', verse, words: word, before: text.slice(0, start), after: text.slice(start + word.length), options: shuffle([word, ...close, ...far], random), answer: word };
  }
  return null;
}

export const truthOptions = ['맞다', '아니다'];
export type Ready = { written: Written; places: number[] }; // 근거가 되는 절의 자리를 미리 찾아 둔 문제
function ask({ written, places }: Ready, random: Random): Question {
  const base = { verse: places[0], words: written.proofs[0].words };
  if (written.kind === 'choice') return { ...base, kind: 'choice', ask: written.ask, answer: written.answer, options: shuffle([written.answer, ...written.wrong], random) };
  if (written.kind === 'truth') return { ...base, kind: 'truth', ask: written.say, answer: truthOptions[written.ok ? 0 : 1], options: truthOptions };
  const pairs = shuffle(written.pairs, random);
  let rights = pairs.map(pair => pair.right);
  while (rights.every((right, at) => right === pairs[at].right)) rights = shuffle(rights, random); // 나란히 놓여 답이 보이지 않게 합니다.
  return { ...base, kind: 'match', pairs, rights };
}

// 내용 고르기, 빈칸 채우기, 그리고 하루씩 번갈아 맞다 아니다나 짝 맞추기를 차례로 되풀이합니다.
// 문제 수를 바꿔도 앞 문제는 그대로라, 풀던 중에 늘려도 이어서 풀 수 있습니다.
// 맞는 문제가 없으면 다른 문제로 바꿉니다. 아직 문제를 쓰지 않은 책에서는 모두 빈칸 채우기가 나옵니다.
export function makeQuiz(seen: readonly number[], date: string, verses: readonly Verse[], ready: readonly Ready[], size: number): Question[] {
  const random = randomFrom(date), today = new Set(seen), used = new Set<number>(), quiz: Question[] = [];
  const open = shuffle(ready.filter(({ places }) => places.every(place => today.has(place))), random);
  const lines = shuffle([...today], random);
  const take = (kind: Kind): boolean => {
    if (kind === 'blank') {
      for (const longest of [70, 120]) for (const verse of lines) {
        const { text } = verses[verse];
        if (used.has(verse) || text.length < 15 || text.length > longest) continue;
        const near = lines.filter(other => other !== verse).map(other => verses[other].text);
        const question = blankAt(verse, text, near, random);
        if (question) { quiz.push(question); used.add(verse); return true; }
      }
      return false;
    }
    const found = open.find(({ written, places }) => written.kind === kind && !places.some(place => used.has(place)));
    if (!found) return false;
    quiz.push(ask(found, random));
    found.places.forEach(place => used.add(place));
    return true;
  };
  const [year, month, day] = date.split('-').map(Number);
  const turn = Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
  for (let at = 0; at < size; at += 1) {
    const kinds: Kind[] = at % 3 === 0 ? ['choice', 'truth', 'match', 'blank'] : at % 3 === 1 ? ['blank', 'truth', 'choice', 'match']
      : (turn + Math.floor(at / 3)) % 2 === 0 ? ['match', 'truth', 'choice', 'blank'] : ['truth', 'match', 'choice', 'blank'];
    if (!kinds.some(take)) break;
  }
  return quiz;
}
