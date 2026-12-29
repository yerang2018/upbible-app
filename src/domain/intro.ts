// 앱을 켤 때마다 등불이 켜지는 인트로를 보여 줍니다(2026-12-30 예랑님 요청: "하루에 한 번이 아니라 켤 때마다").
// 새로 켠 때(away가 null)는 언제나 나오고, 켜 둔 채 다른 앱에 다녀온 때는 오래 떠나 있었을 때만 나옵니다.
// 읽다가 잠깐 다른 앱에 다녀온 사람에게는 다시 보여 주지 않습니다.
export const longAway = 30 * 60_000;

export const introDue = (away: number | null) => away === null || away >= longAway;
