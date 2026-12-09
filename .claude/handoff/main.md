# HANDOFF — 샌드랩 (현재분 ≤10KB · 줄 ≤150. 이력은 docs/archive/handoff-2026-*.md, 함정 정본은 docs/team/PITFALLS.md, 규칙은 docs/team/SHIFT.md)
갱신: 2026-12-09 05:50(계획 루틴) · 북극성 주간 손댄 방문자 22(지표 12-09 파일, 수집 12-08 15:25 KST) · 첫 붓기율 48%(16/33) · 데일리 클리어 기기 7일 3 · Spill 첫 클리어 7일 29(클리어 유저 5)
- 12-08 결정 회의 D-1208-01~04(오너 위임 '팀 결정으로 다 진행', DECISIONS 정본). Slack 연결 실패로 12-05~08 채널 글 0 — 오늘 스탠드업부터 재개.

## 지금 상태
- prod sandlab.app = 새 셸 「Glass & Grain」(`src/ui-next/`). 고칠 파일은 ui-next 쪽(D-1202-13).
- **동결 해제 날(12-09)**: #256 head = RC aa65c7c(FF, D-1208-01), aa65c7c CI 전부 초록. 해제 PR #291(draft, team-2review, head db74cbc)은 **10:07 순서 전 머지 금지**. `card/227-stack`·`card/227-pr2-chrome` 커밋 잠금(#256 머지까지).
- 2-8: 대리 PASS만으로 출시 0. 12-09 18시 SHA에서 오너 재블라인드 + 대리 3명 재측정, 둘 다 PASS여야 출시(D-1208-03). 2-9(#262)는 2-8에 묶임.
- AdSense: 예측 12-28 주(D-1206-01). 조건 7~10 미충족 유지, 광고 `ADS_ENABLED = false`.
- 라이브 확인은 이 환경에서 프록시 403 — 실기기·라이브 회귀는 사람 몫.

## 진행 중·열린 PR
- #291 해제 PR(draft, high-risk, team-2review) — 10:07 순서 2번에서 ready→머지.
- #256 스택(review) — 10:07 순서 4~6번(close→reopen CI, 아트 400% 서명, #288 비교 캡처 뒤 머지).
- #218(2-8)·#262(2-9) blocked(D-1208-03). #243~#245 장문 blocked(D-1203-06). #278(#276) blocked.

## 다음 할 일 (12-09 카드 — 새 카드 #293)
1. [S1] 10:07~ **#289** D-1208-02 순서 1~8(오너 무응답 재확인·verify → #291 머지 → render-sync → #256 reopen·머지 → #286 2부 빈 alt → #275). 모두 18시 전.
2. [S1] 18시 **#289** 2-9 SHA·PREVIEW_LOCK 재잠금 PR(high-risk) + 오너 패킷 하나(2-8 재블라인드·Search Console 숫자·AdSense 캡처·#211 선택) + 2-8 대리 재측정 12-10~11 배정.
3. [S1] 14:07·16:07 남는 칸: #288 비교 캡처(900·1024) → #253 폰트 → #229. #212·#228은 ≥12-12.
4. [S3] 11:37 #275(순서 8번과 같은 카드) → 남는 시간 #281 2-10 종이 설계. 오늘 레벨 출시는 2-8 오너 PASS 전 0(미룸 사유 스레드에).
5. [S2] **#293** 하위 페이지 og:url·og:title(9개) — S3 칸 남는 시간 또는 다음 빈 칸. 이어서 #285·#284.
- 열린 결정 0(open.json). #211 마감 12-10 18시 → 무응답이면 fx 클리어 카드(≥12-12, D-1208-04).

## 운영 메모
- 운영안 v2 남은 일: 허브 SHIFT·OPS 공통부 → 사본 동기화 Action, 하트비트 누락 감지 cron, 로그 절삭 hook(고위험), `stop-unsaved-work` 안내 브랜치 `shift/`→`card/`(고위험).
- 권한 거절(푸시·라벨·머지)이 오면 '했다'고 쓰지 말고 다음 슬롯에 넘긴다(DV-1 정정 사례). main 브랜치 보호 404(오너 설정 몫).
- 오너 몫(D-1208-04, 위임 불가): 2-8·2-9 블라인드, 1-1~1-3 10분 승인, Search Console 숫자, AdSense 캡처·재심사 버튼, www DNS, main 보호.

## 현재 유효한 함정
- 정본은 [docs/team/PITFALLS.md](../../docs/team/PITFALLS.md) 맨 위 절 — 카드 영역의 줄만 읽는다.
- 1440×900은 크롬 여유 4px — 데스크톱 크롬 +5px이면 보드 480→320. 보드 크기 불변식 테스트(#220 첫 커밋)를 지킨다.
- `challenge_start`는 Run마다 쌓이고 `first_stroke`는 홈 샌드박스 첫 획 — /play '첫 수' 이벤트는 #215의 `play_first_move`.

## 검증 상태
- PR CI 초록 = 머지 조건(typecheck·lint:ui·contrast·margolus / vitest unit·sim / spill:verify 자동 샤딩 / prod 빌드·verify-ads·갤러리 API / build:preview / pr-guard).
- 검사 묶음: `pnpm qa:preview`(build:preview 뒤), `node scripts/qa/cutover-e2e.mjs --out <dir>`, 갤러리 `npx wrangler dev --port 8799 --local` + `python3 scripts/verify-gallery.py`.
