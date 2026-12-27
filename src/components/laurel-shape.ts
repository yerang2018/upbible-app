// 월계관의 잎 모양을 계산합니다. 가운데가 (0, 0)이고 바깥 반지름은 1입니다. 아래에서 위로 자라는 순서입니다.
type Leaf = { path: string; side: -1 | 1 };
const round = (value: number) => Math.round(value * 1000) / 1000;
const stem = 0.8, pairs = 7, from = 14, to = 142; // 맨 아래에서 잰 각도

function leafAt(angle: number, side: -1 | 1, tilt: number, length: number, wide: number): string {
  const turn = angle * Math.PI / 180;
  const x = Math.sin(turn) * stem * side, y = Math.cos(turn) * stem;
  // 줄기가 나아가는 방향에서 tilt만큼 벌어진 쪽으로 잎이 뻗습니다.
  const way = turn + tilt * Math.PI / 180, dx = Math.cos(way) * side, dy = -Math.sin(way), nx = -dy * wide, ny = dx * wide;
  const at = (along: number, across: number) => `${round(x + dx * length * along + nx * across)} ${round(y + dy * length * along + ny * across)}`;
  return `M${at(0, 0)}C${at(0.3, 1)} ${at(0.75, 0.9)} ${at(1, 0)}C${at(0.75, -0.7)} ${at(0.3, -0.9)} ${at(0, 0)}Z`;
}

export const leaves: Leaf[] = Array.from({ length: pairs }, (_, index) => {
  const part = index / (pairs - 1), angle = from + (to - from) * part, length = 0.36 - part * 0.08, wide = 0.085 - part * 0.018;
  return ([-1, 1] as const).flatMap(side => [
    { side, path: leafAt(angle, side, -24, length, wide) }, // 바깥 잎
    { side, path: leafAt(angle + 7, side, 32, length * 0.86, wide * 0.9) }, // 안쪽 잎
  ]);
}).flat();
