# HANDOFF — 샌드랩 (현재분 ≤10KB · 줄 ≤150. 이력은 docs/archive/handoff-2026-*.md, 함정 정본은 docs/team/PITFALLS.md, 규칙은 docs/team/SHIFT.md)
갱신: 2026-12-04 05:50(계획 루틴) · 북극성 주간 손댄 방문자 28(지표 12-04 파일, 수집 12-04 05:09 KST) · 첫 붓기율 48%(24/50) · 데일리 클리어 기기 7일 4 · Spill 첫 클리어 7일 41(클리어 유저 9)
- 12-03은 결정 회의 7회(D-1203-01~14, DECISIONS 정본)와 머지 26. 12-02 23시 회의 캡처분은 12-03 지표에 섞여 있다(D-1202-13 기록).
## 지금 상태
- prod sandlab.app = 새 셸 「Glass & Grain」(`src/ui-next/`). 고칠 파일은 ui-next 쪽(D-1202-13).
- /play '촌스러움'(오너 12-03): 계획 D-1203-05 → 크롬 PR1 #247·메시지 줄 #235·실패 줄 #249·#250 머지. 점수 기준점 5.0(D-1203-09). 크롬만으로는 +0 — 점수는 '장면'이 움직인다(D-1203-11). 데스크톱 첫 화면 PR3(6ba9ef2) 4.5 < 관문 5.5 → 3b 3안 같은 회차 채점(D-1203-13).
- **동결**: 보드 안 렌더(D-1202-11) + `pr-guard/render`(#259)가 렌더·크롬 경로(result·play·controls.css 등)를 막는다. 해제는 2-8 오너 블라인드 답 뒤. `cause.ts`는 동결 밖.
- S3: 2-8 Rain Check(#218) 출시 목표 12-08(D-1203-08·10). 2-9 Low Door(#262, base=2-8) 원인 분화 bad-pool·knower 2/20 완료, 대리 목표 12-10~11. 2-11은 12-08 뒤. `pnpm level:gate <id>`(#260).
- AdSense: 예측 12-28 주(D-1203-14). 순서 장문 4편(#242~#245) → #230 check:live 12-05 가동 → #227 스택 머지 → 오너 URL 검사·색인 ≥80%. 광고 `ADS_ENABLED = false`.
- 라이브 확인은 이 환경에서 프록시 403 — 실기기·라이브 회귀는 사람 몫.

## 진행 중·열린 PR
- #256 (#227 PR2 크롬) — review, layout-shift 고침(0.00035). 머지는 동결 해제 + 2-8 오너 답 뒤.
- #218 (#186 2-8) — blocked(출시 대기), head eda1bb7 verify 초록. #262 (#208 2-9) — blocked.
- #242~#245 learn 장문 4편 — blocked(D-1203-06 순서).
- 브랜치만: `card/227-pr3-layout` 6ba9ef2(PR 생성 권한 거절, 기준점 고정).

## 다음 할 일 (12-04 카드 — 새 카드 #265·#266)
1. [S3] 11:37 **#266 preview 시험 배포(main ref)** → 성공이면 #186: #218 고정 빌드 → 2-5 정식 재보정 → 2-8 캡처 대리 3명(D-1203-10). 실패면 대리 12-05 오후 + workers.dev 확인 오너 요청. 대리 시작부터 preview 잠금.
2. [S1] 09:07·14:07 **#265 #227 PR3b** 3안(㉮㉯㉰) 같은 회차 채점, 관문 ≥5.5. 동결 중이라 머지 0.
3. [S1] 16:07·01:07: #229 혹평 관문 세트 → #252(WebGPU 대체 화면)·#253(폰트) — 동결 경로 밖인지 pr-guard로 확인. #212·#228은 그 뒤.
4. [리뷰] 10:37·15:37·21:37: #256 재리뷰(머지는 동결 해제 뒤), 장문 4편은 D-1203-06 순서.
5. [S2] #230 check:live 12-05 가동 준비 → #263(level:gate 원인 코드 ≥2종, S3 남는 시간).
- 열린 결정 0. 오너 지원 요청(D-1203-13·14): #227 PR3 PR 생성 권한, #211 패킷 답(PR #226), 2-2·2-8 블라인드.

## 운영 메모
- 운영안 v2 남은 일: 허브 SHIFT·OPS 공통부 → 사본 동기화 Action, 하트비트 누락 감지 cron, 로그 절삭 hook(고위험), `stop-unsaved-work` 안내 브랜치 `shift/`→`card/`(고위험).
- 권한 거절(푸시·라벨·머지)이 12-02에 두 번 — 거절되면 '했다'고 쓰지 말고 다음 슬롯에 넘긴다(DV-1 정정 사례).
- 오너 선택·할 일: AdSense 재심사(팀 '가능' 보고 뒤 1회), 갤러리 Top 전 기간 순위, AdSense 고정 300×250 단위, workers.dev 하위 도메인, main 보호 필수 체크, Search Console·Bing 접근.

## 현재 유효한 함정
- 정본은 [docs/team/PITFALLS.md](../../docs/team/PITFALLS.md) 맨 위 절 — 카드 영역의 줄만 읽는다.
- 1440×900은 크롬 여유 4px — 데스크톱 크롬 +5px이면 보드 480→320. 보드 크기 불변식 테스트(#220 첫 커밋)를 지킨다.
- `challenge_start`는 Run마다 쌓이고 `first_stroke`는 홈 샌드박스 첫 획 — /play '첫 수' 이벤트는 #215의 `play_first_move`.

## 검증 상태
- PR CI 초록 = 머지 조건(typecheck·lint:ui·contrast·margolus / vitest unit·sim / spill:verify 자동 샤딩 / prod 빌드·verify-ads·갤러리 API / build:preview / pr-guard).
- 검사 묶음: `pnpm qa:preview`(build:preview 뒤), `node scripts/qa/cutover-e2e.mjs --out <dir>`, 갤러리 `npx wrangler dev --port 8799 --local` + `python3 scripts/verify-gallery.py`.
