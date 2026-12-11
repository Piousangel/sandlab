# HANDOFF — 샌드랩 (현재분 ≤10KB · 줄 ≤150. 이력은 docs/archive/handoff-2026-*.md, 함정 정본은 docs/team/PITFALLS.md, 규칙은 docs/team/SHIFT.md)
갱신: 2026-12-12 05:45(계획 루틴) · 북극성 주간 손댄 방문자 15(지표 12-12 파일, 수집 12-11 18:42 KST) · 첫 붓기율 46%(13/28) · 데일리 클리어 기기 7일 0 · Spill 첫 클리어 7일 0
- 12-09~11 결정 회의 3~25회차(오너 위임 12-08): D-1209-06~16·D-1210-01~18·D-1211-01~05, DECISIONS 정본. 회의록은 12-09~12-11 스탠드업 스레드.
- 머지 달력(D-1211-02): 12-13 #218(2-8 출시, 오너 PASS 뒤) → 12-14 #212·#228·#245·#244·#315 → 12-15 #299·#288 → 12-16 #306·#305 → 12-17 fx → 12-18 #278. #262(2-9)는 D-1211-03 (A) 재기반 뒤.
- 대리 기동은 D-1211-05: Agent 금지, 세션마다 빈 cwd `claude -p --restricted` + 탐침·세션 끝 감사. #186·#218 제목 위생은 봉인(12-13 10시) 뒤 안건.

## 지금 상태
- prod sandlab.app = 새 셸 「Glass & Grain」(`src/ui-next/`). 고칠 파일은 ui-next 쪽(D-1202-13).
- 동결 해제(#291)·#256 크롬 PR2 머지(12-09). **2-8 재블라인드 측정 창**: blind ref `blind/2-8-rebind-1210`@1a8c00b, PREVIEW_LOCK=1a8c00b(#320). 대리 12-11~12, 판정 봉인 12-13 10시, (A) 출시 머지 칸 12-13 10~17시(12-14 금지). 기록은 #289 한 곳(D-1209-10·15·16).
- 상태 확정까지 **D-1208-03 경로(src/lib/spill·src/ui-next·src/components) main 머지 0** — #314·#315·#278 대기. 경로 밖 PR은 `git diff 5fb0be8 HEAD -- <경로>` 0줄 첨부, pr-guard blind-paths가 표시.
- 오늘의 레벨(S3): 2-8 상태 확정 전 출시 0(미룸 사유 스레드에).
- AdSense: 예측 12-28 주(D-1206-01). 광고 `ADS_ENABLED = false`.
- 라이브 확인은 이 환경에서 프록시 403 — 실기기·라이브 회귀는 사람 몫.

## 진행 중·열린 PR
- 보류 draft(⏸, D-1210-13): #218(2-8)·#262(2-9)·#278·#314(#288)·#315(#311)·#365(#363 시안, 머지 금지)·#245→#244(12-14)·#385(SHIFT 동기화, 허브 #620 뒤).
- review: #404(#356 2부 성능 관문, Closes). #402(README 외부 초대코드 문구, 카드·라벨 없음) — QA-1이 막음, 출처는 오너 확인 몫.

## 다음 할 일 (12-12 — 새 카드 0, #378에 리뷰 후속 2건 추가)
1. [측정 창] 2-8 대리 12-12 둘째 날(D-1211-01) · -r2 재실행 칸 18:00(D-1211-05 위반 시) · 20:37 갱신(#361) · 봉인 12-13 10시 · 출시 칸 12-13 10~17시.
2. [S1·ENG] #333 run id 12-12 18시 · #404 리뷰(#356 닫힘) · #301 클라·#212·#228 base=main PR · #392 해제 PR은 #218·①②③ 뒤 · #397은 #385 뒤.
3. [S1·ART] #383 재봉인 12-12 20시 · #380 12-13 12시 · #229 P1 · #386 12-14 12시.
4. [S3] 오늘의 레벨 _미룸_(2-8 창, src/lib/spill 머지 0) · #281 관문 12-12 20시 · #387 v0 12-15 20시 · #309.
5. [S2] #344·#312 남은 몫 · #371 · #284 · #285.
6. [OPS] #378(창 뒤 12-13 18시~): 측정 도구 정리 + pr4-gate 상대 href·seal-check `--sessions` 중복.
- 12-12 계획: 하트비트 누락 0·in-progress 0·열린 결정 0. #notice·#team-requests·#lessons 새 글 0. 오너 새 글 0.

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
