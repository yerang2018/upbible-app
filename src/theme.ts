// 바탕은 흰색, 글자는 먹색입니다. 색은 아래 tints에서 한 번에 한 가지만 씁니다.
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
};

// 목표를 이룰 때마다 하나씩 넘어가는 파스텔 색입니다(2026-12-29 예랑님 요청). 끝까지 가면 처음 색으로 돌아옵니다.
// 일곱 가지는 밝기가 비슷하고 색만 다릅니다. 한 화면에는 한 가지 색을 밝기만 달리해 쓰고, 지나온 칸만 그때의 색으로 남깁니다.
export const tints = [
  { name: '연두색', main: '#A9DDB1', mainEdge: '#8AC393', mainPale: '#D6F2DA', mainStrong: '#58A167', mainMid: '#3B7146', mainDeep: '#234029',
    mark: '#C3EAC8', markEdge: '#A4CFAB', mist: '#F1F8F2', mistEdge: '#DBE9DD', stone: '#ECF2ED', stoneEdge: '#D6E1D8' },
  { name: '파란색', main: '#A0D6F8', mainEdge: '#7FBBE0', mainPale: '#D1EEFF', mainStrong: '#4A98C5', mainMid: '#2F6A8B', mainDeep: '#1E3C4D',
    mark: '#B8E5FF', markEdge: '#98CAE9', mist: '#EFF7FC', mistEdge: '#D9E7F0', stone: '#EBF1F5', stoneEdge: '#D4E0E7' },
  { name: '보라색', main: '#D3C4F8', mainEdge: '#B9A8E0', mainPale: '#ECE4FF', mainStrong: '#9B86CB', mainMid: '#69598B', mainDeep: '#3B334D',
    mark: '#E2D6FF', markEdge: '#C7BAEA', mist: '#F6F4FC', mistEdge: '#E6E2F0', stone: '#F1EFF5', stoneEdge: '#DFDCE8' },
  { name: '분홍색', main: '#F9BAC5', mainEdge: '#E19DA9', mainPale: '#FFDFE4', mainStrong: '#C97888', mainMid: '#8A4F5A', mainDeep: '#4D2D33',
    mark: '#FFCED6', markEdge: '#EBB1BA', mist: '#FDF3F4', mistEdge: '#F1E0E2', stone: '#F6EEEF', stoneEdge: '#E8DADC' },
  { name: '살구색', main: '#FEC7A6', mainEdge: '#E6AA86', mainPale: '#FFE5D3', mainStrong: '#C3794A', mainMid: '#895433', mainDeep: '#4D301F',
    mark: '#FFD7BC', markEdge: '#ECBB9E', mist: '#FCF4EF', mistEdge: '#F0E1D9', stone: '#F5EFEB', stoneEdge: '#E8DBD4' },
  { name: '노란색', main: '#F9E79C', mainEdge: '#E2C575', mainPale: '#FEF4CC', mainStrong: '#C28621', mainMid: '#84591A', mainDeep: '#493314',
    mark: '#F9EBB0', markEdge: '#E5D090', mist: '#FFFBEA', mistEdge: '#F4EBC9', stone: '#F3F1EA', stoneEdge: '#E5DFD1' },
  { name: '민트색', main: '#98E1DA', mainEdge: '#75C7BF', mainPale: '#CEF4F0', mainStrong: '#21A49B', mainMid: '#17726C', mainDeep: '#15403C',
    mark: '#B4EDE7', markEdge: '#93D3CC', mist: '#EEF8F7', mistEdge: '#D7E9E7', stone: '#EAF2F1', stoneEdge: '#D3E2E0' },
] as const;
// main: 큰 버튼과 채운 칸의 윗면, mainEdge: 그 두께와 지나온 길, mainPale: 한 단계 옅은 면
// mainStrong: 큰 숫자·막대·고리(흰 바탕에서 대비 3:1이라 작은 글자에는 쓰지 않습니다), mainMid: 작은 글자와 고른 탭, mainDeep: 색 있는 면 위의 글자
// mark: 이룬 중간 목표, mist: 오늘 칸을 채우기 전의 연속 일수 카드, stone: 덜 중요한 버튼과 아직 읽지 않은 칸
export type Tint = (typeof tints)[number];

// 연속 일수의 등불입니다. 어느 색에서든 불빛만은 같은 따뜻한 색을 씁니다.
// top·low는 크게 그린 불꽃의 위아래 색, mid·heart는 그 안쪽 두 층, halo·warm·glow는 불꽃에서 멀어질수록 옅어지는 빛입니다.
export const light = { flame: '#F5B04A', core: '#FFE8BD', glow: '#FFEFD0', top: '#FFC55F', low: '#F29D2F', mid: '#FFD98C', heart: '#FFF3D6', halo: '#FFCC74', warm: '#FFE0A5' };
// 퀴즈의 정답은 파란 파스텔, 오답은 빨간 파스텔입니다(2026-12-30 예랑님 요청). 지금 색과 상관없이 늘 같습니다.
export const verdicts = {
  right: { main: '#A9D2FB', edge: '#86B4E3', pale: '#DDEEFF', strong: '#3D86D6', deep: '#17395F' },
  wrong: { main: '#FFBDB8', edge: '#E79B95', pale: '#FFE6E3', strong: '#DB5F57', deep: '#5B211D' },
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
