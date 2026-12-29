// 자랑하기와 초대는 그림이 아니라 글과 앱스토어 주소를 보냅니다(2026-12-30 예랑님 요청).
// 받는 사람이 눌러서 바로 앱을 받을 수 있어야 하므로, 주소는 언제나 글의 맨 끝 줄에 둡니다.
// 주소를 글과 따로(url) 넘기면 받는 앱에 따라 글이 빠지기도 해서, 글 안에 함께 넣습니다.
export const appLink = 'https://apps.apple.com/kr/app/id6837369014';
const closing = `업바이블 · 하루 5분, 말씀이 쌓입니다\n${appLink}`;

// 맞힌 문제는 파란 네모, 틀린 문제는 빨간 네모, 앞서 풀어 둔 문제는 흰 네모입니다. 답은 드러나지 않습니다.
const square = (mark: boolean | null) => mark === null ? '⬜' : mark ? '🟦' : '🟥';

export const quizShareText = ({ number, place, marks }: { number: number; place: string; marks: (boolean | null)[] }) => {
  const clean = marks.every(mark => mark === true);
  const head = `말씀 퀴즈 ${marks.length}문제를 ${clean ? '한 번에 다 맞혔어요!' : '풀었어요.'}`;
  return `${head}\n${marks.map(square).join('')}\n${number}번째 날${place ? ` · ${place}` : ''}\n\n${closing}`;
};

// linked는 끊기지 않고 이어 온 날을 자랑할 때이고, 아니면 지금까지 채운 칸을 자랑합니다.
export const streakShareText = ({ title, days, linked, total }: { title: string; days: number; linked: boolean; total: number }) =>
  `${title}\n${linked ? `${days}일 연속으로 말씀을 읽고 있어요. ` : ''}지금까지 ${total}절을 읽었습니다.\n\n${closing}`;

export const inviteText = (room: string, code: string) => `업바이블에서 성경을 함께 읽어요.\n${room}\n초대 코드: ${code}\n${appLink}`;
