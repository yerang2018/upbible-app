## 사용자가 정한 현재 수정 범위

- 최신 사용자 요청에 따라 확정된 디자인을 개역한글 성경 전체 66권·1,189장에 적용합니다.
- 원본 성경 데이터와 기존 저장 기록은 유지하고, 노출 범위는 `src/data/reading-scope.ts`에서 제한합니다.
- 글자 크기는 1·2·3단계로 제공하며 구절 길이에 관계없이 고정합니다. 4단계는 사용자 요청으로 제거했습니다. 한 화면에 맞지 않는 긴 구절은 가로 페이지로 나누며 본문 세로 스크롤은 사용하지 않습니다.
- 2026-11-17 최신 요청: 글자 크기 선택은 성경 본문에만 적용합니다. 버튼·메뉴·탭·선택 박스 크기는 고정합니다. 배경 선택과 MY 설정, 터치 반응 효과를 추가합니다.
- 선택창은 위쪽 막대를 아래로 끌어 닫을 수 있습니다. 오른쪽 위는 초성 책 검색·장절 선택으로 이동합니다. 본문 한 번 탭으로 앞뒤 문맥을 열지 않습니다(최신 요청으로 제거). 두 번 탭 좋아요는 유지합니다.
- 긴 구절의 가로 넘김을 유지하고 맨 위에 인스타그램 스토리 형태의 분할 진행 막대를 표시합니다. 구절 사이 이동은 기존 세로 넘김을 유지하며 자동 넘김은 사용하지 않습니다.
- 본문은 화면 가로 중앙에 놓고 오른쪽 동작 버튼 때문에 치우치지 않게 합니다.
- 2026-12-29 최신 요청: 아래 탭은 길·읽기·MY 3개입니다. 앱을 켜면 길(`/`)이 먼저 열립니다. 랜덤 말씀을 보여 주던 홈은 예랑님 요청으로 없앴으니 다시 만들지 않습니다. 읽기는 순서대로 한 절씩, MY는 저장·좋아요·메모와 함께 통독을 보여 줍니다.
- 좋아요·메모·저장·공유 버튼은 화면 높이와 관계없이 오른쪽 세로 배치를 유지합니다.
- 2026-12-26 최신 요청(디자인 다듬기): 분위기는 원래대로 흰 바탕·남색·명조체를 유지합니다. 아래 탭은 유리 효과로 미끄러지듯 옮겨 가고, 누를 때 약한 진동과 눌림 효과를 냅니다.
- 2026-12-26 여백 규칙(예랑님이 보내신 참고 영상): 여백은 8·16·24만 씁니다. 한 묶음 안은 8, 카드 안쪽은 사방 16, 묶음 사이는 24입니다. 모든 내용은 화면 왼쪽 24에서 시작합니다. 카드 맨 위 제목은 `frame.cardHeading`을 써서 위쪽만 넓어지지 않게 합니다. 누르는 자리(44)가 보이는 글자·아이콘보다 클 때는 `right`·`top`이나 음수 여백으로 보이는 끝을 맞춥니다. 오른쪽 세로 버튼은 그대로 둡니다. `src/domain/spacing.test.mjs`가 다른 값을 잡아냅니다.
  - 아이폰의 아래 탭은 시스템 탭(`expo-router/native-tabs`)입니다. 유리 모양을 직접 그리지 않습니다. 탭이 화면 위에 떠 있으므로 길·읽기는 `TabBarSpace`로 잰 높이만큼 아래쪽을 비웁니다.
  - 유리(`Glass`)는 말씀 위에 떠 있는 조작부(글자 크기, 검색, 뒤로 가기)에만 씁니다. 카드와 목록은 테두리 대신 옅은 바탕(`colors.fill`)으로 구분합니다. MY의 큰 묶음은 바탕 없이 가는 선으로 나눕니다.
  - 누르는 것은 `Touch`의 `Pressable`을 씁니다. 넓은 줄과 버튼은 `feel="firm"`, 유리 버튼은 `feel="glass"`, 말씀 본문은 `feel="none"`입니다. 누르면 기본으로 살짝 울리고(`light`), 더 뚜렷해야 하면 `haptic`으로 정합니다. 누른 뒤의 일이 스스로 진동을 내면 `haptic="none"`으로 겹치지 않게 합니다.
  - 움직임의 길이와 스프링 값은 `src/theme.ts`의 `motion`에서 가져오고, 아이폰의 '동작 줄이기'가 켜져 있으면 크기 변화와 넘김 효과를 끕니다.
  - 2026-12-27 움직임(예랑님이 고른 영상 참고): 읽기를 넘기는 동안 말씀이 둥근 카드로 작아졌다가 화면 가득 펼쳐집니다(애플 도서 앱). 이 '작아지는 카드' 효과는 '착 붙는 카드'와 똑같아 보인다는 말씀에 따라 2026-12-29에 없앴습니다. 작은 움직임은 `src/components/Motion.tsx`의 두 가지만 씁니다: 차례로 나타나기, 듣는 중 소리 막대. 종이 조각은 칭찬 화면(`/done`)과 퀴즈를 다 푼 화면에만 씁니다.
  - 2026-12-27 최신 요청(유치해 보이지 않게): 기존 화면 구성은 그대로 두고 애플 도서와 Stoic의 느낌만 살짝 더합니다. 남색 대신 흑백에 가까운 먹색(`colors.navy`)을 씁니다. 알록달록한 그림, 체크 동그라미, 누런 크림색 배경, 겹겹의 회색 상자는 쓰지 않습니다.
  - 2026-12-27 최신 요청(정신없지 않게): 한 화면에는 꼭 필요한 것만 둡니다. 길 탭은 길 모양 지도와 오늘 읽기 버튼만 크게 보여 줍니다. 읽기의 '성경전서 개역한글판' 글자, 십자가 무늬, 요일 줄, 끝나는 날짜, 설명 문장은 다시 넣지 않습니다. 성경 출처는 설정 맨 아래 '출처와 라이선스'와 공유 이미지에 둡니다.
  - 2026-12-27 하루 읽기: 꾸준히 못 읽던 사람을 위해 마가복음부터 책 한 권씩 이어 읽습니다. 1년 통독은 2026-12-29에 뺐으니 다시 만들지 않습니다. 연속 일수는 예랑님 요청으로 다시 넣었으니 빼지 말고, 요일 줄은 덧붙이지 않습니다.
  - 2026-12-28 길 지도와 읽기 목표(예랑님이 정함). 캐릭터는 보류입니다.
    - 읽기 목표: 처음 가입하면 `/goal`에서 하루 분량(시간으로 3~60분, 또는 절 수로 5~100절. 처음 값은 5분), 복습 퀴즈 몇 문제, 며칠 연속을 손으로 밀어서 정합니다. 큰 숫자와 눈금은 앱의 색이 바뀌어도 늘 먹색입니다. 설정과 길 탭에서 다시 바꿀 수 있습니다. 목표가 없으면 탭 화면 대신 `/goal`이 열립니다.
    - 길 탭(2026-12-30 예랑님이 '가'를 고름: "책과 관계없이 쭉 유지되도록"): 한 칸이 읽은 하루입니다. 어느 책을 읽었든 읽은 날마다 1, 2, 3번 칸이 차례로 쌓이고, 책이나 목표를 바꾸거나 며칠 빠져도 채운 칸은 사라지지 않습니다. 책마다 길을 따로 보여 주던 방식으로 되돌리지 않습니다. 앞으로 읽을 칸만 지금 고른 책을 하루 분량으로 나눠 순서대로 보여 주고 마지막 칸이 완독입니다(`src/state/useDailyPath.ts`, `planOf`). 위쪽의 "약 N일 중 M일"만 지금 고른 책을 센 값입니다(`runOf`). 다른 책을 고르면 읽던 책은 멈춘 자리에 남습니다(`rest`). 연속 일수는 어느 책을 읽든 이어집니다. 책을 끝낸 날은 분량이 남아도 채운 날입니다. 월계관은 이룬 목표 날과 가장 가까운 목표 날 칸에만 두릅니다. 목표를 이루면 칸을 띄우고 다음 색으로 이어집니다. '읽기'에서 정한 분량(실제로 보낸 시간이나 읽은 절 수)을 채우면 바로 한 칸이 채워집니다(`ReadingClock`, `src/domain/daily-reading.ts`). 한 절에 2분 넘게 머물면 다음 절로 넘길 때까지 시간을 세지 않습니다. 칸에는 숫자만 쓰고 체크 표시는 넣지 않습니다. 채운 칸을 누르면 '다시 읽기'와 '퀴즈 풀기'가 나오고, 퀴즈까지 푼 칸은 테두리가 하나 더 둘러집니다.
    - 연속 일수: 목표를 채운 날만 셉니다. 하루 빠지면 기회를 한 번 써서 저절로 이어 주고, 목표 일수를 이루거나 처음부터 다시 세면 기회가 다시 생깁니다.
    - 통통한 버튼: 화면의 큰 버튼은 `src/components/Raised.tsx`의 `BigButton`을 씁니다. 손이 닿는 순간 진동(`press`)과 함께 두께만큼 들어갑니다. 네이버·카카오·애플 로그인 버튼은 각 회사의 모양을 따릅니다.
    - 진동(2026-12-30 예랑님 요청: "반응이 느리고 다 똑같다", "더 묵직하게", "뭐든지 최대 2번까지만"): 모양은 `src/domain/haptic-beats.ts` 한 곳에 있고 무엇이든 두 번까지만 울립니다(시험이 지킵니다). 딸깍(`select`), 톡(`light`), 탁(`press`, `heart`), 타닥(`success`, 정답), 쿵 하고 여운(`miss`, 오답), 두둥(`finish`, 목표 달성)입니다. iOS의 알림 진동(성공·오류)은 스스로 두세 번 울리므로 쓰지 않습니다. 한 번 누르거나 한 장면이 넘어갈 때 여러 곳에서 겹쳐 울리지 않게 합니다: 퀴즈 보기는 `Raised`의 `haptic="none"`으로 판정 진동만 내고, 칭찬 화면은 한 장에 두둥 한 번과 숫자판이 멈출 때 딸깍 한 번이며, 좋아요는 하트가 버튼에 들어가는 순간과 빠지는 순간에 한 번씩입니다. 큰 버튼과 유리 버튼, `eager`를 적은 버튼은 손이 닿는 순간 울려서 늦게 느껴지지 않습니다. 밀어서 넘기는 목록의 줄에는 `eager`를 쓰지 않습니다. 폰의 '시스템 햅틱'이 꺼져 있거나 저전력 모드이면 iOS가 막으므로 앱에서 켤 수 없습니다. 진동이 실패하면 `src/services/haptics.ts`가 기록에 한 번 남깁니다.
    - 칭찬 화면(`/done`): 신나게 합니다. 숫자가 튀어나오고 색종이 조각이 터집니다. 목표 시간을 채우고 다음 절로 넘기거나 길로 돌아오면 열리고, 축하가 끝나면 마지막에 퀴즈를 풀지 묻습니다. 칭찬의 말은 예랑님이 고른 네 가지("오늘 말씀, 다 읽었어요!", "한 칸 더 왔어요!", "말씀이 또 쌓였어요!", "오늘 몫을 채웠어요!")를 날마다 돌아가며 씁니다. "최고예요", "대단해요" 같은 말은 쓰지 않습니다. '동작 줄이기'에서는 튀거나 터지지 않습니다.
  - 2026-12-29 화면마다 번호를 붙여 받은 요청:
    - 글씨체: 화면 제목과 안내 문구는 굵은 고딕으로 통일합니다. 명조는 성경 본문과 공유 이미지에만 씁니다. 숫자는 크기와 관계없이 모두 앱 기본 글씨체입니다(명조 숫자는 "AI스럽고 어색하다"는 말씀).
    - 고른 것 표시: 옅은 회색 바탕(`plate`) 위에 흰 칸(`chosen`)이 떠 보이는 효과 하나로 통일합니다(`src/components/Segmented.tsx`). 검은 테두리나 검은 칸을 새로 만들지 않습니다.
    - 연속이 없을 때는 "0일 연속"이라고 씁니다. "오늘부터 1일"은 쓰지 않습니다.
    - 메모는 줄이 그어진 메모장 모양입니다. 개수와 저장 위치 안내는 넣지 않습니다.
    - 칭찬 화면은 읽은 시간(몇 분 몇 초)이 다 올라간 다음 읽은 절 수가 1부터 올라갑니다. 자랑하기로 보내는 그림에만 앱 이름을 넣습니다.
  - 2026-12-29 말씀을 넘기는 효과(예랑님이 체험 페이지에서 고름). 설정과 읽기 화면에서 여섯 가지(12-30부터) 가운데 고르고 처음 값은 '다이얼 돌리기'입니다. 설명에는 어떤 움직임인지만 적고, '전부터 쓰던'처럼 만든 과정은 적지 않습니다. 이름과 진동이 울리는 때는 `src/domain/page-turn.ts`, 움직임은 `src/components/TurningPage.tsx`에 있습니다. 모두 손가락을 따라 움직이는 값(`travel`)으로만 만들고, '동작 줄이기'에서는 효과 없이 넘어갑니다. '말씀 모으기' 효과는 버렸으니 다시 넣지 않습니다.
  - 2026-12-29 두 번째로 받은 요청:
    - 퀴즈에서 맞히면 어떤 유형이든 "정답입니다!" 하나로 말합니다. "맞았습니다", "모두 이었습니다"는 쓰지 않습니다. 빈칸은 밑줄만 두고 음영을 깔지 않습니다. 짝 맞추기에서 맞힌 칸은 색을 가득 채우고 체크를 붙입니다.
    - 성경 구절을 그대로 옮긴 곳에는 모두 큰따옴표(“ ”)를 붙입니다.
    - 읽기 배경과 넘기는 효과는 설정과 읽기 화면 오른쪽 위 단추에서 모두 바꿉니다(`src/components/ReadingLook.tsx`).
    - 메모 아이콘은 네모 안에 짝대기 두 개입니다. 오른쪽 세로 버튼 다섯 개는 애플 아이콘을 쓰지 않고 같은 크기로 직접 그립니다(`DrawnIcon`).
    - 성경 선택 창과 책 고르기 창은 선택지 수와 관계없이 높이가 같습니다.
    - (2026-12-30에 바뀜) MY 위쪽의 통독 진도, 읽고 있는 책, 오늘 다시 보는 말씀은 지웠습니다. 아래 2026-12-30 항목을 따릅니다.
  - 2026-12-30 예랑님 요청으로 바꾼 것. 다시 되돌리지 않습니다.
    - 퀴즈: 맞으면 파란 파스텔 바탕에 동그라미와 "정답입니다!", 틀리면 빨간 파스텔 바탕에 X와 "아쉬워요"입니다. 색은 `src/theme.ts`의 `verdicts`이고 지금 테마 색과 상관없이 늘 같습니다. 동그라미와 X는 `src/components/Mark.tsx`가 채점하듯 그립니다.
    - MY: 성경 66권 통독 %, 읽고 있는 책, 오늘 다시 보는 말씀을 모두 지웠습니다. 맨 위에는 며칠 연속인지만 크게 보여 줍니다(`src/components/MyStreak.tsx`). 매일 들어오게 하는 것은 0.2% 같은 비율이 아니라 끊기 아까운 날 수라는 판단입니다.
    - 연속 일수의 상징은 등불입니다(`src/components/Lamp.tsx`, 시편 119:105 "주의 말씀은 내 발에 등이요 내 길에 빛이니이다"). 하루를 채우면 등불이 하나씩 켜집니다. 불빛 색(`light`)만은 어느 테마에서도 같은 따뜻한 색입니다. 십자가는 쓰지 않습니다.
    - 칭찬 화면: 불씨가 날아와 등불이 켜지고 빛살이 퍼진 뒤, 칭찬의 말이 낱말마다 쿵 내려앉고, 읽은 시간과 절 수가 숫자판처럼 돌다가 한 자리씩 멈춥니다(`src/components/Reel.tsx`). 꽃가루는 양쪽 아래에서 쏘아 올려 팔랑거리며 내려옵니다(`Confetti.tsx`). 숫자와 '분, 초, 절'은 글씨체·크기·굵기를 똑같이 하고 숫자만 색을 줍니다. 숫자만 따로 키우지 않습니다.
    - (같은 날 두 번째 요청) 길 카드에서 "3일을 채웠습니다. 다음은 5일입니다"와 목표까지의 막대를 뺐습니다. 길의 칸 옆에 "5장" 같은 장 표시도 뺐습니다(오늘 칸의 "몇 장 몇 절부터"만 남김). 다시 넣지 않습니다.
    - 좋아요: 본문을 두 번 눌러 켜면 가운데에 하트가 뿅 나타났다가 좋아요 버튼으로 빨려 들어가고, 두 번 눌러 끄면 버튼에서 빠져나와 가운데에서 터지며 사라집니다(`src/components/LikeFlight.tsx`). 버튼 줄의 크기(`rail`)를 바꾸면 하트가 날아드는 자리도 함께 바뀝니다.
    - 넘기는 효과는 여섯 가지입니다. 맨 위에 꾸밈 없는 '기본'을 더했고, '착 붙는 카드'가 둘째입니다. 고르는 화면에는 1번부터 번호를 붙입니다. 처음 값은 그대로 다이얼입니다.
  - 2026-12-30 인트로와 상징 구절(예랑님 요청): 앱을 켤 때마다 등불이 켜지고 상징 구절 "주의 말씀은 내 발에 등이요 내 길에 빛이니이다"(시편 119:105)가 한 어절씩 떠오른 뒤 저절로 넘어갑니다(`src/components/Intro.tsx`). 켤 때마다 나오므로 2초 남짓으로 짧게 두고, 누르면 바로 넘어갑니다. 켜 둔 채 다른 앱에 다녀온 때는 30분 넘게 떠나 있었을 때만 다시 나옵니다(`src/domain/intro.ts`). 하루에 한 번으로 되돌리지 않습니다. 상징 구절은 주의 말씀이 늘 곁에 두는 등불이라는 것을 떠올리게 하려는 것이라 인트로, 로그인 화면, MY의 등불 아래에 둡니다(`src/components/Motto.tsx`). 본문은 코드에 적지 않고 `src/data/bible.ts`의 `motto`가 성경 데이터에서 꺼냅니다. "하루 5분, 말씀이 쌓입니다"와 자라나는 길은 처음 온 사람에게 앱을 설명하는 것이라 로그인 화면에만 둡니다(`src/components/Welcome.tsx`).
  - 2026-12-30 퀴즈 결과 자랑하기(예랑님 요청: "퀴즈를 딱 끝내면 칭찬해 주면서 사람들한테 홍보할 수 있게"): 퀴즈 끝 화면에 문제마다 처음 고른 답이 맞았는지를 파란 칸과 빨간 칸으로 보여 주고, '자랑하기'로 그 그림을 보냅니다(`src/app/quiz.tsx`의 `Finish`). 그림에는 답이 드러나지 않게 칸의 색만 넣고, 받는 사람이 어떤 앱인지 알 수 있게 로고와 한 줄 소개를 넣습니다. 퀴즈의 설명 칸에는 동그라미와 X를 넣지 않습니다(위의 보기에 이미 붙어 있습니다).
  - 2026-12-29 로그인 화면(예랑님이 고른 시안): 길이 한 칸씩 자라난 뒤 "하루 5분, 말씀이 쌓입니다"와 버튼이 떠오릅니다(`src/components/GrowingPath.tsx`).
  - 2026-12-29 색(예랑님이 시안을 보고 고른 '세이지'). 앞의 "흑백만" 규칙보다 우선합니다. 색을 크게 바꿀 때는 시안을 먼저 보여 드리고 고르신 뒤에 고칩니다.
    - 스스로 정한 목표 일수를 이룰 때마다 앱의 색이 연두, 파랑, 보라, 분홍, 살구, 노랑, 민트 순서로 넘어가고 다시 연두로 돌아옵니다(예랑님 요청). 모두 파스텔 톤이고, 며칠 빠져도 색은 그대로입니다. 길에서 이미 채운 칸은 그때의 색으로 남습니다.
    - 색은 `src/theme.ts`의 `tints`에만 정하고, 화면에서는 `useTint()`(`src/state/Tint.tsx`)로 지금 색을 받습니다. 한 화면에는 한 가지 색만 밝기를 달리해 쓰고 다른 색을 섞지 않습니다("색조합이 안 어울린다"는 말씀). 지나온 칸만 예외입니다. 바탕은 흰색, 말씀과 본문 글자는 먹색 그대로입니다.
    - 연한 면(`main`, `mainPale`, `mark`) 위의 글자는 흰색이 아니라 `mainDeep`입니다. `mainStrong`은 큰 숫자·막대·고리에만, 작은 글자에는 `mainMid`를 씁니다.
  - 2026-12-29 복습 퀴즈(`/quiz`, 예랑님이 정함). 퀴즈 탭은 따로 만들지 않습니다.
    - **퀴즈는 의무가 아닙니다.** 칸은 읽기만으로 채워지고, 퀴즈는 칭찬 화면 끝이나 길의 채운 칸에서 원할 때 풉니다. 문제 수는 스스로 고릅니다(1~10문제, 처음 값은 3). "퀴즈를 풀어야 칸이 채워집니다" 같은 말을 쓰지 않습니다. 틀리면 답이 있는 절을 보여 주고 그 문제만 끝에 한 번 더 냅니다. 하트나 벌은 없습니다.
    - 그날 읽은 절에서만 냅니다(`src/state/dayQuiz.ts`). 지난 날의 칸은 그날 이어 읽은 첫 절부터 마지막 절까지에서 냅니다. 오늘 풀다가 나가면 이어서 풉니다.
    - 유형은 내용 고르기, 빈칸 채우기, 맞다 아니다, 짝 맞추기 네 가지입니다. 말씀 순서 맞추기와 서술형은 넣지 않습니다.
    - 사람이 쓴 문제는 `src/data/quiz/`에 책마다 두고(지금은 마가복음), 답의 근거가 되는 절과 그 절의 말을 꼭 함께 적습니다. 시험이 본문과 대조합니다. 문제가 없는 책은 빈칸 채우기가 본문에서 저절로 만들어집니다(`src/domain/quiz.ts`, 낱말은 `words.ts`).
  - 2026-12-28 매일 쌓이는 재미(예랑님 요청: 듀오링고처럼 연속 일수가 확 눈에 띄고, 칭찬은 부담스러울 만큼 많이, 목표를 하나씩 이뤄 가는 느낌). 듀오링고의 그림이나 색은 베끼지 않습니다.
    - 연속 일수는 길 맨 위 카드(`StreakCard`)와 위젯에 크게 보입니다. 오늘 칸을 채우기 전에는 아주 옅고, 채우면 지금 색으로 켜집니다. 하루 빠져 기회로 이어 준 날에는 "다시 오셨네요! 4일 연속은 그대로예요"처럼 반깁니다(`welcomeBack`).
    - 중간 목표는 3, 7, 14, 21, 30일 순서로 이어지고(`marks`), 길에서는 월계관(`Laurel`)으로 표시합니다. 다음 목표를 말할 때는 스스로 정한 목표와 중간 목표 가운데 가까운 쪽을 씁니다(`targetOf`).
    - 칭찬은 한 장씩 넘깁니다: 오늘 읽은 것, 이어 온 날, 그리고 중간 목표나 목표 일수를 이룬 날에만 화면 가득 색이 차는 축하 장과 자랑하기. 스스로 정한 목표를 이룬 날의 축하 장은 다음 색으로 나옵니다. 문구는 `src/domain/praise.ts`에 모읍니다.
    - 알림: 아침 한 번, 이어 온 날이 있는데 오늘 칸이 비어 있으면 밤 9시에 한 번 더. 화내거나 죄책감을 주는 말은 쓰지 않습니다. 켤지는 첫날과 중간 목표 날의 칭찬 끝에서 한 번 묻습니다.
    - 넣지 않기로 한 것: 순위표, 하트나 횟수 제한, 보석과 상점, 여러 개의 퀘스트, 낯선 사람과의 비교, 할인 광고.
  - `Link asChild`로 감싼 버튼에는 스타일을 배열로 주지 않습니다(전달되지 않아 배치가 무너집니다).

This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
