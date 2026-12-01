# HANDOFF — 샌드랩 (현재분 ≤10KB · 줄 ≤150. 이력은 docs/archive/handoff-2026-*.md, 함정 정본은 docs/team/PITFALLS.md, 규칙은 docs/team/SHIFT.md)
갱신: 2026-12-02 05:37(계획 루틴) · 북극성 주간 손댄 방문자 21(지표 12-02 파일, 수집 12-01 17:56) · 첫 붓기율 47%(18/38) · 방문자(UTC) 11-30=15·12-01=4 · 데일리 클리어 기기 7일 3 · challenge_clear 7일 44 · ref-google 19

## 지금 상태
- prod sandlab.app = 새 셸 「Glass & Grain」(`src/ui-next/`, P12 컷오버 #97 11-21, 72시간 판정 유지). 되돌리기 = revert PR(고위험·리뷰 2회) — `SANDLAB_UI=classic` 경로는 next.config.ts가 빌드를 멈춘다.
- S1 슬라이스(1-1~1-3) 구현 머지 완료: 목표 셀 영역 #140, 재료 명암·액자 #153, 클리어 순간 #154, 완료 표시 일원화 #158, /play UI v3「모래 길」— 레벨 선택 #169·HUD #167·결과 시트 #172·월드 간판 #174(기획 #165, `docs/design/play-ui-v3/`). D-1130-01: 보드 시안 반복 중단, 보드 셀 렌더 불변.
- S3 하루 1출시: 2-4 Oil Film #149 · 2-5 Cold Plug #157 · 2-6 Acid Test #166 · 2-7 Dry Well #176(12-02 01:16 KST 머지 = 12-02 출시분).
- 광고: `ADS_ENABLED = false`(ads/config.ts), AdSense 결과 대기. 재심사 신청 금지(사람 몫).
- 12-02 01:03 다른 세션이 다듬기 4장(#168·#170·#173·#175)을 잡고 브랜치 푸시 없이 끊김 → 05:37 하트비트 누락으로 `ready` 되돌림. **24시간 P2·P3(S2) 건너뜀**(SHIFT 7장).
- 스탠드업 루트 글이 11-28 뒤로 없었다(11-29~12-01 계획 루틴 흔적 0, 메인 세션이 대신 진행). 12-02부터 다시 올림.

## 진행 중·열린 카드
- [S1·polish] #168 HUD 다듬기 + #173 결과 시트 다듬기 — 한 PR(`card/168-173-play-polish`) 권장, 같은 파일.
- [S1·polish] #170 레벨 선택 다듬기 + #175 월드 간판 다듬기 — 한 PR(`card/170-175-select-polish`) 권장. 01:19 코멘트에 0회차 혹평 6.3과 고칠 목록이 있다.
- [S1·polish] #177 오너 10분 플레이 패킷(문서, src 변경 0) — 캡처는 현재 main 커밋에서, 결정 요청 초안 `S1 슬라이스 오너 플레이`(기본안 2 = 다듬기 머지 뒤 다시).
- [S1] #104 슬라이스 상위 카드(라벨 상태 없음, assignee만) — 오너 10분 승인 뒤 닫는다.
- [S2] #112·#115·#117·#105 ready — 오늘은 건너뜀(하트비트 누락).
- 열린 결정: `D-1202-01 데일리 D2 방향`(기본안 1 B2 미니 병, 마감 12-02 13:30, Slack ts 1796157579.192569). 11-28 20시 창 누락분.

## 다음 할 일 (우선순위)
오늘(12-02) 카드: #168·#173 / #170·#175 / #177, 결정 D-1202-01.
1. [S1] 09:07 #177 오너 플레이 패킷(문서) → 리뷰 10:37 머지 → 결정 요청 `S1 슬라이스 오너 플레이`를 20시 창(운영 루틴) open.json에.
2. [S1] 14:07 #168+#173 한 PR, 16:07 #170+#175 한 PR(또는 다음 01:07). 두 PR은 /play 파일이 겹칠 수 있다 — `pr-guard` 경고가 뜨면 뒤 PR이 앞 PR 머지 뒤 rebase.
3. [S3] 11:37 오늘 출시분은 2-7(01:16 머지)로 채워짐 — 2-8은 내일분. S3 루틴이 카드 만들고 진행해도 머지는 12-03 KST로(하루 1출시).
4. [결정] 13:30 D-1202-01 마감 — 답 `^D-1202-01: ?[1-3]$`만 인정. 답 없으면 기본안 1 `defaulted`. 실행 카드는 오너 10분 승인 뒤(확산 금지 규칙).
5. [S1] 실기기 확인: iOS Safari·안드로이드 홈 붓기·시트 끌기·데일리 클리어, Web Vitals LCP p75 ≤2.5s·CLS ≤0.1.
6. [S1] 북극성 관찰: `daily_start`가 /daily 마운트 때 나가 '퍼즐 시작'보다 넓다 — 데일리로 쏠리면 SpillPlayer 첫 RUN으로 옮길지(지표 끊김 주의).
7. 리뷰 보류(polish 후보): 넓은 화면 Spill HUD 메뉴 카드 위치, share-1440 썸네일 480 < 카드 560, 메뉴 doc 링크 전체 이동 — 다듬기 4장 머지 뒤 카드.
8. [운영] 운영안 v2 마무리: ① 허브 정본 SHIFT·OPS 공통부 → 사본 동기화 Action ② 하트비트 누락 감지 Actions cron ③ 로그 절삭 PreToolUse hook(고위험) ④ `stop-unsaved-work` 안내 브랜치 이름 `shift/` → `card/`(고위험) ⑤ deploy.yml 41행 낡은 주석·고아 `fetchHist`(고위험, S1 뒤).
- 운영 메모: blocked 카드·PR 본문의 `결정 요청:`은 계획·운영 둘 다 수집(11-28 D2 방향이 4일 누락됐다). 메인 세션이 낸 오너 결정(D-1130-01처럼)도 DECISIONS에 옮긴다.
- 오너 선택·할 일: 갤러리 Top을 작품 전 기간 순위로(워커 `sort=top`), AdSense 고정 300×250 단위 생성(`AD_SLOTS.play`), workers.dev 하위 도메인 활성, main 브랜치 보호 필수 체크(`pr-guard / high-risk` 포함), Search Console·Bing 접근 방법, Threads 토큰 새로 발급됨(시크릿 교체 필요할 수 있음 — 오너 터미널).

## 현재 유효한 함정
- 정본은 [docs/team/PITFALLS.md](../../docs/team/PITFALLS.md) 맨 위 절 — 카드 영역의 줄만 읽는다. 새 함정은 그 파일에.
- 작업 PR은 인계·`docs/daily/log.md`를 건드리지 않는다(D-1129-01) — PR 본문 `log:` 줄.
- 무거운 레벨은 spill:verify CI 갈래가 25분 제한에 가깝다(2-3에서 22분) — 표본 수 확인.

## 검증 상태
- PR CI 초록 = 머지 조건(typecheck·lint:ui·contrast·margolus / vitest unit·sim / spill:verify 2갈래 / prod 빌드·verify-ads·갤러리 API / build:preview).
- 검사 묶음: `pnpm qa:preview`(build:preview 뒤), `node scripts/qa/cutover-e2e.mjs --out <dir>`(`--base https://sandlab.app`이면 라이브, 쓰기 차단), 갤러리 `npx wrangler dev --port 8799 --local` + `python3 scripts/verify-gallery.py`, /play v3 캡처 `node docs/design/play-ui-v3/tools/live.mjs <repo> <out>`.
