// 바탕은 흰색, 글자는 먹색입니다. 색은 로고와 같은 연한 초록(세이지) 한 가지를 밝기만 달리해 씁니다(2026-12-29 예랑님 선택). 다른 색을 섞지 않습니다.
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
  main: '#A9DDB1', // 큰 버튼, 채운 칸, 축하 화면의 바탕. 위에는 mainDeep 글자를 씁니다.
  mainEdge: '#8AC393', // main의 두께와 지나온 길
  mainPale: '#D6F2DA', // main보다 한 단계 옅은 면
  mainStrong: '#58A167', // 흰 바탕 위의 큰 숫자, 진도 막대와 고리. 대비 3:1이라 작은 글자에는 쓰지 않습니다.
  mainMid: '#3B7146', // 흰 바탕 위의 작은 초록 글자와 고른 탭. 대비 5.8:1
  mainDeep: '#234029', // 초록 면 위의 글자. main 위에서 대비 7:1
  mark: '#C3EAC8', // 이룬 중간 목표의 윗면
  markEdge: '#A4CFAB',
  mist: '#F1F8F2', // 오늘 칸을 채우기 전의 연속 일수 카드
  mistEdge: '#DBE9DD',
  stone: '#ECF2ED', // 덜 중요한 버튼과 아직 읽지 않은 칸의 윗면
  stoneEdge: '#D6E1D8', // stone의 두께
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
