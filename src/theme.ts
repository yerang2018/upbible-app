// 바탕은 흰색, 글자는 먹색입니다. 색은 뜻이 있는 곳에만 씁니다(2026-12-28 예랑님 요청): 초록은 시작하고 나아가는 것, 주황은 이어 온 날, 금색은 이룬 목표.
export const colors = {
  paper: '#FFFFFF',
  navy: '#16181D', // 본문과 버튼의 먹색. 이름은 남색을 쓰던 때 그대로입니다.
  muted: '#5C5F66', // 보조 글자. 흰 바탕에서 대비 6:1
  faint: '#72757C', // 가장 옅은 글자. 흰 바탕에서 대비 4.5:1
  card: '#FFFFFF',
  line: 'rgba(22, 24, 29, 0.12)', // 가는 구분선
  fill: 'rgba(22, 24, 29, 0.05)', // 테두리 대신 쓰는 옅은 바탕
  fillStrong: 'rgba(22, 24, 29, 0.1)',
  dim: 'rgba(22, 24, 29, 0.32)', // 선택창 뒤를 어둡게 덮는 색
  main: '#14874A', // 큰 버튼과 채운 길. 흰 글자와 대비 4.5:1
  mainEdge: '#0D6335',
  streak: '#FF8F2B', // 이어 온 날. 위에는 먹색 글자를 씁니다.
  streakEdge: '#D65A00', // 두께와 흰 바탕 위의 큰 숫자
  gold: '#FFC22E', // 이룬 중간 목표. 위에는 먹색 글자를 씁니다.
  goldEdge: '#DB9A00',
  sky: '#1971C2', // 칭찬 화면에서만 곁들이는 파랑
  stone: '#EFF0F1', // 덜 중요한 버튼과 아직 읽지 않은 칸의 윗면
  stoneEdge: '#D6D8DB', // stone의 두께
};

export const serif = 'NanumMyeongjo';

// 움직임은 이 값들만 씁니다. 누르는 반응은 짧게, 화면이 바뀌는 움직임은 조금 길게.
export const motion = {
  press: 90,
  quick: 160,
  base: 240,
  enter: 420, // 카드가 차례로 나타날 때
  sweep: 800, // 숫자와 진도 반원이 차오를 때
  spring: { stiffness: 380, damping: 32, mass: 0.9 },
  settle: { stiffness: 260, damping: 28, mass: 1 },
};
