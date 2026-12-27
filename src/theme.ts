// 흑백에 가까운 먹색 하나만 씁니다(2026-12-27 예랑님 요청). 회색은 따로 고르지 않고 이 먹색을 옅게 풀어서 씁니다.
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
  ink: '#343841', // 통통한 버튼의 윗면. 두께는 navy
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
