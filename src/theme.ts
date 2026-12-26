// 회색은 따로 고르지 않고 본문 남색을 옅게 풀어서 씁니다. 어떤 배경색 위에서도 같은 계열로 보입니다.
export const colors = {
  paper: '#FFFFFF',
  navy: '#1F2A44',
  muted: '#596175', // 보조 글자. 흰 바탕에서 대비 6:1
  faint: '#6E7689', // 가장 옅은 글자. 흰 바탕에서 대비 4.5:1
  card: '#FFFFFF',
  line: 'rgba(31, 42, 68, 0.12)', // 가는 구분선
  fill: 'rgba(31, 42, 68, 0.05)', // 테두리 대신 쓰는 옅은 바탕
  fillStrong: 'rgba(31, 42, 68, 0.1)',
  dim: 'rgba(31, 42, 68, 0.32)', // 선택창 뒤를 어둡게 덮는 색
};

export const serif = 'NanumMyeongjo';

// 움직임은 이 값들만 씁니다. 누르는 반응은 짧게, 화면이 바뀌는 움직임은 조금 길게.
export const motion = {
  press: 90,
  quick: 160,
  base: 240,
  enter: 420, // 카드가 차례로 나타날 때
  sweep: 800, // 숫자와 진도 고리가 차오를 때
  spring: { stiffness: 380, damping: 32, mass: 0.9 },
  settle: { stiffness: 260, damping: 28, mass: 1 },
};
