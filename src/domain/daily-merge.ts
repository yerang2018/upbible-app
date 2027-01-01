import type { DailyReading, Step } from './daily-reading';

// 두 기기에서 채운 길과 연속 일수를 하나로 합칩니다. 어느 쪽의 읽은 날도 지우지 않으므로 사용자에게 고르게 하지 않습니다.
// 몇 번을 합쳐도 결과가 같습니다. 서버에 이 기록이 없으면(예전 앱에서 저장) 이 기기의 것을 그대로 둡니다.
const lastDay = ({ trail, today }: DailyReading) => {
  const filled = trail.at(-1)?.date ?? '', open = today && (today.seen.length || today.seconds > 0) ? today.date : '';
  return filled > open ? filled : open;
};
const days = (...lists: string[][]) => [...new Set(lists.flat())].sort();

// 같은 날을 두 기기에서 채웠으면 더 많이 읽은 쪽을 남깁니다. 퀴즈는 한쪽에서만 풀었어도 푼 것으로 둡니다.
function joinSteps(here: Step | undefined, there: Step): Step {
  if (!here) return there;
  const kept = there.to - there.from > here.to - here.from ? there : here;
  return here.quiz || there.quiz ? { ...kept, quiz: true } : kept;
}

export function mergeDaily(here: DailyReading, there: DailyReading | null): DailyReading {
  if (!there) return here;
  const steps = new Map<string, Step>();
  for (const step of [...here.trail, ...there.trail]) steps.set(step.date, joinSteps(steps.get(step.date), step));
  const trail = [...steps.values()].sort((left, right) => left.date < right.date ? -1 : 1);
  // 읽던 자리와 오늘 읽은 만큼은 더 나중에 읽은 기기를 따릅니다. 같은 날이면 오늘 더 오래 읽은 쪽, 그것도 같으면 이 기기입니다.
  const mine = lastDay(here), theirs = lastDay(there);
  const later = theirs > mine || (theirs === mine && theirs !== '' && (there.today?.seconds ?? 0) > (here.today?.seconds ?? 0)) ? there : here;
  return {
    // 새 기기에서 처음 고른 목표보다, 길을 쌓아 온 쪽의 목표를 이어 갑니다.
    goal: (here.trail.length || !there.trail.length ? here.goal ?? there.goal : there.goal ?? here.goal),
    at: later.at, rest: later.rest, today: later.today, chance: later.chance, trail,
    kept: days(here.kept, there.kept).filter(day => !steps.has(day)), // 다른 기기에서 실제로 읽은 날이면 이어 준 날이 아닙니다.
    wins: days(here.wins, there.wins).filter(day => steps.has(day)),
  };
}
