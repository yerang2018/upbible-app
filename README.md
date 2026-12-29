# 업바이블

개역한글 성경 66권·1,189장을 쇼츠처럼 한 절씩 넘겨 읽는 아이폰·안드로이드 앱입니다. (Expo SDK 58, React Native, TypeScript)

- AI 작업 안내: [CLAUDE.md](CLAUDE.md), 화면 규칙: [AGENTS.md](AGENTS.md)
- 출시 기록: [docs/release/출시_진행상황.md](docs/release/출시_진행상황.md)
- 무엇을 왜 바꿨는지: [docs/변경기록.md](docs/변경기록.md)
- 성경 본문 출처: [docs/bible/DATA_SOURCE.md](docs/bible/DATA_SOURCE.md)

## 지금 되는 것 (1.1.0, 빌드 3 — 스토어에는 아직 1.0.0)
- 길 / 읽기 / MY 세 탭. 길은 하루에 한 칸씩 채우는 지도, 읽기는 순서대로 한 절씩 세로로 넘기고, 긴 구절은 옆으로 넘겨 읽습니다(맨 위 진행 막대).
- 복습 퀴즈: 하루 목표 시간을 읽으면 오늘 읽은 절에서 세 문제가 나오고, 다 풀면 길에 한 칸이 채워집니다. 내용 문제는 마가복음부터, 다른 책은 빈칸 채우기.
- 본문 글자 크기 1·2·3단계, 배경 6종(기본 흰색), 두 번 누르면 좋아요.
- 1년 통독: 시작한 날부터 365일, 오늘 분량·전체 진도·날짜별 달력, 밀린 일정 다시 맞추기.
- 하루 한 절 알림(새로 빌드한 앱에서만), 메모 모아보기.
- 책 이름·초성 검색, 책 → 장 → 절 이동.
- 좋아요, 저장, 구절별 메모(나만 봄), 이미지로 공유.
- 네이버·카카오·Apple 로그인, 기록 수동 동기화, 회원 탈퇴.
- 모바일 앱은 로그인해야 읽기 화면이 열립니다. 웹 미리보기는 로그인 없이 읽을 수 있습니다.

## 실행하고 검사하기
```sh
npm install
npm start            # Expo Go로 화면 보기 (로그인은 Expo Go에서 안 됨)
npm run typecheck
npm run lint
npm test
npm run bible:check
```
실제 로그인은 설치한 앱에서 확인합니다. 설치 방법은 [CLAUDE.md](CLAUDE.md)에 있습니다.

## 주요 파일
- `src/screens/` 길·읽기·MY·로그인 화면, `src/components/` 화면 조각
- `src/domain/` 계산 로직과 테스트, `src/services/` 로그인·동기화·탈퇴, `src/state/` 기록 저장
- `src/data/krv.json` 성경 본문, `src/data/source.json` 원본 버전과 해시
- `supabase/` 서버 설정, `scripts/` 성경 데이터 가져오기와 검사

성경 본문은 출처를 확인하지 않고 기억으로 쓰거나 다른 번역본으로 바꾸지 않습니다.
