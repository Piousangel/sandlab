# HANDOFF — 샌드랩 (현재분 ≤10KB · 줄 ≤150. 이력은 docs/archive/handoff-2026-*.md, 함정 정본은 docs/team/PITFALLS.md, 규칙은 docs/team/SHIFT.md)
갱신: 2026-12-10 05:45(계획 루틴) · 북극성 주간 손댄 방문자 17(지표 12-10 파일, 수집 12-09 13:04 KST) · 첫 붓기율 44%(14/32) · 데일리 클리어 기기 7일 2 · Spill 첫 클리어 7일 8(클리어 유저 3)
- 12-09~10 결정 회의 3~12회차(오너 위임 12-08): D-1209-06~16·D-1210-01~06, DECISIONS 정본. 회의록은 12-09 스탠드업 스레드.

## 지금 상태
- prod sandlab.app = 새 셸 「Glass & Grain」(`src/ui-next/`). 고칠 파일은 ui-next 쪽(D-1202-13).
- 동결 해제(#291)·#256 크롬 PR2 머지(12-09). **2-8 재블라인드 측정 창**: blind ref `blind/2-8-rebind-1210`@1a8c00b, PREVIEW_LOCK=1a8c00b(#320). 대리 12-11~12, 판정 봉인 12-13 10시, (A) 출시 머지 칸 12-13 10~17시(12-14 금지). 기록은 #289 한 곳(D-1209-10·15·16).
- 상태 확정까지 **D-1208-03 경로(src/lib/spill·src/ui-next·src/components) main 머지 0** — #314·#315·#278 대기. 경로 밖 PR은 `git diff 5fb0be8 HEAD -- <경로>` 0줄 첨부, pr-guard blind-paths가 표시.
- 오늘의 레벨(S3): 2-8 상태 확정 전 출시 0(미룸 사유 스레드에).
- AdSense: 예측 12-28 주(D-1206-01). 광고 `ADS_ENABLED = false`.
- 라이브 확인은 이 환경에서 프록시 403 — 실기기·라이브 회귀는 사람 몫.

## 진행 중·열린 PR
- blocked: #218(2-8)·#262(2-9)·#278·#314(#288)·#243~#245(D-1209-13 해제 일정: #243 12-10 10~17시, #245→#244 12-14).
- draft #315(#311 1부, 머지 순서 ① 끝).

## 다음 할 일 (12-10 — 새 카드 0, ready 카드 충분)
1. [S1·ENG] #333(high-risk) 출시 트리 CI run id 12-12 18시까지 · #321 2부는 창 뒤 · #337 라이브 기준선 12-11 12시 · #296 원인 기록 12-11 20시.
2. [S2] #243 머지 12-10 10~17시(update-branch → CI 재실행, 15시 컷) · #344·#312 머지 12-12 20시 · 남는 칸 #285·#284.
3. [S3] #350(PR 12-12 20시)·#351(PR 12-13 20시)·#339(12-11 18시 머지)·#281·#309 · 12-11 20시 #208 첫 숫자 줄.
4. [S1] 동결 경로 밖·브랜치만: #305·#306·#311·#295·#297 · #322 1부.
- 12-10 계획: 하트비트 누락 4(#337·#333·#321·#296, ♥ 없이 PR만 남김) → ready로 되돌림. #316 재개 12-15라 ready 뗌(12-12 복귀).
- 열린 결정 0(open.json). #211 마감 12-10 18시 → 무응답이면 fx 클리어 카드 #295(D-1208-04·D-1209-01).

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
