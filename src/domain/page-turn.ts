// 말씀을 넘기는 효과입니다. 예랑님이 체험해 보고 고른 다섯 가지에, 아무 꾸밈 없는 기본을 맨 위에 더했습니다(2026-12-30).
// 고르는 화면에는 이 차례대로 번호를 붙여 보여 줍니다. 설명(note)에는 어떤 움직임인지만 적습니다.
export const turns = [
  { id: 'plain', name: '기본', note: '꾸밈 없이 그대로 넘어갑니다' },
  { id: 'snap', name: '착 붙는 카드', note: '카드가 작아졌다가 착 붙습니다' },
  { id: 'dial', name: '다이얼 돌리기', note: '한 절마다 딸깍 걸립니다' },
  { id: 'fly', name: '카드 날리기', note: '읽은 말씀을 휙 날려 보냅니다' },
  { id: 'words', name: '어절마다 떠오르기', note: '글자가 차례로 떠오릅니다' },
  { id: 'calendar', name: '달력 넘기기', note: '종이 한 장을 들어 넘깁니다' },
] as const;
export type Turn = (typeof turns)[number]['id'];
export const defaultTurn: Turn = 'dial';
// 없앤 '작아지는 카드'(shrink)를 골라 둔 사람에게는 거의 같은 '착 붙는 카드'를 보여 줍니다.
export const restoreTurn = (saved: unknown): Turn => saved === 'shrink' ? 'snap' : turns.find(turn => turn.id === saved)?.id ?? defaultTurn;

// 손끝에 톡 하고 울리는 때. half는 절반을 넘는 순간, end는 다음 말씀이 자리 잡는 순간입니다.
export const tapsAt = (turn: Turn): 'half' | 'end' => turn === 'dial' || turn === 'fly' || turn === 'words' ? 'half' : 'end';

// 지금 자리(절 단위)에서 톡 울릴 차례이면 그 절의 번호를, 아니면 null을 줍니다.
export function tapped(turn: Turn, place: number, last: number): number | null {
  const near = Math.round(place);
  return near !== last && (tapsAt(turn) === 'half' || Math.abs(place - near) < 0.04) ? near : null;
}

// 어절 하나가 나타나고 사라지는 때입니다. order는 말씀 안에서의 차례(0~1)이고, at은 화면에서의 자리(-1은 다음, 0은 지금, 1은 지나간 말씀)입니다.
export function wordCurve(order: number, rise: number) {
  const lag = order * 0.45, come = -0.65 + 0.45 * lag, go = 0.5 * lag;
  const steps = [0, 0.25, 0.5, 0.75, 1], soft = (part: number) => 1 - (1 - part) ** 3;
  const at = [...steps.map(part => come + part * 0.42), ...steps.map(part => go + part * 0.36)];
  const shown = [...steps.map(soft), ...steps.map(part => soft(1 - part))];
  return { at, shown, shift: shown.map((part, index) => (index < steps.length ? 1 : -1) * (1 - part) * rise) };
}
