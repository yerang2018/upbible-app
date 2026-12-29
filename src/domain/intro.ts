// 앱을 켤 때 길이 자라나는 인트로를 보여 줄지 정합니다(2026-12-30 예랑님 요청). 하루에 처음 켤 때 한 번입니다.
export const longAway = 10 * 60_000; // 읽다가 자정을 넘겨 잠깐 다른 앱에 다녀온 사람은 막지 않습니다.

// seen은 마지막으로 본 날, away는 앱을 떠나 있던 시간(새로 켠 때는 null)입니다.
export const introDue = (seen: string | null, today: string, away: number | null) =>
  seen !== today && (away === null || away >= longAway);
