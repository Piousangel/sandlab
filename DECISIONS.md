# 결정 기록

본문 = 최근 14일 + 아직 유효한 결정. 오너 결정은 `D-MMDD-NN` ID(SHIFT 8장). 그 전·대체된 항목은 [docs/archive/decisions-2026Q3-4.md](docs/archive/decisions-2026Q3-4.md):
- 2026-11-10 하루 1개 출시의 단위 = 레벨 + 공략 페이지 — v2 주기 상한(S1 확산 후 주 2레벨)으로 대체, '레벨마다 솔버 검증 공략' 원칙은 NORTH-STAR 3장에 유지
- 2026-11-10 챌린지·갤러리 연동 = 레벨 갤러리 — 11-16 '갤러리와 챌린지를 분리한다(오너)'로 대체
- 2026-11-10 운영 체계는 프로젝트 비종속으로 — v2 SHIFT·OPS(허브 정본 + 사본)로 이어짐
- 2026-11-15 주 2회 큰 기능 + 마케터 자율 게시 — 큰 기능 리듬은 v2 주기 상한으로 대체, 게시는 대기열 PR → Actions(D-1124-01)

## 2026-11-16 갤러리와 챌린지를 분리한다 (오너)
- 맥락: 11-10에는 '레벨 갤러리'로 둘을 연결하기로 했지만, 오너가 둘을 별개로 운영하길 원한다. 챌린지는 깨는 맛, 갤러리는 만드는 맛·공유하는 맛.
- 선택: 데일리 챌린지는 팀이 매일 고품질 1개를 낸다. 갤러리는 창작 도구를 쉽게, 결과를 예쁘게 바꾼다. 필요하면 서버를 추가한다(비용·장애 설계·기록 조건).
- 버린 안: 레벨 갤러리 연동(11-10) — 유저 레벨 발행은 나중에 다시 검토.
- 상세: docs/team/owner-direction-2026-11-16.md

## 2026-11-16 AdSense 재검토 전 광고 범위 축소 + 정책 페이지 보강
- 맥락: 9-21 반려(콘텐츠 없는 화면의 광고, 가치 낮은 콘텐츠). 점검 결과 광고 로더가 31개 페이지에 실리고, 그중 /learn 목록이 216단어로 가장 얇았다. Terms·Contact 페이지가 없었다.
- 선택: /learn 목록 광고 끔(verify-ads 허용 목록 제외), /terms·/contact 신설(정책 페이지라 광고 없음). 상세 docs/adsense/2026-11-16-readiness.md
- 버린 안: 얇은 레벨 화면(약 200단어) noindex — 실제 플레이 화면이고 광고도 없어 색인 유지, 본문 보강은 backlog로.

## 2026-11-19 참고 오픈소스 라이선스 규칙(참고 레포 조사)
- 코드 재사용 가능(MIT·Apache 등): react-spring, Motion, screen-shake, ZzFX, canvas-confetti, matter-js, planck.js, sandspiel(MIT) 등 — 라이선스 고지 유지.
- **코드 금지·아이디어만**: Sandboxels(R74n, 광고 포함 상업 이용 금지), Sand Game JS(README에 "법적으로 오픈소스 아님"), GPL·AGPL 계열(Powder Toy, lichess, Hextris). AdSense 사이트이므로 한 줄도 가져오지 않는다.
- 근거: docs/team/research/2026-11-19/reference-repos-uiux.md(46개 레포·별 수·라이선스 11-19 GitHub API 확인).

## 2026-11-19 샌드랩 UI·UX 전면 교체(오너)
- 오너: "챌린지 등 지금 UI·UX가 다 마음에 들지 않는다. 너무 옛날(2000년대 초반) 같다. 전면 교체했으면 좋겠다."
- 결정: 점진 개선이 아니라 사이트 전체 UI·UX를 새로 설계한다(디자인 디렉터 콘셉트 3안 → 오너 선택 → Figma 시안 → 단계 구현). 시뮬레이션 엔진·공유 URL 형식·SEO URL은 유지.
- 교대 팀 규칙(새 디자인 확정 전까지): 기존 화면의 **장식·레이아웃 개편 작업은 멈춘다**(곧 교체되어 버려진다). 대신 ① 버그(특히 모바일에서 지우기가 우클릭에만 있어 막힘) ② 엔진·성능·접근성 ③ 레벨·재료 로직 ④ 측정 이벤트처럼 새 UI에서도 살아남는 일을 한다.

## 2026-11-19 리디자인 방향 확정 = v2 「Glass & Grain(유리와 모래)」(오너)
- 시안: docs/design/redesign-v2/sandlab-v2.html(+ 390 홈·1440·데일리 결과 캡처, 캔버스는 엔진 실캡처). UI가 유리 용기와 모래로 만들어짐: 2:1 유리 우물, 재료 시험관 랙, 지층 병 스트릭, 모래시계, 갤러리 액자. Ember는 화면당 주 행동 하나. 이모지 0.
- 독립 전문가 리뷰 반영 후 docs/plans/ 단계별 PR 계획으로 구현(redesign-concept.md 5장 '새 셸을 옆에 짓고 한 번에 갈아탄다' 전략 유지).

## 2026-11-19 리디자인 S1 = A 라이트(오너)
- 비교: v3 390 홈 A 라이트 vs B 하이브리드(Kiln 계기 구역), docs/design/redesign-v2/v3/. 오너: "라이트가 나은 것 같다".
- 보완: 시험관 윤곽 ≥ .58, 옅은 재료는 결 패턴 + 이름 라벨. 캔버스 우물·Spill 보드 안쪽만 어두운 유리.

## 2026-11-19 리디자인 P2 데이터 계층 — 지층 순환표·유리알 공유 규칙·DailyRec 확장
- **STRATA_CYCLE(순서 고정, 바꾸면 지난 지층 색이 전부 바뀜)**: `sand, gunpowder, seed, lava, ash, acid, stone, plant, wood, water`. 층 색 = `STRATA_CYCLE[(dayNumber-1) % 10]`, 그날 레벨 재료와 무관(리뷰 B1). 풀 9개와 서로소라 레벨이 같은 날(9일 간격)끼리도 색이 다르다.
  - 고른 방법: 18종(empty 제외)에서 옅은 salt·steam·ice·metal을 뺀 14종 중 sand(브랜드 재료)를 포함하는 10종 조합 가운데 CIELAB ΔE76 최소 쌍 거리가 가장 큰 것(최소 17.8, stone–ash), sand를 #1로 두고 이웃한 날(순환 포함) ΔE 최소가 가장 큰 배열(72.7). 빠진 fire·smoke·wall·oil은 lava·ash·stone·wood와 거의 같은 색이다.
  - 주의(P7): sand·seed·acid는 Bone(#F4ECDD) 위 대비가 1.1~1.4:1이라 층 테두리(ink 1px)나 결 패턴이 필요하다. 재료색은 텍스트에 쓰지 않는다.
- **공유 텍스트 v2(유리알 규칙)**: `Sandlab Daily #<n> <알3개> <N move(s)>[ · <초>s]\nhttps://sandlab.app/daily`. 알 3개, 별 수만큼 앞에서부터 `●`(U+25CF), 나머지 `○`(U+25CB) — 기하 도형 블록이라 이모지로 바뀌지 않는다(Extended_Pictographic 아님). 칸 위치에는 뜻이 없다: 처음엔 CLEAR·GEM·PAR 칸 고정을 검토했으나 mask 없는 기록(당분간 전부)과 뜻이 엇갈려 거짓 정보가 된다는 독립 리뷰로 버림. 별 수 = mask가 있으면 비트 수, 없으면 stars. 시간은 ticks가 있을 때만. 레벨 id는 넣지 않는다(풀 9개라 id로 9일 주기가 드러남). 기존 `shareText`는 지금 /daily가 쓰므로 P5까지 유지.
- **DailyRec**: `ticks?`·`mask?`(CLEAR=1·GEM=2·PAR=4, score.ts 별 비트와 같음) 선택 필드. 키 `sandlab.spill-daily.v1` 불변, stars·moves만 넘기면 예전과 바이트 단위로 같은 JSON. 공식 기록 = 그날 첫 유효 클리어(덮지 않음). 읽을 때 잘못된 선택 필드는 생략, 그날 항목만 깨졌으면 다음 첫 클리어가 채움, 저장소 값이 통째로 손상됐으면 원본을 지우지 않고 저장을 건너뜀(예전과 같음).
- **재도전(연습) 기록은 저장하지 않는다.** 필요해지면 제안: 같은 키에 넣지 말고 별도 키 `sandlab.spill-daily-best.v1`에 {day: 최고 기록}만(공식 기록·지층·공유와 분리).
- **ticks·mask 실제 수집은 P5부터**: P2는 UI 변경 0 조건이라 컴포넌트를 건드리지 않았다. 지금 화면(DailySpill)은 onCleared가 {stars, moves}만 넘겨 그때까지의 기록엔 ticks·mask가 없다(읽기·지층·공유는 없을 때를 처리). P5에서 SpillPlayer onCleared에 `ticks: r.ticks, mask: starMask(st)`를 더해 saveDaily로 넘긴다. 더 일찍 모으고 싶으면 이 두 줄만 별도 PR로(화면 변화 없음).

## 2026-11-19 아이콘 v1 알갱이 점 규칙(23시 교대, 독립 리뷰 지적 반영)
- 콘셉트 3.4의 "1.5px 점"을 **반지름 1.25(지름 2.5px)**로 바꾼다. 2px 스트로크 옆에서 1.5px 점은 20px 크기에서 사라진다(시트 실측).
- "아이콘마다 점 1개"에서 **7종 예외**: pause·sound-off·link·next·back(점이 의미를 바꾸거나 가독성 저하), remix(두 화살촉이 중앙에서 만나 충돌), star-full(채운 원에 하이라이트를 구멍으로 뚫어 점 대신). 목록과 이유는 src/ui-next/icons/icons.ts `GRAIN_EXCEPTIONS`가 단일 출처이고 테스트가 강제한다.

## 2026-11-19 웹폰트 도입 — "웹폰트 추가 없이 시스템 폰트"(R1 3.1, specs/2026-11-18-spill-ui-overhaul-round1.md) 번복 (리디자인 S8, P1)
- 맥락: 오너가 "2000년대 초반 같다"고 판정한 원인 중 R9가 "시스템 폰트 단일 + 굵기만 변화"(redesign-concept.md 0-1). 독립 리뷰(11-19)도 폰트를 권고 11로 냈다. R1 때 웹폰트를 뺀 이유는 성능·AdSense 영향 최소화였다.
- 선택: Bricolage Grotesque 400(opsz 14)·700(opsz 48) + JetBrains Mono 500, 정적 인스턴스 + 라틴 서브셋 self-host(`src/ui-next/fonts/`, OFL.txt 동봉, 재현 `scripts/fonts/build-fonts.py`). `next/font/local`, `display: swap`, Bricolage는 `adjustFontFallback: 'Arial'`(size-adjust 폴백으로 CLS 방지). 실측 합계 47,408B(46.3KB) = 400 19,368 + 700 19,508 + Mono 8,532(라이선스 nameID 13·14 포함, 재실행 시 바이트 동일) — 목표 80KB 이하.
- 근거: ① 브랜드 고유성 — 디스플레이 서체+모노 라벨 2서체 체계가 '유리와 모래' 정체성의 절반(스크린샷 한 장으로 샌드랩임을 알게). ② 비용이 작다 — 외부 요청 0(self-host), 46KB, swap이라 글자가 막히지 않음. ③ 리뷰 권고(폰트 swap·size-adjust) 그대로.
- 조건: P1은 `preload: false`이고 새 셸(NEXT_PUBLIC_UI=next 프리뷰)에서만 실린다 — prod 빌드 out/ 전 파일이 base와 같다(buildId 제외). **LCP 영향은 P3(새 셸이 첫 화면에 서체를 쓰기 시작할 때) 프리뷰 Worker에서 Lighthouse 모바일로 실측**하고, Display만 preload로 바꿀지 그때 정한다. LCP가 2.5s를 넘기면 700만 남기거나 서브셋을 더 줄인다.
- 버린 안: Google Fonts CDN(외부 요청·개인정보·캐시 분리로 이점 없음), 가변 폰트 그대로(opsz·wdth·wght 3축 ≈ 라틴만 해도 2배 이상), 시스템 폰트 유지(R9 그대로).

## 2026-11-20 리디자인 P3 앱 셸 — 붙는 곳·내비 라우트·광고 안내판·폰트 preload
- **셸이 붙는 곳 = 글 콘텐츠 셸(ContentShell) 35페이지만.** 홈(`position:fixed` 캔버스)·/daily·/play/[id]·/gallery·/spill은 화면 전체를 쓰는 캔버스라 레이아웃에 헤더를 얹으면 겹치거나 100dvh가 넘친다 → 각 화면 PR(P4 Spill HUD·P6 홈·P9 갤러리)이 자기 헤더를 새 셸로 바꾼다. ContentShell은 `@ui-shell`에서 `ShellHeader`·`ShellFooter`를 받고, classic(prod)에서는 둘이 null이라 지금 헤더·푸터를 그대로 그린다(classic.ts import 0개 유지, prod out/ 171파일 main과 동일). 버린 안: layout에 전역 헤더(캔버스 화면과 겹침), ContentShell 통째 치환 별칭(별칭만 늘고 이득 없음 — 독립 리뷰 동의).
- **내비 = Pour(/)·Solve(/play)·Browse(/gallery)·Learn(/learn)**, 데일리는 헤더 pill(/daily). 라벨과 h1이 아직 다른 곳(/play h1 "Sandlab Spill", /gallery)은 h1·본문 diff 0 원칙 때문에 이번엔 안 바꾸고 P8·P9에서 맞춘다. 콘텐츠 셸 밖으로 나가는 링크는 일반 `<a>`(광고 로더가 캔버스로 따라가지 않게), 글끼리만 next/link.
- **내비는 840px 이상에서만 헤더에**, 그 아래는 메뉴 시트(`<dialog>` showModal — 바깥 inert, Esc, 포커스 복귀). 720px에서는 가운데 내비와 pill 사이 여유가 8px 안팎이라 올렸다(840에서 실측 73px).
- **데일리 pill**: SSR은 "Daily"(빌드 시각을 HTML에 굽지 않음), 마운트 뒤 `No.N hh:mm`(UTC 자정까지, 분 올림, 12ch 칸 예약 = CLS 0). 접근 이름은 보이는 글자로 시작(WCAG 2.5.3, axe 실측으로 고침).
- **광고 안내판 AdPlate(S11)**: 회백(--sl-ad)+빗금+점선, 'Advertisement' 라벨(11px ink-2, aria-labelledby), 바깥 여백 `max(24px, clearance)`, 고정 높이 예약(rect 250·banner 100 + 라벨 24). `ads`(그 페이지가 로더를 싣는가)와 `slot`이 둘 다 있어야 렌더 — 지금은 광고 단위가 없어(AD_SLOTS 빈 객체) 어디서도 렌더되지 않는다. 단위는 고정 크기로 만든다(반응형은 잘림 = 정책 위험).
- **회색 패널 중첩 린트(R3)**: `pnpm lint:ui` 규칙 2. 무채 면 = bone-2·ad·bone-line·kiln-2(+같은 hex, 잉크 rgba 틴트). CSS 선택자 조상·같은 파일 JSX 중첩을 잡는다. 컴포넌트 경계를 넘는 중첩은 못 잡음(리뷰·캡처로).
- **폰트 preload는 계속 false.** 로컬 Lighthouse 모바일(시뮬 스로틀, 머신 load 24~26, 압축 없는 로컬 정적 서버라 절대값은 부풀려짐)에서 prod vs 프리뷰: /learn LCP 4.3 vs 4.4s, /about 3.5 vs 3.4s, CLS 둘 다 0, FCP 0.8 → 1.1~1.4s. LCP 요소는 본문 `<p>`(시스템 폰트)라 Display 서체가 LCP를 정하지 않는다 → preload하면 본문 요청과 대역폭만 다툰다. 홈은 셸이 없고 CLS 0.17은 prod에도 있는 기존 값(P6 과제). 실제 프리뷰 Worker 배포 뒤(03시 QA) 다시 재고 LCP가 prod보다 0.3s 넘게 나쁘면 700만 남기기를 검토.

## 2026-11-20 리디자인 P4 Spill 플레이 HUD·데일리 시작 — 보드 가림 0, ticks·mask 수집
- **셸 치환**: `@ui-shell`에 `SpillHud`(chrome(vw)·Frame)·`DailyStart`를 더했다. classic.ts는 둘 다 null(런타임 import 0 — 계약 타입은 `import type`이라 지워짐), SpillPlayer·DailySpill이 null이면 지금 HUD·화면을 그대로 그린다. 레이아웃은 `computeLayout`에 선택 입력 `chrome {top,bottom,side}`를 더했고, 없으면 지금 값(HEADER_H·TRAY_MIN) 그대로.
- **보드를 가리는 것 0**: 리트라이·Undo·속도 원형 버튼(FloatButtons), 보드 위 메시지 알약·보석 알약을 새 HUD에서 뺐다. 목표·보석 = 보드 위 목표 줄(데스크톱은 오른쪽 목표 카드), 도구 = 보드 아래 트레이 맨 아래 줄(엄지 쪽), 메시지·Watch = 진행 줄(hudLine 형식 왼쪽, 메시지 오른쪽). Undo는 실제 canUndo(Spill 컨트롤러)에 연결 — S5 "Undo 빼기"는 엔진 비용 Undo(홈 샌드박스) 얘기라 해당 없음.
- **세로 예산**(src/ui-next/spill/chrome.ts, 테스트 고정): 모바일 헤더 48·목표 44·유리 테두리 3 | 보드 | 3·진행 52·도구 52·여백 8, 데스크톱(≥900) 헤더 56·테두리 4 | 보드 | 4·진행 52·도구 52·8. 진행 줄 52 = 진행(모노 1줄) + 힌트·실패 문장(본문 서체 2줄까지) — 독립 리뷰가 한 줄 말줄임이면 360에서 힌트 앞 18자만 보인다고 지적해 44→52. 진행·도구 줄은 트레이 맨 아래에 붙이고 남는 세로는 보드와 진행 줄 사이 Bone. 보드는 2:3 정수 장치 픽셀 배율 그대로 — 390×844(3x) 373×560(지금 HUD와 같음), 360×640(3x) 267×400(지금 HUD 320×480보다 한 단계 작음: 목표 줄·진행 줄 몫), 1440×900 480×720.
- **보드 좌우 여백**: 390에서 보드 유리가 화면 끝에서 약 5px — 시안(약 28px)보다 좁다. 지금 HUD와 같은 보드 폭(373px = 7 장치 픽셀/셀)을 지키려는 선택(여백 28px면 6/셀 = 320px로 한 단계 작아진다).
- **S9 '모노 라벨 ≤ 4'의 해석**: 라벨 = 이름표(배지 No.N·진행 줄·목표 카드 제목). 목표 칩 안 숫자 값(0/300)·속도 값(1x)은 값이라 세지 않는다.
- **Ember는 RUN 하나**(실행 중엔 Pause가 bone-2로 바뀌어 Ember 0). 동사 2개 이상 + 폭 < 420이면 동사 라벨을 접는다(아이콘 + 남은 수, 접근 이름 유지).
- **데일리 시작 화면**: 실루엣 = 틱 0 판을 `saturate(.25) brightness(.8)`로. 목표 문장 한 줄(같은 문장은 묶음)만, par·별·보석·레벨 요약(d.summary는 보석·par 별을 말함)은 싣지 않는다(S5). 이미 풀었으면 버튼이 "Practice"(연습)로. 플레이 화면 제목 옆 표식은 레벨 id 대신 No.N(풀 9개라 id가 주기를 드러냄 — P2 공유 규칙과 같은 이유).
- **ticks·mask 수집(prod 포함)**: SpillPlayer onCleared가 `{stars, moves, ticks, mask: starMask}`를 넘기고 DailySpill이 첫 클리어 때만 saveDaily로 저장. 재도전은 loadDaily 검사 + saveDaily 자체 가드로 덮지 않는다. P2의 "P5부터"를 P4로 당김(오너 지시).
- **prod 번들 변화의 성격**: 클라이언트 컴포넌트가 `@ui-shell`(classic.ts)을 처음 import해 클라이언트 그래프에 모듈이 하나 늘어나면서 webpack deterministic 모듈 id 두 개(4109↔6490)가 맞바뀌었다 — 그래서 무관한 청크(홈·에디터·벤치)도 바이트가 달라진다(내용 동일). /spill/bench HTML은 RSC 페이로드의 그 id만 다르다.

## 2026-11-20 '일일 출시'와 '리디자인 prod diff 0'의 상충 조정 (06시 회의)
- 상충: 오너 원칙 "하루 1개 이상 사용자에게 보이는 출시"(OPERATING) vs 리디자인 계획 "P1~P11은 프리뷰에서만, prod HTML diff 0". 11-19 P1~P4는 prod 체감 변화가 거의 0이었다.
- 결정: 리디자인 순서·prod diff 0 원칙은 그대로 두고, **각 P PR에 prod에 바로 내도 안전한 조각(데이터·문구·버그·접근성, 장식 변경 없음) 1개 이상을 싣는다.** 그 조각이 그날의 '출시'다. 조각이 없는 날은 버그 장부(docs/team/bugs.md) 항목 1개를 같은 날 고쳐 출시한다.
- P5의 prod 조각 = /daily 공유 문구를 shareTextV2로(레벨 id 제거). 근거·기획: docs/team/specs/2026-11-20-p5-result-share.md.
- 버린 안: (a) 프리뷰 출시를 출시로 친다 — 사용자가 못 보니 원칙 위반. (b) 리디자인을 멈추고 레벨을 낸다 — 오너 최최우선 지시 위반.

## 2026-11-20 리디자인 P5 결과 화면·공유 이미지 — 공유 텍스트 prod 교체, 연습 판은 이미지 공유 없음, 상위 N%는 자리만
- **셸 치환**: `@ui-shell`에 `SpillResult`를 더했다(classic = null → prod는 지금 ResultCard 그대로). SpillPlayer는 카드가 뜰 때 SpillResult가 있으면 그것을, 없으면 ResultCard를 그린다. 결과 화면은 플레이 헤더(48/56) 아래를 덮는 Bone 면 — 헤더(뒤로·소리·메뉴)는 그대로.
- **액자 = 실제 종료 프레임**: 결과 화면이 처음 그려질 때(useLayoutEffect) 엔진 캔버스(재료 + 발광 합성)를 160×240 캔버스로 한 번 복사한다. 오버레이(목표 테두리·연출 입자)는 넣지 않는다(작품만 건다). 이후 잔광 시뮬이 돌아도 액자는 멈춘 그림.
- **공유 텍스트(prod 포함)**: 데일리 공유는 전부 `shareTextV2`(레벨 id 없음). 결과 카드 Share는 #73(03시 QA)이 단 `share` prop으로 DailySpill 문구를 쓰는데, 그 문구가 옛 `shareText`(`Sandlab Daily #42 (1-3) ⭐⭐ …` — 레벨 id)였다 → 이 PR에서 그 문구를 shareTextV2로 바꿔 결과 카드·본문 버튼이 함께 바뀐다(ResultCard 코드 변경 없음). 옛 `daily.ts shareText`·테스트 삭제. shareTextV2·레벨 모드 v2 텍스트는 새 파일 `src/lib/spill/client/share.ts`로 옮겼다 — daily.ts는 홈 번들에도 들어가는 공용 모듈이라 거기 두면 score.ts 포맷터까지 홈 청크로 끌려간다(첫 빌드에서 실제로 봄).
- **공식 기록 vs 연습(S4)**: 공유 텍스트·이미지 숫자는 항상 공식 기록(그날 첫 클리어). **연습 판에서는 이미지 공유를 뺀다** — 액자 보드는 연습 판인데 숫자는 공식 기록이라 두 판이 섞인다(독립 리뷰 차단). 주 행동이 "Copy today's result"(공식 기록 텍스트)로 바뀌고 문구로 "Practice run…" 명시. 저장이 막힌 기기는 세션 안 두 번째 클리어부터 연습(ref).
- **공유 이미지**: 1:1 1080 · OG 1200×630 두 포맷만, 왼쪽 못·걸이줄·액자(보드 정수 배율 3/2), 오른쪽 Daily No.N(레벨 모드는 이름)·유리알·수·시간·sandlab.app. Bone 평면·블러 없음 → PNG가 작다(실측은 PR). 250KB를 넘으면 배율을 낮춰 다시 그린다. 결과 화면이 뜬 뒤 300ms에 두 포맷을 미리 렌더 — 누른 순간 navigator.share를 불러야 iOS 사용자 활성화가 살아 있다. 경로: Web Share Level 2(files) → 파일 공유, 실패(Abort 제외) 시 터치 기기는 텍스트 복사, 데스크톱(pointer: fine)은 다운로드, 파일 공유 없는 폰은 텍스트 복사.
- **상위 N%**: 서버 집계가 없어 `DailyStanding` 인터페이스와 `standingLine()`(값 없음·표본 < 50이면 null → 줄 미렌더)만. 06시 기획 v1의 '레벨 hist로 Faster than N%'는 쓰지 않았다 — /play 클리어와 섞인 전 기간 표본이라 '오늘 클리어한 사람 중'이 아니다(기획 반증 5와 같은 우려). DailySpill은 늘 null. 집계 설계 제안은 계획서 "P5 메모"(D1 `spill_daily`, 첫 클리어만 제출, 퍼센트·표본만 응답, 개인정보·위조 방어 단계). 집계 자체를 만들지는 오너 결정 대기(프리뷰 쓰기는 #76으로 이미 403 — 프리뷰 제출이 prod 집계에 섞일 걱정은 없음).
- **모바일 세로 예산**: 보드 높이 = 화면 높이 − 397(헤더·못·줄·매트·캡션 ≤170·stratum·Share image·간격) → 360×640에서도 Share image가 첫 화면 안(테스트 고정). 데스크톱(≥900)은 액자 왼쪽·캡션 오른쪽 2열, 1440×900에서 보드 320×480.
- **열린 문제 — 공유 이미지 스포일러(06시 기획 반증 1, 이 PR은 프리뷰 전용이라 prod 노출 0)**: 종료 프레임은 판 위치(파낸 자리·물줄기)를 그대로 보여 준다 — 같은 날 모두 같은 퍼즐이라 데일리 이미지는 정답 힌트가 된다. 컷오버(P12) 전에 정한다: ① 그날 데일리 이미지만 보드를 흐리게/모자이크(8셀) ② 다음 날부터 원본 ③ 결과 영역(목표 항아리 아래)만 크롭. 지금 구현은 요구대로 원본 프레임.
- **공유 시트에는 files + title만**(text 없음): files와 text를 같이 주면 일부 앱(WhatsApp)이 이미지를 버린다(06시 리서치 2). 텍스트는 Copy text.

## 2026-11-20 프리뷰 Worker = prod와 같은 D1 + 쓰기 차단(오너)
- 결정(오너 11-20): 프리뷰 Worker(`sandlab-preview`, 계획 S6)는 prod와 **같은 D1(sandlab-gallery)을 읽되 쓰기는 막는다.** 프리뷰 전용 D1은 두지 않는다.
- 구현: wrangler `env.preview.vars.READ_ONLY = "1"` → 워커 진입점이 `/api/*`의 GET·HEAD 외 모든 메서드를 핸들러 전에 403 `{"error":"preview is read-only"}`로 끊는다(`worker/preview.ts readOnlyBlock`). 라우트 목록이 아니라 **메서드 기준**이라 앞으로 생길 쓰기 라우트(PUT·DELETE 포함)도 자동으로 막힌다. 지금 막히는 것: POST `/api/scenes`(업로드)·`/api/scenes/:id/vote`·`/api/daily`·`/api/spill/level/:id/clear`·`/api/track`. prod(최상위 설정)에는 변수가 없어 동작 불변.
- 화면: `NEXT_PUBLIC_READ_ONLY=1`(build:preview에만) → 새 셸 헤더 아래·메뉴 시트에 "Preview is read-only..." 한 줄(`src/ui-next/shell/ReadOnlyNote.tsx`). **UI 플래그(NEXT_PUBLIC_UI)와 분리** — 컷오버(P12)에서 prod가 next 셸로 빌드돼도 안내가 prod에 안 뜬다. prod 배포 스크립트는 이 변수를 비우고, verify-ads(prod 모드)는 변수·`data-sl-read-only`가 있으면 실패.
- 이유: (1) 리디자인 검수는 실제 갤러리·데일리 통계가 보여야 의미가 있다 — 빈 D1이면 갤러리·히스토그램이 비어 화면 판단이 틀어진다. (2) 프리뷰 쓰기가 prod 랭킹·데일리 통계·IP 레이트리밋 표에 섞이는 사고를 원천 차단. (3) D1 하나·마이그레이션 하나로 운영 부담 0.
- 한계: 쓰기 버튼(갤러리 업로드·투표, 데일리 기록 자동 전송)은 아직 classic 컴포넌트에 있어 프리뷰에서도 눌린다 — 서버가 403으로 막고 기존 오류 처리대로 실패한다(prod 화면 변화 0을 지키려 classic은 안 건드림). 새 셸이 그 버튼을 그리게 되는 P(갤러리·결과 화면)가 `PREVIEW_READ_ONLY`로 disabled + 안내를 붙인다. 데일리 시작 화면의 "Your first clear is today's official record." 문구도 프리뷰에서는 사실이 아니다 — P5(src/ui-next/spill) 쪽에서 처리.
- 알려진 한계 2: 차단은 메서드 기준이다. 앞으로 GET에서 D1에 쓰는 라우트(예: 조회수 증가)를 만들면 프리뷰에서 뚫린다 — 그런 라우트를 만들지 않거나, 만들 때 READ_ONLY에서 DB를 쓰기 거부 래퍼로 감싼다.
- 버린 안: 프리뷰 전용 D1 — 빈 데이터로 검수가 무의미, 스키마·마이그레이션 이중 관리. NOINDEX=1에 쓰기 차단을 묶기 — 뜻이 다른 두 스위치를 하나로 묶으면 나중에 한쪽만 바꿀 수 없다.

## 2026-11-20 리디자인 P7 /daily 지층 허브 — '아직' vs 결측, 경계선, 광맥, 공유 이미지 스포일러 가림
- **허브 = 데일리 시작 화면(P4 DailyStart) + 지층 병**(`src/ui-next/daily/` StrataJar·strataModel). 모바일은 오늘 카드 아래, 데스크톱(≥900)은 오른쪽 340px 칸. 프리뷰 빌드 전용(classic 무변경). 날짜 지시선 캡션은 여기에만(S5).
- **층 규칙**: readStrata 최근 30일(전 기간을 읽어 연속·광맥을 센 뒤 창만 그림). 색 = STRATA_CYCLE(P2 그대로). **별 수 = 두께(1·2·3별 7·10·13px) + 결(ink 알갱이 점 1·2·3개/8px 타일)**. 합이 병 안쪽 220px를 넘으면 비율 축소(30층 3별에서 약 7px).
- **오늘 미해결 = '아직'(pending)**: 채움 없는 점선 윤곽, 2별 두께 자리를 예약, 캡션 "today · not yet". **결측일 = 얇은(4px) 빗금 공백층 + 점선**, 캡션 "missed"(이어진 결측은 "11-14 to 11-16 · 3 missed" 한 줄). 모양(윤곽 vs 빗금)·두께·문구 세 가지로 구분한다. 오늘 아직은 연속 기록을 끊지 않는다(어제까지 셈).
- **빈 상태**: 첫 기록(전 기간 기준) 이전 결측은 그리지 않는다 → 처음 온 사람은 '아직' 하나뿐인 빈 병 + "Each daily you solve pours one layer." 출시 초기(30층 미만)는 바닥부터 쌓이고 위는 빈 유리(높이 고정, 늘리지 않음). 오래 쉰 사람은 신규로 보이지 않게 창 안 결측을 그대로 그린다(독립 리뷰).
- **경계선**: 유리(Bone 위 흰 38%) 위 대비 3:1 미만 재료는 층 윗면·아랫면에 ink 1px — 계산으로 정한다(`needsEdge`, 테스트 고정). 실측 대상 = sand·seed·acid(1.1~1.4)에 더해 lava·plant(2.3~2.6)도. 경계선은 모든 채움 뒤 별도 패스(층별로 그리면 윗층이 선 절반을 덮음 — 리뷰). 재료색은 SVG 채움에만, 글자는 ink·ink-2·ember-text.
- **광맥(vein) = 실제 기록 기준만**: 연속으로 푼 날이 7·14·30·60·100·200·365에 닿은 그 날 층에 흰 알갱이 3개 + 캡션 "7-day vein"(재료 이름 대신 — 캡션 칸 폭). 다음 목표 줄 "5-day run · vein at 7 days, 2 to go"는 연속 ≥ 1일 때만. 예상·가짜 광맥 없음.
- **지시선**: 위(오늘)부터 4줄 + 맨 아래(가장 오래된 층) 1줄, 18px 간격으로 밀어 겹침 0. 그림은 aria-hidden, 같은 내용을 화면 밖 `<ol>`로 읽힌다(하루 한 문장).
- **물결**: 경계 진폭 ≤ 이웃 층 중 얇은 쪽의 25%(곡선 엇갈림 없음, 테스트), 부호 = 날짜 번호 홀짝(창이 하루 밀려도 층 모양 유지).
- **새 셸 플레이 화면 설명 패널(DailyAside)**: describeLevel 요약("1-3 Two Pots is…")·"Open 1-3 in the level list"·옛 주황 Share result 버튼을 뺐다. 공유는 결과 화면(P5)의 Share image·Copy text 하나로. 목표 문장은 목표 줄·목표 카드에 이미 있어 빼고(리뷰), 기록 한 줄·How to play·힌트·링크(/daily, /play)만. 인라인 색 없음 → `.sl-sp-aside a`의 `!important`는 `a[style]`(옛 /play/[id] 본문)로 좁혔다. /play 본문이 새 셸로 옮겨지면(P8·P10) 남은 두 덮어쓰기 규칙을 지운다. classic은 `DailyAside = null` → DailySpill이 지금 패널을 그대로 그린다.
- **공유 이미지 스포일러(팀 결정)**: 데일리 공유 PNG는 **그 퍼즐의 UTC 날짜 안에서는** 보드를 모자이크 — 16셀 칸 평균 + 보드 전체 평균 쪽으로 50% 평탄화, **목표(항아리) 칸만 선명**('bad' 칸은 가림), 오른쪽 글(No.N·유리알·수·시간·sandlab.app)은 선명, 한 줄 "Board hidden until tomorrow (UTC)". **다음 UTC 날부터 원본**(결과 화면에 머문 채 자정을 넘기면 이미 만든 가린 PNG를 그대로 씀 — 안전한 쪽). 8셀 칸은 1-3 실측에서 파낸 두 자리·물줄기 기둥이 칸 색으로 읽혀 16셀 + 평탄화로 키웠다. 모자이크 사본을 못 만들면 보드를 비운다(원본 노출 금지). 결과 화면 안 액자(본인 화면)는 원본.
- **레벨 모드(/play)는 원본** — 레벨은 고정 공략이라 같은 날 겨루는 사람이 없고, 공략 글(/play/:id/guide)도 공개돼 있다.
- **한계(리뷰, 과장 금지)**: 가림은 '피드에서 남의 첫 시도를 망치지 않는 매너' 수준이다. 같은 날 /play/<같은 레벨>을 풀면 원본 이미지가 나가고, 데일리 풀이 9개라 다음 날 공개되는 원본은 9일 뒤 데일리의 정답이기도 하다. 막으려면 데일리 전용 레벨(풀 확장)이 필요 — 별도 판단.
- 지층 병 이미지를 결과 공유에 넣는 안은 이번에 하지 않는다(범위 밖, 제안만: 1:1 이미지 오른쪽 아래 작은 병 — 연속 기록이 공유 동기가 됨).

## 2026-11-20 리디자인 P8 /play 전시실 — 정적 썸네일, '곧 공개' 칸, h1 유지, 광고 자리
- **전시실 = 새 셸 `@ui-shell` PlayGallery**(`src/ui-next/play/`, classic null → prod /play는 지금 화면 그대로). 화면 전체 Bone, 레벨 보드 썸네일만 어두운 유리 액자(S1). 월드별 줄 = 모노 라벨 "World N · 이름" + 구분선 + "n / m stars", 칸 = 썸네일·레벨 id·이름(두 줄까지)·유리알 별 0~3(star-full/empty 아이콘, 이모지 0). 잠긴 칸 = lock 아이콘 + 썸네일 45%, 누르면 그 월드 바로 아래에 "Earn N stars in World n-1 to open this room."(role=status, aria-label에도 — prod lockMessage는 별 기호라 말로 바꿈). 잠금 규칙은 catalog.ts 그대로.
- **썸네일 = 빌드 전 스크립트로 구운 정적 PNG**(`npx tsx scripts/gen-level-thumbs.mts` → `public/ui-next/levels/<id>.png` + `levels.json`의 레벨 해시). 시작 보드(parseLevel + 엔진 팔레트, 노이즈는 맵 문자 2×2셀 단위) + 목표 1셀 윤곽 + 보석 점, 정답 경로 없음. 160×240 팔레트 PNG 2.3~4.6KB(11개 합 34.7KB, 상한 15KB/개). 셀 단위 노이즈는 흙 많은 1-2가 12.4KB라 버렸다. 라이브 캔버스 0. 레벨을 고치면 play.test가 해시 불일치로 실패 → 스크립트 재실행. 정적 파일이라 prod out/에도 12개 파일이 생기지만 어느 prod 페이지도 참조하지 않는다(포스터 아틀라스와 같은 방식).
- **'곧 공개' 칸**: 마지막 월드가 10칸보다 적을 때만, 최대 2칸(점선 윤곽 + 모래시계(daily) 아이콘 + "Soon", 링크·이미지·이름 없음 — 잠긴 칸의 lock과 다른 아이콘: "별을 모으면 열린다"로 읽히지 않게, 리뷰). 가짜 레벨 이름·썸네일 금지.
- **주 행동 하나(Ember)**: 기록 없음 "Start with 1-1 First Drop"(prod의 시작 링크와 같은 문구) → 진행 중 "Continue with <열린 칸 중 3별 아닌 첫 레벨>" → 전부 3별 "Every room solved. Play today's daily". 높이 고정이라 진행을 읽은 뒤 문구만 바뀐다(CLS 0, prod는 기록이 있으면 시작 링크가 사라져 아래가 밀린다).
- **h1은 prod 그대로 "Sandlab Spill"(SEO diff 0)**, 내비 라벨 Solve와는 h1 위 모노 눈썹 라벨 "Solve"로 맞춘다(S10). 이유: 시안의 "Puzzles"나 "Solve"는 검색어(Sandlab Spill)를 잃고, title("Sandlab Spill — falling-sand physics puzzles")과도 멀어진다. h1을 바꾸려면 컷오버(P12) 전에 SEO 판단으로 따로.
- **본문 = prod와 같은 문장**: 소개 2문단은 page.tsx의 상수 하나를 두 빌드가 함께 쓴다("How Spill works" 카드 안), 'All levels' 목록(레벨·공략 링크)·데일리 줄 유지. 카드에 공략 링크(1-1 guide)와 Learn 글 `/learn/margolus-falling-sand`(Spill 보드도 같은 낙사 규칙) 링크. 실측: /play main 단어 438→485, 링크 35→37.
- **광고(S11)**: AdPlate를 월드 카드 아래 1곳(format rect, 간격 32px, 'Advertisement' 라벨), 슬롯 `AD_SLOTS.play`가 비어 있어 지금은 렌더 0. 오너와 만들 단위 제안: **고정 300×250 디스플레이 1개**(모바일 390·360 폭 안, 1440에서도 본문 열 안) — 반응형 단위 금지(안내판 고정 높이 250 + 라벨 24).
- **/play/[id] 설명 패널 = `@ui-shell` LevelAside**(DailyAside 방식): 인라인 색·opacity 없음 → spill.css의 `.sl-sp-aside a[style]`·`p[style*='opacity']` !important 두 규칙 삭제. 순서 = SpillPlayer의 How to win(목표)·Stars 다음 바로 How to play(방법)·힌트, 그 뒤 About this level(요약)·Materials·링크(문장·링크는 prod와 같다). 프리뷰 읽기 전용이면 "your stars stay in this browser, but clears aren't added to the shared stats" 한 줄.
## 2026-11-20 리디자인 P6 홈 「Pour」 — 셸 치환·링크 순수 함수 위치·데모·미지원·진입 상태
- **셸 치환**: `@ui-shell`에 `HomePour`를 더했다. classic.ts는 null → `src/app/page.tsx`가 `HomePour ? <HomePour/> : <SandCanvas/>`로 지금 SandCanvas를 그대로 그린다. 새 홈 코드는 `src/ui-next/home/`(HomePour·Rack·HomeSections·model·home.css)에만. 엔진 무변경 — 옛 홈과 같은 공개 API(init·upload·start·brush·readback·clear·destroy)만 부른다.
- **`#s=` 파싱·parent 결정을 순수 함수로(P2 인계 착수 조건)**: `sceneIdFromHash`·`SCENE_HASH_RE`·`hasEmbeddedScene`·`publishParent`·`publishedLinks`. 옛 홈·새 홈이 같은 함수를 부른다. 골든셋의 '소스 트립와이어'는 함수 호출 테스트 + 두 홈의 계보 연결 지점 확인으로 바꿨고, 골든 해시 표(12행)는 그대로 통과.
  - **위치를 `src/lib/sand/urlState.ts`로 한 이유(실측)**: 처음엔 새 파일 sceneLink.ts였는데, SandCanvas 쪽 webpack 연결 모듈(concatenated module) 구성이 바뀌어 모듈 id가 9880→9453으로 바뀌었고 prod index.html의 RSC 페이로드까지 달라졌다. SandCanvas가 이미 import하는 urlState.ts에 두면 모듈 수·id가 그대로 → prod HTML 차이가 **홈 페이지 청크 파일명 해시 1개**로 줄어든다.
  - prod 동작 동일 증명: base(main) vs 브랜치 prod 빌드에서 골든 링크 10개 진입 + 붓기 + Publish(가짜 업로드, prod 미전송)의 배너·parent·발행 후 해시·공유 링크가 10/10 같음.
- **첫 방문 데모**: 키 `sl.pourdemo.v1`이 없을 때 1.5초 동안 위쪽 가운데(6%)에서 모래 한 줄기(반경 9). 첫 터치에 즉시 멈추고(데모가 부은 모래는 남김 — 옛 홈과 같은 손실감 회피), reduced-motion·재방문·링크로 연 장면이면 없음(손가락 힌트만, 15px). 옛 홈의 900프레임 앰비언트 데모(물·용암 버스트)는 새 홈에 없다 — 계획서 '1.5초 데모'를 따름.
- **Share**: 첫 획 전(링크 장면 복원 전)에는 흐림 + `aria-disabled` + 숨김 이유("Pour something first."). 누르면 공유 시트(링크 `#g=` 만들기·복사·네이티브 공유, 갤러리 Publish, 10초 녹화). 프리뷰는 Publish·제목 입력 disabled + READ_ONLY_NOTE.
- **WebGPU 미지원(B4 ③)**: init 실패만(복원 단계 실패는 빈 화면) — 헤드라인 "Today’s puzzle works here." → 오늘 카드 + Solve today(주 CTA) → 실엔진 정지 프레임(`public/ui-next/home/still.webp`, 프리뷰 홈에서 붓고 캡처, 12.6KB) + gpuAdvice 이유 + 카카오면 Open in browser(openExternal 기존 스킴) + Copy link → 벽 미리보기.
- **진입 상태(B4 ④)**: 헤드라인 = 장면 제목, 부제 = `by <이름> · N remixes`. **단건 조회 API(`GET /api/scenes/:id`)는 작성자 이름을 싣지 않아**(목록만 실음) 지금은 항상 "From the gallery"로 — '익명'이라고 단정하지 않는다. 이름을 보이려면 워커 단건 SELECT에 `creator_name AS creatorName`을 더하는 별도 PR(P9 갤러리 때 권장). 리믹스 배너는 재료 줄 자리(같은 높이 56)를 차지해 밀림 0, 닫으면 재료 줄 + Original(`/s/:id`, 옛 홈과 같은 대상).
- **CLS**: 헤드라인 두 줄·우물 2:1·재료 줄·랙·도크·오늘 카드·지층·벽을 SSR부터 높이 고정. 로컬 실측(첫 방문 5초) 390·360 = 0, 1440 = 0.0002(prod 홈 0.0047). 계획서의 'prod 0.17'은 Lighthouse 모바일 값이라 같은 조건 재측정은 프리뷰 배포 뒤 03시 QA 몫.
- 버린 안: SandCanvas에 prop을 더해 새 틀로 그리기(prod 청크·동작이 크게 바뀜), 새 홈에서 작성자 이름을 목록 API로 따로 찾기(요청 1회 추가·정확하지 않음), 시험관 스트립 애니메이션(S7 — 선택 관 루프는 P11).

## 2026-11-20 리디자인 P9 갤러리 「The Wall」 — 단건 API creatorName(prod), 큐레이션 = 기존 공개 장면, 라이브 1점, pill 'Daily'
- **워커(prod에 들어감, 필드 추가만)**: `GET /api/scenes/:id`(풀·`?meta=1` 둘 다)에 `creatorName`을 싣는다(`creator_name AS creatorName`). 이름은 목록(`/api/scenes`)이 이미 같은 키로 공개하는 값이라 **노출 범위가 늘지 않는다**. `creatorId`는 단건에 싣지 않는다(목록에는 있지만 이 화면에 필요 없음 — 최소). 익명 업로드는 `null`. 기존 필드·캐시 헤더(풀 1시간·meta no-store) 그대로. 지시서는 `creator_name`이라 했지만 응답 키는 목록·클라이언트 타입(`SceneMeta.creatorName`)·P6 홈 코드가 이미 쓰는 camelCase로 맞췄다(같은 값, 다른 키 두 개를 만들지 않음).
  - 효과: P6 홈 진입 부제가 `by <이름> · N remixes`로 나온다(HomePour는 이미 `sc.creatorName`을 읽고 있었다 — 서버만 비어 있었음). 테스트 worker/scene-one.test.ts, verify-gallery.py에 단건·meta·익명 3항목 추가.
- **큐레이션 12점 = 이미 공개된 팀 작품 id(새 업로드 0)**: prod D1에 쓰지 않는다는 조건이라 `#g=` 인코딩(복잡한 장면은 URL 예산 6000자 초과 — 측정된 한계)보다 기존 id가 낫다. 갤러리 44점 중 아트 카운슬(2026-08 라운드 1~6, 인계서 이력에 제목이 남은 것)이 만든 작품만 후보로 삼고, 실엔진 캡처의 색조(채도 ≥ .25 픽셀 평균 색상각)와 팔레트를 보고 12점을 골랐다 — 노랑 용암·하늘 물·호박 나무·라임·주황+청록·은색 단색·띠 무지개·남색·회색+라임·흰 얼음·나무 선·슬레이트 도시(`src/ui-next/gallery/picks.ts`). 사용자 장면(이름 있는 것·Untitled)은 넣지 않았다.
  - 작성자 표기 "Sandlab": 팀이 이름 없이 올려 D1 creator_name이 비어 있다 → 갤러리 카드는 picks.ts로, 홈 진입 부제는 `isSandlabPick(id)`일 때만 'Sandlab'으로 채운다(사실과 같다).
  - 썸네일: 서버 썸네일이 아니라 **로컬 실엔진 캡처**(프리뷰 홈 `/#s=<id>`를 헤드리스 Metal WebGPU로 열어 1.5초 돌린 우물) → webp 640×320, 개당 3.4~19.1KB(≤ 20KB 테스트 고정). 재생성 `scripts/capture-wall.cjs`.
  - 한계: 색조가 무지개처럼 고르게 퍼지지는 않는다 — 재료 팔레트가 따뜻한 쪽(용암·나무·불)과 차가운 쪽(물·얼음)에 몰려 있고 보라·빨강 장면이 갤러리에 없다. "이웃끼리 겹치지 않게" 순서로 보완.
- **정렬 Hot·New·Top = 기존 API만**: Top은 작품 순위가 아니라 `/api/creators/top`(표를 많이 받은 작성자) → 누르면 그 사람 작품(`?creator=`). 전 기간 작품 순위 API는 만들지 않았다(워커 변경은 필드 추가만이라는 범위). 옛 갤러리의 Yours(내 작품·표 델타)는 이번 화면에 없다 — 컷오버(P12) 전 이식 필요.
- **라이브 캔버스 ≤ 1**: 부모가 `live` 하나({key, via})만 들고(`nextLive`·`endLive` 순수 함수), LiveCanvas가 그 한 점에만 SandEngine을 띄운다. **key = 구역+id**(`pick:`·`all:`) — 큐레이션 장면이 아래 목록에도 같은 id로 나오므로 id만 쓰면 두 액자가 같이 켜진다(독립 리뷰 차단 1, 반영). 데스크톱은 마우스를 0.3초 올려 두면 재생·벗어나면 정지, hover 재생 중 Play를 누르면 멈춤이 아니라 고정(리뷰 3). 터치는 제목 줄 오른쪽 Play(44×44, 그림을 가리지 않음). reduced-motion이면 hover 자동 재생 없음(버튼은 허용), WebGPU 없거나 init이 한 번 실패하면 Play 버튼을 거두고 남은 hover 타이머도 무시(리뷰 4), 1200×600이 아닌 옛 장면은 Play 없음(리뷰 2), 화면 밖·탭 숨김·GPU 손실이면 스스로 멈춤. 아래 목록에서도 팀 큐레이션 장면은 "by Sandlab"(리뷰 5).
- **투표**: 기존 voteScene(브라우저당 1회). 프리뷰는 `PREVIEW_READ_ONLY`로 버튼 disabled + 한 줄 "Voting is off in this read-only preview."(aria-describedby). **More**(무한 스크롤 아님): 누른 뒤에만 아래가 늘어난다, 새 업로드로 offset이 밀려 같은 id가 다시 오면 버린다(`appendPage`).
- **광고 안내판 없음**: /gallery는 verify-ads 허용 목록 밖(라이브 캔버스 화면). AdPlate를 넣지 않았다.
- **헤더 데일리 pill(P3 셸)**: 보이는 글자 `Daily · 06:12`(번호는 접근 이름으로), 접근 이름 `Daily · 06:12, puzzle No.43, 6 hours 12 minutes left` — 보이는 글자로 시작(label-in-name). P6 3초 테스트 3/5 "No.42 00:52가 뭔지 모르겠다" 반영. 칸 폭 12ch → 13ch(시간이 채워져도 폭 고정, CLS 0).
- 버린 안: 큐레이션을 `#g=` 문자열로 저장(장면 크기 따라 URL 예산 초과·홈 진입이 'A scene someone shared'로 제목 없음), 새 업로드(지시: prod D1 쓰기 금지), 정렬 Top을 위해 `sort=top` API 추가(범위 밖 — 필요하면 별도 PR), 썸네일 위 Play 버튼(작은 2열 카드에서 그림의 1/4을 가림).

## 2026-11-20 리디자인 P10 글 페이지 — 셸 치환 방식·본문 서체(실측)·광고 자리·AdSense 단위 연결
- **치환 방식 두 갈래**: ① 데이터로 그리는 글(Learn 글·레벨 공략·재료 목록·재료)은 `@ui-shell` 전용 화면(LearnArticle·GuideArticle·MaterialsIndex·MaterialPage, `src/ui-next/content/`)이 page.tsx가 넘긴 **같은 데이터**로 그린다. JSON-LD는 page가 객체 하나를 만들어 두 빌드가 같이 쓴다. ② 손으로 쓴 산문(About·Privacy·Terms·Contact·Learn 허브·404)은 ContentShell이 `ContentFrame`(classic null)으로 넘기고, **같은 JSX에서 옛 다크 인라인 style만 걷어낸다**(`stripStyles`, React.Children + cloneElement — id·href·aria·글자는 그대로). 문장을 두 벌로 복사하지 않고, P4의 `!important` 덮어쓰기도 쓰지 않는다. Learn 허브만 `kind="index"`(ContentShell prop, prod HTML 영향 없음)로 글 카드.
- **새 셸이 더한 글자는 `data-sl-chrome`**: 목차 제목 "On this page", 이전/다음 라벨, Learn 글·재료의 이전/다음 카드(prod에 없던 탐색), 광고 라벨. 파리티 검사(`scripts/qa/content-parity.mjs`)는 이걸 빼고 prod와 단어·링크 수·순서를 대조한다(35쪽 전부 같음).
- **본문 서체 = 시스템 산세리프(제목만 Bricolage 700)**. Lighthouse 모바일 6쪽 × 3회 중앙값(로컬 정적 서버, 기본 throttling): 시스템 본문 4.46~5.22s vs Bricolage 400 본문 4.76~5.09s — 차이는 측정 잡음 범위(±0.3s), 폰트 파일은 헤더가 이미 3개를 받아 바이트 차이 0. 갈린 것은 CLS: Bricolage 본문은 /about에서 swap 재배치 0.011, 시스템은 0. 긴 글(1,500~1,900단어)의 가독성도 시스템 쪽. P3 이전(옛 다크 본문) 기준선 4.71~5.51s와 같은 수준 → LCP 2.5s 게이트는 이 PR이 아니라 P11(렌더 차단 CSS·JS)에서 다룬다.
- **광고 자리(S11)**: 글 페이지마다 본문 중간 1곳(가운데 섹션 뒤 / 산문은 가운데 h2 앞 / 재료 목록은 Powders 뒤 / 재료는 본문 문단 뒤) + 글 끝 1곳(article 뒤, 이전/다음 위). 둘 다 AdPlate(간격 32px, 'Advertisement', 다른 면). 광고 로더 없는 페이지(Learn 허브·정책 페이지·404)는 자리 0. 글 안 라이브 데모(캔버스)는 지금 없음 — 생기면 광고와 24px+·동시 라이브 1개 이하.
- **AdSense 단위(오너 11-20 생성, docs/team/adsense-units.md)**: `play` 9581379414(300×250), `contentMid` = 고정 크기 **단위 2개를 800px에서 갈아 끼움** — 320×100 6955216070 / 728×90 5642134405(마운트 뒤 맞는 쪽 ins 하나만 DOM에 — 리뷰: push는 첫 미처리 ins를 채운다. 768이 아니라 800인 이유 = 데스크톱 스크롤바 15px 포함 768~790에서 728이 열을 넘침), `contentEnd`(300×250)는 단위 없음 → null(렌더 0). 반응형 단위는 쓰지 않는다(고정 높이 예약·overflow hidden이라 잘림 = 정책 위험). 새 셸(프리뷰)에서만 렌더, prod 화면 변화 0, 재심사 신청 금지.
- **컷오버(P12) 주의**: 승인 전에 새 셸을 prod로 내보내면 빈 안내판이 보인다 — 그 시점 승인 상태로 AD_SLOTS를 비울지 결정.
- 버린 안: 산문 페이지도 전용 화면으로 문장 복제(문장 두 벌 = 드리프트), 본문 Bricolage(LCP 이득 0·CLS 0.011), contentMid를 반응형 단위 1개 + CSS 크기 지정(오너가 고정 단위 2개를 만듦), 목차를 모든 글에(섹션 3개 미만이면 숨김).

## 2026-11-20 북극성 문서 + 오너 승인 A~H 배치 (오너 지시, 제품 전략)
- 맥락: 오너 "개별 사이트의 방향성을 잘 설정하고 팀 모든 인원이 그대로 나아가길". 스승님 제안 A~H(허브 mentor/lydia-hallie.md 7장)는 오너 "다 추천대로" 승인.
- 선택: `docs/team/NORTH-STAR.md`(90일, 11-20~02-17). 북극성 = **주간 손댄 방문자**(첫 획 또는 퍼즐 시작한 고유 기기). 유입이 하루 약 5세션이라 데일리 클리어 하나로는 병목(유입)을 못 본다(그로스 리뷰) → 데일리 클리어·외부 유입·첫 붓기율은 보조. 1단계 측정 PR로 `trackEvent`에 익명 기기 id와 첫 획 이벤트를 넣는다. 목표는 12-04 기준값의 배수.
- 연결: SESSION-GUIDE 맨 위 북극성 박스, 끝난 최우선 박스 2개(11-19 UI·UX 전면 교체 → 진행 중 박스에 흡수, 11-18 챌린지 UI 개편 → 리디자인 P4·P5·P7로 완료)를 걷고 스승님 원칙 박스는 0장 아래 절로 옮김(G), 루틴 설명을 7교대로, 시작 시 NORTH-STAR 확인, 20시 요약 첫 줄 북극성 값, OPERATING 일일 출시 원칙에 B 조정. B는 큰 기능·컷오버에만(새 레벨은 spill:verify·솔버 클리어율).

## 2026-11-20 리디자인 P9b 갤러리 후속 — Yours 탭·작성자 링크·원본 링크·올린 시각·하단 Ko-fi 글줄 이식(프리뷰 전용)
- **원칙(스승님 '길은 하나')**: 옛 GalleryBrowser의 기능을 새 벽(GalleryWall)에 빠짐없이 옮겨 P12 컷오버 때 옛 파일을 지울 수 있게 한다. 이번엔 옛 파일을 지우지 않는다(prod가 아직 classic).
- **Yours = 옛 탭 그대로**: 출처 localStorage `sandlab.mine`(listMine) → id마다 `GET /api/scenes/:id?meta=1`(getSceneMeta), 지워진 장면은 건너뜀. 델타는 기준선 갱신 전에 계산(mineDeltas) → updateMineSeen. 새 API·새 키 0. 자기 작품엔 투표 버튼 없이 표 수만(옛 동작). 탭 순서도 옛 순서(Hot·New·Yours·Top).
  - 다른 탭으로 넘어간 뒤 늦게 도착한 응답은 기준선을 갱신하지 않는다(요청 번호 확인) — 옛 코드는 갱신했다(보지 않은 증가분이 사라지는 작은 버그, 새 쪽만 고침).
  - 증가분 줄 문구는 옛 배지와 같고 앞의 화살표 글리프만 `next` 아이콘(위로 회전)으로 바꿨다(R8). 합계·증가분 줄은 두 줄 자리를 먼저 잡아 CLS 0.
  - 프리뷰(읽기 전용)에서는 투표 안내 대신 "Publishing is off in this read-only preview, so nothing new will show up here." — 프리뷰에선 새 게시가 막혀 Yours가 늘지 않는다는 사실.
- **옛 카드 기능 중 P9에 빠져 있던 것도 같이 옮김**(대조표 작성 중 발견): 작성자 이름 → 그 사람 작품 + 서버 집계 줄(`/api/creators/:id`, 옛 작성자 화면 머리 문구), 리믹스 원본 링크("Original", 홈 리믹스 배너와 같은 말), 올린 시각(옛 ago() 구간). 작성자 줄은 44px 한 줄로 고정해 카드 높이가 같다(빈 액자 캡션 122 → 144).
- **하단 글줄 = 옛 문구·링크·순서 그대로**("Made by Piousangel · About · Learn · Privacy · Terms · Contact · ♥ support", Ko-fi 새 탭 + `kofi_click` 계측). `♥`는 R8 기호 블록이지만 문구의 일부라 `lint-ui-allow`(지시: 텍스트 변경 금지). gallery.test가 옛·새 SSR에서 글줄 문구·href를 대조한다 — 갈라지면 실패(컷오버 때 같이 지움).
- **검사 승격**: P9 스크래치 e2e를 `scripts/qa/gallery-e2e.cjs` + `scripts/qa/lib.cjs`로 올리고 `pnpm qa:gallery`로 등록(playwright·axe-core는 NODE_PATH, CI 연결은 오너 결정 C 대기). 로컬 시드는 로컬 wrangler dev에만(주소가 localhost가 아니면 멈춤), 업로드 한도는 사설 IP 헤더로 비켜 간다.
- 독립 리뷰 8.5/10(차단 0) 반영: Yours 조회가 전부 실패하고 이유가 404(지워진 장면)만이 아니면 빈 상태 대신 "Couldn't reach the wall · Try again"(`isGone`), 작성자 화면 돌아가기 라벨 = 들어온 정렬("Back to Hot"·"Top makers"), 작성자 이름은 서버 집계 이름 우선, 하단 링크 간격(min-width 대신 padding), 합계 줄 aria-live 제거(증가분 줄만 status), 작성자 버튼 title 제거. 미반영: Yours 작성자 화면 Vote(단건 meta에 creatorId가 없어 Yours 카드엔 작성자 버튼이 없음 — 일어나지 않음), Ko-fi 새 탭 sr 문구(문구 변경 금지·옛 쪽도 없음), 지워진 장면 수만큼 빈 액자가 남는 미세 이동(실측 CLS ≤ 0.0003).
- 버린 안: 옛 소개 문단(SEO용 정적 문단)을 새 벽에 다시 넣기 — P9가 lede + 정렬별 설명으로 바꾼 결정이라 이번 범위 밖(P12 SEO 점검 때 단어 수 비교). 카드 hover "Remix" 배지 — 새 벽은 작품을 열면 홈에서 바로 이어 붓는다(P6 진입), 같은 행동이 한 번 클릭 거리.

## 2026-11-20 PR 단계 CI 도입, 만성 실패 테스트 0 (오너 승인 제안 C)
- 맥락: `verify.test.ts`가 늘 타임아웃이라 배포·검증 관문에서 `--exclude`로 빠져 있었고, spill:verify는 CI에서 22분 걸려 배포에서 빠져 머지 전 검사가 루틴 손에만 있었다. 허브 docs/team/mentor/lydia-hallie.md 7장 통합 목록 C를 오너가 11-20 승인.
- 원인 분류(11-20 main, Node 22): 7건(로컬 load 45) / 3건(CI) 전부 **부하 타임아웃** — 결정적 시뮬을 끝까지 도는 테스트(sweep Steam vs vent 16 salt: CI 49초·로컬 236초, verify.test beforeAll 훅 10초, sim fuse·dig candidates·replay·transform·cases 결정성 5초). 진짜 버그·시간 의존·낡은 기대값 0.
- 선택: vitest를 **unit(기본 한도)·sim(결정적 시뮬 파일, 한도 CI 3분·로컬 15분)** 두 프로젝트로 나눴다(vitest.config.ts SIM_TESTS). `pnpm test`는 둘 다(제외 없음), CI는 두 job 병렬. sweep.test는 케이스×salt마다 테스트 하나로 쪼갰다(7×16 조합 그대로, 한 테스트가 수 분 걸리던 구조 해소). `scripts/spill-verify.ts`에 `--exclude`를 넣어 CI에서 1-8 Cascade(전체 시뮬의 절반 이상)와 나머지를 두 job으로, `--workers 4`(러너 vCPU 전부, 기본은 cpus-2=2라 예전 22분). 갤러리 API는 `wrangler dev --local`(로컬 D1, 계정 불필요)로 CI에서 verify-gallery.py까지 돈다.
- 버린 안: 무거운 테스트 skip·salt 수 축소(검증 범위 축소), 전역 testTimeout 상향(가벼운 테스트의 느려짐까지 숨김), spill:verify를 1 job(벽시계 15분 초과).
- 남은 것: 브랜치 보호에 CI 필수 체크를 켜는 것은 오너 할 일.

## 2026-11-20 리디자인 P11a — Lighthouse 기준선 정정(압축 서빙), 선택 관 한 번 붓기 게이트, 툴바 로빙
- **정정**: P10 기록의 "글 페이지 LCP 4.5~5.2s, 게이트 미달"은 압축 없는 로컬 서버에서 잰 값이다. Lantern(모의 스로틀링)은 기록된 전송 바이트로 다운로드 시간을 잡아 무압축 JS·CSS를 2배로 센다. 같은 프리뷰(main 7e3a1b1)를 압축 서빙하면 글 페이지 2.1~2.3s, /daily 2.1s, /play 2.26s로 게이트를 통과한다. **실제 미달은 3곳**이다: `/`(LCP 3.27s, 헤드리스는 WebGPU 어댑터가 없어 정지 프레임 경로이고 이미지 발견이 늦다), `/play/1-1`(CLS 0.073, 보드 유리 크기를 JS가 정함), `/gallery`(LCP 2.65s). → P11b.
- 측정 도구 = `scripts/qa/lighthouse.mjs`(압축 정적 서버 + 중앙값 홀수 회 + exit 0 통과/1 게이트 미달/2 측정 실패). 렌더 차단 CSS(next.ts가 7개를 한 묶음으로)는 범인이 아니었다 → 셸 CSS 분할은 하지 않는다.
- **붓기 게이트**: reduced-motion + Save-Data만. `hardwareConcurrency ≤ 4`(S7 원문)는 버린다. WebKit은 코어 8개 미만이면 늘 4를 돌려줘 모든 iPhone이 꺼지고 저가 안드로이드(8)는 켜진다. 거꾸로 거른다. 누른 뒤 300ms 안에 디코드까지 끝나야 재생한다(늦게 혼자 움직이는 관 0). 첫 획 전에는 스트립을 받지 않는다.
- **키보드**: 재료 18관과 엄지 도크(5)를 WAI-ARIA toolbar 로빙으로 바꿨다(정지점 1개씩). radiogroup은 버렸다. 화살표가 곧 선택이라 18관을 지나며 재료가 바뀌고, Erase의 '선택 없음'을 나타낼 수 없다.
- **미지원 홈 LCP**: 조건부 preload(`!('gpu' in navigator)`)는 버렸다. 헤드리스와 안드로이드 '어댑터 없음' 기기는 `navigator.gpu`가 있다. 우물 SSR 포스터도 버렸다. GPU 사용자에게 "쌓인 모래 → 빈 유리 → 데모" 모순이 생기고 LCP 이득도 0이다.

## 2026-11-20 리디자인 P11b 성능·접근성 마감 — 셸 영역 치환·포커스 링·광고 꺼짐 스위치·qa:preview
- **LCP 원인(측정 먼저)**: 프리뷰는 `@ui-shell`을 한 파일(next.ts)로 치환해, 그 파일이 import하는 모든 화면(홈 엔진·갤러리·HUD)과 CSS 9개가 **모든 페이지**에 실렸다 — 글 페이지에 WebGPU 엔진 청크, CSS gzip 12KB, JS gzip 164KB. Lighthouse 시뮬(Lantern)은 관측 LCP 전에 요청된 요청(비동기 JS 포함)을 모두 그래프에 넣으므로 바이트가 곧 LCP였다(압축 서빙 정정은 P11a).
- **선택: 사용처(issuer)별 영역 치환**(next.config.ts `SHELL_AREAS`, `src/ui-next/shell/area-*.ts` 7개 — root·content·home·gallery·play·spill·daily). layout은 토큰·셸 크롬 CSS·서체만, 페이지는 자기 화면만. 글 페이지 JS 164 → 113KB, CSS 12 → 5KB(gzip), 엔진 청크 0. 표에 없는 사용처는 **프리뷰 빌드가 멈춘다**(조용히 다시 무거워지지 않게) + shell.test가 사용처·이름 대조. 모듈 식별자(request·userRequest·rawRequest)까지 바꿔야 영역들이 한 모듈로 합쳐지지 않는다. 영역 파일은 classic.ts와 같은 폴더(치환된 모듈의 상대 import가 classic.ts 폴더 기준으로 풀린다 — 하위 폴더에 두었다가 빌드 실패로 확인). issuer는 realpath일 수 있어 dir·realpath(dir) 두 기준으로 찾는다(리뷰). prod는 플러그인 자체가 없어 무변경.
  - CSS 순서가 페이지 단위로 바뀐다(영역 import 순서). 영역 CSS끼리 겹치는 선택자 0(리뷰 확인). 홈 '벽이 비었을 때' 링크 밑줄이 살아났다(`.sl-shell a` vs `.sl-wall-empty a` 같은 특이도 — 작성 의도는 밑줄). 그 밖의 13쪽 × 390·1440 픽셀 차이 0.
  - 버린 안: `@ui-shell/<영역>` 경로로 페이지 import 바꾸기(prod 페이지 파일·청크가 바뀜), `optimizePackageImports`(패키지 전용·배럴에 CSS 부작용), CSS를 각 컴포넌트로 옮기기(순서 보장 없음).
- **홈 이미지 바이트**: 아틀라스 image-set(배율 ≤ 2 = `atlas-2x.webp` 384² 9.7KB, 3 = 원본 39KB). 선택 관 붓기 스트립은 랙 크기 `rack/<slug>.webp`(프레임 = 유리 32×64 @2x, 12.3~18.9KB ≤ 20KB, `capture-posters.mjs --rack-only`로 strips/에서 생성)로 바꿨다 — P11a는 캡처 원본 strips/(32~68KB)를 받았다. 붓기 규칙(한 번 재생·게이트)은 P11a 그대로.
- **Spill 플레이 넓은 화면 CLS 0.134 → 0**: SSR은 390×844 배치라 900px 이상에서 하이드레이션 때 배치가 통째로 바뀌었다. 새 HUD(Frame)는 마운트 표시(data-ready) 전 900px 이상에서 `visibility:hidden`, JS 없으면 `<noscript>`로 푼다. 대가: 데스크톱 첫 그림이 하이드레이션까지 비어 있다(모바일은 그대로 보임) — 데스크톱 LCP는 qa가 재지 않는다(리뷰 지적, 기록).
- **포커스 링 3곳(진짜 결함)**: 현재 페이지 내비(`.sl-nav-link[aria-current]` 밑줄 그림자), 글 페이지 주 행동·이전/다음 카드(`.sl-cs-cta`·`.sl-cs-pn-card`), Spill RUN(`.sl-sp-run` 들림 그림자)이 같은 특이도의 `:focus-visible` 링을 덮어 키보드 포커스가 안 보였다. 각 CSS 끝에 `:focus-visible` 규칙. qa keys는 '포커스 있을 때와 없을 때 모양이 달라야 링'으로 잰다(장식 그림자만 있는 요소가 통과하지 않게 — 리뷰 반영, 전환 효과 끄고).
- **키보드**: 목차·이전/다음·힌트 details·코드/표 스크롤 영역은 Tab으로 닿고(details는 Enter로 열림) 링이 있다 — qa keys가 15쪽 전부 순회. 홈 로빙은 P11a(관 줄·도크 정지점 1개).
- **광고 꺼짐 스위치(허브 `siteConfig.adsenseEnabled`와 같은 규칙)**: `ADS_ENABLED = false`(src/ui-next/ads/config.ts) — AdSense 승인 전에는 AD_SLOTS에 단위가 있어도 **안내판 DOM 0**(정적 HTML·마운트 뒤 모두). 컷오버(P12)에도 이 상태로 나가 빈 'Advertisement' 판이 안 보인다. 승인되면 이 한 줄만 true(고위험, 리뷰 2회). 광고 로더(심사 자격용)는 그대로. 로더가 스스로 넣는 숨은 ins(`adsbygoogle-noablate`, display:none)는 우리 DOM이 아니다.
- **검사로 만들기**: `pnpm qa:preview`(scripts/qa/preview.mjs) = weight(엔진 청크 양성 대조 포함)·a11y·keys·loop·ads·lcp(+상호작용 지연 3회 중앙)·contrast, `--fps` 선택. 도구(playwright·axe·lighthouse)는 package.json 밖 `node_modules/.cache/sandlab-qa`에 고정 버전 자동 설치(NODE_PATH 불필요). P12 컷오버 게이트에서 그대로 다시 돈다. P11a의 `scripts/qa/lighthouse.mjs`·`home-rack-e2e.cjs`는 단독 도구로 남긴다.
- **LCP 결과(Lighthouse 모바일 3회 중앙값, gzip 서버)**: P10 main(209b09b, load 38) → 이 PR(load 7~18): 홈 2977→2631, /daily 2927→2556, /play 2760→2410, /gallery 2980→2732, Learn 글 2586→2175, 재료 2571→2188, 레벨 공략 2593→2170ms. CLS 전부 ≤ 0.037, 상호작용 지연(CPU 4배) 32~64ms. **못 맞춘 3쪽**: ① /daily(2556) — 정적 HTML이 "Loading today's challenge…"뿐(날짜를 클라이언트가 고름)이라 LCP가 하이드레이션 뒤 → DailySpill 미정 상태를 새 셸 시작 화면 뼈대로 SSR(prod 컴포넌트 수정 → P12). ② /gallery(2732) — 첫 화면 벽 webp 4장이 CSS보다 먼저 요청되고 LiveCanvas 엔진이 정적 import → 벽 이미지 lazy·엔진 동적 import. ③ 홈(2631) — 프레임워크 JS 100KB + 홈 68KB + 서체 3개 48KB가 관측 LCP 전에 요청 → 공유 시트·녹화 동적 import, 서체 서브셋 축소(S8 재측정).

## 2026-11-20 오늘 방문자: 워커 + D1 일별 고유 방문자 카운터 (오너 "today 방문자 나왔으면 좋겠어")
- 선택(오너): 사이트에 공개 표시 + 아침 메일·20시 요약에도. 허브(minigames-hub)와 같은 방식.
- 집계 방법 비교
  - (a) Cloudflare 분석: 존 uniques는 지표 토큰으로 읽히지만 **봇 포함** — 공개하면 부풀린 숫자다. AE `sandlab_events`는 일부러 per-user 식별자를 싣지 않아(워커 track 주석) 고유 방문자를 낼 수 없다.
  - (b) **채택**: 사람이 연 페이지의 JS 비콘(LandingBeacon → `POST /api/visit`, 브라우저(localStorage)·UTC 날짜당 1회, `navigator.webdriver`면 안 보냄)을 워커가 D1에 센다. 같은 UTC 날 같은 IP 1회(IPv6는 /64), 봇·스크립트 UA·빈 UA 제외, 같은 사이트 요청만(Sec-Fetch-Site same-origin 또는 Origin 일치 — curl 한 줄 부풀리기 문턱, 위조는 가능). 프리뷰 워커는 READ_ONLY 가드가 POST를 403으로 막아 세지 않는다(표시는 같은 D1 숫자). NAT 공유는 1명으로 덜 세고, 한 사람이 하루에 네트워크를 바꾸면 2명으로 셀 수 있다(IP 기준의 한계, localStorage 1회 비콘이 일부 줄인다). 비용: 새 방문자당 D1 쓰기 2, 읽기는 엣지 60초(키에 UTC 날짜) + isolate 15초 캐시, 지연 최대 약 2분. 화면은 응답 day가 지금 UTC 날짜가 아니면 쓰지 않는다.
- 개인정보: IP 원문 미저장. `visit_seen(day, h)`의 h = HMAC-SHA256(키 = VISIT_SALT|그날 무작위 솔트, IP 셀) 앞 16바이트. 다음 날 첫 방문 때 지난 날 솔트 NULL(먼저) + 해시 행 삭제(솔트가 NULL인 지난 날 늦은 요청은 세지 않는다) → `visit_days(day, visitors)` 숫자만 남는다. VISIT_SALT(선택 시크릿, 11-20 현재 미설정 — 오너 할 일)가 없어도 솔트가 날마다 무작위라 다음 날부터는 되돌릴 수 없다(그날 안에는 D1 접근권자가 IPv4 전수 대입 가능 — 시크릿 설정 시 불가). 기존 votes·scenes의 무솔트 IP 해시와는 별개.
- D1: `migrations/0002_visitors.sql`(새 표 2개, 추가 전용·멱등, 기존 표 무변경, DROP 두 줄로 되돌림). deploy.yml에 배포 전 원격 적용 단계를 새로 둔다(`--command` 일반 쿼리 경로, 실패해도 배포 진행 — 표가 없으면 세지 않고 홈 줄은 빈 줄). 저장 형식이 새로 생기므로 독립 리뷰 2회.
- 공개 표시: **prod 홈(옛 SandCanvas)도 바뀐다** — 데스크톱은 캔버스 위 헤드라인("Sandlab / Pour sand…") 아래 한 줄(첫 획 전까지 보임), 세로 폰은 링크가 ☰로 접히는 폭(400 미만)에서만 44px 헤더의 브랜드 옆(헤더 높이 그대로, 넘치면 말줄임 — 400~899 세로는 링크 5개가 펼쳐져 자리가 없어 표시 안 함). 프리뷰 새 셸은 Today 카드의 Solve today 아래 한 줄(높이 20px 예약). 문구: 10 이상 "N visitors in the lab today · since 00:00 UTC"(폰: "N visitors today (UTC)"), 1~9는 "A few visitors in the lab today"(폰: "A few visitors today (UTC)"), 0은 빈 줄. 홈에는 광고가 없다(verify-ads 허용 목록 밖).
- 보고: daily-metrics에 '방문자(UTC, 사이트 집계): 어제 N / 오늘 지금까지 N' + 7일 줄. OPERATING 0-1-6·SESSION-GUIDE 06시·20시 메일 형식에 같은 줄.
- 첫날(11-20) 숫자는 배포 시각부터라 하루치가 아니다.

## 2026-11-20 저장소 안전 설정 커밋 — 되돌릴 수 없는 명령만 deny + hook(exit 2) (오너 승인 제안 E, 고위험)
- 맥락: 금지 목록(main 직접 푸시·force push·직접 배포·D1 쓰기)이 SESSION-GUIDE 문장뿐이었다. 스승님 원칙 H3·H6, 오너 11-20 "다 추천대로". 문서 대조 메모·로컬 실측은 허브 docs/team/mentor/lydia-hallie.md 7장 'E 실행 기록', 상세 결정은 허브 DECISIONS 같은 날 항목(같은 파일을 두 저장소에 둔다).
- 선택: `.claude/settings.json` 정적 deny + PreToolUse(Bash) `scripts/hooks/guard-bash.mjs` + Stop `scripts/hooks/stop-unsaved-work.mjs`(클라우드에서만, 저장 안 된 작업이 있으면 한 번 막음).
- 샌드랩 절차 대조: `wrangler d1 execute sandlab-gallery --local …`·`wrangler dev --local` 통과, 원격 D1 **읽기**(`--remote --json --command "SELECT …"`) 통과, 원격 D1 쓰기(`--remote --yes --command "DELETE …"`·`--remote --file=schema.sql`)는 막음 — 지금까지도 오너가 직접 쳤다(handoff 710행). 앞으로는 오너가 Claude Code 밖 터미널에서 친다(`!` 입력에 hook이 걸리는지는 확인 안 함). 로컬 `pnpm run deploy`·`deploy:preview`는 막음(deploy.yml·deploy-preview.yml이 main 머지 때 함). `sandlab-daily` 스킬의 배포 단계를 'PR 머지 → deploy.yml 확인'으로 고침.
- 독립 리뷰 2회 반영(상세는 허브 DECISIONS 같은 날 'E' 항목): 작은따옴표 안 인용 오탐 수정, `.gitignore`에 `.claude/worktrees/`·`*.log`·`play-result.png`(Stop hook이 worktree·wrangler-dev.log·QA 캡처를 '커밋 안 된 파일'로 세던 것), **deploy.yml 배포 job을 main ref에서만**(수동 실행으로 리뷰 안 된 브랜치가 프로덕션에 가던 구멍), `.env`·`.dev.vars` Read 규칙을 모든 깊이로, Stop hook이 stash·모든 로컬 브랜치를 셈. 프리뷰(`deploy-preview.yml`)는 READ_ONLY라 그대로 둠.
- 같은 PR: `.claude/handoff/main.md`의 "레포 (private)" 두 곳을 공개 저장소로 정정(gh repo view: PUBLIC). `.claude/team/references/monetization.md`의 '비공개 저장소' 전제(그랜트 자격 판단)는 당시 조사 기록이라 손대지 않았다 — 공개 저장소가 되어 Cloudflare Project Alexandria 자격 판단이 달라질 수 있다(오너 확인 거리).

## 2026-11-20 공통 BottomSheet 이식 — 메뉴·홈 공유 시트를 끌어 닫는 시트 하나로, 결과 화면은 모달이 아님 (오너 "손잡이를 끌어 닫을 수 없고 배경 탭만 된다 — 모든 부분을 사용자 친화적으로")
- 맥락: 허브 PR #218(공통 BottomSheet)을 샌드랩에 옮긴다. 전수(`role="dialog"`·`aria-modal`·`<dialog>`·`showModal`): 프리뷰 메뉴 시트(ShellHeader·Spill HUD 공용)·홈 공유 시트가 손으로 만든 `<dialog>`(손잡이·끌기·뒤로 가기 없음), 프리뷰 결과 화면 `SpillResult`·prod 결과 카드 `ResultCard`·안 쓰는 `ChallengePlayer`가 `role="dialog"`만 달고 Esc·가둠이 없었다.
- 선택: `src/ui-next/sheet/BottomSheet.tsx`(+ `sheetGesture.ts` 순수 규칙, 허브와 같은 숫자 — 25% 또는 0.5px/ms 튕김, 판정 6px, 열기 280·닫기 240·복귀 300ms, 768px 이상 카드). 허브 리뷰에서 고친 함정(닫기 연타 이중 history.back, 바꿔 끼울 때 스크롤 복원, touchmove 4px 누적, 열리는 중 닫기·끌기, IME 조합 중 Esc)을 처음부터 넣었다. 메뉴는 768px 이상 '메뉴 버튼 아래 오른쪽' 카드(P3 자리 유지, `placement="menu"`), 공유는 가운데 카드.
  - **메뉴 링크 SSR 유지**: 닫힌 `<dialog>` 안 링크가 SSR HTML에 있던 것을 지키려고 `keepMounted`(닫히면 같은 내용을 `hidden` div로) — content-parity 35쪽 0 차이.
  - **시트 안 링크 = 닫은 뒤 전체 이동**(`api.close(() => location.assign(href))`). 그냥 이동하면 시트의 history 칸이 남아 다음 페이지에서 뒤로 가기가 한 번 먹지 않는다. doc 링크도 전체 이동으로 — `useRouter`는 앱 라우터 밖(renderToStaticMarkup 테스트)에서 던지고, 전체 이동은 nav.ts가 늘 안전하다고 한 길. 대가: About·Privacy·Terms·Contact·Learn을 메뉴에서 열 때 클라이언트 이동 대신 새 문서(정적 HTML이라 차이 작음).
  - **홈 공유 주소는 닫힌 뒤에**: 예전엔 시트가 열린 채 `history.replaceState(null, '', #g=…)`. 시트가 history 칸을 넣으면 그 칸의 주소만 바뀌어, 닫을 때 history.back이 옛 주소로 되돌리고 `#g=` 링크로 들어온 경우 hashchange → **새로고침으로 작업이 날아간다**. 그래서 만든 주소를 들고 있다가 onClose(원래 칸으로 돌아온 뒤)에 replaceState(history.state 유지). 링크를 만드는 중에 닫으면 늦은 결과는 버린다(주소창 그대로), 발행은 닫힌 뒤 끝나도 바로 반영.
  - 공유 입력칸 글자 13 → 16px(iOS 포커스 확대).
- **결과 화면은 모달이 아니다**: `SpillResult`는 헤더(뒤로·소리·메뉴)가 살아 있는 화면이라 `role="dialog"`를 떼고 이름 붙은 region으로(가둘 것도 닫을 것도 없다 — 시트로 바꾸면 P5 액자 화면 설계가 바뀐다). 판 위 덮개는 UX 체크리스트 2항 예외로 문서화.
- **prod 무변경**: `ResultCard`(prod 결과 카드)·`ChallengePlayer`(DailyPlayer와 함께 어디서도 import 안 함)는 손대지 않았다 — prod out/ 210파일 main과 동일(빌드 id만 다름, 같은 폴더 빌드). 둘 다 P12 컷오버 때 지울 대상이라 sheet.test의 LEGACY 목록에만 있다(새 항목 금지).
- 검사로 만들기: `src/ui-next/sheet/sheet.test.tsx`(손으로 만든 모달 표식이 생기면 실패 + 양성 대조), `scripts/qa/sheet-e2e.mjs`(= `pnpm qa:preview --only sheet`) 12항목 + 390 UX 감사(44px elementFromPoint·입력 16px·확대 막음·가로 넘침, 양성 대조). 체크리스트 `docs/team/UX-CHECKLIST.md`.
- 버린 안: 결과 화면을 시트로(위 이유), `<dialog>` 유지 + 끌기만 덧붙이기(뒤로 가기·history·스크롤 잠금·inert를 다시 짜야 하고 허브와 두 갈래가 된다), prod ResultCard에 Esc 붙이기(prod diff·컷오버 때 사라질 코드).

## 2026-11-20 북극성 측정 — 익명 기기 id(AE blob5)·first_stroke·홈 landing 표시 (16시)
- 맥락: NORTH-STAR 2장 북극성(주간 손댄 방문자)·보조 3(첫 붓기율)이 '측정 없음'. 4장 1단계 측정 PR(11-27까지, 16시 몫).
- 선택: 허브 `hit.ts`와 같이 브라우저 무작위 UUID(localStorage `sandlab.did`)를 `/api/track` 본문 `d`로 보내고, 워커가 형식(`/^[a-z0-9-]{8,40}$/`)만 보고 AE blob5에 싣는다(D1 쓰기 없음). 손댄 = `first_stroke`(홈 샌드박스 탭당 1회, 지우개·autoplay·webdriver 제외) ∪ `challenge_start` ∪ `daily_start`의 7일 distinct blob5. 첫 붓기율 = first_stroke ÷ landing(value 1 = `/` 진입), 둘 다 세션 단위. `?ref=threads`·threads.net/com referrer 분류 추가. Privacy 페이지에 기기 id 고지.
- 버린 안: IP 해시로 기기 대신(모바일 IP 공유·변동으로 과소·과대, /api/visit과 중복), D1 테이블(쓰기 = 고위험, AE로 충분), 쿠키(동의 배너 필요).
- 한계: 측정 전 이벤트는 blob5가 비어 7일 창이 차는 11-27까지 값은 '부분'. 첫 붓기율은 홈 landing으로 시작한 세션만(first_stroke·landing 모두 value 1) — 다른 페이지로 들어와 홈에서 부은 세션은 북극성에만 잡힌다. WebGPU 없는 기기는 분모에만 있다(gpu_unsupported 값과 나란히 볼 것). `daily_start`는 /daily 마운트 때 나가므로 '데일리 화면을 연 기기'에 가깝다(퍼즐 정의 변경은 기존 지표와 끊기므로 이번엔 유지). 봇 UA·webdriver·autoplay는 기기 id·landing·first_stroke에서 뺀다.
- 리뷰(독립 1회): 차단 0, 수정 권고 3(분자·분모 세션 불일치 → value 1 통일, 크롤러 id 남발 → 봇 UA면 blob5 비움, landing webdriver 제외) 모두 반영, Privacy 문장 정리. 거부: AE 행 수 세기의 샘플링 과소(지금 규모에선 샘플링 없음, 하루 수천 이벤트 넘으면 재검토).

## 2026-11-20 P12 LCP — 프리뷰 LCP 미달 3쪽(홈·/daily·/gallery)을 2.5s 안으로: 측정한 원인은 "관측 LCP 전에 끝난 바이트 합" (P12 컷오버 게이트 항목)
- **측정 먼저**: Lighthouse 12 Lantern의 LCP 그래프(optimistic·pessimistic 노드)를 덤프해 봤다. LCP 요소는 세 쪽 모두 글자(홈 `p.sl-ro` 읽기 전용 안내, /daily `p.sl-st-run` — 하이드레이션 뒤, /gallery `p.sl-gw-lede`)라 Load Delay·Load Time 0, 전부 Render Delay. Lantern은 **로컬 관측 LCP 전에 끝난 요청 전부**(낮은 우선순위 스크립트·서체·lazy 이미지·파비콘까지)를 그래프에 넣고 Slow 4G 대역을 나눠 쓰게 하므로 프레임워크 청크(a039 54KB)의 끝이 밀린다 → LCP ≈ 그래프 바이트 합(쪽마다 4~7ms/KB) + 평가 CPU. 갤러리는 pessimistic(이미지 포함 3123ms)과 optimistic(2267ms)의 평균이 2.7s였다.
  - 반증된 후보(실험 기록): 서체 preload(관측 LCP만 당겨지고 바이트 그대로 — 2.70/2.87/2.79s), `font-display: optional`(차이 없음), 갤러리 이미지 전부 lazy(첫 화면 근처라 받는 시점만 늦고 그래프에 남음 — 2.71s 그대로), /daily 정적 골격 SSR(Bricolage 글자가 서체를 기다려 관측 LCP 103ms → 서체·스크립트가 그대로 그래프에 — 2.54s, 이득 거의 없음 → **안 함**, DailySpill prod 무변경).
- **선택(바이트 줄이기, 전부 프리뷰 전용)**
  1. **서체 core/ext 글자 범위 분할**: `next/font/local` 대신 `src/ui-next/fonts.css` 손 @font-face(파일마다 unicode-range를 줄 수 있어서). core = ASCII + 사이트가 쓰는 문장부호(· — … ’ © × “ ” – − •), ext = 나머지 옛 라틴 서브셋. 영어 첫 화면은 core 3개만: 47.4 → 31.2KB. 폴백 메트릭(Arial size-adjust)은 next가 계산하던 값과 같다(리뷰가 next 내부 함수로 재계산 확인). 재현 `scripts/fonts/build-fonts.py`(원본 sha256 같음, 범위 문자열을 찍는다). 대가: 사용자 제목의 악센트 글자는 ext가 따로 와 그 글자만 swap이 늦고 core↔ext 사이 커닝이 끊긴다(미미). `<html class>`는 `sl-next`(프리뷰 표식).
  2. **`PREVIEW_SWAPS`(next.config.ts)**: prod 파일이 import하는 prod 모듈을 사용처(issuer)+import 문자열이 맞을 때만 프리뷰 빌드에서 바꿔 끼운다(beforeResolve). 홈 `page.tsx`의 `SandCanvas`(프리뷰에선 그려질 일이 없는데 import만으로 10KB gzip) → 빈 모듈, `DailySpill`의 `./SpillPlayer`(플레이 화면 24KB, Solve today 뒤에만 씀) → `LazySpillPlayer`(시작 화면이 load 뒤 유휴·버튼 누름에 미리 받음). 사용처가 컴파일됐는데 한 번도 안 걸리면 **빌드 실패**(리뷰 반영, 음성 대조로 확인). prod 파일 수정 0.
  3. 홈 오늘 카드: `goalLine`을 순수 모듈로(DailyStart·HUD·지층 병이 딸려 오던 것), 판 실루엣 렌더러(Spill 시뮬)는 `afterLoad`(load 뒤 유휴) 동적 import. **마운트 때 import()는 오히려 LCP를 늘린다**(프레임워크 평가 뒤 줄을 서는 노드가 그래프 끝에 붙음) — 그래서 load 뒤.
  4. 갤러리: `LiveCanvas`(WebGPU 엔진 청크) `React.lazy`(마우스 기기는 load 뒤 미리 받음), 큐레이션 썸네일 320w srcset(12장 125 → 36KB, DPR 2 미만 폰). 실제 고밀도 폰은 640을 고른다(리뷰: 실사용 이득은 작다 — 480w 단계는 다음 후보).
  5. 프리뷰 파비콘 512px 52KB → 48px 2KB(`public/ui-next/icon-48.png`, layout.tsx `UI_NEXT` 분기). 52KB 파비콘은 load 직후 받혀 관측 LCP가 늦은 회차에 그래프에 끼어 홈 LCP를 2.35 → 2.84s로 흔들었다(덤프 실측). **컷오버 때 prod에도 같은 처리를 권한다.**
  6. lazy 청크 실패 경계 `LazyBoundary`(리뷰 반영): 데일리는 "The puzzle didn't load. Reload", 갤러리는 썸네일로 돌아감 — 없으면 Next 기본 오류 화면.
- **결과(Lighthouse 모바일 3회 중앙값, `pnpm qa:preview`, load 8~10)**: 홈 2631 → 2334, /daily 2556 → 2403, /gallery 2732 → 2400, /play 2410 → 2330, 글 3쪽 2.02~2.04s (보고 JSON `docs/perf/2026-11-20-p12-lcp-qa.json`). 7쪽 모두 ≤ 2.5s. CLS·a11y·keys·sheet·loop·ads·contrast 회귀 없음. 여유가 97~170ms라 부하가 높으면 넘는다 — main(#94) 병합 뒤 load 22~25에서 /gallery 2602ms(3회 중 1회는 `/api/scenes` 응답이 관측 LCP 전에 끝나 그래프 끝에 RTT가 붙음), load 6~14 재측정 2432ms. 게이트는 부하를 같이 적고 load 10 안팎에서 잰다. 갤러리 여유를 더 벌릴 후보: 첫 화면 밖 액자 8장을 IntersectionObserver(좁은 여백)로 늦추기(약 22KB), 벽 목록 API 호출을 load 뒤로.
- **남은 후보(숫자 근거)**: /daily는 마운트 때 `/api/track` 핑 2개가 그래프 끝에 붙어 +150ms(prod 코드 trackEvent — 컷오버 뒤 load 뒤로 미루기 후보), 시작 화면 보드 렌더러(Spill 시뮬 약 15KB)는 첫 화면 주인공이라 미루지 않았다. 홈 LCP 요소는 프리뷰 읽기 전용 안내라 컷오버(prod 빌드, READ_ONLY 없음) 뒤에는 h1 등으로 바뀐다 — 컷오버 PR에서 다시 잰다.
- prod 영향: prod out/ 210/210 main과 동일(같은 폴더 빌드, 빌드 id만 다름) + 참조 없는 정적 파일 13개(320 썸네일 12·아이콘 1, P9 webp와 같은 방식). content-parity 35쪽 0 차이.

## 2026-11-20 공개 저장소 추적 파일에서 오너 개인 메일 주소 제거 (오너 승인)
- 맥락: 공개 저장소의 팀 문서(SESSION-GUIDE)에 오너 개인 메일 주소가 그대로 있었다.
- 선택: 보고 메일 규칙은 '연결된 Gmail 계정 본인 주소(받는 사람 = 보내는 사람) 외 발송 금지'로 바꾸고, 루틴이 Gmail 커넥터의 최근 보낸 보고 메일 From으로 주소를 확인하게 했다. 기록성 문장은 주소만 지우거나 '오너'로 바꿨다.
- 한계: 주소는 git 기록(과거 커밋)에는 남는다. 기록 재작성(force push)은 하지 않는다.

## 2026-11-20 P12 컷오버 — prod sandlab.app을 새 셸(Glass & Grain)로, 되돌리기는 변수 하나 (오너 11-20 명시 승인, 고위험)
- **전환 방식**: `package.json` `build:prod` = `NEXT_PUBLIC_UI=${SANDLAB_UI:-next} NEXT_PUBLIC_READ_ONLY= NEXT_PUBLIC_NOINDEX= next build`, `deploy` = `build:prod → verify-ads → wrangler deploy`. 새 셸은 이미 있던 `@ui-shell` 영역 치환·`PREVIEW_SWAPS`가 그대로 끼운다(코드 경로는 프리뷰와 같음 — 다른 점은 READ_ONLY·NOINDEX가 꺼진 것뿐).
  - 버린 안: ① 런타임 쿠키 분기(S6에서 이미 기각 — 정적 export 깜빡임) ② 옛 컴포넌트를 지우고 새 셸만 남기기(되돌리기가 revert + 재빌드로만 가능해짐 — 72시간 동안은 classic 빌드 경로를 살려 둔다) ③ deploy 스크립트에 `NEXT_PUBLIC_UI=next`를 박기(되돌리려면 PR·CI를 기다려야 함 — 변수로 바로 되돌릴 수 있게 `${SANDLAB_UI:-next}`).
- **색인 차단 분리(필수 수정)**: 컷오버 전에는 `UI_NEXT`가 곧 '프리뷰'라 robots.ts·layout.tsx가 `UI_NEXT`로 noindex·전체 차단을 했다 → 그대로 두면 **prod 전체가 색인 차단**된다. `NEXT_PUBLIC_NOINDEX=1`(flag.ts `NOINDEX`, build:preview만)로 분리. verify-ads(prod 모드)가 env·out/ 양쪽에서 막는다: NOINDEX·READ_ONLY env, 메타 robots noindex(원래 noindex인 404·도구 3쪽 제외), out/_headers, 전체 차단 robots, 읽기 전용 안내 흔적, 그리고 **기대 UI(SANDLAB_UI, 비면 next)와 out/의 셸 class·`--sl-*` 토큰 일치**(치환이 조용히 빠지거나 되돌리기 빌드에 새 셸이 섞이는 사고).
- **되돌리기 런북**(판단은 아래 기준, 실행은 누구든):
  1. 가장 빠름(분 단위, PR 없음): `gh variable set SANDLAB_UI --body classic -R Piousangel/sandlab` → `gh workflow run deploy -R Piousangel/sandlab --ref main` → run 초록 확인 → `curl -s https://sandlab.app/ | grep -c 'class="sl-next"'`가 0이면 끝. (변수는 저장소 설정이라 오너 또는 권한 있는 세션만. 다음 main 배포도 계속 classic — 다시 켤 때 `gh variable delete SANDLAB_UI`.)
  2. 코드로(기록이 남음): `package.json` build:prod의 `:-next`를 `:-classic`으로 바꾸는 PR 1개(shell.test 'P12 컷오버 계약' 기대값도 같이) → CI → squash 머지 → 자동 배포. 또는 이 컷오버 PR을 `git revert`하는 PR(색인 분리·계측 지연도 함께 되돌아감 — 1번이 더 좁다).
  3. 클라우드플레어 즉시 되돌리기(배포 직후 사고, CF 권한 있을 때만): `npx wrangler rollback`(직전 Worker 버전 = 직전 정적 자산). 다음 main 배포가 다시 새 셸을 올리므로 1 또는 2를 같이 한다.
  - D1·워커 API·공유 링크 형식은 이 PR이 바꾸지 않으므로 되돌리기에 데이터 작업은 없다. 사용자 localStorage도 두 UI가 같은 키를 읽는다(cutover-e2e가 옛 키로 확인).
- **되돌리기 판단 기준**(하나라도면 1번 실행 후 보고): ① 핵심 흐름 실패 — 홈 붓기·`#s=`/`#g=` 링크 열기·/daily 시작→클리어·/play 레벨·갤러리 목록·장면 열기 중 하나가 라이브에서 안 됨 ② 오류율 — 페이지 오류(콘솔 pageerror) 재현 가능, 또는 `/api/*` 5xx 증가 ③ 72시간 지표가 컷오버 전 같은 길이 구간보다 15% 넘게 악화: 첫 붓기율(first_stroke ÷ 홈 landing), daily start→clear, 북극성 '주간 손댄 방문자'(측정 시작 11-20이라 7일 창이 안 차 '부분' — 전 72시간과 일 평균으로 비교) ④ 실기기 Web Vitals LCP 2.5s(모바일 p75)를 넘거나 CLS 0.1 초과가 확인됨 ⑤ 검색 — Search Console에서 색인 제외 급증·'noindex로 제외' 발생.
- **72시간 확인 항목(11-23 KST까지)**: 지표 파일(`scripts/daily-metrics.mjs`) 북극성·데일리 클리어 기기·첫 붓기율 줄, AE 이벤트 수(landing·first_stroke·daily_start·daily_clear·share_click·share_open) 일별 추이, `/api/visit` 방문자 수, 갤러리 업로드·투표 수(D1 읽기만), 데일리 기록 POST 수, Search Console 색인 상태, 실기기(iOS Safari·안드로이드 크롬) 홈 붓기·시트 끌기·데일리 클리어. 주의: 이 PR이 계측 핑을 load 뒤로 미뤘으므로(아래) load 전에 떠난 방문의 landing·daily_start·`/api/visit`, load 전에 부은 뒤 바로 새로고침한 탭의 first_stroke(sessionStorage claim이 먼저 남음)가 조금 빠질 수 있다 — 악화 판단 때 감안. `/api/visit`의 '오늘 보냄' 표시는 실제 전송 때 남기도록 고쳤다(독립 리뷰 ①).
- **컷오버 PR 할 일 처리**: prod 파비콘 48px 적용(새 셸 분기 그대로 — head-parity의 유일한 전 페이지 차이), /play/<id> h1 = 옛 prod 글자 순서 "1-1First Drop"으로 DOM 순서를 되돌리고 화면은 CSS `order`로 이름 먼저(SEO·스크린리더 그대로), /daily 등 계측 핑(`trackEvent`·`/api/visit`)을 load 뒤로(`afterPageLoad`, 이미 load면 즉시). /gallery 첫 벽 목록 요청을 load 뒤로 미루는 안은 **넣었다가 뺐다**: LCP 이득이 없었고(2.40 → 2.41s) 독립 리뷰 ②가 장면을 열었다 뒤로 올 때 목록이 늦게 와 스크롤 복원이 어긋나는 것(390 2081→1586px)과 벽이 화면 안일 때 CLS 0.18을 재현했다. 컷오버로 prod에 처음 드러나는 theme-color·body 배경(#07090D 어두운 색)을 새 셸에서는 Bone(#F4ECDD)·ink + `color-scheme: light`로(classic 빌드는 그대로, 리뷰 ② 차단 1건). 홈 LCP 요소 재측정은 아래 수치.
- **옛 컴포넌트 삭제는 별도 PR**(72시간 지표 확인 뒤): 계획서는 이번에 ResultCard·ChallengePlayer·GalleryBrowser 삭제를 적었지만, ResultCard·GalleryBrowser는 classic 되돌리기 빌드가 쓰므로 지우면 런북 1번이 사라진다. ChallengePlayer·DailyPlayer는 어느 빌드도 안 쓰지만 삭제 PR 하나로 모은다(이 PR은 전환만, diff를 되돌리기 쉽게). 삭제 PR이 할 일: SandCanvas·GalleryBrowser·ResultCard·ChallengePlayer·DailyPlayer와 classic.ts null들, sheet.test LEGACY 목록, gallery.test '옛 갤러리와 대조', shareLinks.golden.test의 SandCanvas·GalleryBrowser 소스 검사, ci.yml '되돌리기 빌드' 단계, verify-ads의 classic 분기, `PREVIEW_SWAPS`의 홈 SandCanvas 줄.
- **게이트(prod 빌드 기준, 맥 로컬)**: Lighthouse 모바일 3회 중앙값(리뷰 반영 뒤 재측정, 측정 시작 load 9.1) 홈 2375(LCP 요소 = `h1.sl-home-h1`, 프리뷰의 읽기 전용 안내 대신)·/daily 2405·/play 2330·/gallery 2411·Learn 글 2025·재료 2042·공략 2046ms, CLS 최대 0.037, 상호작용 지연 32~64ms. 여유 89~125ms — 실기기 p75로 72시간 확인. a11y 15쪽 × 390·1440 axe serious 0·가로 스크롤 0·CLS ≤ 0.011, keys·loop·ads(안내판 0)·sheet 14/14·contrast 19쌍 통과. cutover-e2e 21/21(골든셋 10 — 장면 4·#g= 2·빈 홈 4, 옛 저장 데이터 6, prod 흔적 4쪽), head-parity 53쪽 차이 0(의도 3종), content-parity 35쪽 0 차이, robots·sitemap 바이트 동일. 보고 `docs/perf/2026-11-20-p12-cutover-qa.json`.
- **컷오버 전 기준선(지표 파일 2026-11-22, 7일)**: AE landing 46 · daily_start 8 · first_stroke 2 · challenge_start 15 · challenge_clear 8 · share_click 4 · gpu_unsupported 8, Spill 첫 클리어 6, 갤러리 업로드 1·투표 4, 북극성 3(부분, 1일치), 첫 붓기율 2/2, 존 고유 방문자 하루 93~218. **표본이 작아 '15% 악화'는 통계적으로 의미가 없다**(first_stroke 2건) — 72시간 판단은 비율보다 ① 핵심 흐름 이벤트가 0으로 끊기지 않았는가(landing·daily_start·first_stroke·challenge_start가 하루 1건 이상 계속 들어오는가) ② gpu_unsupported·페이지 오류 같은 실패 신호가 늘지 않았는가로 본다.

## 2026-11-26 P12 컷오버 72시간 판정 = 유지 → classic 옛 화면 코드 삭제 (#108, 고위험)
- **판정: 유지**(되돌리기 기준 ①~⑤에 악화 신호 없음). 표본이 작다(전 구간 first_stroke 2~6건, 모든 지표 n<30) — 비율 비교는 참고, 판단은 위 기준선 절대로 '끊김 없음·실패 신호 증가 없음'.
  - 숫자(7일 창): 컷오버 전 기준선(위 '컷오버 전 기준선' = 11-22 파일의 11-21 00:46 UTC 수집본, #97 머지 02:21 UTC 전) → 11-25 파일: landing 46→66 · first_stroke 2→14 · daily_start 8→16 · challenge_start 15→26 · challenge_clear 8→21 · gpu_unsupported 8→5. (11-22 파일 최종본 57·6·12·19·11·8은 11-21 19:24 UTC 재수집이라 컷오버 뒤 하루가 섞였다 — 기준선으로 쓰지 않는다.) 11-26 파일(최신): 70·16·19·27·19·7.
  - ① 핵심 흐름: landing·first_stroke·daily_start·challenge_start·challenge_clear가 컷오버 뒤 매주 계속 들어오고(0으로 끊김 없음), Spill 첫 클리어 7일 14건(1-1~2-1 11레벨 고루), 데일리 클리어 기기 1→1. 라이브 수동 흐름 확인은 이 환경에서 sandlab.app 연결이 안 돼 미확인 — 머지 뒤 리뷰 루틴의 라이브 확인으로.
  - ② 오류율: gpu_unsupported 8→5(줄어듦). 콘솔 pageerror·`/api/*` 5xx는 수집 지표가 없다 — 미확인(늘었다는 신호도 없음).
  - ③ 15% 악화: 첫 붓기율(세션) 컷오버 전 100%(2/2) → 55%(11/20, 11-25) → 52%(13/25, 11-26). 비율로는 15% 넘게 낮지만 전 구간이 2세션이라 기준선 문단이 미리 정한 대로 비율로 판단하지 않는다 — 절대 수는 붓기 세션 2→11~13으로 늘었다. 참고로 컷오버 뒤가 섞인 11-22 최종본(6/10, 60%)과 견주면 상대 8~13% 감소(15% 안). daily start→clear 0/8 → 2/16(13%) → 2/19(11%). 북극성 '주간 손댄 방문자'는 측정 시작이 컷오버 당일(11-20)이라 전 구간이 없다 — 비교 불가, 사이트 방문자 하루 3~8명으로 평탄.
  - ④ Web Vitals: 실기기 p75는 수집 없음 — 미확인. 랩 게이트(위) LCP 2.33~2.41s·CLS ≤0.037이 마지막 근거.
  - ⑤ Search Console: 오너 접근 필요 — 미확인(#105·#112가 색인 확인을 오너에게 묻는 중).
- **선택**: 옛 화면 코드 삭제 — SandCanvas·GalleryBrowser·ResultCard·ChallengePlayer·DailyPlayer(+ 프리뷰용 빈 모듈 ClassicHomeOff), `PREVIEW_SWAPS` 홈 줄, ci.yml '되돌리기 빌드', verify-ads classic 분기, sheet.test LEGACY, gallery.test '옛 갤러리와 대조'(고정값 검사로 바꿈), shareLinks.golden의 옛 홈·갤러리 소스 검사(같은 검사를 HomePour·GalleryWall로 옮김). SpillPlayer는 옛 결과 카드만 쓰던 분포 조회(`fetchHist`)·`share` prop·newBest를 같이 걷었다.
- **안전장치**: `NEXT_PUBLIC_UI=classic`(= `SANDLAB_UI=classic`) 빌드는 next.config.ts가 멈춘다 — 변수가 남아 있어도 홈·/gallery가 빈 prod가 나가지 않고 deploy가 실패해 라이브는 그대로. shell.test가 잠근다.
- **되돌리기 런북 갱신**(위 11-20 런북 1·2번 대체): 변수 경로(`SANDLAB_UI=classic`)는 없어졌다. 되돌리기 = **이 삭제 PR(#119)만 revert하는 PR**(고위험 — SHIFT 4장 리뷰 2회 + `team-2review`) → CI → squash 머지 → 자동 배포. revert하면 main이 컷오버 직후 상태(classic 빌드 경로·가드 없음)로 정확히 돌아가므로, classic 화면이 필요하면 그다음 위 11-20 런북 1·2번(변수 또는 `:-classic` PR)을 쓴다. #97까지 revert하지 않는다(diff만 커진다). 배포 직후 사고만 `npx wrangler rollback`(CF 권한, 3번 그대로).
- **남긴 것(카드 범위 밖, 후속)**: classic.ts의 나머지 null 자리(ShellHeader·SpillHud·DailyStart·DailyAside·PlayGallery·LevelAside·Content*)와 그 옛 분기(ContentShell 헤더·푸터, DailySpill·/play·글 페이지의 옛 JSX), 이제 import가 없는 `lib/sand/paletteGrid.ts`·`portraitLayout.ts`(테스트만 씀). `@ui-shell` 해석을 새 셸로 바꾸는 일이라 별도 카드로. 또 `.github/workflows/deploy.yml` 41행 주석('되돌리기 = 저장소 변수 SANDLAB_UI=classic 후 재실행')은 이 PR 뒤 낡았다 — 그대로 하면 next.config.ts 가드로 배포가 실패한다(라이브는 유지). deploy.yml은 고위험이라 후속 카드에서 고친다. 고아가 된 `fetchHist`·`histBars`·`hist.ts shareText`·`lib/challenge/progress.saveBest`·`lib/challenge/daily/share`도 후속 정리 대상(워커 `/hist` 엔드포인트는 유지).
- 버린 안: ① 삭제 없이 판정만 기록(두 갈래 코드가 S1 슬라이스 작업을 계속 헷갈리게 함) ② `@ui-shell` 해석까지 한 번에 바꾸기(diff가 커져 되돌리기·리뷰가 어려움, out/ 동일 확인 범위가 넓어짐).

## 2026-11-21 추적 문서에서 맥 사용자명 경로 제거 (오너)
- 선택: 문서의 `/Users/<사용자>/…`는 `~/…`, scratchpad 경로는 `<scratchpad>/…`, gstack 파일명은 `<user>-…`로 바꿨다. 지난 git 기록에는 그대로 남는다 — force push 금지라 기록은 재작성하지 않는다.

## 2026-11-24 D-1124-01 운영안 v2 — 계획 → 카드 → 작업 → 독립 리뷰 (오너 승인)
- 맥락: 7교대·문서 6~8곳 기록 체제에서 필독이 교대당 약 55k 토큰(85%가 누적된 인계서), 두 저장소 문서 충돌 19·중복 14(11-24 감사). 실제 사용자 하루 약 5명.
- 선택: 하루 계획 루틴 → GitHub 이슈 카드(S1 챌린지·S2 SEO·GEO 라벨) → 작업 루틴(카드 1장) → 독립 리뷰 루틴 → squash 머지. S1은 1-1~1-3 버티컬 슬라이스 → 오너 10분 플레이 승인 → 확산(확산 후 주 2레벨 상한, 품질 미달 미룸도 성과). 품질 관문 3곳(솔버 클리어율 밴드 포함). 기록 3곳(인계 현재분·DECISIONS·daily/log), 함정은 docs/team/PITFALLS.md로 분리. 필독 ≤30KB CI. 규칙 정본은 허브 SHIFT·OPS, 여기는 사본.
- 오너 결정 묶음: 마케팅 = 대기열 PR → Actions 자동 게시 허용(에이전트 직접 호출 금지, 보류 항목 제외, 옛 '채널당 하루 최소 1건'은 상한만 남기고 폐지 — 옛 '샌드랩은 문안 초안까지' 규칙 폐기) / 진행·결정은 Slack #sandlab, 메일은 20시 두 사이트 합본 1통(이 저장소 운영 루틴이 보냄) / 결정 답은 `D-MMDD-NN: <번호>`만 인정, 정본 `decisions/open.json` / 문서에서 모델명 제거.
- 버린 안: 팀마다 루틴(비싸고 경합), 주간 한도 80% 감속(실행 불가), 하루 메일 2통.
- 상세: docs/team/SHIFT.md·OPS.md.

## 2026-11-24 D-1124-02 high-risk 머지를 오너 대신 팀 내부 2중 리뷰로 (오너 결정 23시)
- 맥락: high-risk PR은 `owner-ok`(오너만) 없이는 머지할 수 없어 오너 응답 대기로 PR이 쌓였다.
- 오너 원문: "모든 업무는 팀에서 자체적으로 진행한다. 머지도 팀 내부에서 진행한다"
- 선택: high-risk도 서로 다른 독립 리뷰 2회(① 리뷰 루틴 ② 작성 세션과 다른 `reviewer` 서브에이전트, 관점 다르게)를 각각 `gh pr comment`로 남긴 뒤 리뷰 루틴이 `team-2review` 라벨을 붙이고 squash 머지한다. pr-guard는 `owner-ok` 또는 `team-2review`면 통과(오너가 직접 붙이는 `owner-ok`도 유효). 워크플로 파일은 안 바꾸고 `scripts/checks/pr-guard.mjs`의 라벨 판정만 바꿨다.
- 안 바뀐 것: 되돌릴 수 없는 운영 행동(운영 D1 쓰기·배포 설정·시크릿·외부 게시·AdSense 재심사·결제)은 머지 위임과 별개로 계속 금지(SHIFT 9장).
- 버린 안: 승인 리뷰 2개(모든 루틴이 오너와 같은 계정이라 자기 PR 승인 불가), 작성 루틴의 셀프 라벨(독립성 없음).
- 상세: docs/team/SHIFT.md 4·9장, docs/team/routines/review.md.

## 2026-11-25 D-1125-01 배포 설정·D1 PR도 팀이 머지 (오너 "다 자체 진행")
- 맥락: D-1124-02에서 `deploy*.yml`·`wrangler.jsonc`·`db/`·`migrations/`·`schema.sql` 변경 PR은 머지가 곧 운영 반영(배포 스텝이 원격 D1에 적용)이라 `owner-ok` 예외로 남겼다. 오너가 11-25 예외 없이 팀 자체 진행으로 결정.
- 선택: 같은 팀 2중 리뷰 + 추가 조건 — 리뷰 하나는 '운영 데이터·되돌리기' 관점, 마이그레이션 추가 전용·멱등, PR 본문에 되돌리는 SQL·명령, 머지 직후 Actions 로그·라이브 확인, 실패 시 즉시 되돌림 PR.
- 그대로 둔 것: 루틴이 직접 운영 D1 쓰기·로컬 배포·시크릿 설정을 실행하지 않는다(hook이 막고, 시크릿은 접근 권한이 없다). 외부 게시·AdSense 재심사·결제 금지(SHIFT 9장).
- 상세: docs/team/SHIFT.md 4장, docs/team/routines/review.md.

## 2026-11-25 D-1125-02 팀 채널을 하루 스레드로 활발히 (오너 "슬랙에서 팀원 에이전트가 활발하게 소통")
- 맥락: 11-24 결정으로 Slack은 장애·결정 요청·20시 요약만, 읽기는 계획·운영 루틴만이었다(토큰 절약). 오너가 팀 간 소통이 보이길 원함.
- 선택: 계획 루틴이 아침 스탠드업 루트 글 → 모든 루틴이 그 스레드에 시작·끝·질문·답·리뷰 결과를 단다. 출시는 채널 본문 `🚀` 한 줄. 읽기는 스레드 1개로 제한해 비용을 묶는다. 형식 OPS 8장.
- 버린 안: 루틴마다 채널 본문에 게시(채널이 어지러워 오너가 결정 요청을 놓침), 채널 전체 읽기(토큰).

## 2026-11-25 D-1125-03 신규 제작(게임·챌린지)에 시간을 더 쓴다 (오너 "신규 기능 기획 디자인 개발 리뷰에 시간 많이 할애")
- 맥락: v2 교대표는 허브 신규 게임이 주 1회(수 07:07), 샌드랩 챌린지는 하루 1~2칸이고, 한 세션이 기획부터 개발까지 다 했다.
- 선택: 신규 제작은 단계마다 세션을 나눈다(기획·디자인 `stage:prepro` → 개발 `stage:slice` → 리뷰·다듬기 `stage:polish`). 허브 07:07은 H2가 매일 맡고(월 기획·화 디자인·수목 개발·금 리뷰), 13:07은 H4 월수금 외에 H2 개발. H3는 11:07 화목토, H0 측정은 계획 루틴이 함께 처리한다. 샌드랩은 09:07 S1 기획·디자인, 16:07 S1 리뷰·다듬기 칸을 새로 두고, 14:07 S2는 AdSense 카드 #112가 끝나면 월수금으로 줄인다. 주 약 83회에서 97회로 는다. 한도가 빠듯하면 샌드랩 16:07부터 뺀다. 품질 관문(시안 채점 전 개발 금지)은 그대로 둔다.

## 2026-11-25 D-1125-04 SEO·GEO를 기획 단계부터, 성과는 5단계로 잰다 (오너 "llms.txt·AI 크롤러 정책을 계획·기획 단에서 더 신경써서, 발전 방향과 성과 측정 방법을")
- 맥락: 두 사이트 모두 기술 SEO는 갖췄지만 `llms.txt`(404)·AI 봇 규칙이 없고 검색·AI 유입을 따로 재지 않는다(11-25 실측, AI 봇 접근 차단은 없음).
- 선택: ① AI 봇 정책은 `robots.ts`에 봇별 그룹으로(검색·답변용 허용, 학습용도 허용 기본안 — 되돌릴 수 있음, 그룹마다 Disallow 반복). ② `llms.txt`는 sitemap과 같은 데이터에서 빌드 때 자동 생성하고 CI가 sitemap과 일치를 확인한다. ③ 카드 템플릿에 '검색·AI 노출' 절(타깃 질의·답이 되는 첫 문단·고유 수치·JSON-LD·기대 지표)을 두고 신규 게임·레벨 기획 카드는 필수. ④ 측정은 크롤→색인→노출→유입→행동 5단계, 먼저 유입 출처 분류(검색·AI·소셜·직접)부터, Search Console·Bing은 오너가 서비스 계정을 연결하면 주간 수집. 첫 2주 기준선 뒤 목표.
- 상세: 계획 문서 https://claude.ai/artifact/G7PArSFLakT7Hvy3tnRxGF

## 2026-11-26 D-1126-01 속도: 리뷰 하루 3회, 작은 지적은 리뷰가 직접 고쳐 머지 (오너 "다들 속도 좀 내면 안 되나")
- 맥락: 11-25 샌드랩 제품 머지 0. 리뷰 '고친 뒤 머지' → PR이 draft로 돌아가고, 작성 루틴이 고친 뒤에도 ready로 안 올려 리뷰 대상에서 빠졌다(#107·#116 하루 정지). 리뷰는 하루 1회(21시대)라 지적 1번에 하루가 걸렸다. 허브 H2는 계획 루틴 거절 오탐으로 카드가 없어 07:07이 비었다.
- 선택: ① 리뷰 줍기 하루 3회(허브 10:07·15:07·21:07, 샌드랩 10:37·15:37·21:37). ② 작은 지적(충돌·문구·사실 1~3곳·검사 몇 줄)은 리뷰 루틴이 직접 고치고 같은 run에서 머지. ③ 작업 루틴은 draft 이어받기를 새 카드보다 먼저, 끝나면 반드시 ready+review. ④ 카드가 없으면 인계 '다음 할 일'에서 우리 팀 항목으로 카드를 직접 만들어 진행(high-risk·결정·돈·계정 제외). ⑤ 시간이 남으면 같은 팀 카드 1장 더(최대 2장). PR 이벤트로 리뷰를 바로 깨우는 연결은 메인 세션 권한 검사에서 막혀 오너 확인 대기.

## 2026-11-26 D-1126-02 하루 1출시: 허브 게임 1 + 샌드랩 레벨 1 (오너 "하루에 허브 게임 하나, 샌드랩 챌린지 하나는 출시하고 싶다")
- 오너 선택: 허브 = 신규 오리지널 주 2(월·목) + 그 외 날은 기존 게임 업그레이드 출시(새 모드·레벨·리마스터급, 버튼 수정은 출시 아님). 샌드랩 = 지금 엔진으로 바로 매일 새 레벨 1 + 공략 300단어+(솔버 검증), Sandcastle급 UI 리팩토링(S1)은 병행.
- 구조: 허브 H2 2트랙(07:07·17:07 신설), 11:07 H1 업그레이드 출시, 13:07 H4 월수금·H3 화목토·H2 일. 샌드랩 11:37 S3 '오늘의 레벨' 신설(`team:S3`), 리뷰 15:37이 머지해 같은 날 라이브. 이전 상한(H1 주 3, H2 주 1 사이클, S1 확산 후 주 2레벨)을 대체.
- 품질 관문은 그대로(미달이면 미루고 이유 보고). 이유: 2026-09 AdSense 1차 반려가 '얇은 게임 양산'이었다. 샌드랩 레벨+공략은 #112(가치 없는 콘텐츠) 대응에도 직접 도움.

## 2026-11-26 D-1126-03 샌드랩은 챌린지 UI·UX 리팩토링(S1)에 집중 (오너 "샌드랩팀은 챌린지 UI·UX 새로 만드는 부분에 집중")
- 선택(오너): S1 하루 4칸(01:07 개발·09:07 기획·디자인·14:07 개발·16:07 다듬기), 매일 레벨 출시(S3, 11:37)는 유지. 14:07 S2 칸을 S1로 돌리고, AdSense·측정 카드(#112·#115·#117·#105)는 S3 칸이 레벨 출시 뒤 남는 시간에 처리.
- 계획 루틴은 S1 단계 카드를 2장 이상 깔아 4칸이 놀지 않게 하고, 리뷰는 S1 PR을 먼저 본다. 목표는 1-1~1-3 시범판을 오너 10분 플레이에 올리는 것.

## 2026-11-29 D-1128-01 S1 보드 방향 = 기본안 2 자동 진행(defaulted, 기한 경과)
- 맥락: 관문 1 r1·r2 모두 미달(r2 B2 6.0·A2 6.5, #138). 마감 11-28 13:30까지 형식 맞는 답(`D-1128-01: <번호>`)이 없었다. 되돌릴 수 있고 high-risk가 아니라 SHIFT 8장대로 기본안을 진행한다.
- 선택: 2 — impl-map A2 팔레트를 실제 렌더로 캡처해 같은 격자 절차로 채점, 통과 시 그 색으로 slice(이미지 생성 없음). 실행 카드 #142, 결과는 `docs/design/critiques/slice13-g3-score-1127.md` 라운드 3.
- 버린 안: 1 현 크롬 + 목표 셀 규칙만(가장 작지만 S6 마감 문제를 그대로 둠), 3 B 밝은 종이(흑백 물↔흙 분리 상한 ≈4.1). 오너가 나중에 1·3으로 답하면 #142 결과와 무관하게 그 답을 따른다.
## 2026-11-29 D-1129-01 작업 PR은 인계·log를 건드리지 않는다 (메인 세션, 속도)
- 맥락: 11-29 열린 PR 3개(#140·#146·#277)가 모두 인계·`docs/daily/log.md` 충돌로 CONFLICTING → GitHub가 CI를 시작하지 않아 리뷰·머지가 멈췄다. 하나를 머지하면 나머지가 다시 충돌하는 연쇄.
- 선택: 작업 PR은 두 파일을 건드리지 않고 PR 본문 `log:` 줄에 쓴다. 인계는 계획 루틴(05시), log는 운영 루틴(20시)이 하루 1회 모아 적는다. DECISIONS는 갈림길일 때만 PR에서.

## 2026-12-02 D-1202-02 /play 보드 '안쪽' 렌더를 개편한다 — D-1130-01(보드 셀 렌더 불변·셀 질감 중단) 대체 (팀 결정 회의, 오너 위임)
- 맥락: 오너가 12-02 스크린샷으로 정정 — 마음에 안 드는 건 크롬(액자·간판·트레이)이 아니라 보드 안쪽(새까만 배경, 평평한 회색 돌, 평평한 물·흙, 얇은 선 냄비, 작은 보석)이다. S1 브리프마다 '보드 셀 렌더 불변'(D-1130-01, diagnosis.md:43)으로 묶여 개편이 크롬에만 갔고, 혹평은 #169·#174 6.6 → #180 6.4에서 정체했다(owner-10min.md 4절, PR #181). slice13 r3(평균 6.7, S6 마감 5 "화면 약 60%가 평평한 노이즈 암흑")·r4(2셀 깊이, 5.8)도 셀 해상도 칠하기의 한계를 보였다. 썸네일(`thumbPixels.ts` MATS.color, 흙 #5C4632)과 보드(`canvas.ts` BOARD_COLOR, 흙 #F2AE78)는 색부터 다르다.
- 회의: 게임 디자인·아트/UI·플레이어 경험·엔지니어링(렌더·성능) 4명 독립 입장 + 반론 1라운드(12-02 #sandlab 스탠드업 스레드).
- 선택:
  - 무엇을(순서): 냄비(목표) → 흙/돌 구분('어디를 파나') → 빈 배경 → 보석 → 물. 모래·산·불은 1-1~1-3에 없어 2차.
  - 1차 슬라이스(1-1~1-3, 생성 이미지 0장): 정적 재료 셰이딩을 레벨 로드·Dig·정적 재료 변화 때 표로 미리 굽고 `paintCells`는 조회만. 돌은 덩어리 단위 베벨·접촉 그림자 4~6셀(약 8~12 CSS px), 흙은 4×4셀 저주파 결, 빈 배경은 `bakeBackdrop`에 따뜻한 세로 그라데이션 + 옅은 패턴(썸네일용 16단 양자화). 냄비(입구 테 ≥3 CSS px 그릇 실루엣)·보석(≥24 CSS px, 면 채움, 물색과 구분)은 기기 해상도 overlay 벡터. 썸네일·보드는 한 색 함수. `BOARD_STYLE` 플래그로 즉시 되돌림.
  - 2차: 정적 층 기기 해상도 캐시(DOM 캔버스 3장 겹침, 변화 검사 + 바뀐 범위만 재굽기, 빈칸 투명 셀 층). 1차 혹평이 평균 7.0 이상·S6 7 이상이면 건너뛸 수 있다. 엔지니어링 조건 5개(GPU 합성, react.ts 정적 재료 변화 검사, 확대경·결과 액자·공유 이미지 두 층 합성, `bakeStatic(scale)` 순수 함수 테스트, 썸네일은 scale=1)를 수락 기준에 넣는다. og:image(`/play/<id>`)도 2차.
  - 생성 이미지: 1차 0장. 2차에 배경·돌 결 타일 최대 3장(흙 금지 — 마개 대비를 깎음), 이미 등록된 Gemini·월 예산 ₩40,000 안.
  - 기존 안: 크롬용 생성 일러스트 9장은 보류(크롬 6장 보류, 나머지는 위 보드 재질 최대 3장으로 전환). 길 주인공 구조(390 지도 상한 2,300→약 2,800px)는 보류(4명 일치). Recraft 비교는 제외(새 키·결제).
  - 제약: 격자(실제 160×240, `sim/grid.ts` — 안건 문서의 '1200×600'은 오기)·시뮬·공유 URL·골든 재생 불변, /spill/bench 하락 ≤5%, 색약·대비 테스트는 새 팔레트로 갱신, 썸네일 재생성.
- 버린 안: 생성 텍스처를 셀 단위로 샘플링(셀 ≈2 CSS px라 디테일이 안 보이고, 3배 초해상 버퍼를 매 프레임 칠하면 106→243µs·+130%, 비동기 디코드로 첫 프레임 결정론 깨짐), 크롬 일러스트 먼저(오너가 문제 삼은 곳이 아님), 셀 렌더 불변 유지(정체 원인).
- 반대 의견 기록: 게임 디자인·엔지니어링은 반론 라운드에서 기기 해상도 정적 층을 1차부터 하자고 했다(벤치: 전체 굽기 2.7ms 1회, 40×40셀 재굽기 0.08ms). 아트/UI는 측정·합성 순서 위험으로 1차는 셀 해상도 사전 구움을 택했다. 그래서 2차를 기본 진행으로 두고 1차 점수가 충분할 때만 건너뛴다.
- 실행 카드: #183 1차 슬라이스(S1), #184 2차 정적 층(S1). 회의 기록: #sandlab 12-02 스탠드업 스레드.

## 2026-12-02 D-1202-03 게임성: 난도 등급 게이트를 도입하고, 어려운 판은 새 id로 '기준 통과분만' 낸다 (팀 결정 회의, 오너 위임)
- 맥락: 오너 12-02 "난도도 너무 다 쉬운 것 같고, 머리를 쓰는 게임이 아닌 것 같다." 원칙: '올라갈수록 많이 고민해야 하지만 반드시 깰 수 있어야 한다'. 실측: 17판 중 par 1수가 10판(59%), W2는 7판 중 6판(2-2만 2수), 최대 par는 1-8의 4수 하나. 스펙은 2-4·2-5를 par 2로 계획했지만 출시하며 1로 내려갔다(#149·#157). '아는 사람 표본'(2-4 28.6%·2-5 20.6%·2-6 11.1%·2-7 16.7%)은 PR마다 손으로 고른 자리 집합이라 생각이 아니라 조준을 잰다. 1-6은 무작위 1수 92.3%. 오너 10분 패킷에서 1-1~1-3을 '정답 자리 드래그 한 번'으로 깼다. 지금 `spill:verify`는 견고성(neighbor-60)만 재서 오히려 쉬워지는 쪽으로 민다(#157 dev 자리, #136 물 104→168타일).
- 회의: 퍼즐 디자이너(하드 퍼즐)·게임 디자인·플레이어 경험·엔지니어링(솔버) 4명 + 반론 1라운드.
- 선택:
  - 등급 `tier`(intro/mid/hard, 피날레는 hard의 끝)를 레벨 정의에 두고 `spill:difficulty`(신설)로 잰다. 기준: par — mid ≥2, hard ≥3, 피날레 ≥4, par보다 1수 적은 해로 클리어 0(전수). 무작위 성공 — mid ≤5%, hard ≤2%. '계획 표본'(원리는 알지만 조합은 모르는 사람이 둘 후보 조합, 레벨 데이터에 집합으로 적어 재현) — mid ≤15%, hard ≤8%. 첫 직관 수 함정(`decoys`, 고정하면 par 안 클리어 0) — intro 0%, mid 40%, hard 60%+, 피날레 100%. ablation(재료·수 하나 빼면 실패). 해 클러스터 hard 1~3. 정답 neighbor ≥70%(손은 쉽게, 머리는 어렵게 — 깊이 게이트와 함께일 때만). 리포트는 `lh + SIM_VERSION` 키로 커밋, PR CI는 일치만 확인, 전수는 nightly.
  - 새 월드부터 1수 판은 ≤20%, 순서·조합이 필요한 판 ≥50%(mid·hard 기준).
  - 기존 17판은 intro로 둔다. 어려운 판은 새 id(2-8부터)로 추가하고 데일리 풀엔 추가만 한다. 같은 URL 리메이크(v2)는 저장 키·집계에 v를 넣는 작업(`progress.ts:4` 키 `.v<v>`, worker level_id `<id>@v2`) 뒤에 별도로 — 후보 1-6·2-5·2-7·2-4·1-9.
  - 출시 규칙(D-1126-02 샌드랩 부분 보완): S3 칸은 매일 유지하되 산출물은 '기준 통과 신규 레벨 / 리마스터 / 미달 보고' 중 하나. 기준 통과 신규만 출시하고 목표는 주 2~4판. '하루 1레벨'을 위해 기준을 낮추지 않는다(D-1126-02 '품질 관문은 그대로'와 같은 방향).
  - 별 규칙: 기존 판은 그대로(Par 수 기준 전환은 W2 해금 20별 영향으로 보류). 새 판은 한 판 안에서 3별 가능, hard는 Gem 필수.
  - '반드시 깬다' 장치: 측정 이벤트 `challenge_fail`·`hint_open`·`guide_open`(첫 카드), 2단 힌트(원리 → 구역) + 공략 링크와 실패 원인 시트는 첫 par ≥3 판보다 먼저 출시.
  - UI·UX는 A1(D-1202-02)과 카드를 나눈다(A1=S1, A2=S3). 접점: 여러 수 판의 수 목록·되돌리기 확인을 A1 수락 기준에 둔다.
- 버린 안: 2-8을 par 4 피날레로 바로(조합 판 검증 0 상태라 '못 깸' 위험, 놓기는 모두 tick 0이라 순서 의존은 탭으로만, k=3 전수가 CI 25분 한도에 걸림 — 1-8 11분·2-3 20분), 함정 ≥70%(매판 함정은 피로·예측 가능), 요일 고정 난도(미달일에 슬롯이 빔), neighbor 허용 폭을 좁혀 정밀도로 난도 올리기(혼돈계에서 운이 됨, '반드시 깬다' 위반).
- 반대 의견 기록: 엔지니어링은 반론 라운드에서 같은 URL·v2 리메이크도 키·집계에 v를 넣으면 싸다며 수용했다 — 그래서 리메이크를 버리지 않고 2단계로 남겼다. 플레이어 경험은 주 3 신규(월·수·금)·요일 난도를, 게임 디자인은 Par 수 기준 전환을 냈다가 보류에 동의했다.
- 실행 카드: ① #185 난도 기준 문서 + `spill:difficulty` + 17판 기준선 + 이벤트 3종(S3) ② #186 2-8 얼음+산 par 2(S3, 녹는 타이밍 explore 먼저, 실패 시 같은 카드에서 불+얼음) ③ #187 2단 힌트 + 실패 원인 시트(S1). par 4 피날레는 전용 CI job·후보 가지치기 뒤.

## 2026-12-02 D-1202-04 '머리를 쓰는 판' 설계 원리와 '아하' 템플릿 — 2-8은 '얼음 놓기 + 산 저수조 게이트 탭'으로 (팀 결정 회의 2회차, 오너 위임)
- 맥락: D-1202-03이 난도를 수치(tier 게이트)로 정했고, 이번에는 그 수치를 만족시킬 '고민'이 어디서 생기는지를 정한다. 17판을 분류하면 두 원리를 **합쳐야** 깨는 판은 0개다. 재해석이 있는 판은 2-4 하나이고 2-7은 함정 첫 수만 있다. par 1에 수단이 하나뿐인 10판은 후보 칸을 하나씩 대 보면 풀려서, 고민이 아니라 탐색이 된다. #186 사전 검토에서 그대로는 만들 수 없는 점이 둘 나왔다. ① 한 판의 놓기(drop) 재료는 하나뿐이다(`define.ts:61` `drop?: {kind, charges}`, `input.ts:177`은 다른 kind를 거부). 그래서 얼음과 산을 둘 다 놓게 할 수 없다. ② 얼음은 불·용암에 닿을 때만 틱당 10%로 녹는다(`react.ts:46-47`). 산 규칙에는 얼음이 없다(`react.ts:48-52`). 그래서 첫 수락 기준 '얼음 녹는 타이밍'은 잴 대상이 없다.
- 회의: 기획·퍼즐 디자인·아트/UI·UX·플레이어 경험·엔지니어링(시뮬·솔버) 5명이 독립 입장을 내고 반론 1라운드를 했다(12-02 #sandlab 스탠드업 스레드).
- 선택:
  - **'고민' 메커니즘 지도(현 엔진 기준).**
    - 지금 가능: 재료 연쇄(반응표 15규칙), 자원 제약(charges·maxLen), 함정 첫 수(decoy), 목표 상충(fill + bad), 탭 타이밍(게이트, `gateWindows`).
    - 제한적: 순서 의존. 설치형 수(dig·drop·line)는 솔버가 모두 tick 0에 동시 적용하므로 순서가 생기지 않고, 진짜 순서는 탭(trigger)으로만 만든다. 되돌릴 수 없는 선택은 한 시도 안에서만 성립한다(재시도가 공짜라 약함).
    - 쓰지 않음: 숨긴 정보. 보드는 전부 보인다.
    - 아직 안 쓴 연쇄 후보: 용암+물→돌, 산이 판자를 먹음, 산+물→증기(물이 산의 방패이자 천적), 불·용암→얼음→물.
  - **원칙 1 '보이지만 오해되는 정보'.** 규칙을 숨겨 어렵게 하지 않는다. 정보는 다 보이게 두고, 첫 직관이 시선 1순위 자리에서 틀리게 만든다. 색이 애매해서 생기는 실패는 난도가 아니라 억울함으로 본다.
  - **원칙 2 '조합 판에는 새 규칙 0'.** 조합 판은 이미 가르친 원리만 쓴다. 새 규칙은 도입 판에서 따로 가르친다.
  - **'아하' 템플릿.** W2 후반~W3의 새 판은 PR 본문에 아래 표를 채운다.
    - ① 원리 A·B와 각 원리를 가르친 판 id
    - ② A만 쓰는 첫 직관 수(decoy): 거의 될 뻔하다가 실패하고, 실패 원인이 그 자리에서 화면에 보여야 한다.
    - ③ 재해석: B의 역할이 바뀐다(예: 막는 도구 → 물을 늦추는 시계).
    - ④ 짧은 조합 해(par 2~3), 손은 쉽게(정답 neighbor ≥70%).
    - ⑤ 기계 증명 4종: par-1 전수 클리어 0, decoy 고정 시 클리어 0, ablation(재료·수 하나 빼면 실패), neighbor ≥70%.
    - ⑥ 힌트 1단(원리)·2단(구역) 문구
    - ⑦ 기대 첫 시도 실패율
  - **곡선은 톱니형.** 도입 → 변주 → 조합(난도 급상승) → 쉬어 가는 판. W3는 한 주에 메커니즘 하나씩 연다.
  - **2-8(#186) 구조를 바꾼다.** 지도에 산 저수조를 미리 두고 게이트로 막는다. 플레이어의 수는 '얼음 놓기 1 + 게이트 탭 1 = par 2'다.
    - 배운 원리: 1-5 게이트 탭, 2-5 얼음은 물을 막음, 2-7 물이 닿으면 산이 사라짐.
    - 함정 T1: 산을 마개 위에 바로 연다 → 물에 씻겨 산이 사라진다.
    - 함정 T2: 얼음으로 우물 입구를 막는다 → 물길이 영구히 막힌다.
    - 시계는 녹는 시간이 아니라 물길 길이로 만든다.
    - 스키마·리플레이·SIM_VERSION 변경은 0이고 위험 등급은 일반이다. 지도 legend에 산을 두는 것은 2-7의 `k:'stone'` 선례를 따른다.
    - 수락 기준에 아래를 더한다.
      - 탭 뒤 산이 마개를 뚫는 시간의 p95에 30틱을 더한 값보다 물이 늦게 도착할 것(salt 16개 표).
      - 얼음 없이 탭 시각만 바꾸는 경우 121개 전부 실패.
      - T1·T2 decoy 고정 시 클리어 0.
      - 2-8에 쓰는 대비 쌍만 테스트로 확인: 얼음↔증기, 얼음↔산, 돌↔벽. 지금 휘도비가 1.06·1.10·1.36이므로 1.5 이상으로 올리거나 형태 단서를 준다. 나머지 재료 대비는 D-1202-02 2차 몫이다.
      - 390px 화면에서 재료를 5초 안에 구분하는 테스트.
      - 블라인드 증거: 공략을 보지 않은 새 세션 대리 플레이 3회 중 2회 이상이 10분·8시도 안에 클리어하고, 그중 1회 이상은 첫 수가 함정이어야 한다. 사람 1명은 오너 지원 요청이다.
  - **drop 다종화는 W3 선행 M 카드로 따로 둔다.** 리플레이 6칸 튜플(`replay.ts:45`)의 verb 코드에 새 번호를 붙이면 기존 기록·URL·SIM_VERSION 영향 0으로 만들 수 있다. 손볼 곳은 약 7파일이다. 2-8은 이 카드를 기다리지 않는다.
  - **par ≥3 판의 par-1 전수는 가지치기 전까지 CI에서 돌리지 않고 nightly로 돌린다.** 2-2급 공간이면 k=2 전수가 약 228시간이다. par 2 판의 k=1 전수는 2-8 추정 30초 안쪽이다.
- 버린 안:
  - (a) drop 2종 스키마를 먼저 만들고 얼음+산 두 재료를 놓게 하기: 가장 순수한 조합이지만 첫 조합 판이 1주 이상 밀린다. W3 선행 카드로 돌린다.
  - (c) 얼음 + 도화선 + 지도 불씨 '시한 마개': 불이 얼음을 녹인다는 규칙을 W2에서 가르치지 않았다(원칙 2 위반). 얼음은 셀마다 확률로 한 번에 물이 되고 중간 상태가 없어 '언제 녹나'가 화면에서 읽히지 않는다. 도화선↔벽 대비는 1.06이다. 녹는 시간의 분산 때문에 salt 16 안정성도 의심된다. 이 안은 W3의 '불→얼음' 도입 판 후보로 남긴다.
  - 정보 은닉으로 난도 만들기.
- 반대 의견 기록:
  - 기획은 1라운드에서 (c)를 냈다가 반론 라운드에서 철회했다. 불씨를 계속 공급할 원천이 검증되지 않았다는 이유다.
  - 퍼즐 디자인은 (a)가 '플레이어가 두 자리를 다 고르는' 더 순수한 조합이라는 입장을 유지한다. (b)에서는 산을 칠 자리를 지도가 정한다. 그래서 W3 조합 판은 (a) 스키마 뒤에 만든다.
  - 플레이어 경험은 런 중 설치 잠금을 새 mid·hard 판에만 적용하자고 했다(D-1202-05).
- 실행 카드: #186 범위 수정(사전 검토 코멘트, #191 선행), #192 drop 다종화(W3 선행). 회의 기록: #sandlab 12-02 스탠드업 스레드.

## 2026-12-02 D-1202-05 설치형 수(dig·drop·line)는 준비 단계에서만, 실행 중에는 게이트 탭만 (팀 결정 회의 2회차)
- 맥락: 컨트롤러는 실행 중 dig·drop을 막지 않는다(라이브 1-3에서 실행 중 수 표시가 1→2로 바뀐 것도 이 경로로 추정). `controller.ts:150-152`는 setup 단계의 trigger만 막고, UI의 `blocked()`(`SpillPlayer.tsx:451`)는 failed·cleared만 막는다. 반면 솔버 후보는 tick 0만 만든다(`candidates.ts`). 그래서 실행 중 수로 par보다 짧은 해가 있어도 `spill:verify`·`spill:difficulty`가 보지 못한다. 이러면 D-1202-03의 'par-1 클리어 0' 증명이 빈다.
- 선택: 실행 중에는 trigger만 허용하고 화면에 잠금을 보인다. 솔버를 시간 축으로 넓히는 안(탐색 공간 약 121배)은 버린다. 적용 전에 기존 17판 dev 해와 저장된 리플레이에 실행 중 설치가 0건인지 확인한다. 0건이면 전 판에 적용한다. 1건 이상이면 새 id(mid·hard)에만 적용하고, 기존 리플레이 재생 경로는 그대로 둔다.
- 반대 의견 기록: 플레이어 경험은 처음부터 새 판에만 적용하자고 했다(기존 기록 영향 0). 확인 결과가 0건이면 전 판 적용이 더 단순해서 조건부로 묶었다.
- 실행 카드: #191(S3, #186 선행).

## 2026-12-02 D-1202-06 플레이 루프 UX: 크롬 대신 '실패 → 이해 → 재시도'를 고친다. 순서는 대기 꼬리 → #187 개정 → 보드 위 원인 표시, 되감기는 보류 (팀 결정 회의 2회차)
- 맥락: 크롬 다듬기 혹평은 6.3~7.0에서 멈췄다. 라이브 실측(12-02, 390·1440)은 이렇다.
  - 1-3에서 왼쪽 마개만 파면 냄비1이 4.9초에 다 차고 냄비2는 멈춘다. 그런데 실패 판정은 15.8초에 나온다. 약 11초를 헛대기한다.
  - 실패 문구는 대부분 "N targets left"이고 13px 크기다(`client/view.ts:10-19`).
  - 실패 1회 뒤 레벨 힌트가 자동으로 뜬다(`SpillPlayer.tsx:572`). 힌트 다수는 사실상 정답 문장이다("Dig straight down", "Sand first, then water").
  - 실패 3회면 해답 재생(Watch)이 열린다(`:574`). #187 설계(원리 2회·구역 4회)대로 넣으면 해답이 구역 힌트보다 먼저 온다.
  - 390에서 원인 설명("If you are stuck")은 y=1754, 두 화면 아래에 있다.
  - Retry마다 배속이 1x로 돌아간다(`controller.ts:331`).
  - 한편 Retry 루프 자체는 이미 빠르다. 1탭 0.6초에 놓은 수가 그대로 남는다(`controller.ts:213-217`).
  - 병목은 '다시 시도'가 아니라 '이해'다.
- 선택(우선순위):
  1. **대기 꼬리 S카드 #190(S1, #187보다 먼저).**
     - Retry 사이에 배속을 유지한다(cap 이내).
     - 목표 진전이 120틱 동안 없으면 실패 확정까지 **표시만** 자동 4배로 돌린다. 1차 안의 '정지 카운터 30틱' 조건은 1-3에서 발동하지 않는다. 엔지니어링이 재현해 보니 진전은 t=278에 멈추지만, 눌린 물이 좌우로 자리를 바꿔 이동량이 MOVE_EPS 64를 계속 넘는다(`step.ts:87-99`). 그래서 정체 카운터가 초기화되고 t=964(16.1초)에야 stalled로 확정된다.
     - 실행 중 Retry를 노출한다.
     - 판정 창(FAIL_WINDOW 90·WAIT_WINDOW 600·MOVE_EPS)은 이 카드에서 바꾸지 않는다.
     - 수락: 1-3 왼쪽 마개만 판 경우 Run부터 판정까지 벽시계 약 9초 이하(현재 15.8초), 골든 해시 변화 0.
     - 실행 중 수 표시가 '1 move → 2 moves'로 바뀐 건은 실행 중 드래그가 Dig로 받아들여진 것으로 추정된다. D-1202-05 잠금으로 함께 닫는다.
  2. **#187 개정(S1).**
     - 실패 1회에는 원인 한 줄만 보여 준다.
     - mid·hard 판은 힌트를 버튼으로 연다(pull). 원리는 실패 2회, 구역은 4회부터다. intro 판은 자동 노출을 허용한다.
     - Watch는 '2단 힌트를 모두 연 뒤 그리고 실패 5회 이상'일 때만 열린다.
     - 원인 문장과 마른 냄비 강조는 보드 밖(메시지 줄·목표 칩)에 두고 390 첫 화면 안에 보이게 한다.
     - 원인 판정은 시뮬 밖 관찰자로 한다. 재료 수 비교, probe `best`, `targetsLeft`를 쓴다. 반응표 이벤트 로깅은 하지 않는다.
     - '실패 뒤 계획 유지'는 이미 구현돼 있으므로 테스트만 붙인다.
     - 이벤트는 `challenge_fail(reason, attemptNo, 첫 수 클러스터 decoy/solution/other)`, `hint_open(단계)`, `watch_open`, `retry_edit`(재시도 전에 수를 고쳤나 = '생각 지표')로 둔다. #185의 이름과 맞춘다.
  3. **보드 위 원인 위치 표시**(정체 셀·증기 발생 지점): `overlay.ts`가 #183과 겹치므로 #183 머지 뒤 별도 카드로 한다.
  4. **되감기·스크럽은 보류.** 첫 par ≥3 판 출시 뒤 `challenge_fail`을 2주 모아서, 같은 판에서 실패 3회 이상 뒤 이탈이 높을 때 보기 전용 스크럽(30틱 키프레임, 런당 ≤2MB, 이동 ≤25ms, 분기 없음)을 재논의한다. 실행 중 편집이 되는 되감기는 하지 않는다. '예측 → 검증'이 '찍기 → 고치기'로 바뀌기 때문이다. 8배속은 모바일 프레임 예산 때문에 넣지 않는다.
- 측정: 주간 클리어가 7일 8건이라(NORTH-STAR.md) 비율 판정은 하지 않는다. 이벤트는 기기별 행동 순서를 보는 경보로 쓰고, 판정은 블라인드 플레이테스트로 한다.
- 보류: 조기 판정('진전 없음 300틱이면 실패'). 엔지니어링이 반론 라운드에서 냈다. 17판 dev 해에서 진전 없는 최대 구간은 228틱(2-1)이고, 표시 가속과 합치면 1-3이 약 7.4초가 된다. 그래도 지금은 하지 않는다. 실패 런의 endTick·해시가 바뀌고, 느리게 클리어되는 후보를 실패로 바꿔 #185(작업 중)의 무작위·par-1 기준선을 흔들 수 있다. 기다림이 해법인 판(게이트·물길 시계)에서 옳은 계획을 오판할 위험도 있다. #185 머지 뒤 표시 가속만으로 9초를 넘는 판이 남으면 '클리어 런 해시 불변 + 정답 근처 explore 오판 0 + 새 판의 설계상 대기 <300틱'을 조건으로 별도 카드로 다시 연다.
- 버린 안: 실패 원인용 반응 이벤트 로깅(핫 루프 비용만 늘고 얻는 것이 없음), 크롬 추가 다듬기.
- 반대 의견 기록: 아트·UI는 판정 7초 이하를 목표로 '판정 창 변경 금지'를 영구 원칙으로 두는 데 반대했다. 엔지니어링도 재현 뒤 조기 판정을 별도 카드로 지지했다. 퍼즐 디자인·기획·플레이어 경험은 골든·#185 기준선 때문에 반대했다. 그래서 위 '보류' 조건으로 다시 열 길을 남겼다. 기획·플레이어 경험·퍼즐 디자인은 대기 꼬리 카드와 #187을 병행하자고 했다. 둘은 파일이 거의 겹치지 않으니 병행해도 된다. 다만 같은 S1 칸이면 대기 꼬리 카드를 먼저 한다.
- 실행 카드: #190 대기 꼬리(S1), #187 범위 개정(코멘트). 회의 기록: #sandlab 12-02 스탠드업 스레드.

## 2026-12-02 D-1202-07 보드 렌더 3차: 방향을 뒤집지 않고 '스타일 규칙 먼저', 생성 텍스처 0장, 퍼즐 판독 관문을 아트 점수보다 앞에, 채점은 앵커 대비 델타로 (팀 결정 회의 3회차, 오너 위임)
- 맥락: 혹평은 1차 #194에서 3.7→5.3, 2차 #196에서 4.0→5.3(같은 reviewer 안 +1.3)으로 올랐지만 목표 7.0에는 못 미쳤다. 같은 #194 빌드가 자기 PR에서는 5.3, #196의 새 reviewer 셋에게는 3.8·4.2·4.0을 받았다. reviewer를 바꿀 때 절대 점수가 ±1.3 흔들려 라운드 개선 폭(+0.1~+0.5)보다 크다. 2차 캡처 한 프레임에 그리는 문법이 섞여 있다. 돌은 s=5 둥근 돌덩이·베벨, 흙 마개는 셀 평면, 물은 흐림 필터 젤리(`SpillPlayer.tsx:617-623`), 보석은 벡터다. 배경 위아래 색(`board.ts:35-36` #2C2026→#33241C)의 휘도비는 1.05다. 냄비는 갈색 배경 위 갈색 상자('나무 궤짝')이고, 혹평 S3(목표)은 6→5로 내려갔다. 5초 지목은 '배지 덕분'에 통과했다. 끈적 필터는 물뿐 아니라 모든 액체(`cells2.ts:30` IS_LIQ)에 걸린다. 그래서 2-7·2-8의 핵심 장면인 산↔물 경계가 섞여 보일 수 있다(코드 추정). 실제 휘도비는 돌↔벽 1.15(v2 벽 #6A7690, `terrain.ts:582` stone·wall 같은 무늬), 얼음↔증기 1.06이다.
- 회의: 기획·퍼즐 디자인·아트 디렉터/UI·플레이어 경험/성장·엔지니어링(렌더·성능) 5명이 독립 입장을 내고 반론 1라운드를 했다(12-02 #sandlab 스탠드업 스레드). 아트는 라이브 /play/1-3(390)을 직접 캡처했다.
- 선택:
  - **아트 방향은 다시 짜지 않는다. 대신 3차 첫 단계로 '스타일 규칙 5줄 + 1-3 스타일 프레임'을 정한다.**
    - 규칙 5줄: 해상도 규칙, 광원 1개(왼쪽 위), 명도 3단(배경 L*≤20 / 지형 35~55 / 상호작용 요소 ≥65), 윤곽 규칙, 곡선 허용 범위.
    - 스타일 프레임 두 장을 비교한다. 하나는 혼합형('정적 지형은 셀 무늬 2×2셀 + 기기 해상도 빛·AO, 반응 재료는 셀이 읽히게'), 다른 하나는 지금의 부드러운 일러스트풍이다. 같은 새 reviewer 3명이 앵커와 함께 보고, 중앙값이 +0.5 이상 높은 쪽으로 간다. 둘 다 Terrain 굽기·부분 재굽기·DOM 층·flatten을 재사용한다. 혼합형으로 가면 고칠 곳은 약 80~120줄로 추정된다(`patternCell`·`backdropBase` 알갱이·물 출력).
  - **퍼즐 판독 관문(필수, 아트 점수보다 먼저 판정한다)**:
    - 끈적 필터는 떨어지는 물에만 건다. 고인 물·산·기름·용암은 필터 밖에 둔다. 이렇게 하면 '알약 모서리'도 비용 0으로 사라진다.
    - 2-7 프레임에서 시뮬 산 셀 대비 화면에 보이는 산 픽셀이 ≥90%여야 하고, 산·물 경계에 섞인 색 픽셀은 0이어야 한다.
    - 재료 쌍 얼음↔증기·얼음↔산·산↔물·돌↔벽은 휘도비 ≥1.5이거나 형태 단서가 있어야 한다. 돌↔벽은 형태 차이가 필수다. 오답 검사: stone·wall 무늬 분기가 main에서 실패해야 한다.
  - **냄비**: 그릇으로 읽히는 단서는 밝은 입구 테, 바깥보다 밝은 안쪽, 배경 대비로 준다. 곡면은 바깥 몸통에만 쓰고, 안쪽 채움 영역은 시뮬과 같은 직사각형으로 둔다(곡면 안쪽은 물이 그릇 밖에 그려지는 거짓이 된다). 수치는 안쪽÷옆 배경 ≥3:1, 테÷배경 ≥4:1이다. 배지를 가린 캡처에서 5초 안에 그릇을 지목한 사람이 3명 중 2명 이상이어야 한다.
  - **배경**: 세로 휘도비 ≥1.2, 벽 안쪽 AO. 절차 생성으로 한다(`backdropBase` 그라데이션 수치).
  - **공유 이미지**: JS 끈적 필터를 적용하고 480×720으로 합성한다. 생성 시간은 CPU 4배에서 ≤50ms이고, PNG를 직접 열어 캡처한다. 1-2 썸네일·HUD 루비 채도는 하면 좋은 항목이다.
  - **생성 텍스처는 3차에서 0장.** 평평한 배경의 원인은 질감이 아니라 명도 구조(1.05)다. 게다가 텍스처 진폭은 `BG_KMAX 1.07`(wall 3:1)에 묶여 S2(재질) 정도만 올린다. 3차 뒤에도 배경이 Top 3에 남으면 그때 1장만 A/B한다. 조건은 다음과 같다.
    - Gemini webp를 오프라인에서 256² 명도 변조 표(평균 1.0±0.01)로 바꿔 커밋한다. 런타임 이미지 디코드는 0이다.
    - 썸네일 ΔE≤5와 대비 30쌍을 유지하고, s=5 첫 굽기는 +5ms 이내, 번들은 +120KB 이내다.
    - 같은 reviewer A/B에서 +0.5 이상일 때만 채택한다. D-1202-02의 '최대 3장·흙 금지·월 예산 안'은 그대로다.
  - **채점 방식 교체**: 앵커 캡처(#194·#196 같은 스크립트 12장)를 매 회차 함께 채점한다. 새 reviewer 3명의 중앙값을 쓴다. 합격 기준은 '#196 앵커 대비 델타 ≥+0.7, S3(목표) ≥7'이다. 절대 7.0은 참고값으로 둔다.
  - **멈춤**: 수정은 최대 2회, S1 칸으로 하루 안에 끝낸다. 미달이어도 렌더 카드를 닫는다. 다음 판단은 오너 10분 플레이 A/B(현행 vs 3차)로 넘긴다. 그 뒤 S1 칸은 #190·#187로 간다. 오너 피드백이 나오기 전에는 렌더를 다시 열지 않는다.
  - 불변: 시뮬·격자 160×240·공유 URL·골든·spill-bench 해시 동일, /spill/bench CPU 4배 60fps, 썸네일=첫 프레임 ΔE≤5, 2색각 ΔE≥10, `NEXT_PUBLIC_BOARD_STYLE` 되돌리기 유지. 390 /play LCP는 이번에 처음 재고 #194 대비 +200ms 이내.
  - 3차는 #196(2차) 위에서 한다. #196 머지는 리뷰 판정대로 한다.
- 버린 안:
  - (C) 렌더 전면 재작성('셀 아트' 정체성). 셀이 약 2 CSS px라 픽셀이 노이즈로 읽히고(1차 before 흩뿌린 점 3.8점), 지형 층·액체 층을 버려야 한다.
  - '부드러운 일러스트풍 고정'. 문법 혼재라는 진단을 묻어 버린다.
  - 생성 텍스처 런타임 디코드. 첫 프레임 결정론이 깨지고 팝이 생기며, 썸네일 스크립트에 디코더가 없다.
  - 냄비 안쪽 곡면.
  - 절대 7.0 게이트 유지.
- 반대 의견 기록:
  - 플레이어 경험은 1라운드에서 '배경이 평평하다는 지적이 네 번째 반복된 자리'라며 배경 텍스처 1장 A/B를 3차와 같은 회차에 하자고 했다. 엔지니어링도 오프라인 표 조건부 A/B를 유지했다. 기획·퍼즐·아트는 명도 구조를 먼저 고치지 않으면 무엇이 효과를 냈는지 가릴 수 없다고 반대했다. 그래서 '3차 뒤에도 남으면'으로 순서를 정했다.
  - 아트는 1라운드에서 '부드러운 일러스트풍 중단'을 냈다가 반론 라운드에서 '스타일 규칙 먼저'로 수정했다.
  - 플레이어 경험은 (C) 자체를 계속 반대한다. 스타일 프레임 비교 때문에 S1 칸이 하루 더 묶일 수 있다는 이유다. 그래서 스타일 프레임 비교는 3차 카드 안 첫 단계로 두고 수정 2회 상한에 포함한다.
- 실행 카드: #198 범위 개정(코멘트). 회의 기록: #sandlab 12-02 스탠드업 스레드.

## 2026-12-02 D-1202-08 2-8 '머리 쓰는 첫 판' 출시 조건: 주 함정은 T2, 탭은 정수 틱 전수, #187 최소분이 먼저 라이브, 출시 메모는 비차단 (팀 결정 회의 3회차, 오너 위임)
- 맥락: 7일 첫 클리어는 1-1=7, 1-2=4, 1-3=5, 1-4=3, 1-5=1이고 W2 전 판은 0이다(`docs/daily/metrics/2026-12-02.md`). 그래서 2-8의 실제 플레이어는 출시 뒤 2주간 거의 0명으로 보고, 판정은 블라인드 플레이로 한다. 지금 main은 실패 1회면 레벨 힌트를 자동으로 띄우고(`SpillPlayer.tsx:590`) 실패 3회면 해답 재생 Watch를 연다(`:592`). 실패 사유 코드에는 '산 소멸'이 없다(stalled·sourcesStopped·bad·crate·timeout). 그래서 함정이 있는 첫 판에서 '아하' 전에 답이 새고, 템플릿 ②(실패 원인이 그 자리에서 보임)를 구조적으로 채우지 못한다. #186 사전 검토(D-1202-04)를 템플릿 7칸에 대 보았다. ①·⑤는 대체로 채웠고, ②·③·④는 약하며, ⑥ 힌트 문구와 ⑦ 기대 실패율은 비어 있다. 개정 기준에서 M2(무작위 ≤5%)·M3(계획 표본 ≤15%)가 빠졌다.
- 회의: D-1202-07과 같은 5명, 독립 입장 + 반론 1라운드.
- 선택:
  - **#186 구조('얼음 놓기 1 + 산 저수조 게이트 탭 1 = par 2', mid)는 유지하고 수락 기준을 고친다.**
    - **decoy 재정의**: T1('얼음 없이 탭만')은 M4 decoy로 성립하지 않는다. 탭 창에 '너무 이름'이 없어서 정답 해도 즉시 탭이고, 그래서 T1 탭을 고정해도 얼음을 제대로 두면 클리어된다. 따라서 T1은 ablation으로만 증명한다. 주 decoy는 T2(얼음으로 우물 입구를 막음)다. T3(긴 물길 B를 막음)는 후보다. T2는 첫 화면 시선 1순위 자리(꼭지 축과 가장 밝은 산 사이)에 두고 캡처로 확인한다.
    - **탭 검사**: k=1 탭은 6틱 표본(121개)이 아니라 정수 틱 0부터 무수 런 판정 틱까지 전수로 보고, 클리어 0이어야 한다(약 1,250시뮬, 8워커 약 45초). dev 얼음을 고정했을 때 클리어되는 연속 탭 구간이 ≥60틱(1배속 1초)이고 decoy 구간과 30틱 이상 떨어져야 한다. salt 16 표의 기준은 'p95+30'이 아니라 '최댓값+30틱 < 물 도착'이다. k=2 전수는 nightly로 돈다(4워커 약 51분 추정, 25분은 낙관이었다).
    - **복원·추가**: M2 무작위 ≤5%, M3 계획 표본(knower ≥10개) ≤15%. knower 집합은 설계자가 아닌 세션이 쓴다. neighbor ≥70%(얼음 1칸 이웃)는 explore 단계에서 먼저 잰다. 미달이면 물길 A를 세로 2칸 수직갱으로 바꾼다. Gem 유무와 3별 가능 dev 해를 명시한다.
    - **⑥ 힌트**: 1단은 원리만 담고, 2-7 힌트("Strike where the water is late")와 겹치지 않게 쓴다. 2단은 구역만 강조하고, 동작과 정답 칸은 말하지 않는다. 리뷰어가 확인한다.
    - **⑦·③ 블라인드**: 공략 없는 새 세션 대리 3회로 본다.
      - 첫 시도 실패 ≥2회, 그중 첫 수가 함정 ≥1회.
      - 실패 뒤 수를 고친 재시도(`retry_edit`) ≥1회.
      - 8시도·10분 안 클리어 ≥2회, Watch 사용 0.
      - 첫 수 전 "물이 어디로 갈까" 예측에서 'A로 냄비에 간다'가 ≥2회. 물길 A가 '좋은 길'로 읽혀야 재해석이 성립한다.
      - 클리어 뒤 '왜 됐나'에 '늦게 도착·시간' 개념이 ≥2회.
    - 첫 시도 실패율 기대치는 PR에 수치로 적고 블라인드 결과와 대조한다.
    - **판독**: 돌↔벽은 형태 차이가 필수다. 얼음은 밝은 테(지형 층)와 증기 대비 ≥1.5 또는 형태 단서를 갖춘다. 산은 끈적 필터 밖에 둔다(D-1202-07 판독 관문). 390 5초 구분은 돌·벽·얼음·산 4종을 새 reviewer 3명 모두 맞혀야 한다. 썸네일·공유 이미지는 육안으로 확인하고 1줄 적는다.
    - **루프**: T2 decoy를 고정한 런은 1배속 Run부터 실패 판정까지 벽시계 ≤9초여야 하고, 그 함정을 말하는 원인 한 줄이 390 첫 화면에 보여야 한다.
  - **순서**:
    1. #197(#191 설치 잠금) 머지. 2-8의 선행이고, #190(`controller.ts:150-160`)·#187(`client/view.ts`)과 파일이 겹쳐 먼저 머지한다. 나머지는 rebase한다.
    2. 새 S1 카드 #199(#187 최소분)가 2-8 머지 전에 라이브여야 한다.
       - mid·hard는 힌트를 버튼으로 연다(원리 실패 2회·구역 4회).
       - Watch는 2단 힌트를 모두 열고 실패 5회 이상일 때만 연다.
       - 실패 1회에는 원인 한 줄을 보여 준다. 사유에 '산 소멸'·'물길 막힘'을 넣는다.
       - `challenge_fail`에 attemptNo와 첫 수 클러스터를 넣는다.
       - D-1202-03의 '#187은 첫 par≥3 판 전' 조건은 목적('함정이 있는 판에서 힌트가 해답보다 늦게')이 같으므로 2-8에 앞당겨 적용한다.
    3. 2-8 제작(explore·전수)은 #199와 병행한다.
    4. #190(대기 꼬리)도 병행한다. 단 2-8 블라인드 테스트 전에 머지하고, 위 'T2 ≤9초' 기준으로 확인한다.
    5. #187의 나머지(힌트 사다리 일반화·`hint_open`·`watch_open`·`retry_edit` 이벤트·intro 판 정리)는 그 뒤에 한다.
  - **마케팅 출시 브리프**: 허브 D-1202-07을 샌드랩에도 채택한다. 단 대상은 '새 모드·데일리 형식 변경·새 월드 개방(W3 개장 등)'이다. 이 대상의 PR은 확정 브리프를 머지 조건으로 건다.
    - 레벨 하나(2-8 포함)에는 PR 본문에 '출시 메모 5줄'을 필수 칸으로 둔다. 다섯 줄은 후크 한 줄(솔버 증명과 사실 대조), 스포일러 없는 공유 문구, 측정 태그(`?ref=`), 첫 채널 또는 '게시 없음', 못 재는 것('실유저 n≈0, 블라인드로 판정')이다. 이 칸은 '미확정'도 허용하고 머지를 막지 않는다.
    - 정식 브리프는 W2 후반 mid 묶음(2-8 + 다음 1~2판) 또는 W3 개장 때 한 번 쓴다.
    - 외부 게시는 허브 규칙대로 게시물별 오너 승인이다.
- 버린 안:
  - #187 전체를 2-8 앞에 두는 안: 이벤트·일반화까지 기다리면 2-8이 밀린다.
  - #190을 2-8 PR보다 엄격히 먼저 두는 안: 측정 기준(T2 ≤9초)으로 대체했다.
  - T1을 decoy로 두는 안.
  - 6틱 표본 ablation.
  - 레벨마다 허브 전체 양식 브리프를 머지 조건으로 거는 안: 주 2~4판 리듬이 멈춘다. 허브도 리마스터에는 같은 이유로 버렸다.
- 반대 의견 기록:
  - 플레이어 경험은 1라운드에서 #190을 2-8 앞에 두자고 했다. 반론 라운드에서 'T2 판정 ≤9초를 머지 조건으로'를 조건으로 병행에 동의했다.
  - 엔지니어링은 #190을 블라인드 테스트 전에 머지한다는 조건 없이 병행하자는 입장을 유지했다. 표시 가속이 T2 꼬리를 해결하므로 순서를 막을 이유가 없다는 것이다. 다수(퍼즐·아트·플레이어 경험)는 블라인드 측정 오염을 이유로 조건을 붙였다.
  - 아트는 1라운드에서 출시 메모를 머지 조건으로 하자고 했다가 비차단으로 수정했다. 대신 썸네일·공유 이미지 육안 확인 1줄을 수락 기준에 남겼다.
  - 기획의 ⑦ 기대치는 첫 시도 실패 ≥60%, 퍼즐은 ≥80%였다. 수치 대신 블라인드 '3회 중 ≥2회'로 정했다.
- 실행 카드: #186 수락 기준 개정(코멘트), 새 S1 카드 #199, #187·#190 순서 코멘트. 회의 기록: #sandlab 12-02 스탠드업 스레드.

## 2026-12-02 D-1202-09 AdSense 재승인 경로: 장문보다 '처음 보는 화면·얇은 페이지'를 먼저 고치고, 얇은 페이지를 CI로 막으며, 재심사 시점은 날짜가 아니라 조건으로 정한다 (팀 결정 회의 4회차, 오너 위임)
- 맥락: 11-25 2차 반려(1차 9-21과 같은 '가치가 별로 없는 콘텐츠'). 11-16 점검은 '300단어 이상 31개'로 통과 판정을 냈지만 분량만 봤다(#112). 진행자가 12-02 prod sitemap 62개 URL을 직접 재 보았다(`<main>` 단어 수, 5-단어 shingle Jaccard).
  - 300단어 미만(contact·terms 제외)이 8개다: /gallery 133, /learn 263, /play/2-2~2-7 208~229. #112 완료 조건은 ≤3이다.
  - W2 레벨 화면 6개끼리 Jaccard가 0.38~0.51이다(W1은 0.21~0.30). 원인은 구조다. `src/content/level-notes.ts`에는 11판만 있고, 노트가 없으면 절이 숨겨진다. 반면 sitemap은 LEVELS 전체를 싣는다. 그래서 새 판은 출시될 때마다 조용히 얇은 틀 페이지가 된다(2-8도 같다).
  - /daily·/play/*에는 `<main>`이 없고, /daily에는 `<h1>`도 없으며 첫 텍스트가 "Loading today's challenge…"다. 레벨 화면 본문은 SVG·HUD·빈 canvas 뒤 맨 끝의 틀 문장이다. 처음 보는 화면과 learn 장문 4편에 `<img>`·도식이 0이고, /gallery 캡처 12장은 alt가 비어 있다.
  - 고유 learn 장문은 4편이다(목표 ≥10). 광고 로더는 37쪽에 있고 모두 450단어 이상이며 noindex는 0이다.
  - Search Console 색인 수는 팀이 모른다(#117 미완).
  - 공개 정책: AdSense 자격 요건은 "high-quality, original, and attract an audience"(support.google.com/adsense/answer/9724)다. 사이트 미준비 도움말(answer/9061852)에는 재요청 전 대기 기간이 적혀 있지 않다. Google 검색 spam 정책은 순위 조작 목적으로 페이지를 대량 생성하는 것을 'scaled content abuse'로 정의한다.
- 회의: 기획·퍼즐 디자인·아트/UI·UX·플레이어 경험/성장/SEO·엔지니어링(시뮬) 5명이 독립 입장을 낸 뒤 반론 1라운드를 했다.
- 선택:
  - **순서: 장문을 늘리기 전에 처음 보는 화면과 얇은 페이지부터 고친다.** 장문은 주 2편 상한이라 어차피 3주가 걸린다. 얇은 페이지는 1주 안에 끝난다. 둘은 병행하되 얇은 페이지를 먼저 끝낸다.
    1. (1주차, S2) `/daily`·`/play/*`를 포함한 sitemap 전 URL에 `<main>` 1개·`<h1>` 1개를 둔다. /daily는 서버 렌더 h1과 소개 첫 문장을 '로딩' 문구보다 앞에 둔다. 2-2~2-7에 **판별 설계 노트**를 쓴다: 함정 첫 수, 실패가 보이는 자리, 원리, `difficulty.json` 수치 3개(무작위 클리어율·neighbor·par−1 전수 수 등). 기존 노트에 약 150단어를 더하고 서버 렌더 `<main>` 안에 둔다. /gallery 캡처 12장에는 alt와 장면별 1~2문장을, /learn 목록에는 글별 요약을 붙여 둘 다 300단어 이상으로 만든다.
    2. (1주차, S2) **`check:thin` 결정적 검사**: `out/sitemap.xml` URL을 빌드 HTML에 대응시킨다.
       - FAIL: `<main>`이나 `<h1>`이 정확히 1개가 아님, 300단어 미만이 3개 초과(contact·terms 제외), 홈 350단어 미만, 레벨 화면 쌍 Jaccard 0.35 초과.
       - 경고: 0.30 초과(W1 1-6·1-9가 반올림해 0.30이라 상한 0.30이면 CI가 흔들린다).
       - 단위 테스트 '모든 `LEVELS` id에 `LEVEL_NOTES`가 있다'를 둔다. 2-8부터는 노트 없이 머지할 수 없다.
       - verify-ads(광고 허용 쪽만 600글자 기준)는 그대로 두고 옆에 붙인다.
    3. (1~3주차) 고유 learn 장문 6편을 주 2편 이하로 낸다. 편마다 인라인 SVG 도식 ≥2개(생성 이미지 금지)를 넣고, 이 사이트만 쓸 수 있는 주제를 고른다. 우선 후보: 함정 첫 수 설계와 decoy 증명, 2-8 설계기(물길 길이를 시계로), 반응표 15규칙을 실제 판으로 읽기, par−1 전수 탐색 비용. 기존 4편에도 도식을 소급해 넣는다.
    4. (2~3주차) 레벨 17판의 시작 상태 정적 캡처 1장을 노트 절에 넣는다(alt에 목표·재료). 기존 `gen-level-thumbs.mts` 산출물을 재사용하고, 보드 아래에 두며 width·height를 명시하고 lazy로 불러 CLS 0을 지킨다. 재료 14편·공략 17편에서 반복 문단을 줄이고, 페이지마다 실측 관찰(캡처·수치) 1개 이상을 넣는다. 이 기간에는 새 틀 글을 만들지 않는다. 판별 og:image는 1200×630 합성기가 새로 필요해 후순위다.
    5. #117(Search Console 주간 수집)을 재심사 전에 머지한다. 막히면 오너가 20시 보고에 숫자 두 개(색인 수, '크롤링됨-색인 안 됨' 수)를 적어 대신한다.
  - **#112 완료 조건**: 기존 조건(300단어 미만 ≤3, 홈 ≥350, 고유 장문 ≥10)은 유지하고 다음을 더한다: `check:thin` 초록, 전 URL `<main>`·`<h1>` 1개, 처음 보는 5화면(홈·/daily·/play/*·/gallery·/learn)에 alt 있는 이미지 ≥1개.
  - **재심사 시점은 날짜가 아니라 아래 조건이 모두 참일 때다.** 팀이 20시 보고에 '재심사 가능' 판정을 올리고, 버튼은 오너가 한 번 누른다(SHIFT 9장). 장문이 12-21 전후에 끝나면 예측 시점은 2027-01-04 주 무렵이지만, 예측일 뿐 관문이 아니다.
    - [ ] (팀) `check:thin`·verify-ads가 main에서 14일 연속 초록이다.
    - [ ] (팀) 고유 learn 장문 ≥10편이고 각 편에 도식 ≥2개가 있다.
    - [ ] (팀) 마지막 대규모 본문 변경(장문 게시·틀 글 개편) 뒤 ≥14일이 지났다(재크롤 시간).
    - [ ] (팀) 2차 반려일(11-25) 뒤 ≥3주가 지났다.
    - [ ] (오너, Search Console 5분) 색인된 페이지가 sitemap의 ≥80%(지금 기준 ≥50/62)이고, '크롤링됨 - 현재 색인이 생성되지 않음'이 ≤10이며, 그 안에 learn 장문이나 /play/2-x가 없다.
    - [ ] (오너) URL 검사에서 홈, /play/2-5, learn 장문 2편, /daily가 '색인 생성됨'이다.
    - [ ] (오너) AdSense 자동 광고가 꺼져 있다(캔버스 화면 광고 위험, SHIFT 10장).
    - [ ] (팀) `docs/adsense/`에 11-25 반려 기록과 전후 실측표가 있다.
- 버린 안:
  - 날짜를 관문으로 두기(기획 1라운드 '12-28 주', 플레이어 경험 1라운드 '반려 후 6주 = 01-05 이후'): 정책 문서에 대기 기간 근거가 없다. 날짜가 관문이면 조건을 채우고도 기다리거나, 못 채운 채 누르게 된다.
  - 장문 10편부터 채우기: 처음 보는 화면이 '로딩 + 틀 문장'이면 장문 효과가 가려진다.
  - 레벨 출시 정의에 '고유 노트 ≥300단어'를 넣기: 판당 비용이 크다. 노트 존재 테스트 + 페이지 단어 수·Jaccard 검사로 대체한다.
  - 레벨 화면 Jaccard CI 상한 0.30: W1이 경계에 걸려 CI가 흔들린다. 0.30은 경고로만 둔다.
- 반대 의견 기록:
  - 기획은 재심사 체크리스트 목표를 Jaccard ≤0.30으로 두자고 했다. CI 상한 0.35에는 동의했다.
  - 아트는 1라운드에서 색인 기준을 45/62로 냈다가 80%로 통일했다. 장문 도식 ≥2개와 처음 보는 화면 이미지는 아트 안을 따랐다.
  - 플레이어 경험은 '01-05 이후'를 하한으로 두자고 했다가 반론 라운드에서 조건식으로 바꿨다. 예측 시점은 같다.
- 실행 카드: #204(처음 보는 화면 구조 + W2 판별 노트 + gallery·learn 보강), #205(`check:thin` + LEVEL_NOTES 전수 테스트), #112 계획·완료 조건 개정 코멘트, #117 우선순위 코멘트. 회의 기록: #sandlab 12-02 스탠드업 스레드.

## 2026-12-02 D-1202-10 W3보다 W2 mid를 먼저 쌓는다(2-8 + 3~4판). hard는 측정기를 고친 뒤 W3에서 연다. #192는 prepro를 병행하되 엔진 머지는 2-8 뒤에, W3 조합 판은 W2 mid 2판 뒤에 (팀 결정 회의 4회차, 오너 위임)
- 맥락:
  - 17판은 모두 legacy intro이고 hard는 0이다. mid 기준에 근접한 판은 1-3·1-4·2-2 셋뿐이다(`docs/team/specs/2026-12-02-difficulty-tiers.md` 4절). 7일 첫 클리어도 W2는 0이고, 7일 landing은 72, 일 방문자는 2~15다. 지금 W3를 열어도 도달하는 사람이 없다.
  - 2-8은 스키마를 바꾸지 않고 '얼음 놓기 + 산 게이트 탭' par 2로 만든다(D-1202-04). 같은 판에 다른 동사를 섞을 수 있다는 선례도 있다(2-2 drop + line, 1-5 dig + 탭).
  - 엔지니어링이 확인한 제약(진행자가 `rules.ts:49`·`measure.ts:96-103`·`judge.ts:89-94`로 대조했다):
    - **지금 코드로는 hard가 PASS할 수 없다.** `SHORTER_BUDGET=6000`을 k마다 나누므로, par 3 판은 후보가 100개 남짓만 넘어도 k=2가 표본으로 돈다. 새 판의 표본 결과는 `shorter` FAIL이다. 게이트 탭 하나만 있어도 후보가 121개다. D-1202-04의 'par−1 전수는 nightly'는 아직 코드에 없다.
    - #192의 실제 범위는 약 12파일이다(define·input·attempt·replay·candidates·controller·view·overlay·describe·SpillPlayer·bench·explore).
    - `parseReplay`는 verb ≥ `VERBS.length`이면 거부한다. 그래서 캐시된 옛 번들은 새 판의 공유 리플레이를 열지 못한다. 또 `fromReplay`가 kind를 def 배열 순서로 꺼내므로 순서가 바뀌면 다른 재료로 조용히 재생된다.
    - CI `spill:verify` 2-3 job은 이미 25분 제한에 걸린다(12-02 스레드).
- 회의: D-1202-09와 같은 5명, 독립 입장 + 반론 1라운드.
- 선택:
  - **5명 모두 'W2 mid 먼저'다.** 2-8 다음 W2 mid 3~4판(2-9~2-11 + 예비 1)을 주 2판 하한으로 낸다(약 2.5주). W2는 mid로 닫고 W2 안에 hard 피날레를 두지 않는다. 첫 hard는 W3에서 연다.
  - **후보(퍼즐 디자인 스케치, 모두 par 2, 새 규칙 0, explore 실측 전의 가정):**
    - 2-9 'Burning Bridge'(line 판자 + spark): 2-3 판자 바닥 × 2-1 불은 아래에서. decoy는 문 바로 아래 불씨와 위쪽 다리로, 불이 다리를 태운다. 재해석은 '판자 = 다리이자 연료'다. k=1 후보가 line×위치 + drop 위치로 늘어나므로 첫 explore에서 ≤6000을 확인하고, 넘으면 maxLen을 조인다.
    - 2-10 'Hold the Tide'(acid drop + 게이트 탭): 2-6 산은 돌을 먹음 × 1-5 기다렸다 연다. decoy는 즉시 탭이다. 재해석은 '게이트 = 산을 지키는 방패'로, 2-8의 거울이다. 2-8과 연달아 두지 않는다.
    - 2-11 'Ice Floor'(ice drop + dig, 해골 표적): 2-5 얼음 마개 × 1-2 dig 우회. 재해석은 '얼음 = 바닥'이다. **'열원 없이 얼음 위로 물이 흐르는가'가 미확인이다.** 첫 작업은 explore 실측이고, 성립하지 않으면 예비 판(spark + 지도 기름 + 게이트, 또는 도화선 길이를 시계로 쓰는 판)으로 바꾼다.
    - 1-3·1-4·2-2처럼 무작위 클리어율이 이미 ≤5%인 지형을 변주하는 것을 우선한다.
  - **판당 생산 순서(아하 템플릿, D-1202-04·08을 일반화):**
    1. PR을 열 때 템플릿 7칸을 채운다. ⑥ 힌트와 ⑦ 기대 첫 시도 실패율도 비워 두지 않는다.
    2. `spill-explore` 실측을 한다.
    3. `spill:difficulty` mid PASS(par−1 전수, decoy 고정 클리어 0, M2 ≤5%, M3 ≤15%)를 받는다. knower 집합은 설계자가 아닌 세션이 쓴다.
    4. 대리 블라인드 3회를 돌린다. 기준은 3회 중 ≥2회 클리어, ≥1회 첫 수가 함정, Watch 0이다.
    5. 판독(390 5초 재료 구분)은 대리가 아니라 새 reviewer 3명이 판정한다. 대리는 재료를 시뮬 값으로 알기 때문이다.
    6. 판별 설계 노트를 쓴다(D-1202-09의 노트 테스트). 출시 메모 5줄(D-1202-08)을 적는다.
  - **사람 시간(오너):** 필수 사람 블라인드는 **월드 첫 mid(2-8)와 첫 hard만**이다. 나머지 mid는 대리 3회로 출시한다. 오너에게는 주 1회 30분 이하 선택 슬롯으로 그 주 판 2개를 묶어 보내고, 결과는 다음 판 보정에 쓴다. 주 목표는 D-1202-03의 2~4판을 유지하되, 당분간 하한 2판을 기준으로 운영한다. 미달인 주는 '미달 보고'로 낸다. 기준은 낮추지 않는다.
  - **선행 엔지니어링(S3, 판 생산과 병행):**
    - (S, 즉시) CI `spill:verify`를 레벨 묶음 자동 샤딩으로 바꾼다(묶음 ≤15분). 지금 2-8 PR도 막힐 수 있다.
    - (M, 2-8과 병행) `spill:difficulty`에 par−1 전수 모드와 가지치기를 넣는다(흐름 경로에서 먼 놓기를 동치 처리, 탭 묶음). nightly는 레벨별 matrix로 job당 ≤60분이다. **hard 판의 선행 조건**이다. mid의 선행 조건은 아니다.
  - **#192 drop 다종화:**
    - 설계와 2종 drop 픽스처(prepro)는 지금 병행한다. 2-8과 파일이 겹치지 않는 범위에서만 한다.
    - 엔진 머지 조건은 네 가지다: ① CI 샤딩 머지 ② 2-8 머지(controller·view·SpillPlayer 경로 정리) ③ 390 도구바 시안(알약 3개 이상이면 줄바꿈 또는 별도 행, 숨은 가로 스크롤 금지, drop 알약에 보드 팔레트 색 견본, 공통 '✦' 대신) ④ 수락 기준 추가(kind 배열 순서 고정 테스트, 옛 번들이 새 verb를 거부할 때의 안내 문구). 리뷰는 2인이다. 우선순위는 위 두 엔지니어링 카드와 W2 판 생산보다 뒤다.
    - **W3 조합 판(2종 drop)의 착수는 W2 mid 2판(2-8 포함) 출시 뒤로 한다.** 그 판의 출시 조건에는 판독 관문(D-1202-07·08: 얼음↔증기·얼음↔산·돌↔벽 대비 ≥1.5 또는 형태 단서, 390에서 돌·벽·얼음·산 5초 구분을 새 reviewer 3명 전원 정답)을 건다.
  - **측정:** '2-8 출시 2주 안 W2 첫 클리어'와 'challenge_start 대비 W2 도달률'은 주간 지표의 경보 줄로만 둔다(표본이 잡음 수준이라 관문으로 쓰지 않는다).
- 버린 안:
  - #192를 먼저 하고 W3를 연다: 도달하는 사람이 없고, 2-8과 같은 파일을 고친다. hard 측정도 아직 불가능하다.
  - W2 안에 hard 피날레를 둔다: 측정기가 PASS를 낼 수 없고, 기준을 낮추는 것은 D-1202-03이 금지한다.
  - #192 엔진 머지를 블라인드 결과에 묶는다: 사람 시간이 엔진 카드를 막는다. 대신 W3 판 착수를 W2 결과에 묶는다.
  - #192 머지 조건을 판독 관문으로 한다: 엔진이 렌더 3차(#198) 일정에 묶인다. 판독 관문은 그 재료를 쓰는 판의 출시 조건으로 옮긴다.
  - 모든 판에 오너 블라인드 필수(기획 1라운드 '주 2판 중 1판'): 1인 오너를 매주 생산 일정에 묶는다.
- 반대 의견 기록:
  - 기획·플레이어 경험은 #192 엔진 머지 자체를 'W2 mid 2판 출시 + 판독 관문 뒤'로 두자고 했다(예상 12-23 주 이후).
  - 퍼즐·엔지니어링은 'CI 샤딩 + 2-8 머지(+ 전수 측정기)'면 충분하다고 했다.
  - 진행자는 엔진 머지는 후자를 따르고, 전자의 목적('W2가 증명되기 전 W3를 열지 않는다')은 W3 판 착수 조건으로 받았다. 우선순위상 #192는 실제로도 W2 판·엔지니어링 카드 뒤에 온다.
  - 퍼즐 디자인은 #192 머지 조건에 전수 측정기 카드도 넣자고 했다. 측정기는 hard의 선행 조건이지 2종 drop mid의 선행 조건은 아니어서 넣지 않았다.
  - 아트는 1라운드의 '#192 머지 = 판독 관문'을 반론 라운드에서 스스로 철회했다.
- 실행 카드: #206(CI spill:verify 샤딩), #207(spill:difficulty par−1 전수·가지치기·nightly matrix), #208(W2 mid 2-9~2-11 묶음), #192 머지 조건 코멘트. 회의 기록: #sandlab 12-02 스탠드업 스레드.

## 2026-12-02 D-1202-11 보드 렌더 3차 마감: 관문 미달(S3 6)로 멈춤 규칙을 적용한다. #203은 판독 관문분을 담아 머지하되 공유 이미지 축소 회귀가 머지 차단이고, 렌더는 동결한 채 다음 수는 오너 10분 패킷의 답 하나로 고른다 (팀 결정 회의 5회차, 오너 위임)
- 맥락:
  - 3차 채점(#198 22:08 하트비트): 스타일 프레임은 현행풍 A 중앙값 5.8, 혼합형 B 5.2로 A를 택했다. 수정 2회(냄비 입구·사다리꼴 몸통·배지 이동) 뒤 최종 6.2다. #196 앵커 5.2 대비 델타 +1.0으로 델타 관문은 넘었지만 S3(목표)가 6이라 7에 못 미친다. 수정 상한(2회)에도 닿았다. 그래서 D-1202-07의 '미달' 경로다.
  - 진행자와 아트가 캡처를 대조했다(`ev/set2-390-1-3-b-run`·`A3-390-1-3-b-run`·라이브 390 1-3). 바뀐 것은 냄비(밝은 안쪽·테·곡면 몸통)와 돌/벽 줄눈뿐이다. 화면의 60~70%인 배경은 세 장 모두 L*≈15 단색에 가깝고, 바깥 크림 UI(L*≈92)와 붙어 '검은 구멍'으로 읽힌다. 세로 휘도비 1.205는 수치로만 통과했다.
  - 한 화면에 물 문법이 둘이다. 떨어지는 물은 끈적 덩어리이고 고인 물은 셀 계단이다. 산 판독 관문 때문에 고인 물을 필터 밖으로 뺀 대가다.
  - A3 공유 이미지(`A3-share-1-3.png`)는 1080 캔버스에서 보드가 크게 줄어 있다. B와 main은 정상이다. 480×720 합성을 확대하지 않은 회귀로 본다(진행자 육안 확인).
  - 성능은 A3 390 1-3 보드 합성 10.1ms(B 22.0ms)이고, CPU 4배에서 60fps·p95 16.7·long task 0이다.
- 회의: 기획·퍼즐 디자인·아트/UI·플레이어 경험/성장·엔지니어링 5명이 독립 입장을 내고 반론 1라운드를 했다(#sandlab 12-02 스탠드업 스레드). 아트는 라이브 /play/1-3(390)을 직접 캡처했다.
- 선택:
  - **#203은 머지한다(v3 기본, `NEXT_PUBLIC_BOARD_STYLE` 되돌리기 유지).** 아트 점수와 퍼즐 판독 관문을 나눠 본다. 판독 관문분은 2-8 출시 조건이다(D-1202-08: 끈적 필터는 떨어지는 물만, 돌↔벽 형태 차이, 오답 검사 9건 중 main 8 실패). 앵커 대비 +1.0이라 라이브보다 나빠지지도 않는다. 머지는 리뷰 판정대로 한다.
    - **머지 차단:** 공유 이미지 보드 축소 회귀를 고친다. 480×720 합성 확대 한 곳을 고치고, 공유 PNG에서 보드가 차지하는 크기를 main과 비교하는 테스트 1개를 둔다. 이것은 버그 수정이라 수정 상한 2회에 세지 않는다.
    - 3차 머지 뒤 #198을 닫는다.
  - **렌더는 동결한다.** 오너 답 전에는 렌더 카드를 열지 않는다(D-1202-07 유지). 고인 물 1px 하이라이트도 오너 답 뒤로 미룬다.
    - 예외는 2-8 판독 관문 하나다. 2-8 PR 수락 기준에 '390 첫 프레임에서 산 셀 ≥90% 보임', '떨어지는 물과 고인 물이 같은 색·같은 윤곽으로 한 재질로 읽힘'을 넣는다. 이를 맞추는 최소 수정만 그 PR 안에서 허용한다.
  - **오너 10분 패킷(1회, 코드 0):** 순서를 고정한다. 정지 프레임을 먼저 보여 주면 답이 '배경'으로 유도되기 때문이다.
    1. 라이브 vs 3차 A/B: 1-3·2-7, 390 캡처 각 2장(3분).
    2. 질문 2개: "보드에서 가장 거슬리는 것 1순위(배경/물/돌/냄비/전체 스타일/없음)", "물이 한 재질로 보였나(예/아니오)".
    3. 배경만 다른 정지 프레임 3장 중 하나 고르기: 현행 / 생성 텍스처 1장 / 배경 L* 15→28 + 벽 안쪽 AO. 오프라인 합성이다.
    4. 2-2 Fuse 블라인드 5분. 끝나면 "머리를 썼나(1~10)"를 묻는다. D-1202-12의 기준선이다.
  - **답에 따라 렌더 카드는 하나만 연다.**
    - 1순위가 배경이면, 오너가 3번에서 고른 프레임이 다음 렌더 카드의 유일한 범위다. 텍스처를 고르면 D-1202-07 조건(오프라인 256² 명도 표·+5ms·+120KB·런타임 디코드 0)을 그대로 쓴다.
    - 물이거나 2번 질문 답이 '아니오'면 물 문법 통일 카드를 연다(≤반나절, 산·물 경계는 필터 밖 유지).
    - 전체 스타일이면 외부 레퍼런스 3장 중 오너가 고르게 하고, 다음 회의 안건으로 올린다. 코드는 쓰지 않는다.
    - 없음이면 동결을 유지한다.
  - (참고) 관문을 넘었다면: 같은 머지·동결을 하고 패킷은 확인용으로만 쓴다. 이번에는 해당하지 않는다.
  - S1 칸은 렌더 다음으로 #187 최소분(2-8 머지 차단 2건)을 하고, 그다음 #190을 한다(D-1202-12).
- 버린 안:
  - #203 draft 보존(엔지니어링 1라운드): 2-8 판독 관문분이 main에 못 들어가 2-8이 막힌다.
  - 수정 1회 더: 상한을 넘는다. reviewer 편차 ±1.3이 S3 차 1점보다 크다.
  - 생성 텍스처를 지금 A/B한다: 오너 피드백 전 렌더 재오픈이고, 무엇이 효과를 냈는지 다시 가릴 수 없다.
  - 정지 프레임 3장만 보여 준다(질문 생략): 배경으로 답을 유도한다.
- 반대 의견 기록:
  - 아트는 1라운드에서 '넘을 때 고인 물 1px 하이라이트 후속 카드'를 냈다가 미달 확정 뒤 철회했다. 퍼즐은 그 수단을 2-8 PR 안에서만 허용하자고 했고, 진행자가 이를 받았다.
  - 플레이어 경험과 PM은 반론 라운드에서 자유 질문 없이 '정지 프레임 고르기'만 두자고 했다. 아트·퍼즐은 유도 효과를 이유로 '질문 먼저'를 주장했다. 진행자는 질문 2개 → 프레임 순서로 정했다.
  - 엔지니어링은 1라운드에서 델타를 +0.3~0.6으로 추정했다. 실제는 +1.0이었고, 본인이 정정했다.
- 실행 카드: #198·#203 코멘트(머지 조건·동결), 오너 10분 패킷 #211(S1). 회의 기록: #sandlab 12-02 스탠드업 스레드.

## 2026-12-02 D-1202-12 '머리 쓰는 판' 체감: 라이브 mid 0판을 2-8로 깬다. 순서는 #206→#186, S1은 #187 최소분→#190. 2-8은 W2 잠금 밖 'Think' 레인으로 닿게 하고, '머리 썼다'는 오너 블라인드 한 기준으로 판정한다 (팀 결정 회의 5회차, 오너 위임)
- 맥락:
  - 12-02 밤 기준으로 오늘 정한 '머리 쓰는 판'은 라이브에 0판이다. #186(2-8)은 착수 전이고, S3 칸은 #206(CI 샤딩, 19:59 시작)에 있다. #207·#208은 ready 상태이고 코멘트가 0이다.
  - 17판 기준선(`docs/team/specs/2026-12-02-difficulty-tiers.md` 61~79행):
    - par 1 판이 10/17(59%)이고, W2는 7판 중 6판이 par 1이다.
    - 무작위 par수 계획 클리어율(M2)은 중앙값 7.0%다. 30%를 넘는 판이 5개다(1-6 92.3%·1-7 61.1%·1-5 46.4%·1-9 39.2%·1-1/1-2 28%대).
    - mid의 par·M2 기준을 넘는 판은 1-3·1-4·2-2 셋이고, M3·M4는 전 판 미선언이다.
  - 7일 지표(`docs/daily/metrics/2026-12-03.md`): 첫 클리어 41회에 challenge_fail 6건(실패/클리어 ≈0.15)이고, W2 첫 클리어는 0이다.
  - **W2 도달은 구조적으로 0에 가깝다.** W2 해금은 W1 판 수×2★다(`catalog.ts:41-47`). Gem이 없는 판은 클리어하면 2★이므로 사실상 W1 10판을 다 깨야 하는데, 7일간 1-8·1-10을 깬 사람은 0명이다. 잠긴 월드는 첫 판만 맛보기로 열린다(`levelOpen`).
  - 다만 잠금은 목록 UI에만 있다(`LevelList.tsx:54`·`galleryModel.ts:84·94`). `/play/[id]` 라우트와 워커 clear 검증에는 잠금이 없어, 직접 URL로는 지금도 플레이하고 기록할 수 있다(엔지니어링 확인).
- 회의: D-1202-11과 같은 5명, 독립 입장 + 반론 1라운드.
- 선택:
  - **생산 순서:**
    - **S3: #206 → #186(2-8).** 2-8 출시 후보 목표는 12-05다. #207(hard 측정기)은 mid의 선행 조건이 아니므로 2-9 뒤로 둔다(D-1202-10).
    - **#208 explore 탐침 2개를 지금 병행한다.** CI를 쓰지 않고 PR·머지도 없다.
      - ① 2-11 '열원 없이 얼음 위로 물이 흐르는가'. 안 되면 그날 예비 판으로 바꾼다.
      - ② 2-9 k=1 후보 수 ≤6000.
    - 2-8이 블라인드를 기다리는 동안 S3는 #208로 간다. knower 집합은 판마다 설계자가 아닌 세션을 미리 배정한다.
    - **M2 1분 사전 필터:** 후보 판은 `spill:difficulty <id> --as mid`의 M2만 먼저 돌린다. >5%면 그 자리에서 버리고, 통과한 판만 knower·decoys를 쓰고 전체 측정을 한다.
    - **S1: 렌더 머지 → #187 최소분 → #190.** #187 최소분은 2-8 머지 차단 2건이다(Watch를 Hint와 다른 자리·모양·확인 단계로, 1440 사이드바 'Show a hint'가 mid·hard 게이트를 우회하지 않게). #190은 2-8 블라인드 전에 머지한다.
    - 목표: 2-9 12-09 주, 2-10 12-11 주. 주 2판 하한(D-1202-10)이고, 미달인 주는 미달 보고로 낸다.
  - **2-8 도달:**
    - 1단계(코드 0): 2-8 출시 때 홈 NEW·출시 알림을 `/play/2-8` 직접 링크로 건다.
    - 2단계(S카드, 2-8 머지와 같은 주): 레벨 목록에 'NEW · Think' 레인을 둔다.
      - 레인은 2-5 → 2-6 → 2-8 순이다. 얼음·산 레슨 2판을 먼저 거쳐야 함정이 '몰라서 진 것'이 아니라 '아하'가 된다.
      - 레인에 든 판과 tier를 선언한 판만 `levelOpen`에서 20★를 면제한다. 저장·별·리플레이·URL·lh 변경은 0이다(약 40줄, `play.test.tsx` 잠금 단언 갱신).
      - W3 해금 기준이 W2 판 수×2★라 2-8 추가로 +2★가 되는 부작용은 같은 카드에서 정한다(새 판을 넣으면 기준이 오르는 문제).
  - **기존 판:** id·해·정의 파일은 그대로 둔다(D-1202-03).
    - 레벨 선택에 tier 배지를 붙인다: par 1·legacy intro는 'Warm-up', tier 선언 mid 이상은 'Think'.
    - 1-3·1-4·2-2는 M2만 통과했으므로 'Think'로 표기하지 않는다.
    - '3★ 불가' 표기(1-3·1-4·1-8, 표본에서 3★ 해 못 찾음)는 전수 확인 뒤에만 쓴다. 지금은 쓰지 않는다.
  - **'머리 썼다' 판정 — 기준 하나:** 2-8 출시 48시간 안에 오너 블라인드를 한 번 한다(15분 이하, 렌더 패킷과 따로).
    - 필수: Watch 0, 힌트 1단 이하.
    - 아래 4개 중 3개를 충족하면 '머리 썼다'로 판정한다.
      1. 첫 시도가 실패하고 그 첫 수가 T2 함정이다(`challenge_fail` x 클러스터=decoy).
      2. 재시도 전에 수를 고친 기록이 ≥1이다(`retry_edit`. 이벤트가 아직 없으면 세션 기록으로 센다).
      3. 10분·8시도 안에 클리어한다.
      4. 오너가 '머리 썼다(1~10)'에 D-1202-11 패킷의 2-2 기준선보다 높은 점수를 준다.
    - 오너 세션 전에 같은 기준으로 대리 블라인드 3회 결과를 먼저 보고한다(D-1202-10 4단계).
    - 라이브 지표(2-8 실패/클리어 ≥1.5, 첫 클리어 중앙 시도 ≥3)는 주간 경보 줄로만 둔다. 클리어 유저(IP)가 7일 10명이라 관문으로 쓰면 잡음이다.
  - 오너 보고 3줄(기대 관리): ① 렌더 3차는 앵커 대비 +1.0이지만 목표 단서(S3)가 미달이다. 10분 패킷을 부탁한다. ② 머리 쓰는 판은 라이브에 아직 0이고, 첫 판 2-8은 12-05 목표다. ③ 기존 17판은 입문 판으로 남고, 체감 변화는 새 판과 Think 레인으로 온다.
- 버린 안:
  - 표기·권장 경로만 바꾼다(퍼즐·아트·엔지니어링 1라운드): 목록 잠금 때문에 도달이 0이다. 세 사람 모두 반론 라운드에서 철회했다.
  - 데일리 풀에 2-8을 직접 넣는다: 레슨 없이 함정에 들어가고, 하루짜리 노출이다.
  - #206 뒤 #207 먼저(아트 1라운드): mid의 선행 조건이 아니다. 아트가 철회했다.
  - 기존 판의 해나 par를 고쳐 어렵게 만든다: D-1202-03이 금지한다.
  - 라이브 7일 지표를 관문으로 쓴다: 표본이 너무 적다.
- 반대 의견 기록:
  - PM은 4개 조건을 '모두' 충족해야 한다고 했고, 아트는 3조건(첫 시도 실패·Watch 없이 10분·'2-2보다 머리 썼다')을 냈다. 진행자는 퍼즐·PX·엔지니어링의 '필수 2 + 4개 중 3'을 택했다. 첫 판 하나로 너무 엄격하면 조정할 신호가 사라지기 때문이다.
  - 도달 방식은 반론 라운드에서 엇갈렸다. PM은 '데일리·홈 직행'에서 'Think 레인 + 면제'로 옮겼고, PX는 반대로 '직접 링크로 충분, 면제 불필요'로 옮겼다. 엔지니어링은 '직접 링크 먼저, 면제는 다음 S카드'를 냈다. 진행자는 엔지니어링의 2단계 순서에 퍼즐의 레인 구성(2-5→2-6→2-8)을 붙였다.
  - 퍼즐은 데일리·홈 직행이 레슨 없이 함정에 들게 한다며 반대했다. 그래서 1단계 직접 링크는 출시 알림용으로만 쓰고, 상시 진입은 레인으로 한다.
- 실행 카드: #212 'NEW · Think' 레인 + tier 배지(S1). 코멘트: #186(판독 관문 물 문법·산 ≥90%, 판정 기준, 12-05), #187(순서), #208(탐침 2개 즉시·M2 사전 필터), #207(2-9 뒤). 회의 기록: #sandlab 12-02 스탠드업 스레드.

## 2026-12-02 D-1202-13 /play UI·UX 다음 단계: 전면 개편 대신 '3초 안에 할 일'과 '실패 → 이해'를 보드 밖 빈 띠에서 고친다. 고칠 파일은 prod 셸(ui-next)로 바로잡고, 관문은 결정적 DOM·기하 단언으로 둔다 (팀 결정 회의 6회차, 오너 위임)
- 맥락:
  - 오너 피드백 "UI·UX도 뛰어나지 않다". 렌더(보드 안쪽)는 D-1202-11로 동결 중이라 이번 범위는 보드 밖 UI다.
  - 5명이 분석 요청을 차단한 채 라이브 390×844·1366×768에서 각자 직접 플레이했다(12-02 23시). 진행자 첫 캡처 1세트는 차단 없이 돌아 지표에 섞였다(아래 기록).
  - 가장 큰 불편 3가지(5명 순위 합의):
    1. **390 첫 화면에 할 일 문장이 0줄이다.** 1-1 첫 화면 글자는 "World 1 · Room 1 | First Drop | Pot 0/300 | … | Dig | 1x | Run"뿐이다. 목표 문장은 y≈868~902, 동사 설명은 y≈1104로 화면(844) 밖이다. 그런데 보드 액자 아래와 도구바 사이 108~178px이 비어 있다(`spill.css:657-662`). 390에서 동사가 2개 이상이면 라벨이 숨는다(`SpillHud.tsx:216-221`). 2-2·1-5, 그리고 2-8(drop+trigger)도 아이콘만 남는다.
    2. **실패 → 이해가 늦고 흐리다.** 1-3 왼쪽 마개만 판 런은 Run부터 실패 문구까지 16.1~16.8초(par 5.3초)다. 원인 문구는 14px 한 줄이고 1366에서 "reache…"로 잘린다(`spill.css:744`). 원인과 힌트가 같은 화면에 안 뜬다(`SpillPlayer.tsx:613-621` 우선순위, `coach.ts:50-67` setup 전용). 이름이 "Retry"인 버튼이 둘이다. Hint와 Watch는 같은 class로 붙어 있고 1366 Watch는 74×26이다(`SpillHud.tsx:277-291`).
    3. **정답급 문장이 게이트 없이 보인다.** 'Show a hint'와 'If you are stuck'(1-3: "open the plug above it")을 `LevelAside.tsx:26-44` 하나가 1366 사이드바와 390 아래 본문 둘 다에 그린다.
    - 4위: 1366에서 보드가 폭 23%(320px), 양옆 빈칸이 50%다. 보드는 정수 배율이라 다음 배율에 높이 ≥896px가 필요해 키울 수 없다.
  - **엔지니어링 정정:** prod는 `NEXT_PUBLIC_UI=next`(`package.json:8`)다. #187이 근거로 든 `page.tsx:78` `<details>`와 #212의 `LevelList.tsx:54`, `components/spill/{Tray,Hud,GoalDock}.tsx`는 prod에서 그려지지 않는다(`src/ui-next/shell/classic.ts`). 그대로 구현하면 테스트는 초록인데 화면 변화가 0이다. 진행자가 코드로 확인했다.
  - 지표 정정: `first_stroke`는 홈 샌드박스 첫 획이고(`gallery.ts:310-313`), `challenge_start`는 Run 누를 때마다 쌓인다(`SpillPlayer.tsx:335-337`). /play에는 '첫 수' 이벤트가 없다. 1440×900은 크롬 여유가 4px라 데스크톱 크롬이 5px 늘면 보드가 480→320(−33%)이 된다.
- 회의: 기획·퍼즐 디자인·아트/UI·플레이어 경험/성장·엔지니어링 5명, 독립 입장 + 반론 1라운드. 반론 라운드에서 PM·PX·퍼즐·아트 4명이 파일 근거를 prod 경로로 고쳤다.
- 선택:
  - **범위:** 전면 개편을 한 번에 하지 않는다. 보드 액자와 도구바 사이 빈 띠를 '메시지 줄' 슬롯 하나로 만들고, 첫 수 전(목표·동사)과 실패 뒤(원인·다음 행동)가 시간 순으로 이 자리를 나눠 쓴다. 카드는 둘로 나눈다. 검증 대상이 다르고(3초 이해 vs 실패 루프), 실패 줄은 #190이 끝나야 실측되기 때문이다.
    - **#215 '390 첫 화면 메시지 줄'(S1, 1~1.5일):** 첫 수 전 목표 한 문장 + 동사 한 줄. 390 동사 라벨은 숨기지 않고 줄바꿈한다(#192 ③ 흡수). 숨은 가로 스크롤 0. `play_first_move(level, ms_since_land)` 관찰 이벤트 1개.
    - **#216 '실패 줄'(S1, 0.5~1일):** 원인 + 열린 Hint 진입을 한 띠에(게이트 수치 불변), 1366 잘림 0, 동명 Retry 0.
  - **#187 범위 확대:** ① Watch는 Hint와 다른 자리·모양·확인 1탭, 데스크톱도 44px 이상. ② 힌트 게이트는 '1440 사이드바'가 아니라 **모든 뷰포트에서 tier mid 이상 판의 hint와 stuck 둘 다**다. 서버 HTML에는 남긴다(`check:thin`은 HTML 단어 수). intro 판은 지금 그대로 둔다(D-1202-06이 intro 자동 노출을 허용).
  - **보드 크기 불변식 테스트**(390·375×667·1366 = 320/240/320, 1440×900 = 480, 크롬 +5px 오답 검사)는 #187 PR 첫 커밋에 넣어 이후 S1 카드 전부를 지킨다.
  - **S1 순서:** #203(머지됨) → #187 ①② → #190 → **#215** → #212 → #216. #215는 2-8 블라인드 전에 머지한다. 2-8은 390에서 라벨이 숨는 판이라 블라인드가 UI 판독에 오염된다. S1이 밀리면 #212를 블라인드 뒤로 보낸다(블라인드는 직접 링크라 목록과 무관).
  - **1366 빈칸 레일**(보드 옆 목표·힌트 레일)은 #204 머지 뒤 S1 별도 카드로 한다. 그 전에는 레일을 만들지 않는다.
  - **성공 지표:**
    - 관문(매 PR, 결정적 DOM·기하 단언, 4뷰포트 390·375×667·1366·1440): 첫 화면 안 목표 문장과 모든 동사 라벨, 실패 문구 잘림 0, 1-3 오답 런 Run→실패 ≤9초(지금 16.2), 같은 라벨 버튼 0, 44px 미달 버튼 0, 보드 rect 불변, 실행 중 CLS <0.001. 각 카드는 main에서 그 단언이 실패하는지 먼저 확인한다(오답 검사).
    - 보조: 3초 블라인드(처음 보는 세션 5명, 390 1-1·2-2를 3초 보고 '목표와 첫 손동작' 답하기). 기준선을 먼저 잰 뒤 #215 머지 후 1회 측정, 목표 1-1 ≥4/5·2-2 ≥3/5. 미달이면 후속 카드를 연다. 관문은 아니다(표본 5).
    - 경보만: `play_first_move` ÷ `puzzle_land`(세션). 라이브 클리어 유저 7일 10명이라 비율 관문은 쓰지 않는다(D-1202-06·12).
    - 2-8 블라인드 기록지에 '목표 오독(첫 30초 안에 목표를 말 못 함)'과 UI 커밋 해시를 남긴다. 오독이 나오면 UI 탓으로 따로 표기한다.
  - **AdSense #204·#205와의 경계:**
    - S1: `ui-next/spill/SpillHud.tsx`(:259-292 메시지 줄)·`spill.css`·`coach.ts`·`client/view.ts`·`controller.ts`·`SpillPlayer.tsx`, 그리고 `LevelAside.tsx`의 hint·stuck 게이트(#187 ②).
    - S2(#204): `level-notes.ts` 데이터, `<main>`/`<h1>` 래퍼(`SpillHud.tsx:229/235`), LevelAside 나머지 본문.
    - 순서: #187 ② 먼저 → #204 rebase. 2-2~2-7 판별 노트는 펼친 채로 두되, tier mid 이상 판(2-8부터)의 '함정 첫 수·정답 위치' 문장은 #187 ② 게이트 안에 둔다. #205는 영향이 없다.
- 버린 안:
  - 전면 개편 시안부터(1차 예상 반론): 측정 관문 없이 넓게 바꾸면 렌더 혹평처럼 '아직 별로'에서 멈춘다. 1440 여유 4px라 보드 축소 위험도 크다.
  - 실패 줄과 첫 화면 줄을 한 카드로(퍼즐·엔지니어링): rebase 1회를 아끼는 대신 검증 시점이 달라 한 PR이 #190을 기다린다. 슬롯을 #215가 만들고 #216이 그 위에 얹는 순차로 겹침을 없앤다.
  - '0. 정리' 별도 0.5일 카드(아트): 1명 순차 칸을 통째로 민다. 경로 정정은 이슈 본문(코드 0)이고, 불변식 테스트는 #187 첫 커밋으로 A보다 먼저 들어가 같은 효과를 낸다.
  - 1366 레일을 지금(아트 1라운드): LevelAside·`<main>`과 #204가 정면 충돌한다. 아트가 반론 라운드에서 철회했다.
  - `first_stroke/challenge_start` 비율: 다른 페이지·다른 단위를 나눈 값이다.
- 반대 의견 기록:
  - 순서: PM은 #215를 #212 뒤에 두자고 했다(UI는 2-2 기준선과 같은 조건이라 통제 변수, #212 없으면 도달 0). 퍼즐·아트·엔지니어링은 블라인드 전 머지를, PX는 조건부(오독 시 당김)를 냈다. 진행자는 '#215 블라인드 전, 밀리면 #212를 뒤로'를 택했다. 2-8이 동사 2개라 390 블라인드가 아이콘만 보고 하는 판정이 되기 때문이다.
  - 카드 수: 퍼즐·엔지니어링은 한 카드, PM·PX·아트는 두 카드였다.
  - 불변식 테스트 위치: 아트는 별도 카드, PM·엔지니어링은 #215, 퍼즐·PX는 #187이었다.
  - intro 판 stuck 절: PM·퍼즐·엔지니어링은 그대로, PX는 접기, 아트는 '원리만 두고 정답급 문장은 실패 2회 뒤'를 냈다. 이번엔 그대로 두고, #216 머지 뒤 intro 실패 화면 실측으로 다시 본다.
- 기록: 진행자 라이브 캡처 1세트(12-02 23:00 KST 전후, 390·1366 두 컨텍스트, 1-1 클리어 2·1-3 실패 6·2-2·2-7 진입)가 분석 요청 차단 없이 돌아 AE·방문 집계에 섞였다. 12-03 지표를 읽을 때 이 만큼을 빼고 본다. 이후 회의 캡처는 차단 줄을 필수로 한다.
- 실행 카드: #215(첫 화면 메시지 줄)·#216(실패 줄), 둘 다 S1 `ready`. 코멘트: #187(prod 경로·범위 확대·불변식 테스트), #212(prod 경로 `galleryModel.ts`·순서), #192(조건 ③ 이관), #190(기준선 16.2초), #204(파일·내용 경계, #187 뒤 rebase), #186(블라인드 기록지). 회의 기록: #sandlab 12-02 스탠드업 스레드.
## 2026-12-03 D-1203-01 '2단계 추론' 판: 두 번째 조건은 탭 타이밍이 아니라 결정적인 물길·부피에 건다. 1순위는 '얼음 하나, 임무 둘'. 12-05는 출시일이 아니라 판정일 (팀 결정 회의 12-03 1회차, 오너 위임)
- 맥락:
  - 2-8 재설계 1(PR #218)은 기계 관문을 모두 통과했다(M2 0%, M3 6.7%, decoy 0, salt 16 '뚫림 최댓값+30 < 물 도착' 373<398). 그러나 텍스트 대리 3명 중 2명이 첫 시도에 클리어했다(기준 ≤1/3). 재설계 2(물웅덩이)는 salt 5~6/16이라 채택하지 않았다. 오너 피드백은 "너무 쉽고 머리 안 씀"이고, 12-03 지시는 "막혀도 계속 시도, 기준 유지"다.
  - 회의 중 실측(단일 시뮬, 리포 수정 0. 프로브는 회의 scratchpad `mtg7-sand/probes/`):
    - **분산의 출처(엔지니어링):** dev 해 16 salt에서 물이 우물에 닿는 틱은 396~402(폭 6), 산이 마개를 뚫는 틱은 270~375(폭 105)다. 흐름은 거의 결정적이고, 분산은 확률 반응(산+돌 5%×소모 25%, 산+물 20%)에서 온다. 꼭지 방출 종료는 t%n 카운터라 폭 0이다.
    - **물웅덩이가 흔들린 이유(엔지니어링):** 시계를 무압력 배수 '꼬리'에서 읽었다(t120 잔여 3~7칸). 그 몇 칸이 margolus 50% 교환(`step.ts:69,80-101`)과 확률 반응을 경계에서 결정했다. t180에는 위에서 물이 다시 들어왔다.
    - **산에 건 양쪽 탭 창(퍼즐):** 냄비 바닥 돌 + 해골 변형으로 '이른 탭도 실패'를 만들었다. 결과는 창 37틱(< `verify.ts:19` WINDOW_MIN_TICKS 42), salt 16 탭 144 클리어 5/16, 뚫림 383~469였다.
    - **헹굼 줄기 s2(엔지니어링·퍼즐 각각):** 유한 꼭지 s2의 방출 종료는 폭 0이었다. 그러나 우물 갱이 마르는 틱은 169~202(꼬리 33틱+)였다. 마개 높이에 낸 배수구로 산도 빠져나가 모든 탭에서 0/16 클리어였다. 퍼즐 변형에서는 탭 240에도 실패했고, 탭 0에서는 산 96칸 중 31칸이 배수구로 샜다. 물과 산은 둘 다 밀도 3 액체(`materials.ts:41,43`)라 같은 '가장 낮은 문'을 쓴다.
    - **'자리가 하나로 읽힌다'의 진짜 원인(아트):** 이 지도의 통로 6곳이 모두 2칸 폭이다(`rain-check.ts:20-29`). 그래서 '딱 맞음'은 어디서나 성립한다. A가 하나로 읽히는 이유는 2-5 교훈 '가장 낮은 문을 막아라'가 정답을 문자 그대로 가리키기 때문이다. 주 함정 T2(우물 입구 막기)는 목표 '물을 냄비로'와 정면으로 모순되어, 생각하는 플레이어는 바로 버린다(퍼즐).
    - **`gateWindows`는 잠금이 아니다:** 탭 검사에 창 확인이 없다(`input.ts:187-192`). 화면은 흐림·펄스로 '아직'을 알려 준다(`overlay.ts:157-161`). 그래서 추론이 아니라 지시가 된다.
    - **실패 루프(PX, main #187·#190 머지 뒤 컨트롤러로 실측):** T2 '얼음만·탭 없음'은 실패까지 1배속 10.0초다. 닫힌 게이트가 남아 있으면 #190 가속이 꺼지기 때문이다(`controller.ts:301-303`). 이때 원인 문장은 "Everything settled · open the gate sooner"(`view.test.ts:31`)라, 함정 대신 탭을 탓하게 만든다. T1·T3·늦은 탭은 모두 같은 문장 "The acid vanished…"를 받는다. dev 해에서는 진전 정의가 목표 채움만 세서(`controller.ts:324`) 핵심 경주(뚫림 373 vs 물 398)가 4배 표시로 지나간다.
    - **판독(아트):** 돌 마개↔벽 휘도비는 썸네일 경로 1.055, 실행 경로 1.02다. 실행 화면에는 결 단서가 있다(벽 약 5셀 큰 돌 vs 마개 1셀 잔자갈). 390에서 1셀은 약 2.2 CSS px라 결이 남는지는 캡처로 확인해야 한다. 끈적 필터(σ0.85셀·문턱 약 0.39, `SpillPlayer.tsx:643-644`) 아래에서 1셀 물방울은 사라진다(추정).
- 회의: 기획·퍼즐 디자인·아트/UI·플레이어 경험/성장·엔지니어링 5명이 독립 입장을 내고 반론 1라운드를 했다(12-03 #sandlab 스탠드업 스레드). 반론 라운드에서 엔지니어링·PX·PM·아트가 1순위를 s2에서 공간 조건으로 옮겼다. 퍼즐은 '탭 창은 원리상 불안정'이라는 일반 명제를 철회했다.
- 선택:
  - **원칙:** 두 번째 조건은 결정적인 양에 건다. 결정적인 양은 물길 순서('가장 낮은 문'), 정지 부피, 꼭지 total/rate, 게이트 시각이다. 산 분산(105틱)은 창의 경계가 아니라 여유분으로만 쓴다. 확률 반응은 포화(대량 접촉)나 무접촉에서만 쓰고, 50% 근처 경계에는 두지 않는다. 탭 0이 정답이어도 된다. 다만 탭 창을 조건으로 쓰려면 16 salt 교집합 창 ≥60틱을 실측으로 보여야 한다(명목 창 약 200틱 필요 추정).
  - **후보 우선순위(재설계 3의 선택지. 설계 세부는 작업 에이전트가 정한다):**
    1. **'얼음 하나, 임무 둘'(퍼즐 P1):** 첫 직관 자리 A(가장 낮은 문)는 미끼다. A를 막으면 저수지가 넘치고, 넘친 물은 우물보다 낮은 해골(bad) 옆문을 먼저 지나 그 자리에서 실패한다. 정답은 A 물길과 해골 문이 공유하는 구간을 봉인하는 자리 하나다. 넘친 물이 해골을 지나쳐 늦게 우물로 간다. 강제하는 추론은 두 단계다. ① 물을 늦춘다. ② 늦춘 물이 가장 낮은 문 규칙으로 어디로 가는지 따라간다. 실패 원인 문장이 bad로 따로 갈린다.
    2. **'산도 가장 낮은 문으로 간다'(퍼즐 P2·PM 2순위):** 산 저수조 문 밑에 마개보다 낮은 막다른 흙 구덩이를 둔다(실측에서 산 31/96이 배수구로 샜다). 정답은 얼음으로 산의 문을 막는 것이다. 첫 직관은 '물 구멍을 막는다'이고, 그러면 산이 구덩이로 빠져 stalled된다. 물 쪽은 지도 구조로 충분히 늦게 만든다.
    3. **빠듯한 total 예산 + 미끼 분지(엔지니어링 2순위·PX '경주 두 개' 병합):** 직관 자리의 얼음은 물을 옆 분지로 돌린다. 판정은 정지 부피로 정해진다.
    - 1~3은 겹쳐 쓸 수 있다. 예를 들어 1에 '구멍 3타일 이상 + 얼음 스로틀'(퍼즐 P3·엔지니어링 3순위)을 더해 소켓 신호를 지울 수 있다.
  - **재설계 3 검증 기준(기존 mid 관문에 더한다. 낮추는 항목 0):**
    - 결정적 양(물 도착, 최종 부피, bad 도달 여부)이 16 salt에서 폭 ≤10틱 또는 ≤2%다.
    - 산이 걸린 경주는 16 salt에서 '뚫림 최댓값+30 < 물 도착 최솟값'이다.
    - 첫 직관 수(A 봉인, 물 구멍 봉인, 탭 0 중 해당하는 것)는 16/16 실패다.
    - 탭은 정수 틱 전수로 본다. 정답 얼음을 고정했을 때 16 salt 교집합 창 ≥60틱이고, decoy 구간과 ≥30틱 떨어져야 한다.
    - **decoy는 '탭 없음'과 '탭 0' 두 변형을 모두 등록한다.** 둘 다 1배속 Run→실패 판정이 ≤540틱(9초)이다. 레벨에서 고르는 방법은 두 가지다. (a) 미끼 물길이 bad에 닿아 즉시 실패하게 한다. (b) s1 total을 줄여 정지 판정을 앞당긴다.
    - 실패 유형마다 화면 원인 문장이 달라야 한다(bad / 산 소멸 / 마름 / 정지). 대리 블라인드 '원인 일치'(D-1203-02)로 확인한다.
    - M2 ≤5%(1분 사전 필터 먼저), M3 ≤15%(새 세션 knower ≥10), neighbor ≥70%, ablation, 3★ 가능 dev 해.
    - 판독(새 reviewer 3명 전원, 390 5초): 돌·벽·얼음·산·게이트·해골. 돌 마개는 결 단서가 390 캡처에서 남는지 확인한다. 남지 않으면 레벨 쪽에서 마개 옆을 빈칸으로 둘러 형태를 보이게 한다(렌더 동결 D-1202-11 유지). 해골은 첫 프레임에서 미끼 소켓보다 작고 덜 밝아야 하고, 넘친 물이 그 문에 닿는 경로가 지도에 보이는 빈 통로여야 한다. 새로 쓰는 물줄기는 끊김 없이 2셀 폭 이상이어야 한다.
    - 측정 예산은 후보당 시뮬 약 1,500회(8워커 2분 안쪽)다. `spill:difficulty` 전체는 최종 1회만 돈다.
  - **타임박스:** 설계 탐침은 12-04 14시까지, 기계 관문 PASS 후보는 12-04 23시까지 낸다. 캡처 하네스(#222)는 병행한다.
  - **12-05는 '판정일'이다.** (a) 기계 관문 PASS 후보와 캡처 대리 결과를 내거나, (b) 미달 보고를 낸다. 출시는 캡처 대리 PASS 뒤다(추정 12-06~07). 23시에 PASS 후보가 0이면 미달 보고를 내고, 다음 설계는 W3 '불→얼음' 도입 판과 묶어 다시 정한다. **재설계 1은 어느 경우에도 출시하지 않는다.**
  - **S1 몫(블라인드 비차단, 기록 대상):**
    - ① 원인 문장 우선순위: 이미 다른 이유로 졌는데 닫힌 게이트 때문에 "open the gate sooner"가 먼저 나온다 → #216.
    - ② #190 진전 정의에 핵심 경주가 빠져 4배로 넘어간다 → #190 후속(컨트롤러 표시 배속이라 렌더 동결과 무관).
    - 둘 다 블라인드 시작을 막지 않는다. 대리 기록지의 '원인 일치' 칸으로 영향을 잰다. ①때문에 원인 일치(D-1203-02 관문)가 미달하면 ①의 수정이 2-8 출시 전 항목이 된다.
- 버린 안:
  - 헹굼 줄기 s2(엔지니어링·PM·아트 1라운드 1순위): 실측 0/16. 배수구가 산의 가장 낮은 문이 되고, '다 빠짐'이 꼬리로 읽힌다.
  - 산에 건 양쪽 탭 창(PX 1라운드 1순위): 창 37틱, 5/16.
  - `gateWindows` 지연: 잠금이 아니라 지시다(원칙 1 위반).
  - 물웅덩이 시계(재설계 2), 얼음 녹기 10%(열원 미교육, D-1202-04), 게이트 2개(par 3, W2 후속 판 후보로 남김).
  - 텍스트 대리 결과로 재설계 1을 다시 재서 통과시키기: 쉬운 원인이 구조(한 단계 추론)라서다.
- 반대 의견 기록:
  - PX는 '탭 0이 정답이어도 된다'에 반대한다. 탭이 결정이 아니면 par 2 중 한 수가 기계적이고, D-1202-08 '왜 됐나에 시간 개념 ≥2'가 빌 수 있다는 이유다. 진행자는 시간 개념이 저수지 시계(얼음 = 시계 재해석)에서 이미 나온다고 보고, 해당 블라인드 칸을 그대로 판정에 남겨 확인하기로 했다.
  - 퍼즐은 1라운드에서 '탭 고민은 원리상 불가'를 냈다가 반론 라운드에서 '이른 경계를 결정적 양에 걸면 가능'으로 수정했다. 엔지니어링은 s2 실측 뒤 탭 창 자체를 두 번째 조건에서 폐기하자고 했다. 진행자는 금지하지 않고 '16 salt 교집합 ≥60틱 실측' 조건부로 열어 두었다.
  - PM의 1라운드 '12-04 23시 출시까지'는 하네스·판독·원인 문장 의존 때문에 본인이 '판정일'로 수정했다.
- 실행: #186·#218 코멘트(선택지·우선순위·검증 기준. 작업 지시는 중복하지 않는다), #216·#190 코멘트(S1 몫). 회의 기록: #sandlab 12-03 스탠드업 스레드.

## 2026-12-03 D-1203-02 블라인드 표준: 출시 판정용 대리는 '화면 캡처 대리 3명'으로 바꾼다. 텍스트 좌표 대리는 M3 knower 작성에만 쓴다. 캡처 대리 PASS는 오너 블라인드의 필요조건이고, 최종 판정은 오너다 (팀 결정 회의 12-03 1회차, 오너 위임)
- 맥락: 텍스트 좌표 대리는 사람이 못 세는 폭·위치를 받아 쉬워진다(얼음 2×2 = 구멍 폭, PR #218 원인 2). 반대로 증기를 `~` 한 글자로 받아 오독하기도 한다(대리 C). 편향이 양쪽으로 생기고, 판독 관문(D-1202-07·08·13)은 화면을 봐야만 잴 수 있다. 오너는 화면으로 플레이한다. 리포에는 캡처 선례가 있다. `scripts/qa/spill-luma.mts:61`(`serve(out,0,{api:'none'})`, DPR 2·390/1440), `scripts/qa/play.cjs`(390 포인터 재생)이고 `next.config.ts` `output:'export'`다. playwright 의존성은 없다. 시뮬은 `evaluate(level, actions, salt)`로 결정적이다.
- 회의: D-1203-01과 같은 5명. 5명 모두 '캡처 대리로 교체, 오너가 최종'이었다. 쟁점은 아래 네 가지였고 반론 라운드에서 수렴했다.
- 선택:
  - **하네스(#222, S3, 0.5~1일):** 고정 커밋 정적 빌드, `/api/**` abort, 390×844 DPR 2 본판(1440은 판독 점검 1장), `page.clock`으로 틱 고정. 프레임은 a-plan / a-ready / b-run(30틱 간격) / c-result(원인 한 줄 포함). 대리 입력은 스크린숏 픽셀(설치)과 '지금'(탭 = 그 프레임 틱 +15틱)뿐이다. 하네스가 타일·틱으로 바꾸고, 같은 수를 `evaluate`로 다시 돌려 화면 결과와 일치하는지 확인한다.
  - **대리 지시문 요지:**
    - 새 세션이다. 리포·PR·DECISIONS·레벨 소스·이전 대리 결과에 접근하지 않는다.
    - Think 레인 순서대로 2-5·2-6을 같은 하네스로 먼저 플레이한다. 규칙 요약문은 주지 않고, 게임 화면에 보이는 글자만 준다.
    - 첫 수 전에 (a) "목표는?" (b) "물이 어디로 갈까?" (c) 첫 수와 이유를 답한다.
    - 실패할 때마다 "왜 졌나, 다음에 무엇을 바꾸나"를 말한다. 클리어 뒤에는 "왜 됐나"를 말한다.
    - 힌트·Watch는 UI 버튼이 열렸을 때 대리가 스스로 요청한 경우에만 준다.
    - 주지 않는 것: 타일 좌표·격자·ASCII 지도·legend·시뮬 값(rate·total·틱·par 초)·dev·knower·decoys, '함정'·'타이밍' 같은 단어.
  - **기록 양식 칸:**
    - 메타: 대리 세션 id(설계자 아님), 지시문 버전, main UI 커밋·레벨 커밋·lh·렌더 버전, 뷰포트·DPR, /api 차단 건수.
    - 첫 수 전: 목표 오독(Y/N, 첫 응답 원문), 예측 원문('A로 냄비' Y/N), 판독 5초(돌·벽·얼음·산·게이트·해골·꼭지·냄비 정오).
    - 시도별: 픽셀 입력→타일·틱, 첫 수 클러스터(decoy 이름 / dev / 기타), 결과·끝 틱·1배속 벽시계, 화면 원인 한 줄 원문, 대리가 말한 원인 원문, 원인 일치 Y/N, retry_edit Y/N, 힌트 단계, Watch, 실패 분류(함정 / 판독 오류 / 조작 오류 / 하네스 불일치).
    - 끝: 누적 시도, '왜 됐나' 원문(시간 개념 Y/N).
    - '머리 썼다(1~10)'와 10분 기준은 오너 세션에서만 채운다.
  - **판정 기준(대리 3명. D-1202-08 기준은 그대로 두고 1개를 더한다):**
    - 기존 기준: 첫 시도 실패 ≥2/3(첫 시도 클리어 ≤1/3)이고 그중 첫 수가 함정 ≥1, retry_edit ≥1, 8시도 안 클리어 ≥2, Watch 0, 'A로 냄비' 예측 ≥2, '시간' 개념 ≥2.
    - **추가: 원인 일치 ≥2/3**(실패 시도 기준). 템플릿 ②('실패 원인이 그 자리에서 보임')의 직접 증거다.
    - 시도 한도는 세션당 8회다(D-1202-08. 줄이면 '반드시 깬다' 관문이 바뀐다). 10분 기준은 오너에게만 적용한다.
    - **판독 오류:** 목표 오독이나 재료 혼동으로 진 시도는 첫 시도 실패로 세지 않는다. 그 세션은 무효로 하고 새 세션으로 다시 돌린다. **같은 혼동이 2세션 이상에서 나오면 판독 FAIL**이다. 그때는 블라인드를 멈추고 판독부터 고친다(오독이 UI 탓이면 #215·#216을 앞당긴다).
    - 하네스 불일치(evaluate ≠ 화면)인 시도는 재실행한다.
  - **보정:** 하네스 버전마다 2-5 캡처 대리 1회를 돌린다. intro 판을 첫 시도에 못 깨면 하네스가 과하게 어렵다고 보고 보고서에 적는다. 재설계 1을 캡처 대리로 다시 재는 것은 보정 데이터로만 쓰고 출시 근거로 쓰지 않는다.
  - **오너 블라인드(D-1202-12)와의 관계:**
    - 캡처 대리 3회 PASS가 오너 세션을 여는 필요조건이다. 대리 FAIL이면 오너 시간을 쓰지 않고 재설계한다.
    - 최종 판정은 D-1202-12 그대로다. 출시 48시간 안, 15분 이하, 필수 2(Watch 0·힌트 1단 이하) + 4개 중 3개.
    - 대리 PASS인데 오너 FAIL이면 오너가 이긴다. 기록지의 클러스터·원인 일치로 레벨 탓·UI 탓·하네스 탓을 나눈다. 라이브 2-8은 고치지 않고(D-1202-03), 다음 판과 대리 지시문 보정에 반영한다. 보정 내용은 DECISIONS에 기록한다.
    - 오너에게 캡처 프레임을 미리 보여 주지 않는다.
  - **적용 범위:** 2-8부터 모든 새 mid·hard 판의 'D-1202-10 4단계 대리 블라인드'를 이 표준으로 바꾼다. 텍스트 좌표 대리는 M3 knower 계획 표본 작성에만 쓴다.
- 버린 안:
  - 텍스트 대리 유지 또는 하한 필터(퍼즐 1라운드): 편향이 양쪽이라 신호가 아니다. 퍼즐이 반론 라운드에서 철회했다.
  - 시도 한도 3회(엔지니어링 1라운드): D-1202-08 관문을 바꾼다. 엔지니어링이 철회했고, 3은 세션 수로 남았다.
  - 판독 오류 1명이면 블라인드 전체 무효(아트 1라운드): 재실행 비용이 크다. 세션만 무효로 하고, 2세션 이상이면 FAIL로 정했다.
  - 사람 블라인드만(대리 없음): 실유저 n≈0이고 오너 세션은 판당 1회뿐이다.
- 반대 의견 기록:
  - PX는 '원인 일치'를 관문이 아니라 보조 지표로 두자고 했다. 원인 문장은 S1 코드라 레벨 판정을 막으면 안 된다는 이유다. 4명(PM·퍼즐·아트·엔지니어링)이 관문을 지지했다. 진행자는 관문으로 하되, 불일치 원인이 원인 문장 코드(#216)면 그 수정이 2-8 블라인드 전 항목이 된다고 명시했다(D-1202-08 '그 함정을 말하는 원인 한 줄'과 같은 요구다).
  - 아트는 대리가 프레임 사이에 더 오래 생각해 사람보다 쉬워진다고 지적했다. 그래서 대리 PASS는 하한 관문이고 실시간 압박은 오너 세션이 본다.
- 실행 카드: #222(캡처 대리 하네스, S3 `ready`, 2-8 대리 블라인드 선행). 코멘트: #186·#218(블라인드 표준), #208(2-9~ 적용). 회의 기록: #sandlab 12-03 스탠드업 스레드.

## 2026-12-03 D-1203-03 /play 메시지 줄(#215·#216) 구체 설계: 띠 높이별 단계(최대 2줄)·종이 판, 1줄은 사실·2줄은 관찰 지시, 원인 분류는 2-8 원인 일치에 필요한 만큼만 넓힌다 (팀 결정 회의 12-03 2회차, 오너 위임)
- 맥락(라이브 실측 12-03 08:45~09:30 KST, 모두 `/api/**` 차단 — 진행자 36건·엔지니어링 12건·아트·PX 38건, 390×844 DPR2·1366×768 외):
  - #219·#220 머지 뒤 라이브: 1-3 왼쪽 마개만 → Run부터 실패 문구까지 **8.36~8.48초**(이전 16.2초, D-1202-13 관문 ≤9초 충족). 2-7 무수 Run 3.3초.
  - **빈 띠는 뷰포트마다 다르다**(엔지니어링·아트 각각 실측): 390 108 / 375×667 51 / 360×640 24 / 1280×720 64 / 1366 112 / **1440×900 4px**. 띠는 `vh − chrome.top − cssH − chrome.bottom`이고(`chrome.ts:44-49`, `layout.ts:62`), `.sl-sp-tray`(flex-end, `spill.css:661-667`)의 남는 공간이라 그 안에 둔 요소는 크롬 예산을 바꾸지 않는다. 띠를 넘기면 1440 보드가 480→320이 된다(D-1202-13).
  - 첫 화면: 390 1-1 보이는 글자에 목표·동사 문장 0(메시지 `""`). 1-5·2-2 동사 라벨은 aria에만 있다. 1366은 사이드바에 목표·How to play가 있다.
  - 실패: "Almost no water reached Pot 2"(증상만, 다음 행동 없음). `.sl-sp-msg-t` 13px·line-height 14(`spill.css:720-751`). 390 sh15/ch14(1px 잘림), **1366 폭 157px·sh29/ch14 잘림**(한 줄 clamp, 진행 꼬리표와 한 행). 실패 상태 Hint 버튼 0(`SpillPlayer.tsx:621` `message===hintText`일 때만, `coach.ts` setup 전용). Retry 뒤 원인이 사라지고 intro 힌트 "One stream per pot."으로 바뀐다. 버튼 "Retry (hold to clear all)" + "Retry".
  - 화면 냄비에는 번호가 없어 "Pot 2"가 어느 냄비인지 3초 안에 알 수 없다(PX). 보드 렌더는 동결(D-1202-11)이라 보드 안에 번호를 그릴 수 없다.
  - 대비(아트, 캡처 픽셀): 메시지 배경 모래언덕 #dbbd7f 위 `--sl-ink-2` **4.30:1**, 실패 아이콘 `--sl-warn` **2.84:1**. 종이 판 #f4eddd 위에서는 6.67 / 4.40.
  - 1366 도구바가 넘친다: scrollWidth 414(1-1)·478(2-2) / clientWidth 360. 데스크톱 Hint 높이 26px(`spill.css:773-776`).
  - 원인 관찰자는 이미 있다: `client/cause.ts`(#199) 9종(bad·crate·gates·timeout·acid·spark·dry·short·other), `CAUSE_CODES`는 `challenge_fail.k`로 계측 중이고 '새 원인은 끝에 붙인다'(`cause.ts:20`). 시뮬 FailReason은 5종(`play/failure.ts:6`). 우선순위가 gates를 acid·dry보다 먼저 본다(`cause.ts:69`) → 2-8 T2에서 "open the gate sooner"(D-1203-01 S1 몫 ①). acid는 한 문장이라 2-8 T1·T3·늦은 탭이 구분되지 않는다(`cause.ts:73`).
  - 보드 크기 불변식은 예산 쪽만 CI에서 돈다(`boardSize.test.ts`, vitest). DOM 단언(`scripts/qa/board-size-e2e.mjs`)은 ci.yml에 없다 — D-1202-13의 '매 PR 관문' 중 DOM 부분은 지금 수동이다.
- 회의: 기획·퍼즐 디자인·아트/UI·플레이어 경험/성장·엔지니어링 5명 독립 입장 + 반론 1라운드(#sandlab 12-03 스탠드업 스레드). 반론 라운드에서 PM·퍼즐·PX가 '48px 고정'을 철회했고(1440 4px), 엔지니어링·아트가 행동형 다음 문장을 철회했다.
- 선택:
  - **배치·높이(5명 수렴):** 띠 높이로 줄 수를 결정적으로 고르는 순수 함수(`bandOf`, `chrome.ts`, `chromeOf`는 불변)를 둔다. **최대 2줄**이다.
    - 띠 ≥50: 2줄 판 48px(L1 15px/20 굵게, L2 14px/20, 위아래 4). 390·1366·1280·375×667(51, 3px 남음).
    - 띠 22~49: 1줄 판 24px(L1만 14px/18). 360×640.
    - 띠 <22: inline. L1은 기존 24px 진행 줄 안(1440 폭 480 판), L2와 Hint는 사이드바 맨 위. 1440×900.
    - 판은 진행 줄 바로 위(아래 정렬), 폭 = 액자 폭(frameW). 메시지를 진행 꼬리표와 한 행에 두지 않는다(1366 157px 문제 제거).
    - 판 높이는 한 뷰포트 안에서 상태가 바뀌어도 같다. 비면 `visibility:hidden`(display:none 금지). 줄 수가 넘치는 문장은 문장 쪽을 줄인다.
    - **종이 판**(진행 꼬리표 `--sp-plate`와 같은 언어, `spill.css:704-711`)을 깐다. 언덕 위 직접 배치 금지.
  - **문구 원칙:**
    - 첫 수 전: L1 목표(`describe.ts` goalText, 동사로 시작하는 한 문장), L2 동사 사용법(verbText). 새 문장을 손으로 쓰지 않는다(출처 하나 → 판마다 정답 누설 위험 0).
    - 실패: **L1은 보드에서 눈으로 확인할 수 있는 사실, L2는 고정 관찰 지시("Watch …")**. L2는 원인별 고정 문구이고 판 고유 단어·좌표·재료·방향을 쓰지 않는다. 행동 지시는 힌트 게이트(HINT_AT [2,4], WATCH_AT 5) 뒤에서만 나온다.
    - **금지어 단위 테스트(L2 전용):** left·right·top·bottom·upper·lower·sooner·later·earlier·closer·shorter·first tap·here, 타일·숫자, 동사+대상 명령형(Dig/Drop/Tap … at/the). 모든 원인 × 모든 LEVELS로 돈다.
    - 원인마다 L1 문장이 서로 다르다(D-1203-01). DOM에 `data-cause`를 낸다. D-1203-02 '원인 일치'는 화면 글자 대신 이 코드와 대리가 말한 원인을 비교해 채점하고, 화면 문장 원문은 기록지에 그대로 남긴다.
  - **문장 표(초안 — 작업 PR이 길이·단언에 맞춰 다듬되 원칙은 바꾸지 않는다):**
    | 상태·원인 | L1(사실) | L2(관찰) |
    |---|---|---|
    | 첫 수 전 1-1 | Fill the pot with water | Dig: drag through dirt, then Run |
    | 첫 수 전 2-2 | Fill both pots with water | Spark: tap · Fuse: drag a line |
    | bad | Water reached the skull pot | Watch which way it spilled |
    | crate | The crate broke | Watch what hit it |
    | acid-water(새) | The acid met water and turned to steam | Watch where they meet |
    | acid-stone(새) | The acid wore out on the stone | Watch how much stone is left |
    | spark | The wood never caught fire | Watch where the flame went |
    | dry-split(새) | The left pot took all the water | Watch where the stream splits |
    | dry | Almost no water reached the right pot | Watch where the water went |
    | short | The right pot only got 62% | Watch where the rest went |
    | gates | Everything settled with the gate shut | Watch when the water arrives |
    | timeout | Out of time · 1 target left | Watch where the water stalls |
    | other | The flow stopped moving | Watch what blocks it |
    | Retry 뒤 | Last run: (직전 L1, 흐린 톤) | 열린 힌트 또는 Hint 버튼, 없으면 동사 |
  - **원인 분류(#216 범위):**
    - 우선순위를 bad > crate > acid > spark > dry > short > gates > timeout > other로 바꾼다(timeout 위치는 작업 PR이 시뮬 사유와 대조해 정한다).
    - gates는 '닫힌 게이트 4이웃에 액체가 있을 때'만 쓴다(격자 읽기만).
    - acid를 acid-water / acid-stone으로 나눈다. 판정은 관찰자의 물 총량 대조(방출 총량 − 남은 물 − 목표 물). 임계 k는 2-5·2-6·2-7·2-8 후보 픽스처로 실측해 정한다.
    - dry-split(목표 하나 latched, 하나 dry)을 더한다.
    - 새 코드는 `CAUSE_CODES` 끝에만 붙인다. 시뮬·판정·해시·골든 불변.
    - short-stall / short-empty 분리는 후속(2-8 원인 일치 결과를 보고 연다).
  - **목표 이름:** 목표 칩을 냄비의 화면 x 순서로 정렬하고, L1과 칩 이름은 위치 명사(left/right, 세로면 upper/lower, 셋 이상이면 left/middle/right)로 맞춘다. 실패 시 마른 칩 강조(이미 있음)와 L1 아이콘을 같은 warn 톤으로 묶는다. 위치 명사는 L1(사실)에만 쓰고 L2(지시)에서는 금지다.
  - **상태 전환:**
    | 상태 | L1 | L2 | 끝 |
    |---|---|---|---|
    | 첫 수 전 | 목표 | 동사 | 첫 설치 |
    | 설치 중 | 목표 | 동사. 거절 토스트는 L2만 1.6초 대체 | Run |
    | 실행 중 | 비움(높이 유지) | 비움 | 결과 |
    | 실패 | ⓘ 원인(`data-cause`) | 관찰 지시 + 오른쪽 Hint(게이트가 열렸을 때만) | Retry |
    | Retry 뒤 | Last run: 원인(흐린 톤) | 열린 힌트 / Hint / 동사 | 다음 Run |
    | 클리어 | 숨김(높이 유지) | — | 결과 시트 |
    - 우선순위를 줄 단위로 나눈다. L1: fail > lastRun > 목표. L2: toast > hint > 관찰/동사. inline(1440)에서는 L1만 같은 규칙이고 L2는 사이드바다.
    - 실패 상태 Hint는 `coach.ts`의 `setup` 조건을 `setup || failed`로 넓히는 것만 한다. HINT_AT·WATCH_AT·INTRO 수치는 바꾸지 않는다(정보량 불변, 위치·시점만).
    - 실패 1회당 2탭(Retry → 수정 → Run)은 유지한다. 수정 기회가 루프의 핵심이다(D-1202-06). 아이콘 버튼 이름은 "Reset (hold to clear all)".
  - **접근성:** `role=status aria-live=polite`는 L1 실패/토스트 영역 하나에만 둔다. 목표 문장은 정적 글자(로드 낭독 폭탄 방지). "Last run" 줄은 live 밖. 글자 대비 판 위 ≥4.5:1(흐린 줄 포함, opacity로 흐리게 하지 않는다), 실패 아이콘 ≥3:1, 실패는 색 + 아이콘. 문장 ≥14px, 동사 라벨 12px(굵게). 모든 버튼 ≥44×44(데스크톱 Hint 포함). 모션은 opacity 160ms만, 축소 모션에서 0(`tokens.css:109-112`).
  - **카드 배정:**
    - #215: `bandOf`·판·첫 수 전 L1/L2·동사 라벨 유지(390 compact는 아이콘 아래 12px 라벨, 버튼 52px 안)·**1366 도구바 넘침 수정**(`.sl-sp-tools` sw ≤ cw)·`play_first_move`.
    - #216: 실패·Retry 뒤 상태, 원인 분류 확장, 금지어 테스트, `data-cause`, 실패 상태 Hint(데스크톱 44px), 동명 버튼 정리.
    - **새 S카드 #224 '/play UI DOM 단언 CI 잡'(ui-e2e):** build 잡 `out/` 재사용, chromium 캐시, 샤드와 병렬. #215 머지 전 머지가 목표이고, 늦으면 #215는 로컬 E2E 로그를 PR에 붙이고 이 카드는 #216 머지 차단이 된다. S1 순차 칸이 아닌 빈 칸이 맡는다.
    - **S1 순서 변경:** #215 → **#216 → #212**(5명 찬성). 원인 일치 관문(D-1203-02)의 입력이 #216 문장이다. 2-8 출시 당일 도달은 직접 링크·홈 NEW로 충분하고(D-1202-12), 레인은 2-9 출시 때 필요하다. D-1202-13의 '#215는 2-8 블라인드 전'은 그대로다.
  - **DOM 단언(4뷰포트 390×844 DPR2·375×667·1366×768·1440×900, `/api/**` 차단, `page.clock` 고정, 레벨 1-1·1-3·1-5·2-2·2-7, 2-8 머지 뒤 2-8 추가). 각 단언은 main에서 먼저 빨간지 확인한다:**
    - #215:
      1. 보드 rect = 320×480 / 240×360 / 320×480 / 480×720(첫 화면·실패·Retry 뒤). 오답: 크롬 +5px 주입 시 1440 실패.
      2. 판 rect: top ≥ 액자 bottom, bottom ≤ 진행 줄 top, bottom ≤ vh. `data-lines` = 표(390·375·1366 = 2, 360×640 = 1, 1440 = inline). 오답: main은 판 없음, 줄 3개 주입 시 375에서 실패.
      3. `clock.runFor(3000)` 뒤 L1 = goalText(level), L2에 그 판의 모든 동사 이름. 오답: main 390 1-1 메시지 `""`.
      4. 2-2·1-5 390에서 모든 `.sl-sp-verb` innerText에 라벨(Spark·Fuse / Dig·Gate)이 있다. 오답: main은 aria에만.
      5. 숨은 가로 스크롤 0: 문서·목표 칩 줄·`.sl-sp-tools` 모두 scrollWidth ≤ clientWidth. 오답: main 1366 도구바 414/360.
      6. 판 글자색 대 판 배경 ≥4.5, 아이콘 ≥3(`check:contrast`에 판 쌍 추가). 오답: main ink-2 on #dbbd7f 4.30.
      7. 판 높이는 상태 6종에서 ±0, 첫 화면→설치→Run→결과 layout-shift 합 <0.001, 로드 CLS 0. 오답: 판 `height:auto` 주입.
      8. 축소 모션에서 판 animation-duration ≤0.01ms, 보이는 버튼 전부 ≥44×44.
      9. 목표 칩 순서 = 목표 rect x 순서, 칩 이름 = L1 위치 명사.
    - #216:
      10. 1-3 왼쪽 마개 런: Run→`data-state=fail` ≤9000ms(clock), `data-cause=dry-split`, L1에 "left pot"/"right pot", L1·L2 sh ≤ ch+1·sw ≤ cw+1(4뷰포트). 오답: main 1366 29/14, `data-cause` 없음.
      11. 2-7 무수 Run → `dry`, 산 x31 → `acid-*`. 두 L1이 다르다.
      12. vitest: 원인 13종(기존 9 + 새 4) L1 전부 서로 다름(Set 크기), L2는 고정 표 소속, 금지어 0(모든 원인 × LEVELS), 글자 수 상한(가장 좁은 판 375×667에서 L1·L2가 각각 한 줄에 드는 값 — 작업 PR이 실측해 고정. 표 초안 중 넘는 문장은 줄인다). 오답: 두 원인을 같은 문장으로 바꾸면 실패, "open the gate sooner"가 금지어로 실패.
      13. vitest: 2-8 T2 '얼음만·탭 없음' 픽스처가 gates가 아니다. acid와 gates가 겹치는 픽스처는 acid. 오답: main은 gates.
      14. Retry 뒤 L1이 "Last run:"으로 시작하고 직전 원인을 담는다. 다음 Run에서 1프레임 안에 사라진다. "Last run" 노드는 aria-live 밖. 오답: main은 "One stream per pot."
      15. 게이트 수치 불변: HINT_AT [2,4]·WATCH_AT 5·INTRO 1/3 스냅숏, `coachView`를 (fails 0..6 × opened 0..2 × phase × tier) 전수로 돌려 main과 같은 hintText·canWatch. 실패 상태 Hint 버튼은 `fails ≥ HINT_AT[opened]`인 pull 판에서만 보이고 44×44. 오답: main은 실패 상태에 Hint 0, 데스크톱 26px.
      16. 이름 첫 단어가 같은 보이는 버튼 0(Retry/Reset). 오답: main 2개.
- 버린 안:
  - 모든 뷰포트 48px 고정(PM·퍼즐·PX 1라운드): 1440 띠 4px라 보드가 480→320이 된다. 세 명 모두 반론 라운드에서 철회.
  - 3줄 단계(엔지니어링 1라운드): 위계가 무너지고 보드에서 시선을 뺏는다. 엔지니어링 철회.
  - 행동형 다음 문장("open a path to it", "aim it closer", "Tap the gate earlier", "wall it off before you Run"): 판에 따라 정답이거나(2-8 P1 '공유 구간 봉인'), 틀린 방향이다(2-8 decoy '탭 0'). HINT_AT 게이트를 실패 1회에서 우회한다. 엔지니어링·아트 철회.
  - 판 없이 글자색만 진하게: 흐린 2차 톤을 언덕 그라데이션 위에서 ≥4.5로 보장할 수 없다.
  - Retry+Run 1탭 합치기: setup 수정 기회가 사라진다.
- 반대 의견 기록:
  - 목표 이름: PM은 위치 명사에 반대했다. 세로로 쌓인 목표에서 성립하지 않고 행동 지시에 가깝다는 이유로, 마른 칩 강조 + "One pot got almost no water"를 냈다. 엔지니어링은 칩 x 정렬 + "Pot 2" 유지였다. 진행자는 3명(아트·퍼즐·PX)안을 택했다. 보드에 번호가 없으니 "Pot 2"는 대응이 없고, 위치는 '어디가 말랐나'라는 사실이지 '어디를 고칠지'가 아니다. 세로는 upper/lower로 푼다. 3초 블라인드(D-1202-13 보조 지표)에서 냄비 오독이 나오면 다시 본다.
  - acid 분리: 엔지니어링은 '2-8 원인 일치 미달 때만', 아트는 '#186 PR이나 별도 카드'를 냈다. 진행자는 #216에 넣었다. 2-8 후보가 산을 쓰는 한 T1·T3·늦은 탭이 한 문장이면 원인 일치 관문이 '받아 적기'로 통과하는 무의미한 관문이 되기 때문이다(퍼즐·PM·PX). 대신 k 실측이 #216을 하루 넘게 밀면 acid 분리만 떼어 #216 후속으로 내고 2-8 대리 기록지에 '산 하위 원인 미분리'를 적는다.
  - CI 잡 위치: 아트·PX는 #215 첫 커밋, 엔지니어링·PM·퍼즐은 별도 카드였다. 별도 카드로 하되 #216 머지 차단으로 묶었다(S1 순차 칸 보호 + 관문 공백 상한).
  - dry-split: 퍼즐은 후속, 나머지 4명은 #216. 1-3 단언 대상이라 넣었다.
- 실행: #215·#216 수락 기준 코멘트(이 결정 전문), 새 카드 #224 ui-e2e(S1 ready), #212 코멘트(순서). 회의 기록: #sandlab 12-03 스탠드업 스레드.

## 2026-12-03 D-1203-04 S3 생산 흐름: 12-05 판정까지 S3 칸은 2-8에만, #222는 S3가 아닌 빈 칸이 12-04 안에 리포로 흡수, #208은 판정 산출물 + #222 머지 뒤 착수, 주 2판 하한 유지(이번 주 충족, 12-07주 2-8·2-9) (팀 결정 회의 12-03 2회차, 오너 위임)
- 맥락:
  - 출시 이력: 2-5(11-30)·2-6(12-01)·2-7(12-02). 11-30주는 3판으로 주 2판 하한을 이미 넘었다. 그 뒤 0판이고 라이브 mid는 0이다. 2-8은 재설계 3을 캡처 대리로 재는 중이고 12-05(토)가 판정일, 출시는 캡처 대리 PASS 뒤(추정 12-06~07)다(D-1203-01).
  - 라이브 2-7은 처음 보는 사람이 그럴듯한 첫 수(x22)로 첫 시도에 깼다(PX 실측 10.0초, difficulty.json 2-7 clusters 2, random 8.7%). 오너의 '너무 쉽다'는 판 수가 아니라 '머리 쓰는 첫 판'이 작동하느냐의 문제다.
  - W2 7일 첫 클리어 0, 일 방문 2~15(D-1202-10 맥락). 두 번째 mid를 서둘러 더해도 도달은 ≈0이다.
  - S3 작업자가 2-8 측정을 위해 리포 밖 임시 캡처 도구를 만들어 쓰고 있다(scratchpad `s3-186-cap/server.cjs` 99줄·`check.mts`, `s3-186-shot/shot.cjs`). 진행자·3명이 읽어 확인한 결함:
    - 탭 틱을 `frame*30+15`로 계산한다(`server.cjs:76`). #219 부스트(진전 없음 120틱 뒤 표시 4배, `controller.ts:21-22,301-307`)가 걸리면 0.5초가 30틱이 아니다.
    - 무결성 비교가 cleared와 ±6틱뿐이다(`check.mts:23`). 실패 사유·끝 틱을 대조하지 않는다.
    - 원인을 innerText 정규식으로 긁는다(`server.cjs:80-86`). #216이 DOM을 바꾸면 깨진다.
    - 리포 밖 작업본(`s3-186/scripts/qa/lib.cjs`)에 의존한다. 고정 커밋 재현이 안 된다.
    - `shot.cjs`는 벽시계 대기·/api 차단 없음·2-8 하드코딩이다.
  - S3 칸은 하루 1개(11:37)이고, 12-04 14시 설계 탐침·23시 기계 관문 후보 타임박스에 묶여 있다.
- 회의: D-1203-03과 같은 5명. 반론 라운드에서 PM·퍼즐이 '#222는 S3 작업자가 승격'을 '빈 칸'으로 바꿨고, 아트는 #208 착수 조건에서 '#215 머지'를 블라인드 조건으로 옮겼다.
- 선택:
  - **S3 칸은 12-05 판정까지 2-8에만 쓴다(5명).** 2-9~2-11 '설계'는 판정 전에 병렬로 하지 않는다. D-1202-12가 허용한 CI 없는 explore 탐침(2-9 k=1 ≤6000, 2-11 '열원 없이 얼음 위로 물이 흐르나')만 S3 대기 시간에 돌린다. 이유: 칸이 하나라 병렬이면 12-04 23시 후보가 위험하고, 2-10은 2-8의 거울이라 같은 머리가 동시에 하면 함정 감각이 오염된다.
  - **#222(5명):** S3가 아닌 빈 칸이 맡는다. 새로 짜지 말고 `s3-186-cap`의 server.cjs·check.mts를 읽어 `scripts/qa/`로 흡수한다(S3 작업 폴더는 읽기만). **목표 12-04 18시 머지, 마감 12-04 23시.** 12-05 판정에 쓸 수 있는 하네스의 최소 조건:
    1. 탭 틱은 페이지의 실제 컨트롤러 틱(`data-tick` 등)에서 읽는다. `frame*30` 계산 금지.
    2. 대리의 수를 `evaluate`로 다시 돌려 cleared·실패 사유·끝 틱이 화면과 같아야 한다(salt 기록).
    3. 원인: 화면 원인 문장은 원문 그대로 기록하고, 원인 코드는 evaluate 재실행 런에서 `failCause`로 계산한다(#216 전에도 동작). `data-cause`가 있으면 그것을 먼저 읽는다. innerText 정규식 금지.
    4. 리포 안(`scripts/qa/`), 고정 커밋 빌드, `/api/**` abort 건수 기록, 390×844 DPR2 본판 + 1440 판독 1장, `page.clock`.
    5. 2-5 보정 1회 통과(D-1203-02).
    - 하나라도 빠지면 그 대리 결과는 판정 근거가 아니다. 그때 12-05는 미달 보고(사유: 하네스)를 낸다. 기준은 낮추지 않는다.
  - **2-8 후보 추가 확인(퍼즐 제안, PM·PX 지지):** PASS 후보의 등록 decoy와 첫 직관 수를 `evaluate`로 돌려 `failCause`를 계산한다. ① other가 아니다 ② 서로 다른 함정은 서로 다른 코드다 ③ 화면 문장에 금지어 0. 12-04 23시 후보 보고에 표로 붙인다. 미달이면 D-1203-01 규칙대로 그 원인 문장 수정(#216)이 2-8 출시 전 항목이 된다. 대리 블라인드 시작은 막지 않는다.
  - **#208 착수 조건:** (1) 2-8 판정 산출물(PASS 후보 + 캡처 대리 결과, 또는 미달 보고)이 나왔다 (2) #222가 머지되고 2-5 보정을 마쳤다. 둘 다 충족하면 판정 결과와 관계없이 S3는 2-9로 간다(2-8 다음 설계는 D-1203-01대로 미달이면 W3 '불→얼음' 도입 판과 묶어 회의에서 다시 정한다).
    - **2-9 캡처 대리 시작 조건:** #215 머지(390 라벨 판독 오염 방지, D-1202-13)와 2-8 원인 일치 결과를 2-9 템플릿 ⑥ 힌트·⑦ 기대 첫 시도 실패율에 반영. 설계·측정은 막지 않는다.
    - **2-10(2-8 거울)은 2-8 오너 블라인드가 끝난 뒤 착수한다.** 그 사이 둘째 판은 2-11(얼음 바닥) 또는 예비 판이다.
  - **S3 칸 일정(목표, 판정 결과로 바뀐다):**
    - 12-03(목): 2-8 재설계 3 탐침. 빈 칸이 #222 흡수 착수.
    - 12-04(금): 14시 탐침 마감 → 23시 기계 관문 PASS 후보(+원인 코드 표). #222 18시 머지 목표·23시 마감.
    - 12-05(토): 판정일. #222로 2-5 보정 → 2-8 캡처 대리 3명 → PASS 후보 + 결과, 또는 미달 보고.
    - 12-06(일): PASS면 2-8 출시 PR + 오너 블라인드 요청(48h). S3는 #208 2-9 템플릿 7칸·M2 1분 필터·explore.
    - 12-07(월): 2-8 출시(PASS·리뷰 통과 시). 2-9 knower(설계자 아닌 세션)·decoys·`spill:difficulty`.
    - 12-08(화): 2-9 캡처 대리 3명(#215 머지 조건).
    - 12-09(수): 2-9 출시(D-1202-12 목표 주).
    - 12-10(목): 2-11 탐침 결과로 본판/예비 판 결정 → M2 필터·explore.
    - 12-11(금): 2-11 측정·대리.
    - 12-12(토): 2-11 출시 또는 미달 보고. 2-10은 2-8 오너 블라인드 뒤 다음 주.
  - **주 2판 하한(D-1202-10) 유지(5명).**
    - 11-30주는 3판으로 충족했다. **12-07주(12-07~12-13)를 2-8·2-9 두 판으로 채운다.**
    - 빈 날을 intro 판이나 기준을 낮춘 판으로 채우지 않는다(오너 불만을 키운다, D-1202-03).
    - 미달 규칙: ① 출시 없는 S3 날마다 스탠드업 스레드에 '0판 사유 한 줄(막힌 관문 이름) + 다음 ETA'를 남긴다(D-1126-02 '미루고 사유'). ② 주가 미달이면 그 주 일요일에 판별 막힌 관문(기계·대리·판독·하네스·원인 문장)과 다음 주 보충 계획을 담아 미달 보고. ③ 2주 연속 미달이면 기준은 그대로 두고 생산 방식(무작위 ≤5% 지형 변주 우선, 후보 2개 동시 탐침, knower 세션 사전 배정)을 회의 안건으로 올린다.
    - D-1126-02 '하루 1출시'의 샌드랩 레벨 몫은 mid 관문 아래에서 지킬 수 없다. 운영선은 주 2판이고, 오너에게 확인을 요청한다(아래).
- 버린 안:
  - S3 작업자가 임시 도구를 #222로 승격(PM·퍼즐 1라운드): 12-04 타임박스를 잠식한다. 두 사람 모두 반론 라운드에서 철회.
  - 임시 도구 그대로 12-05 판정: 탭 틱·무결성·원인 수집 결함 때문에 판정을 재현할 수 없다.
  - 2-8과 2-9 설계 병렬: 칸 1개·거울 판 오염.
  - 출시 수를 intro로 채우기: 오너 피드백 정면 위반.
  - #208 착수에 #215 머지를 거는 것(아트 1라운드): 탐침·측정은 UI와 무관하다. 대리 시작 조건으로 옮겼다(아트 동의).
- 반대 의견 기록:
  - #222 시각: 아트·PX·PM은 12-04 정오, 퍼즐은 18시, 엔지니어링은 23시였다. 진행자는 '18시 목표·23시 마감'을 택했다. 2-5 보정과 12-05 판정 사이 여유를 두되 빈 칸 하루 작업량(약 200줄)을 현실적으로 본 값이다.
  - 2-8 FAIL 뒤 S3: 엔지니어링은 'FAIL이면 #208 보류'였다. 진행자는 D-1203-01이 이미 'FAIL이면 다음 설계는 회의에서 다시 정한다'고 정해 두었으므로 그 사이 S3 칸을 비우지 않고 2-9로 보낸다.
  - 1366 도구바 넘침: PM은 별도 카드였다. #215가 동사 라벨을 다시 붙이면 폭이 더 늘어 같은 PR에서 고쳐야 해서 #215에 넣었다(D-1203-03).
- 오너 지원 요청(기본안이 있다, 답이 없으면 기본안대로 간다):
  - **D-1126-02 샌드랩 '하루 1레벨' → 'mid 관문 아래 주 2판'으로 운영선 확인.** 기본안: 주 2판(이미 D-1202-10이 하한으로 정함). 답이 없으면 그대로 간다. 되돌릴 수 있다.
  - 2-8 캡처 대리 PASS 뒤 15분 블라인드 1회(D-1202-12, 추정 12-06~07). 이미 요청된 것과 같다.
- 실행: #222 코멘트(담당·시각·최소 조건), #186 코멘트(원인 코드 표·12-05 하네스 조건), #208 코멘트(착수 조건·일정·2-10 순서). 회의 기록: #sandlab 12-03 스탠드업 스레드.

## 2026-12-03 D-1203-05 /play 전체 개선 계획: '촌스러움'은 보드 밖(타이포·HUD·버튼·결과·배치·레벨 선택)부터 단계로 고친다. 좌표 버그가 선행이고, 렌더는 오너 답 카드 하나로 동결을 유지하며, 단계마다 새 reviewer 혹평 관문을 둔다 (팀 결정 회의 12-03 3회차, 오너 위임)
- 맥락:
  - 오너 12-03: "/play 아직 많이 촌스럽기도 하고, 인게임에서 내가 누른 곳이랑 실제 반영되는 거랑 달라(예: Spark, 누른 곳보다 더 위에 클릭됨). 전체적으로 다 수정 계획 세워서 잘 디벨롭한 다음 애드센스 제출해 보자." 회의 도중 받은 지시라 안건을 'AdSense 재신청 시점 · 렌더 다음 수'에서 '/play 전체 개선 계획 · AdSense 제출 시점 재정의'로 바꿨다.
  - 라이브 실측(12-03, `/api/**` 차단, 390×844 DPR2·1366×768, 진행자·아트가 각각 캡처):
    - 게임 화면 글자 크기 7단(11~19px), h1 19px. mono와 Bricolage가 한 줄에 섞인다.
    - 390 HUD 칩 6개 2행, Par가 두 곳. 버튼 형태 언어 3종. 클리어 결과 판이 없고, 실패는 한 줄이다. 2-5 실패에서 칩은 'hit'인데 문장은 "No water reached the pot"이다.
    - 1366 보드가 뷰포트의 약 15%, 왼쪽 343px 빈칸. 사이드바에 같은 자동 문장이 두 번 나온다.
    - /play 390 첫 화면에 레벨 카드 1.5장, 1-1 두 번 노출, 카드 언어 4종, 썸네일 L*≈11.
    - 보드 밖 면적은 390 약 43%, 1366 약 85%다.
  - 좌표 원인 후보(엔지니어링이 찾고 PM·PX·퍼즐·아트가 코드로 확인): `src/lib/spill/play/input.ts:8` `DROP_GHOST_PX=24`, `:76` `dropAnchor`가 `py - 24`를 쓰고, `SpillPlayer.tsx:473`이 포인터 종류를 가리지 않는다(같은 파일 512행 돋보기만 mouse 제외). 390에서 약 3타일 위다. 2-2 Fuse는 Spark 칸 단위 판정이다(`levels/w2/fuse.ts:21-24`, `levels.test.ts:84-86`). 수정은 별도 작업 에이전트가 맡았다.
  - 오너 10분 패킷 #226은 머지됐고 답은 아직 없다.
- 회의: 기획·퍼즐 디자인·아트/UI·플레이어 경험/성장/SEO·엔지니어링 5명이 독립 입장을 낸 뒤 반론 1라운드를 했다.
- 선택(계획 문서 `docs/s1/play-overhaul-plan.md`):
  - **단계(5명 합의):** P0 좌표 버그(선행) · P0' #204·#205 · P1a #215→#216(범위 그대로) · P1 크롬 #227(#216 뒤) · P2 레벨 선택 #212→#228 · P3 보드 렌더(오너 답 카드 1장). 관문·가드: #229 혹평 관문 세트, #231 pr-guard 렌더 경로 가드, #224 ui-e2e.
  - **크롬 정리는 새 카드 #227로 낸다(4:1).** #215는 진행 중이라 범위를 늘리지 않는다. #216에는 '칩 상태 ↔ 원인 문장 일치' 단언만 더한다. #227 수락 기준: 글자 ≤4단·h1 ≥22px·mono는 숫자에만, 390 HUD 1행·Par 한 곳, 버튼 2종·그림자 1단·같은 동작 버튼 중복 0, 클리어 결과 판(별+Next), 1366 숨은 가로 스크롤 0, 사이드바 중복 문장 0.
  - **보드 크기는 바꾸지 않는다.** 퍼즐 1라운드의 '1칸 2.0→2.3px'는 보드 크기 불변식(D-1202-13)과 정수 배율 때문에 버렸다(아트 지적).
  - **혹평 관문(#229):** 판독 5초 구분 전원 정답이 먼저다. 새 세션 reviewer 3명이 익명 캡처 8장을 채점한다. 기준점은 12-03 라이브, 보정 앵커는 실제 출시 퍼즐 캡처 2장이고, 앵커에 7~9 밖 점수를 준 reviewer는 교체한다. PASS = 중앙값 ≥7 · 최솟값 ≥6 · 기준점 대비 +1.0. '2026 출시 퍼즐로 보이나'는 기록만 한다. 수정 상한 2회, 미달이면 멈추고 회의.
  - **렌더는 계속 동결(D-1202-11 유지).** 답별 카드는 계획 문서 표대로 미리 설계해 두고, 답이 오면 하나만 연다. 결정된 세부:
    - 배경 C를 고르면 3:1은 **벽 테**로 복구하고 벽 몸통 L*는 올리지 않는다(5명). 테스트를 '테 ↔ 가장 밝은 배경 ≥3:1, 벽 몸통 ↔ 배경 ≥1.5:1, 물 ↔ 가장 밝은 배경 ≥3:1'로 재정의한다. 2-8 캡처 대리를 다시 잰다.
    - 2-1이 배경이고 2-2가 '아니오'면 2-1 카드만 연다. 물 통일은 2-8 PR 수락 기준이 맡는다.
    - 답 1이 A면 전역 되돌리기가 아니라 '판독 관문을 유지한 채 2차 요소 이식'을 회의에 올린다.
    - 모든 렌더 카드에 공통 판독 관문(2-7 산 ≥90%, 돌↔벽 형태+오답 검사, 얼음 쌍 ≥1.5, 2-8 시선 순서, 시뮬 해시 동일)을 붙인다.
    - **2-8 캡처 대리 시작부터 오너 블라인드 끝까지는 렌더 머지를 금지한다(5명).** #231에 기간 차단으로 넣는다.
  - **동결 범위:** 보드 안 픽셀과 공유 합성, `BOARD_STYLE` 기본값은 동결이다. 버그 수정, 2-8 PR 판독 최소 수정, 레벨 배치, 보드 밖 UI, 표시 배속, 기존 썸네일 재사용은 허용한다. 리뷰 말이 아니라 #231로 지킨다.
  - **오너 패킷 #211: 1~3번은 지금, 4번(2-2 블라인드 기준선)과 2-8 오너 블라인드는 좌표 수정이 라이브에 나간 뒤(5명).** 어긋난 입력으로 잰 '머리 썼나' 점수는 입력 좌절과 섞이고, 2-8 조건('기준선보다 높다')이 거저 통과될 수 있다.
  - 좌표 수정 수락 기준(계획에 '선행 버그'로만 적고 구현은 담당 에이전트): 마우스 오차 0, 터치는 고스트 미리보기가 실제 칸을 보여 줌, Dig·Ice·Spark·Line × 390·1366 × 스크롤 0/스크롤됨 오차 ≤0.5칸 회귀 테스트.
- 버린 안:
  - 크롬 정리를 진행 중인 #215·#216에 흡수(아트 1라운드, PX 반론): 진행 중 PR 범위가 불어나 리뷰가 다시 돌고 2-8 원인 일치 입력이 밀린다. 아트는 반론에서 철회했다.
  - 전면 리디자인 시안부터: 측정 관문 없이 넓게 바꾸면 렌더처럼 '아직 별로'에서 멈춘다.
  - 렌더를 먼저 다시 연다: 오너 답 전 재오픈은 D-1202-11 위반이고, 면적상 보드 밖이 먼저다.
  - 배경 C에서 벽색을 밝혀 3:1(엔지니어링 1라운드): 벽 L*≈58이면 물과 휘도가 거의 같아지고(약 1.06) 돌↔벽도 무너진다. 엔지니어링이 반론에서 테 방식을 받았다.
- 반대 의견 기록:
  - 혹평 관문 수치: 아트는 1라운드에서 +1.5와 '2026 출시작으로 보이나 ≥2/3'을 냈다가 +1.0·보조 지표로 내렸다. 퍼즐은 최솟값 ≥6이 reviewer 한 명에 좌우된다며 반대했고 PX 1라운드 안(+0.7, 출시작 차 ≤1.5)을 지지했다. PM은 앵커 '8점 고정'에 반대했다. 진행자는 '앵커 점수로 reviewer를 교체하는 보정'으로 절충했다.
  - PX는 크롬을 #215·#216에 흡수하자고 했다(같은 DOM 두 번 수정).
- 실행 카드: #227(P1 크롬)·#228(P2 레벨 선택)·#229(혹평 관문 세트)·#231(pr-guard 렌더 가드) 신설(ready). 코멘트: #215·#216·#211·#186·#212. 회의 기록: #sandlab 12-03 스탠드업 스레드.

## 2026-12-03 D-1203-06 AdSense 제출 시점 = /play 계획 완료 + D-1202-09 체크리스트(개정). 날짜형 조건은 증거형으로 바꾸고 '반려 뒤 3주'는 지운다. 예측 버튼 12-28 주 (팀 결정 회의 12-03 3회차, 오너 위임)
- 맥락:
  - 오너 12-03: "샌드랩도 다시 애드센스 신청해 보자"(재심사 버튼은 오너 몫) → 같은 날 "전체적으로 다 수정 계획 세워서 잘 디벨롭한 다음 애드센스 제출해 보자".
  - 1차 반려 09-21, 2차 반려 11-25, 둘 다 '가치가 별로 없는 콘텐츠'. 11-16 자체 점검(`docs/adsense/2026-11-16-readiness.md`)은 '지금 신청 가능'이었지만 반려됐다.
  - 라이브 실측 12-03(curl, sitemap 62 URL): `<main>` 없는 URL 18개(/daily는 h1도 0), 300단어 미만 8개(contact·terms 제외: /gallery 132, /learn 260, /play/2-2~2-7 197~219), W2 레벨 Jaccard 최대 0.53(2-6↔2-7), /gallery `<img>` 12개 모두 `alt=""`. 12-02와 같다(#204·#205 미배포).
  - 고유 learn 장문 4편, #117 미머지(색인 수 모름), `docs/adsense/`에 11-25 기록 없음.
  - 공식 도움말(5명이 각자 WebFetch로 확인):
    - answer/9061852(사이트 미준비): 재요청 대기 기간·횟수 제한·반복 반려 불이익 문구 없음. 검토는 "usually takes a few days, but in some cases can take 2-4 weeks".
    - answer/7003627(정책 센터): "The Start review process button will be inactive if your site has been reviewed and rejected several times recently. Check the date provided to find out when you can request another review." 정책 위반 맥락이다. 잠금 기간은 공개되지 않았다.
    - answer/9724: "high-quality, original, and attract an audience".
    - 검토 횟수를 다룬 다른 공식 페이지는 찾지 못했다. '2~4주 기다려라'는 블로그·Wix 글로 공식이 아니다.
  - main의 verify-ads는 deploy(push)에서만 돈다. `ci.yml`은 PR·수동뿐이라 '14일 연속 초록'을 증명할 이력이 없다.
- 회의: D-1203-05와 같은 5명, 같은 회의.
- 선택:
  - **#204 머지 직후에는 누르지 않는다(5명).** 지금 라이브는 2차 반려 때와 같고, 머지 직후는 재크롤 전이다. 3차 반려의 확실한 비용은 2~4주, 불확실한 비용은 버튼 잠금이다.
  - **제출 = A(/play 계획 완료) + B(체크리스트 개정)가 모두 참인 날.** 팀이 20시 보고에 '재심사 가능' 판정을 올리고 오너가 한 번 누른다.
    - A: 좌표 버그 수정 라이브 + 회귀 테스트, #204·#205, #215·#216·#227, #212·#228 머지·배포, 각 단계 혹평 관문 결과 기록. **관문 미달 자체는 제출을 막지 않는다(3:2)** — 반려 사유는 콘텐츠 가치다. **P3 보드 렌더는 조건이 아니다(5명).**
    - 레벨 선택(P2)까지 넣는다(4:1). /play 목록은 verify-ads 허용 목록 페이지(`verify-ads.mjs:21`)이고 처음 보는 화면이다.
    - B, 개정 체크리스트:
      - '`check:thin`·verify-ads 14일 연속 초록' → **#230 check:live 매일 run 7일 연속 초록**(라이브 기준 `<main>`·`<h1>`, 300단어 미만 ≤3, Jaccard ≤0.35, 빈 alt 0, 광고 로더 허용 목록) + verify-ads·check:thin 초록(5명). CI 연속 일수는 Google이 보지 못하는 내부 지표이고, 증거는 매일 run 이력으로 남긴다.
      - '대규모 본문 변경 뒤 14일' + 'URL 검사' → **오너 URL 검사에서 홈·/daily·/play/2-5·/gallery·장문 2편의 마지막 크롤링 날짜가 마지막 대규모 본문 변경 머지일보다 뒤이고 '색인 생성됨'**(5명). 목적(재크롤)을 직접 확인한다.
      - '2차 반려 뒤 3주' → **삭제(3:1, 아트 중립).** 공식 근거가 없고 12-16에 저절로 지나 아무것도 막지 않는다.
      - 유지: 고유 장문 ≥10편·도식 ≥2, 색인 ≥80%·'크롤링됨-색인 안 됨' ≤10(#117 미머지 동안 오너 수기 숫자가 정식 경로), 자동 광고 꺼짐, `docs/adsense/` 반려 기록.
      - '얇은 콘텐츠' 기준(300단어·Jaccard·main/h1·장문 품질)은 낮추지 않았다. 빈 alt 검사는 더했다.
  - **예측(관문 아님): 오너 버튼 12-28(월) 주.** 병목은 장문(4→10편, 주 2편 상한, 12-21 전후)이다. P1·P2는 그 전에 끝난다(#227 12-08 전후, #228 12-11 전후).
  - **오너가 버튼 전에 확인할 3가지:** ① AdSense 사이트 화면의 검토 버튼 활성(비활성이면 표시 날짜)·자동 광고 꺼짐 ② Search Console 색인 수와 URL 검사 5개의 크롤링 날짜·스크린숏(첫 화면이 '로딩'이 아니라 제목·설명·그림) ③ 휴대폰으로 /play/1-3·/daily — 할 일 문장이 보이고 탭한 곳에 찍히는지.
  - 검토가 끝날 때까지 샌드랩 처리방침 변경·구글 로그인은 넣지 않는다(허브 12-03 회의와 같음).
- 버린 안:
  - #204 머지 직후 바로 누르기: 장문 4/10, 색인 미상, 재크롤 전.
  - /play 결과·공유 단계와 렌더까지 기다리기: 반려 사유와 관계가 약하고 기한 없이 밀린다.
  - 혹평 관문 PASS를 제출 차단 조건으로(아트 1라운드·PM·엔지니어링): reviewer 편차 ±1.3(D-1202-07)이고 AdSense는 미감을 심사하지 않는다. 기록 필수로 낮췄다.
  - 레벨 선택을 제출 조건에서 빼기(PM 반론): 처음 보는 화면의 핵심이라 다수가 넣었다.
- 반대 의견 기록:
  - PX는 '반려 뒤 3주'를 하한으로 남겨 '#204 직후 누르기'를 막는 장치로 쓰자고 했다. 진행자는 A·B 조건이 이미 그 역할을 한다고 보고 지웠다.
  - PM·엔지니어링은 크롬 단계에 한해 혹평 PASS를 제출 조건에 넣자고 했다.
  - 엔지니어링은 1라운드에서 14일 cron 이력을 본문 변경 시계와 합치자고 했다가 7일 + URL 검사로 양보했다.
- 오너 지원 요청(기본안이 있다, 답이 없으면 기본안대로 간다):
  - **AdSense 버튼은 지금 누르지 않는다.** 팀이 20시 보고에 '재심사 가능'을 올린 날 누른다. 예측 12-28 주. 기본안: 대기. 되돌릴 수 있다.
  - 11-25 반려 화면(사유 원문) 캡처 1장을 스레드에 주면 팀이 `docs/adsense/`에 기록한다.
  - #117 머지 전까지 20시 보고에 Search Console 숫자 2개(색인 수, '크롤링됨-색인 안 됨' 수)를 주 1회.
  - 오너 패킷 #211 1~3번 답(3분). 4번(2-2 블라인드)은 좌표 수정 라이브 뒤 따로 부탁한다.
- 실행 카드: #230(check:live 매일 점검, S2 ready). 코멘트: #112(제출 조건 재정의). 계획: `docs/s1/play-overhaul-plan.md`. 회의 기록: #sandlab 12-03 스탠드업 스레드.

## 2026-12-03 D-1203-07 #227 크롬 정리(P1) 구체 설계: 크롬 높이 숫자는 하나도 바꾸지 않고 안의 글자·모양·가로 배치만 바꾼다. 1366·1440은 보드 왼쪽 '레벨 카드' 열이 클리어 때 결과 판이 된다. 결과 판은 새로 만들지 않고 정리한다 (팀 결정 회의 12-03 4회차, 오너 위임)
- 맥락:
  - 오너 12-03: "/play가 아직 많이 촌스럽다… 전체적으로 다 수정 계획 세워서 잘 디벨롭한 다음 애드센스 제출". #227은 D-1203-05 계획의 P1이다.
  - 라이브 실측(12-03 12:50 KST, #235·#237 배포 반영, `/api/**` 차단, 390×844 DPR2·1366×768·1440×900, 진행자·아트가 각각 캡처):
    - 게임 화면 글자 크기는 390이 7단(11·12·13·14·15·17·19), 실패 때 16이 더해진다. 1366은 6단이다. h1은 19px이고 접근 이름에 공백이 없다('1-3Two Pots'). mono는 'WORLD 1 · ROOM 3'·'0 moves · par 2' 같은 글자에도 쓰인다.
    - 버튼 모양 4종(r12 44 / 원형 48 / r14 52 / r16 52). 390 실패 상태에서 'Retry' 원형과 'Retry' pill이 동시에 보인다.
    - Par는 1366에서 세 곳(헤더 칩·진행 줄·사이드바 Stars)에 있다. 목표 문장은 How to win과 About에 반복된다.
    - 보드 rect: 390 (35,120) 320×480 · 1366 (363,72) 320×480(뷰포트 14.6%) · 1440 (320,72) 480×720. 가로 넘침 0.
    - **클리어 결과 판은 이미 있다**(SpillResult v3, #164). 1-1 정답 클리어로 세 폭 모두 확인했다. 390은 아래 시트, 1366·1440은 오른쪽 패널이다. D-1203-05와 #227 본문의 '클리어 판 없음'은 캡처 누락에서 생긴 오기다. 결과 판 안에는 글자 9단, 버튼 모양 3종, Share·Copy 중복이 있고, '보석 놓침' 같은 사실이 네 곳(HUD 칩·별 원판·'2 of 3 stars'·GEM 칸)에 반복된다. 1366에서는 결과 판이 Field notes를 덮고, Next가 보드 오른쪽 끝에서 약 390px 떨어져 있다.
  - 크롬 예산(`chrome.ts`·`canvas.ts:318`·`boardSize.test.ts:45-68`): 1440이 480을 유지하려면 top+bottom ≤180이어야 하고 지금 176이다(여유 4px). 1366에서 480은 크롬 ≤48이라 불가능하다. 모바일은 375×667 2줄 경계까지 1px, 360×640 1줄 경계까지 2px다.
  - `src/components/spill/{Hud,GoalDock,Tray,FloatButtons}.tsx`는 classic 분기 전용이라 라이브에 쓰이지 않는다. 실제 HUD는 `src/ui-next/spill/SpillHud.tsx`다. #227 본문의 `src/components/spill/SpillHud.tsx`는 없는 경로다.
  - 결과 판 등장 지연 `cardDelayMs`·`starGapMs`는 `src/lib/spill/render/fx.ts:86-94`에 있어 렌더 동결과 #231 경로 가드 대상이다. 판 안 연출 `REVEAL`은 `src/ui-next/result/model.ts:108`, 상한 토큰은 `--sl-t-reward-max: 900ms`다.
- 회의: 기획·퍼즐 디자인·아트/UI·플레이어 경험/성장/SEO·엔지니어링 5명이 독립 입장을 낸 뒤 반론 1라운드를 했다. 반론에서 7건의 입장 변경이 있었다.
- 선택:
  - **크롬 예산은 숫자로 지킨다(5명).** `chrome.ts`의 MOBILE·DESK 배열, LEAN·PLATE·BAND 숫자는 변경 0이고 `src/lib/spill/render/**`(layout.ts·fx.ts 포함)도 0줄이다. 바꾸는 것은 그 높이 안의 내용, 재질, 가로 배치뿐이다. 1366·1440 옆 칸은 `.sl-sp-stage` 안 절대 배치로 하고 새 단(tier)은 만들지 않는다. 모바일 strip 축소는 이번에 하지 않는다(390 보드 y가 바뀌어 2-5 재보정이 필요하다).
  - **글자 4단(5명):** `--sl-fs-cap` 12 / `--sl-fs-body` 14 / `--sl-fs-lead` 17 / `--sl-fs-title` 24, 줄 높이는 `--sl-lh-*` 16/20/24/28. weight는 400·700(Bricolage)과 500(JetBrains)뿐이다. h1은 24/28 700이고 배지와 이름 사이에 공백을 넣는다. mono는 숫자·단위만 쓴다(`/^[\d\s.,/:×x%+−-]*s?$/`). 홈·데일리용 `--sl-fs-*` 기존 토큰은 손대지 않는다. 토큰 이름은 진행자가 의미 이름으로 정했다(아래 반대 의견).
  - **색(5명):** 기존 tokens.css를 재사용하고 신규는 3개다. `--sl-ok-text` #2F6A3A, `--sl-warn-text` #8F3A1C(result.css `--rs-ok`·`--rs-miss` 승격), `--sl-star` #C98A2A(별 채움은 반드시 ink 윤곽과 함께, 채움만으로 상태를 표시하지 않는다). `--sl-warn` #C2412D는 bone-2 위 글자로 3.89:1이라 실패 문장 글자는 `--sl-warn-text`만 쓴다. 사암 `--sp-*` 그라디언트·다층 그림자는 장식 면(액자·언덕·트레이 받침)에만 남긴다.
  - **간격·모서리·그림자:** 간격은 `--sl-s-1..5`(4·8·12·16·24)만, 바깥 여백은 390 16·데스크톱 24다. 모서리는 999(pill·칩)·50%(원형)·16(카드·결과 판·트레이)·10(메시지 판) 넷이다. 그림자는 한 겹 `0 2px 0`이다(보조 `--sl-lift`, 주 `--sl-lift-ember`). 상태 칩·별 묶음은 그림자 0, 베벨 0이다.
  - **버튼 2종(5명):** 주 행동 pill은 radius 999, ember 면, 글자 lead 17. 높이는 모바일 52·데스크톱 48이고 결과 판 Next는 52·가로 100%다. 보조 원형은 44, 390 트레이만 48이다. 주 pill은 화면당 1개(Run/Retry/Next)다. 접근 이름 `^Run`·`^Retry`·`^Undo`·`^Hint`와 `button.sl-sp-verb`·aria-label 'Ice, 1 left' 형식은 불변이다(#222 하네스·ui-e2e 계약). 같은 동작 버튼 중복 0: 실패 상태 원형 'Retry (hold…)'는 Reset으로 이름과 아이콘을 분리한다.
  - **HUD 1줄과 Par 한 곳(5명):**
    - 390: 헤더 44 [뒤로][눈썹 cap/h1 24][소리][메뉴], strip 56 1행 [목표 칩…][보석 칩] ··· [별 묶음 ★★★]. 상태 칩은 높이 36 pill이고 role 없음, 그림자 0이다. 별 묶음은 글자 없이 aria-label만 둔다.
    - Par 숫자는 모든 폭에서 보드 아래 진행 줄 한 곳에만 둔다. HUD Par 칩과 사이드바 Stars의 Par 숫자는 지운다.
    - 1366·1440: 헤더 52는 [뒤로][눈썹/h1] ··· [소리][메뉴]만 두고 목표·별 칩은 레벨 카드로 옮긴다.
  - **1366·1440 레벨 카드 열(4:1, 아트는 반론에서 오른쪽 열로 바꿈):**
    - 보드 왼쪽 빈칸, y=72부터. 폭은 1366 ≤320, 1440 ≤280. 카드는 radius 16, bone-2 면, `--sl-lift`다.
    - 내용: Goal(목표 행 + mono 숫자 + 4px 진행 막대, 헤더 칩과 같은 data-state)과 Stars('Clear · Gem · Par' 이름만, 숫자 없음).
    - 사이드바 How to win·Stars를 흡수한다. 오른쪽 사이드바는 Field notes(How to play·힌트·About·Notes)만 남긴다.
    - 900~1279 폭처럼 열이 들어가지 않으면 지금처럼 헤더 1줄 칩과 별 묶음을 쓴다. 390에서는 같은 블록이 보드 아래 aside 맨 위에 온다(DOM은 한 벌).
  - **SEO 조건(성장 제안, 5명):** 문장은 지우지 않고 옮긴다. 레벨 카드는 서버 HTML `<main>` 안에 두고 `display:none`·`hidden`·`<details>`를 쓰지 않는다. About의 중복 문장은 고유 문장으로 바꾼다. **/play/1-1·1-3(W1 전 판) `<main>` ≥320단어 단언**(라이브 348·341, 문턱 300)을 넣는다. check:thin 초록도 필요하다.
  - **결과 판 정리(새로 만들지 않음, 5명):**
    - 자리: 390은 아래 시트 그대로다. 1366·1440은 레벨 카드 자리에서 카드가 결과 판으로 바뀌고, Field notes는 덮지 않는다.
    - 구성: cap 'Room cleared · 1-3'(Bricolage) → title 24 → 별 원판 3개(56, 390은 48) → 기록 3칸(Moves·Time·Gem, 칸마다 ✓/✕ 표식, 3:1로 유지) → 놓친 별이 있으면 이유 한 줄(body 14 `--sl-warn-text`) → Next pill → 보조 원형 Retry·Share. **Copy는 Share에 병합한다**(Web Share가 없으면 링크 복사 + 토스트, 공유 URL 문자열은 불변).
    - '2 of 3 stars' 줄은 지운다. 결과 판이 뜨면 HUD 별 묶음과 레벨 카드 Stars는 `visibility:hidden`으로 숨긴다(자리는 유지).
    - 시간: Run→Next 전환은 지금처럼 0ms다. 판 안 연출(`REVEAL`)은 `--sl-t-reward-max` 900ms 안에서 끝낸다. Next는 판이 뜬 순간부터 누를 수 있다(`page.clock`으로 등장 직후 `elementFromPoint` = Next). 탭하면 건너뛰기는 판 전체로 넓힌다. **판 등장 지연(`fx.ts` cardDelayMs 600)은 렌더 경로라 이번에 바꾸지 않는다.** 렌더 동결이 풀린 뒤 별도 카드로 한다(목표 ≤400ms).
  - **PR 3개, 관문 1회(엔지니어링 최종안, 4명 수용):**
    - ① 토큰 + 단언 PR(0픽셀): tokens.css에 추가만 하고, 아래 단언은 `expected-fail` 목록으로 둔다. 2-8 블라인드 기간에도 머지할 수 있다.
    - ② C: HUD·도구바·글자·버튼(`SpillHud.tsx`·`spill.css`).
    - ③ D: 레벨 카드 열·결과 판·사이드바(`SpillResult.tsx`·`result.css`·`LevelAside.tsx`·`SpillPlayer.tsx` aside·`play.css`).
    - #229 혹평 관문은 C 위에 D를 쌓은 브랜치 빌드에서 **한 번** 잰다(수정 상한 2회를 PR마다 따로 쓰지 않는다). #229는 그 채점 전에 머지돼 있어야 하고, 구현 착수는 #216 머지 직후 병행할 수 있다.
    - **C·D 머지 창:** 2-8 캡처 대리 시작부터 오너 블라인드 답까지는 머지하지 않는다(5명). #231은 렌더만 막지만, 그 사이 크롬이 바뀌면 오너가 대리의 고정 빌드와 다른 화면을 보게 된다.
  - **classic 컴포넌트 4개 삭제는 #227에서 뺀다(4명, 아트도 반론에서 동의).** `SpillPlayer.tsx:33-37`이 아직 import하고 있고, 그 파일은 #216·좌표 수정과 겹친다. 2-8 출시 뒤 0픽셀 정리 PR로 하고, layout.ts 하단 classic 상수는 렌더 동결이 풀린 뒤에 지운다.
  - **결정적 단언(수락 기준, 390·1366·1440 × 1-1·1-3·2-5 × 준비·실패·클리어, `page.clock`):**
    1. 보이는 글자 font-size 집합 ⊆ {12,14,17,24}, h1 ≥22
    2. JetBrains 요소의 글자는 숫자 정규식만
    3. 버튼은 원형(w=h ≥44, radius ≥h/2)이나 pill(w>h, radius ≥h/2)뿐, box-shadow ≤1층
    4. 접근 이름 첫 단어 중복 0
    5. `.sl-sp-main` 안 `/\bpar\b/i` 가시 노드 정확히 1
    6. 전 레벨 aside 문장 중복 0(vitest)
    7. W1 `<main>` ≥320단어
    8. 1-1 클리어에서 별과 Next 1개가 보이고 Next의 `elementFromPoint`가 자기 자신
    9. 보드 rect 정확값과 숨은 가로 스크롤 0(board-size-e2e, `--mutate`로 빨간지 재확인)
    10. `chrome.test` hudDims 스냅숏(390·360·375·414·1366·1440)
    11. 하네스 계약: `pnpm qa:blind:selftest` 15/15
  - **전후 캡처 기준:** 6장면 × 3폭(390×844 DPR2·1366×768·1440×900), `/api/**` 차단, 시계 고정. 장면은 ① 1-3 첫 화면 ② 1-3 수 없이 Run 실패 ③ 2-5 수 없이 Run(해골) ④ 1-1 클리어 ⑤ 1-3 클리어(별 2/3) ⑥ 1-3 Dig 선택이다. 보조로 360×640·1280×720을 찍는다. 기준점은 이 회의의 12-03 캡처다.
  - **#229 앵커 기준(진행자, 위원 넷의 기준을 합침):** 실제 상업 출시작의 공식 스토어·프레스킷 스크린숏(URL 기록, 생성 금지)으로 고른다. 한 장은 모바일 세로, 한 장은 데스크톱 가로다. **레벨·별(또는 점수)·결과/다음 판 흐름이 보이는 장면**이어야 한다. 그래서 Noita는 제외한다(퍼즐·성장 지적: 결과 판·Next 흐름이 없다). 2019년 이후 출시작을 우선한다. 후보는 Railbound(데스크톱)와 Cut the Rope 계열 또는 Where's My Water? 계열(모바일)이고, #229 작성자(아트)가 출시 연도와 URL을 확인해 고른다. 기대 점수 7~9 밖이면 reviewer를 교체한다(D-1203-05). 앵커 자체가 reviewer 3명 모두에게서 7 미만을 받으면 예비작으로 교체한다(PM 제안).
  - 미달 시 되돌릴 레버 순서(아트): ① 레벨 카드 시각 무게(면 → 선) ② 별 묶음 크기 ③ 주 버튼 높이. 글자 4단·Par 한 곳·버튼 2종은 수락 기준이라 레버가 아니다.
- 버린 안:
  - 결과 판·레벨 카드를 보드 오른쪽 빈칸에 두기(성장 1라운드, 아트 반론): 사이드바와 붙어 세 번째 열·사이드바 일부로 읽힌다(퍼즐·PM). 버튼 자리가 상태마다 달라져 하네스 대기가 불안정해진다(엔지니어링). 성장은 반론에서 철회했다.
  - 기록 3칸 삭제(퍼즐 1라운드, 아트 반론): 3★ 재도전 동기를 주는 유일한 정보다(성장). 칸 ✓/✕ 표식이 '놓친 이유'를 대신한다(퍼즐 철회).
  - 판 등장 ≤400ms를 #227에서(성장 1라운드·퍼즐·아트 반론): 값이 `render/fx.ts`라 렌더 동결 위반이다(PM 지적). 렌더 해제 뒤 별도 카드로 남긴다.
  - classic 4개 삭제 포함(아트 1라운드): 위 이유로 뺐다.
  - 데스크톱 pill 52(PM 1라운드): tools 56 안에서 포커스 링이 잘린다(엔지니어링). PM이 양보했다.
  - 1366 보드 확대·새 단: 크롬 ≤48이라 불가능하고, 배율 변경은 이미 금지됐다.
- 반대 의견 기록:
  - 아트는 반론에서 레벨 카드를 보드 오른쪽(1366 x 703~1022)에 두자고 했다. Run이 도구바 오른쪽 끝이라 Run → Next → 결과 판이 한 방향이라는 이유다. 진행자는 4:1 다수와 '목표와 결과 같은 자리, 보드에서 ≤60px'을 택했다. 관문 미달 때 재검토 후보로 남긴다.
  - 토큰 이름은 아트·PM이 `--sl-fs-g1..g4`, 엔지니어링이 의미 이름이었다. 진행자는 의미 이름(cap/body/lead/title)을 택했다. 구현자가 같은 뜻으로 바꿔도 결정 위반은 아니다.
  - 퍼즐·아트는 판 등장 ≤400ms를 #227 안에서 하자고 했다(위 버린 안).
- 실행: #227 코멘트(수락 기준 개정 전문). 계획 문서 `docs/s1/play-overhaul-plan.md`의 결과·P1 행을 '결과 판 정리'로 정정했다. 회의 기록: #sandlab 12-03 스탠드업 스레드.

## 2026-12-03 D-1203-08 2-8 출시 목표 12-08(화)(12-07은 오너가 24시간 안에 답할 때). 2-9 설계 앞단은 12-04에 착수하고 출시는 12-10~11. 12-07주 주 2판은 2-8·2-9로 채운다 (팀 결정 회의 12-03 4회차, 오너 위임)
- 맥락:
  - 2-8(PR #218 v9)은 기계 관문을 통과했고 `blocked` 상태다. 출시 조건 4개는 ①#234 ②#216(칩 임계·함정별 원인 문장) ③#222 표준 하네스 캡처 대리 3명 PASS(좌표 수정 머지 뒤 2-5 재보정 포함) ④오너 블라인드다. 여기에 #237 형식 노트와 DESIGN_REQUIRED가 더해진다.
  - 12-03 정오 기준: #234는 브랜치에서 통과했다(reviewer '한 재질' 3/3, 다음은 bench·verify·PR). 좌표 수정과 #216은 PR이 아직 없다. #232 2-5 보정은 실행했지만 첫 시도 클리어에 미달했다(드롭이 24px 위에 놓임, 좌표 버그 그 자체).
  - 실측 소요: PR 하나에 verify test 1768초 + spill:verify 581초(PR #218)다. 부하 아래 spill:verify 40분 timeout이 있었다(PR #232). 그래서 PR 1개에 로컬 45~60분 + CI 약 30분이 든다. 좌표 수정과 #216은 같은 `SpillPlayer.tsx`를 고쳐 직렬이다.
  - D-1202-12 원문(DECISIONS 702행): "2-8 출시 48시간 안에 오너 블라인드를 한 번 한다(15분 이하)". PR #218 조건 4번은 메인 세션이 출시 전 조건으로 정했다.
  - D-1203-04 #208 착수 조건: 2-8 판정 산출물 + #222 머지·2-5 보정. 이 조건은 S3 칸 경합과 2-10 거울 판 감각 오염을 막으려고 둔 것이다. 주 2판 하한은 유지된다. 11-30주는 3판으로 충족했다.
- 회의: D-1203-07과 같은 5명, 같은 회의.
- 선택:
  - **출시 조건 4개는 줄이지 않는다(5명).** 오너 블라인드는 출시 전 조건으로 둔다(5명이 PR #218 조건을 그대로 읽음). 출시 뒤 FAIL을 알게 되면 이미 건 홈 NEW를 내려야 한다(성장). 다만 블라인드 자체는 15분짜리 시험이라 48시간을 다 기다리지 않는다. **대리 PASS 직후 preview 링크로 요청하고, 오너가 답하는 날 출시 PR을 낸다**(엔지니어링 반론).
  - **일정(목표, 실제 결과에 따라 바뀐다):**
    | 날짜 | 일 |
    |---|---|
    | 12-03(목) 저녁 | #234 머지(동결 전 마지막 렌더 머지). #229 혹평 관문 세트 착수 |
    | 12-04(금) | 좌표 수정 PR → 머지 → 라이브. #224 ui-e2e·#231 머지. 2-8 노트 #237 형식 + DESIGN_REQUIRED. 2-9 설계 앞단 착수. #227 ① 토큰+단언 PR |
    | 12-05(토) 오전 | #216 **2-8 최소분**(칩 임계, 해골 실패의 함정별 원인 문장, `data-cause`, `observeFail` stale 버그) 머지 |
    | 12-05(토) 오후 | #218 브랜치 고정 빌드 → 하네스 selftest → 2-5 재보정 → 2-8 대리 3명 → `check.mts`. **이 시점부터 #227 C·D 머지 동결** |
    | 12-05 밤~12-06 | 대리 PASS면 오너 블라인드 요청(preview, 15분). 미달이면 D-1203-01 규칙대로 미달 보고 |
    | 12-07(월) | 오너가 24시간 안에 답하고 '머리 썼다'면 2-8 출시(최선) |
    | **12-08(화)** | **2-8 출시 목표.** #227 C·D는 오너 답 다음 날부터 머지 → 2-5 재보정 |
    | 12-09~11 | 2-9 knower·decoys·`spill:difficulty` → #227이 머지된 빌드에서 캡처 대리 3명 → 출시(**12-10~11**) |
  - **#216은 2-8 최소분 먼저(5명).** 위 네 항목을 12-05 오전에 머지하고, 산 원인 분리 등 나머지 D-1203-03 범위는 같은 카드의 둘째 PR로 한다. 등록 함정 8개가 모두 'skull pot' 같은 문장이라, 그 전에 대리를 돌리면 '원인 일치 ≥2/3'이 미달할 위험이 크다(PM).
  - **#208 착수 조건을 재해석한다(5명, 성장은 반론에서 합류):** '2-8 판정 산출물'은 **설계 앞단(템플릿 7칸·M2 1분 필터·explore·지형 초안)이 아니라 2-9 캡처 대리 시작에만** 건다. 2-8 v9는 설계가 동결돼 S3 칸 경합이 없고, 2-9는 2-8의 거울 판이 아니다. 하한·관문 기준은 그대로다.
    - 감각 오염 가드: 2-9는 2-8 장치(얼음 시계·틈 미끼)를 다시 쓰지 않는다. knower·대리 세션은 2-8과 겹치지 않게 한다. **2-10(2-8 거울)은 기존대로 2-8 오너 블라인드 뒤에 착수한다.**
    - 2-8 대리가 미달하면 S3 칸은 즉시 2-8로 돌아간다(D-1203-01 규칙).
    - 2-9 캡처 대리 시작 조건: 2-8 원인 일치 결과를 템플릿 ⑥·⑦에 반영하고 **#227 C·D가 머지된 빌드**에서 돌린다. 크롬이 바뀐 뒤 다시 재는 일을 막는다(엔지니어링).
    - 2-9가 불·나무 다리 원리를 쓰면 원인 코드가 없다(`cause.ts:67-74`). 그때는 12-05까지 S1 후속 카드를 연다(퍼즐).
  - **12-07주 주 2판:** 2-8(12-07~08)과 2-9(12-10~11)로 채운다. 2-8이 FAIL하면 2-9와 2-11(또는 예비 판)로 노린다. 그래도 안 되면 D-1203-04 미달 규칙(0판 사유 한 줄, 일요일 미달 보고)을 따른다. intro나 기준을 낮춘 판으로 채우지 않는다.
  - **위험 신호와 회의 트리거:** 12-05 23시까지 2-8 대리를 시작하지 못하면 스탠드업 스레드에 사유와 ETA를 남긴다. 12-09에 2-9 대리가 미달하면 그날 회의를 연다(엔지니어링).
  - AdSense 경로 영향 없음: #227 머지는 D-1203-06 예측(12-08 전후) 안이고, 병목은 learn 장문(12-21 전후)이다.
- 버린 안:
  - 2-8 출시 12-07 고정(퍼즐 1라운드): 좌표 수정이 아직 PR이 아니라 직렬 단계가 하루씩 정확히 맞아야 한다. 퍼즐도 반론에서 12-08로 바꿨다. 오너가 빨리 답하면 12-07이 되는 최선안으로 남겼다.
  - 2-9 착수를 12-06(대리 결과 뒤)으로(성장 1라운드): 칸이 비는데도 하한 주 위험만 커진다. 성장이 철회했다.
  - 오너 블라인드를 출시 뒤 48시간 안으로 옮기기(퍼즐이 원문 재해석을 질문): 홈 NEW 회수 위험이 있고, 메인 세션이 정한 PR 조건을 회의가 뒤집지 않는다.
  - #227을 2-8 블라인드 전에 넣어 오너가 다듬어진 화면을 보게 하기: #216·#229 뒤 1~1.5일 + 관문 수정이 들어가 가장 빨라도 12-07이다. 2-8이 12-10 이후로 밀리고 재보정도 다시 해야 한다.
- 반대 의견 기록:
  - 퍼즐은 D-1202-12 원문상 오너 블라인드는 '출시 48시간 안' 판정이라며, 출시 전 조건으로 고정하는 데 의문을 남겼다(의견만, 메인 세션 조건을 따름).
  - 엔지니어링은 1라운드에서 2-9 대리를 12-09~12로 잡았다. 진행자는 12-10~11 출시 목표를 택하고, 12-09 미달이면 회의로 가는 트리거를 남겼다.
- 오너 지원 요청(기본안이 있다, 답이 없으면 기본안대로 간다):
  - **2-8 오너 블라인드 15분(preview 링크, 대리 PASS 직후 요청, 추정 12-05 밤~12-06).** 24시간 안에 답하면 12-07, 아니면 12-08 출시를 목표로 한다. 답이 없으면 출시는 답이 올 때까지 미룬다(조건 4번이라 기본안 없음). 2-8 대리 시작부터 오너가 답할 때까지는 #227 화면 변경을 머지하지 않으니, 답이 늦으면 #227도 늦어진다.
- 실행: #208 코멘트(착수 재해석·일정·가드), #186·PR #218 코멘트(날짜·#216 최소분·블라인드 요청 시점), #216 코멘트(2-8 최소분 분리). 회의 기록: #sandlab 12-03 스탠드업 스레드.

## 2026-12-03 D-1203-09 '촌스러움' 재평가: 현재 점수 5.0(기준점), #227 PR2·PR3에 실패·클리어 연출과 재질 정리를 더하고, 홈 WebGPU 대체 화면·폰트 로딩 카드를 연다. '난도 쉬움'은 크롬이 아니라 판 공급으로 닫는다 (팀 결정 회의 12-03 5회차, 오너 위임)
- 맥락:
  - 라이브 실측 12-03 14:55 KST(main 8b9a7b4, #246·#248 배포 확인, `/api/**` 차단, 390×844 DPR2·1366×768·1440×900). 크롬은 4회차와 같다. 글자 390 7단(실패 8단)·1366 6단, h1 19px, 버튼 모서리 4종, Par 두 곳, 결과 판 글자 9단·사각 버튼 3개, 1366 결과 판이 Field notes를 덮는다. /play 목록 글자 12단(장식 104/112px). 보드 rect·가로 넘침 0은 불변식 그대로다.
  - 홈 '/'는 WebGPU가 없으면 대체 화면이 뜬다(`HomePour.tsx:147-153`). 390에서 h1이 "Today's puzzle works he…"로 잘린다(`home.css:34-50` nowrap+ellipsis). 7일 지표는 `gpu_unsupported` 22건, landing 92건이다(`docs/daily/metrics/2026-12-03.md`). 이벤트 중복·헤드리스 방문이 섞였을 수 있지만, 홈 방문의 상당 비율이 이 화면을 본다.
  - 폰트: 라이브 HTML에 폰트 preload가 0개다. 해시가 붙은 `/_next/static` woff2·JS가 `max-age=0, must-revalidate`로 나간다(curl). JetBrains는 대체 글꼴 메트릭 보정이 없다(`fonts.css`). 아이콘은 자체 세트(`icons.ts` 39개)라 라이선스 위험이 없다. 다만 메뉴 글리프(`icons.ts:61`)가 '=:'처럼 읽히고, HUD(`HudArt.tsx`)는 viewBox가 섞여 있다.
  - 난도: `difficulty.json` 기준 라이브 17판이 전부 tier intro이고, par 1이 10/17판, 무작위 클리어율 1-6 92%·1-7 61%다. W2 첫 mid는 2-8이다.
- **현재 점수(1회 측정, #229 기준점):**
  - 방법: 새 reviewer 3명(이 프로젝트 이력 없음)에게 익명 캡처 10장을 보였다. 샌드랩 8장(390·1366 × 목록·1-3 첫 화면·2-5 실패·1-1 클리어)과 출시작 앵커 2장을 섞었다. 앵커는 Cut the Rope 3 결과 화면(App Store id997332884, 2023-10 출시, 공식 스크린숏)과 Railbound 플레이 화면(Steam 1967510, 2022-09 출시, 공식 스크린숏)이다.
  - **샌드랩 중앙값 5.0**(24점 평균 5.25, reviewer별 5.0·6.0·5.0, 최솟값 4). 앵커는 9/9/9·8/8/9로 모두 7~9 안이라 reviewer 교체는 0명이다.
  - 장면별 평균: 1366 첫 화면 4.3 · 1366 실패 4.3 · 390 실패 4.3 · 390 첫 화면 5.3 · 1366 클리어 5.3 · 390 클리어 6.0 · 1366 목록 6.0 · 390 목록 6.3. '2026 출시작으로 보이나'는 24표 중 '예' 2표(목록, '인디')다.
  - reviewer 3/3 공통 지적: ① 1366이 '웹 문서 + 작은 게임 창'으로 보인다(Field notes가 위키 같다) ② mono 숫자 칩과 진행 줄이 디버그·장부 같고, 'hit' 칩은 뜻이 모호하다 ③ 클리어·실패 순간에 연출이 없다(갈색 별 메달, 빨간 사각 테 + 토스트 한 줄). 보드를 화면 85%로 키우라는 제안은 보드 크기 불변식(D-1202-13)과 맞지 않아 기록만 한다.
  - 이 측정은 #229 혹평 관문의 기준점으로 쓴다(12-03 라이브, 크롬은 569851c와 같음). PASS 조건(중앙값 ≥7·최솟값 ≥6·기준점 +1.0)에 넣으면 C+D가 **중앙값 +2.0**을 올려야 한다. 측정 시점은 #249 배포 전이다. 실패 장면 문장은 그 뒤 바뀌었다.
- 회의: 프로덕트 기획, 퍼즐·게임 디자인, 아트·UI, 플레이어 경험·성장·SEO, 엔지니어링·성능 5명이 독립 입장을 내고 반론 1라운드를 했다. 반론에서 입장 변경은 15건이다(5명 각 3건).
- 선택:
  - **#227 PR2(C)에 더한다.**
    - (1) **실패 장면:** 원인 판 글자 lead 17 warn-text. 칩은 'hit' 낱말 대신 수치 + warn 링, 점선 테는 실선 pill로 바꾼다. 실패 등장 연출은 원인 칩·판의 6px 흔들림 2회와 원인 아이콘 20px다(퍼즐·아트·엔지니어링·PM·성장 합의, 위치 PR2).
    - 연출 조건(엔지니어링): 보드 조상(`.sl-sp-stage`·`.sl-sp-glass`)에 transform 금지, 새 높이 0(PLATE 안), ≤400ms·reduced-motion 0ms, `qa:blind:selftest` 15/15 재확인.
    - (2) **재질 정리:** `.sl-sp-dunes` 단색 1겹(radial 3→1, bone 대비 ΔL* ≤4), 트레이 받침 그림자 ≤2층, HUD 아이콘 렌더 20 하나로 통일 + stroke 2·round 단언, 메뉴 글리프는 점 없는 3줄. **단언 12** 추가: `.sl-sp-main` 안 box-shadow ≤2층(보드 액자만 ≤3), border-radius 값 ≤5종. 재질 정리는 관문에서 효과를 따로 볼 수 있게 별도 커밋으로 둔다.
  - **#227 PR3(D)에 더한다.**
    - (3) **클리어 연출:** REVEAL ≤900ms 안에서 별이 하나씩 찍힌다(`--sl-star` 채움 + ink 윤곽, 3★일 때만 알갱이). 강도는 판 등급이 아니라 얻은 별 수로 정한다. `fx.ts`·`render/**`는 0줄이다.
    - (4) **Field notes 시각 무게:** 제목 cap 12 + 본문 body 14, 불릿 0, 구분선 ≤1. 문장은 지우지 않는다(SEO 조건 그대로).
    - 관문 미달 때 레버 순서는 ① Field notes·레벨 카드 시각 무게 ② 별 묶음 크기 ③ 주 버튼 높이다.
  - **D-1203-07 명세 정정(재론 아님, 상한 안의 값):**
    - 레벨 카드 열 폭은 1366 ≤307, 1440 ≤264다. 320/280이면 액자(두께 20)를 1px·4px 침범한다. 단언: 카드 right ≤ 액자 left − 12.
    - 390 헤더 44는 cap 16 + title 28이 세로로 꽉 차 여유 0이다. 그래서 눈썹을 h1과 같은 줄에 둔다. 단언: 헤더 자식 bbox ⊆ 44.
    - 1366 클리어의 '레벨 카드 → 결과 판' 교체는 클라이언트 상태에서만 일어난다. 첫 SSR `<main>`에 카드 문장이 남아야 한다.
  - **새 카드 2장:**
    - (a) **홈 WebGPU 대체 화면**(S1, S, 0.5~1일, #227과 다른 파일). 390·360 말줄임 0, h1 24px 또는 한 줄 문장, 'Solve today' 주 pill이 첫 화면 안, 검은 패널은 bone 카드 + 정지 프레임 썸네일, 글자 ≤4단. `HomeAbout` 본문과 홈 350단어는 불변이다. 착수 전에 `gpu_unsupported` 중복을 걷어 실제 비율을 적는다.
    - (b) **폰트 로딩·정적 캐시**(S1, S, PR 2개). PR ① Bricolage 400·700 core preload 2개 + JetBrains 대체 글꼴 `size-adjust`. 최종 픽셀 0 변화라 블라인드 기간에도 머지할 수 있다. PR ② `/_next/static/*` `immutable, max-age=31536000`. 배포 경로라 블라인드 기간 밖에 머지한다.
  - **#228 수락 기준 추가:** /play 목록 글자 ≤5단(12·14·17·24 + 장식 1), 썸네일 테 1px ink-2 이상, 390 첫 화면에 Think(W2) 판 ≥1장.
  - **'난도 쉬움·머리 안 씀'(5명):** 크롬으로는 닫히지 않는다. 판 공급으로 닫는다.
    - ① 2-8 출시(D-1203-10)
    - ② #212 Think 레인·tier 배지를 2-8 출시일에 함께 라이브로 올린다. #212는 `play/` 목록 파일이라 #227 C·D와 겹치지 않는다. #228과는 같은 파일이라 #212 → #228 순서다. 레인 구성(D-1202-12)은 그대로다.
    - ③ 2-9(12-10~11)
    - ④ mid 이상 판 템플릿 ⑥(힌트)에 '목표·힌트 1단 문장에 정답 칸·동작·함정 이름 0' 단언을 둔다.
    - 오너 보고에는 "기존 17판은 입문, 체감 변화는 2-8부터"를 한 줄로 적는다.
  - **순서:** PR1 #247(머지됨) → #216 B → PR2(C) → PR3(D) 브랜치. 혹평 관문(#229)은 C+D 브랜치에서 1회 잰다. 측정은 머지가 아니므로 동결 기간에도 할 수 있다. C·D 머지는 2-8 오너 답 다음 날이다. 그 뒤 #228 → 홈 카드(다른 파일이라 병행 가능). AdSense 예측(12-28 주)은 바뀌지 않는다. 병목은 learn 장문이다.
- 버린 안:
  - PR2·3 범위를 늘리지 않기(PM·아트 1라운드): 기준점 5.0에서 +2.0이 필요하다. 추가분은 같은 파일의 CSS 값과 아이콘 1개이고, 머지는 어차피 오너 답 뒤라 일정 손실이 없다. PM은 반론에서 채택으로 바꿨다.
  - 아이콘 세트 v2 카드(아트 1라운드): 아트가 철회했다. HUD stroke 단언과 메뉴 글리프 교체로 흡수한다.
  - intro 판 별 원판 덜 강조(성장 1라운드): 390 클리어(별 원판 큼) 6.0 > 1366 클리어 5.3이었다. 성장이 철회했다.
  - 보드 확대(reviewer 제안): D-1202-13 불변식. 다시 열려면 결정 회의 안건이 필요하다.
- 반대 의견 기록:
  - 퍼즐은 재질 정리가 reviewer 공통 지적 3개에 없다며 PR2 추가에 반대했다. 진행자는 별도 커밋으로 넣어 관문에서 효과를 분리해 보는 조건으로 채택했다.
  - 아트는 반론에서 재질 정리를 '관문 미달 때 레버'로 내리자고 했다(PM 반대를 수용하려던 것). 같은 라운드에서 PM이 채택으로 바꿔 다수(3)를 따랐다.
  - PM은 폰트 카드가 불필요하다고 봤다(self-host·swap이라). 엔지니어링이 측정한 preload 0·캐시 max-age=0 근거로 채택했다.
- 실행: #227 코멘트(PR2·PR3 추가 수락 기준·명세 정정·연출 조건), #229 코멘트(기준점 5.0·앵커 2장·캡처 세트), #228 코멘트(기준 3줄), #212 코멘트(2-8 출시일 동시 라이브), 새 카드 2장(홈 대체 화면, 폰트·정적 캐시). 원자료: 캡처·점수표·reviewer 원문은 회의 작업 폴더에 두고 #229 코멘트에 요약한다.

## 2026-12-03 D-1203-10 2-8 캡처 대리 준비: #249(#216 A)가 오늘 머지돼 일정을 앞당길 수 있다. 조건 4개가 맞으면 대리는 12-04, 출시 목표 12-08은 유지(최선은 오너 답 당일). preview는 12-04 오전 시험 배포, 블라인드 기간 preview 잠금 (팀 결정 회의 12-03 5회차, 오너 위임)
- 맥락:
  - 12-03 오후 머지: #246(렌더 판독, 출시 조건 ①), #248(좌표), **#249(#216 A, 14:58 KST — 출시 조건 ②의 2-8 최소분)**, #247(#227 PR1, 0픽셀).
  - #218은 main과 충돌(CONFLICTING)이다. 썸네일 재생성과 #237 형식 노트 + `DESIGN_REQUIRED`가 남아 있다.
  - 하네스 24px 변환은 #248에서 동기화됐다(`convert.ts`).
  - 라이브 390 터치 누름 중 돋보기와 대상 칸 표시를 확인했다. 1366에서 도구를 고른 뒤의 호버는 이번에 확인하지 못했다.
  - **preview는 한 번도 배포된 적이 없다.** `deploy-preview.yml`은 workflow_dispatch(confirm=preview) 전용이고 실행 이력이 0건이다. workers.dev 하위 도메인 활성 여부도 확인되지 않았다(인계 11-24:232).
    - Worker는 하나라 다른 ref로 dispatch하면 같은 URL이 덮어써진다.
    - 잡은 샤드 없는 `pnpm test`를 30분 제한으로 돈다.
    - preview는 READ_ONLY라 `POST /api/track`이 403이다. 그래서 오너 세션의 시도·실패 기록이 남지 않는다.
    - /play aside에 'Preview is read-only' 줄이 붙어(`LevelAside.tsx:18`) 하네스 빌드와 한 줄 다르다.
  - pr-guard에는 render 규칙이 없다(#231 미착수). main에 required check가 없어 pr-guard가 실패해도 머지를 못 막는다.
- 회의: D-1203-09와 같은 5명, 같은 회의.
- 선택:
  - **일정(목표, 실제 결과에 따라 바뀐다):**
    | 날짜 | 일 |
    |---|---|
    | 12-03(목) 저녁 | #218 main 병합·충돌 해소 → `gen-level-thumbs` 재생성 → #237 형식 노트 + `DESIGN_REQUIRED` → verify. 2-5 **리허설** 1세션(main, #248·#249 반영, 입력·변환·원인 문장만 확인) |
    | 12-04(금) 오전 | **preview 시험 배포 1회(main ref)** → curl로 확인(GET 200·POST 403·noindex, read-only 줄이 판을 가리지 않음). #218 verify 초록 |
    | 12-04 오후 | #218 고정 빌드(`prepare.mts`) → selftest 15/15 → **2-5 정식 재보정** → **2-8 캡처 대리 3명** → `check.mts`. 이 시점부터 #227 C·D·렌더 머지 동결 + preview 잠금 |
    | 12-04 밤~12-05 | 대리 PASS면 #218 ref로 preview 배포 → 오너 블라인드 요청. 미달이면 D-1203-01 규칙대로 미달 보고 |
    | 오너 답 당일 | '머리 썼다'(2-2 기준선보다 높음)면 출시 PR(최선 12-05~06) |
    | **12-08(화)** | **출시 목표(D-1203-08) 유지** |
    - **앞당기기 조건 4개(모두 충족해야 함):** ① #249 머지(충족) ② #218 rebase·썸네일·verify 초록 ③ 2-5 정식 재보정 통과 ④ preview 시험 배포 성공. 하나라도 빠지면 D-1203-08 원래 표(대리 12-05 오후)로 간다.
    - 대리를 앞당기면 #227 C·D 동결 창도 같이 앞으로 옮겨질 뿐 길어지지 않는다. C·D는 #229 관문 뒤라 비용이 0이다.
  - **2-5 재보정은 2회(퍼즐):** 리허설은 main에서 입력·변환을 본다. 정식은 #218 고정 빌드에서 한다. #249가 2-5 칩·원인 문장을 바꿨으므로 대리가 볼 화면에서 재야 한다.
  - **'원인 일치 ≥2/3' 분모 고정(퍼즐):** 2-8에서 첫 실패를 한 대리 중 대리가 말한 원인과 `failCause`가 일치하는 비율이다. 첫 시도에 클리어한 대리는 분모에서 빼고, '첫 시도 클리어 ≤1/3' 관문이 따로 잡는다. 실패 대리가 1명뿐이면 2-5·2-6 실패를 보조로 기록하되 판정에는 쓰지 않는다.
  - **preview 잠금(엔지니어링):** 블라인드용 배포는 #218 ref 한 번만 한다. 대리 시작~오너 답까지는 다른 ref로 dispatch하는 것을 금지한다. `deploy-preview.yml`에 저장소 변수 `PREVIEW_LOCK` 조건을 두고(#231 범위로 처리), 그 전까지는 스탠드업 스레드에 '잠금 중'을 공지한다.
  - **#231 범위 확장(엔지니어링, 0.25 → 0.5일):** FREEZE=1이면 render 경로에 더해 크롬 경로(`src/ui-next/spill|result|play/**`, `src/components/spill/**`)도 실패로 만든다. 단 0픽셀 PR(토큰·preload)은 `render-exception: zero-pixel` 줄로 통과시킨다. 매시 자동 머지 루틴은 pr-guard 실패를 존중한다. required check 지정은 오너 몫이다.
  - **오너 블라인드 요청 문구(확정, 2-2 기준선과 같은 조건, 해답·의도·장치 이름 0):**
    > 새 판 하나 부탁드립니다: <preview>/play/2-8 — 휴대폰 권장, 15분까지. 힌트·공략(Guide)은 열지 말아 주세요. 시작 전에 화면 녹화를 켜 주세요(프리뷰는 기록이 서버에 남지 않습니다. 화면 아래 'Preview is read-only' 줄은 무시하셔도 됩니다). 끝나면 세 줄만 주세요. ① 깼는지, 몇 번째 시도였는지 ② 머리를 쓴 정도 1~10 ③ 탭한 곳과 다르게 찍힌 적이 있었는지. 이 판 관련 PR·스레드는 답을 보내신 뒤에 봐 주세요.
    - 오너가 #218 코멘트의 설계 요지를 이미 읽었다고 답하면, 그 세션을 '사전 노출'로 표기하고 판정에 적는다.
  - **2-2 기준선(#211 4번)을 먼저 받는다:** 좌표 수정이 라이브에 나갔으므로(#248) 보류 사유가 풀렸다. 2-8 조건 '기준선보다 높다'의 비교값이 2-8 블라인드 전에 있어야 한다. 라이브 링크로 12-03 저녁~12-04에 요청한다.
  - **2-9(#208) 12-04 착수 범위(퍼즐):**
    - 원리 1순위는 '산도 가장 낮은 문으로 간다'다. 2-8 장치와 겹치지 않고, #249의 산 원인 문장 2종으로 원인 일치를 잴 수 있다. 2순위는 '빠듯한 total + 미끼 분지'다. 불·나무 다리는 원인 코드가 없어(`cause.ts:67-74`) 뺀다.
    - 12-04 산출물: 템플릿 7칸 초안(mid 기준 `rules.ts:26` 명시), 지형 초안 2개, M2 1분 필터, explore k=1 ≤6000, 결정적 양 16 salt 폭.
    - 마감: 18시까지 후보 ≤2, 23시까지 M2를 통과한 1안. knower·decoys는 12-05부터. 대리는 #227 C·D가 머지된 빌드에서 한다(D-1203-08 그대로).
- 버린 안:
  - 블라인드에 2-5 → 2-6 손풀기 넣기(성장 반론): 2-2 기준선은 한 판·5분 조건이라 비교가 흔들린다. 퍼즐이 기준선 조건으로 맞추자고 했고 진행자가 택했다.
  - 대리를 12-05 오후 그대로(성장 1라운드): #249가 이미 머지돼 당기지 않을 이유가 없다. 다만 조건 4개를 둔다.
  - preview 계측 열기: READ_ONLY는 오너 11-20 결정이다. 화면 녹화로 대신한다.
- 반대 의견 기록: 성장은 손풀기 판이 실제 신규 경로(Think 레인 2-5→2-6→2-8)와 같아 더 현실적이라고 했다. 기록만 하고, 2-8 출시 뒤 레인 경로 관찰은 일반 지표로 본다.
- 오너 지원 요청(기본안이 있다, 답이 없으면 기본안대로 간다):
  - **2-2 Fuse 블라인드 5분(#211 4번, 라이브 링크, 12-03 저녁~12-04).** 답이 없으면 2-8 블라인드 때 같이 요청한다. 비교값이 없으면 2-8 판정은 '1~10 ≥7'로만 기록한다.
  - **2-8 블라인드 15분(위 문구, 대리 PASS 직후).** 출시 조건 4번이라 기본안이 없다. 답이 올 때까지 출시를 미룬다.
  - **preview 시험 배포가 실패하면 Cloudflare workers.dev 하위 도메인 켜짐 확인(1분).** 성공하면 요청하지 않는다.
  - **main에 pr-guard required check 지정 여부.** 기본안은 지정하지 않고 자동 머지 루틴이 pr-guard 실패를 존중하는 것이다.
- 실행: #186·PR #218 코멘트(일정·조건 4개·rebase/썸네일/노트), #208 코멘트(12-04 범위·원리 1순위), #231 코멘트(범위 확장·PREVIEW_LOCK), #211 코멘트(4번 요청 재개). 회의 기록: #sandlab 12-03 스탠드업 스레드.

## 2026-12-03 D-1203-11 '촌스러움' 정체 돌파: 크롬이 아니라 '장면'이 점수를 움직인다. PR3 1순위는 1366·1440 첫 화면을 문서 속 작은 창에서 게임 무대로 바꾸는 것이고, 관문은 그 장면 점수 4.3→≥5.5다. 블라인드 뒤 렌더는 오너 답 카드가 먼저다 (팀 결정 회의 12-03 6회차, 오너 위임)
- 맥락:
  - 오너 12-03: "/play가 아직 많이 촌스럽다", "전체 수정 계획 세워 디벨롭한 다음 애드센스 제출".
  - #227 PR2(PR #256, HUD·버튼·실패 장면·재질 정리)를 처음 보는 reviewer 3명이 채점했다. **5.0 → 5.0(+0)**, 평균 5.00 → 4.89다. 앵커(데스크톱 Railbound·모바일 Cut the Rope 3 공식 스크린숏)는 8.7·9.0으로 reviewer 교체는 0명이다.
    - 장면별 전→후: 1366·1440 1-3 첫 화면 4.3→4.3, 1366 2-5 실패 5.3→4.3, 390 1-3 첫 화면 5.0→4.7, 390 2-5 실패 5.0→5.3, 클리어는 1366·1440 5.3·390 6.0 그대로.
    - 남은 3/3 지적: 1366·1440이 '웹 문서 + 작은 게임 창', 클리어 연출 없음, 1440 사이드바 L2 상자·힌트 중복. 2/3: 비활성 점선 원형 버튼이 '미완성'.
  - 아트 실측(캡처 PIL):
    - PR2 전후 차이 픽셀은 1366 14~16%·1440 11~13%·390 6~9%이고 전부 보드 밖이다. 보드 rect 안 픽셀이 같으니 점수도 같았다.
    - 보드 안(1-3, 세 폭)은 L* 평균 23, L*<20 면적 70%, 채도 0.5 이상 9%다. 앵커는 L*<20이 7%·0%, 채도 0.5 이상이 89%·69%다.
    - 보드 비율은 1440 26.7% > 1366 14.6%인데 첫 화면 점수는 둘 다 4.3이다. 데스크톱에 공통인 것은 보드 밖 크림 면(L* 90, 채도 0.11)과 위키처럼 보이는 Field notes다.
  - 엔지니어링 확인:
    - 1366 보드 배율은 floor(394/160)=2라 커질 수 없다(`canvas.ts:318`, `chrome.ts:37`, 보드 크기 불변식 D-1202-13).
    - 클리어 연출은 있지만 정지 캡처에 남지 않는다. `fx.ts` `clearPlan('full')`은 zoom 0.06·600ms·shake 3·particles 0이고 wrap transform으로만 적용된다(`SpillPlayer.tsx:449-451`).
    - 렌더 동결(D-1202-11)은 아직 코드로 강제되지 않는다. #231은 OPEN이고 `pr-guard.yml`에는 high-risk·overlap 잡만 있다.
  - #211 오너 패킷(PR #226) 답은 아직 없다.
- 회의: 프로덕트 기획, 퍼즐·게임 디자인, 아트·UI, 플레이어 경험·성장·SEO, 엔지니어링·성능 5명이 근거를 직접 읽고 독립 입장을 냈다. 반론 1라운드에서 입장 변경은 18건(부분 변경 포함)이다.
- 진단(5명 합의): 크롬은 이미 '평균'까지 왔다. 점수를 누르는 것은 큰 순서로 ① 보드 안 명도·채도 ② 보드를 감싼 장면(데스크톱 크림 면 + 문서형 사이드바) ③ 클리어 끝 상태다. ①은 동결 중이라, PR3이 겨눌 수 있는 가장 큰 몫은 ②다. 같은 보드가 390과 데스크톱에서 0.3~0.7 차이 나는 것이 그 몫이다.
- 선택:
  - **PR3(#227 D) 1순위 = 1366·1440 첫 화면을 '게임 무대'로(5명).** 보드 rect·`chrome.ts` 높이 숫자·`render/**`·`fx.ts`는 0줄이다. SEO 문장은 삭제·`hidden`·`<details>` 0이다.
    - **무대 면:** 보드 열과 레벨 카드 열 뒤에 따뜻한 중간 명도 면을 둔다(`.sl-sp-stage`/`.sl-sp-main` 배경 층, absolute + 클립, 새 높이 0). 보드 조상에는 transform·filter·zoom·contain을 쓰지 않는다. 언덕 단색(D-1203-09)은 그대로 둔다.
    - **무대 명도는 PR3이 이미 만들 시안 2안으로 가른다.** 시안 ㉠ = L* 58~66·C* 18~28, 가장자리 비네트 ΔL* ≥−8(PM·퍼즐·PX·엔지니어링). 시안 ㉡ = L* 48~58·C* 18~28, 비네트 −10·최저 L* 38(아트 반론). 어두운 무대(L* <30)는 버린다. 보드 안(L* 23)과 붙어 '검은 구멍'이 되고 액자 경계가 사라진다.
    - **사이드바:** bone 종이로 남기고 무대와 ≥24px 떨어뜨린다. 맨 위 1~2문장은 About 틀 문장이 아니라 그 판의 판별 노트(Notes) 첫 문단이다. About·How to play 틀 문장은 아래로 내린다. 시각 무게는 본문 ink-2, 제목 cap 12로 낮춘다. 문장 삭제는 0이다.
    - **레벨 카드 목표 행:** 장부 글줄 대신 냄비·보석 아이콘 32px + 큰 숫자로 바꾼다. 목표 문장은 HTML 텍스트로 남긴다(aria만으로 처리하지 않음).
    - **클리어 끝 상태(정지 캡처에 남는 것):** 결과 판 안 별은 56px, `--sl-star` 채움, 윗면 하이라이트 L* ≥80, ink 윤곽이다. 별마다 scale 0.6→1.0, 120ms 순차로 찍힌다. 3★일 때만 결과 판 경계 안 알갱이 ≤24개를 쓰고, 전체는 ≤900ms다. 보드 쪽은 `.sl-sp-glass` 테 발광 box-shadow 1층만 쓰고, 기존 한 층을 대체해 액자 ≤3층(단언 [12])을 지킨다. 보드 위 오버레이와 canvas 위 알갱이는 0이다.
    - **3/3·2/3 지적 정리:** 1440 L2 상자·힌트 중복 0(목표 문장은 레벨 카드 한 곳). 비활성 원형의 점선(`controls.css:66-71`)은 실선 1px ink-2 40%로 바꾼다.
  - **PR3 관문:**
    - 시안 채점은 새 reviewer 3명에게 1회 한다. 쓰임은 2안 중 고르기다. 높은 쪽이 1366·1440 1-3 첫 화면 평균 **≥5.5**(기준 4.3)여야 구현한다. 미달이면 수정 1회 뒤 회의로 올린다.
    - 결정적 단언: 1366·1440 첫 화면 L* ≥85 면적 ≤45%(지금 약 85%), 무대 면 ≥ 뷰포트 55%, 준비·실패 상태 보드 조상 computed transform = none, 버튼 dashed 0, 1440 aside+띠 문장 중복 0, `<main>` 단어 수 ≥ PR 전·check:thin 초록, [9] 보드 rect 정확값(`--mutate board|header|scroll`로 빨강 확인), `qa:blind:selftest` 15/15.
    - 최종 관문은 #229(중앙값 ≥7·최솟값 ≥6·+1.0) 그대로이고, C+D 브랜치에서 잰다. 머지 창도 D-1203-07·08 그대로(2-8 오너 답 뒤)다.
  - **블라인드 뒤 보드 렌더 순서:** ① #211 오너 답 카드 1장 → ② `fx.ts` 클리어 카드(cardDelayMs 600→≤400, 정착 뒤 냄비 발광 유지, 냄비 버스트 ≤24, 0.5일) → ③ 물 문법·고인 물 1px 하이라이트.
    - fx 카드는 동결이 풀리면 바로 만들기 시작해도 된다(보드 픽셀 0). 머지는 ①과 직렬로 해 점수 델타를 따로 본다.
    - 답이 '없음'·'전체 스타일'이거나 2-8 출시일(12-08)까지 답이 없으면 ②만 연다. 동결 규칙(D-1202-11)은 그대로다.
    - 팀 추천(오너에게 내는 것, 규칙 아님): 면적 1위인 '배경 + C'(배경 L* 24~28 + 벽 테)다. 카드 안에 흙판 L* 30~38·C* ≥20을 함께 넣자고 제안한다.
    - 모든 렌더 카드에 공통 판독 관문(D-1203-05)과 bench(390 합성 +≤1ms, CPU 4배 p95 ≤16.7ms)를 붙인다.
  - **#231(동결 코드 강제)은 12-04 오전, 대리 시작 전에 머지한다(5명).** 범위는 D-1203-10 그대로(render + 크롬 경로, `render-exception: zero-pixel`, PREVIEW_LOCK)다. 노트·learn·content 파일은 막지 않는다(장문이 AdSense 병목). 정오까지 못 하면 대리는 진행하되, 스탠드업 스레드에 '동결 중'을 공지하고 자동 머지 루틴을 수동으로 멈춘다.
- 버린 안:
  - 렌더를 지금 다시 연다: D-1202-11 위반이고, 블라인드 기간에는 어차피 머지할 수 없다. 시안·측정만 미리 할 수 있다.
  - 어두운 무대 면(PM 1라운드): 보드와 붙어 액자 경계가 사라진다. PM이 반론에서 철회했다.
  - 구현 전 시안 문턱 6.5(PM 1라운드)·6.0(퍼즐 반론): 보드 안 픽셀이 동결된 채 크롬만으로 +2.2를 요구한다. reviewer 편차 ±1.3이라 잡음으로 탈락한다. PR3 관문 ≥5.5와 같은 값으로 맞췄다.
  - fx 카드를 오너 답 카드보다 먼저 머지(PM·아트 반론): 2:3이다. 오너 답이 오면 그 카드가 첫 렌더 범위라는 규칙(D-1202-11·D-1203-05)과 델타 분리를 택했다. 대신 fx 카드의 개발 착수는 막지 않는다.
  - 보드 확대: D-1202-13 불변식. 다시 열지 않는다.
- 반대 의견 기록:
  - 아트는 반론에서 무대 L* 48~58을 냈다. 58~66은 '장면'으로 읽히기엔 밝다는 것이다. 다수(4)는 58~66이라 진행자는 시안 2안으로 실측해 고르게 했다.
  - PM·아트는 fx 카드를 먼저 머지하자고 했다. 0.5일로 작고 오너 답과 무관하다는 이유다.
  - 퍼즐은 시안 사전 문턱 ≥6.0을 유지하자고 했다.
- 실행: #227 코멘트(PR3 방향 메모·관문·단언), #231 코멘트(12-04 오전 머지·정오 대체 절차), #229 코멘트(PR2 +0 결과·PR3 시안 채점 장면), #211 코멘트(팀 추천 배경 C + 흙 L*). 회의 기록: #sandlab 12-03 스탠드업 스레드. 원자료: 회의 작업 폴더(1·2라운드 원문), PR2 점수표.

## 2026-12-03 D-1203-12 '머리 쓰는 판' 공급과 판정: 주 2판 하한, 주 3판은 2-9가 착수→출시 ≤5일을 입증한 뒤. 판정은 솔버 + 캡처 대리 + 오너 3층이고, 새 판은 고유 Notes·이웃 유사도를 출시 조건으로 묶어 AdSense 콘텐츠 증거로 쓴다 (팀 결정 회의 12-03 6회차, 오너 위임)
- 맥락:
  - 오너 12-03: "난도 너무 쉽고 머리 안 씀".
  - `difficulty.json`: 라이브 17판이 전부 tier intro다. par 1이 10판이고, W2 7판 중 6판이 par 1이다. W2에서 더 짧은 해 시도가 1회를 넘는 판은 2-2(4,327)뿐이다. 무작위 클리어는 1-6 92.3%(24/26)·1-7 61%다. 17판 모두 knower가 null이라 M3를 실측한 적이 없다.
  - `rules.ts` 주석: 기존 판에 tier를 적으면 lh가 바뀌어 기록·공유가 깨진다. 기존 판을 어렵게 고치는 길은 막혀 있다(D-1202-03). 남은 길은 새 판 공급과 Think 레인(#212)이다.
  - PR #218(2-8) v9: M2 0.5%(1/195)·M3 6.7%·TA 0/16. 앞선 재설계 1은 기계 관문을 모두 통과하고도 대리가 첫 시도에 2/3 클리어했다. 기계 수치는 필요조건일 뿐이다.
  - 7일 지표(`docs/daily/metrics/2026-12-03.md`): challenge_clear 79, challenge_fail 15다. 첫 클리어는 1-1 13 → 1-5 2 → 2-1 1이다. 쉬운데도 이탈이 일어난다.
  - 처리량(엔지니어링): 측정은 약 27시뮬/s(8워커, `difficulty-tiers.md:51`)다. M2 필터 약 37초, mid 전체 측정 6~10분이라 연산은 병목이 아니다. 병목은 직렬 구간이다. PR verify 로컬 약 40분 + CI 30분, 캡처 대리 3명, 재보정, 블라인드 동결 창이 차례로 붙는다.
  - AdSense(D-1203-06): 판 수는 제출 조건이 아니고 병목은 learn 장문이다. /play/2-2~2-7 본문은 197~219단어(W2 Jaccard 최대 0.53, 2-6↔2-7)였다. 라이브 `<main>`은 /play/1-3 381·/play/2-5 580단어(PX curl, 12-03)다.
- 회의: D-1203-11과 같은 5명, 같은 회의.
- 선택:
  - **공급 속도(5명):** 주 2판 하한을 고정한다(D-1203-04·08 그대로). 주 3판은 12-14주부터, 2-9가 '설계 착수 → 출시 ≤5일'을 입증했을 때만 시도한다. 기준을 낮춰 판 수를 채우지 않는다. 미달 판을 intro로 내려 숫자를 채우지도 않는다.
    - 목표(관문 아님): 12-28 주(AdSense 예측 주)까지 라이브 mid 이상 4판(2-8·2-9·2-10·2-11)이다. 12-21은 최선안이다.
    - 일정: 2-8 12-08(D-1203-08·10 그대로) → 2-9 12-10~11(원리 1순위 '산도 가장 낮은 문', D-1203-10) → 2-10(2-8 거울)·2-11은 12-14주다. 2-10 착수는 2-8 오너 블라인드 뒤다.
    - #212 Think 레인·tier 배지는 2-8 출시일에 함께 올린다(D-1203-09 그대로).
  - **'머리 쓰는 판' 판정 = 세 층 모두 PASS:**
    - (a) 솔버: `rules.ts` mid 기준 그대로다(par ≥2, par−1 전수 클리어 0, M2 ≤5%, knower ≥10개(KNOWER_MIN)로 ≤15%, decoy ≥40%, 등록 decoy 첫 직관 수 실패). **새 판은 knower를 실측해야 한다(null 금지).**
    - (b) 캡처 대리 3명(D-1203-02): 첫 시도 클리어 ≤1/3, 8시도 안 클리어 ≥2/3, 원인 일치 ≥2/3(분모 D-1203-10).
    - (c) 오너 블라인드: 2-2 기준선보다 높음, 기준선이 없으면 ≥7(D-1203-10 그대로).
    - 기록만 하는 지표(관문 아님): M2 ≤2% 설계 목표(2-7이 8.7%에서 첫 시도에 깨졌다), '왜 됐나' 설명에 인과 2단계 이상인 대리 수, 첫 Run까지 시간, 클리어까지 시도 수. 2-8·2-9 두 판의 데이터를 본 뒤 승격 여부를 회의에 올린다. 2-8 출시 조건(D-1203-08)은 바꾸지 않는다.
  - **새 판 출시 수락 기준 추가(2-9부터):**
    - 그 판 `<main>` 본문 ≥320단어, 판 고유 Notes(함정 첫 수·솔버 수치·첫 실패 설명) 포함.
    - 이웃 판과의 Jaccard ≤0.35(vitest).
    - 첫 프레임 시선 순서(미끼 > 함정)는 공통 판독 관문으로 확인한다.
    - 대리가 말한 인과 설명은 Notes 고유 문단의 재료로 다시 쓴다. 대리 원문 복사는 하지 않는다.
  - **AdSense와의 관계:** mid 판은 제출 조건이 아니다(D-1203-06 그대로). 다만 위 수락 기준으로 새 판 하나하나가 '고유 콘텐츠' 증거가 된다. intro 판을 늘리면 '머리 안 씀'과 얇은 틀 페이지가 함께 늘어나므로 하지 않는다.
    - 해석 명시(D-1203-06 보충, 재론 아님): 새 레벨 페이지 1개 추가는 '대규모 본문 변경'에 넣지 않는다. 넣으면 재크롤 시계가 판마다 리셋된다.
  - **처리량 자동화 카드 1장(S3, ready):** ① `difficulty --as mid`·썸네일·`check.mts`를 한 명령 레벨 관문으로 묶고 PR 본문 수치를 자동 생성 ② 후보 salt·지형 변형을 밤사이 일괄 M2 필터 ③ 캡처 대리 3세션을 포트를 나눠 병렬로. 주 3판 입증의 전제 조건이다. 블라인드 기간에도 진행할 수 있다(scripts만, 렌더·크롬 0).
  - 오너 보고 한 줄: "기존 17판은 입문이라 체감 변화는 2-8(12-08)부터, 12-28 주까지 생각하는 판 4판이 목표입니다."
- 버린 안:
  - 주 3~4판을 지금 목표로(퍼즐 1라운드): S3 칸은 하루 1개이고 PR당 검증 70분+와 대리가 붙는다. 퍼즐이 반론에서 PM 조건으로 바꿨다.
  - 기존 판 par 올리기: D-1202-03 금지(lh·기록·공유 깨짐).
  - '인과 2단계 ≥2명'을 지금 관문으로: 자유 서술이라 기계 판정이 안 된다(엔지니어링). 2판 데이터 뒤 회의에서 정한다.
  - AdSense를 위해 판 수를 늘린다: 비슷한 판이 Jaccard를 올려 scaled content로 읽힐 위험이 있다. 병목은 장문이다.
- 반대 의견 기록:
  - 엔지니어링은 연산 여유를 근거로 12-14주 주 3판을 무조건 시도하자고 했다가 PM 조건으로 양보했다.
  - PX·아트는 '인과 2단계'를 지금 관문에 넣자는 데 찬성했다(기록만으로 결정, 3:2).
- 실행: #208 코멘트(수락 기준 추가·knower 실측·기록 지표), #212 코멘트(2-8 출시일 동시, 변경 없음 확인), 새 카드 1장(레벨 관문 자동화). 회의 기록: #sandlab 12-03 스탠드업 스레드.
- 오너 지원 요청(기본안이 있다, 답이 없으면 기본안대로 간다):
  - **#211 오너 패킷 답(PR #226 문서, 10분).** 팀 추천은 '배경 + C'(+흙판 명도)다. 답이 없으면 렌더 동결을 유지하고 블라인드 뒤에는 fx 카드만 연다.
  - **2-2·2-8 블라인드는 D-1203-10 요청 그대로**(새 요청 없음).
  - 새 결제·계정·키·외부 게시·AdSense 재심사 버튼 요청은 이번 회의에 없다.

## 2026-12-03 D-1203-13 데스크톱 첫 화면 관문 미달(4.5): D-1203-11 ③을 조건부로 푼다. 노트를 데스크톱 첫 화면 아래로 내리는 배치를 허용하되, 확정은 같은 회차 3안 비교로 한다. PR3(6ba9ef2)은 기준점으로 고정하고 반복은 그 위 `card/227-pr3b`에서 한다. 관문 ≥5.5는 그대로다 (팀 결정 회의 12-03 7회차, 오너 위임)
- 맥락:
  - #227 PR3(브랜치 `card/227-pr3-layout` 6ba9ef2, 권한 문제로 PR 미생성)의 최종 채점(새 reviewer 3명, D-1203-09 방식): 1366·1440 첫 화면 4.00→**4.50**(관문 ≥5.5 미달), 통합 중앙값 4→5, 390 클리어 5.3→6.0. 단언 492/492, PR2 빌드는 같은 단언에서 350/492다.
  - 4회 반복의 1366·1440 첫 화면 평균: 1회차(노트 첫 화면 아래) 5.3, 2회차(노트 아래) 5.0, 3회차 시안 ㉠(사이드바 유지) 5.0, 최종(사이드바 유지 + 수정 1회) 4.5. 회차마다 reviewer가 달라 '전' 기준점이 4.04~4.70으로 흔들린다. 따라서 '노트 아래 5.0 > 유지 4.5'는 편차 안이다(PM 지적, 아트가 1라운드 근거를 철회).
  - reviewer 12/12 공통 지적은 '오른쪽 장문 사이드바 = 웹 문서'다. 9/12는 보드 안(물 '픽셀 노이즈', 빈 흙면, 캐릭터 없음)을 짚었다. 보드 안은 렌더 동결 영역이다.
  - 아트 실측(첫 화면 크롭 PIL): 오른쪽 열은 첫 화면의 24.6%(1366)·23.3%(1440)이고 L* 90, L*≥85 면적 92%다. 보드 rect 픽셀은 PR2·2회차·최종이 같다(L* 23.1, L*<20 69.8%). 2회차는 노트가 빠진 오른쪽 336px를 빈 하늘(L* 89)과 해 원반으로 남겼다.
  - SEO 실측(PX·PM·엔지니어링·퍼즐 각자):
    - `<aside class="sl-sp-aside">`는 빌드와 라이브 모두 `<main>` 안에 있다. `<main>` 단어 수(check:thin 계산식)는 PR3 빌드 1-3 339(그중 aside 291, 86%)·2-5 541, 라이브 1-3 333·2-5 533이다. 헤딩 구조(h1 1·h2 6)는 빌드와 라이브가 같다.
    - PR3은 900px 이상에서 `display:contents` + `order`로 순서만 바꾼다(`spill.css:1360-1384`). 390은 `.sl-sp-main{height:100dvh}` 뒤에 aside가 와서 노트가 이미 첫 화면 아래다. Google은 모바일 화면 기준으로 색인한다.
    - 라이브 sitemap 64쪽에서 `<main>` 없는 쪽 0, 300단어 미만 0이다. PR3 트리 `thin.mjs`는 최대 Jaccard 0.334, FAIL 0이다.
    - Google 공개 문서: 모바일 우선 색인은 데스크톱과 같은 콘텐츠를 요구하고 '상호작용 뒤 지연 로드 금지'라고 쓴다. page layout 알고리즘의 대상은 첫 화면의 광고 과다다. AdSense 두 번의 반려 사유는 배치가 아니라 콘텐츠 가치였다(D-1203-06).
  - 엔지니어링: 2회차 코드는 git에 남아 있지 않아 다시 구현해야 한다. 2회차 로그에서 [9] 보드 rect는 유지됐다(254/254). 비용은 반나절이다. #259 동결 가드가 PR3 파일(result.css·play.css·controls.css)을 동결 대상으로 잡으므로 블라인드 중에는 어느 안이든 머지할 수 없다.
- 회의: 프로덕트 기획, 퍼즐·게임 디자인, 아트·UI, 플레이어 경험·성장·SEO, 엔지니어링·성능 5명이 근거를 직접 읽고 독립 입장을 냈다. 반론 1라운드에서 입장 변경은 19건이다(부분 변경 포함).
- 선택:
  - **D-1203-11 ③ 재검토 — 조건부 해제(5명).** 데스크톱(≥900)에서 노트(aside)를 첫 화면 아래 일반 흐름에 두는 배치를 허용한다. **확정은 같은 회차 3안 비교에서 ㉯ 또는 ㉰가 ㉮보다 높을 때다.** 아니면 ③(사이드바 첫 화면 유지)으로 돌아간다.
    - SEO 조건(전부 단언): DOM 이동·문장 삭제·`hidden`·`<details>`·`display:none`·상호작용 뒤 로드 0. `<main>` 단어 수 ≥ PR3 빌드, check:thin 초록. 390 스크린숏 diff 0(모바일 색인 대상 불변의 증거). h1과 목표 한 줄은 첫 화면에 남긴다. 'Field notes ↓'는 토글이 아니라 기존 `#field-notes`(`SpillHud.tsx:529`)로 가는 `<a href>` 앵커다. aside 안 `order:-3/-2`를 지워 읽기·Tab 순서를 DOM 순서와 같게 한다.
  - **PR3 상태(5명):** 6ba9ef2를 기준점 자산으로 고정한다. 권한이 오면 draft PR로 열고 `blocked` 라벨과 본문 맨 위 '관문 미달(4.5 < 5.5)'을 단다. '완료'로 보고하지 않고 #227은 닫지 않는다. 미달 상태 머지는 하지 않는다.
  - **다음 반복 = `card/227-pr3b`(PR3 위에 쌓음).** 한 회차에 새 reviewer 3명이 3안을 함께 채점한다. 기준점 흔들림을 없애기 위해서다.
    - ㉮ PR3 최종(6ba9ef2 빌드 그대로)
    - ㉯ 노트만 첫 화면 아래로(1변수 — 노트 위치의 몫)
    - ㉰ ㉯ + 무대 채움: 무대 면 ≥ 뷰포트 88%(지금 67.8%·69.9%), 첫 화면 L*≥85 ≤15%(지금 44.5%·38.4%), L*≥95 점광원(해 원반) 0, 오른쪽 짝 카드는 왼쪽 카드와 같은 폭(1366 307·1440 264)·같은 top으로 액자 대칭. 헤더 크림 띠는 **배경만** 무대에 합친다(헤더 높이 변경 금지 — [9] `--mutate header`).
    - 관문: 1366·1440 첫 화면 평균 **≥5.5(절대값)**. 같은 회차 ㉮ 대비 델타도 함께 기록한다. 미달이면 수정 2회까지, 그래도 미달이면 회의로 올린다. #229 최종 관문(중앙값 ≥7·최솟값 ≥6·+1.0)은 그대로다.
    - 추가 단언(스크롤 전환 위험, 엔지니어링·PM·퍼즐·PX): [9] 보드 rect 정확값, 1366×768에서 결과 판·실패 판이 뷰포트 안, Space·방향키가 페이지를 스크롤하지 않음, Retry·Next 뒤 scroll top 0, 앵커 이동 뒤 포커스가 노트에 갇히지 않음, 뒤로가기 스크롤 복원, 무대 하단 경계, 첫 화면 CLS 0, `qa:blind:selftest` 15/15. 캡처 대리 하네스의 픽셀→타일 변환은 2-9 대리 전에 2-5 보정 1회로 다시 확인한다.
    - 넣지 않는 것: Hint를 첫 화면에 늘 보이는 카드로 두기(힌트 게이트 HINT_AT [2,4] 우회 — 퍼즐), 마스코트, `render/**`·`fx.ts`·보드 rect·`chrome.ts` 숫자.
  - **보드 안 렌더 순서는 D-1203-11 그대로(5명):** ① #211 오너 답 카드 → ② `fx.ts` 클리어 카드 → ③ 물 문법. 아트 실측으로 보면 빈 흙면의 원인은 흙 L* 10.7·질감 잔차 0.42~0.50(보드의 70%)이다. '픽셀 노이즈'는 준비 상태 물이 아니라 낙하 물줄기가 2px 셀로 끊기는 것이다(③ 물 문법의 범위).
  - **캐릭터·마스코트: 지금 하지 않는다(5명).** 관문 장면(1-3 준비)에는 나오지 않고 결과·실패 판에만 뜬다. 추정 효과는 클리어·실패 +0.2~0.4, 관문 장면 0이다. 보드 위에 두면 셀을 가리고 시선을 물과 다투게 해 판독 관문·원인 일치를 해친다. 오버레이 0(D-1203-11)과도 충돌한다. 블라인드 뒤 아트 카드 후보로 백로그에 둔다. 조건: 결과·실패 DOM에만, 보드 위 0, bench·판독 관문, 결과 판 정지 시안 1장을 같은 회차 쌍 비교로 먼저 잰다.
  - **PR3(+3b)은 '대규모 본문 변경'이다(PM·엔지니어링 반론, PX 동의).** 노트 이동 자체는 DOM 문장을 바꾸지 않는다. 그러나 PR3이 모든 /play의 About('Your goal / Watch out')·Stars('Beat par on …') 문장과 W1 단어 수를 바꾼다. 그래서 #227 스택은 check:live 7일 연속 초록과 오너 URL 검사보다 **먼저** 머지해야 한다. 관문을 통과하면 동결이 풀리는 대로 바로 머지한다.
- 버린 안:
  - PR3을 관문 미달 명시 머지 후보로 대기(PM 1라운드): 미달 상태 머지는 관문을 무력화한다. #259 때문에 블라인드 중에는 실익도 없다. PM이 반론에서 철회했다.
  - 같은 브랜치에서 반복(퍼즐·아트·PX 1라운드): 같은 회차 비교의 기준 빌드 ㉮가 덮인다.
  - 노트 아래만 단독 처방(PX 1라운드 '1변수만'): 2회차도 5.0으로 5.5에 못 미쳤다. ㉯를 중간안으로 두어 델타 분리는 지킨다.
  - ③ 해제를 지금 확정: 측정 근거가 편차 안이다. 12/12 정성 합의만으로는 결정을 뒤집지 않는다.
- 반대 의견 기록:
  - 퍼즐은 Hint 카드를 첫 화면에 늘 보이게 두는 데 반대했다(채택). PM은 그 안을 철회했다.
  - 아트는 ㉰ 미달이면 무대 ㉡(L* 55) 변형을 1회 시도하자고 했다. 수정 2회 안에서 허용한다.
- 실행: #227 코멘트(3b 방향 메모·3안 채점·단언), #229 코멘트(같은 회차 3안 채점 방식). 회의 기록: #sandlab 12-03 스탠드업 스레드. 원자료: 회의 작업 폴더(1·2라운드 원문), PR3 점수표 4회분.

## 2026-12-03 D-1203-14 '머리 쓰는 판' 파이프라인: 2-9는 원인 코드 분화와 knower 재측정을 대리의 선행 조건으로 둔다. level:gate에 '등록 함정 원인 코드 ≥2종' FAIL 검사를 넣는다. 2-11 착수는 12-08 뒤다. AdSense 예측 12-28 주는 유지하고 #227 머지가 경로 위에 있다 (팀 결정 회의 12-03 7회차, 오너 위임)
- 맥락:
  - PR #262(2-9 Low Door, blocked, base = 2-8 브랜치): 기계 관문 PASS(par 2, M1 0/358, M2 1/354 = 0.3%, knower 1/15 = 6.7%, decoy 3종 0/356, `<main>` 763단어, Jaccard 최대 0.157). 그러나 무행동·탭만·등록 함정 3개가 전부 data-cause `bad` 하나다.
  - 원인 일치(D-1203-03·10)는 대리 발화와 `data-cause`를 비교한다. 원인이 한 종류면 "물이 해골에 갔다"만 말해도 일치가 된다. 거짓 양성이고 아하 ②(산의 행방)를 재지 못한다(퍼즐).
  - `src/lib/spill/client/cause.ts:121-125`는 `bad`를 acidGone·gateWet로만 나눈다. 고인 산은 살아 있어 `bad-acid`가 켜지지 않는다. data-cause는 `SpillHud.tsx:253`이 그대로 넘기므로 UI 파일 변경은 0이다. cause.ts는 #259 동결 경로 밖이다(엔지니어링).
  - knower 1/15는 지도·규칙 문장까지 준 조건에서 잰 값이다. 390 시작 캡처만 준 2-8과 조건이 달라 비교할 수 없다. 주안 7/15가 한 아이디어로 몰렸다.
  - `pnpm level:gate`(#260, f4c6179) 연산은 27시뮬/s다. M2 약 37초, verify 약 11분이다. #260 `gate.test.ts`는 '라이브 판 전부 mid FAIL'을 전제로 해서 2-8이 들어오면 깨진다(#262 본문).
  - AdSense 준비도(PX 실측): learn 장문 main 6편(라이브 sitemap 6편과 일치) + OPEN #242~#245 4편 = 10편. 도식 조건 충족. 라이브 얇은 페이지 0(12-03 이전 18·8에서). 남은 것: check:live 7일 연속 초록(#230 OPEN), 오너 URL 검사, 색인 ≥80%(장문 4편은 새 URL), #227 머지(D-1203-13 '대규모 본문 변경').
- 회의: D-1203-13과 같은 5명, 같은 회의.
- 선택:
  - **2-8:** 12-04 대리, 12-08 출시 목표 그대로(D-1203-08·10). `gate.test.ts`의 '라이브 전부 mid FAIL' 전제는 2-8 출시 PR에서 함께 고친다(5명).
  - **2-9 원인 분화(5명):** `cause.ts`에 '산이 남아 있고 목표 밖에서 정지(고임)' 일반 관찰과 새 원인 코드(예: `bad-acid-pooled`)를 더한다. 판 좌표 하드코딩 0, L2 금지어 테스트 통과, 시뮬·해시 불변 확인. 동결 경로 밖이라 블라인드 중에도 머지할 수 있다. 머지 조건은 2-8 함정별 원인 코드 고정 회귀 테스트다. 지형을 고쳐 기존 원인 코드에 맞추는 안은 버린다(M2·knower 전부 재측정, 원리 훼손).
  - **knower 재측정(5명):** 2-8과 같은 조건(390 시작 캡처만)으로 새 세션에서 ≥20개를 잰다. 측정 조건을 `difficulty.json` 메타로 남긴다. 원인 분화 PR의 해시 확인과는 별개로 둘 다 한다. 2-9 캡처 대리는 원인 분화·재측정 뒤, 2-8 출시 뒤(base 체인)이고 목표 12-10~11은 그대로다.
  - **level:gate 보강(새 카드 #263, scripts만):**
    - '등록 함정 원인 코드 종류 ≥2'를 **FAIL** 검사로 둔다. 2-9부터 적용한다. 원인 일치의 거짓 양성을 막는 유일한 기계 장치라서 경고로 두지 않는다(퍼즐 → 4명 동의).
    - 첫 프레임 시각 **경고**(PASS/FAIL 아님): 썸네일 PNG(`public/ui-next/levels/*.png`) 기준 L*<20 ≤55%, 단일 빈 흙 덩어리 ≤ 보드 25%. 렌더는 동결이지만 판 구성은 아니다. 빈 흙을 줄이면 같은 렌더로도 대비가 오른다(아트).
  - **2-10·2-11:** 2-10(2-8 거울) 착수는 2-8 오너 블라인드 뒤로 그대로다(D-1203-12). **2-11 종이 설계와 M2 후보 필터는 12-08 뒤, 코드 PR은 12-14주다**(3:2). 12-04~08에는 대리·2-8 출시·`gate.test.ts` 수정이 줄줄이 이어진다. 후보 선별 기준에 '함정이 기존 원인 코드로 자연히 갈리는가'를 넣는다. 원리 후보는 '두 냄비 분배 경주'(퍼즐, `dry-split`·`gates`로 분화)다.
  - **AdSense:** 12-28 주 예측을 유지한다. 순서는 장문 4편 머지 → #230 check:live 12-05 가동(7일 → 12-12) → #227 스택 머지(관문 통과 시) → 재크롤 → 오너 URL 검사·색인 ≥80%다. 가장 큰 위험은 #227 관문 미달이 12-09 이후로 이어지는 것이다. 그때는 회의에서 문장 변경분을 분리 머지할지 정한다. 기준은 낮추지 않는다. 판 수는 제출 조건이 아니다(D-1203-06·12 그대로).
- 버린 안:
  - 원인 분화는 시뮬 불변이니 knower 재실행 없이 해시만 확인(PM 1라운드): 재측정 이유는 원인 분화가 아니라 표본 조건이다. PM이 반론에서 바꿨다.
  - 2-11 M2 필터를 12-05부터(퍼즐·PX 반론): S3 칸과 사람 손이 2-8 출시 직렬 구간에 묶인다(PM·아트·엔지니어링).
  - '원인 코드 ≥2'를 경고로: 대리 관문 거짓 양성이 남는다.
- 반대 의견 기록:
  - 퍼즐·PX는 2-11 M2 후보 필터를 12-05부터 돌리자고 했다(scripts만, 주 3판 입증 데이터). 2:3.
  - 엔지니어링은 'level:gate 원인 코드 검사'를 2-9부터 적용하자는 조건을 붙였다(채택).
- 실행: #208 코멘트(원인 분화·knower 재측정·2-11 일정), #262 코멘트(대리 선행 조건), 새 카드 #263(level:gate 원인 코드 FAIL·시각 경고), #230 코멘트(12-05 가동 요청). 회의 기록: #sandlab 12-03 스탠드업 스레드.
- 오너 지원 요청(기본안이 있다, 답이 없으면 기본안대로 간다):
  - **#227 PR3 PR 생성 권한.** draft PR로 열고 `blocked` 라벨을 다는 데 필요하다. 답이 없으면 브랜치(6ba9ef2)와 본문 초안을 그대로 두고 3b 반복을 진행한다.
  - **#211 오너 패킷 답(PR #226, 10분)**은 D-1203-11 요청 그대로다. 답이 없으면 동결을 유지하고 블라인드 뒤에는 fx 카드만 연다.
  - 2-2·2-8 블라인드는 D-1203-10 요청 그대로다. 새 결제·계정·키·외부 게시·AdSense 재심사 버튼 요청은 없다.

## 2026-12-04 D-1204-01 블라인드 뒤 머지·렌더 로드맵: 2-8 출시 PR이 먼저, 그다음 #227 스택(PR2+PR3+PR3b)을 #256 한 PR로 main에 한 번 넣는다. #229 최종 판정은 머지 전 통합 후보(RC) 고정 SHA로 재고 기록만 한다. 'HUD 평면' 지적은 PR4가 맡는다. #211 답 마감은 12-10 18시이고, 답이 없으면 fx 클리어 카드를 2-9 대리 뒤(12-12 이후)에 머지한다 (팀 결정 회의 12-04 1회차, 오너 위임)
- 맥락:
  - #227 PR3b(`card/227-pr3b` dc2c71d, base PR3 6ba9ef2, PR 미생성) 같은 회차 3안 채점(새 reviewer 3명, 앵커 9/9): 1366·1440 첫 화면 ㉮ 4.00 · ㉯ 5.00 · ㉰ **6.00**. D-1203-13 관문 ≥5.5를 통과했다. 데스크톱 6장면 ㉰ 중앙값 6·최솟값 6, 390 3장면 6.0이다. 수정 2회 중 1회를 썼다.
  - 남은 3/3 지적: ① HUD 카드·별 목록·결과 타일이 '평면 SaaS 카드' ② 보드 안 단조로움·연출 없음(렌더 동결 영역). '2026 출시작?' 예는 앵커 6/6, 샌드랩 0/63이다.
  - 아트 실측(fill2 캡처 PIL): 레벨 카드 L* 82.6·평탄도(중앙값 ±2 L* 안 픽셀 비율) 86%, 별 카드 93%, 결과 판 L* 93.1·통계 타일 91.6이다. 준비 판(사암 82.6)과 결과 판(크림)의 L* 차는 10.5다. 서체는 Bricolage Grotesque·JetBrains Mono 둘뿐이다.
  - 엔지니어링·PM·퍼즐 실측(`git merge-tree`): PR2 최신 326426c + PR3b, main + PR3b, main + PR2 + PR3b, 스택 + #218(2-8) 모두 충돌 0이다. #218과 스택이 함께 바꾸는 파일은 0개다. PR3b 자체 diff(6ba9ef2→dc2c71d)는 6파일이다. main 대비 스택은 50파일이고 그중 동결 경로가 21개, `render/**`는 0개다.
  - 의미 충돌 1건: PR2의 326426c(모바일 Run 최소 폭 104px, `spill.css` `:not([data-desk])`)가 PR3b 390 채점 캡처에 없다. 데스크톱 그림은 바뀌지 않는다.
  - `ci.yml`·`pr-guard.yml`·`render-guard.yml`은 `pull_request: branches: [main]`(+ ci는 `workflow_dispatch`)이다. base가 PR 브랜치인 스택 PR에는 CI가 돌지 않는다.
  - #259 동결 가드가 켜져 있다(main `.github/blind-freeze` RENDER_FREEZE=1). 해제(=0) 뒤에도 `render/**`는 `render-card` 라벨이 필요하다. #211 오너 패킷(PR #226) 답은 없다.
- 회의: 프로덕트 기획, 퍼즐·게임 디자인, 아트·UI, 플레이어 경험·성장·SEO, 엔지니어링·성능 5명이 근거를 직접 읽고 독립 입장을 냈다. 반론 1라운드에서 입장 변경은 22건이다(부분 변경 포함).
- 선택:
  - **머지 형태(4:1).** 2-8 출시 PR(#218)을 먼저 머지한다. 그다음 #227 스택을 #256 한 PR로 main에 **한 번** 넣는다.
    - 지금(동결 중) `card/227-stack`을 만든다. PR2 최신(326426c)에 PR3b(dc2c71d)를 **merge**하고 rebase는 금지한다. 채점 SHA 6ba9ef2·dc2c71d를 보존하기 위해서다.
    - CI 증거는 `gh workflow run ci --ref card/227-stack`으로 남긴다. 동결 해제 당일 #256 head를 이 브랜치로 옮긴다. 리뷰는 커밋 단위(PR2는 리뷰 끝, 새로 볼 것은 PR3·PR3b 커밋)로 한다.
    - 이유: main 머지가 곧 배포다. PR3만 따로 머지하면 관문 미달(4.5) 상태가 라이브에 오른다(D-1203-13). 한 번 넣으면 '대규모 본문 변경일'(D-1204-02 T)도 하나가 된다.
    - 2-8을 먼저 넣는 이유: 스택이 결과 판 타이밍(`model.ts` REVEAL·별 간격)을 바꾸므로, 블라인드로 잰 빌드와 출시 빌드가 같아야 한다.
  - **스택 머지 조건(5명).**
    - 1366·1440 12장이 fill2 캡처와 픽셀 diff 0이다.
    - 390 6장은 RC로 [16] 기준 이미지를 다시 만든다. Run 트레이 rect 밖은 diff 0이다. 트레이 안은 Run ≥104px·글자 잘림 0·버튼 겹침 0을 단언하고 아트가 눈으로 확인한다.
    - board-size 60/60, [9] 66/66, play-chrome-e2e 전부 초록, CI 초록, `pr-guard/render` 초록(동결 해제 + 2-8 오너 답 뒤)이다.
  - **#229 최종 판정(5명).** 머지 **전**에 RC(`card/227-stack` HEAD) 고정 SHA preview로, 새 reviewer 3명·앵커 포함·D-1203-09 방식으로 잰다.
    - 결과는 기록만 하고 머지·제출을 막지 않는다(D-1203-06). PR4의 기준점으로 쓴다.
    - dc2c71d 빌드로는 재지 않는다. Run 104가 빠져 있어 출시 빌드가 아니기 때문이다. 오늘 16:07 슬롯까지 RC가 준비되지 않으면 슬롯을 미룬다.
    - 머지 뒤 main과 RC의 diff가 #218 파일뿐인지 기록한다('잰 빌드 = 출시 빌드').
  - **'HUD 평면 SaaS' 지적 = PR4(5명).** PR3b 수정 2회차로 하지 않는다. 통과한 측정 자산(6.00)을 건드리면 기준점이 움직이기 때문이다. PR4는 `card/227-stack` 위 새 브랜치 `card/227-pr4-hud`다. 범위는 게임 디스플레이 서체(OFL, woff2 +40KB 이하, preload 1), 카드 두께·결, 별 배지, 결과 판을 사암 재질로 통일, 통계 타일 아이콘화다.
    - 사람 관문: 같은 회차 RC 대 PR4, 새 reviewer 3명이 9장면을 채점한다. 9장면 중앙값 ≥6.5 그리고 RC보다 +0.5 이상, 1366·1440 첫 화면 평균 ≥6.5, 최솟값 ≥ RC 최솟값.
    - 기계 관문: 카드 평탄도 ≤60%(지금 86~93%), 결과 판과 준비 판 L* 차 ≤3, 서버 `<main>` 바이트 동일, CLS 0, board-size 60/60, 5초 판독 전원 정답(아이콘이 재질 6종 글리프와 닮지 않음), check:contrast 초록.
    - #229 ≥7은 목표로 두고 PR4 관문으로 쓰지 않는다(퍼즐이 철회해 5명). 쓰면 D-1203-06이 버린 '혹평 PASS 차단'이 되살아나고, 390은 보드 렌더 없이 7에 닿기 어려워 PR4가 렌더에 묶인다.
  - **보드 안 렌더(4:1, 마감은 5명).** #211 답 마감은 **12-10(목) 18시**다. 답이 없으면 D-1203-11·14 기본안대로 fx 클리어 카드부터 간다. 물 문법·흙 명도는 오너 답 뒤다.
    - fx 머지 창: 2-9 캡처 대리(12-10~11)가 끝난 뒤(≥12-12). 기준 빌드를 섞지 않는다. 퍼즐은 '대리는 고정 SHA라 오염 없음'으로 철회했다.
    - fx 관문(위원 안의 합집합, 전부 측정 가능):
      - 결과 카드가 뜰 때 마지막 냄비 latch 완료(`fx.ts:86` 카드 지연을 줄이면 확인)
      - 390 결과 시트가 냄비 rect를 가리지 않음
      - `qa:blind:selftest` 15/15
      - 390 bench p95 ≤16.7ms, reduced-motion에서 파편 0
      - 클리어 3장면 같은 회차 +0.5
      - `render-card` 라벨
    - fx 결정성: `fx.ts`에 Math.random·Date.now·performance.now 0건(seed `rand()`), 여운은 복제 Sim(`SpillPlayer.tsx:302-305`)이라 점수·해시 영향이 0이다(엔지니어링 확인).
  - **동결 중 미리 할 것(main 머지 0, 브랜치만).**
    1. `card/227-stack` + CI dispatch + 390 ref 재생성 + #229 RC 채점
    2. PR4 1366 정지 시안 3장(1-3 준비·2-5 실패·1-1 클리어)
    3. fx는 순수 함수 테스트와 정지 시안 1장까지(보드 셀을 가리는 요소 0)
    4. #212·#228 브랜치를 스택 위에서 착수(D-1204-02 경로 위)
    5. 동결 해제 PR 초안(blind-freeze 1줄, high-risk 2중 리뷰)
    - fx·PR4·#212·#228은 PR을 열지 않는다(열면 overlap 경고·동결 실패 상태). 반드시 스택 위에서 만든다(main 위면 `spill.css` +515와 충돌).
- 버린 안:
  - PR 3개 따로 머지(아트 1라운드): 중간 PR에 CI가 없고, PR3 단독 상태가 라이브에 오른다. 아트가 철회했다.
  - PR2 단독 → PR3+3b 한 PR, 같은 날(엔지니어링 2라운드, PX·퍼즐 1라운드): PR2 머지 뒤 PR3+3b가 main을 겨눠 CI는 돈다. 하지만 main 배포가 2번이고 그 사이 PR2만 있는 상태가 라이브에 오른다. 4명이 한 번 넣기로 옮겼다.
  - PR3b 수정 2회차로 HUD 처리: 통과한 3안 채점이 무효가 된다.
  - #229 판정을 dc2c71d 빌드로(아트 1라운드)·머지 뒤 main SHA로(엔지니어링 1라운드): 앞은 출시 빌드가 아니고, 뒤는 결과를 쓸 데가 없다. 둘 다 철회했다.
- 반대 의견 기록:
  - 엔지니어링(2라운드)은 'PR2 단독 → PR3+3b 한 PR(base=main)'을 유지했다. 진행자는 #256 head를 스택으로 옮기면 그 PR이 base=main이라 CI가 돌므로 엔지니어링의 CI 우려도 해소된다고 판단했다.
  - 퍼즐은 2라운드에서 'fx는 2-9 대리 중에도 머지 가능(고정 SHA)'으로 바꿨다. 다수는 기준 빌드 직렬을 택했다.

## 2026-12-04 D-1204-02 AdSense 재신청 일정 재점검: 예측은 12-28(월) 주를 유지하고, 12-21 주는 조건부다. PR3b 관문 통과로 '#227 장기 미달' 위험은 사라졌지만 병목이 도식 소급·#230 구현·#212·#228(동결 경로)로 옮겨 갔다. '재심사 가능' 알림 조건 10개를 측정형으로 확정한다 (팀 결정 회의 12-04 1회차, 오너 위임)
- 맥락(5명 직접 확인):
  - main learn 장문은 6편이다(`src/content/learn/*.ts`, history 포함). OPEN #242~#245 4편은 blocked이고 각각 도식이 있다. 이번 주(11-30~12-06)에 이미 3편이 머지됐다(#201·#240·#241). 주 2편 상한이면 4편은 12-07 주·12-14 주에 2편씩 들어간다.
  - **도식 ≥2 조건(D-1202-09·D-1203-06 유지 조건)이 미충족이다.** 라이브·소스 모두에서 도식이 있는 글은 how-water-flows·spill-reaction-rules 2편뿐이다. margolus·materials-as-data·history·how-spill-puzzles-are-checked 4편은 0이다. D-1202-09 '기존 글에도 도식 소급'(DECISIONS 563행)이 아직 안 됐다.
  - **#230 check:live는 구현 PR도 `check-live.yml`도 없다.** '12-05 가동'은 계획 단계다.
  - #212(레인)·#228(레벨 선택)은 D-1203-06 A 조건인데, `src/ui-next/play/**` 동결 경로이고 아직 PR이 없다.
  - `docs/adsense/`에는 11-16 파일 하나뿐이고 11-25 반려 기록이 없다. 라이브 sitemap 64 URL 중 `/play/*`에는 lastmod가 없다(`src/app/sitemap.ts` 21·25행은 guide·learn에만 넣는다).
  - PR3b는 서버 `<main>`을 바꾸지 않는다(PR 단언 [16], 'Field notes' 앵커는 클라이언트 desktop에서만 렌더). 본문 문장을 바꾸는 것은 PR3의 `describe.ts`다. 그래서 '#227 스택 = 대규모 본문 변경'(D-1203-13)은 그대로다.
- 회의: D-1204-01과 같은 5명. 1라운드는 12-21 주 당기기 2(PM·PX), 12-28 주 유지 3이었다. 반론 라운드에서 PM·PX가 위 사실(도식·#230·#212·#228)을 보고 유지로 옮겨 5명이 됐다.
- 선택:
  - **예측(관문 아님): 오너 버튼 12-28(월) 주 유지(5명).**
    - 12-21 주가 되려면 셋이 모두 맞아야 한다: T ≤12-10, 장문 10편·도식 소급 ≤12-15, URL 검사 재크롤 ≤12-20.
    - 하방 위험: #212·#228 배포가 12-14 주로 밀리면 01-04 주가 된다. 날짜는 관문이 아니다. 조건이 참이 되기 전에는 '가능'을 보고하지 않는다.
    - 경로(목표): 12-05 #230 가동 → 12-08 2-8 출시·동결 해제 → 12-09~10 #227 스택 배포 → 12-11 전후 #212·#228 → 12-14 주 장문 마지막 2편 → T 다음 날부터 check:live 7회 → 오너 URL 검사.
  - **기준일 T 정의(5명, 세부 4:1).** T = 아래 배포일 중 가장 늦은 날이다. 판정은 `check:thin --json` 배포 전후 diff로 기계화하고, 날짜를 `docs/adsense/`에 적는다.
    - #227 스택·#212·#228 배포일(URL 수와 무관)
    - 서버 `<main>` 텍스트가 바뀐 URL ≥5인 배포일
    - URL이 생기거나 없어진 배포일. 다만 D-1203-12에 따라 '오늘의 레벨' 새 레벨 페이지 1개는 넣지 않는다.
    - 장문 4편 도식 소급은 URL 4개라 T에 들지 않는다. 그래도 T 전에 끝낸다.
  - **'재심사 가능' 알림 조건 — 모두 참인 날의 20시 보고에 1회(5명).** D-1203-06 A·B를 측정형으로 다시 쓴 것이고, 기준을 낮춘 항목은 없다.
    1. #227 스택(PR2·PR3·PR3b)·#212·#228이 main에 머지되고 deploy가 성공했다(SHA·날짜 기록). 측정: `gh`, 팀.
    2. #229 결과 파일이 P1(#227)·P2(#228) 둘 다 있다. PASS 여부와는 무관하다(D-1203-06 A '결과 기록'). 측정: 파일, 팀.
    3. 라이브 sitemap `/learn/*` ≥10이고, 편마다 인라인 SVG `<figure>` ≥2다. 측정: curl, 팀.
    4. `check-live.yml` run이 T 다음 날부터 7회 연속 success다. 기준은 `<main>`·`<h1>` 누락 0, 300단어 미만 ≤3, Jaccard ≤0.35, 빈 alt 0, 광고 로더 허용 목록. 측정: `gh run list -w check-live.yml`, 팀.
    5. main HEAD에서 verify-ads·check:thin이 초록이다. 측정: CI, 팀.
    6. 바뀐 URL의 sitemap lastmod가 T 이후다. 측정: curl, 팀.
    7. 오너 URL 검사 6곳(홈·/daily·/play/2-5·/gallery·장문 2편)의 마지막 크롤링일이 T보다 뒤이고 '색인 생성됨'이다. 스크린숏 6/6에 h1이 보이고, /daily·/play/2-5에는 보드 그림이 보인다(D-1203-06 오너 확인 ②). 측정: Search Console, 오너.
    8. 색인 ≥ sitemap URL의 80%, '크롤링됨-색인 안 됨' ≤10이고, 그 안에 learn·/play/2-x가 0이다. 측정: Search Console, 오너.
    9. AdSense 검토 버튼이 활성이고 자동 광고가 꺼져 있으며, `ADS_ENABLED = false`가 유지된다. 측정: AdSense 화면·코드, 오너·팀.
    10. `docs/adsense/`에 11-25 반려 기록과 T 전후 실측표가 있다. 측정: 파일, 팀.
  - **지금(동결 밖) 할 일, 우선순위(5명):**
    1. #230 check:live 구현 PR + `check-live.yml` — 엔지니어링·S2, 12-05. 시계가 가장 길다. high-risk 경로 아님.
    2. 장문 4편 도식 소급(편마다 SVG `<figure>` ≥2, 기존 2편 양식, 생성 이미지 금지) — S2·아트, 12-09까지. `src/content/learn`은 동결 경로 밖이다(`pr-guard.mjs` CHROME_RE).
    3. `docs/adsense/` 11-25 반려 기록(오너 캡처가 없으면 메일·대시보드 문구로) — PM·PX.
    4. `src/app/sitemap.ts` `/play/*` lastmod — 엔지니어링·PX.
- 버린 안:
  - 12-21 주로 예측 당기기(PM·PX 1라운드): 도식 4편 미충족·#230 미구현·#212·#228 동결이 드러나 두 사람이 철회했다.
  - 도식 소급을 T 후보로(PX 2라운드 일부): URL 4개라 '≥5 URL' 기준에 들지 않는다. 대신 T 전에 끝내도록 했다.
- 반대 의견 기록:
  - 엔지니어링은 조건 8의 'learn·/play/2-x 0'을 관문이 아니라 보고 항목으로 두자고 했다(새 기준 추가 금지). 진행자는 이것이 기준을 낮추는 쪽이 아니고, 반려 사유(콘텐츠 가치)에 직결되며 4명이 찬성했다는 점을 들어 조건에 넣었다.
- 오너 지원 요청(기본안이 있다, 답이 없으면 기본안대로 간다):
  - **#211 오너 패킷 답(PR #226, 10분) — 마감 12-10(목) 18시.** 답이 없으면 fx 클리어 카드만 12-12 이후 연다. 되돌릴 수 있다.
  - **#227 PR 생성 권한**(PR3·PR3b 본문 초안 있음): 이번 결정으로 새 PR은 필요 없다. 해제 당일 #256 head를 `card/227-stack`으로 옮기는 push 권한이면 충분하다. 답이 없으면 브랜치와 본문 초안만 유지한다.
  - **AdSense 버튼은 지금 누르지 않는다.** 팀이 위 조건 10개가 참인 날 20시 보고에 '재심사 가능'을 올린다. 예측 12-28 주.
  - 11-25 반려 화면 캡처 1장(있으면). Search Console 숫자 2개(색인 수, '크롤링됨-색인 안 됨' 수)는 #117 머지 전까지 주 1회.
  - 2-8 블라인드는 D-1203-10 요청 그대로다. 새 결제·계정·키·외부 게시 요청은 없다.
- 실행 카드: 새 카드(장문 4편 도식 소급), #230(우선순위 1로 갱신), #227(스택·#229 RC 채점·PR4 메모), #212·#228(스택 위 착수). 회의 기록: #sandlab 12-04 스탠드업 스레드.

## 2026-12-04 D-1204-03 2-8 대리 관찰 5건: 출시 전 앱 빌드 변경은 0이다(891b236 유지). 'Par 별 빔'은 제품 버그가 아니라 하네스 캡처 타이밍이므로, 하네스만 2-9 대리 전에 고친다. 나머지 4건은 출시 뒤 카드이고 측정형 수락 기준을 둔다 (팀 결정 회의 12-04 2회차, 오너 위임)
- 맥락:
  - 2-8 캡처 대리 3명이 PASS했다(빌드 891b236). 첫 시도 0/3, 8회 안 3/3, 원인 일치 3/3, 무결성 불일치 0(#218 코멘트). 판정 밖 관찰은 5건이다.
    - O1: A·C 결과 판에서 Moves·Time이 ✓인데 Par 별이 비어 보였다.
    - O2: 3/3이 첫 화면에서 산 재질을 첫 실패 뒤에야 알아봤다.
    - O3: B·C는 얼음 모서리 대각 틈으로 물이 새는 것을 첫 실패 전에 보지 못했다.
    - O4: B·C는 Retry가 놓은 수를 남기는 줄 몰라 Undo를 헛눌렀다.
    - O5: A가 본 첫 실행 중 속도 표시가 4x로 바뀌었다.
  - **O1 재현(엔지니어링, 고정 preview 891b236, 390×844, `/api/**` 전부 차단, dispatch 0).** A 2회차 기록을 page.clock으로 재생했다.
    - 1500ms에 결과 판 aria-label은 `Par earned`인데, 별 홈은 아직 빈 모양이다. 3000ms에는 별 3개가 채워지고 '3 of 3 stars'가 뜬다.
    - 셋째 별이 박히는 시점은 2-8이 1600ms, 2-5가 1500ms다. `fx.ts:86` cardDelay 600 + `model.ts` REVEAL 260+240 + 2×250 때문이다. 하네스는 `harness.mts:91` `runFor(1500)`에서 캡처한다.
    - 대조: 탭을 3틱 늦게 재생하면 끝이 780 > 774가 되고 `Par missed`가 나온다. 판정(`score.ts:34-39`)은 정상이다.
    - 같은 빌드 B 캡처(095)에는 Par 별이 차 있다. 감지 시점 몇 ms 차이로 결과가 갈린다.
  - **O5**: #190(D-1202-06) 표시 부스트 규칙(`controller.ts:300-308`)과 정확히 일치한다. 버그가 아니다. 다만 2-8 클리어 런 3/3에서도 실행 중간(틱 약 130~490)에 4x가 켜진다. 해답 런 670틱 중 약 37~45%다.
  - **O4**: Retry가 놓은 수를 남기는 것은 D-1202-06 설계다. 390에서 Retry 뒤 화면 신호는 '1 move' 줄과 도구 배지뿐이다. 'Retry keeps your placements'는 첫 화면 아래 How to play에만 있다.
  - **O3**: 시뮬 성질(Margolus 대각)이다. B·C는 실패한 뒤 원인 칸에 대각 틈을 직접 적었고, 다음 시도에서 고쳤다(B 3→4, C 2→3).
  - #218(891b236)이 바꾸는 14파일 중 동결 경로 파일은 0개다(`pr-guard.mjs` RENDER_RE·CHROME_RE). `scripts/qa/blind/harness.mts`는 #218 diff 안에 있다.
  - 해제(=0) 뒤 `renderDecision`은 `src/lib/spill/render/**`만 본다(`pr-guard.mjs:174-179`). 크롬 경로는 해제 뒤 라벨이 필요 없다.
- 회의: 프로덕트 기획, 퍼즐·게임 디자인, 아트·UI, 플레이어 경험·성장·SEO, 엔지니어링·성능 5명이 근거를 직접 읽고 독립 입장을 냈다(엔지니어링은 preview에서 재현). 반론 1라운드에서 입장 변경은 33건이다(부분 변경 포함).
- 선택:
  - **원칙(5명): 2-8 출시 전 앱 빌드 변경 0.** 891b236을 그대로 출시한다(D-1203-10, D-1204-01 '잰 빌드 = 출시 빌드'). 출시 전 `render-exception: 2-8-readability`는 쓰지 않는다. 시뮬은 바꾸지 않는다.
  - **O1 = 하네스 카드(5명, 동결 밖).**
    - 결과 캡처를 고정 ms가 아니라 '별 홈이 모두 찬 뒤(labelAt 뒤)' 조건 대기로 바꾼다.
    - 결과 판 aria-label(Stars)을 record.json에 남긴다. HARNESS_VERSION을 올린다.
    - 브랜치는 **#218 머지 뒤 main 위**에 만든다. #218 위에 얹으면 출시 PR SHA가 바뀐다.
    - 수락: A 2회차 재생에서 aria-label과 별 홈 상태가 같다(단언), `qa:blind:selftest` 15/15.
    - 담당 엔지니어링·S3, 2-9 대리 전(≤12-09) 머지. #218 채점 메모에 'A·C Par 실제 earned' 정정을 적는다.
  - **O5 = 출시 뒤 카드(controller, 동결 밖). 수락 기준 하나(5명):**
    - ① 라이브 전 레벨 등록 해답 재생에서 클리어 런 부스트 프레임 0
    - ② 등록 함정 재생에서 실패 꼬리 부스트 ≥1
    - ③ lh·해시·판정 불변
    - 전 레벨 부스트 틱 비율은 PR 본문에 보고한다. #190 의도(실패 꼬리)를 지키는 보정이라 D-1202-06 재론이 아니다.
    - **머지 창(3:2):** 12-09 18시까지 ①~③을 통과하면 2-9 기준 빌드에 넣는다. 2-9는 자기 빌드로 재므로 '잰 빌드 = 출시 빌드'와 충돌하지 않는다. 못 맞추면 fx 창(≥12-12)으로 넘긴다.
  - **O4 = 출시 뒤 카드(크롬, 5명).**
    - 390에서 Retry 직후 첫 화면에 '놓은 수 n개 유지' 한 줄이 보이게 한다(실패 줄 #216 자리). 수락: 다음 대리 헛 Undo 0/3(record inputs), 390 글자 잘림 0, `<main>` 바이트 동일.
    - 브랜치는 스택 위 작은 카드로 따로 만든다(PR4 관문을 흐리지 않게). 해제 뒤 크롬 경로라 라벨·예외 줄은 필요 없다.
    - 머지는 ≥12-12(2-9 오너 답 뒤). 2-9 측정 빌드의 크롬을 흔들지 않기 위해서다.
  - **O3 = 동결 밖 글로 먼저(4:1).**
    - ① 2-8 Notes에 '모서리 대각 누수' 원리 한 문단을 쓴다. 좌표는 쓰지 않는다. 출시 뒤, 1 URL이라 T 밖이다.
    - ② learn `how-water-flows-in-spill`에 대각 누수 도식 1장을 넣는다. 동결 밖이고 `<figure>` 단언을 따른다.
    - ③ 2-10부터 level:gate에 '정답 이웃 칸 대각 누수 실패율'을 기록 지표로 둔다(관문 아님).
    - 렌더 쪽은 ③ 물 문법 카드의 수락 항목(누수 셀과 흙의 L* 차 ≥15)으로만 남긴다.
  - **O2 = 출시 뒤 render 카드(5명 관문, 위치 3:2).**
    - 관문: 새 대리 5초 판독에서 '산' 명명 ≥2/3, 게이트와 혼동 0, 그 판 첫 시도 클리어 ≤1/3 유지. 판독이 좋아져 판이 쉬워지는 것을 함께 막는다.
    - 위치: #211 답(마감 12-10 18시)이 오면 그 답 카드에 넣는다. 답이 없으면 fx 뒤 `render-card` 작은 카드 '재질 판독'(≥12-12)으로 간다. 물 문법은 D-1204-01대로 오너 답 뒤다.
    - PR4(HUD)에는 넣지 않는다. 보드 재질을 바꿀 수단이 없는 관문이 되기 때문이다.
- 버린 안:
  - 출시 전 O1·O5 수정(앱): O1은 하네스에서만 생긴다. O5를 고치면 잰 빌드와 출시 빌드가 갈라진다.
  - O1 버그 가설(별 판정·표시 버그): 재현 aria-label `Par earned`로 기각했다.
  - O4 '조치 없음'(PM 1라운드): 390 신호가 '1 move'뿐이라는 실측을 보고 철회했다.
  - O4 `render-exception: 2-8-readability`(엔지니어링 1라운드): 출시 전 판독 예외용이다. 해제 뒤 크롬은 라벨이 필요 없어 철회했다.
  - O3 `client/cause.ts` 원인 문장(엔지니어링 2라운드): 원인 문장은 '원인 일치' 관문의 입력이다. 2-9 대리 전에 바꾸면 비교가 흔들리고, 판별하려면 판 좌표를 하드코딩하기 쉽다(D-1203-14).
- 반대 의견 기록:
  - O5 머지 창: PM·엔지니어링은 '≥12-12 fx 창만'을 냈다. 12-09는 스택·재잠금과 겹치고 2-9 기준 빌드의 변수가 하나 는다는 이유다. 다수(퍼즐·아트·PX)는 조건부 포함을 택했다. 진행자는 ①~③이 판정·해시 불변을 강제하고 마감이 재잠금 PR 시각과 같다는 점을 들어 다수안을 택했다.
  - O3: 엔지니어링은 `cause.ts` 원인 문장을 유지했다. 4명은 2-9 원인 일치 측정 보호를 택했다. 2-9 대리 뒤 다시 볼 수 있다.
  - O2 위치: PM·엔지니어링은 '#211과 무관하게 render-card ≥12-12'를 냈다. 결과는 같은 창이라 진행자는 '#211 답이 오면 그 카드'를 앞에 두었다.
- 실행: 새 카드 #275(대리 하네스 결과 캡처 조건 대기, S3)·#276(표시 부스트 보정, S1), #218 코멘트(O1 정정·출시 전 변경 0), #227 코멘트(O4 스택 위 작은 카드·O2 재질 판독 위치). 회의 기록: #sandlab 12-04 스탠드업 스레드.

## 2026-12-04 D-1204-04 2-8 출시 당일 순서는 #218 → 해제 PR → #227 스택 → #212이다. 오너 답이 미달이어도 동결은 해제하고 스택을 진행한다. 2-9 대리 기준 빌드는 12-09 18시에 확정한다. 2-10 종이 설계는 오너 답 당일 시작할 수 있다 (팀 결정 회의 12-04 2회차, 오너 위임)
- 맥락:
  - #218(891b236)은 동결 경로 0파일이고 `git merge-tree origin/main 891b236` 충돌이 0이다. main(daf5422)과 891b236의 앱 경로(`src/lib/spill`·`src/ui-next`·`src/components`) 차이는 2-8 레벨 파일뿐이다.
  - 해제 PR은 `.github/blind-freeze` 두 줄(RENDER_FREEZE=0·PREVIEW_LOCK=0)과 `scripts/checks/checks.test.mjs:270` `expect(repo.renderFreeze).toBe(true)`(+266행 테스트 이름)를 같은 PR에서 바꾼다. 단언을 빠뜨리면 deploy.yml의 pnpm test에서 운영 배포가 멈춘다(#231 정정 코멘트). high-risk 2중 리뷰.
  - **#212는 브랜치·PR이 0이다**(ls-remote·gh). D-1204-01 ④는 '스택 위 착수', D-1204-02 경로는 '12-11 전후'다.
  - 실측 시간(엔지니어링, gh): ci.yml PR 11~17분, deploy.yml 4~6분, render-guard 1~2분.
  - 라이브(12-04 curl): /play/2-8 404, sitemap 64. preview는 /play/2-8 200·noindex·sitemap 66.
  - card/208(2-9)은 스택 위가 아니다. bad-pool(코드 14)과 knower 재측정이 이미 커밋돼 있다(D-1203-14 선행 조건 충족).
- 회의: D-1204-03과 같은 5명, 같은 회의.
- 선택:
  - **당일 순서(5명).** 1라운드에서는 '해제 → #218'이 4명이었다. #218이 동결 경로 0이라는 사실을 확인하고 PM 안으로 모였다.
    0. 오너 답을 받는다. PM이 2-2 기준선(없으면 ≥7)과 비교해 판정하고 #218에 적는다. 사전 노출이면 표기한다.
    1. **#218 머지.** 조건: 오너 PASS, CI 초록, `git diff 891b236 <머지 SHA> -- src/lib/spill src/ui-next src/components`가 0줄, deploy 성공. 담당 S3·엔지니어링.
    2. **라이브 체크(아래 표), #218 배포 직후 30분 안.** 실행은 엔지니어링, 확인은 PX·아트. FAIL이면 다음 단계로 넘어가지 않고 원인을 스레드에 적는다.
    3. **해제 PR 머지**(엔지니어링 작성, 2중 리뷰 엔지니어링·PM). 머지 SHA와 시각(KST)을 DECISIONS에 적는다(#231). render-sync가 열린 PR의 `pr-guard/render`를 다시 쓰는지 확인한다.
    4. **#227 스택**: 오너가 #256 head를 `card/227-stack`으로 옮긴 뒤, D-1204-01 머지 조건을 확인하고 머지한다. 기계 시간은 1~4단계를 합쳐 약 65분이다. 같은 날 안 되면 다음 날로 넘긴다.
    5. **#212는 스택 머지 뒤 첫 배포 창**(D-1204-02 경로, 12-11 전후). 조건: 스택 위 브랜치, PR CI 초록, tier 배지 check:contrast 초록, 390 겹침 0.
  - **D-1203-12 '#212는 2-8 출시일'은 실행 세부를 정정한다(재론 아님).** 코드가 0이고 D-1204-01 ④가 '스택 위 착수'라서, 출시일 동시는 불가하다. 2-8 첫날 노출은 Notes와 /play 허브 링크·홈 NEW로 확보한다.
  - **당일 라이브 체크리스트(측정형, `/api/**` 차단, 콘솔 error 0).**
    | # | 항목 | 기준 |
    |---|---|---|
    | 1 | /play/2-8·/play/2-8/guide | 200, noindex(meta·X-Robots) 없음, canonical = 자기 URL |
    | 2 | 배포 SHA | = main 머지 SHA |
    | 3 | sitemap | 64 → 66, 두 URL 포함 |
    | 4 | 본문 | `<main>` ≥320단어, h1 1개, 판 고유 Notes, 이웃 판 Jaccard ≤0.35(D-1203-12) |
    | 5 | 진입 | /play 허브에 `href="/play/2-8"`, 홈 NEW에 2-8 |
    | 6 | 재생 | A 2회차 기록 재생 끝 틱 670, 3000ms에 aria `Par earned`·별 3개. 2-5 재생 끝 틱 280 |
    | 7 | check:live | 새 FAIL 종류 0. 빈 alt는 기존 FAIL이고 #228 몫이다(17 → +1 이하) |
    | 8 | 기준일 T | 2-8 한 판(play+guide)은 T에 넣지 않는다(D-1203-12·D-1204-02). `docs/adsense/`에 기록 |
  - **오너 답 미달 분기(5명).** 1라운드에서는 아트·엔지니어링이 '동결 유지'였다.
    - 2-8은 출시하지 않는다. #218은 머지하지 않고, D-1203-01대로 미달을 보고한다. 기준은 낮추지 않는다.
    - **동결은 해제하고 스택을 진행한다.** 동결은 '대리~오너 답' 기간 장치(D-1203-10)다. 미달이면 891b236은 출시되지 않으므로 지킬 빌드가 없다. 유지하면 스택과 T 경로(D-1204-02)만 밀린다.
    - 2-8 v10은 O2·O3를 설계 입력으로 삼아 **스택 위에서** 다시 잰다. 출시될 빌드에서 재야 '잰 빌드 = 출시 빌드'가 된다.
    - 2-10(2-8 거울)은 보류한다. 그 주는 2-9 한 판이면 '주 2판 하한 미달'로 보고한다. 미달 판을 intro로 내려 채우지 않는다(D-1203-12).
    - 오너 답이 12-07 20시까지 없으면 1회 다시 요청한다. 12-10을 넘기면 12-28 예측 위험을 20시 보고에 올린다.
  - **2-9(#262) 대리 기준 빌드(5명, 마감 4:1).**
    - 빌드: main(#218 + 스택)에 #262를 **merge**(rebase 금지)한 고정 SHA다. O1 하네스 수정을 포함하고, O5는 D-1204-03 조건을 만족할 때만 넣는다.
    - **마감 12-09 18시.** 그때 PREVIEW_LOCK=<SHA> 재잠금 PR을 낸다(high-risk, 해제 PR과 분리, 시점에 SHA가 필요). 12-10 오전 prepare → selftest 15/15 → 2-5 재보정 → 대리 3명(12-10~11).
    - 그 시각까지 스택이 main에 없으면 main(+#218)+#262로 잰다. 그리고 **2-9 출시 PR을 스택보다 먼저** 넣는다(2-8과 같은 규칙).
    - 2-9 SHA 확정부터 2-9 오너 답까지는 /play 크롬·렌더 머지가 0이다. fx·O4·O2는 그 뒤(≥12-12)다. #228은 SHA 확정 전에 들어가거나 2-9 오너 답 뒤로 간다.
  - **2-10 착수(5명, 산출물 마감 3:2).**
    - 오너 PASS 답 당일 종이 설계를 시작할 수 있다. main 변경은 0이고 '블라인드 뒤'(D-1203-12) 조건을 충족한다.
    - 코드는 다음 날, 늦어도 12-08 착수다. 브랜치는 #218 머지 뒤 base=main이다.
    - 산출물:
      - D+0 설계 메모: 원리, '2-8 해법 습관'을 등록 함정으로, 원인 코드 ≥2종(D-1203-14), 거울은 Margolus 블록 위상이 바뀌므로 16 salt 전부 재측정 계획
      - D+2 `level:gate` JSON 초안(knower 실측, null 금지)
      - D+4 기계 관문 전부 PASS
    - 대리는 2-9 대리 뒤(≥12-12), 출시 목표 12-14 주다. 주 2판 하한은 12-07 주 2-8·2-9, 12-14 주 2-10·2-11이다.
- 버린 안:
  - 해제 PR → #218(1라운드 4명): #218은 해제가 필요 없다. 출시를 high-risk 리뷰와 단언 누락 위험에 묶는다.
  - #212를 출시일에 함께(D-1203-12 문구, 엔지니어링 1라운드 '같은 날 가능'): 코드가 0이다. 엔지니어링이 철회했다.
  - 미달 시 동결 유지(아트·엔지니어링 1라운드): 지킬 빌드가 없다. 두 사람이 철회했다.
  - 2-9 마감 12-10 10시(아트 2라운드): 재잠금 PR에 SHA가 필요하고, prepare에 저녁이 필요하다.
  - 2-10 D+2 PASS(PM·엔지니어링 일부): knower 실측과 16 salt 재측정을 null 없이 하려면 D+4가 현실적이다.
- 반대 의견 기록:
  - 아트는 2-9 마감을 12-10 10시로 냈다(이유: 12-09 18시는 이르다).
  - 엔지니어링·아트는 2-10 D+2 PASS를 냈다. 진행자는 D+2 초안·D+4 PASS로 나눠 두 안을 함께 담았다.
- 오너 지원 요청(기본안이 있다, 답이 없으면 기본안대로 간다):
  - **2-8 블라인드 답(이미 요청됨, D-1203-10 문구 그대로).** 출시 조건이라 기본안이 없다. 12-07 20시까지 없으면 1회 다시 요청한다.
  - **#256 head를 `card/227-stack`(44df961)으로 옮기는 push**(D-1204-01, CI dispatch 403이라 PR CI가 유일한 CI 증거다). 해제 PR 머지 직후면 가장 좋다. 답이 없으면 스택은 브랜치로 대기하고 2-9는 main+#262로 잰다.
  - **#211 패킷 답, 마감 12-10 18시(D-1204-01 그대로).** 답에 따라 O2 재질 판독의 위치가 갈린다.
  - 새 결제·계정·키·외부 게시·AdSense 버튼 요청은 없다.
- 실행: #186·#218 코멘트(당일 순서·라이브 표·미달 분기), #231 코멘트(해제 PR 구성·순서), #212 코멘트(스택 뒤 첫 창), #208·#262 코멘트(2-9 기준 빌드·12-09 18시), #227 코멘트(스택 = 해제 뒤 4단계). 회의 기록: #sandlab 12-04 스탠드업 스레드.

## 2026-12-04 D-1204-05 #227 스택 머지 조건 실행 해석: s3 2441px(#255 라벨 줄)는 예외로 인정하되 마스크가 아니라 기준 재생성(dc2c71d+c8a4636)으로 '픽셀 0'을 지킨다. [16]은 하네스 시계 고정, [17]은 계측 1회 뒤 앱 경합이면 SpillHud 1곳 수정. 판정은 확률 규칙 없이 연속 초록이다. 안정화 커밋 마감 12-06 22시 (팀 결정 회의 12-04 3회차, 오너 위임)
- 맥락:
  - 스택 사전 검증(`card/227-stack` 44df961, #227 코멘트): verify·board-size 60/60·[9] 66/66·selftest 15/15 초록. 미달 2건.
  - ① 1366·1440 s3(2-5 실패)가 fill2(dc2c71d) 대비 3회 모두 정확히 2441px다. bbox는 1366 (324,1095)~(643,1107), 1440 (361,1227)~(680,1239), 높이 13px 한 줄이고 첫 화면 아래다. 원인은 c8a4636(#255, #236 How to play 동사 이름)이다. 44df961의 조상이고 dc2c71d의 조상이 아니다(merge-base). 바꾼 파일은 describe.ts 2개다. 라이브 /play/1-3에 이미 나가 있다(PX curl).
  - 나머지 10장은 합집합 노이즈 마스크 뒤 0이다. 다만 raw diff는 0이 아니고, 합집합 마스크가 1440 s6에서 183,359px다(엔지니어링 masked.py 재실행). 마스크가 회귀를 가릴 만큼 크다.
  - ② play-chrome-e2e 5회 반복이 628~630/631이다. 완전 초록은 0/5다. PR3b 코드 재빌드(ref)·PR3b 단독(fill1~4)에서도 같은 실패가 재현된다.
    - [16] 390 diff 위치 (352~427,433~508)는 DPR2 기준 목표 보석 칸 하나(CSS 38px)다. `render/overlay.ts:368·438` `pulse(v.timeMs+300)` 후광 맥동이다(아트). e2e 주석의 '글자 opacity'는 오진이다. `play-chrome-e2e.mts:213·626`은 `clock.install`만 하고 `pauseAt`이 없다. timeMs는 rAF `now`(SpillPlayer.tsx:429)라 가짜 시계가 실시간으로 흐르는 동안 맥동이 달라진다(엔지니어링). 같은 원인을 두 쪽에서 본 것이다.
    - [17] 노트 → 공략 → 뒤로가기 scrollY 복원이 0 또는 1207 두 값으로만 실패한다. 늦게 재서 생긴 중간값이 없다. `SpillHud.tsx:580`(PR3b에서 생김)이 phase가 setup이 될 때 `scrollTo({top:0})`를 부른다. 이것이 브라우저 복원과 경합한다는 가설이다(PX·엔지니어링). 공략 링크는 일반 `<a>` 전체 로드(LevelAside.tsx:102)이고, Playwright Chromium은 bfcache가 꺼져 있다. 그래서 bfcache 밖 경로를 재는 셈이고, 이 경로에는 실사용자가 있다.
- 회의: 프로덕트 기획, 퍼즐·게임 디자인, 아트·UI, 플레이어 경험·성장·SEO, 엔지니어링·성능 5명이 근거를 직접 읽고 독립 입장을 냈다. 반론 1라운드에서 입장 변경은 27건이다(D-1204-06 포함, 부분 변경 포함).
- 선택:
  - **(a) s3 예외 = 기준 재생성(5명).** 1라운드는 재생성 3(퍼즐·아트·엔지니어링), 좁은 rect 마스크+문구 단언 1(PM), 기록 후 인정 1(PX)이었다.
    - 기준 빌드: dc2c71d에 c8a4636만 얹은 로컬 빌드다(push·PR 없음, SHA 기록). 이 빌드로 1366·1440 **12장 전부** 다시 찍는다. 일부만 바꾸면 기준이 섞인다.
    - 판정: 아래 (b)의 시계 고정 하네스로 **같은 쌍 raw 0**이다. 합집합 노이즈 마스크는 쓰지 않는다.
    - 기록: 안정화 커밋 본문과 #227에 'fill2 대비 s3 2441px·3회 동일·원인 c8a4636'과 '+#255 기준 대비 0'을 함께 적는다.
    - 사람 채점 점수(PR3b 6.00)는 바뀌지 않는다. 채점 장면(첫 화면)에는 그 줄이 없다. 그래서 PM이 걱정한 '기준점 이동'은 생기지 않는다(PM 철회).
    - 아트 눈 확인: 재생성 12장과 390 6장을 400% 크롭으로 보고 머지 직전 #256에 서명한다.
  - **(b) 흔들리는 단언 안정화(5명).**
    - [16]: `grab()`에서 `page.clock.pauseAt` 뒤 `runFor`로만 시간을 진행하고 `waitForTimeout` 실대기는 없앤다. '3×3쌍 최소'를 버리고 한 쌍 raw 0으로 판정한다. 보석 칸 마스크는 금지한다. 목표물의 사라짐·색·위치 회귀를 숨기기 때문이다. render/** 변경은 0줄이다.
    - 결정성 확인: 같은 빌드 10쌍이 raw 0이어야 한다. 아니면 원인을 다시 찾는다.
    - [17]: 먼저 계측 1회를 한다(pageshow persisted, navigation type, scroll 이벤트 시각). `SpillHud.tsx:580`이 복원 뒤에 실행되는 것이 로그로 확인될 때만 앱을 고친다. 예: back_forward 진입 첫 마운트에서는 맨 위 스크롤을 건너뛴다. 아니면 하네스만 고친다. 측정은 '3회 연속 같은 값'까지 폴링(상한 3초)한 뒤 ±4로 판정한다.
    - 폴링 뒤에도 0·1207이 남으면 xfail로 두지 않는다. 제품 결함으로 보고 머지를 미룬다.
  - **(c) '전부 초록' 판정(3:2).** N/M 확률 규칙은 5명 모두 반대했다.
    - 스택(안정화 커밋 SHA) e2e **연속 5회 631/631**, [17] 단독 루프 **20/20**, #256 PR CI 1회 초록. 하나라도 실패하면 0부터 다시 센다.
    - 이유: 원인을 결정적으로 고치면 10회와 5회의 차이가 작다. 남는 기계 시간은 실패 경로가 실제 버그일 수 있는 [17] 단독 반복에 쓴다.
  - **(d) 안정화 카드(새 카드).**
    - 범위: `scripts/qa/play-chrome-e2e.mts` [16]·[17]과 기준 재생성. 계측 결과가 앱 경합이면 `SpillHud.tsx` 1곳을 더한다(5명, 조건부).
    - 위치: `card/227-stack` 위 커밋이다(merge·rebase 금지, force push 금지). 동결 중이라 PR은 열지 않는다. SpillHud는 크롬 경로라 해제 뒤 라벨이 필요 없다.
    - 담당: S1 개발(엔지니어링), 리뷰 PM, 아트 눈 확인.
    - 마감: **12-06(일) 22시 커밋, 12-07(월) 10시 판정 로그**(커밋 마감은 3:2). 해제는 오너 답에 달려 있어 이르면 12-07이다. 2-9 기준 빌드 마감(12-09 18시) 전에 스택이 main에 있어야 한다.
    - 기계 시간: 계측 30분, 재생성 40분, e2e 5회 약 30분, [17] 20회 약 20분이다.
  - **'잰 빌드 = 출시 빌드' 실행 해석(5명).** 안정화 커밋으로 RC SHA가 44df961에서 바뀐다. 44df961→새 SHA의 앱 경로(`src/lib/spill`·`src/ui-next`·`src/components`) diff를 기록한다. SpillHud 1곳 말고 0줄이어야 한다.
    - #229는 다시 재지 않는다. 스크롤 복원은 채점 대상이 아니고, #229는 기록용이다(D-1204-01).
    - D-1204-01 머지 조건(픽셀·board-size·[9]·e2e·CI·pr-guard/render)은 새 SHA로 전부 다시 잰다.
    - #256 head를 옮길 대상은 44df961이 아니라 이 새 SHA다.
- 버린 안:
  - s3 rect 마스크+DOM 문구 단언(PM 1라운드): 문구가 맞아도 줄바꿈·잘림 같은 렌더 회귀를 그 줄에서 영구히 놓친다. PM이 철회했다.
  - 기록만 하고 인정(PX 1라운드): 측정 조건이 남지 않는다. PX가 철회했다.
  - s3 2장만 재촬영(엔지니어링 1라운드·아트 1라운드): 기준이 섞이고, 낡은 합집합 마스크가 남는다.
  - [16] reducedMotion 주입(퍼즐 1라운드): 캔버스 맥동은 timeMs를 따르므로 멈추지 않는다. 퍼즐이 철회했다.
  - [16] timeMs 고정 주입(아트 1라운드): render/** 수정이 필요하다. 아트가 철회했다.
  - [17] 폴링만(퍼즐·PM·아트 1라운드): 0/1207 두 값 실패는 폴링으로 풀리지 않고, 실제 결함을 초록으로 가린다. 세 명 모두 철회했다.
  - 마감 12-09 18시(아트 1라운드): 해제 당일 전 조건을 못 지킨다. 아트가 철회했다.
- 반대 의견 기록:
  - PX·엔지니어링은 연속 **10회**를 냈다(남은 흔들림이 회당 10%면 5회 우연 통과 59%, 10회 35%). 진행자는 5회 + [17] 단독 20/20으로 정했다. 이 이유: 남은 위험이 [17]에 몰려 있다.
  - PX·아트는 마감 12-07 18시를 냈다. 다수는 해제가 12-07일 수 있어서 12-06 22시를 택했다.
- 실행: 새 카드 #280(스택 e2e 안정화), #227·#256 코멘트(조건 해석·새 RC SHA). 회의 기록: #sandlab 12-04 스탠드업 스레드.

## 2026-12-04 D-1204-06 2-10 사전 설계: 거울안은 앞당기지 않는다(D-1204-04 유지). 대신 2-8과 무관한 '거울 아닌 예비 원리' 1개를 지금 비공개로 종이 설계한다(코드 0). 1순위 '모래가 물을 밀어 올린다', 차선 '판자는 먼저 길, 나중 연료'. level:gate 결과 보관 도구는 지금 만든다 (팀 결정 회의 12-04 3회차, 오너 위임)
- 맥락:
  - D-1204-04: 2-10(2-8 거울)은 오너 PASS 답 당일 종이 설계, D+2 level:gate 초안, D+4 기계 관문 PASS다. 미달이면 2-10은 보류되고, 그 주는 '주 2판 하한 미달'이다.
  - 2-9(#262) 원리 '가장 낮은 문'은 라이브 W2 cold-plug 힌트('Water leaves by the lowest door first.', cold-plug.ts:29)와 같은 문장이다(PX·퍼즐 확인). 2-11 후보는 '두 냄비 분배'다(D-1203-14).
  - level:gate(#268): 등록 함정 원인 코드 ≥2종 FAIL(2-9부터), 첫 프레임 시각 경고 L*<20 ≤55%·빈 칸 최대 덩어리 ≤25%(visual.ts:13-14, 경고만)다. 라이브 W2 2-2~2-7 썸네일 L*<20은 8.1~23.4%다(아트 재측정). 390 1-3 첫 화면은 70.6%다.
  - 동사는 spark·ice·acid 떨어뜨리기와 fuse·plank 줄 긋기다. 16 salt 재측정은 후보 하나에 약 25분이다(27시뮬/s, k=1 2만 시뮬, 엔지니어링). gate.mts 결과는 화면 출력뿐이라 보관 위치가 없다.
  - 이웃 Jaccard 최대 0.334다(임계 0.35).
- 회의: D-1204-05와 같은 5명, 같은 회의.
- 선택:
  - **거울안은 앞당기지 않는다(5명).** 거울을 문서에 쓰는 순간 2-8 내용이 새어 나간다. D-1204-04 그대로 오너 PASS 당일 시작한다.
  - **거울 아닌 예비 원리 1개를 지금 종이 설계한다(4:1).**
    - 담당: 2-8·2-9를 설계하지 않은 세션(퍼즐 칸). 오염은 '같은 머리'에서 생긴다(PX)는 지적을 담당 분리로 막는다.
    - 보관: 저장소 밖 비공개 폴더다. GitHub·Slack·커밋은 0이다. 오너 2-8 답 뒤 #208로 옮긴다.
    - 범위: 원리 한 줄, 동사, 함정별 예상 원인 코드(≥2종), 첫 프레임 스케치, M2 사전 필터(로컬 실행, 출력 JSONL 비공개 보관)다. **등록 함정 확정은 오너 답 뒤에 한다**(PX 조건). 코드는 0이다.
    - 마감: 12-06(일) 18시 후보 1개 확정, 12-07(월) 20시 M2 사전 필터와 메모 완료.
    - 용도: 오너 답이 미달이면 12-14 주 둘째 판 후보로 쓴다(거울 보류 자리). PASS면 2-11 예비 또는 2-12 후보로 쓴다. 정식 mid 관문을 그대로 적용하고, intro로 내려 채우지 않는다.
  - **원리 후보(최종).**
    1. **1순위 '모래가 물을 밀어 올린다'**(PM 안, 퍼즐·PX 지지): 넘침과 미도달로 원인 코드가 갈릴 여지가 있다. 라이브 W2 힌트·2-9·2-11과 원리 문장이 겹치지 않는다. 조건은 explore로 밀도 거동을 먼저 실측하는 것이다. 안 되면 차선으로 간다.
    2. **차선 '판자는 먼저 길, 나중 연료'**(퍼즐 안): plank와 spark를 결합한다. 위험은 두 가지다. 라이브 plank-bridge 힌트('Build it a floor')와 가깝고, 불 판은 원인이 spark 하나로 몰릴 수 있다. 메모에 함정별 예상 코드를 먼저 적는다.
    - 예비: '섞인 통은 위가 기름'(L* 위험이 커서 판독 먼저), '쌓인 경사가 길'.
    - 버림: '도화선 길이 = 시계'. 2-2와 동사 세트·문 2개가 같아 첫 화면이 2-2를 다시 하는 판으로 읽힌다(퍼즐 철회). '먼저 닿은 쪽이 마개'는 2-9 '가장 낮은 문'과 같은 '도착 순서' 계열이다.
  - **첫 프레임 설계 목표(3:2): L*<20 ≤30%, 빈 칸 최대 덩어리 ≤20%, 판 내용이 보드 높이 ≥60%.** 45%는 '손대야 하는 중단선'으로만 둔다. 이유: 라이브 W2 톤 범위가 8~23%이고, '촌스럽다' 지적의 큰 원인이 어두운 빈 벌판이다(아트).
  - **문장 조건:** 라이브 힌트 7개와 같은 원리 문장 0, Notes 이웃 Jaccard ≤0.30을 기록 목표로 둔다(PX).
  - **도구 일은 지금 한다(5명, 동결 밖 scripts만, 2-8 무관).** `pnpm level:gate --out <jsonl>`로 결과를 보관하고, D-1204-03 '정답 이웃 칸 대각 누수 실패율'을 기록 지표로 넣는다. 이렇게 하면 D+2 초안을 D+1로 당길 여지가 생긴다(엔지니어링).
- 버린 안:
  - 거울 종이 설계를 지금(누구도 내지 않음): 누설 위험이 있다.
  - 지금은 Notes 어휘 예산만(PX 1라운드): 미달 분기 때 12-14 주 둘째 판이 빈다. PX가 '독립 후보 1개 압축'은 허용으로 바꿨다.
  - 거울 판 시각 틀(아트 1라운드 일부): 2-8과 연결된 작업이다. 일반 썸네일 구도 체크표만 예비 원리 작업에 넣는다.
- 반대 의견 기록:
  - PX는 '등록 함정은 오너 답 뒤'를 조건으로 붙였다(채택). '일정 이득은 0'이라는 입장도 유지했다.
  - 퍼즐은 첫 프레임 목표 ≤45%, PM은 ≤35%를 냈다. 진행자는 아트·PM 1라운드의 30%를 택했다.
- 실행: 새 카드 #281(거울 아닌 예비 원리 비공개 종이 설계 + level:gate `--out`), #208 코멘트(일정만, 원리·장치 내용 없음). 회의 기록: #sandlab 12-04 스탠드업 스레드.
- 오너 지원 요청(기본안이 있다, 답이 없으면 기본안대로 간다):
  - **#256 head push 대상 변경:** 44df961이 아니라 안정화 커밋 SHA(12-07 10시 판정 로그에 적힌 것)로 옮긴다. 나머지는 D-1204-04 그대로다(해제 PR 머지 직후).
  - 2-8 블라인드 답, #211 패킷 답(마감 12-10 18시)은 기존 요청 그대로다. 새 결제·계정·키·외부 게시·AdSense 버튼 요청은 없다.

## 2026-12-06 D-1206-01 이틀 공백 뒤 일정 재계산: 무응답 상한은 12-08 20시 판단·12-09 10시 해제다. 2-9는 2-8에 묶여 있다. #212·#228은 2-9 오너 답 뒤 ≥12-12·≤12-14에 머지한다. T는 장문 마지막 배포일(약 12-15)이고, 12-21 주 조건은 불성립이며 예측은 12-28 주 유지다 (팀 결정 회의 12-06 1회차, 오너 위임)
- 맥락:
  - 12-04 약 04:00Z부터 12-06 오후까지 팀 작업이 사용 한도로 멈췄다. 그동안 main 커밋은 metrics 봇뿐이고, 마지막 deploy는 12-04 04:12Z다.
    - #280(스택 안정화)은 12-06 계측 뒤 [17] 제품 결함 판정으로 멈췄다(D-1206-03). `card/227-stack`은 44df961 그대로다.
    - #281(2-10 예비 원리)은 커밋 0이다. 12-06 18시 후보 마감을 넘긴다. #275(하네스)도 브랜치 0이다.
    - #212·#228은 브랜치·PR이 0이다(D-1204-01 '동결 중 스택 위 착수'가 이틀 동안 0).
  - 2-8 오너 블라인드 답은 12-04 요청 뒤 아직 없다(D-1204-04: 12-07 20시 재요청).
  - 새 사실(퍼즐·엔지니어링, gh·git 직접 확인):
    - **#262(2-9)의 base는 main이 아니라 `card/186-level-2-8`이다.** 갈래 지점은 eda1bb7이다. eda1bb7과 891b236 사이의 레벨·썸네일·levels.json 차이는 0이다. 그래서 2-9는 2-8 없이 출시할 수 없다. `merge-tree`로 stack×card/208, stack×891b236, 891b236×card/208을 시험 병합했고 모두 충돌 0이다.
    - #212(`galleryModel.ts`)·#228(`PlayWorlds.tsx`)은 모두 `src/ui-next/play/`(CHROME_RE)다. D-1204-04의 '2-9 SHA 확정(12-09 18시)부터 2-9 오너 답까지 /play 크롬 머지 0'과 겹친다. 그래서 D-1204-02 경로의 '12-11 전후 #212'는 불가능하다.
    - #218 머지 조건(`git diff 891b236 <머지 SHA> -- src/lib/spill src/ui-next src/components` 0줄) 때문에, #218 전에는 main의 `src/ui-next` 변경이 0이어야 한다.
    - #256 head(326426c)는 `card/227-stack`의 조상이다. 그래서 head 이동은 fast-forward push다(force 아님).
    - **T 재계산(PX):** D-1204-02 T 정의의 'URL이 생기거나 없어진 배포일'에 learn 장문 추가가 든다. 장문 #242~#245는 주 2편이라 마지막 2편이 12-14 주에 배포된다. 그래서 #212·#228이 일찍 끝나도 T ≥ 약 12-15다. '12-21 주 조건(T ≤12-10)'은 성립하지 않는다.
- 회의: 프로덕트 기획, 퍼즐·게임 디자인, 아트·UI, 플레이어 경험·성장·SEO, 엔지니어링·성능 5명이 근거를 직접 읽고 독립 입장을 냈다. 반론 1라운드를 거쳤고, 회의 중 사용 한도로 약 4시간 멈춘 뒤 이어서 했다. 입장 변경은 D-1206-01~03을 합쳐 38건이다(부분 변경·철회 포함).
- 선택:
  - **임계 경로(5명):** 오너 2-8 답(또는 무응답 상한) → #280 판정 → 해제 PR → #227 스택 → 2-9 SHA → 2-9 오너 답 → #212·#228(≤12-14) → T(장문 마지막 배포, 약 12-15) → check:live 7일 → 오너 URL 검사 → '가능' 보고 → 버튼.
  - **'오너 무응답 지속' 경로(상한 3:1:1).** 미달 경로(D-1204-04)와 별개다. 기준은 그대로다. 블라인드 PASS 없이는 2-8을 출시하지 않는다.
    1. 12-07 20시 재요청(D-1204-04)은 아래 '오너 지원 요청' 패킷 하나로 보낸다.
    2. **12-08 20시까지 답이 없으면 12-09 10시에 해제 PR을 머지한다.** RENDER_FREEZE=0으로 바꾸고, PREVIEW_LOCK은 891b236으로 18시 재잠금 때까지 둔다. 2-8은 '무응답'으로 표기하고 #218은 머지하지 않는다.
    3. 이어서 #280 판정이 초록이면 스택을 넣는다. #256 head 이동은 오너 push 또는 위임 동의가 있어야 한다. 그다음 빈 alt 1줄 PR(D-1206-02)을 넣는다. 모두 18시 전이다.
    4. 12-09 18시 2-9 SHA는 D-1204-04 그대로 'main + #262 merge'다. #262가 2-8을 품고 있고 그 레벨 데이터는 891b236과 같다. 그래서 **이 SHA preview 하나를 2-9 대리와 2-8 재블라인드에 함께 쓴다.** 재블라인드는 미달 분기(D-1204-04)의 '스택 위에서 다시 잰다'와 같은 처리다.
    5. 무응답이 12-09 18시를 넘기면 이 SHA로 2-8 재요청을 1회 한다. 12-12 이후 2-9 답 요청과 한 패킷으로 묶는다.
    6. 출시 순서는 반드시 2-8 → 2-9다. 2-8 PASS 전에는 2-9 출시가 0이다. 12-07 주는 '주 2판 하한 미달(0판)'로 보고한다. 2-10(거울)은 보류하고, 12-14 주 둘째 판은 #281 예비 원리로 채운다(D-1204-06 용도 그대로).
    7. #275(하네스)의 '#218 머지 뒤 main 위' 조건은 이 경로에서 '해제·스택 머지 뒤 main 위'로 읽는다(#218이 없으므로). 2-9 대리 전에 머지한다.
  - **#212·#228(4:1):** 오늘부터 `card/227-stack` 위에서 착수한다. 오늘 우선순위는 #280 다음이다. 머지 창은 2-9 오너 답 뒤 ≥12-12, 늦어도 12-14다. 12-09 18시 전에 끝나면 그 전에 넣어도 된다.
  - **예측(5명):** AdSense 버튼은 12-28 주로 유지한다. 12-21 주는 T 조건 불성립으로 해당 없음이다. 하방 01-04 주가 되는 경우는 셋이다: ① 스택이 12-14까지 main에 들어가지 않음 ② #212·#228이 12-14를 넘김 ③ 무응답 장기화로 2-8·2-9 URL이 T 뒤에 생김. 12-10 20시 보고에 이 위험을 올린다(D-1204-04).
  - **재계산 일정표(A = 오너 12-07 20시 전 답, B = 무응답 지속):**

    | 날짜 | A | B |
    |---|---|---|
    | 12-06(일) | #280 ①[16] 시계 고정·②s3 기준 재생성 착수, #212·#228 브랜치 착수, #281 후보 지연 보고 | 같음 |
    | 12-07(월) 12시·20시 | #280 수정 커밋·판정(D-1206-03) | 같음 |
    | 12-07 20시 | 오너 재요청 패킷, #281 M2 필터 | 같음 |
    | 12-08(화) | #218 머지 → 라이브 체크 30분 → 해제 → 스택 → alt PR, #275 | 20시 무응답 판단(#280 재판정 마지막 컷도 20시) |
    | 12-09(수) 10시 | — | 해제 PR → 스택 → alt PR → #275 |
    | 12-09 18시 | 2-9 SHA(main+#262), PREVIEW_LOCK 재잠금 | 같음(같은 preview로 2-8 재블라인드) |
    | 12-10~11 | 2-9 대리 3명, 2-10 D+2 초안(PASS면) | 2-9 대리, 2-10 보류 |
    | 12-12~14 | 2-9 오너 답 → 2-9 출시 → #212·#228 머지, 장문 마지막 2편 | 2-8·2-9 답 한 패킷, #212·#228 머지 |
    | 12-14 주 | 2-10·2-11 | #281 판, 주 2판 하한 보고 |
    | 약 12-15 | T(장문 마지막 배포일) | 같음 |
    | 12-16~22 | check:live 7일(KST, D-1206-02), 12-16 오너 URL 검사 요청 | 같음 |
    | 12-22~23 | 조건 전부 참이면 20시 보고 '가능' | 같음(하방 위험 별도) |
    | 12-28 주 | 오너 버튼(예측) | 예측, 01-04 위험 |
- 버린 안:
  - 무응답 상한 12-10 18시(PX 1라운드): 12-09 18시 재잠금과 크롬 창이 이미 닫힌 뒤라 실익이 없다. PX가 철회했다.
  - #212를 12-11 전후에 넣기(D-1204-02 경로, 퍼즐 1라운드): 2-9 크롬 창과 겹친다. 철회했다.
  - 2-9 기준 빌드를 '안정화 SHA + 891b236 + #262'로(퍼즐 1·2라운드): 빌드 구성과 '2-9 출시 PR을 스택보다 먼저'라는 순서를 바꾸므로 D-1204-04 재론이다. 퍼즐이 철회했다.
- 반대 의견 기록:
  - PM은 상한을 12-09 12시로, 아트는 '12-08 20시 판단·12-09 오전'을 냈다. 진행자는 판단 시각(12-08 20시)과 실행 시각(12-09 10시)을 나눠 셋을 함께 담았다. 엔지니어링이 잰 실소요는 해제→스택→2-9 merge 약 4시간이다.
  - 아트는 '#212는 12-09 18시 전 목표'를 남겼다. 다수는 ≥12-12를 기본으로 두고 그 전은 허용으로 했다.
  - 퍼즐은 '2-8이 무응답인데 12-14에 스택이 먼저 들어가면 2-9는 잰 빌드와 출시 빌드가 달라져 대리를 다시 해야 한다'는 위험을 기록했다. 이 위험은 12-10 20시 보고에 올리고, 재론이 필요하면 다음 회의 안건이다.

## 2026-12-06 D-1206-02 check:live 3회는 모두 '빈 alt 17' 한 FAIL이고 새 FAIL은 0이다. AdSense 두 사이트 반려 통보: 우리 기록만으로는 시점을 판별할 수 없어 오너 캡처를 받는다. 조건 10개는 완화 없이 유지하고, 측정 방법을 보완하며, 조건 2개를 더한다 (팀 결정 회의 12-06 1회차, 오너 위임)
- 맥락:
  - **check:live 실행(`gh run list -w check-live.yml`):** 12-04 01:17Z 수동, 12-05 03:41Z schedule, 12-06 03:20Z schedule. 모두 failure이고 관문 FAIL은 같다. /play의 빈 alt 17(`PlayWorlds.tsx:360` 썸네일)이다. **새 FAIL 종류는 0이다.**
    - ok 항목: 200 64/64, noindex 0, canonical 64/64, main·h1 누락 0, 300단어 미만 0, Jaccard 최대 0.316, 광고 로더 허용 목록 밖 0, 광고 단위 0.
    - 보고 항목: learn 장문 6/10, 도식은 12-05부터 6편 모두 ≥2, lastmod 없음 41 → 24(/play/*는 #279로 해소. 남은 것은 /, /gallery, /daily, /play, /learn, /materials·재료 14, /about, /privacy, /terms, /contact).
    - cron `23 22 * * *`(07:23 KST)은 5시간 18분, 4시간 57분 늦게 돌았다. 누락은 없다. 엔지니어링이 잰 결과, metrics·difficulty-nightly도 5~8시간 늦는다(저장소 전체 패턴). 팀 dispatch는 403이다.
    - `compareRuns`(check-live.mjs:154-160)는 직전 run과 비교한다. 그래서 12-05의 '바뀐 `<main>` 5'(/learn + 장문 4)는 12-04 배포 3회의 합이라 배포일 하나로 돌릴 수 없다. URL 증감은 예외 없이 T 후보로 찍힌다.
  - **AdSense 기록:** 1차 반려 09-21(콘텐츠 없는 화면의 광고 + 가치 낮은 콘텐츠), 11-16 검토 요청, 2차 반려 11-25(가치 낮은 콘텐츠). `docs/adsense/`에는 11-16 파일 하나뿐이다. **11-25 뒤 검토 요청 기록은 repo 어디에도 없다.** 12-06 오너가 '샌드랩·미니게임 허브 둘 다 반려'를 알렸고, 사유 원문·날짜는 아직 없다.
  - **흔한 반려 사유별 대조(라이브 curl 12-06, 5명):**
    - 가치 낮은 콘텐츠(가장 유력):
      - 좋은 점: 300단어 미만 0, Jaccard 0.316, 공략 505~783단어, 장문 도식 6/6.
      - 약점: 장문 6/10이다. sitemap 64개 중 레벨+공략 34개(53%)가 같은 틀이다. /play/1-1은 `<main>` 348단어 중 판 고유 Notes가 약 100단어다(퍼즐). /play에 'More World 2 rooms are coming soon'이 2회 나온다.
    - 사이트 탐색: 대부분 페이지는 머리말·꼬리말 링크가 있다. 그러나 **/daily 서버 HTML의 내부 링크는 /, /learn, /play 셋뿐이다**(꼬리말·About·Privacy 없음, 진행자 재확인). /daily는 조건 7 URL이다. /about·/learn·/play/2-5·/privacy의 og:url은 홈이다(`layout.tsx` openGraph.url). canonical은 정상이다.
    - 정책 위반: 광고 로더는 허용 목록 안이고 광고 단위는 0이다. Privacy에 Google 쿠키 고지가 있다. 9월 사유(콘텐츠 없는 화면의 광고)는 해소된 상태가 유지되고 있다. 정책 센터 내용은 오너 화면으로만 알 수 있다.
    - 사이트 미준비: ads.txt 200(pub 일치), adsense 메타, robots Allow, sitemap 64, 필수 4쪽 200. 해당 없음으로 본다.
- 회의: D-1206-01과 같은 5명, 같은 회의.
- 선택:
  - **반려 시점 판별(4:1, 판정 보류):** 가능성은 둘이다. (a) 11-25 결과를 지금 본 것, (b) 우리가 모르는 새 신청의 3차 반려. PX·아트는 (a) 쪽이 더 그럴듯하다고 봤지만, 기록이 없다는 것만으로는 (b)를 배제할 수 없다. 판별은 오너 캡처로만 한다(아래 지원 요청).
    - (a)면 예측(12-28 주)을 유지한다.
    - (b)이고 검토 버튼이 비활성이면(answer/7003627) 표시된 날짜가 하한이다. 조건은 그대로다. 그때 예측을 다시 잡는다.
    - 두 사이트가 같은 pub 계정이면 재신청을 같은 주에 겹치지 않게 엇갈린다(PM).
  - **조건 10개 유지, 완화 0(5명).** 측정 방법 보완(5명, 세부 4:1):
    - 조건 4 '7회 연속'은 **KST 날짜 7일 연속**으로 센다. 그 날짜에 schedule run이 ≥1이고 failure가 0이어야 한다. run이 없는 날이 있으면 0부터 다시 센다. 수동 실행은 증거로 세지 않는다. 집계는 T 배포 완료 뒤, T+1 00:00 KST부터다.
    - check-live.yml에 백업 cron `23 2 * * *`(11:23 KST)를 둔다. 8시간 늦어도 같은 KST 날짜 안에 든다(PM). run 수가 아니라 날짜로 세므로 완화가 아니다.
    - T 판정은 배포 SHA별 `check:thin --json` 전후 diff로 한다. `compareRuns`에 예외 목록을 둔다(오늘의 레벨, D-1204-04 표 8의 2-8 한 판). 장문·2-9 등 나머지 URL 증감은 T다. 2-9는 T 전에 출시하거나 버튼 뒤로 간다.
  - **조건 추가(강화):**
    - ⑪ 모든 sitemap URL의 서버 HTML에 /about·/privacy·/contact 링크가 ≥1이다(5명). /daily는 `src/app/daily/page.tsx`로 고친다. CHROME_RE 밖이고 #218 0줄 대상 경로도 아니다. `src/components`는 고치지 않고 import만 한다. 꼬리말은 `<main>` 밖이라 T와 무관하다.
    - ⑫ 서버 HTML에 'coming soon' 0이다(4:1). /play 문구는 #212 수락 항목에 넣는다. 'Loading…' 류 서버 문구는 보고 항목이다.
    - 조건 10에 '12-06 반려 통보 캡처와 시점 판별 결과'를 포함한다(5명).
    - 보고 항목(관문 아님): 하위 페이지 og:url·og:title 자기 페이지화, /play/<id> 판 고유 Notes 단어 수 표.
  - **빈 alt 17(5명):** `PlayWorlds.tsx:356-360` 썸네일을 aria-hidden 장식으로 처리하는 1줄 단독 PR이다.
    - check-live.mjs:72-92가 #230 때부터 '장식 = 자기·조상 aria-hidden 또는 role presentation/none'을 합격으로 정의한다. 87행 '다음 판' CTA가 이미 같은 패턴이다. 그래서 장식 처리는 완화가 아니다.
    - 부모 링크의 `aria-label`(385-389행)이 이름을 주므로 서술형 alt는 중복 낭독이다.
    - 위치: #218 0줄 조건 때문에 해제·스택 직후, 12-09 18시 전이다. 놓치면 #228에 넣는다.
  - **조건 진행표(12-06 기준):**

    | # | 조건 | 상태 | 다음 행동·담당 |
    |---|---|---|---|
    | 1 | 스택·#212·#228 머지·배포 | 막힘(동결·#280 결함·브랜치 0) | #280 → 해제 → 스택, #212·#228 ≤12-14 · 엔지니어링·S1 |
    | 2 | #229 결과 파일 P1·P2 | 진행(P1 RC 결과 파일 없음) | 안정화 SHA로 P1, #228 빌드로 P2 · 아트·PM |
    | 3 | learn ≥10·figure ≥2 | 진행(6/10, 도식 6/6) | #242~#245 12-07 주·12-14 주 2편씩 · S2 |
    | 4 | check-live 7일 연속 | 막힘(빈 alt FAIL, T 전) | alt PR, 백업 cron·KST 집계·T SHA 판정 · 엔지니어링 |
    | 5 | main verify-ads·check:thin | 충족(check-live 빌드 단계 초록) | T 날 재확인 · 팀 |
    | 6 | 바뀐 URL lastmod T 이후 | 진행(없음 24) | `sitemap.ts` 나머지 24 · 엔지니어링·PX |
    | 7 | 오너 URL 검사 6곳 | 대기(T 뒤) | 12-16 요청 · 오너 |
    | 8 | 색인 ≥80%·크롤링됨-색인 안 됨 ≤10 | 미상(#117 미머지) | 오너 숫자 2개 주 1회 · 오너 |
    | 9 | 버튼 활성·자동 광고 꺼짐·ADS_ENABLED=false | ADS false 충족, 나머지 미상 | 오너 캡처 · 오너 |
    | 10 | docs/adsense 반려 기록·T 전후 실측표 | 미충족 | 11-25·12-06 기록 · PM·PX |
    | 11 | 전 URL 정책 링크 ≥1(새) | 미충족(/daily) | `daily/page.tsx` 꼬리말 · S1 |
    | 12 | 서버 HTML 'coming soon' 0(새) | 미충족(/play 2회) | #212 수락 항목 · S1 |
- 버린 안:
  - 수동 실행으로 빈 날 보충(PM 1라운드): dispatch가 403이고, 예약 연속성을 증명하지 못한다. 철회했다.
  - UTC 날짜 집계(PX 1라운드): 5~8시간 지연이 UTC 날짜를 넘긴다. 철회했다.
  - 서술형 alt(아트·PX·PM 1라운드): 링크 aria-label과 같은 말을 반복한다. 철회했다.
  - 반려 직후 개선분이 이미 라이브에 있으니 바로 재신청(위원 예상 반대): 장문 6/10, 빈 alt FAIL, 재크롤 전이다. 버튼은 D-1204-02대로 1회만 누른다.
- 반대 의견 기록:
  - 아트는 ⑫를 보고 항목으로 두자고 했다(엔지니어링 '미준비 의심 낮음'). 다수는 '고치기 싸고 반려 신호를 지운다'로 관문을 택했다.
  - 엔지니어링은 백업 cron을 `23 10`으로 냈다. 진행자는 8시간 지연이 KST 날짜를 넘기는 문제를 짚은 PM 안을 택했다.

## 2026-12-06 D-1206-03 #280 [17] 뒤로가기 복원 결함 수정 범위: SpillHud.tsx 399행 data-notes를 빌드 상수로 서버부터 붙이고, ≥900 CSS 자리 확보 1규칙을 더한다. render/** 0줄, `<main>` 텍스트 불변. 머지 조건은 그대로이고 '하이드레이션 전후 높이 차 0'을 더한다. 커밋 12-07 12시, 판정 12-07 20시 (팀 결정 회의 12-06 1회차, 오너 위임)
- 맥락(#280 판정 로그, `card/227-stack` 44df961 계측, #280 코멘트 12-06):
  - [17] 1440에서 노트(scrollY 909) → 공략 → 뒤로가기를 하면 scrollY가 0이 된다. 원인은 `SpillHud.tsx:580` scrollTo 경합이 아니다(호출 0건). 가짜 시계 20회 중 12회 성공, 실시간 20회 중 14회 성공이다. back_forward이고 bfcache는 아니다. 폴링 뒤에도 0이 그대로다.
  - 기전:
    - 서버 그림에 `data-notes`가 없다. 399행 `desk ? … : undefined`이고, desk는 마운트 뒤 `vw >= DESKTOP_MIN(900)`으로 정해진다.
    - 그래서 ≥900 기본 규칙(spill.css:106-111, height 100dvh·overflow hidden)이 걸리고, 하이드레이션 전 scrollHeight가 900이다.
    - 하이드레이션 뒤에는 `[data-notes='below']`(1677~)가 붙어 2107이 된다. 크롬 복원은 짧은 문서에서 끝나면 다시 시도하지 않는다.
  - 데스크톱 사용자가 노트를 읽다 공략에 갔다 돌아오면 30~40%가 맨 위로 간다(헤드리스 기준). PR3b에서 생겼고 라이브에는 없다.
  - D-1204-05는 '580 경합이면 그 1곳, 폴링 뒤 남으면 xfail 금지·제품 결함·머지 연기'였다. 580 전제가 거짓이라 수정 범위를 새로 정해야 한다.
  - 확인(엔지니어링·아트·퍼즐):
    - `data-notes`·`data-fill` 선택자 25곳은 전부 `@media (min-width:900px)` 안이다.
    - 1366·1440은 card 폭이라 aside 안의 desk 조건 자식(l2·solve-row·hint-row)이 렌더되지 않는다.
    - 하이드레이션 전후로 달라지는 aside 내용은 541행 `desk && 'Field notes'` 제목 하나다. 이 블록은 24px로 고정이다(margin 0 0 8px spill.css:1696, line-height `--sl-play-lh-cap` 16px).
    - `.sl-spill:not([data-ready])` 숨김(P11, spill.css:1113-1117)은 그대로 둔다.
- 회의: D-1206-01과 같은 5명. 1라운드는 A(서버부터 속성) 4명, B(CSS만) 먼저 1명(PM)이었다. 반론 라운드에서 5명 모두 A로 모였다.
- 선택:
  - **수정 범위(5명):**
    - ① `SpillHud.tsx:399` `data-notes`를 desk가 아니라 `DESK_LAYOUT`(빌드 상수)로 서버 그림부터 붙인다. 클라이언트 첫 렌더도 같은 값이라 하이드레이션 불일치가 없다. `data-desk`·`data-fill`은 desk 조건 그대로 둔다(fill은 1행 100dvh 안이라 높이와 무관).
    - ② 제목 높이(엔지니어링·PM, 1순위): ≥900 미디어 안에 `.sl-spill[data-notes='below']:not([data-desk]) > .sl-sp-aside::before{content:'';display:block;height:calc(var(--sl-play-lh-cap) + 8px)}` 1규칙을 둔다. data-desk와 제목이 같은 렌더에서 붙으므로 자리표시가 제목으로 바뀌고 차는 0이다. `<main>` 텍스트·접근성 트리·390은 그대로다.
    - ②가 '차 0'을 못 맞추면 2순위(퍼즐·PX·아트 허용)로 간다. 541행 제목을 서버부터 렌더하고 `<900`에서 `display:none`으로 숨긴다. 이때 `<main>` 차이는 /play/* 17쪽의 'Field notes' 2단어뿐이어야 하고, 해시 diff 목록과 Jaccard(≤0.35)를 #280과 `docs/adsense/`에 적는다. 스택과 같은 배포에만 싣는다.
    - 앱 경로 diff(44df961→새 SHA)는 위 범위 말고 0줄이다. `src/lib/spill/render/**`는 0줄이다.
  - **거부(5명):** (C) 앱 JS로 스크롤 저장·복원은 브라우저 복원과 경합하고 원인을 가린다. (D) 하네스만 고치기는 D-1204-05가 금지(xfail 금지)했다.
  - **수락 기준(D-1204-01·05 조건 전부 + 아래, 5명):**
    - JS를 막은 데스크톱과 하이드레이션 뒤의 scrollHeight, aside offsetTop, aside 첫 자식 offsetTop이 1366·1440에서 차 0이다(서브픽셀 ±1).
    - [17] 단독 루프: 실시간 20/20, 가짜 시계 20/20, 각각 1366·1440. 복원 909±4. 노트 맨 끝(최대 scrollY)에서 출발한 복원 20/20(퍼즐).
    - 12장 raw 0(+#255 기준 재생성), 390 6장 diff 0(트레이 안 포함), 390 `.sl-spill` 계산 스타일 해시 불변, CLS 0(1366·1440·375), 하이드레이션 경고 0, `data-notes`·`data-fill` 선택자가 ≥900 미디어 밖에 0개(기계 단언).
    - [16] 같은 빌드 10쌍 raw 0, e2e 연속 5회 631/631, board-size 60/60, [9] 66/66, verify EXIT 0, selftest 15/15, Retry 맨 위 이동 e2e 유지. 하나라도 실패하면 0부터 다시 센다.
    - 아트 눈 확인(400% 크롭): 기존 18장 + 1440 복원 뒤 화면(제목 위치 포함), 900·960 경계 첫 화면, JS 없는 1440 첫 화면·노트.
  - **순서·마감(5명, 판정 시각 4:1):**
    - ①[16] 시계 고정·②s3 기준 재생성은 [17]과 독립이라 지금 진행한다.
    - 수정 커밋 **12-07(월) 12시**, 판정 로그 **12-07 20시**. 미달이면 1회 고쳐 다시 재고, 마지막 컷은 12-08 20시(무응답 판단 시각)다.
    - 커밋은 `card/227-stack` 위에 한다(merge·rebase·force push 금지, PR 없음). 담당 S1·엔지니어링, 리뷰 PM, 눈 확인 아트.
  - **못 맞출 때(5명):** 12-08 20시까지 초록이 아니면 결함 있는 스택은 넣지 않는다. D-1204-04대로 2-9 기준 빌드는 스택 없이 main(+#218)+#262이고, 2-9를 스택보다 먼저 넣는다. 스택 하드 마감은 12-14다(T 경로, D-1206-01 하방 ①).
- 버린 안:
  - B(CSS `:not([data-ready])`에 below 규칙 복제, PM 1라운드): 빌드 상수를 몰라 side 빌드에서 틀리고, 약 10개 규칙이 중복되며, data-ready와 data-desk 사이에 틈이 남는다. 철회했다.
  - 399·400 두 줄만(아트 1라운드), 399 한 줄만(퍼즐·PX 1라운드): 제목 24px 차이로 스크롤 앵커링이 복원을 밀 수 있다. 철회했다.
  - 실패 시 '안정화 SHA + 891b236 + #262'로 2-9 측정(퍼즐): 미달 분기에는 초록 SHA가 없고, D-1204-04 재론이다. 철회했다.
- 반대 의견 기록:
  - 엔지니어링은 판정을 12-08 10시까지 허용하자고 했다. 다수는 재시도 1회 여유를 위해 12-07 20시를 택했다.
  - 아트는 '스택은 초록인데 오너가 무응답'인 분기라면 안정화 SHA 기반 2-9 빌드가 타당할 수 있다고 남겼다. 다음 회의 후보다(D-1206-01 반대 의견과 같은 갈림길).
- 실행: #280 코멘트(범위·수락 기준·마감), #227 코멘트(머지 조건 추가), 새 카드 #284(check:live 측정 보완·⑪⑫ 검사)·#285(docs/adsense 반려 기록)·#286(/daily 꼬리말·빈 alt 장식 처리), #218·#262·#212·#228·#275·#281 코멘트(일정). 회의 기록: #sandlab 12-06 스탠드업 스레드(Slack 연결 실패 시 작업 폴더 원문).
- 오너 지원 요청(기본안이 있다, 답이 없으면 기본안대로 간다):
  - **지금(12-06): AdSense 반려 사실 확인, 두 사이트 각각.**
    - 반려 메일의 수신일·제목·사유 문구 원문
    - AdSense '사이트' 화면의 상태와 날짜, 검토 버튼 활성 여부(비활성이면 표시된 날짜), 정책 센터 항목 유무
    - 11-25 뒤 검토 요청을 누른 적이 있는지, 있다면 날짜
    - 두 사이트가 같은 pub ID인지
    - 기본안: 답이 없으면 '판별 불가'로 두고 조건 9·10을 미충족으로 유지한다. 버튼은 누르지 않는다.
  - **12-07 20시 재요청 패킷(D-1204-04):**
    - ① 2-8 블라인드 답(기존 문구 그대로)
    - ② #256 head를 #280 판정 SHA로 옮기는 fast-forward push 팀 위임(예/아니오). 조건은 판정 SHA만, push 직전 `merge-base --is-ancestor` 확인, force 금지다. 기본안: 아니오(오너 push 대기)
    - ③ Search Console 숫자 2개(색인 수, '크롤링됨-색인 안 됨' 수)
  - 새 결제·계정·키·외부 게시·AdSense 버튼 요청은 없다.

## 2026-12-08 D-1208-01 #256 head를 #280 판정 RC aa65c7c로 옮기는 FF push는 오늘(12-08) 즉시 한다. 실행은 메인 세션 엔지니어링 칸이고 검수는 PM 칸이다. `card/227-stack`·`card/227-pr2-chrome`은 머지까지 커밋을 잠근다. 해제 뒤 최종 CI는 close→reopen으로 받는다 (팀 결정 회의 12-08 1회차, 오너 위임 12-08)
- 맥락:
  - 12-08 오너가 "팀 결정으로 다 진행"이라고 위임했다. D-1206-01 ③·D-1206-03 지원 요청 ②의 '#256 FF push 팀 위임'(기본안 '아니오')에 대한 동의가 이것으로 충족된다.
  - 실측(12-08): `refs/pull/256/head` = 326426c(브랜치 `card/227-pr2-chrome`), `card/227-stack` = aa65c7c9458444eeb92efed4f9fc0f8481176f33.
    - `merge-base --is-ancestor 326426c aa65c7c`는 참이다(8커밋).
    - `merge-tree --write-tree origin/main(1a6c12d) aa65c7c`는 충돌 0이다.
    - main은 스택 갈래 뒤로 27커밋 앞서 있고, src 변경은 12파일이며 동결 경로는 0이다.
  - #280 판정 로그 표는 'PR CI 1회 — 해당 없음'이다. aa65c7c는 PR CI를 거친 적이 없다. dispatch는 403이라 PR CI가 유일한 CI 증거다(D-1204-04).
  - render-guard.yml의 render 잡은 main 체크아웃으로 판정한다. 해제 PR 머지(`push: paths .github/blind-freeze`) 때 render-sync가 열린 PR의 `headRefOid`를 다시 판정한다. 해제 뒤 `renderDecision`은 `src/lib/spill/render/**`만 보고, 스택은 그 경로를 0줄 바꾼다. 그래서 push 시점과 상관없이 끝 상태는 같고, 다른 것은 증거를 얻는 시각뿐이다(엔지니어링). deploy.yml은 main push에서만 돈다.
  - 아트 400% 크롭 서명(D-1204-05 #256 안내)은 코멘트가 0건이다.
- 회의: 프로덕트 기획, 퍼즐·게임 디자인, 아트·UI, 플레이어 경험·성장, 엔지니어링·성능 5명이 근거를 직접 읽고 독립 입장을 냈다. 반론 1라운드를 거쳤고, D-1208-01~04 전체의 입장 변경은 8건이다. 회의록: 작업 폴더 `mtg20-sand/minutes.md`(Slack 연결 실패).
- 선택:
  - **시각(5명, 1라운드에서는 '20시 전'·'20시 판단 직후'가 각 1명이었다):** 오늘 즉시 한다. push는 main도 RC도 바꾸지 않는다. 빨강을 일찍 알수록 고칠 여유가 생긴다.
  - **절차(5명):**
    1. `git ls-remote origin card/227-pr2-chrome card/227-stack`로 확인한다. stack ≠ aa65c7c면 중단한다.
    2. `git merge-base --is-ancestor <현재 pr2 head> aa65c7c`가 거짓이면 중단한다.
    3. `git push origin aa65c7c9458444eeb92efed4f9fc0f8481176f33:refs/heads/card/227-pr2-chrome`. force와 `+`는 금지한다.
    4. `refs/pull/256/head` = aa65c7c를 확인하고, PR CI run id와 결과를 #256·#280에 적는다.
  - **커밋 잠금(5명):** #256 머지까지 `card/227-stack`·`card/227-pr2-chrome`에 새 커밋, merge, rebase, force, Update branch를 모두 금지한다. 새 커밋이 생기면 #280 판정은 무효다.
  - **빨강이면(5명):** 12-09 스택 머지는 0이다. 원인을 #280에 적고 D-1206-03 '못 맞출 때' 분기로 간다(2-9 기준 빌드는 스택 없이, 스택 하드 마감 12-14). 같은 merge ref를 rerun해 얻은 초록은 증거로 세지 않는다. 동결 중 `pr-guard/render` 빨강은 예상된 상태라 라벨이나 본문 줄로 풀지 않는다.
  - **D-1204-01·04의 '해제 당일·해제 직후 head 이동'은 시점 정정이다(재론 아님).** 목적인 PR CI 증거와 render-sync 재판정은 그대로 지켜진다.
  - **해제 뒤 최종 증거(5명):** 해제 PR을 머지한 뒤 #256을 close→reopen한다. ci·pr-guard·render-guard가 모두 `reopened`에 반응하므로 새 merge ref로 1회씩 돈다. `gh run rerun`(옛 merge ref)과 Update branch(새 커밋)는 금지다. `ci-256` 그룹은 cancel-in-progress라 reopen 직후에는 push하지 않는다.
  - **스택 머지 조건(D-1204-01·05·D-1206-03 그대로 + 명시):**
    - reopen 뒤 CI 초록, render-sync 뒤 `pr-guard/render` 초록
    - head = aa65c7c(기계 확인)
    - #256에 aa65c7c 기준 아트 400% 크롭 서명 코멘트
  - **900 헤더 겹침(#288)은 머지 조건이 아니다(5명).** 수락 기준(1366·1440·390)에 없는 조건을 사후에 만들지 않는다.
    - 머지 전에 라이브 main 대 RC 비교 캡처 1쌍(900·1024)을 #288에 붙인다.
    - 스택이 만든 회귀면 '알려진 회귀'로 적고, 크롬 창이 다시 열린 뒤(≥12-12) 늦어도 12-14에 고친다.
    - 그 폭에서 목표·조작 판독을 가리는지 적는다. 가리면 다음 회의 안건이다(퍼즐 조건).
- 버린 안:
  - 해제 직후 push(D-1204-01·04 문구 그대로): 12-09 실소요 약 4시간 안에 CI 11~17분과 빨강 대응이 얹힌다. 끝 상태는 같다.
  - 20시 무응답 판단 뒤 push(퍼즐 1라운드): 위임으로 패킷 ②의 답이 이미 났다. 퍼즐이 철회했다.
  - 900 겹침을 머지 차단으로: 사후 기준 신설이다. 지금 고치면 RC가 무효가 된다.
- 반대 의견 기록: 없음(5명). 퍼즐의 '판독을 가리면 재블라인드 SHA 전 수정' 조건은 RC 잠금과 크롬 머지 금지 창(12-09 18시~) 때문에 '기록 → 다음 회의 안건'으로 담았다.

## 2026-12-08 D-1208-02 해제 PR은 오늘 20시 무응답 판단 뒤 draft로 미리 연다. RENDER_FREEZE만 0으로 바꾸고 PREVIEW_LOCK은 18시 재잠금까지 891b236으로 둔다. 12-09 10:07 예약 작업은 '만들기'에서 '확인 → ready → 머지'로 바뀐다 (팀 결정 회의 12-08 1회차, 오너 위임 12-08)
- 맥락:
  - 해제 PR 초안(작업 폴더 `s1-unfreeze-pr.md`)이 참조하는 패치 파일 `s1-unfreeze.patch`가 없다(엔지니어링 발견, 진행자 확인). `5f22ffb..origin/main`에서 `.github/blind-freeze`·`checks.test.mjs` 변경이 0이라 다시 만드는 비용은 작다.
  - 초안은 PREVIEW_LOCK=0까지 바꾼다. 그런데 D-1206-01 B 경로 ②는 'PREVIEW_LOCK은 891b236으로 18시 재잠금 때까지 둔다'이다. `checks.test.mjs` 270행 `expect(repo.renderFreeze).toBe(true)`(267행 테스트 이름)는 바꿔야 한다. previewLock은 형식 검사만 해서(271~273행) 891b236으로 두어도 통과한다.
  - pr-guard: `.github/blind-freeze`는 high-risk 경로다. PR을 열면 `team-2review` 라벨이나 승인 2개가 있을 때까지 빨강이다. render 잡은 이 PR에 success다(render·크롬 경로 0). render-sync와 deploy는 main push에서만 돈다. 그래서 열어 두는 것만으로는 해제도 배포도 일어나지 않는다(엔지니어링, 워크플로 파일 확인).
  - main 브랜치 보호는 404(미보호)다. 실수로 머지되면 즉시 해제·배포가 된다.
- 회의: D-1208-01과 같은 5명, 같은 회의. PM이 1라운드에서 제안했고, 반론에서 5명 모두 조건부로 찬성했다.
- 선택:
  - **여는 조건:** 오늘 20시까지 오너 2-8 답이 없을 때만 연다. 답이 오면 D-1204-04 A 순서(#218 먼저)로 간다.
  - **draft**로 연다. 본문 첫 줄에 "12-09 10:07 예약 작업 전 머지 금지"를 적는다.
  - **변경:** `.github/blind-freeze`의 `RENDER_FREEZE=1` → `0` 한 줄과 `checks.test.mjs` 267·270행이다. PREVIEW_LOCK 줄은 그대로 둔다. 초안 md와 다르므로 본문에 적는다.
  - **검증:** `npx vitest run scripts/checks/checks.test.mjs` 초록, 오답 검사(표식만 바꾸면 1 failed)를 본문에 붙인다. 2중 리뷰(엔지니어링·PM)는 오늘 끝낸다. 12-09 10:07에 최신 main에서 `pnpm verify`를 다시 돌린 뒤 approve 유지 여부를 확인한다.
  - 초안 주석 '해제 당일에만 올린다'는 '머지는 해제 당일에만'으로 정정한다.
  - **12-09 10:07 순서(B 경로, D-1206-01을 실행 세부만 정정):**
    1. 오너 무응답을 재확인하고 `pnpm verify`를 돌린다.
    2. 해제 PR을 ready로 바꾸고 머지한다. 머지 SHA·KST를 DECISIONS에 적는다(#231).
    3. render-sync가 #256 상태를 다시 썼는지 확인한다.
    4. #256을 close→reopen해 CI를 돌린다.
    5. D-1208-01 머지 조건(아트 서명, #288 비교 캡처 포함)을 확인한다.
    6. #256을 머지하고 deploy를 확인한다.
    7. 빈 alt PR(#286)을 낸다.
    8. #275를 낸다.
    - 모두 18시 전에 끝낸다. #256 push는 이 순서에서 빠진다(D-1208-01).
- 버린 안:
  - 10:07에 처음 열기(초안 문구): CI와 high-risk 2중 리뷰가 임계 경로에 그대로 얹힌다.
  - ready로 미리 열기: 미보호 main에서 실수로 머지되면 즉시 해제·배포가 된다.
  - 초안대로 PREVIEW_LOCK=0: D-1206-01 ②와 어긋난다(12-09 10시~18시 preview 잠금이 풀린다).
- 반대 의견 기록: 엔지니어링은 '20시 판단 뒤에 연다'를, PM·PX·아트는 '오늘'을 냈다. 진행자는 둘을 합쳐 '오늘 20시 판단 뒤'로 정했다.

## 2026-12-08 D-1208-03 2-8 블라인드: 기준은 그대로다. 대리 PASS만으로는 출시하지 않는다. 12-09 18시 SHA에서 오너 재블라인드와 캡처 대리 3명 재측정을 함께 하고, 같은 SHA에서 둘 다 PASS여야 출시한다. #218 '891b236 대비 0줄' 조건은 '재블라인드 SHA 대비'로 대체한다(완화 아님) (팀 결정 회의 12-08 1회차, 오너 위임 12-08)
- 맥락:
  - 오너의 2-8 블라인드 답은 12-04 요청과 12-07 재요청 뒤에도 없다. 오너 본인의 플레이는 위임으로 대체할 수 없다(전제).
  - D-1203-02: 캡처 대리 PASS는 필요조건이고 최종 판정은 오너다. 대리 PASS여도 오너가 FAIL이면 오너가 이긴다. D-1206-01: 블라인드 PASS 없이는 2-8 출시가 0이다.
  - 891b236 대리 3명 PASS(12-04)는 스택 전 크롬에서 잰 것이다. B 경로에서는 12-09에 스택이 먼저 들어간다. 스택은 HUD·Run·결과 판 타이밍을 바꾼다(D-1204-01). 판독 관문은 화면에서만 잴 수 있다.
  - 2-8 한 판(play+guide)은 T에 넣지 않는다(D-1204-04 표 8). 2-9는 D-1206-02 'T 전에 출시하거나 버튼 뒤'에 묶인다.
- 회의: D-1208-01과 같은 5명, 같은 회의.
- 선택:
  - **대리 PASS로 출시하는 안은 채택하지 않는다(5명).** D-1203-02·D-1206-01 단언을 완화하는 안이라 이 회의의 권한 밖이다. 위임은 결정권을 넘긴 것이지, 오너 플레이를 넘긴 것이 아니다.
  - **재측정(강화, 5명, 반론에서 2명이 찬성으로 옮김):**
    - 12-09 18시 SHA(main + #262 merge) preview로 2-8 캡처 대리 3명을 새 세션으로 다시 돌린다. 창은 12-10~11(2-9 대리와 같은 창)이다. 세션은 2-9 대리와 분리하고, 같은 대리가 2-8→2-9를 이어서 하지 않는다.
    - 오너 재블라인드 요청은 대리 결과를 기다리지 않는다. 12-09 18시에 보낸다(D-1206-01).
    - **출시 조건은 같은 SHA에서 대리 재측정 PASS와 오너 PASS 둘 다다.** 대리가 FAIL이면 오너 답과 상관없이 출시하지 않는다. 판정 기준은 D-1203-02·D-1204-04 0단계 그대로다(2-2 기준선, 없으면 ≥7).
  - **#218 출시 조건 재기술(대체, 완화 아님, 5명):**
    - 스택 머지 뒤에는 `git diff 891b236 <머지 SHA> -- src/lib/spill src/ui-next src/components` 0줄이 성립할 수 없다.
    - 그래서 '재블라인드 SHA 대비 2-8 출시 머지 SHA의 같은 경로 diff는 #262 몫 레벨 데이터뿐'으로 바꾼다.
    - 재블라인드 SHA = 오너·대리가 실제로 본 preview 배포 SHA임을 기계로 확인한다.
    - 이 대체는 위 재측정(대리와 오너가 같은 SHA)이 있을 때만 유효하다. 891b236 대리 근거만으로 쓰면 완화다.
  - **오너 패킷에 '대리 PASS로 출시 허용' 선택지는 넣지 않는다(5명, PM이 반론에서 옮김).** 블라인드 요청에 '안 해도 된다'는 신호가 된다. 오너는 기준을 언제든 스스로 바꿀 수 있다.
  - **12-14 무응답 처리(3:2 → 진행자 정리):**
    - 2-8은 T 제외 판이다. 그래서 미리 버튼 뒤로 보내지 않는다.
    - 2-9는 D-1206-02 'T 전에 출시하거나 버튼 뒤'를 그대로 적용한다(재진술). 확정 판단은 12-14 보고에서 한다. 12-10 20시 보고에는 하방 ③(01-04 주) 위험을 올린다.
  - 공급: 12-07 주는 '주 2판 하한 미달(0판)'로 보고한다. 미달 판을 intro로 내려 채우지 않는다(D-1203-12).
- 버린 안:
  - 대리 3명 PASS로 출시하고 오너는 사후 확인: 단언 완화다.
  - 891b236 대리 PASS를 그대로 쓰고 오너만 재요청(D-1206-01 문구): '잰 빌드 = 출시 빌드'가 깨진다.
  - 블라인드 패킷에 완화 선택지를 넣는 안(PM 1라운드): 철회했다.
  - 12-14에 2-8·2-9를 미리 버튼 뒤로 확정(PX·PM·엔지니어링): 2-8은 T 제외 판이라 판 공급만 깎는다. 2-9 부분만 재진술로 남겼다.
- 반대 의견 기록:
  - PX·PM·엔지니어링은 2-8까지 버튼 뒤 확정을 지지했다. 퍼즐·아트는 '미리 확정하면 그 사이 오너가 답해도 창이 닫힌다'로 반대했다.
  - PM은 '대리 PASS 출시 허용' 질문을 12-14에 따로 올리자고 남겼다. 진행자는 12-14 보고에서 다시 본다(그때도 완화안 표기, 기본 아니오).

## 2026-12-08 D-1208-04 그 밖의 '오너 결정 대기' 항목: 기본안이 기록된 진행 선택만 팀이 집행한다. 오너 플레이·지각·계정 행위는 위임하지 않는다. #211은 12-10 18시 기본안(fx 클리어 카드)대로 가고, '배경+C'는 지금 채택하지 않는다 (팀 결정 회의 12-08 1회차, 오너 위임 12-08)
- 맥락:
  - #211(오너 10분 패킷, PR #226 머지)은 12-03에 COMPLETED로 닫혔지만 답은 없다. 마감은 12-10 18시이고, 기본안은 fx 클리어 카드(≥12-12, D-1204-01)다. 팀 추천은 '배경+C'다(D-1203-11 코멘트).
  - 2-2 블라인드 기준선은 없다. 2-8 판정은 '≥7'로 한다(D-1204-04 0단계).
  - D-1202-01·#104: 실행은 '1-1~1-3 오너 10분 승인 뒤'다(확산 금지 관문).
  - main 브랜치 보호는 404다(오너 설정 몫).
- 회의: D-1208-01과 같은 5명, 같은 회의. 1라운드 이견 2건(아트 '1-1~1-3 팀 관문 갈음', PX '배경+C 팀 채택')은 반론에서 다수안으로 모였다.
- 선택(5명):
  | 항목 | 위임 | 처리 |
  |---|---|---|
  | #256 FF push | 가능 | D-1208-01 |
  | #211 '다음 렌더 수' | 기본안 집행 | 12-10 18시까지 답이 없으면 fx 클리어 카드(D-1204-01 관문, ≥12-12). '배경+C'는 지금 채택하지 않는다. 열려면 다음 회의 안건으로 올리고 '오너 취향 미반영'으로 표기한다. 최소 조건은 같은 회차 +0.5, `render-card`, ≥12-12, fx와 겹치지 않는 측정이다 |
  | #211 질문 1~2(오너 인상)·2-2 블라인드 기준선 | 불가 | 오너 지각·플레이. 2-2가 없으면 ≥7 |
  | D-1202-01·#104 1-1~1-3 오너 10분 승인 | 불가 | 팀 관문으로 갈음하면 측정 주체를 바꾸는 완화다. 팀 채점은 승인 요청 준비물로만 쓴다. D2 카드는 계속 보류한다 |
  | 2-8·2-9 블라인드 | 불가 | D-1208-03 |
  | Search Console 숫자, AdSense 캡처·재심사 버튼, www DNS, 새 계정·결제·키, 외부 게시 승인, main 브랜치 보호 | 불가 | 오너 본인. AdSense 조건 7~10은 미충족으로 유지한다(D-1206-02) |
  - **오너 패킷 하나(12-09 18시):** 순서는 다음과 같다. 항목마다 무응답 시 기본안을 적고, #256 위임 질문은 뺀다.
    1. 2-8 재블라인드: 링크 1개, 15분 이하, 해답·장치 이름 0
    2. Search Console 숫자 2개
    3. AdSense 반려 캡처(D-1206-02)
    4. #211 1~3(선택)
- 버린 안:
  - 1-1~1-3 승인을 팀 관문(새 reviewer 3명 + 아트 눈)으로 갈음(아트 1라운드): 오너 전용 관문을 완화하는 것이다. 철회했다.
  - '배경+C'를 12-10 18시 뒤 팀이 채택(PX 1라운드): 오너 취향 신호를 팀이 대신 채우게 된다. fx 관문과 같은 창에서 겹쳐 기여를 분리할 수 없다. 철회했다.
- 오너 지원 요청(기본안이 있다, 답이 없으면 기본안대로 간다): 위 패킷 하나. 새 결제·계정·키·외부 게시·AdSense 버튼 요청은 없다.
- 실행: 실행 카드 #289(D-1208-01~04, `ready`). 회의 기록: 작업 폴더 `mtg20-sand/minutes.md`(Slack 연결 실패로 게시 생략).

## 2026-12-09 D-1209-01 동결 해제 뒤 보드 안 렌더의 첫 작업은 fx 클리어 카드(#295)다. 브랜치는 오늘, main 머지는 #218(2-8 출시) 뒤 또는 12-14 보고에서 2-8 보류가 정해진 뒤다. #211 답이 오면 답 카드가 먼저다. 다음 렌더는 지금 고르지 않고 두 안을 플래그 뒤 시안으로 재서 다음 회의에 올린다 (팀 결정 회의 12-09 1회차, 오너 위임 12-08)
- 맥락:
  - 12-09 10:07 B 경로(D-1208-02)로 RENDER_FREEZE가 풀린다. 이 회의는 그 순서를 바꾸지 않고 그 뒤 작업만 정했다.
  - D-1204-01은 'fx 머지 창 ≥12-12'를, D-1206-01은 '#212·#228 ≥12-12·≤12-14'를 정했다. 그런데 D-1208-03은 '재블라인드 SHA 대비 2-8 출시 머지 SHA의 `src/lib/spill`·`src/ui-next`·`src/components` diff = #262 몫 레벨 데이터뿐'을 출시 조건으로 바꿨다. fx(`src/lib/spill/render/fx.ts`·`src/components/spill/SpillPlayer.tsx`)·#212·#228(`src/ui-next/play`)은 모두 이 경로다. 12-12에 먼저 머지하면 조건이 기계적으로 깨지고 2-8 대리·오너 재측정을 다시 해야 한다(퍼즐 발견, 4명 확인).
  - 아트 실측(owner-packet-211 프레임, PIL): 현행 보드 L*<20 69%·C*≥20 7%, 배경 C안 L*<20 4%·C*≥20 7%. C안은 벽 대비 배경을 약 3.1:1 → 2.0:1로 낮춰 `BG_KMAX` 3:1 규칙을 깬다.
  - 엔지니어링: 스택 `result/model.ts` `STAR_GAP_MAX=200`이 `fx.ts` starGapMs 250을 덮는다. `fx.test.ts:245` 불변식 때문에 cardDelayMs ≤400이면 zoomMs·slowmoMs도 함께 줄여야 한다. '390 bench p95 ≤16.7'을 재는 저장소 도구는 홈 `/`만 잰다(`preview.mjs:414-447`). rAF p95는 60Hz에서 16.7 근처에 붙는다. 해제 뒤 pr-guard는 `render/**`에만 라벨을 요구한다. fx·PR4·#212·#228 원격 브랜치는 0개다.
- 회의: 프로덕트 기획, 퍼즐·게임 디자인, 아트·UI, 플레이어 경험·성장, 엔지니어링·성능 5명이 근거를 직접 읽고 독립 입장을 냈다. 반론 1라운드를 거쳤고, D-1209-01~03 전체의 입장 변경은 16건(부분 변경 포함)이다. 회의록: #sandlab 12-09 스탠드업 스레드.
- 선택:
  - **첫 보드 안 렌더 = fx 클리어 카드 #295(5명).** #256 머지 뒤 main에서 오늘 브랜치를 딴다. 준비·실행 상태 보드 픽셀이 0이라 판독 위험이 없고, 클리어 장면만 바꿔 기여를 따로 잰다.
  - **fx 관문:** D-1204-01 fx 관문 전부 + 아래.
    - zoomMs·slowmoMs ≤ cardDelayMs(≤400), starGap 변경 0
    - /play 1-3 클리어 2.2초 창을 390·CPU 4배에서 3회 잰 중앙값이 p95 ≤16.7ms **그리고** main 대비 +≤1ms·long task 0이다. 측정 스크립트는 #295에서 만든다. 'p95 ≤16.7' 하나만으로는 판정하지 않는다(강화).
    - 카드가 뜬 뒤 1초 정지 캡처에 냄비 발광이 남고, 준비 상태 보드 crop diff는 0px다.
  - **main 머지 게이트(5명, 반론에서 3명이 '12-12 머지'에서 옮김):**
    - 18시 재블라인드 SHA 고정 뒤 `src/lib/spill`·`src/ui-next`·`src/components` 경로 main 머지는 #218 머지 전까지 레벨 데이터 외 0이다. fx·#212·#228·#297, 그리고 경로에 닿는 #296이 해당한다.
    - ① 2-8 PASS 경로: #218 → #262 → #212 → #228 → fx → PR4(≥12-15)다. 머지 하나에 배포 하나다. #212·#228을 fx 앞에 두는 이유는 T 경로(D-1206-01 ≤12-14)가 먼저이기 때문이다.
    - ② 12-14 보고에서 2-8 보류가 정해지면: 같은 날 #212 → #228 → fx를 차례로 넣고 새 재블라인드 SHA를 고정한다. 2-8 대리 재측정은 12-15~16이고, 오너 재요청은 2-9 요청과 한 패킷으로 묶는다. 출시 조건(같은 SHA에서 대리·오너 둘 다 PASS)은 그대로다.
    - D-1204-01 'fx ≥12-12'와 D-1206-01 '#212·#228 ≥12-12'는 이 게이트로 좁힌다(강화, 재론 아님). '≤12-14'는 ②의 같은 날 머지로 지킨다.
  - **#211 답이 오면(5명, 반론에서 엔지니어링이 옮김):** 답 카드가 fx보다 먼저다(D-1203-11 ①→②). fx 개발은 계속하고, 머지는 같은 게이트 안에서 하나씩 해서 델타를 나눈다.
  - **fx 다음 렌더는 지금 고르지 않는다(#297).** 물 문법 안과 배경+C 안을 `NEXT_PUBLIC_BOARD_STYLE` 플래그 뒤 새 값으로만 시안·측정한다. 기본값 변경과 머지는 0이다. fx 측정이 끝난 뒤의 회의에 같은 회차 채점으로 높은 쪽 하나만 '오너 취향 미반영'으로 올린다(D-1208-04 절차).
    - 배경+C 상정 조건: 벽 대비 배경 ≥3:1 복구(필수), 보드 L*<20 ≤30%, C*≥20 ≥25%
    - 물 문법 상정 조건: 떨어지는 물·고인 물 ΔE2000 ≤5
    - 공통: legibility.test 초록, 390 5초 재료 구분 3/3, bench +≤1ms
  - PR4(HUD)는 ≥12-15, fx 측정 뒤다. 결과 판을 함께 건드려 fx '클리어 +0.5'와 분리할 수 없기 때문이다.
  - 해제 뒤 크롬 경로 PR은 pr-guard 라벨 요구가 없다. 그래서 board-size 60/60을 PR 본문 머지 조건으로 직접 적는다(#261 참고 코멘트).
- 버린 안:
  - fx 12-12 고정 머지(아트·PX·엔지니어링 1라운드): D-1208-03 출시 조건이 깨진다. 세 명 모두 철회했다.
  - 12-14 정오 무응답이면 넣고 재측정 비용을 감수(PM 1라운드): PM이 철회했고, 12-14 보고에서 보류를 정한 뒤 같은 날 넣는 ②로 모였다.
  - '배경+C' 지금 팀 채택: D-1208-04 그대로 채택하지 않는다. 벽 대비 2.0:1은 판독 관문 위반이다.
  - PR4를 12-13에 넣기(엔지니어링 1라운드): fx 측정과 겹친다. 철회했다.
- 반대 의견 기록:
  - 퍼즐은 'fx 다음 렌더 = 물 문법'을 지금 정하자는 입장을 유지했다. 진행자는 D-1204-01('물 문법·흙 명도는 오너 답 뒤')과 아트·PM·PX·엔지니어링 다수에 따라 두 안 비교로 정했다.
  - 아트는 ②에 대해 '12-14 보고 전 머지 0'에는 동의했다. 다만 보류 뒤 재측정 부담이 다시 오너에게 간다는 우려를 남겼다. 머지 순서는 #212 → fx → #228(날짜 분리)을 냈다. 다수는 T 경로 우선으로 #212 → #228 → fx를 택했다.
  - 엔지니어링·PX는 1라운드에서 fx를 #212보다 앞에 두었다(충돌 비용 최소). 진행자는 T 경로(AdSense 12-28 주 예측의 하방 ②)를 우선했다.

## 2026-12-09 D-1209-02 W2 공급: #281은 비공개로 12-12 20시 정식 mid 기계 관문까지 간다. 12-14 주 2판은 관문을 통과한 판만 센다. 2-8이 FAIL·보류면 미달을 그대로 보고하고, 2주 연속이면 생산 방식 회의를 연다. #207은 2-9 출시 뒤 nightly 전용이다 (팀 결정 회의 12-09 1회차, 오너 위임 12-08)
- 맥락:
  - 12-07 주는 0판이었다(D-1208-03). 2-9(#262)는 2-8에 묶여 있다. #281은 12-06 15:40 '후보 확정, M2 필터 진행 중'이 마지막 기록이다. 12-07 20시 마감의 완료 기록은 없다(5명 확인). #283(`--out`)은 12-06에 머지됐다.
  - 저장소는 PUBLIC이다. `.gitignore`에 `*.jsonl` 규칙이 없고, `--out`은 지정 경로에 그대로 쓴다(`gate.mts:79-84`).
  - D-1202-10: 오너 블라인드가 반드시 필요한 판은 월드 첫 mid와 첫 hard다. 2-8이 FAIL·보류면 다음 W2 mid가 '첫 mid'가 되어 다시 오너에 묶인다(퍼즐 발견). 그래서 12-14 주 2판은 구조적으로 어렵다.
  - PR CI는 최근 12~15분이고, nightly는 35~45분/timeout 90분이다. M2는 판당 약 1,000시뮬이다.
- 회의: D-1209-01과 같은 5명, 같은 회의.
- 선택:
  - **#281 비공개 일정(5명):**
    - 12-09 20시 보고: M2 필터 완료 여부(미완료면 S3 남는 칸에서 실행)
    - 12-10: 종이 설계 + `level:gate causes` ≥2종
    - 12-11: 로컬 M2·level:gate 초안
    - **12-12 20시: 정식 mid 기계 관문**
    - 12-13 이후: 캡처 대리 3명(2-8·2-9 대리와 세션 분리)
    - 레벨 정의 push 0, JSONL은 저장소 밖(또는 무시되는 `node_modules/.cache`)이다. 카드에는 PASS/FAIL·시각만 적는다. 등록 함정 확정은 오너 2-8 답 뒤다(D-1204-06).
  - **12-14 주 구성(관문 통과 판만 센다):**
    - 2-8 PASS: 2-8 + 둘째 판(2-9가 오너 답을 받았거나 #281이 기계 관문·대리 3명을 통과한 것 중 먼저 준비된 것)
    - 2-8 FAIL·보류: #281(이 경우 W2 첫 mid라 오너 블라인드 필요 → 오너 지원 요청) + 12-13까지 정식 mid 기계 관문을 통과한 2-11(#208)
    - 2-8 수정판은 오너 재블라인드가 필요해 12-14 주 셈에 넣지 않는다.
    - 미달 판을 intro로 내려 채우지 않는다. 12-14 주도 미달이면 D-1203-04 '2주 연속 미달 → 생산 방식 회의(기준 유지)'를 12-14 보고에서 발동한다.
  - **2-11 종이 설계 + M2 사전 필터는 12-12까지 진행한다(퍼즐 칸, #208).** 비공개 규칙은 #281과 같다.
  - **#207 par−1 전수 모드(5명):** 2-9 출시 뒤(12-21 주 S3 칸)에 구현한다. PR CI가 아니라 nightly 전용 매트릭스 잡이다. 12-12까지는 조합 수 건식 추정만 한다. mid 판의 선행 조건이 아니다.
  - **데일리(5명):** 새 칸 0, 유지보수만 한다. D2는 1-1~1-3 오너 승인 전 카드가 없다(D-1202-01).
- 버린 안:
  - #207을 먼저 만들어 '머리 쓰는 판'의 자를 갖추기: 병목은 도구가 아니라 공급이다. mid 관문은 이미 기계화돼 있다.
  - 주 3판으로 만회: D-1203-12 조건(2-9 착수→출시 ≤5일 입증)이 아직이다. 완화다.
  - 데일리에 S3 칸 배분: 판 공급 하한이 먼저다.
- 반대 의견 기록:
  - PM은 '2-8 PASS면 2-8·2-9, #281은 12-21 주'를 냈다. 아트·PX·엔지니어링은 '2-8+#281'을 냈다. 진행자는 '관문을 먼저 통과한 판'으로 합쳤다.
  - 엔지니어링은 2-8·2-9를 같은 주에 내면 기준 빌드가 섞일 위험을 기록했다. 2-9 출시는 D-1206-01 순서(2-8 → 2-9)와 2-9 자체 관문을 그대로 따른다.

## 2026-12-09 D-1209-03 `play_first_move` 7일 누적 1은 계측 결함으로 본다. 원인 확인 카드 #296(12-11 20시)을 열고, 고칠 때까지 '첫 Run까지 시간'은 '측정 불가'로 표기한다 (팀 결정 회의 12-09 1회차, 오너 위임 12-08)
- 맥락:
  - 지표 파일 12-05~09: `play_first_move` 7일 누적이 계속 1이다. 같은 기간 `puzzle_land`는 86~110, `challenge_start`는 89~118이다(PX 발견).
  - 코드상으로는 play 모드에서 페이지당 첫 action마다 발화한다(`SpillPlayer.tsx:337-341`, `controller.ts:174`). 서버 허용 목록(`worker/track.ts:16`)과 집계에도 거르는 조건이 보이지 않는다. 클라이언트와 worker는 12-03 같은 커밋이다(엔지니어링). 원인은 코드 읽기만으로는 특정하지 못했다.
  - 원래 카드 #215는 닫혔다. 이 이벤트로 재는 '첫 Run까지 시간'은 D-1203-12 기록 지표다.
- 회의: D-1209-01과 같은 5명, 같은 회의. PX 1라운드 발견을 반론에서 엔지니어링이 결함으로 판정했고, PM이 S1 조사 카드로 지지했다.
- 선택: #296 카드에서 로컬 prod e2e로 `/api/track`을 가로채 비컨 전송을 확인한다. 라이브 `/api/**` 호출은 0이다. 고칠 때 `render/**`는 0줄이고, Spill 경로에 닿으면 D-1209-01 게이트를 따른다. 일일 보고는 '측정 불가'로 표기한다.
- 반대 의견 기록: 없음.
- 실행(D-1209-01~03): 새 카드 #295(fx 클리어)·#296(play_first_move)·#297(다음 렌더 후보 시안). 코멘트 #281·#208·#207·#212·#228·#289·#261.
- 오너 지원 요청(기본안이 있다, 답이 없으면 기본안대로 간다): 새 결제·계정·키·외부 게시·AdSense 버튼 요청은 없다. 12-09 18시 패킷(D-1208-04) 그대로이고, 아래를 덧붙인다.
  - 2-8 재블라인드(15분 이하)
  - #211 답 3 한 글자(12-10 18시까지): 답이 오면 #297의 '오너 취향 미반영' 표기를 뗀다.
  - 2-8이 FAIL·보류일 때 W2 다음 첫 mid 블라인드 링크를 주 1회 슬롯(D-1202-10)에 묶어 받아도 되는지

## 2026-12-09 D-1209-04 #256 다음 S1 크롬: #288은 단독 카드로 #218 뒤·PR4 앞이다. 보드 rect 불변(2줄 헤더 버림)·900~1400폭 단언으로 해법을 #256 머지 SHA에서 고른다. Retry 상태는 #299로 2-8 출시 뒤·#288 앞이다. #280은 #256 머지 SHA e2e 확인 뒤 닫는다. 재블라인드 SHA 뒤 머지마다 D-1208-03 경로 diff를 PR에 붙인다 (팀 결정 회의 12-09 2회차, 오너 위임 12-08)
- 맥락:
  - #288 카드는 900·960·1024만 적었다. 아트 라이브 실측(main, `?ref=qa`·`/api/**` 차단): 900~1300폭에서 헤더 칩이 제목·소리 버튼과 겹치고 1320부터 0이다. 엔지니어링 코드 읽기: #256(aa65c7c)은 Par 칩을 헤더에서 빼고, 칩 모드 경계가 창 높이에 따라 vw 약 1192(보드 320) 또는 약 1352(보드 480) 미만이다(`SpillHud.tsx@aa65c7c:377-379`). e2e는 390·1366·1440만 돈다(`play-chrome-e2e.mts:7·120`).
  - 아트 라이브 주입 실측: 목표 칩 flex-shrink는 900폭 겹침 9→14·잘린 칩 4, 목표 칩 라벨 숨김은 1190폭부터 0. 둘 다 main 기준이라 #256 SHA 재측정이 필요하다.
  - Retry 상태(D-1204-03 O4)는 결정만 있고 이슈가 없었다(PM 발견). 실패 줄 자리는 2-8 판독 화면이다(엔지니어링).
  - #280 판정표(aa65c7c): 631/631 ×5, [17] 20/20 ×4(노트 자리·노트 끝 출발). PX가 든 30~40%는 수정 전(44df961) 수치다.
  - #291로 RENDER_FREEZE=0이 되면 pr-guard는 `render/**`만 본다(`pr-guard.mjs:160-178`). D-1208-03 경로를 기계로 지키는 장치가 없다(엔지니어링 발견).
- 회의: 프로덕트 기획, 퍼즐·게임 디자인, 아트·UI, 플레이어 경험·성장, 엔지니어링·성능 5명이 근거를 직접 읽고 독립 입장을 냈고 반론 1라운드를 거쳤다. D-1209-04·05 전체 입장 변경 13건(부분 포함). 회의록: #sandlab 12-09 스탠드업 스레드.
- 선택:
  - **#288(5명):** 단독 카드, PR4에 넣지 않는다. main 머지는 #218 뒤(재블라인드 SHA 전 머지 안은 엔지니어링이 반론에서 철회).
    - 수락 기준 추가: #256 머지 SHA에서 900~1400폭 20px 간격 × vh 768·900 × 1-1·1-3·2-5, 헤더 겹침 0·제목/칩 잘림 0, 보드 rect 불변(board-size 60/60), CLS 0, 390·1366·1440 diff 0, e2e에 900~1360 폭 단언 추가.
    - 해법: ㉮ 목표 칩 flex-shrink(엔지니어링), ㉯ 칩 모드 라벨 숨김·별 칩 아이콘화(아트)를 같은 표로 재고 통과하는 쪽, 둘 다면 diff 작은 쪽. 2줄 헤더는 버린다(D-1203-07 크롬 높이, 1440×900 여유 4px).
  - **순서(D-1209-01 순서의 상대 순서는 그대로, 새 항목만 끼움):**
    - ① 2-8 PASS: #218 → #301(계측 클라이언트) → #262 → #212 → #228 → #299(Retry) → #288 → fx(#295) → PR4(≥12-15). 머지 하나에 배포 하나.
    - ② 12-14 보고에서 2-8 보류: 같은 날 #301 → #212 → #228 → #288 → fx. #288·#301은 12-13 20시까지 초록일 때만 묶음에 넣는다. #299는 ② 묶음에서 뺀다(2-8 판독 화면).
  - **#299 Retry 상태(새 카드):** 단독, 수락은 다음 대리 헛 Undo 0/3·잘림 0·`<main>` 바이트 동일·보드 rect 불변.
  - **#280:** #256 머지 SHA에서 e2e 1회 631/631 + CI ui-e2e 초록이면 닫는다. [17]은 새 카드를 열지 않고 e2e 단언이 회귀 감시로 남는다.
  - **D-1208-03 수동 체크(5명):** 18시 재블라인드 SHA 고정 뒤 모든 main 머지는 PR 본문에 `git diff <재블라인드SHA> HEAD -- src/lib/spill src/ui-next src/components --stat`을 붙인다. #218 머지 조건에도 넣는다. `.github/blind-freeze`는 바꾸지 않는다.
  - PR4 범위는 D-1209-01 그대로다. 힌트 버튼 위치는 PR4 레버 후보로 메모만 한다.
- 버린 안:
  - #288을 16:30까지 맞춰 18시 재블라인드 SHA 전에 머지(엔지니어링 1라운드): 겹침 범위가 900~1352 × 창 높이 × 칩 수로 넓어져 검증을 못 끝낸다. 철회.
  - #288을 PR4에 넣기(퍼즐 1라운드): PR4는 점수 관문이라 결함 수정과 점수 기여가 섞이고, 겹침이 최소 6일 더 남는다. 반론에서 철회.
  - 2줄 헤더(아트 1라운드): 보드 rect 변경. 반론에서 철회.
  - Retry 상태를 PR4 안에(퍼즐·PX 1라운드): D-1204-03 'PR4와 분리'를 새 근거 없이 뒤집는다. 철회.
- 반대 의견 기록:
  - PX·아트·퍼즐은 [17] 뒤로가기 복원을 저순위 새 카드로 남기자고 했다. 진행자는 수정 뒤 20/20 ×4 근거(PM·엔지니어링)로 새 카드 없이 e2e 감시로 정했다. e2e에서 [17]이 다시 실패하면 #280을 다시 연다.
  - PM은 1라운드에서 Retry를 ② 묶음에도 넣는 안을 냈다가 반론에서 ② 제외로 옮겼다.

## 2026-12-09 D-1209-05 난도·사고의 깊이 체감 장치: 2-8 출시 전에는 새 장치 0(힌트 단계·Watch 게이트·Par 값·Par 표시 그대로). 먼저 분모를 만든다 — scripts 보고 #300(12-11 20시, 게이트 밖), 노출·Par 달성 이벤트 #301(worker 지금, 클라이언트는 #218 다음 칸). 효과 판정 주 지표는 캡처 대리 패널, 라이브는 방향만 (팀 결정 회의 12-09 2회차, 오너 위임 12-08)
- 맥락:
  - 라이브 17판은 모두 intro다(`rules.ts:69-72`). #202의 pull 힌트·Watch 게이트는 첫 mid 판 출시와 함께 처음 노출된다. 그래서 `hint_open` 7일 0은 결함이 아니라 구조다(퍼즐·PM).
  - intro 자동 힌트(`coach.ts:54`)와 Watch 시작은 이벤트가 없다. `hint_open`은 `openHint`에서만 나간다(`SpillPlayer.tsx:623-626`). 노출 분모가 없다(PX·퍼즐).
  - `challenge_fail`의 `x=[attemptNo, 첫 수 클러스터, 원인 코드]`는 AE에 쌓이지만 `daily-metrics.mjs`·`north-star.mjs`가 읽지 않는다(PM). 7일 `challenge_fail`이 12-07~10 4일 연속 18이다(퍼즐). `challenge_clear`는 ticks만 보내 Par 달성을 잴 수 없다(PX).
  - par·hint는 레벨 해시 lh 안에 있다(`hash.ts:22`, `define.ts:72-79`). 바꾸면 기록·리플레이가 깨지고 verify par1을 다시 통과해야 한다. `coach.ts`는 `src/lib/spill`이라 D-1208-03에 걸린다(엔지니어링).
  - 주 약 20기기다. A/B는 불가능하다.
- 회의: D-1209-04와 같은 5명, 같은 회의. 새 장치 0은 1라운드부터 5명 공통이었다.
- 선택:
  - **새 장치 0(5명):** 2-8 출시 전 HINT_AT·WATCH_AT·힌트 문구·Par 값·Par 표시 변경 0. Par 표시는 #256 '진행 줄 한 곳' 그대로다.
  - **#300(scripts만, 12-11 20시):** 실패 원인·시도 분포, 실패 뒤 재시도·클리어 기기 비율, 대리 '첫 Run까지 시간'(기기별 첫 puzzle_land→첫 challenge_start, '대리값' 표기), 고유 기기 challenge_start, 18 고정 원인, 2일 이상 재방문. 표본 <10은 '표본 부족'.
  - **#301:** worker 허용 목록(`hint_shown`·`watch_start`, clear `x=[moves, par]`)은 게이트 밖이라 12-12 20시까지. 클라이언트 발화는 Spill 경로라 #218 다음 칸(#262 앞) 머지, #296 수정이 Spill 경로에 닿으면 같은 PR. 화면 픽셀 0.
  - **#296 범위는 그대로**(`hint_open`을 넣지 않는다).
  - **판정:** 주 지표는 캡처 대리 패널(클리어까지 런 수, 실패 원인과 다음 수정의 일치율, 클리어 시점 힌트 단계). 라이브는 배포 전후 14일 방향만 보고, 기준(실패 뒤 재시도율·1-1→1-3 진행 기기 수)은 미리 적는다.
  - Par 시간 여유 재검토(퍼즐)·힌트를 실패 판 버튼으로(아트)는 지금 카드로 열지 않는다. #301 데이터 2주 뒤 다시 상정한다.
- 버린 안:
  - 지금 Par 강조·힌트 단계 추가: 노출될 판이 없고, 2-8 판독자가 보는 경험이 바뀌며, 분모가 없어 효과를 끝내 판정할 수 없다.
  - #296에 `hint_open` 포함(엔지니어링 1라운드): 0이 구조 때문이라 반론에서 철회.
- 반대 의견 기록:
  - 아트는 `hint_shown`·`watch_start`를 #296에 넣고 clear `x`를 #256 배포 창에 싣자고 했다. #256은 고정 RC(aa65c7c)라 새 커밋을 얹지 않는다(D-1208-01).
  - 퍼즐·엔지니어링은 대리 패널을 주 지표로, PX는 라이브 전후 비교를 함께 보자는 입장이다. 진행자는 대리 패널 주, 라이브 방향 보조로 합쳤다.
- 실행(D-1209-04·05): 새 카드 #299(Retry 상태)·#300(지표 보고)·#301(노출·Par 계측). 코멘트 #288·#280·#289·#227·#296.
- 오너 지원 요청: 이번 회의에서 새로 더한 요청은 없다. 새 결제·계정·키·외부 게시·AdSense 요청도 없다. D-1209-03 목록(18시 2-8 재블라인드, #211 답 3) 그대로다.

## 2026-12-09 D-1209-06 해제 직후 보드 안 렌더(㉮′)와 #256 후속은 18시 재블라인드 SHA 전 0이다. L1·L2·L3과 레벨 공유 계측은 #305, 데스크톱 트레이 공백(1366 112px·1280 168px)과 메시지 판 빈칸은 #306으로 열고 ① 순서 #288 → #306 → #305 → fx에 끼운다. ㉮′는 #297 2회차 시안만 (팀 결정 회의 12-09 3회차, 오너 위임 12-08)
- 맥락:
  - 10:07 #291 머지로 RENDER_FREEZE=0(774f2af), 10:24 #256 머지·배포(2a0d49e). #256 독립 리뷰가 M1(900~1190폭 Solution·Hint 첫 화면 밖 → #288 수락표에 반영됨)과 L1(놓친 보석 문장 단수)·L2(데스크톱 Share=이미지 download만, 글자 복사 없음, 주석 불일치)·L3(접근 이름 "Stars" 중복)을 남겼다. 아트 400% 서명은 1366 보드 틀-트레이 ≈76px, 메시지 판 아래 ≈45px를 기록했다.
  - #303(#297 1회차): ㉮ 4.9·㉯ 4.1 혹평 관문 미달, ㉮′(떨어지는 물 잇기 + 배경 지층 대비↓) 상정 제안.
  - 아트 라이브 재측정(`?ref=qa`, `/api/**` 차단, 1-1·1-3): 액자 아래→진행 줄 1366×768 **112px**, 1280×800 144, 1280×720 64, 1440×900 4. '≈76'은 재현되지 않았고 112는 D-1203-03 실측과 같다. 원인은 `spill.css:541-547` 트레이 `justify-content:flex-end`. card 모드 한정 flex-start + 진행 줄 margin-top 4px 주입 시 보드 rect·문서 높이 동일, 1440 불변. 메시지 판 빈칸은 준비·실패 모두 44px(두 줄 예약, layout-shift 0).
  - 엔지니어링: L1(`SpillResult.tsx:113`)·L2(`result/model.ts:276`, 주석 `SpillResult.tsx:399`)·L3(`SpillHud.tsx:454`·`:183`)는 모두 `src/ui-next`라 D-1208-03 경로다. 2-8은 보석이 0이라 L1 문장이 나오지 않고 L3는 aria만이다. ㉮′는 `render/**`(보드 픽셀).
  - PX: 레벨 모드 Share는 `SpillResult.tsx:218` `if (daily)` 때문에 share_click을 보내지 않는다. L2 영향은 지금 잴 수 없다. 기기 유형(데스크톱/모바일) 지표도 없다(`ua.ts:5`).
- 회의: 프로덕트 기획, 퍼즐·게임 디자인, 아트·UI, 플레이어 경험·성장, 엔지니어링·성능 5명이 근거를 직접 읽고 독립 입장을 냈고 반론 1라운드를 거쳤다. D-1209-06·07 전체 입장 변경 9건(부분 포함). 회의록: #sandlab 12-09 스탠드업 스레드.
- 선택:
  - **18시 SHA 전 투입 0(#304 제외).** ㉮′·L1~L3·공백 모두 #218 뒤. 1라운드 엔지니어링 '15시 컷' 안은 17:00 파이프라인에 스모크·병합 트리 CI가 들어가 여유가 없어 본인이 철회했다.
  - **#305(새 카드):** L1 복수형, L2는 데스크톱 download 유지 + 글자 복사 폴백(주석을 동작에 맞춤), L3 이름 하나만, 레벨 모드 share_click 발화. worker 허용 목록 값은 #301 worker 칸(12-12 20시)에 얹는다.
  - **#306(새 카드):** 트레이 공백(card 모드 한정 해법 후보)과 메시지 판 높이(2-8 원인 문장 최장값을 잰 뒤). 수락: 보드 rect 불변, 390·1440 diff 0, 1366·1280 diff는 트레이 안, vh 720·768·800·900.
  - **#288:** 수락표 vh에 720·800을 더한다. '390·1366·1440 diff 0'은 그대로 둔다.
  - **순서 ①(D-1209-04에 새 항목만 끼움):** #218 → #301 → #262 → #212 → #228 → #299 → #288 → #306 → #305 → fx(#295) → PR4(≥12-15). 순서 ②(12-14 보류 묶음)에는 #305·#306을 넣지 않는다.
  - **㉮′:** #297 2회차 시안(플래그 뒤, main 0). D-1209-01 그대로.
- 버린 안:
  - L1·L3·L2 주석을 15시 컷으로 SHA 전에 넣기(엔지니어링 1라운드, 아트·게임 반론에서 조건부 찬성): 2-8 판독 이득 0, 17:00 파이프라인 위험. 제안자 철회.
  - 공백 수정을 #288에 붙이고 수락 기준을 '1366은 공백만 변경'으로 고치기(PM 반론): #288의 헤더 겹침 회귀 감시가 흐려진다(아트). 같은 측정 도구를 쓰는 바로 다음 카드로 뺐다.
  - ㉮′를 2-8 전에 넣어 빈 공간 오독을 줄이기: 측정 전 렌더로 2-8을 재면 판 결함과 렌더 효과를 나눌 수 없다(게임).
- 반대 의견 기록:
  - PM은 반론에서 공백을 #288 안(수락 문구 재작성)으로 옮겼다. 진행자는 아트(영역 담당)·게임의 'diff 0 감시 유지'로 별도 카드를 택했다.
  - 아트·게임은 L1·L3 SHA 전 투입에 조건부 찬성(15시 초록 + 캡처 diff 0)이었다. 제안자 철회로 다수 0이 됐다.

## 2026-12-09 D-1209-07 18시 재블라인드 SHA는 최신 main(+#304, 16:30까지 초록·머지일 때) 위에 #218 → #262를 새로 병합한 blind ref다. 병합 트리 CI 초록과 하네스 스모크 1회가 고정 조건이다. #262의 `cause.ts`는 #218 출시 머지에 함께 싣는다. 오너 패킷은 5줄이다 (팀 결정 회의 12-09 3회차, 오너 위임 12-08)
- 맥락:
  - #218 head(891b236)는 main보다 30커밋, #262 head(d79d0be)는 42커밋 뒤라 #256 크롬이 없다. 891b236 대비 2a0d49e의 `src` diff는 44파일 +1685/−1044다. main에는 2-8이 없다(게임·엔지니어링·PX·아트 확인). 그래서 '2a0d49e+#304' 단독은 재블라인드할 판이 없다. main과 #218·#262 병합은 충돌 0(`git merge-tree`).
  - #262 head는 CI가 0회다. 대리 하네스는 버튼 이름 정규식·390 화면 전제(`harness.mts:180-184`)인데 #256이 Run→Retry·도구바를 바꿨다.
  - preview 잠금은 main의 blind-freeze를 읽는다. blind ref push → CI → PREVIEW_LOCK 재잠금 PR(high-risk) → deploy-preview → SHA 확인까지 약 35~45분(엔지니어링).
  - **#262에 레벨 데이터가 아닌 `src/lib/spill/client/cause.ts`(+17/−4) 실패 원인 분기가 있다(엔지니어링 발견).** 판 무관 일반식이라 2-8에서도 뜰 수 있고, 불변 단언은 등록 함정 런·빈 수뿐이다(게임 확인). ① 순서대로 #218만 먼저 출시하면 측정 화면과 출시 화면의 실패 문장이 다를 수 있다.
  - #275 기록이 엇갈렸다: 카드 '18시 전' vs #289 '#218 뒤'(PM 발견). `harness.mts`는 #218 diff 안이다.
  - #304(빈 alt 17→0, aria-hidden 1줄)는 10:46 기준 실패 0, ui-e2e·spill:verify 대기.
- 회의: D-1209-06과 같은 5명, 같은 회의. 아트·PX는 1라운드 'main+#304'에서 반론으로 blind ref 안에 합류했다.
- 선택:
  - **SHA = blind ref:** 최신 main + #304(16:30까지 CI 초록·머지일 때만) 위에 #218 → #262 병합. #304를 놓치면 #218 뒤에 diff를 붙여 넣는다.
  - **고정 조건(17:00 시작):** ① blind ref CI 초록(spill:verify·ui-e2e 포함) ② 같은 ref 로컬 빌드에서 대리 하네스 스모크 1회(병렬) ③ 재잠금 PR → deploy-preview → preview SHA = blind ref 기계 확인 ④ 패킷 약 17:45~18:00. 하나라도 실패면 패킷을 보내지 않고 사유를 스레드에 남긴다(관문 유지).
  - **`cause.ts`:** #218 출시 머지에 #262의 `cause.ts`·`cause.test.ts` 변경을 함께 싣는다. 그러면 '재블라인드 SHA 대비 출시 SHA 앱 경로 diff = #262 몫 레벨 데이터뿐'이 글자 그대로 성립한다(강화). 못 실으면 머지 전에 등록 함정 × 16 salt + 대리 기록 런의 원인 줄이 두 SHA에서 같음을 기계로 증명하고, 다르면 2-8 재측정.
  - **#275:** SHA 전 main 머지 0, 시작은 #218 뒤. 12-10~11 대리는 blind ref 하네스로 고정하고 하네스 SHA를 재블라인드 SHA와 나란히 기록한다. 셋째 별 캡처 타이밍(1500 < 1600ms)은 대리 기록에 '결과 판 별 판독 제외'.
  - **오너 패킷(5줄, 줄마다 무응답 기본안):** ① 2-8 재블라인드 링크(SHA·하네스 SHA, 15분 이하, 해답·장치 이름 0, "폰 권장, 데스크톱이면 1440×900, 창 크기를 답에 적기") ② Search Console 숫자 2개 ③ AdSense 반려 캡처 ④ #211 선택(무응답이면 fx) ⑤ 각주: 2-8 FAIL·보류 시 W2 다음 첫 mid 블라인드를 주 1회 슬롯에 묶어도 되는지(무응답이면 예). #256 후속·㉮′·2-9는 넣지 않는다.
- 버린 안:
  - '2a0d49e(또는 d140d3c)+#304' 단독(아트·PX 1라운드): 2-8이 없다. 반론에서 둘 다 정정.
  - #218·#262 현재 head 그대로: #256 크롬이 빠져 출시 화면과 다르다.
  - 재블라인드 ref를 main+#218만으로(게임 대안 b): 2-9 대리·오너 요청이 ref를 다시 바꿔야 해 T 경로가 밀린다. `cause.ts` 동반 머지로 같은 공정성을 얻는다.
  - 패킷 '2-8 링크·#211만'(아트): Search Console·AdSense 캡처는 D-1208-04 패킷 항목이고 T 경로 선행 조건이다(PM).
  - 패킷 '창 폭 1320 이상'(PX 1라운드): 1366×768은 보드 320이라 대리 조건과 갈린다(아트). PX가 '대리와 같은 뷰포트 + 창 크기 기록'으로 정정.
- 반대 의견 기록:
  - PM은 #275를 blind ref에서 조건 대기로 고치자고 했다(대안: 'Par는 record aria 기준' 메모). 진행자는 18시 전 변경 0 원칙으로 '결과 판 별 판독 제외' 표기를 택했다.
  - 게임은 #275를 12-10 대리 전에 넣자고 했다(scripts 경로, 게이트 밖). 하네스가 #218 diff 안이라 출시 SHA가 바뀌므로 채택하지 않았다.
- 실행(D-1209-06·07): 새 카드 #305(#256 후속 L1~L3·레벨 공유 계측)·#306(데스크톱 트레이 공백). 코멘트 #289(SHA·타임라인·패킷)·#288(vh 720·800)·#301(worker 공유 surface)·#275(정정)·#218(머지 조건)·#262·#304(16:30 컷)·#297(㉮′).
- 오너 지원 요청(기본안이 있다, 답이 없으면 기본안대로 간다): 18시 패킷 5줄(위). 새 결제·계정·키·외부 게시·AdSense 재심사·www DNS 요청은 없다.

## 2026-12-09 D-1209-08 W2 공급선(2-11 이후) 생산 방식: 판마다 원리 후보 ≥3·원리당 지형 변형 ≥2, 엇갈린 2판 파이프라인(WIP 2), 재설계 r3 상한. 대리 지시문은 그대로 두고 판독 혼동은 read·predict 사후 코딩으로 잰다(오독 실패 ≥2/3이면 PENDING). #281 대리 준비는 push 없는 로컬 커밋으로 한다 (팀 결정 회의 12-09 4회차, 오너 위임 12-08)
- 맥락:
  - D-1209-02가 12-14 주 구성과 #281·2-11 일정을 정했다. 이 회의는 그 다음 단(후보 발굴·생산·대리 운용)만 정했고 D-1209-01~07은 다투지 않았다.
  - #281(2-10 예비 원리)은 로컬 솔버 관문 PASS다(M1 0/467, M2 0.3%, knower 10%, 이웃 10/10, 원인 코드 2종, salt 16/16). r1·r2 FAIL 뒤 기준은 그대로 두고 설계를 고쳤다. 후보 확정(12-06)부터 r3 PASS(12-09)까지 약 3일이 걸렸다. 판독 혼동 유형 설계 위험 2건이 남았고, 등록해야 생기는 3줄은 로컬에서만 등록해 잰다.
  - 엔지니어링 실측(scratchpad 사본, 12코어): M2 salt 1개 약 48초, 16 salt 약 13분, `level:gate causes` 2.4초. 병목은 기계가 아니라 설계·대리다. `spill-explore.mts`는 등록된 LEVELS만 돌고 seed가 고정이다(`:4,13,23`). `gate.mts:205-211` `--variants`는 저장소 밖 정의를 읽는다. 이웃 Jaccard(`:157-165`)는 Notes·빌드가 있어야 한다.
  - `visual.ts`의 빈 칸 덩어리(≤25%)는 격자만으로 계산되고(`:121-127`), L*<20(≤55%)은 썸네일이 있어야 한다(`:116`). 둘 다 지금은 경고만이다.
  - 대리 '첫 시도 클리어 ≤1/3'(`lib.ts:224-249`)은 판독 오독 실패로도 채워진다(게임 발견). `brief-v1`(`record.ts:11`)을 바꾸면 2-8·2-9 대리와 D-1209-05 대리 패널 지표의 비교가 끊긴다.
  - `prepare.mts:16-17`은 `src`·`public`이 dirty면 종료한다. 그래서 '로컬 등록·커밋 0' 상태로는 #281의 12-13 대리 준비가 실패한다(엔지니어링 발견). 하네스 버전은 손으로 올리는 상수 `blind-h1`(`record.ts:10`)이고, meta에는 빌드 commit만 들어간다(`harness.mts:34`). D-1209-07의 '하네스 SHA 나란히 기록'은 지금 사람 손에 달려 있다(PM·엔지니어링 발견).
  - PX: 7일 북극성 28(12-04) → 18, 클리어 IP 9 → 3. 최신 지표 파일(2026-12-10)은 12-09 10:53 부분일 수집이다. W2 판을 라이브로 판정할 표본은 몇 주 동안 없다. `?ref=qa`는 제외가 아니라 tag-other 분류다(`landing.ts:39`).
- 회의: 프로덕트 기획, 퍼즐·게임 디자인, 아트·UI, 플레이어 경험·성장, 엔지니어링·성능 5명이 근거를 직접 읽고 독립 입장을 냈고 반론 1라운드를 거쳤다. D-1209-08·09 전체 입장 변경 14건(부분 포함). 회의록: #sandlab 12-09 스탠드업 스레드.
- 선택:
  - **후보 풀:** 다음 판마다 원리 후보 ≥3, 원리마다 지형 변형 ≥2(저장소 밖). 레벨 정의 push 0·JSONL 저장소 밖 규칙(D-1209-02) 그대로다.
  - **첫 필터(싼 순서, 강화):**
    1. 종이: 원인 코드 ≥2종이 자연스럽게 갈리는지, 라이브 판 힌트 문장과 원리 문장 중복 0, 판독 혼동 사전 점검(빈 공간·흙 구분에 기대는 판은 경고)
    2. 격자: 빈 칸 흙빛 덩어리 ≤25%를 **새 후보에 한해 탈락 조건**으로 쓴다(지금 경고만 → 강화). L*<20 ≤55%는 썸네일이 필요해 등록 뒤 관문에서 본다. PM의 설계 목표(L*<20 ≤30%·덩어리 ≤20%)는 기록만 한다.
    3. 기계: 등록 없이 `level:gate m2 <기존 id> --variants <저장소 밖 파일> --only-variants --salts 0-15`, M2 ≤5%
    4. 정식 관문: `level:gate` mid 전부(이웃 Jaccard 포함)
  - **생산:** 엇갈린 2판 파이프라인, WIP 2(한 판은 관문·대리, 다른 한 판은 종이·M2). 같은 기기에서 대리와 M2가 겹치면 M2는 `--workers 4` 이하로 두고 blind prep selftest를 다시 돌린다.
  - **재설계 상한:** 원리 하나에 r3까지. r3도 FAIL이면 그 원리는 풀 맨 뒤로 돌리고 다음 후보를 올린다. 기준은 바꾸지 않는다.
  - **대리 패널:** 판마다 새 세션 3명, 판 사이 재사용 0, 설계자 아닌 세션. 묶음마다 빌드·레벨·렌더 SHA와 하네스 SHA를 고정한다. `renderCommit`이 다른 회차끼리는 효과 비교에 쓰지 않는다.
  - **판독 혼동(#309):** `brief-v1`은 그대로 둔다. 이미 받는 `read`·`predict` 기록을 기준표로 사후 코딩한다(설계자 아닌 세션). 첫 시도 실패 대리 중 '오독' 코딩이 ≥2/3이면 그 판 대리 행은 PASS가 아니라 PENDING이고 재설계로 돌린다(강화). 2-8·2-9 기록에는 기준선용으로 소급 코딩만 한다(판정 변경 0). brief-v2는 2-9 판정 뒤 별도 안건이다.
  - **#281 대리 준비:** 등록 3줄을 push하지 않는 로컬 커밋(별도 worktree, 브랜치 `local-` 접두, upstream 없음)에 둔다. push·PR 생성·하트비트 자동 push 대상에서 뺀다. 빌드 산출물은 무시 경로(`node_modules/.cache`·`out/`)다. 'push 0'과 충돌하지 않는다(엔지니어링 확인).
  - **하네스 SHA 기계 기록(#275에 얹음):** blind prep이 `build.json`에 `scripts/qa/blind` 최종 커밋과 `BRIEF_VERSION`, 측정 기록에 `/api/**` 차단 건수를 남긴다. 하네스는 #218 diff 안이라 시작은 #218 뒤이고, 18시 blind ref·12-10~11 2-8 대리 측정은 손대지 않는다.
- 버린 안:
  - 판 하나씩 직렬 생산: 2-10이 설계 3회에 약 3일 걸렸다. 직렬이면 주 2판 하한 미달이 구조로 굳는다. 오염은 겹쳐 돌리는 것이 아니라 같은 대리 문맥을 다시 쓸 때 생긴다. 세션 이름은 `id-커밋-A/B/C`로 갈린다(`gate.mts:260-267`).
  - WIP 3: 대리 세션 분리가 무너진다.
  - 대리 지시문에 '헷갈린 것' 문항 추가, 또는 플레이 뒤 별도 질문(엔지니어링 1라운드): 유도와 비교 단절. 반론에서 제안자가 사후 코딩으로 옮겼다.
  - `spill-explore`를 1차 필터로(PX·PM 1라운드): 등록된 판만 돈다. 반론에서 정정.
  - 원리 ≥4 × 변형 ≥3: 기계 비용은 낮지만 설계 시간이 병목이다. 반론에서 3명이 '≥3 × ≥2'로 모였다.
- 반대 의견 기록:
  - PX·아트는 '판독 혼동 위험을 안고 관문을 통과한 판(2-10)'도 오너 블라인드 대상에 넣자고 했다. 게임·PM은 오너 시간이 가장 비싼 자원이고(D-1202-10) PENDING 규칙으로 팀 안에서 막을 수 있다고 반대했다. 진행자는 D-1202-10을 그대로 두고 PENDING 규칙을 택했다. 오너 블라인드 범위는 오너 몫이라 팀이 넓히지 않는다. 2-8이 FAIL·보류면 #281은 어차피 W2 첫 mid라 오너 블라인드 대상이다(D-1209-02).
  - PM은 풀을 원리 ≥4로 하자는 입장을 유지했다.

## 2026-12-09 D-1209-09 #297 ㉮′ 2회차 판정 기준: 플래그 뒤 실제 렌더로만 재고(픽셀 재색칠 시안 0), 새 reviewer 3명·현행 대조군·390 세 장면에서 4축 평균 ≥6.5 그리고 현행 대비 +1.0(3/3 같은 방향)·최솟값 ≥6, 흙 오독 0/3, 기계 지표·bench 전부. 미달이면 중단이 기본이다 (팀 결정 회의 12-09 4회차, 오너 위임 12-08)
- 맥락:
  - 1회차(#303): ㉮ 4.9·㉯ 4.1, 통과선 6.5 미달. 현행 자체가 4.75·4.6이었고 '실패 이유' 축은 세 장 모두 3~3.5였다(fx 몫, README). 채점자는 2명이었고 9칸 중 7칸 점수가 같았다. 장면은 1-3 Run 하나였다.
  - #297 댓글은 2회차에 `board-next-mock.py` 재사용을 적었다. 그런데 이 스크립트는 프레임 한 장을 다시 칠하고(README `:7,65`), 고인 물·떨어지는 물을 1-3 상자 좌표로 고정해 나눈다(`board-next-mock.py:93-95`). 연결 성분 지표도 없다(`:95·123`). ㉮′ ①(떨어지는 물 잇기)은 틱마다 표를 세는 시간 현상이다(`cells2.ts:53,164` `STREAM_BRIDGE_MIN = 3`). D-1209-01 '플래그 뒤'와 어긋난다(게임·PM·엔지니어링).
  - 아트 실측(JPEG 1프레임 추정): 현행은 이미 표 ≥3 잇기가 적용된 상태다. 1셀 틈 잇기를 더해도 떨어지는 물 성분은 22→19(−14%), 3×3 닫기도 14로 ≤½(11)에 못 미친다. 문턱 3→2로 더해지는 것은 주석이 일부러 안 그리는 가장자리 물보라라서 '거짓 접촉' 오독 위험이 생긴다(게임). 엔지니어링은 결정적 셀 해상도 프레임으로 다시 재야 한다고 했다.
  - `legibility.test.ts:15-65`는 `setBoardStyle`을 부르지 않아 기본 v2만 검증한다. 새 스타일 값에서 '초록'은 아무것도 증명하지 못한다. `canvas.ts:30`은 모르는 값을 조용히 v2로 처리해 오타가 '차이 없음'을 만든다. 썸네일 `--check`는 스타일별로 FAIL한다(`thumbPixels.ts:51`). bench 도구는 홈 `/`만 잰다(`preview.mjs:418`).
  - 1366×768 보드는 셀당 2px, 폰은 셀당 4px다(아트).
  - 보드 시안 반복은 4라운드 동안 수렴하지 않은 전례가 있다(D-1130-01).
- 회의: D-1209-08과 같은 5명, 같은 회의.
- 선택:
  - **시안 방식(5명):** 새 `BoardStyle` 값으로 플래그 뒤에 실제 렌더를 구현하고, 같은 SHA에서 플래그를 켠 빌드와 끈 빌드로 잰다. 픽셀 재색칠 시안은 판정에 쓰지 않는다. 브랜치만, main 머지 0(D-1209-01·06 게이트 그대로).
  - **선행(12-10, 브랜치):**
    - 측정 코드: 떨어지는 물 연결 성분 수(셀 격자, `board-v2.test.ts` RUNS 1-1·1-2 틱 60/90/120 + 1-3 Run), 줄기 가로 폭 중앙값, lonelyWater
    - legibility ①~⑤·board-v2 3:1·휘도 4단을 새 스타일 값으로 돌리는 테스트, 플래그 값과 `boardStyle()` 일치 단언, 측정 출력에 스타일 기록
    - ① 사양 확인: 셀 해상도 측정으로 '물방울을 지우지 않고 성분 ≤½'가 가능한지 먼저 본다. 불가하면 ①을 다시 쓰고, 그래도 안 되면 2회차는 ②(빈 공간 대비↓·비네트)만 잰다. 물방울 지우기는 시뮬 진실을 가려서 금지다.
  - **채점:** 코드·문서·1회차·대리 이력이 없는 새 reviewer 3명. #229 앵커 규칙(앵커 점수가 7~9 밖이면 교체). 현행을 대조군으로 같은 세트에 섞고 이름·순서를 사람마다 바꾼다.
  - **장면:** 390 dpr2에서 1-3 준비(빈 공간)·1-3 Run 1.6초(물)·2-5 실패. 1366은 참고 캡처 1장만 붙이고 점수에 합치지 않는다. 2-8 판 캡처는 쓰지 않는다.
  - **통과(모두 충족, 완화 0):**
    - 판독 관문 먼저: 5초 재료 구분 3/3, 빈 공간 '흙 오독' 0/3(read 원문 코딩)
    - 점수: 4축 평균 ≥6.5('실패 이유' 축 포함, 축별 점수 따로 기록), 같은 세트 현행 대비 평균 +1.0 이상·3/3 같은 방향, 최솟값 ≥6
    - 기계: 떨어지는 물 성분 현행 대비 ≤½(①을 쟀을 때), 줄기 가로 폭 중앙값 +0, lonelyWater ≤0.12, 새 스타일 값에서 legibility ①~⑤·3:1·휘도 4단 초록, 썸네일 재생성 뒤 W2 L*<20이 8.1~23.4% 안
    - bench: #295 측정 스크립트로 /play/1-3 Run 390·CPU 4배 p95 ≤16.7ms **그리고** 플래그 끈 빌드 대비 +≤1ms. 스크립트가 없으면 '측정 대기'로 적고 상정을 미룬다.
  - **미달 처리:** 기본은 중단이다. 3회차는 1회만, 다음이 모두 맞을 때만 연다: 기계 지표 전부 통과, 대상 3축(판독·물 한 재질·빈 공간)이 각 평균 ≥6.5, 현행 대비 +1.0·3/3, 그런데 '실패 이유' 축 때문에만 4축 평균이 6.5에 못 미친 경우. 이때 3회차는 fx(#295) 머지 뒤 같은 기준으로 잰다.
  - **시점:** 12-10 측정 코드·사양 확인 → #211 마감(12-10 18시) 뒤 범위 확정(답 2-1 '물'이면 ①만, '배경'이면 ②만) → 시안 빌드 12-11~12 → 채점 12-13 → 상정은 fx 측정 뒤 회의(D-1209-01). 통과하면 '오너 취향 미반영' 안건(D-1208-04 절차)으로 올린다.
- 버린 안:
  - 현행 대비 +Δ만 보기(6.5 버림): 완화다. 현행 4.7 + 1.0 = 5.7은 D-1203-09 '촌스러움' 구간이다(PM·PX·엔지니어링).
  - '실패 이유' 축을 평균에서 빼고 대상 축마다 ≥6.5(게임 1라운드): 세 축 평균 ≥7.5를 요구하는 4축 평균보다 느슨하다(아트). 반론에서 제안자가 철회했다.
  - 현행 대비 +0.5(#297 본문·아트 1라운드): 잡음으로도 통과한다. 아트가 반론에서 +1.0으로 옮겼다.
  - `board-next-mock.py` 재사용: 위 맥락.
  - bench를 slice로 미루기(아트·PX 1라운드): 실제 빌드로 재면 지금 잴 수 있다. 반론에서 둘 다 판정 조건으로 옮겼다.
- 반대 의견 기록:
  - PX·PM은 '점수 조건을 다 통과하고 기계 지표만 미달'일 때도 3회차 1회를 허용하자고 했다. 게임·엔지니어링·아트는 기계 지표(판독·성능) 미달은 중단이라고 했다. 진행자는 3:2로 기계 지표 미달 중단을 택했다.
  - 아트·엔지니어링은 1라운드에서 '6.5 미달이어도 Δ +1.0·3/3이면 3회차'를 냈다. PX·PM은 이를 사실상 완화라고 반대했다(현행 +1.0 = 5.7, D-1130-01 비수렴). 진행자는 '대상 3축 각 ≥6.5이고 실패 이유 축만 모자랄 때'로 좁혀 합쳤다.
  - PX·게임은 '물 한 재질' 축 Δ ≥+1.0을 추가 조건으로 원했다. PM은 기록만 하자고 했다. 축별 점수 기록으로 남기고 추가 조건으로는 두지 않았다.
- 실행(D-1209-08·09): 새 카드 #309(판독 혼동 사후 코딩). 코멘트 #297(판정 기준·mock 재사용 정정)·#281(로컬 커밋 worktree·r3 상한)·#208(풀·필터·WIP·대리 운용)·#275(하네스 SHA 기계 기록)·#295(bench 스크립트를 #297이 재사용).
- 오너 지원 요청(기본안이 있다, 답이 없으면 기본안대로 간다): 이번 회의에서 새로 더한 요청은 없다. 18시 패킷 5줄(D-1209-07) 그대로다. 오너 블라인드 범위를 넓히자는 PX·아트 의견은 팀이 정하지 않고 기록만 한다. 새 결제·계정·키·외부 게시·AdSense 재심사·Search Console·www DNS 요청은 없다.

## 2026-12-09 D-1209-10 2-8 재블라인드 결과별 72시간(12-09 18시~12-12 18시): 상태는 '출시 / 출시 0 확정 / 대기' 셋이다. 출시면 #218 단독 머지(+#262 비레벨 3파일) 뒤 배포 SHA·라이브 스모크·prod 준비 상태 crop diff 0을 확인하고 다음 머지를 한다. #262는 2-9 오너 답 전까지 건너뛴다. 출시 0이어도 순서 ②는 12-14 보고 그대로이고, ② 브랜치는 초록으로 대기한다. 기록은 #289 봉인 댓글 한 곳이다 (팀 결정 회의 12-09 5회차, 오너 위임 12-08)
- 맥락:
  - D-1208-03은 출시 조건(같은 SHA에서 대리 PASS와 오너 PASS)을 정했다. D-1209-01·04·06은 순서 ①·②를 정했다. D-1209-07은 blind ref와 패킷을 정했다. 그런데 결과가 나온 뒤 72시간 동안 무엇을 머지하고 무엇을 보류할지, 결과를 어디에 기록할지는 정해지지 않았다. 이 회의는 그 빈 곳만 채웠고 D-1209-01~09는 다투지 않았다.
  - **#262의 비레벨 파일은 3개다(엔지니어링 발견, 5명 확인).** `gh pr view 262`를 보면 `client/cause.ts`·`client/cause.test.ts` 말고도 `src/lib/spill/play/cause.test.ts`(+35)가 있다. D-1209-07은 앞의 두 파일만 적었다. 셋째 파일이 빠지면 출시 diff에 레벨 데이터가 아닌 줄이 남는다.
  - **2-9는 오너 블라인드 몫이다(PM 발견, 5명 확인).** 위임 불가 표(D-1208-04)에 '2-8·2-9 블라인드'가 있다. 18시 패킷(D-1209-07)에는 2-9가 없다. D-1209-02의 둘째 판 조건은 '2-9가 오너 답을 받았거나'다. 그래서 2-8이 출시돼도 72시간 안에 #262는 출시할 수 없다.
  - 열린 PR은 #308·#278·#262·#245·#244·#243·#218뿐이다. #212·#228·#288·#299·#301·#305·#306·#295에는 원격 브랜치도 PR도 없다(엔지니어링·PM). 배포는 3.5~6.2분, PR CI는 9.5~15.3분이 걸리고, 머지 한 건의 주기는 약 30분이다. deploy는 spill:verify를 다시 돌리지 않고, main 보호는 404다. 그래서 오래된 base로 머지해도 기계가 막지 않는다.
  - D-1208-03은 'blind ref = 실제로 본 preview SHA'까지만 기계로 확인한다. 출시 뒤 prod 화면이 같은지는 다루지 않는다. #218에는 `public/ui-next/levels/2-8.png`·`levels.json`이 들어 있다(아트).
  - 대리 결과가 오너 답보다 먼저 알려지면 오너에게 기준점(앵커)이 생긴다. 반대로 오너 답을 아는 사후 코딩 세션은 오염된다(게임 발견).
- 회의: 프로덕트 기획, 퍼즐·게임 디자인, 아트·UI, 플레이어 경험·성장, 엔지니어링·성능 5명이 근거를 직접 읽고 독립 입장을 냈고, 반론 1라운드를 거쳤다. D-1209-10·11 전체에서 입장 변경은 17건이다(부분 변경 포함). 회의록: #sandlab 12-09 스탠드업 스레드.
- 선택:
  - **상태 셋(5명):**
    - 출시: 같은 SHA에서 대리 PASS와 오너 PASS
    - 출시 0 확정: 대리 FAIL 또는 오너 FAIL. 오너 답이 없어도 대리가 FAIL이면 여기다(D-1208-03 '대리 FAIL이면 오너 답과 무관하게 출시 0'의 재진술).
    - 대기: 대리 PASS이고 오너 답이 아직 없음
  - **(A) 출시:**
    - 두 PASS가 기록된 다음 KST 10~17시에 #218 출시 머지를 1건만 한다. 동반 파일은 #262의 `client/cause.ts`·`client/cause.test.ts`·`play/cause.test.ts` 3개다(D-1209-07 보강, 강화).
    - 다음 머지 조건(5명, 아트안을 엔지니어링·게임이 좁힘):
      ① 배포 run headSha = 출시 머지 SHA(기계 확인)
      ② 라이브 `?ref=qa` 스모크: /play/2-8·/daily·/play/1-3 200, `/api/**` 차단
      ③ prod 390·1440 **준비 상태 보드 crop**이 blind ref 캡처와 diff 0px. 스크립트로 1시간 안에 끝낸다. Run 장면은 시간에 따라 흔들려서 조건에서 뺀다.
    - ③이 0이 아니면 다음 머지를 멈추고 #289에 보고한다. 재측정은 자동으로 열지 않는다.
    - 72시간 범위는 #218 → #301 클라이언트까지다. #301 클라이언트는 브랜치가 초록일 때만 넣는다.
    - **#262는 2-9 오너 답 전까지 건너뛴다(5명).** 순서 ①의 나머지 상대 순서는 그대로다.
  - **(B) 출시 0 확정:**
    - 확정 즉시 #289에 '이 SHA 출시 0'을 선언한다.
    - **순서 ②는 당기지 않는다(5명, PM 철회).** D-1209-01의 시작점은 '12-14 보고에서 보류가 정해지면 같은 날'이다.
    - ② 브랜치(#301 클라이언트·#212·#228·#288·fx)는 12-13 20시까지 최신 main에 rebase하고, CI 초록과 재블라인드 SHA 대비 `--stat`를 붙여 대기한다.
    - 크롬·렌더 수정은 0이다. 실패 대리의 read·predict는 #309 기준표로 '판독(화면)/풀이(퍼즐)'로 사후 코딩한다. 기준선에 표기만 하고 판정은 바꾸지 않는다.
  - **(C) 대기:**
    - 오너 답이 오거나 12-14 보고가 될 때까지 D-1208-03 경로 머지는 0이다.
    - 게이트 밖 칸: #300·#296(12-11 20시), #301 worker·#305 worker 값(12-12 20시), #312, #281(로컬), #308 리뷰(18시 뒤).
  - **기록(5명):**
    - 기록 위치는 #289 한 곳이다. 설계자가 아닌 세션이 봉인 댓글 1개를 남긴다.
    - 첫 줄은 7칸이다: blind SHA | 하네스 SHA | renderCommit | 대리 3명 판정·점수 | 오너 답·창 크기 | 상태 | 시각.
    - (A)이면 #218 배포 시각(UTC)을 한 칸 더한다. 이 시각이 D-1209-05 '전후 14일' 기준선의 기점이다(PX).
    - 갱신은 12-11 20시와 12-12 18시에 한다. #218에는 링크만 둔다.
    - 사후 코딩 세션은 오너 답을 모르는 상태로 둔다. 팀은 대리 결과를 오너에게 먼저 알리지 않는다.
- 버린 안:
  - 출시 0 확정 시 순서 ②를 기록 다음 날 10시에 시작(PM 1라운드): ② 시작점을 FAIL 사실로 다시 읽는 것이라 D-1209-01 재논쟁이다(게임·아트·엔지니어링). 당길 PR도 없다. PM이 반론에서 철회했다.
  - (A) 72시간 안에 #218 → #301 → #262(엔지니어링·게임 1라운드): 2-9 오너 블라인드 조건과 충돌한다. 둘 다 반론에서 정정했다.
  - 대리 결과를 #218에 기록(엔지니어링 1라운드): 기록이 둘로 갈린다. 반론에서 #289 한 곳으로 옮겼다.
  - (B)에서 레벨 데이터만 고쳐 2-8 다음 판으로 바로 넘기기(아트 1라운드 일부): 2-8 수정판은 오너 재블라인드가 필요하고 12-14 주 셈에서 빠진다(D-1209-02). 이 회의는 수정판 일정을 정하지 않는다.
- 반대 의견 기록:
  - 게임은 ③ crop을 준비 상태로만 좁히자고 했다. 아트는 390·1440 두 폭을 유지하자고 했다. 둘 다 반영했다.
  - 오너에게 12-11 20시 중립 알림(대리 결과 제외)을 보내자는 PM 안은 오너 접점이라 팀이 정하지 않았다. '오너 지원 요청'으로만 올린다.

## 2026-12-09 D-1209-11 데일리 체감 품질과 재방문: D-1209-02 '데일리 새 칸 0' 범위 안에서 지표 뜻을 바로잡는다. `daily_start`는 '데일리 페이지 조회 기기'로 표기한다. D1·D1–7·데일리 연속과 데일리/레벨 플레이 분리 집계는 #300에 넣는다(N<10 표본 부족, 10≤N<30 방향만). QA 기기 제외는 #312, 시작 화면 정합(썸네일·문구)은 #311(브랜치만, 머지는 순서 ① 끝)이다. 풀·난도는 기록만 한다 (팀 결정 회의 12-09 5회차, 오너 위임 12-08)
- 맥락:
  - D-1209-02는 '데일리는 새 칸 0, 유지보수만'이고, D-1202-01은 'D2는 1-1~1-3 오너 승인 전 카드 없음'이다. 이 회의는 둘 다 다투지 않았다.
  - **`daily_start`는 조회 이벤트다(5명 발견).** `DailySpill.tsx:35-41`에서 마운트 `useEffect`로 발화하고, 'Solve today' 클릭 이벤트는 없다. 그래서 7일 지표 'daily_start 7 · daily_clear 2'(지표 2026-12-10)는 전환율이 아니다.
  - 재방문은 지금 잴 수 있지만, 어떤 스크립트도 계산하지 않는다. 모든 track 이벤트에 기기 id(`gallery.ts:292`, AE blob5)가 실린다. 그런데 `north-star.mjs`는 7일 distinct만 센다. #300 6번 '2일 이상 다시 온 기기'는 분모와 창이 정해지지 않았다.
  - 풀은 W1 intro 9판(1-2~1-10)을 보폭 2로 돌아서 9일마다 같은 판이 나온다(`daily.ts:11,20-28`). 오늘 No.62는 1-7이고, 라이브 표시와 계산이 일치한다. 다음 7일의 무작위 클리어율은 39→29→5→92→21→6→5%로 출렁인다(`difficulty.json`, 게임). 12-13은 1-6, 12-16은 1-3이다(3명이 재계산).
  - **데일리 플레이가 레벨별 지표를 오염시킨다(게임 발견).** 데일리도 같은 SpillPlayer·같은 레벨 ref로 challenge_* 이벤트를 보낸다(`SpillPlayer.tsx:291,356`). 그래서 12-16 데일리 1-3이 D-1209-05의 '1-1→1-3 진행 기기' 기준선에 섞인다.
  - **아트 라이브 측정**(`/daily?ref=qa`, 390·1440, `/api/**` 차단):
    - 시작 화면 썸네일은 옛 렌더러로 그린다(`DailyStart.tsx:71-77`, 160×240 pixelated). 배경·돌 색이 플레이 보드와 달라 다른 판처럼 보인다.
    - 시작 화면 목표 문구에서 피해야 할 목표가 빠진다(`describe.ts:118-121`).
    - 'new puzzle' 문구는 9일 반복과 맞지 않는다(게임).
    - 레이아웃 회귀는 0이다(가로 스크롤 0, 탭 ≥44px).
  - `?ref=qa`는 제외되지 않고 `tag-other`로 들어간다(`landing.ts:39`, PX). 자동화 QA는 BOT_UA(`visitors.ts:31`, headless·playwright)와 `/api/**` 차단으로 이미 빠진다(아트·엔지니어링). 태그만 바꾸면 다른 이벤트의 기기 id는 남는다(엔지니어링).
- 회의: D-1209-10과 같은 5명, 같은 회의.
- 선택:
  - **표기(5명):** 일일 지표와 보고에서 `daily_start`는 '데일리 페이지 조회 기기'로 표기한다. 이 값을 클리어율의 분모로 쓰지 않는다. 시작 버튼 계측은 클라이언트 수정이라 #218 뒤 칸 후보로 메모만 한다.
  - **재방문 정의(#300 6번, scripts만, 5명):**
    - 기기 = blob5, 코호트 = 11-20부터 누적
    - D1 = 다음 UTC 날짜에 이벤트
    - D1–7 = 1~7일 안에 이벤트
    - 데일리 연속 = 서로 다른 UTC 날짜에 `daily_start` 2일 이상
    - 데일리/레벨 플레이 분리: 같은 기기·같은 날·같은 레벨 ref에 `daily_start`가 있으면 '데일리' 표시
    - n/N 표기, N<10은 '표본 부족', 10≤N<30은 '방향만'(PX·엔지니어링 안 합침). 목표치·판정은 0이다.
    - 주간 결과는 docs 지표 파일에 스냅샷한다(AE 보존 유한).
    - 12-11 20시 마감을 위협하면 정의는 바로 다음 scripts 커밋으로 뺀다.
  - **QA 기기 제외(#312, 3:2):** `LANDING_TAGS`에 `qa`를 추가하고(`src/lib/sand`, 게이트 밖), scripts에서 7일 안에 `tag-qa` landing이 있는 기기를 코호트에서 뺀다. 뺀 기기 수는 따로 적는다. 순서는 #300 다음 S2 칸이고 마감은 12-13 20시다.
  - **시작 화면 정합(#311, 5명):** 썸네일 렌더 일치, 피해야 할 목표 문구, 'new' 문구를 유지보수 카드 하나로 묶는다. 같은 판을 맞게 보여 주는 정합성 수정이라 새 칸이 아니다. D-1208-03 경로라 브랜치에서만 작업하고, main 머지는 순서 ① 맨 끝(PR4 뒤)이다. 2-8이 보류되면 12-14 뒤 ② 뒤로 간다. 목표 문구는 재현되는 판을 먼저 기록한다(PM 조건).
  - **풀 반복·난도 출렁임(5명):** 새 카드는 열지 않는다. 12-14 보고에 '관찰' 한 줄만 적는다. 풀 변경은 D2와 함께 오너 1-1~1-3 승인 뒤에 다룬다(D-1209-02·D-1202-01 그대로).
- 버린 안:
  - 풀에 W2 판 추가·보폭 변경을 유지보수로 처리: 이후 모든 날의 판이 바뀌는 새 칸이고, `src/lib/spill` 경로다(게임·PM·엔지니어링).
  - 풀 변경을 12-14 보고 안건으로 올리기(아트 1라운드): D-1209-02 재논쟁이다. 반론에서 아트가 '사실 기록'으로 정정했다.
  - 재방문 정의를 #300 밖 별도 후속으로 빼기(PM 1라운드): 6번이 이미 #300 범위다. 반론에서 PM이 #300으로 옮겼다.
  - landing 태그만 고치기: 다른 이벤트의 기기 id가 남는다(엔지니어링). scripts 기기 제외와 함께 한다.
- 반대 의견 기록:
  - 엔지니어링·아트는 QA 오염을 '기록만' 하자고 했다. 근거는 자동화 QA가 BOT_UA와 `/api/**` 차단으로 이미 빠진다는 점이다. PX·PM·게임은 사람 QA(실기기·headed)가 매일 섞인다는 점을 들어 태그와 scripts 제외를 함께 하자고 했다. 진행자는 3:2로 #312를 열었다. 게이트 밖이고 비용이 작다.
  - PM은 #311 결함 가운데 목표 문구 누락을 오늘 판(1-7)에서는 확인하지 못했다. 그래서 재현되는 판을 먼저 기록하는 것을 수락 조건으로 붙였다.
- 실행(D-1209-10·11):
  - 새 카드 #311(데일리 시작 화면 정합)·#312(재방문 코호트 QA 제외)
  - 코멘트 #289(72시간 계획·기록 7칸)·#218(동반 3파일·배포 뒤 조건)·#262(2-9 답 전 건너뜀)·#300(재방문 정의·표기)·#309(FAIL 시 판독/풀이 코딩, 오너 답 블라인드)·#212(② 브랜치 초록 대기, #228·#288·#301·#295 같음)
- 오너 지원 요청(기본안이 있다, 답이 없으면 기본안대로 간다):
  - 2-9 블라인드 요청 시점: 기본안은 2-8 출시 뒤 별도 패킷 1줄(D-1209-01 ②이면 2-8 재요청과 한 패킷). 18시 패킷은 바꾸지 않는다.
  - 대리가 FAIL로 먼저 확정되면 '이번 2-8 블라인드는 하지 않으셔도 됩니다' 한 줄 안내를 보낼지: 기본안은 보내지 않음(대리 결과 앵커 방지)이다. 오너가 원하면 보낸다.
  - 12-11 20시 중립 알림(대리 결과 제외): 기본안은 보내지 않음이다.
  - 새 결제·계정·키·외부 게시·AdSense 재심사·Search Console·www DNS 요청은 없다. 18시 패킷 5줄(D-1209-07)은 그대로다.

## 2026-12-09 D-1209-12 /play 개편(S1) 완료 판정과 PR4: PR4는 #316 단독 카드 한 PR로 D-1204-01 범위·수치를 유지하되 대조군을 PR4 base SHA(같은 회차)로 바꾸고 화면 글자 판독 관문·성능 관문을 더한다. #227은 #288·#306·#305 머지·배포 + #229 P1 결과 파일로 닫는다. '개편 완료'는 AdSense 조건 1·2로만 판정하고 PR4·#229 ≥7은 넣지 않는다. #229 P1은 지금 2a0d49e로 잰다 (팀 결정 회의 12-09 6회차, 오너 위임 12-08)
- 맥락:
  - D-1204-01은 PR4(HUD 재질) 범위·관문을 정했지만 이슈·브랜치가 0개였다. 범위는 #227 댓글과 DECISIONS에만 있었다. 순서 ①에서 PR4 앞에 #299·#288·#306·#305·fx가 끼면서(D-1209-04·06) '#227을 언제 닫나'가 정의되지 않은 채 남았다.
  - **#229 P1(RC) 결과 파일이 없다(5명 발견).** #256은 12-09 01:24Z에 2a0d49e로 머지됐고 배포도 success다. 그런데 `docs/s1/crit/`가 없고, #229 마지막 댓글은 12-03이며, #227 12-06 댓글도 '아직 없다'고 적었다. D-1204-01의 'RC 고정 SHA 최종 판정 기록'이 빠졌다. 그래서 AdSense 조건 2(D-1204-02)가 미충족이고, PR4 '+0.5'의 기준점도 비어 있다. #229 산출물인 `scripts/qa/crit-set.mts`도 저장소에 없다(진행자 확인). 지금까지 채점은 회의마다 따로 찍었다.
  - 아트 라이브 실측(`?ref=qa`, `/api/**` 차단, 1366): 레벨 카드 평탄도 85%(텍스트 92%), STARS 카드 93%(관문 ≤60), 결과 판 통계 타일 L* 91.6과 준비 판 82.6의 차 9.0(관문 ≤3). D-1204-01 실측과 거의 같아서 #256 뒤에도 PR4 할 일은 그대로다. #227 원 수락 기준의 글자 4단(12/14/17/24, h1 24px)과 숨은 가로 스크롤 0은 390·1366·1440에서 충족이다.
  - #305는 결과 판 레이아웃·별 연출을 바꾸지 않고, #306은 트레이 간격만 바꾼다. PR #314(#288)는 별을 진행 줄로 옮긴다(아트). 그래서 별 배지 대상의 위치가 바뀐다.
  - 서체 예산(엔지니어링): 현재 woff2 6개 합 50.4KB(core 31.2KB), 라이브 /play 서체 preload 0. #253이 core preload 2를 계획한다. 과거 실측에서 preload는 LCP를 줄이지 못했다(LCP 요소는 본문 `<p>`). `scripts/qa/lighthouse.mjs`는 있지만 lighthouse가 package.json에 없고 CI에도 없다.
  - check:live 12-09 run(48247009611)에서 Jaccard 최대가 0.316 → 0.334로 올랐다(/play/1-6↔1-9, 관문 0.35). #256이 /play 17개의 `<main>`을 바꿨기 때문이다(PX).
  - **/play sitemap lastmod가 아직 12-03이다(PX 발견).** #256이 `<main>` 17개를 바꿨지만 `PLAY_TEMPLATE_UPDATED`(`src/lib/play-lastmod.ts:22`)를 올리지 않았다. /play/2-5는 오너 URL 검사 대상이라 조건 6에 걸린다.
- 회의: 프로덕트 기획 `샌드 · 운영 리드` · 퍼즐·게임 디자인 `샌드 · PL-1 챌린지 기획` · 아트·UI `샌드 · DS-1 디자인` · 플레이어 경험·성장 `샌드 · SE-1 SEO` · 엔지니어링·성능 `샌드 · DV-1 개발`. 독립 입장 → 반론 1라운드, 입장 변경 7건.
- 선택:
  - **PR4 = #316 단독 카드, 한 PR(4:1).** 착수는 fx(#295) 머지 뒤(≥12-15)이고 브랜치는 main 위다. 서체 커밋은 따로 두고, 그 커밋 기준으로 기계 관문을 먼저 초록으로 만든 뒤 사람 채점에 들어간다(엔지니어링 양보안).
  - **범위는 D-1204-01 다섯 항목 그대로다.** 별 배지만 준비·Run 상태의 별(1366 STARS 카드, 390 별 칩, #314 진행 줄 별)로 좁힌다. 결과 판 별은 fx와 겹쳐서 뺀다(아트, 이견 0).
  - **사람 관문 수치는 그대로다**(9장면 중앙값 ≥6.5·대조군 +0.5·1366/1440 첫 화면 평균 ≥6.5·최솟값 ≥ 대조군 최솟값). **대조군은 RC aa65c7c가 아니라 PR4 base SHA(fx 뒤 main)이고, 같은 회차에서 잰다(4명, PX 이견 없음).** 해석을 바꾼 것이지 기준을 낮춘 것이 아니다. RC를 쓰면 #288·#306·#305·fx 몫이 PR4 델타에 섞인다.
  - **기능 관문 추가(5명):** 390·900·1366 9장면에서 목표 수량·피할 것·Par를 화면 글자로 5초 안에 읽어 새 reviewer 전원이 정답을 내야 한다. 접근 이름에만 있으면 실패다. `play-header-sweep` 416/416을 유지한다. 새 장치가 아니라 판독 단언이므로 D-1209-05와 충돌하지 않는다.
  - **성능 관문:** woff2 +40KB 이하, /play 전용(전역 layout 금지), CLS ≤0.05, preload는 #253과 합쳐 페이지당 ≤2가 기본이다. 3개째는 /play/1-3 390·1366 lighthouse 3회 중앙값에서 LCP가 main 대비 +0.1s 이하일 때만 허용한다(엔지니어링 ≤2 안과 PM·아트·게임 ≤3 안을 측정 조건으로 합침). 측정은 수동이고 PR 본문에 첨부한다.
  - **서버 `<main>` 텍스트가 바뀐 URL 0(`check:thin --json` 전후 diff 첨부)을 PR4 머지 조건으로 둔다(5명).** Jaccard 최대값을 함께 적는다. 같은 첨부를 #305·#306·#311에도 요구한다(엔지니어링·PX). 크롬 카드가 T 뒤에 들어가 check:live 7일 시계를 다시 시작하지 않게 하기 위해서다. #311이 `describeLevel`을 고치면 가이드·홈 문구가 함께 바뀔 수 있다(PX, 추측). 그래서 #311은 diff를 첨부하거나 DailyStart 쪽만 고친다.
  - **#227 닫기 = #288·#306·#305 머지·배포 + #229 P1 결과 파일(PM 안, 게임이 반론에서 합류. 3:2).** #227 범위는 P1 크롬이다. #212·#228은 P2이고 각자 카드가 있다. PR4는 #316에서 닫는다.
  - **'S1 개편 완료'는 AdSense 조건 1·2로만 판정한다(5명).** 조건 1은 #256 ✓ + #212·#228 머지·배포이고, 조건 2는 #229 결과 파일 P1·P2다. PR4·fx·#229 ≥7은 넣지 않는다(D-1203-06·D-1204-01 그대로). #229는 P1·P2·PR4 세 회차 결과가 기록되면 닫는다.
  - **#229 P1은 지금 잰다(5명).** 대상은 머지 SHA 2a0d49e이고, preview·로컬 빌드로만 하므로 main 머지는 0이다. 마감은 12-12 20시이고 게이트 밖이다. 대리 재측정·18시 패킷과 칸이 겹치면 대리가 먼저다. 하네스가 없으므로 D-1203-09·13 회의 방식(익명 8장, `/api/**` 차단, 새 reviewer 3명, 앵커 2장)을 그대로 쓰고 결과를 `docs/s1/crit/`에 남긴다.
  - **/play lastmod:** #212·#228 수락 기준에 'PR이 /play `<main>`을 바꾸면 `PLAY_TEMPLATE_UPDATED`를 머지일로 올린다'를 넣는다. #256 몫(12-09)을 따로 올릴지는 #284(T 판정)에서 PX가 판단한다. 날짜만 올리는 것은 신선도 조작으로 보지 않는다. 실제로 12-09에 `<main>`이 바뀌었기 때문이다.
- 버린 안:
  - PR4a(서체·기계 관문만)·PR4b(나머지·사람 관문)로 쪼개기(엔지니어링·PX): 서체가 '촌스러움'의 주 레버인데 PR4a가 먼저 들어가면 서체 몫이 한 번도 채점되지 않는다(게임). 사람 채점 회차도 두 배가 된다(PM·아트). 엔지니어링은 '서체 커밋 기계 관문 선행' 조건으로 양보했다.
  - #227 닫기에 #212·#228 포함(PX): #227 본문 범위는 P1이다. #228 진행은 AdSense 조건 1로 이미 따로 판정된다.
  - #227 닫기에 fx·PR4 머지·PR4 관문 포함(아트 1라운드, 게임 1라운드): 끝나는 날이 정해지지 않은 미감 관문에 이슈 닫기를 묶으면 D-1203-06이 버린 'PASS 차단'이 되살아난다(PM·PX). 게임은 반론에서 철회했고, 아트는 'PR4 결과 기록(PASS 무관)'으로 낮췄다.
  - PR4 관문 줄이기: PR4는 AdSense 임계 경로 밖이라 줄여서 얻는 일정이 0이다(PM).
- 반대 의견 기록:
  - 엔지니어링·PX는 PR4 분리를 끝까지 지지했다. 엔지니어링은 '서체 커밋 기계 관문 선행'으로 양보했고, PX는 '4a·4b 둘 다 `<main>` 0이면 T 위험이 없다'는 이유로 찬성을 유지했다.
  - 아트는 #227 닫기에 PR4 결과 기록을 넣자는 입장을 유지했다. PX는 #212·#228 포함을 유지했다. 진행자는 #227 본문 범위(P1)를 기준으로 PM 안을 택했다.
  - 엔지니어링은 preload ≤2, PM·아트·게임은 ≤3을 냈다. LCP 측정 조건부 허용으로 합쳤다.

## 2026-12-09 D-1209-13 learn 장문 #243·#244·#245: blocked를 푼다. 12-07 주 1편(#243, 12-10~12)·12-14 주 2편(#245 → #244, 12-14 같은 날, 각 머지 하나 배포 하나). 머지 조건은 최신 main CI 재실행·published/updated 머지일 정정·D-1208-03 경로 diff 0 첨부·#218 출시 확인 칸 회피다. #242 날짜는 실제 공개일 12-07로 바로잡는다. 도식 390 글자 하한은 #317로 따로 간다 (팀 결정 회의 12-09 6회차, 오너 위임 12-08)
- 맥락:
  - 세 PR은 12-03부터 `blocked`였다. 원래 이유는 주 2편 상한(D-1203-06)과 동결 기간이었다. 동결 해제(12-09) 뒤 다시 정하지 않았다. AdSense 조건 3(learn ≥10·figure ≥2)과 T(D-1204-02·D-1206-01, 약 12-15)가 이 세 편에 걸려 있다.
  - **경로(5명 확인):** 세 PR을 합친 diff는 14파일 +513줄이다. 파일은 `public/learn`·`scripts/learn-figures`·`src/content/learn`·`src/lib/learn/articles.ts`뿐이고, `src/lib/spill`·`src/ui-next`·`src/components`는 0개다. pr-guard CHROME_RE·RENDER_RE·high-risk·blind-freeze에 걸리지 않고, D-1208-03 출시 diff 조건과 D-1209-10 (C) '경로 머지 0'에도 해당하지 않는다.
  - **충돌 0(엔지니어링 실측):** main 3e3324a 위에서 각각 merge-tree, 순차 병합, octopus 병합을 모두 해 봤고 전부 exit 0이었다. `articles.ts:7`의 자기 번호 줄 규칙 덕분이다.
  - **CI가 낡았다:** base는 12-03 8b9a7b4로 main보다 55커밋 뒤이고, mergeable은 UNKNOWN이다. 그 뒤 #274(SVG `role="img"`·`<title>` 검사, 직접 검사 7/7 통과)와 #308(check:og)이 들어왔다. main 보호가 404라 기계가 막지 않는다.
  - 주 상한: #242가 12-07T10:49Z에 머지돼 12-07 주는 1칸이 남았다. main 장문은 7편이고, 세 편을 더하면 정확히 10편이라 여유가 0이다. 도식은 3·2·2개다.
  - **날짜(엔지니어링 발견, 5명 확인):** 세 PR의 `published`·`updated`가 '2026-12-03'이다. sitemap은 `lastModified: a.updated`(`src/app/sitemap.ts:26`)를 쓴다. 그대로 머지하면 lastmod가 실제 공개보다 앞서고, 조건 6이 거짓이 된다. #242도 라이브에서 published·updated·datePublished·lastmod가 모두 12-03이지만 실제 머지는 12-07이다(PX curl).
  - **누설 검토(게임, 세 편 본문 전체):** 2-8·2-9를 언급하는 문장은 0이고, 링크는 출시된 판뿐이다. #245는 'seventeen levels'·'none can be graded mid'·'No level reaches hard'를 5곳에서 현재형으로 쓴다(`measuring-puzzle-difficulty.ts:10·19·42·54·85`). 2-8이 출시되면 거짓이 된다.
  - 도식 7개 모두 데이터를 담은 alt와 `<title>`이 있다. 다만 390에서 글자가 약 5.8~6.7px로 그려진다. 기존 17개도 같다(아트).
  - check-live: 백업 cron `23 2`가 없다(`check-live.yml:10`은 `23 22` 하나뿐). compareRuns의 2-8 예외도 미구현이다(D-1206-02, #284 범위). 12-08 run은 약 9.4시간 늦게 돌았다(PX).
- 회의: D-1209-12와 같은 5명, 같은 회의.
- 선택:
  - **blocked 해제(5명).** 라벨은 각 PR의 머지 직전에 뗀다.
  - **12-07 주 = #243 1편(4:1).** 12-10~12 KST 10~17시에 넣고, #218 머지 → D-1209-10 (A) 확인(배포 headSha·라이브 스모크·crop diff)이 진행 중인 칸은 피한다. 2-8이 '대기'면 바로 넣어도 된다. 17:03 blind ref·18시 패킷 파이프라인과 같은 날 그 시각 근처는 피한다.
  - **12-14 주 = #245 → #244, 12-14 같은 날(3:2).** 머지 하나에 배포 하나이고, 배포마다 `check:thin --json` 전후 diff를 배포 SHA별로 남긴다. 그러면 같은 날이어도 어느 머지가 무엇을 바꿨는지 가를 수 있다(엔지니어링·게임의 반론에 대한 답). #228과 같은 날이면 #228 배포·라이브 확인 뒤에 넣는다. #244는 2-9 오너 답에 묶지 않는다(게임이 철회했다. 사전 노출 위험은 추측이었고, T 지연 비용이 더 확실하다).
  - **머지 조건(5명):**
    1. 최신 main으로 update-branch를 하고 CI를 다시 돌려 초록이어야 한다(check:og 포함).
    2. `published`·`updated`를 실제 머지일(KST)로 고친다.
    3. PR 본문에 D-1208-03 경로 diff 0줄을 첨부한다(D-1209-04).
    4. #245는 'seventeen levels' 등 5곳을 '2026-12-02 기준'처럼 시점을 박은 문장으로 고친다. 2-8 수치는 넣지 않는다.
    5. 배포 success 뒤 `/learn/<slug>?ref=qa` 200과 sitemap 반영을 확인한다. 다음 check-live run에서 figure ≥2·빈 alt 0을 확인한다.
  - **#242 날짜 정정(4:1):** `published`·`updated`를 실제 공개일 12-07로 고친다. 정확성 수정이고, 바뀌는 URL이 1개라 T 후보가 아니다. 별도 배포를 만들지 않도록 #243 PR에 함께 싣는다. T 날짜에 맞추려고 `updated`를 더 올리는 것은 금지다(PX, 신선도 조작).
  - **T 뒤 URL 증감:** 이것은 D-1206-02 그대로 T를 다시 만든다. 이번 회의에서 새 동결은 정하지 않는다. 2-9 등 URL을 늘리는 출시는 T 전에 넣거나 버튼 뒤로 간다(D-1206-02 :1840 그대로). PX의 'T+1~버튼 URL 증감 0'은 이 규칙의 확인으로 기록만 한다.
  - **#284:** 백업 cron과 compareRuns 2-8 예외는 #284 범위 그대로다. #218 출시가 #284보다 먼저 오면 2-8 play·guide URL 증감은 사람이 예외로 판정하고 `docs/adsense/` T 기록에 적는다.
  - **도식 390 글자 하한 = 새 카드 #317(5명).** 생성기 공통 하한(358px 칸에서 렌더 ≥10px)을 두고 24개를 재생성한다. 세 편 머지 뒤(≥12-15)에 하고, 묶음 해제 조건이 아니다.
- 버린 안:
  - 72시간 동안 장문도 묶기: 경로가 겹치지 않는다. 막아야 할 것은 같은 배포 칸뿐이고, 칸을 나누면 된다. 묶으면 T가 01-04 주로 밀린다(5명).
  - 12-14 주에 3편 몰기·오늘 3편 다 넣기: 주 2편 상한 위반이고 T 이득이 0이다(PX·PM).
  - 12-14·12-15 하루씩(엔지니어링·게임): T가 하루 밀리는데 얻는 것이 없다. 배포 SHA별 check:thin diff로 귀속을 가를 수 있다(PM·아트·PX).
  - 이번 주 1편을 #245로(게임 1라운드, PX 반론): #245는 시점 고정 문장 수정이 필요하고, #243은 날짜 정정만으로 준비된다. 게임은 반론에서 #243으로 바꿨다.
  - #244를 2-9 오너 답 뒤로: 날짜가 없는 조건이라 T에 상한이 없어진다(PM). 게임이 철회했다.
  - 도식 가독성 수정을 해제 조건으로: 새 세 편만 고치면 양식이 둘로 갈린다(아트).
- 반대 의견 기록:
  - 엔지니어링·게임은 12-14 주 2편을 하루씩 나누자고 했다. 진행자는 배포 SHA별 diff로 귀속 문제가 풀리고 T가 하루 앞선다는 점을 들어 같은 날(3:2)을 택했다.
  - PX는 최종 라운드에서 이번 주 1편을 #245로 받았다(T는 같다). 다수안(#243)을 택했다.
  - PM은 #242 정정에 반대했다. 의미 없는 배포가 T 판정에 잡음이 된다는 이유다. #243 PR에 함께 실어 배포를 늘리지 않는 조건으로 다수안을 택했다.
- 실행(D-1209-12·13):
  - 새 카드: #316(PR4 HUD 재질), #317(learn 도식 390 글자 하한)
  - 코멘트: #227(닫기 정의·PR4 분리), #229(P1 지금 측정·닫기), #253(preload 합산 예산), #212·#228(/play lastmod 상수·`<main>` diff 첨부), #305·#306·#311(`<main>` diff 첨부), #243·#244·#245(일정·머지 조건), #284(2-8 예외 사람 판정), #112(장문 일정)
- 오너 지원 요청(결정 아님, 기본안이 있다):
  - 새 결제·계정·키·외부 게시·AdSense 재심사·Search Console·www DNS 요청은 없다. 장문 세 편과 #242 정정이 배포되면, T 뒤 오너 URL 검사 대상(장문 2편)을 고를 때 이 세 편 중 하나를 넣을지는 '가능' 보고 때 다시 묻는다. 기본안은 기존 6곳(D-1204-02 조건 7) 그대로다.
  - 17:03 blind ref·18시 패킷(D-1209-07)과 #314(#218 뒤 머지) 보류 순서는 바꾸지 않는다. #308은 12-09 15:38 KST에 이미 머지돼 있다(3e3324a). 18시 이후 리뷰는 사후 리뷰로 한다.

## 2026-12-09 D-1209-14 blind ref 관문 실패 재발 방지: 후보는 패킷 3시간 전에 최신 main 위 merge-tree로 만들고 ci.yml dispatch 14잡 초록 run id가 PREVIEW_LOCK PR보다 먼저다. 레이아웃 증거는 리눅스 CI run id만 인정한다. 스택 PR은 병합 트리 CI run id 줄이 필수다. pr-guard `blind-paths`·후보 스크립트는 지금 만든다(#321). 375 글자 칸은 리눅스 실측을 지금 기록하고 ≥4px 차단은 2-8 상태 확정 뒤에 건다(#322) (팀 결정 회의 12-09 7회차, 오너 위임 12-08)
- 맥락:
  - 17:03 blind ref `blind/2-8-rebind-1209`@08d0554 관문 ①이 실패했다. ci run 48257411524의 ui-e2e `message-line-e2e.mts:331`에서 375×667 메시지 판 L2가 233/230이었다(2-8·2-9). 맥 로컬은 통과했다. 리눅스 크로미움은 글리프 폭을 정수로 반올림한다. preview는 PREVIEW_LOCK=891b236이라 배포되지 않았다. #319(5fb0be8, 좁은 2줄 판 L2 자간 −0.2px)로 고쳤다. 새 ref `blind/2-8-rebind-1210`@1a8c00b는 CI run 48267187927 14잡 초록, `qa:blind:selftest` 15/15, #320 PREVIEW_LOCK=1a8c00b, deploy-preview run 48270561930 headSha=1a8c00b로 관문 3/3을 통과했다. 패킷은 12-09 18:32 KST에 발송됐다(#289).
  - **원인 둘(5명 확인):**
    - ① #262는 base가 `card/186-level-2-8`인 스택 PR이다. `ci.yml:6-9`는 base가 main인 PR에서만 돌기 때문에 head d79d0be는 CI를 0회 돌았다. #218 head는 #256 이전이다. 그래서 #256이 추가한 375 전 판 검사와 새 판 문장이 blind ref에서 처음 만났다.
    - ② 맥 통과를 리눅스 결과로 믿었다.
  - **엔지니어링 실측:** docker playwright(리눅스, swiftshader)로 08d0554의 CI 값 233/230을 30초 만에 재현했다. 같은 빌드를 맥에서 재면 223.81이다(+4.1%). 1a8c00b의 리눅스 값은 225.41이다(여유 4.6px). 2-2는 #319 전에 리눅스 231/230이었고, 단언 `sw > cw + 1` 덕에 통과했다. 판은 `text-overflow: ellipsis`라서 그 1px만큼 화면에서 잘렸을 수 있다(아트).
  - 실패에서 재배포까지 87분이 걸렸다(dispatch 17:04 → 실패 17:21 → #319 → CI 초록 18:23 → 배포 18:31). `deploy-preview.yml:46-50`은 ui-e2e를 돌리지 않는다. 그래서 후보 CI를 건너뛰면 preview 단계에서는 이 실패를 잡지 못한다.
  - e2e에는 웹폰트 대기가 없다(`:112` `load`만 기다림). 폴백은 `local('Arial')` 보정판인데(`fonts.css` 47~54) 리눅스에는 Arial이 없다(아트). e2e와 하네스는 DPR2만 돈다. PX 라이브 실측(prod): 375 DPR1에서 1-1 L2가 199/150 말줄임이고, 390 DPR3에서는 1줄 판이라 L2가 표시되지 않는다.
  - `.github/blind-freeze`의 PREVIEW_LOCK은 preview만 잠근다. RENDER_FREEZE=0이라 pr-guard는 render/**만 본다(`pr-guard.mjs:160-178`). D-1208-03 경로를 기계로 지키는 장치가 없다(D-1209-04에서 발견, 수동 `--stat`만 있음).
- 회의: 프로덕트 기획, 퍼즐·게임 디자인, 아트·UI, 플레이어 경험·성장, 엔지니어링·성능 5명이 근거를 직접 읽고(엔지니어링 docker 실측, PX·아트 라이브 `?ref=qa`·`/api/**` 차단) 독립 입장을 냈다. 반론 1라운드를 거쳤다. D-1209-14·15 전체 입장 변경은 15건이다(부분 포함). 회의록: #sandlab 12-09 스탠드업 스레드.
- 선택:
  - **후보 CI 시한 = 패킷 예정 시각 3시간 전(5명).** 1라운드 안은 T-90분(엔지니어링)·T-3h(PM)·T-4h(PX)·T-6h(게임)였다. 87분은 실패를 한 바퀴 돈 실측이다. 3시간이면 두 바퀴와 패킷 준비가 들어간다. 6시간은 main 최신성을 너무 잃는다.
  - **후보 = 최신 main 위 merge-tree(5명).** `git merge-tree`로 충돌 0을 확인한 뒤 후보 ref에서 ci.yml workflow_dispatch 14잡이 초록이어야 한다. 그 run id가 PREVIEW_LOCK 재잠금 PR보다 먼저 나와야 하고, 재잠금 PR 본문과 #289 봉인 줄에 적는다. 설계자가 아닌 세션이 run headSha = 후보 SHA를 확인한다.
  - **레이아웃·e2e 증거는 리눅스 CI run id만 인정한다(5명).** 맥 로컬 통과는 참고다. docker 리눅스 사전 검사는 권장이다(약 30초). 허용 오차를 넓히는 완화는 하지 않는다.
  - **스택 PR(base≠main)은 PR 본문에 `merge-tree-ci: <run id>` 줄이 필수다(게임안, 5명).** ci.yml에 `card/**` 트리거를 더하는 안은 버린다(아래).
  - **기계 장치 #321(새 카드, 5명, PX가 반론에서 '창 뒤'를 철회):**
    - `scripts/qa/blind/candidate.mjs`: merge-tree → commit-tree → `blind-cand/*` push → dispatch → run id 출력. ci.yml은 바꾸지 않는다.
    - pr-guard `blind-paths`: main의 PREVIEW_LOCK이 SHA이면 D-1208-03 경로 PR을 실패로 표시한다. 출시 PR만 `git diff <LOCK> refs/pull/N/merge` 결과가 레벨 데이터 화이트리스트 안에 있으면 통과한다. `src/app`·`public`은 보고만 한다.
    - 위 스택 PR run id 줄 검사.
    - pr-guard는 high-risk 경로라 2중 리뷰를 거친다. D-1208-03 경로 밖이고 preview가 잠겨 있으므로 측정 창 중 머지를 허용한다. `.github/blind-freeze`는 바꾸지 않는다.
    - main 보호가 없어(404) 표시만 하고 머지를 막지는 못한다. 필수 체크 지정은 오너 지원 요청이다.
  - **375 글자 칸 여유 #322(새 카드):**
    - 1부(지금, scripts만, 5명): OK 줄에도 Range 실측/칸을 기록한다. `document.fonts.ready`와 `fonts.check`를 단언한다. 375·390 × DPR1·2·3 표는 비차단 보고다.
    - 2부(2-8 상태 확정 뒤): **리눅스 여유 ≥4px 차단(3:1:1 → 진행자 정리).** 1부 표에서 미달인 기존 판은 같은 카드에서 고친다. 자간 하한은 −0.02em이고, 그 이상은 문장 길이로 푼다.
    - 저작 지침: 새 판 문장은 맥 폭이 칸의 96% 이하가 되게 쓴다(지침, 단언 아님).
- 버린 안:
  - ci.yml `pull_request` branches에 `card/**` 추가(PM 1라운드): 오래된 base를 검사하므로 blind 트리를 검증하지 못한다(엔지니어링). PM이 반론에서 철회했다.
  - T-90분(엔지니어링 1라운드): 재시도 여유가 0이다. 반론에서 T-3h로 옮겼다.
  - T-6h(게임 1라운드)·T-4h(PX 1라운드): 근거가 없다. 둘 다 반론에서 T-3h로 옮겼다.
  - 장치를 측정 창 뒤로 미루기(PX 1라운드): 가드가 없는 시간이 바로 측정 창이다. #308은 '보류' 댓글이 있었는데도 리뷰 루틴이 머지했다(#289 07:53:06Z, PM). PX가 반론에서 철회했다.
  - 여유 단언을 지금 차단으로 걸기: 기존 판이 미달이면 측정 창 중에 경로 안을 고쳐야 한다(PM). 그래서 1부는 기록, 2부는 차단으로 나눴다.
- 반대 의견 기록:
  - 여유 문턱: 아트·PX·게임은 ≥4px, 엔지니어링은 ≥3px 차단 + 4px 보고, PM은 ≥2px였다. 진행자는 다수(3명)와 1a8c00b 실측 4.6px를 근거로 ≥4px을 택했다. 대신 차단 시점을 상태 확정 뒤로 늦추고 미달 판 수정을 같은 카드에 넣어, 엔지니어링·PM의 '저작 여유·창 중 수정' 우려를 받았다.

## 2026-12-09 D-1209-15 2-8 대리 재측정 창(12-11~12) 운영: 창은 유지한다. D-1209-10의 72시간을 12-10 18시~12-13 18시로 하루 옮기고, 판정 봉인은 12-13 10시, (A) 출시 머지 칸은 12-13 10~17시(12-14 금지)다. 상태 확정까지 D-1208-03 경로 main 머지는 0이다(#314·#315·#278 대기). main이 움직여도 blind ref 1a8c00b는 다시 만들지 않는다. 창 전 기준 캡처와 #218 머지 전 후보 빌드 crop diff 0을 더한다(강화) (팀 결정 회의 12-09 7회차, 오너 위임 12-08)
- 맥락:
  - 관문 실패로 대리 3명 재측정 창이 12-10~11에서 **12-11~12**로 하루 밀렸다(메인 리드 지정, #289 08:23:52Z). 패킷은 관문 통과 뒤 12-09 18:32 KST에 발송됐다(#289 09:31:57Z). D-1209-10의 72시간(12-09 18시~12-12 18시)과 갱신 시각(12-11 20시·12-12 18시)은 창이 12-10~11인 것을 전제로 짰다. 그대로 두면 12-12 18시 마지막 갱신 때 대리 판정이 다 나오지 않는다(PM 발견).
  - D-1209-10 (C)의 '경로 머지 0'은 결과가 나온 뒤만 다룬다. 지금 D-1208-03 경로를 건드리는 열린 PR은 #314(SpillHud·spill.css), #315(DailySpill·DailyStart), #278(controller.ts)이다. 이 중 하나라도 머지되면 '재블라인드 SHA 대비 출시 diff = #262 몫 레벨 데이터'가 깨지고 대리를 다시 재야 한다(게임·엔지니어링). D-1209-04 `--stat` 첨부는 머지 뒤 기록일 뿐 막지는 못한다.
  - main 5090488과 blind ref의 base 5fb0be8의 D-1208-03 경로 diff는 0줄이다(PM 직접 확인). 둘의 차이는 #320 blind-freeze 1줄이다. preview는 dispatch한 ref를 빌드하므로 main이 움직여도 측정 화면은 바뀌지 않는다.
  - 08d0554와 1a8c00b의 차이는 `spill.css` 5줄이고, 하네스 본판 390은 1줄 판이라 화면 차이가 0이다. 08d0554는 preview에 배포된 적이 없다(게임). 그래서 측정 공정성은 깨지지 않았다.
  - 경로 밖 `src/app/play/[id]/page.tsx`·`layout.tsx`도 플레이 화면을 그린다(게임 발견). D-1209-10 ③ crop은 머지 뒤 확인이다.
- 회의: D-1209-14와 같은 5명, 같은 회의.
- 선택:
  - **대리 창 12-11~12 유지(5명, PM이 반론에서 12-10~11 복귀안을 철회).** 대리 세션 마감은 12-12 23:59다. 하네스 SHA는 1a8c00b이고 2-9 대리와 세션을 분리하는 규칙(D-1208-03)은 그대로다. DECISIONS D-1208-03·D-1209-07·D-1209-08에 적힌 '12-10~11'은 이 결정으로 12-11~12로 읽는다.
  - **72시간 = 12-10 18시~12-13 18시(5명).** D-1209-10의 구조(상태 셋, #289 봉인 한 곳)는 그대로 두고 시각만 옮긴다. 패킷 실제 발송 시각 12-09 18:32는 봉인 칸에 그대로 적는다. 72시간 기점을 '대리 봉인 시각'으로 하는 안(엔지니어링 1라운드)은 마감이 떠다녀서 반론에서 철회됐다.
  - **갱신(5명):**
    - 12-11 20시와 12-12 20시에는 진행 n/3, 하네스 SHA, 오너 답 유무, 경로 diff 0줄만 적는다. 판정은 봉인한다(앵커 방지, D-1209-10).
    - **판정 봉인은 12-13 10시(2:2 → 진행자 정리).** 마지막 갱신 12-13 18시는 72시간 끝 상태 기록이다.
  - **(A) 출시 머지 칸 = 12-13 10~17시(5명, PX안).** 12-14에는 넣지 않는다(#228·#245→#244 칸). 12-13 17시 뒤에 확정되면 12-15로 간다. #243은 12-10 10~17시에 넣는다(D-1209-13 범위 안).
  - **경로 머지 0(5명):** 지금부터 상태 확정(출시 머지 완료 / 출시 0 확정 / 12-14 보고) 때까지 D-1208-03 경로 main 머지는 0이다. #314·#315·#278은 CI 초록 상태로 대기한다. 경로 밖 머지는 PR 본문에 `git diff 5fb0be8 HEAD -- src/lib/spill src/ui-next src/components` 0줄을 붙이면 허용한다(#321 포함). 수락 기준은 매 갱신 때 `git diff 5fb0be8 origin/main -- <경로>`가 0줄인지를 봉인 칸에 적는 것이다.
  - **blind ref를 다시 만들지 않는다(5명).** 측정 대상은 1a8c00b 하나다. 다시 만드는 경우는 측정이 무효일 때뿐이다: preview headSha≠1a8c00b, 1a8c00b에서 하네스 selftest 실패, 경로 안 보안·장애 핫픽스가 불가피할 때. 그때는 조용히 패치하지 않고 #289에 '무효·재측정'을 선언하며, 대리와 오너를 같은 새 SHA로 다시 재고 72시간도 새로 센다(D-1208-03).
  - **화면 동일성 확인(강화, 5명):**
    - 창이 열리기 전(≤12-11 오전)에 1a8c00b preview에서 2-8 준비 상태 보드 crop을 375·390·1440으로 떠 기준으로 남긴다(아트).
    - (A)이면 #218 머지 **전에** 후보 빌드(main + #218 + #262 비레벨 3파일)의 같은 crop이 기준과 diff 0px이어야 한다(게임). 머지 뒤 D-1209-10 ③도 이 기준과 비교한다.
    - 창의 시작과 끝에 deploy-preview headSha=1a8c00b인지 확인하고, 대리 3명의 renderCommit이 1a8c00b와 같은지 확인한다.
  - **봉인 칸:** D-1209-10의 7칸 중 '오너 답·창 크기'를 '오너 답·창 크기·DPR'로 바꾼다(PX). 오너가 DPR을 적지 않으면 'DPR 미상'으로 적고, 따로 묻지 않는다.
- 버린 안:
  - 대리 창을 12-10~11로 되돌리기(PM 1라운드): 이미 배정된 창을 하루 만에 세 번째로 바꾸게 되고, '12-10 12시 미시작' 분기가 갱신·#218·#243 칸을 두 벌로 만든다. 얻는 것은 하루이고 T 이득은 0이다(2-8은 T 제외 판). 4명이 반박했고 PM이 철회했다.
  - main이 움직이면 blind ref를 최신 main으로 다시 만들기: '같은 SHA에서 대리와 오너'(D-1208-03)가 깨지고 대리 세션과 오너 링크가 무효가 된다. 경로 diff가 0줄이면 화면 차이도 없다(5명).
  - 72시간 기점을 대리 봉인 시각으로(엔지니어링 1라운드): 반론에서 철회했다.
- 반대 의견 기록:
  - 판정 봉인 시각: PM·게임은 12-13 18시, PX·아트는 12-13 10시를 냈다. 진행자는 (A) 출시 머지 칸 12-13 10~17시(5명 동의)와 맞물리는 10시를 택했다. 18시는 72시간 끝 상태 기록으로 남긴다.
  - 게임은 오너에게 DPR을 묻는 것에 반대했고(패킷은 이미 나갔다), PX는 오너 지원 요청으로 올리자고 했다. 기본은 '묻지 않음·DPR 미상'이다.
- 실행(D-1209-14·15):
  - 새 카드: #321(후보 스크립트·pr-guard blind-paths·스택 run id 줄), #322(375 글자 여유 1부·2부)
  - 코멘트: #289(창·72시간·봉인 시각·기준 캡처·봉인 칸 DPR), #218(머지 칸 12-13 10~17시·머지 전 후보 crop), #314·#315·#278(상태 확정까지 대기), #243(12-10 10~17시), #261(#321 연결)
- 오너 지원 요청(결정 아님, 기본안이 있다):
  - main 브랜치 보호에서 `ci`와 `pr-guard`(blind-paths 포함)를 필수 체크로 지정해 주세요. 계정 설정이라 오너 몫입니다. 무응답이면 기본안대로 갑니다: 표시만 하고 수동 규칙으로 막습니다.
  - 2-8 재블라인드 답은 오너 몫 그대로입니다(12-09 18:32 패킷). 기기·DPR은 따로 묻지 않습니다.
  - 새 결제·계정·키·외부 게시·AdSense 재심사·Search Console·www DNS 요청은 없습니다.

## 2026-12-09 D-1209-16 2-8 출시 묶음 정정: #262 동반 파일은 `client/cause.ts`·`client/cause.test.ts` 2개다. `play/cause.test.ts`는 main(=891b236)판을 그대로 둔다. blind-paths 출시 예외에 '#262 몫 테스트 파일이 891b236판 blob일 때'만 더하고, 병합 커밋 parents[0]=main을 확인한다(#333, 12-12 20시까지 못 하면 사전 기록 예외). crop diff 0은 폭마다 최대 3회 중 1회 sha256 완전 일치로 잰다 (팀 결정 회의 12-09 9회차, 오너 위임 12-08)
- 맥락:
  - 진행자가 출시 묶음(main fa07c25 + #218 891b236 + #262 비레벨 3파일)을 로컬에서 만들어 확인했다. LOCK 1a8c00b 대비 경로 diff는 레벨 데이터 6개로 화이트리스트와 같았다(blind-paths ok). 그런데 vitest 138파일 중 1개가 실패했다. #262판 `play/cause.test.ts`가 2-9 레벨이 없으면 수집 단계에서 TypeError를 낸다. `describe.skipIf`로도 피할 수 없다. 게임·엔지니어링·PM이 다시 돌려 같은 결과를 얻었다.
  - 그 파일을 main판(blob b0757bf, 891b236·main 공통)으로 두면 vitest는 통과한다. 대신 LOCK(c02d082) 대비 비레벨 diff가 1개 생긴다(−35/+0, 2-9 describe 한 덩어리). 즉 D-1209-10의 '3파일'로는 CI와 blind-paths를 함께 통과할 수 없다.
  - 이 파일은 제품 코드가 import하지 않는다(게임 `git grep`). 그래서 측정 화면과 원인 줄에 영향이 없다. `client/cause.ts`·`client/cause.test.ts`는 LOCK과 같은 blob이다.
  - `pr-guard.mjs` `mergeCommit`은 parents[1]=head만 본다. 그래서 main이 움직인 뒤에도 옛 병합 커밋으로 판정할 수 있다(#218 13:21Z 판정, 엔지니어링).
  - 이 Mac(Metal)의 보드 crop은 같은 빌드를 다시 떠도 몇~217px이 Δ≤2~32로 흔들린다. 대조군 결과: 라이브 preview 재캡처는 3폭 0px였다. 로컬 1a8c00b는 5회 중 4회 3폭 sha가 일치했다. 후보 리허설에서는 폭마다 sha가 일치한 회차가 있었다(아트).
- 회의: 프로덕트 기획, 퍼즐·게임 디자인, 아트·UI, 플레이어 경험·성장, 엔지니어링·성능 5명이 근거를 직접 읽고 재현한 뒤 독립 입장을 냈다. 반론 1라운드를 거쳤고, 입장 변경은 8건이다(부분 포함). 회의록: #sandlab 12-09 스탠드업 스레드.
- 선택:
  - **동반 파일 2개, `play/cause.test.ts`는 891b236판 유지(5명).** 2-9 데이터는 싣지 않는다(D-1209-10). vitest에서 그 파일을 빼지도 않는다(2-8 원인 테스트를 잃는다).
  - **blind-paths 좁은 예외(4:1, PX는 사전 기록 예외만).** 조건은 셋을 모두 만족할 때다: #262 몫 ∩ `*.test.*` ∩ 출시 병합 트리 blob = 891b236판 blob. 레벨 데이터 화이트리스트(D-1209-14)와 일반 PR 규칙은 그대로다. #262의 테스트 변경을 되돌린 것만 받으므로 완화가 아니다.
    - #333 일정: 12-10 18시 PR, 12-11 20시 머지 목표, high-risk 2중 리뷰.
    - 대체: 12-12 20시까지 머지하지 못하면 사전 기록 예외로 간다. 조건 '그 1파일, LOCK 대비 −35/+0, blob=891b236판, 병합 parents[0]=origin/main'을 #289와 출시 PR 본문에 봉인 전에 적는다.
  - **parents[0]=main 확인(5명).** #333과 같은 PR에 넣는다. 수동 경로를 쓸 때도 머지 직전에 같은 확인을 한다.
  - **출시 트리 리눅스 CI run id는 12-12 18시까지 받는다(5명).**
  - **crop diff 0의 측정 절차(5명).** D-1209-15의 기준(diff 0px)은 그대로다.
    - 폭마다 최대 3회 뜨고, 1회라도 sha256이 완전 일치하면 0으로 본다. 3회 모두 불일치하면 diff≠0이고, 픽셀 상자를 붙여 머지하지 않는다. 회차별 sha는 모두 기록한다.
    - 사전 비교는 출시 트리 CI가 초록이 된 직후(12-12)에 한다. 본 비교는 12-13 10시 봉인 뒤 머지 직전에, CI·blind-paths가 판정한 같은 병합 SHA로 한다.
    - 실행은 게임이 맡고(이 Mac Metal, D-1209-15), 아트가 지원한다.
- 버린 안: 2-9 데이터 동봉(2-9 블라인드 전 출시, D-1209-10 위반). vitest 제외. `*.test.*` 전체 허용(엔지니어링 1라운드 안이다. `client/cause.test.ts` 단언을 고쳐도 통과하는 구멍이 생겨 반론에서 좁혔다). 단발 crop 판정(잡음 오탐이 '잡음이니 무시' 재량을 부른다).
- 반대 의견 기록: PX는 창 중 가드 코드 변경 대신 사전 기록 예외만을 주장했다. 가드 대체 마감은 PM 12-11 20시, 나머지 12-12 20시였다. 진행자는 다수안을 택했고, PX 안은 대체 경로로 넣었다.
- 실행: 새 카드 #333. 코멘트 #289·#218·#262·#243·#321·#312.

## 2026-12-10 D-1210-01 보드 렌더 사전 준비: 측정 코드와 /play bench는 `scripts/qa`(동결 경로 밖)에 두고 12-12에 main에 머지한다. 새 BoardStyle 값·`canvas.ts`는 브랜치만이다. 읽기 어려운 지점 상위 3개(빈 공간=흙, 실패 증거, 떨어지는 물)의 라이브 기준선을 12-11 12시에 남긴다. bench 판정의 'p95 ≤16.7'은 현행도 FAIL이라 정정한다(완화 아님) (팀 결정 회의 12-10 10회차, 오너 위임 12-08)
- 맥락:
  - D-1209-09가 정한 12-10 선행 측정 코드는 0줄이다(`card/297-render-next`에는 #303 문서 커밋뿐). #295 브랜치도 0개다. 그래서 #297 bench는 '측정 대기'다.
  - 엔지니어링이 `pr-guard.mjs` 판정 함수를 LOCK 1a8c00b로 돌렸다. `scripts/qa/**`는 blind·render 둘 다 통과했다. `src/lib/spill/render/*.test.ts`는 blind-paths FAIL이다(`BLIND_RE` :209, 테스트 예외 없음). `canvas.ts`는 둘 다 FAIL이다.
  - 라이브 /play/1-3 bench(390 dpr2, 3회 중앙값): CPU 4배에서 p95가 16.7/16.8/16.8ms(대기/Run/클리어)이고, CPU 1배도 같다. 60Hz 프레임 간격에 묶여 변별력이 0이다. 메인 스레드 점유율은 14.4/32.9/25.3%이고, 회차 간 흔들림은 ≤1.5%p다.
  - 라이브 캡처(12-10, `?ref=qa`·`/api/**` 차단)와 셀 격자 실측:
    - 1-3 준비 화면: 갈색 빈 공간 67.2%, 팔 수 있는 흙 0.8%
    - 2-5 해골 냄비 점선: ΔL*≈5
    - 실패 순간 상자 안 물: 5.3%, 끝 프레임 물줄기 흔적: 0
    - 떨어지는 물(1-3 틱192): 성분 898개 중 96%가 2셀 이하
- 회의: 프로덕트 기획, 퍼즐·게임 디자인, 아트·UI, 플레이어 경험·성장, 엔지니어링·성능 5명이 근거를 직접 읽고 독립 입장을 냈고, 반론 1라운드를 거쳤다. D-1210-01·02 전체에서 입장 변경은 11건이다(부분 포함). 회의록은 #sandlab 12-09 스탠드업 스레드에 있다.
- 선택:
  - **카드 #337(판독 측정, 4/5):** 셀 격자 측정과 스타일 인자 legibility 테스트는 `scripts/qa`에 둔다. D-1209-09의 선행 작업을 옮긴 것이고 범위는 그대로다. 캡처 지표 스크립트도 함께 둔다. PR 12-11 18시, 머지 12-12 12시다.
  - **카드 #338(bench, 5/5):** PR 12-11 20시, 머지 12-12 20시다.
  - **bench 판정(5/5, D-1209-01·09 정정):** 아래 넷을 같은 회차에 잰다(390, CPU 4배, 3회 중앙값).
    - 끈 빌드(또는 main) 대비 p95 +≤1ms
    - p95 ≤17.5ms
    - 메인 스레드 점유율 차 +≤3%p
    - 50ms 넘는 프레임 0
  - **읽기 어려운 지점 순위(점수 합 10·10·9):** ① 빈 공간이 흙으로 읽힘 ② 실패 증거가 안 보임(준비 표식부터 끝 프레임까지) ③ 떨어지는 물이 조각남. 1366 셀당 2px와 돌 모자이크는 악화 요인으로 기록만 한다. ②는 지금 새 렌더 카드를 열지 않고 #337 기준선으로 재서, fx 뒤 회의(D-1209-01)에 후보로 올린다.
- 버린 안:
  - #297 측정 코드를 src 테스트로 브랜치에만 둔다(PM 1라운드): 실측상 `scripts/qa`면 지금 머지할 수 있다. PM이 반론에서 옮겼다.
  - 'p95 ≤16.7' 유지: 현행 렌더도 FAIL이라 아무것도 가려내지 못한다.
- 반대 의견:
  - 아트는 해골 냄비 실패 판독 카드를 지금 열자고 했다(ΔL* ≥15, 보드·HUD 같은 도상).
  - 게임은 (a)와 (b)를 한 카드로, (c)를 따로 두자고 했다.
  - 순위 1위 표는 B 2표(PM·PX), A 2표(아트·엔지), C 1표(게임)로 갈렸다.

## 2026-12-10 D-1210-02 사고의 깊이: #281 설계 위험 2건은 기준을 바꾸지 않고, 위험마다 저장소 밖 지형 변형과 비공개 교란 분리 기계 검사로 보강한다. #309 v1은 양/위치 혼동을 구조적으로 잡지 못하므로 부록 A(귀인 코딩)를 따로 봉인한다. 2-11 후보 숫자는 12-11 20시부터 기록하고, 2-12 발굴은 #281 대리를 봉인한 뒤 시작한다 (팀 결정 회의 12-10 10회차, 오너 위임 12-08)
- 맥락:
  - #281 비공개 작업은 12-09 10:11 뒤로 갱신이 없다. 설계 위험 보강·Notes·Jaccard는 남아 있다.
  - 2-11·2-12 후보 작업물은 보이지 않고, #208 숫자 줄도 0건이다.
  - #309 v1은 cause·change를 입력에서 뺀다(`docs/qa/misread-coding-v1.md:12`). 양 추론 오류는 '풀이'로 분류한다(:39). 그래서 v1만으로는 이 위험의 PENDING이 발동하지 않는다(게임 발견, 4명 확인).
  - 원인 일치 Y/N은 결과 코드만 본다(`lib.ts:239-245`). 시도별 입력은 이미 기록되고 있다(`record.ts:128`).
- 선택:
  - **#281 보강(5/5):** 위험마다 지형 변형을 ≥1개 만든다. r3 지형을 기준본으로 고정하고, 변형은 저장소 밖에 둔다.
    - 12-11 20시까지 아래 셋을 모두 통과한 변형만 12-12 20시 정식 mid 관문에 올린다. 기준은 그대로다.
      - `m2 --variants --only-variants --salts 0-63` ≤5%
      - 비공개 교란 분리 검사: 한 변수만 바꾼 쌍에서 원인 코드 유지 ≥8/10, 다른 변수만 바꾼 쌍에서 원인 코드 바뀜 ≥8/10
      - 결과량 단조
    - 변형이 미달이면 r3로 관문에 오른다. r 회차에는 세지 않는다. #281 카드에는 숫자만 적는다.
  - **#309 부록 A(5/5, 마감은 다수안):** v1은 고치지 않는다.
    - 입력: 첫 실패 뒤 cause·change 원문, 그리고 1→2회 입력 변화의 기계 분류
    - 코더 2명, 합치는 규칙은 v1과 같다.
    - 첫 실패 대리 중 '비원리 귀인'(판단 불가 포함)이 ≥2/3이면 대리 행은 PENDING이다.
    - 원인 일치 Y는 결과 코드와 원리 변수가 둘 다 맞을 때만 준다(강화).
    - 12-11 24시까지 sha256으로 봉인한다. 2-8·2-9에는 소급해 기준선만 남긴다.
  - **2-11 공급(5/5):**
    - #339(tally·`--fail-visual` 새 후보 전용)는 12-11 18시까지 머지한다.
    - #208 숫자 줄은 12-11 20시가 첫 기록이고, 0건이면 0으로 적는다. 그 뒤로는 매일 적는다.
    - 종이 필터에 '교란 변수 사전 점검'을 더한다(5/5).
    - '원인 변수가 끝 프레임에 보이는가'는 경고로 기록만 하고 탈락 조건으로 쓰지 않는다(3:2). 현행 렌더에서는 흔적이 모든 판에서 0이다.
  - **2-12(4/5):** 발굴은 #281 대리를 봉인한 뒤 시작한다. WIP 2를 지킨다.
- 버린 안:
  - 같은 관문 재실행 + v1만(PM 1라운드): 이미 PASS한 관문이고, v1은 이 위험을 못 본다. PM이 철회했다.
  - 위험별 정지 화면 5초 판독 분리 세션(PX 1라운드): 이 위험은 화면 판독이 아니라 원인을 어디에 돌리느냐의 문제다. 72시간 안에 새 세션 12명 수요와도 겹친다. PX가 철회했다.
- 반대 의견:
  - 엔지니어링은 2-12를 12-12 20시 관문 뒤에 바로 시작하자고 했다.
  - 게임은 부록 A 봉인을 12-12 20시로 냈다.
  - PM·엔지니어링은 '끝 프레임 흔적'을 공급 필터에 넣지 말자고 했다(기록만).
- 기록만(의제 밖): #212·#228 브랜치 0개(D-1209-10 '12-13 20시 초록')는 12-10 20시 실행 점검에 올린다. #337~#339는 그 두 PR과 파일 겹침이 0이다.
- 실행: 새 카드 #337·#338·#339. 코멘트 #297·#295·#281·#309·#208.
- 오너 지원 요청: 새 요청은 0이다. 기존 요청(main 보호에서 `ci`·`pr-guard` 필수 체크, 2-8 재블라인드 답)은 그대로다.

## 2026-12-10 D-1210-03 12-07 이후 보드 진입 0: 유입은 0이 아니고 유입 감소만으로는 설명되지 않지만, 원인(동선·유입 구성 변화·기준선 오염)은 판정하지 않는다. `scripts/metrics-report.mjs`에 일별 기기 퍼널을 12-12에 넣고(#344), 12-14 보고에서 미리 정한 규칙으로 판정한다. 12-13까지 홈·데일리 화면 변경은 0이다 (팀 결정 회의 12-10 11회차, 오너 위임 12-08)
- 맥락:
  - #328 출력(12-09 12:01Z): 일별 `puzzle_land`(/play와 데일리 보드 둘 다, `SpillPlayer.tsx:233`) 12-03~09 = 9·4·2·4·0·1·0, challenge_start = 3·5·0·1·0·0·0. 같은 기간 방문자 12-07~09 = 5·8·5, 7일 홈 landing 28→31, first_stroke 17→17.
  - 사건 단위: 12-04~06 비율이면 12-07~09 기대 7.2건, 실측 1건(포아송 p≈0.006). 유입 감소가 설명하는 몫은 ≤31%(PX·엔지니어링).
  - 기기 단위: Run 기기 7일 2/57 vs 이전 10/83(Fisher p=0.067), 하루 0.6대면 3일 0대 확률 0.165. 누적 Run 136회가 12기기, 12-02 첫 클리어 16건이 IP 2개(PX). `#312`(QA 제외)는 브랜치 0.
  - 계측: `landing`은 외부 진입 세션당 1회, v 1=홈·0=그 밖. SELECT에 `double2 AS v`가 있는데 `parseRows`가 버린다. worker는 페이지 URL 호스트만 남긴다(`worker/index.ts:71`). 라이브 비콘(`/api/**` 차단)에서 'Solve today' 뒤 389ms에 puzzle_land가 나가 계측 경로는 살아 있다(엔지니어링).
  - 라이브 캡처(12-10 02:43 KST, `?ref=qa`): WebGPU 홈(대다수) 첫 화면의 데일리 진입은 헤더 알약 하나다. 면적은 뷰포트 2.0%, 채움 대비 1.12:1이다. 'Solve today'는 390에서 y=890(접힘선 +46px), 1366에서 +273px다. WebGPU 없는 홈은 첫 화면 안(y≈368)이다. 홈 오늘 카드도 피할 목표를 뺀다(`HomeSections.tsx:62,76`).
- 회의: 프로덕트 기획, 퍼즐·게임 디자인, 아트·UI, 플레이어 경험·성장, 엔지니어링·성능 5명이 근거를 직접 읽고 독립 입장을 냈고, 반론 1라운드를 거쳤다. D-1210-03·04 전체 입장 변경 14건(부분 포함). 회의록은 #sandlab 12-09 스탠드업 스레드.
- 선택:
  - **판정 문장(5/5):** "유입은 0이 아니다. 보드 진입 감소는 유입 감소만으로 설명되지 않는다. 원인은 12-14 기기 퍼널로 판정한다." 난도는 원인에서 뺀다(puzzle_land는 마운트 때 나간다).
  - **판정 규칙(위에서부터 첫 해당, 가지 순서 5/5·비교 창 4/5·기준선 3/5·N 3/5):** 기준선 11-20~12-06(12-03~06 병기), 비교 12-07~13.
    1. 계측: puzzle_land 없이 challenge_start가 있는 기기-일 ≥1
    2. 기준선 오염: 기준선 puzzle_land·challenge_start 상위 3기기 점유율 ≥70%
    3. 유입 구성 변화: 비홈 landing 기기 감소가 puzzle_land 기기 감소의 ≥70%
    4. 동선: 홈 landing 기기 N≥20이고 (daily_start∪puzzle_land)/홈 비율의 95% 상한(0이면 3/N)이 기준선 비율의 절반 미만
    5. 그 밖은 '판정 불가'. '시작 화면 누수'와 gpu_unsupported 분할은 방향만 적는다.
    - #312가 머지돼 있으면 QA 제외 전·후 두 값, 아니면 '미적용'을 적는다. #312를 기다리지 않는다.
  - **#344(5/5):** 위 표·판정·재론 트리거 한 줄을 `metrics-report.mjs`에만 넣는다. PR 12-11 20시, 머지 12-12 20시.
  - **#311 범위(5/5, 정합):** 같은 결함이 홈 오늘 카드에도 있다(피할 목표 누락·옛 썸네일). #311에 넣는다. #315 문구 "Avoid: keep …"는 플레이 화면과 같은 "Keep … out of …" 형식으로 고친다. 둘 다 동결 경로라 브랜치만, 머지 순서는 D-1209-11 그대로다.
  - **홈 데일리 진입 위계(3/5):** 판정이 '동선'일 때만 카드를 연다. 기준은 WebGPU 홈 390·375 첫 화면에 ≥44px 데일리 행동 요소 1개, 채움 대비 ≥3:1, 오늘 카드 전체 링크, CLS 0이다. 효과는 전·후 14일 '홈 landing 기기 중 같은 날 daily_start' 비율로 잰다(≥2배이고 +3기기, N<30이면 방향만). 첫 붓기율이 기준선보다 10%p 넘게 떨어지면 되돌린다.
- 버린 안:
  - 홈 CTA를 지금 올리기: 동결 경로이고, 12-11~13 창에 홈 변경이 섞이며, 전후 기준선이 없다.
  - worker에서 Referer 경로를 4값(home/daily/play/other)으로 분류하기: 측정 창 중 worker를 배포해야 하고, 지난 데이터는 소급되지 않는다. 12-14 판정이 '판정 불가'·'유입 구성'이면 후보로 올린다(5/5, 엔지니어링이 철회).
  - 최소 N 10: 0건일 때 상한이 30%라 가르지 못한다. 반론에서 PM·엔지니어링이 20으로 옮겼다.
- 반대 의견:
  - PX·게임은 기준선을 12-03~06으로 하자고 했다. PX는 비교 창을 12-13 출시 QA 전인 12-07~12로 끊자고 했다. 게임·아트는 최소 N 10을 냈다.
  - 게임·PX는 홈 진입 카드를 지금 ready로 열고 착수 조건만 걸자고 했다.

## 2026-12-10 D-1210-04 데일리 풀 운영: 풀·보폭·순서·매핑 함수 변경은 0이다(D-1209-02·11 그대로). 다만 `daily.ts`의 '추가는 허용' 주석이 틀렸다는 새 사실로, 매핑을 No.1~400까지 고정하는 테스트를 `scripts/checks`에 둔다(#345). 새 판 편입 규칙은 미확정 초안으로만 기록해 오너 1-1~1-3 승인 패키지에 붙인다 (팀 결정 회의 12-10 11회차, 오너 위임 12-08)
- 맥락:
  - `DAILY_POOL_IDS` 9판(1-2~1-10), 인덱스는 `(n-1)*step % len`이다(`daily.ts:20-28`). 주석 :3·:10은 "추가해도 오늘 퍼즐이 바뀌지 않는다"고 하지만, 1판을 추가하면 No.62 1-7→1-5, No.63 1-9→1-8이 되고 과거 63일 중 58일이 바뀐다(게임·엔지니어링 재현). 매핑을 고정하는 테스트는 없다.
  - 테스트를 `src/lib/spill/client/daily.test.ts`에 두면 blind-paths FAIL이고, `scripts/**`에 두면 PASS다(LOCK 1a8c00b 실측).
  - 난도 곡선: 앞으로 14일 무작위 클리어는 39·29·5·92·21·6·5·46·61%이고 9일마다 반복한다. 9와 7이 서로소라 요일별 평균은 모두 33.8%다. 17판 모두 intro다.
  - 라이브 표본: 데일리 조회 기기 7일 4, 연속 0/4, 누적 1/14, D1 3/53. 이웃 판 클리어율(29% 대 46%)을 가리려면 판당 약 120기기가 필요하다. 연속 ±10%p를 보려면 조회 기기 약 35대(주 4대면 약 9주)가 필요하다(PX).
  - #343 `--fail-visual`을 적용하면 라이브 17판 중 11판이 FAIL이고, 풀 9판 중 9판이 W1이다.
- 회의: D-1210-03과 같은 5명, 같은 회의.
- 선택:
  - **풀 변경 0(5/5):** 판 수 재고·반복·난도 곡선은 라이브로 판정할 수 없다. 오프라인 무작위 클리어로 '관찰'만 기록한다.
  - **#345 매핑 고정(5/5):** `scripts/checks/daily-map.test.ts`에 No.1~400 리터럴 표(+해시)와 앵커(62=1-7·63=1-9·66=1-6)를 둔다. 풀 추가·순서 변경 변형 2개가 빨강이어야 한다. PR 12-11 20시, 머지 12-12 20시. 주석 정정은 12-13 뒤 #311 순서에서 한다.
  - **편입 규칙 초안(5/5, 미확정·카드 0):**
    - 매핑: 끝에만 추가하고, 기준 번호(구간) 분기를 9판 주기 경계부터 둔다. 과거 번호 변경 0.
    - 입장 조건 v0:
      - /play에 14일 이상 라이브이고 그동안 lh 변경 0
      - shorter 전수·threeStar·`--fail-visual` PASS
      - mid만
      - 그 재료의 첫 판이 /play에 먼저 나와 있을 것
      - 주기당 mid ≤1
    - 이 초안은 D2와 함께 오너 1-1~1-3 승인 뒤에 다룬다(D-1202-01·D-1209-11).
  - **#207·#343 정합(5/5):** hard는 #207(2-9 출시 뒤 nightly 전용) 뒤에만 데일리 후보다. `--fail-visual`·#207은 기존 풀에 소급하지 않는다. 소급하면 풀이 1판 이하로 준다. 데일리 전용 관문도 만들지 않는다.
  - **재론 트리거(5/5):** 14일 안에 번호 차이 9로 같은 판을 다시 조회한 기기가 ≥3이거나, 데일리 연속 N≥10이면 D2 회의에 새 근거로 올린다. 값은 #344 출력에 한 줄로 낸다.
- 버린 안:
  - W2 판을 지금 풀에 넣어 9일 반복을 풀기: 새 칸이고 `src/lib/spill` 경로다. 추가하는 순간 과거·오늘 번호가 바뀐다.
  - 요일 난도 곡선: 등급 재료(intro뿐)도, 잴 표본도 없다.
  - 기준 번호 분기를 유지보수로 지금 구현하기: 매핑 함수 변경은 새 칸이다(D-1209-11 버린 안).
  - 고정 범위 '오늘+365': 실행 날짜에 따라 기대값이 움직인다. 반론에서 PM이 철회했다.
- 반대 의견: PM·아트는 위치 `scripts/daily-map`과 머지 12-12 12시를 냈다. PX는 범위를 오늘+365로 유지했다.
- 실행(D-1210-03·04): 새 카드 #344·#345. 코멘트 #311·#315·#312·#207.
- 오너 지원 요청(결정 아님): 새 요청은 0이다. 편입 규칙 초안은 기존 1-1~1-3 10분 승인 패키지에 덧붙이는 참고다. main 보호 필수 체크와 2-8 재블라인드 답은 그대로다.

## 2026-12-10 D-1210-05 2-11 원리 후보 풀: 후보 14개를 원리 3개(α·β·γ)로 묶고 이 순서로 간다. 원리마다 지형 변형은 2개이고, 세 원리와 판독 위험을 공유하지 않는 예비 1개를 둔다. 라이브 첫 등장 재료는 허용하되 종이 조건을 건다. 원리 내용은 비공개다 (팀 결정 회의 12-10 12회차, 오너 위임 12-08)
- 맥락:
  - D-1209-08(원리 ≥3·변형 ≥2·WIP 2·r3)과 D-1210-02(숫자 기록 12-11 20시부터, 2-12는 #281 대리 봉인 뒤)는 다시 다투지 않았다. 회의 전 2-11 후보 작업물은 0이었다.
  - 5명이 따로 낸 후보 14개를 원리 단위로 묶었다. 한 원리(α)에는 4명이 독립으로 닿았다. 진행자는 2-8·#281과 대조해 3개를 '겹침', 2개를 '부분 겹침'으로 보고 겹친 후보를 뺐다. 대조 이유는 비공개다.
  - 출시된 17판의 원리는 라이브 힌트 문장으로 대조했다. 거울은 '같은 원리 문장의 좌우 반전·재질 치환'으로 정의했다.
  - 엔지니어링 실측(저장소 밖, 공식 #208 기록 아님): α 스케치는 격자 빈 칸 덩어리 8.0%, dev 16/16, M2 2.1%다. 그러나 원인 ≥2종은 변형 2개에서 각각 2/16·11/16 salt에서만 나왔다. β는 16/16 salt에서 함정 원인이 두 갈래로 갈렸다(게임). `m2 --variants`는 의존성 설치 없이 저장소 밖 파일로 돌았고, 2변형×16 salt에 502초가 걸렸다.
  - protect 목표는 현행 엔진에서 실패할 수 없다. crate를 바꾸는 반응·동사가 없다(`react.ts:37-53`, `actions.ts:66-80`). 이 목표를 쓰는 후보는 0개다.
- 회의: 프로덕트 기획, 퍼즐·게임 디자인, 아트·UI, 플레이어 경험·성장, 엔지니어링·성능 5명이 근거를 직접 읽고 엔진 실측을 했다. 각자 독립 입장을 냈고 반론 1라운드를 거쳤다. D-1210-05·06 전체 입장 변경은 14건이다(부분 포함). 회의록은 #sandlab 12-09 스탠드업 스레드에 있다.
- 선택:
  - **풀(3/5):** α(1순위)·β(2순위)·γ(3순위). 원리마다 변형은 2개다.
    - β는 12-11 18시 진행자 재대조에서 겹침 회피 조건을 충족할 때만 남는다.
    - γ 변형 1개는 라이브에서 가르친 재료로 만든다. 엔지니어링 실측에서 판정이 16/16 salt 같았다.
  - **예비 1개:** GD-5(비설계자 거울 점검 통과 조건)와 δ(게임 새 안) 중 12-11 18시 종이를 먼저 통과한 것을 쓴다. 세 원리와 판독 위험을 공유하지 않아야 한다.
  - **상관 위험(5/5):** 세 원리가 판독 위험 하나를 공유한다. 그 판독은 종이 탈락 조건으로 건다(D-1210-06 ③). 2-11 대리에서 그 판독 오독(#309)이 ≥2/3이면 남은 원리를 보류하고 예비를 올린다.
  - **라이브 첫 등장 재료(4/5):** 허용한다. 조건은 두 가지다.
    - 1단 힌트가 규칙을 말한다.
    - 무행동 런 180틱 안에 핵심 반응이 1회 이상 보드에 보인다. 종이 단계에서 잰다(`sim.ts` 반응 카운터, 후보당 1초 미만).
    - 규칙을 아는 사람도 조합에서 지는지는 기존 knower ≤15%로 잰다.
  - **일정:**
    - 12-11 18시: 원리별 변형 2개 종이 결과(D-1210-06 탈락 조건 포함), 진행자 겹침 재대조, 예비 종이
    - 12-11 20시: #208 첫 숫자 줄. tally 줄에 '종이 통과 n'을 더한다.
    - 같은 날 밤~12-12 08시: 종이를 통과한 변형만 `level:gate m2 <기존 id> --variants <저장소 밖> --only-variants --salts 0-15 --fail-visual --out <저장소 밖>.jsonl --round <후보 코드-r1>`로 잰다(M2 ≤5%, 빈 칸 덩어리 ≤25%). 2-8 대리와 같은 기기면 `--workers 4`
    - 12-12 20시: 1순위 원리 확정
    - 정식 mid 관문: #281 대리 봉인으로 WIP 칸이 빌 때. r3 상한
  - **파일 위생(5/5):** 변형 파일 이름·`name`·`--round` 꼬리표에는 후보 코드만 쓴다. jsonl summary에 `args`(경로)가, `--md` 표에 `name`이 남기 때문이다. 결과 파일은 저장소 밖에 둔다.
- 버린 안:
  - 첫 등장 재료 금지: 금지하면 남는 원리가 0개라 주 2판 하한이 깨진다.
  - 2-11 앞 intro 도입 판 1개를 같은 묶음으로 두기(PX): 새 칸이고, 1단 힌트·180틱 시연·knower로 같은 위험을 잰다.
  - 겹친 후보 3개를 고쳐 쓰기: 겹침 이유를 공개하지 않고는 고친 결과를 검증할 수 없다.
  - protect 목표 후보: 엔진 변경과 SIM_VERSION 올림이 먼저라 2-11 일정 밖이다.
- 반대 의견:
  - 게임은 β > α > γ를 냈다. α의 원인 분화 숫자가 아직 FAIL 범위라 r3를 α 재설계에 먼저 쓰게 된다는 이유다.
  - 엔지니어링은 α > γ > β와 예비 GD-3을 냈다.
  - PX는 1단 힌트만으로는 첫 시도가 '몰라서 진 것'이 된다는 입장을 유지했다.

## 2026-12-10 D-1210-06 '머리를 썼다' 공통 조건: 데이터로 정리한 조건을 관문 수치 변경 없이 새 후보 종이 탈락 조건 3개로 반영한다(강화). 사람 판단이 드는 신호는 기록만 한다. 측정 도구 카드 2장을 연다 (팀 결정 회의 12-10 12회차, 오너 위임 12-08)
- 맥락:
  - 수 사이 상호작용: W2에서 더 짧은 해 시도 수가 1을 넘는 판은 2-2(4,327)뿐이다(`difficulty.json`).
  - 무작위 클리어가 0에 가깝다: 2-2 0/139, 2-9·#281 M2 0.3%.
  - 첫 직관 수가 지고, 원인이 갈려 다음 수를 가리키고, 몇 번 안에 깬다: 2-8(891b236) 첫 시도 0/3, 8회 안 3/3, 원인 일치 3/3.
  - 반례도 있다.
    - 2-8 재설계 1은 기계 관문을 다 통과하고도 첫 시도 2/3이 클리어했다.
    - 2-9는 원인이 1종이라 원인 일치가 거짓 양성이 됐다.
    - par 1에 무작위 0.2%인 2-3도 오너 판정은 '쉽다'였다(12-03).
  - 2-2 오너 기준선은 없다(D-1208-04).
  - 대리 3명 '첫 시도 클리어 ≤1/3'은 실제 첫 시도 클리어율 67%인 판도 26% 확률로 통과한다(PX 이항 계산). n=3에 관문을 더 얹으면 잡음만 는다.
  - `level:gate causes`는 판의 salt 하나로만 판정한다(`lib.ts:111-128`). 새 후보 첫 프레임 L*는 아무도 재지 않는다(`gate.mts:118-122`).
- 회의: D-1210-05와 같은 5명, 같은 회의.
- 선택:
  - **새 후보 종이 탈락 조건 3개(5/5, 강화):**
    1. 등록 함정 원인 ≥2종이 salt 0-15 중 16/16에서 나오고, 함정마다 최빈 원인 ≥15/16이다.
    2. 첫 직관 수(최근 교훈을 그대로 적용한 수)를 decoy로 두면 16/16 salt에서 실패하고, 그 원인이 다른 함정과 다르다.
    3. 첫 프레임 핵심 재료 쌍이 ΔE00 ≥20 또는 휘도비 ≥1.3이고, 핵심 물건은 배경 대비 ≥3:1이다(아니면 형태 단서를 명시).
    - 12-11 20시 #208 첫 줄부터 원리별 통과 수를 숫자로 적는다. 카드 전까지는 비공개 스크립트와 손 표로 잰다.
  - **기록만(5/5):** 자원 수와 순진한 해의 수 비교, '원인이 원리 변수를 가리키나' Y/N, M1 더 짧은 해 시도 수(2-2 4,327 옆에), 대리 체감 지표(클리어 시도 수·retry_edit·인과 2단계). 승격은 2-8·2-9(소급)·#281 대리 결과가 모인 뒤 회의에서 '기계 신호 ↔ 대리 첫 시도' 일치표로 정한다.
  - **관문 수치 변경 0:** `rules.ts`, D-1203-12 세 층, #309 v1·부록 A 그대로다.
  - **새 카드 2장(4/5, ready):**
    - #350: causes 변형·salt 0-15 스윕과 C1 칸. 엔지니어링, PR 12-12 20시
    - #351: 새 후보 첫 프레임 L*·재료 쌍 대비 경고 행. 아트, PR 12-13 20시
    - 둘 다 `scripts/level-gate`만 바꾼다.
- 버린 안:
  - '자원 < 순진한 해 수'를 탈락 조건으로: 설계자 자기 채점이라 재현되지 않고, 근거가 2-2 한 판뿐이다. 반론에서 게임이 기록만으로 옮겼다.
  - 체감 지표를 지금 관문으로: n=3이라 잡음만 늘고, 2판 데이터 뒤 정한다는 D-1203-12 순서 그대로다.
  - tally C1 칸 별도 카드(PX): 같은 코드 경로라 #350에 합쳤다. PX가 철회했다.
  - protect 실패 경로 단언 카드(게임): 쓰는 후보가 0개라 #208 기록 한 줄로 갈음했다. 게임이 철회했다.
- 반대 의견: PM은 엔지니어링 부하(#339·#344·#345)를 들어 카드를 1장만 열자고 했다. #351 담당을 아트로 둬 반영했다.
- 실행(D-1210-05·06): 새 카드 #350·#351. 코멘트 #208·#339.
- 오너 지원 요청(결정 아님): 새 요청은 0이다. 2-8 블라인드 답과 main 보호 필수 체크(`ci`·`pr-guard`)는 기존 그대로다. 결제·계정·키·외부 게시·AdSense 재심사·Search Console·www DNS 관련 새 요청은 없다.

## 2026-12-10 D-1210-07 순서 ① 실행: 병목은 머지 기계 시간이 아니라 브랜치 0개 카드의 개발량과 사람 판독 공급이다. '② 브랜치 12-13 20시 초록'(D-1209-10)은 카드별 CI run id 두 번 기록으로 재고, 초록이 아닌 카드만 다음 날로 넘긴다. #228은 스택이 아니라 base=main PR이다. play-header-sweep 단독 PR을 창 중에 main에 넣는다 (팀 결정 회의 12-10 13회차, 오너 위임 12-08)
- 맥락:
  - 원격 브랜치: 순서 ① 11개 중 #218·#262·#288(PR #314)만 있다. #301·#212·#228·#299·#306·#305·fx(#295)·PR4(#316)는 0개다. #314는 main보다 26커밋 뒤지만 merge-tree 충돌은 0이다.
  - `ci.yml:6-9`는 pull_request(main)와 workflow_dispatch에서만 돈다. 그래서 스택 PR에는 CI가 없다(D-1209-14 run id 줄 필수).
  - 머지 주기는 약 30분/건이다(D-1209-10). 12-14 ② 5건과 learn 2건을 합쳐도 기계 시간은 약 3.5시간이다.
  - 사람 판독 수요는 12-11~22에 약 26회차다(2-8 대리, #229 P1·P2, #299, fx, PR4, #281).
  - **2-5·2-6은 `difficulty.json`에서 tier intro·par 1·legacy다**(진행자·게임 확인). #212 배지 규칙으로는 Think가 0판이다. 출시 0일 때 '2-5·2-6 레인'은 'Think' 제목과 모순된다.
  - 엔지니어링 실측: `play-header-sweep.mts` 단독 PR과 #301 worker 2파일은 blindPathsDecision을 통과한다. #314 5파일은 실패한다. sweep은 main 140/416, merge-tree 7fe713c 416/416이다.
- 회의: 프로덕트 기획, 퍼즐·게임 디자인, 아트·UI, 플레이어 경험·성장, 엔지니어링·성능 5명이 근거를 직접 읽고 독립 입장을 냈고 반론 1라운드를 거쳤다. D-1210-07·08 전체 입장 변경 13건(부분 포함). 회의록: #sandlab 12-10 스탠드업 스레드.
- 선택:
  - **② 카드(#301 클라이언트·#212·#228·#288·fx) CI(5/5):**
    - base=main PR로 열거나 dispatch로 돌린다.
    - 리눅스 CI run id와 headSha를 카드에 두 번 적는다. 12-12 20시(1차), 12-13 15시(최종, 최신 main rebase 뒤).
    - 12-13 20시에 초록이 아닌 카드만 그날 묶음에서 빠지고, 다음 날 같은 순서로 간다. 기준은 그대로다.
    - 브랜치 0개 카드는 12-12 18시까지 PR을 여는 것이 목표다.
  - **#228은 base=main PR이다(5/5).** #212 머지 뒤 diff가 저절로 준다.
  - **#212 레인(5/5):** 카드 본문의 '2-8 전에는 숨김' 선택지로 정한다. 레인은 '상수 id ∩ LEVELS ∩ tier ≥mid'가 1판 이상일 때만 보이고, 배지는 그대로 낸다. 단언은 2-8 있음/없음 두 개(가짜 id 픽스처)다. 구성(D-1202-12)은 바꾸지 않는다.
  - **동결 중 브랜치로 미리 할 것(5/5):** #301 클라이언트, #212(위 구조), #228, #288 rebase, fx, #305, #306 트레이 몫, #299 문장·단위 테스트. **상태가 정해진 뒤에만 할 것:** #306 메시지 판 높이, #299 대리 수락, #212 레인 캡처·오답 검사, #262.
  - **sweep 단독 PR(5/5):** `scripts/qa/play-header-sweep.mts`만 12-11 20시까지 main에 넣는다(경로 diff 0줄 첨부). `qa:ui`·ci step은 #288에 남는다. #301 worker 마감 12-12 20시는 그대로다(PX·게임은 12-11 20시).
  - **달력(추정, 머지 하나에 배포 하나):**
    - (A) 출시: 12-13 #218 → #301 클라이언트. 12-14 #212 → #228 → #245 → #244(T=12-14). 12-15 #299 → #288. 12-16 #306 → #305. 12-17 fx. PR4 착수 12-17, 머지 목표 12-23(수정 2회면 ≤12-27). HUD 줄기는 재캡처 때문에 하루 ≤2건이다.
    - (B)·(C): 12-14 ②(#301 클라이언트 → #212 → #228 → learn 2 → #288 → fx). #299·#306·#305는 카드 게이트대로 2-8 출시 전 main 머지 0이다(4:1). PR4 base는 '② 뒤 main'이고, 빠진 카드를 PR 본문에 적는다. 뒤에 들어오는 카드는 PR4 head 기준으로 diff를 다시 잰다.
    - #212·#228이 밀리면 T도 그 배포일로 밀린다. 그 사실을 T 기록에 적는다.
- 버린 안:
  - #228 스택 PR(1라운드 다수): CI가 없어 run id를 손으로 만들어야 한다.
  - 출시 0일 때 2-5·2-6 레인 노출: Think 0판 위 'Think' 제목이다.
  - 출시 0일 때 #299·#306·#305를 12-15~16에 머지(엔지니어링 1라운드): 세 카드 게이트와 ② 뒤 새 재블라인드 SHA 조건에 걸린다. 엔지니어링이 반론에서 대기로 옮겼다.
  - #212를 12-15로(아트 1라운드): 12-14 금지는 #218 출시 머지에만 걸린다.
- 반대 의견: 아트는 출시 0·대기일 때 PR4를 #299·#306·#305 브랜치 위에 쌓아 재고 대조군도 같은 스택 base로 하자고 했다. PX·게임은 #301 worker를 12-11 20시로 당기자고 했다.

## 2026-12-10 D-1210-08 PR4(#316) 완료 정의와 측정: 관문 수치는 그대로다. 완료는 네 기록(서체 커밋 기계 관문, 글자 기계 선검사, 사람 5초 판독, 사람 점수)이 #316·#229에 남을 때다. 화면 글자는 '그려진 글자'로 재고, 서버 `<main>`은 `check:thin`이 아니라 해시 diff로 잰다. 측정 카드 2장을 연다 (팀 결정 회의 12-10 13회차, 오너 위임 12-08)
- 맥락:
  - #341 board-read는 보드만 잰다. #342 play-bench는 390 프레임만 잰다. 둘 다 HUD 글자·LCP·CLS·서체 로딩은 재지 못한다. `lighthouse.mjs`는 mobile 고정(:125)이고 절대값 판정(:37)이다. main woff2는 50,388B, /play/1-3 font preload는 0이다(엔지니어링).
  - **innerText 검사는 거짓 초록을 낸다(아트 실측).** 데스크톱 판 번호 "1-3"은 `clip:rect(0 0 0 0)`(`spill.css:226-231`)로 숨겼는데도 checkVisibility가 true다. 대비 최저값은 1366 카드 안내 14px 4.13, 900 진행 줄 'Par' 4.56이다.
  - **base가 FAIL로 시작할 곳:** #314 뒤 900 1-8 항아리 수량이 aria로만 남는다(엔지니어링·아트). 390 Retry 뒤에는 '피할 것'이 화면 글자에 없다(게임, 코드 추론).
  - **`check:thin --json`은 같은 단어 수의 문장 변경을 못 잡는다(PX 실측).** 이 변경은 다음 날 check:live 해시가 잡아 T를 다시 시작시킨다.
- 회의: D-1210-07과 같은 5명, 같은 회의.
- 선택:
  - **완료(5/5):** 아래 ①~④가 #316·#229에 기록되면 완료다(PASS든 회의 이관이든). 사람 관문 수치·대조군(PR4 base 같은 회차)은 D-1209-12 그대로다.
    - ① 서체 커밋 기계 관문
    - ② 글자 선검사 head 27/27(base도 기록)
    - ③ 5초 판독
    - ④ 사람 점수
  - **글자 선검사(5/5, 강화):** 9장면 × {목표 수량·피할 것·Par} 칸마다 다음을 본다.
    - 그려진 글자인가(clip·visibility·뷰 밖·가림·말줄임 제외, aria 전용이면 FAIL)
    - 글자 크기 ≥12px
    - 픽셀 대비 ≥4.5(24px 이상은 3.0)
    - 정답표는 레벨 데이터로 만들고 sha256으로 봉인한다. → #355
  - **5초 판독:**
    - 장면(4/5)은 1-8 준비·1-5 Retry 뒤·2-5 Run 결정 틱 × 390·900·1366이다.
    - 배치(PM안, 엔지니어링 동조): 새 reviewer 인스턴스 9개를 라틴 방진으로 짠다. 인스턴스마다 3장면을 보고, 판마다 폭은 하나만 본다. 장면마다 3회 읽힌다.
    - 입력은 PNG만이고, 1회 노출 뒤 3칸에 답한다. 전원 정답이면 PASS다.
    - head를 먼저 보이고, base는 다른 인스턴스로 잰다(기록만).
    - 2-8·#281·#299 대리, #229, fx, #297 참여자는 제외한다.
  - **성능·`<main>`(5/5):**
    - lighthouse는 같은 회차 A/B, /play/1-3 390·1366 3회 중앙값으로 LCP Δ·CLS를 잰다.
    - 준비 뒤 layout-shift, woff2 Δ, preload 수를 잰다.
    - `<main>` 해시 diff는 changed·added·removed 0이어야 한다. Jaccard는 base·head 둘 다 적는다.
    - play-bench 4개는 기록만 한다.
    - 12-14부터 크롬·장문 PR은 `<main>` 해시 diff JSON을 첨부한다. → #356(`<main>` 몫 12-12 20시, 나머지 12-15)
- 버린 안:
  - innerText·텍스트 노드 검사(PM·엔지니어링·PX 1라운드): clip 글자를 통과시킨다. 세 명이 반론에서 바꿨다.
  - `check:thin` 전후 diff만: 위 반례가 있다.
  - chrome-diff 단독 카드(아트 1라운드): 셋째 카드다. 아트가 철회했다.
  - 장면마다 새 인스턴스 27개(PX·아트): 라틴 방진이 1/3 비용으로 같은 오염을 막는다.
- 반대 의견:
  - 게임은 반론에서 '서로 다른 공개 판 9개'로 옮겼다. 해골 판이 2-5뿐이라 피할 것 칸이 2-5에 몰린다는 이유다.
  - PX는 T 뒤 크롬 머지를 changed ≤4로 묶자고 했다(기록만).
  - 엔지니어링은 reviewer 5명을 냈다.
- 실행: 새 카드 #355(아트, 12-15)·#356(엔지니어링·PX). 코멘트 #212·#228·#288·#301·#295·#299·#305·#306·#316.
- 오너 지원 요청(결정 아님): 새 요청 0. main 보호 필수 체크(`ci`·`pr-guard`)와 2-8 블라인드 답은 기존 그대로다. 결제·계정·키·외부 게시·AdSense 재심사·Search Console·www DNS 관련 새 요청은 없다.

## 2026-12-10 D-1210-09 #297 ㉮′ 2회차 범위는 ②만(지금 확정, 18시 #211 확인). ≥3셀 자는 판정에 쓰지 않는다. 판정 기준 그대로 (팀 결정 회의 12-10 15회차, 오너 위임 12-08)
- 맥락: #362 잇기 7안 FAIL. ≥3셀만 세도 1-3 ≤½ 후보 0(최선 0.547, 덧칠÷물 1.95). ②는 cap 그대로면 3:1 2.996, 네 변 비네트면 board-v3 ④ 1.177 FAIL.
- 선택:
  - ②만(5/5). ① 재작성은 측정 정의 변경이다.
  - 18시 #211: 무응답·'물'·'배경 B/C'·'돌/냄비'·'전체 스타일'이면 ② 진행(답 카드가 먼저, '물'은 오너 재결정 요청). '없음'·'배경 A'면 매핑표대로 2회차를 멈춘다.
  - 사양: 대비 ×0.5, cap 고정, 비네트 위 제외 ≤0.15. 기존 render 5파일을 새 값에 적용(새 기준 아님).
  - 일정: 구현 12-12 18시, 캡처 봉인 20시, 채점 12-13 17시 이후(3:2). 예상 '중단'을 채점 전 #297에 등록.
  - #341 상위 3: 건드림 ① 빈 공간(사람 0/3만). 다음 회차 후보: ② 실패 증거, ③ 물 조각.
- 회의: 5명 독립 입장 뒤 반론 1라운드, 입장 변경 11건.
- 버린 안: (가) ≥3셀 재작성(완화). '물' 답이면 ①로 교체(PX 1라운드, 기계 미달이라 곧 중단).
- 반대: 게임·PX는 채점을 09:07 칸에 하자고 했다.
- 오너 지원 요청: #211 답(18시). 새 결제·계정·키·외부 게시 요청 0.
- 실행: #363(ready). 회의록 12-10 스탠드업 스레드.

## 2026-12-10 D-1210-10 #281 관문 준비: 기준·r3 상한 그대로, T1 변경 0, C1 정의는 비설계자 봉인, ②는 기록만. 등록 리허설 12-11 14시·본측정 12-12 12시. tally 카드 #368 (팀 결정 회의 12-10 16회차, 오너 위임 12-08)
- 맥락(저장소 밖): r3 교란 분리 6/10·6/10, 단조 위반 2/45(기준 ≥8/10·0, FAIL). 보강 탐침 35지형 통과 0. 종이① 16/16, ② C1 정의에 따라 상이 16/16 또는 0/16. tally가 같은 key를 OR로 합쳐 'C1 통과 1'.
- 선택:
  - 통과 변형 0이면 D-1210-02대로 r3로 12-12 20시 관문(r 회차 아님).
  - T1 변경 0(3:2, 측정 뒤 교체는 사후 선택). C1 정의·원리 변수는 12-11 24시 부록 A와 함께 비설계자 sha256 봉인(5/5). ②는 두 값 기록만.
  - 등록 3줄 로컬 커밋(push 0) 리허설 12-11 14시, 본측정 12-12 12시(4/5). Notes 초안 12-11 20시, Jaccard 실패선 0.35.
  - #208 줄: `후보 n · 격자 g · M2 m · r k · 종이① a · 종이② b(N/A c) · 종이③ 손표 d · 결정 프레임 경고 e(기록)`, 0은 0.
  - 2-11 α: ① 목표 그대로, 설계 목표로 함정 결과량이 원인 문턱과 ≥15%p 여유. 변형마다 C1 메타 필수(N/A는 통과 아님). 12-11 18시 종이.
  - #367 머지는 필수 아님(5/5).
- 반대: PX·엔지는 C1 규칙 T1 등록을 봉인 조건부로 찬성. 엔지는 카드 대신 #350 후속 PR.
- 오너 지원 요청: 새 요청 0.
- 실행: #368(ready). 회의록 12-10 스탠드업 스레드.

## 2026-12-10 D-1210-11 AdSense 재심사 준비: 조건 ①~⑫ 그대로. '준비 완료' = ①~⑫가 같은 날 참이고 check-live run 기록으로 판정. 권고는 12-21 20시 '가능' 보고 → 버튼 12-22(화), 버튼은 오너 (팀 결정 회의 12-10 17회차, 오너 위임 12-08)
- 맥락(12-10 14:42 KST, 저장소 밖 GET): check:live PASS 66 URL, 빈 alt 0, ⑪ 누락 0/66, ⑫ /play 2회, learn 8/10, lastmod 없음 24(/play·/learn 허브 포함), `PLAY_TEMPLATE_UPDATED` 12-03(#256은 12-09). 예약 run은 12-09만 success, 백업 cron 없음.
- 선택(5/5):
  - 충족 ⑤·⑪·⑨ 중 ADS false. 막힘(창·경로 머지 0) ①·⑫·② P2·③·④. 지금 ② P1(12-12 20시)·⑥·⑩·④ 장치.
  - T=12-14면 7일 12-15~21, 하루 밀리면 하루씩. T 뒤 `<main>` 해시 diff 0(D-1210-08)·URL 증감 기록(D-1209-13)은 재확인. Ads.txt 표시는 보고 항목.
  - #284: 백업 cron·KST 집계 12-12 20시, ⑪⑫ 관문 12-13 20시. mainHash는 #359 재사용.
  - #371: 허브 lastmod 실제 `<main>` 변경일(증명 못 하면 비움), /play/<id> 12-09, 12-12 20시. 빌드일 금지. 2-8 공략 날짜는 출시 뒤 별도 PR.
  - #285 PR 12-11 20시.
- 반대: PX는 날짜를 ⑦⑧ 조건부로 냈다가 철회. 아트 '동의어 금지'는 #212 리뷰 메모로.
- 오너 지원 요청: 12-14 20시 패킷 하나(www DNS, SC 숫자 2, 12-15 URL 검사 6곳, AdSense 버튼·자동 광고 캡처).
- 실행: #371(ready). 회의록 12-10 스탠드업 스레드.

## 2026-12-10 D-1210-12 12-09~10 운영 회고: 새 규칙 0, 기존 규칙 보강·검사화. 보류 = 비draft+`blocked` 하나, 작성 측 라벨 금지는 pr-guard 표식 검사로(창 뒤 머지), check-live 백업 cron 00:23 KST, 하네스는 복사만 (팀 결정 회의 12-10 18회차, 오너 위임 12-08)
- 맥락: 작성 측 `team-2review` 부착 5건(#320·#329·#331·#335·#373), 보류 무시 머지·해제 #308·#315(SHIFT 4장 '두 번째면 검사로'). pr-guard는 라벨 이름만 보고 PR 코드로 판정한다. check-live 12-10 KST 0회, 지연 최대 +13h22m > 백업 여유 12h37m. 하네스 1.1G가 /private/tmp.
- 선택(5/5, 하네스 담당 4:1·색인 위치 4:1):
  - #375: work.md·implementer.md 라벨 금지, review.md 쿼리 `-label:blocked`·규칙절 '8단계 외'(D-1126-01), ops.md 예약 run 수.
  - #376: ①② 표식+head SHA 없으면 빨강, `blocked` 빨강, base checkout. 머지 12-13 18시 뒤.
  - #377: 백업 `23 15`, 12-11 머지.
  - #378 도구 정리·#321·#322 1부는 창 뒤. 창 중 scripts 동결.
  - #361 순서 관문(시작 칸 전 세션 0)·끝 칸 12-13 09시. 하네스는 운영 리드 `cp -c` 복사·DV-1 대조, #360은 12-13 18시 뒤 닫음.
- 버린 안: 3번째 cron(PX 철회), 리뷰 '직접 수정 금지' 통일(오너 결정과 충돌, 아트 철회), 하네스 이동(증명 단절).
- 반대: 아트는 cron 기록만(4:1), 게임은 하네스 복사 DV-1, PM은 색인을 기존 문서에.
- 회의록: #sandlab 12-10 스탠드업 스레드.

## 2026-12-10 D-1210-13 보류 표시 두 저장소 통일 = draft + `⏸`(허브 정본 D-1210-10) · 판정은 PR의 마지막 표식 · PR에 `blocked` 0 · SHIFT 1장 공통 한 줄 (허브 회의 40 공동, D-1210-12 (b) 대체)
- 맥락: 허브 D-1210-09(draft)와 D-1210-12 (b)(비draft+`blocked`)가 엇갈려 머리말 '1~9장 같음'이 깨짐. main 보호 404·필수 체크 0 → 서버가 막는 건 draft뿐. 카드 #311은 보류 중 내내 `ready`라 카드 조건만으론 #315를 못 막음. 세부: #sandlab·#minigame-hub 12-10 스탠드업 스레드 회의 40.
- 선택:
  1. 통일안 A(3:2, PM·GD·엔지): 보류 = draft + `⏸ 보류 ~MM-DD HH:MM · 해제 <주체>`, 풀 때 그 주체만 `▶ 해제` 뒤 ready. draft는 '작업 중'과 보류를 함께 지고, 둘은 표식으로 가른다.
  2. 판정(5/5): PR 코멘트의 마지막 `⏸`/`▶` 표식. 마지막이 `⏸`인 draft는 이어받지 않고 ready로 바꾸지 않는다(3:2). 이어받기는 연결 카드 `ready`인 draft만.
  3. `blocked`는 카드 라벨만. 리뷰 루틴 자작 PR 결정 요청도 draft + `⏸ · 해제 오너` + 카드 `blocked`.
  4. SHIFT 1장 공통 한 줄(338B, 허브와 글자 같음). 필독 28,136B.
  5. #375: 보류=`blocked`·`-label:blocked`·이어받기 blocked 제외 3항은 이 PR이 대신한다(나머지 범위 그대로). #376: `blocked` 빨강 항목 삭제(①② 표식·base checkout 그대로, 머지 12-13 18시 뒤 그대로).
  6. 순서: draft 보류 #315·#365에 `⏸`(#315 `blocked` 제거) → 이 PR 머지(허브 정본 뒤, 같은 날) → #314·#278·#262·#245·#244·#218은 `⏸` → `ready --undo` → `blocked` 제거. 카드 #186 `ready`+`review` 정리. 라벨·draft는 메인 매시 점검만.
- 버린 안: B 유지(허브 draft 3건 ready 전환 = 조기 머지 위험), 이중 표시.
- 반대 의견: 아트·PX — PR 라벨이 화면·쿼리에서 보인다. GD·엔지 — 보류 draft도 커밋은 허용.

## 2026-11-30 D-1130-01 S1 보드 시안 반복 중단, slice 바로 시작 (오너, 메인 세션 경유 — #104 코멘트 11-30)
- 맥락: 보드 시안 관문 1이 4라운드 연속 미달(6.0→6.5→6.7→5.8). 셀이 약 2px라 질감이 캡처에서 안 보이는 게 근본 원인(#147·PR #150).
- 선택: 보드 = 현 크롬 + 목표 셀 영역(#140). 남은 slice = 구현 지도 ② 재료 명암·HUD(#151), ③ 클리어 순간(#152). 이후 12-01 /play UI v3 전면 개편(#159 → #161~#164)도 같은 원칙(보드 셀 렌더 불변).
- 버린 안: 시안 r5 반복(같은 원인으로 미달 반복 예상). open.json 밖에서 난 결정이라 계획 루틴이 기록만 옮겼다(12-02 PR #178이 머지되지 못해 12-03에 다시 옮김).
- **D-1202-02로 대체됨**(12-02 팀 결정 회의: 보드 '안쪽' 렌더 개편).
## 2026-12-03 D-1202-01 데일리 D2 방향 = 기본안 1 자동 진행(defaulted, 기한 경과)
- 맥락: 데일리 D2 관문 1 r1·r2 미달(r2 B2 7.4·B3 6.2, #141·PR #144). 마감 12-02 13:30까지 스레드(ts 1796157579.192569)에 형식 맞는 답(`D-1202-01: <번호>`)이 없었다. 되돌릴 수 있고 high-risk가 아니라 SHIFT 8장대로 기본안을 진행한다.
- 선택: 1 — B2 미니 병 방향으로 slice, '오늘 층 ≥ 지난 층 2배 두께'를 수치 수락 기준으로 고정. **실행은 /play 1-1~1-3 오너 10분 승인 뒤**(확산 금지 규칙) — 그 전에는 카드를 만들지 않는다.
- 버린 안: 2 층 순서만(오늘 층 강조 없음 — 관문 미달 원인 그대로), 3 현 화면 + '왜 별' 한 줄(가장 작지만 D2 목표 미충족). 오너가 나중에 2·3으로 답하면 slice 카드 착수 전이라 비용 없이 바꾼다.

## 2026-12-09 PR 가드 체크 정리: 취소됨·건너뜀·⚠️ 댓글 0 (오너 지시 "PR 경고 제거", 판정 그대로)
- 맥락: `gh pr create --label review`가 opened+labeled를 동시에 보내 job 단위 `cancel-in-progress: true`가 앞 high-risk를 취소했고, overlap은 라벨 이벤트에서 `if:`로 건너뛰어 회색 체크가 남았다. overlap 겹침은 ⚠️ 코멘트였다. 리뷰 루틴 머지 조건 "겹침 없음"은 이제 `pr-guard.mjs overlap <p>` 출력(=체크 요약)으로 확인한다(review.md 6번).
- 선택: pr-guard는 workflow 단위 concurrency·`cancel-in-progress: false`(차례로 돌고 마지막 실행이 최신 판정). overlap은 `pr-guard-overlap.yml`로 분리(파일이 바뀌는 이벤트만 트리거), 겹침은 체크 요약에 정보로 적고 예전 봇 경고 코멘트는 지운다. 가드 워크플로 경로 규칙을 `pr-guard*`·`render-guard*`로 넓혀 새 파일도 high-risk. 샌드랩은 render-guard도 같은 방식(render-guard-sync.yml 분리, 판정 로직·blind-freeze·PREVIEW_LOCK 그대로). 체크 이름은 그대로.
- 버린 안: job `if:`로 라벨 거르기(건너뜀이 남는다), 무관 이벤트를 성공으로 끝내기(최신 판정이 아닌 초록이 남을 수 있다), concurrency 제거(늦게 끝난 옛 판정이 최신을 덮을 수 있다).
- 운영: 동결 표식 재판정 수동 실행은 머지 뒤 `Actions > render-guard-sync > Run workflow`(`gh workflow run render-guard-sync.yml`). `.github/blind-freeze` 주석의 옛 위치("render-guard.yml render-sync")는 동결 파일이라 2-8 측정 창이 끝난 뒤 고친다.

## 2026-12-10 D-1210-14 #297 2회차 채점 사전 등록: cap 1.075 수용(기준 회피 아님), ② 차 0 미충족 확정 → 결과 상한 '보류', brownPx 기록만, 예상 '중단' (팀 결정 회의 12-10 19회차, 오너 위임 12-08)
- 맥락: 썸네일 상자 8.1~23.4는 라이브 6장 범위(D-1204-06), 라이브 2-3 23.43. 1.07 23.46(12px), 1.075 23.11, 1.08 2-2 8.03. 재생성 출력 미보관. 해골 차·brownPx +2.1%p 원인은 층 색조 ×0.5(15회차 프로토엔 없음), 신규 갈색 36,922px 전부 색상 조건.
- 선택:
  - ① 수용(5/5): 카드 사전 허가, 상자 목적 유지. 조건 = 원값 [8.1, 23.4], 캡처·썸네일 cap 동일, 재생성 2회 바이트 동일·보관(전엔 '측정 대기'), 머지 PR 재측정. 상수 재조정 금지.
  - ② 카드 미충족 확정(5/5). 효과 보류(4:1): 통과·3회차 선언 불가, 해소는 같은 도구 차 0 실측뿐. 별도 재채점 회차 없음. overlay 분기 정적 증명, 다르면 중단.
  - ③ 기록만(5/5), 판정 사람 0/3. 코드북 봉인, 코더 불일치=오독, '막힘'은 별도 기록. 결측은 중립 질문 뒤 예비(3:2).
  - 채점 진행(5/5). 3명+예비 2, (2-8 대리∪#303∪D-1210-08) jq 0, 생성>sealedAt, 무작위 ID·키 분리, 서술 잠금 뒤 축 공개, 앵커 미고정·예비 소진=보류.
  - 예상 '중단': 평균 ≈5.0~5.2, Δ +0.3~+0.5.
- 반대: PM은 ② 미충족이 3회차도 닫는다고 봤다. 결측은 아트 '미통과', 게임 '오독'.
- 실행: #380(ready, 12-13 12시). 회의록 12-10 스탠드업 스레드.

## 2026-12-10 D-1210-15 #297 2회차 미결 3건: 앵커 7~9는 별도 종합 1~10에, 4축 정의 그대로·지시문은 단계 카드로 재봉인, 780px은 640×960 정정 (팀 결정 회의 12-10 20회차, 오너 위임 12-08)
- 맥락: 앵커 데이터는 #229 1~10 종합뿐(9/9/9·8/8/9, 8.7·9.0), 4축·판독 축 0건. 지시문 :1 '그대로 전달' 한 블록에 :14·:21·:26이 있어 1단계 전 노출. 캡처는 보드 clip 640×960(score-set :65~66, 1회차와 같음).
- 선택:
  - ① 3단계 4축 뒤 '종합 1~10'(8장 모두). 앵커 종합 7~9 밖 → 예비, 소진 → 보류(5/5). 앵커 4축·샌드랩 종합은 기록만.
  - ② 정의 문구 그대로(5/5). 단계 카드+진행자 카드로 분리(4:1), 앵커 서술은 코더·결측에서 제외, 코드북 불변.
  - ③ 정정만, 재캡처 0(5/5).
  - 재봉인 `render-r2-prereg-amend1/`, 12-12 20시(4:1), 12-13 12시 넘기면 보류.
- 버린 안: (A) 4축 평균(N/A 축 강제), (B) 판독 축(데이터 0·10점 위험), '실패 이유' 정의 교체(사실상 완화, 철회).
- 반대: PX 진행자 한 줄로 충분·12-11 24시. 게임 앵커도 코딩 후 집계 제외.
- 실행: #383(ready). 회의록 12-10 스탠드업 스레드.

## 2026-12-10 D-1210-17 #297 2회차 뒤 보드 렌더: 기본 동결. '차 0 실측' 단독 해제는 문언상 불가. 결과별 행동 표를 채점 전 등록, 동결 중엔 ② 실패 증거 재진입 문서만 (팀 결정 회의 12-10 21회차, 오너 위임 12-08)
- 맥락: 봉인 빌드는 반복해도 바이트 동일(잡음 0). 지표 |L*표식−L*바깥 고리|(`metrics.ts:237`)라 표식만 되돌려도 고리 배경이 v2r2면 차가 남는다. 차 0 = 사양 변경·재캡처 = D-1210-14가 닫은 재채점. 1회차 4.9·예상 5.0~5.2, 시안 비수렴(D-1130-01).
- 선택:
  - 동결(5/5). B 단독 0(5/5, 게임 '마스크 조건' 철회). 3회차는 D-1209-09 문언·차 0 선행 그대로.
  - 표(5/5, 전문 #297 댓글 sha256 `7394992e…02a2`, createdAt 12-10T13:51Z): 중단 → #365 머지 0으로 닫고 브랜치 태그 보존, read 원문은 #341 ① 증거 / 보류-점수형① → 해소 경로 0, '개선 증거·절차상 보류' 기록 / 점수형②(3회차형) → 선언 0, 회의 안건만 / 절차형 열람 전 → 같은 세트 1회 재실시는 회의가 결정 / 열람 후(예비 소진) → 재실시 0.
  - 재개 트리거: 대리 코딩 R1 오독 또는 실패 화면 판독 N ≥2/3인 판 2개 → 새 안건(3회차 아님).
  - ② 재진입 문서(4/5): ΔL*out ≥15, board-read 그대로, 코드 0, 상정 fx 뒤.
- 반대: 게임은 문서를 트리거 발동 뒤에 쓰자고 했다.
- 실행: #386·#388(ready), #297 댓글. 회의록 #sandlab 12-10 스탠드업 스레드.
- 오너 지원 요청: 새 요청 0.

## 2026-12-10 D-1210-18 사고의 깊이: 관문 수치·대리 n 변경 0. 기록 지표 승격 규칙을 데이터 전(12-11 24시)에 판 단위로 봉인하고, C1 사전 봉인을 2-11 이후 전 후보로 넓힌다. 새 기계 지표는 함정 적중률 1개 (팀 결정 회의 12-10 21회차, 오너 위임 12-08)
- 맥락: n=3 '첫 시도 ≤1/3'은 67% 판도 26% 통과(D-1210-06). 같은 판 대리 3명은 독립 표본 아님. C1 정의에 따라 원인 상이 16/16↔0/16(#281). 첫 수 클러스터 칸은 사람이 채움(`record.ts:4`).
- 선택:
  - 일치표(4/5): 판 단위, 승격 = 대리 결과 판 ≥4·모순 0·'기계 통과인데 첫 시도 ≥2/3 클리어' 0, 강화만. 열에 실패 화면 판독 Y/N(손표). 측정 중인 판은 12-13 10시 봉인 뒤 숫자만, 판정 불변. v0 12-15 20시.
  - C1·원리 변수 비설계자 사전 봉인을 모든 후보로(5/5, 코드 0).
  - 함정 적중률(5/5): 대리 첫 수 ∈ C1·함정 클러스터를 M5 규칙으로 분류, `scripts/level-gate`만, 기록만, 착수 12-13 18시 뒤·PR 12-16 20시.
  - 미룸: 1타일 회복률(3:2), 라이브 mid 깊이 줄(4:1, n≥30 몇 주), 첫 프레임 비접촉 쌍 경고(4:1).
  - 새 카드 3장·엔지 코드 PR 1(3:2, 아트·엔지는 ≤2장).
- 반대: 엔지 세션 일치 ≥10/12 병기, 게임 봉인 12-12 20시, PX 라이브 줄 지금, 아트 경고 확장.
- 실행: #387(ready). 회의록 위와 같음.
- 오너 지원 요청: 새 요청 0.

## 2026-12-11 D-1211-01 2-8 대리 창 실행 공백: 12-11 10:00 세 세션 동시·창 시작 칸 09:30까지·`{BOARDS}`=2-5, 2-6, 2-8·DV-1 재현은 전환 관문. #387 (a) 수용, (b) 사후 모순 소거만 강화 정정 부록 (팀 결정 회의 12-11 22회차, 오너 위임 12-08)
- 맥락: RUN-SHEET 시작·대리·`{BOARDS}`가 22시 마감 뒤에도 빈칸(#361). 하네스 복사·대조를 한 세션이 함(#360). #387 RULE은 결정문에 없던 '모순'·'사후'를 채움.
- 선택:
  - 시각(4:1): DV-1 재현 08~09시 → 창 시작 칸 ≤09:30(운영 리드 1~3·경로, DS-1 crop) → p1~p3 10:00.
  - 대리 A/B/C = 운영 리드가 띄운 새 세션, 채운 brief-v1만, 설계자·오너 답 아는 세션·2-9 대리·확인자 제외(5/5). `{BOARDS}` 12-04 선례(5/5).
  - 미끄럼: 기동=창 댓글+30분, 12-11 컷 17:30, 19:30~01:00 0(4:1), 다음 칸 12-12 08:30 창 칸 재실행·09:00, 마지막 기동(-r2 포함, 새 대리) 12-12 18:00, 23:59 n<3 그대로 봉인. 창 중 blind prep `--port`≥4900.
  - DV-1 재현 못 하면 전환 금지, 12-13 09시 뒤(3:2).
  - (a) 수용(5/5). (b) 사후 값 판 수 제외는 수용, 사후 모순 소거는 불수용(5/5): 정정 부록 '사후 값이 모순이면 모순으로 센다, 사전 봉인 값으로 다시 내면 대체'. 원본 불변, 별도 폴더·sha·444, 작성 PM(비설계자·RULE 작성 아님), createdAt < 창 시작 댓글, 늦으면 2-8 행엔 원본만.
- 반대: PX 10:30 시작, PM 야간 금지 불요, 아트·PX 창 중 사본 매니페스트 대조, 게임·아트 부록 문구는 '그 열 승격 보류'.
- 실행: #361·#387 코멘트, RUN-SHEET. 회의록 12-10 스탠드업 스레드.
- 오너 지원 요청: 새 요청 0.

## 2026-12-11 D-1211-02 S1 렌더 동결 뒤: 경로 해제는 PREVIEW_LOCK=0 한 줄(#392)을 #218·①②③ 뒤(대기면 12-14 보고 뒤), 12-15~21 경로 머지는 `<main>` 해시 0만, 브랜치 0개 카드는 DV-1 두 세션 (팀 결정 회의 12-11 23회차, 오너 위임 12-08)
- 맥락: ② 카드 브랜치 0(#212·#228·#301 클라·#295·#299·#305·#306). 경로 차단은 LOCK=SHA 하나(`pr-guard.mjs:209·281`), #218 예외 검사는 LOCK=SHA일 때만(:284-292). 오너 '머지 언제'(12-11 00:34).
- 선택:
  - 해제(5/5): 엔지 작성·2중 리뷰, 봉인 칸 오너 답 기록 뒤. (A) #218→①②③→#392→#301 클라(4:1). RENDER_FREEZE 0, 동결은 render-card를 fx에만.
  - 7일 창(5/5): 12-15~21 경로 머지는 #356 changed 0, 아니면 12-22 뒤(D-1209-12 첨부→조건, 강화).
  - 인력(5/5): DV-1 A #301 worker→클라→fx, B #212→#228, DS-1 #229 P1 12-11 19:30~(백업 PM 12-12 18~20시).
  - (A) 12-14 #212→#228→#245→#244→#315→T run, 12-15 #299→#288, 12-16 #306→#305, 12-17 fx→PR4 착수, 12-18 #278. (B)(C) 12-14 09시 #392→②, #315는 12-22 뒤.
  - #337 12-13 18시 뒤 닫기, #378 png.ts ≤12-16 20시, 첫 프레임 경고 0.
- 반대: 게임 #301 클라 18시 뒤, 엔지 #315·#278 12-15, PM (B)(C) #315 출시 뒤.
- 실행: #392(ready), 카드 코멘트 8. 회의록 12-10 스탠드업 스레드.
- 오너 지원 요청: 새 요청 0.

## 2026-12-11 D-1211-03 S3 레벨 큐: 버퍼 N=λL/y는 오너 대기 판을 빼고 센다. 지금 셀 수 있는 판은 #281 1판(3.5일 치)이고 필요는 9일 치(≥3판)다. 2-9 재기반은 (A)만, 출시 머지 head에 2-9 tip 0 (팀 결정 회의 12-11 24회차, 오너 위임 12-08)
- 맥락: 마지막 출시 2-7(12-02). 2-9(#262) 기계 관문 PASS·대리 0·오너 몫(D-1209-10). #281 정식 관문 12-12 20시. 2-11 종이 α 0/2. 측정 빌드(1a8c00b)에 2-9 커밋 12개.
- 선택:
  - 식(5/5): λ=2/7, L=9 → y=1 2.6, y≈0.5 ≈5(#208 줄로 갱신). 매일 1(9~18판·대리 주 21)은 미달·사유로만 보고.
  - (A) 2-9: 12-13 18시~12-14 12시 DV-1 `rebase --onto main`, 2-9 커밋 3개만, 등록부 재생성·재관문. (B)(C): draft, 재기반 0(4:1).
  - (A) 출시 머지 전: d79d0be 비조상, 비레벨 blob = 측정 빌드(5/5, 강화).
  - 생산 방식 회의(5/5): (B)(C) 12-14 발동, (A) 12-20 판정.
  - #208 줄에 오너 대기 일수·대리 세션 칸(4/5).
- 반대: 게임 (B)(C) 재기반, 아트 상수표 카드.
- 실행: #262·#289·#208 코멘트, 회의록 12-10 스탠드업 스레드.
- 오너 지원 요청: 새 요청 0.

## 2026-12-11 D-1211-04 2-11 C1 사전 봉인: QA-1(새 세션), 변형마다 첫 `causes --variants` 전, α 재설계 12-11 17:00 KST, 공개는 sha256·c1def만 (팀 결정 회의 12-11 24회차, 오너 위임 12-08)
- 맥락: 종이①②가 `c1` 메타를 읽는 측정이다(`gate.mts:153-177`). 12-10 α 2개는 사후.
- 선택:
  - 마감(5/5): α 17:00, β·γ·예비 각 첫 실행 전·늦어도 23:59. 늦으면 실행 미룸, 이미 돌면 사후(교체 0).
  - 담당(5/5): QA-1, 백업 PM. 제외 PL-1·2-11 작성·실행·knower·대리·확인자·종이③ 판독(DS-1, 4/5). #281 봉인과 겸임 가능(폴더·댓글 분리).
  - 절차: 저장소 밖 c1def.json·VARS·TRAPS·seal.json·SHA256SUMS, 444 → #208 새 댓글 c1def·sha256만.
  - 검증 카드 #395(5/5).
- 반대: 0. 오너 지원 요청: 새 요청 0.

## 2026-12-11 D-1211-05 2-8 대리 기동 구성: 대리는 Agent가 아닌 별도 `claude -p`(빈 cwd·`--restricted`·Bash는 자기 `{PLAY} {PORT}`만·Read는 자기 SESS png만·MCP 0), 09:07~09:25 탐침 통과 전 기동 0, 세션 끝마다 도구·경로 감사. #186 제목 변경은 창 봉인 뒤 (팀 결정 회의 12-11 25회차, 오너 위임 12-08)
- 맥락: #186 제목에 장치명 포함('2-8'과 함께). 같은 연결이 PR #218 제목·DECISIONS 17줄에도 있다. brief-v1 금지는 지시문뿐이고 기동 방식(cwd·도구·MCP)은 RUN-SHEET·D-1211-01에 없다. Agent로 띄우면 MCP·WebFetch·전역 지시문이 상속되고, git 루트 cwd면 SessionStart 훅이 progress·DECISIONS를 넣는다. record.json(타일·틱·노트)이 PNG와 같은 폴더, 세 SESS가 같은 부모다.
- 선택:
  - (c) 4/4, (b) 단독 부족 4/4. (a)는 renamed 이벤트에 옛 제목이 남고 표면 1개만 닫음 → 12-13 판정 봉인 뒤 #218·DECISIONS와 묶어 별도 안건(4/4).
  - 기동(4/4): 저장소·B·~/Desktop 밖 빈 cwd, `--restricted --tools "Bash,Read" --strict-mcp-config --permission-mode dontAsk --model <고정>`, allowedTools `Bash(<PLAY> <PORT> *)`·`Read($R/sessions/<SESS>/*.png)`, 로그(stream-json)는 대리 밖. `--bare`·`--settings` 0.
  - 탐침(4/4): 운영 리드, 별도 새 세션(이후 대리 0), 포트 ≥4900, 2-8·2-9 아닌 판. init tools Bash·Read만·MCP 0·훅 주입 0, gh·git log·DECISIONS·record.json·형제 SESS·다른 포트·WebFetch 전부 거부, open·png Read 성공, 4890 LISTEN 0. 결과는 창 시작 댓글에.
  - 실패: 고쳐 재탐침, 미끄럼(+30분·17:30 컷). 제한 없는 기동 0(4/4).
  - 감사: 세션 끝마다 stream-json 도구명·경로만(3:1), DV-1·백업 운영 리드(2:1:1). 위반 1건이면 기계 사유 무효 → -r2 새 대리(12-12 18:00).
  - DS-1 crop은 main clone에서.
- 반대: 엔지 감사 시점 창 끝. 잔여: 전역 CLAUDE.md(판 내용 0).
- 오너 지원 요청: 새 요청 0.

## 2026-12-12 D-1212-01 성장 정체 진단: 1순위 유통 0, 2순위 판 하나의 절차가 제품 경로 동결. 동결 분리·운영 다이어트·런칭 준비를 권고 (오너 지시 진단, 패널 5명 + 반론 1회)
- 맥락: 사람 방문 일 ~8(D1, 3주 평평), 외부 유입 주 22, 7일 클리어 0. 외부 게시 평생 2건. 12-03~ 커밋 중 제품 20%, 도구 +10.3k줄 vs src +1.9k줄. DECISIONS 10일 +365KB(56%가 판 하나). 2-2~2-7은 W1 20★ 잠금 뒤라 클리어 0.
- 선택(권고, 리뷰에서 채택):
  - 판 하나는 플래그·고정 SHA preview로 분리, 경로 동결 해제, 완성 draft 출시.
  - 관문 기준(솔버·mid 수치·대리 3조건·오너 판정) 유지. 12-03 뒤 추가분은 보정 전 INFO. 새 관문은 하나 빼야 추가.
  - 회의 하루 1회, 결정 ≤1KB·주 ≤5건, 도구 PR 2주 0.
  - AdSense 조건 ①②④ 삭제, 12-22 버튼 유지.
  - OG·클립 → 2주차 런칭(오너 게시). 북극성 = 팀 기기 제외 주간 외부 유입 고유 기기.
- 버린 안: 관문 수치 하향(오너 지시 위반), 블라인드 폐지(오너 몫), AdSense 12-16(3차 반려 위험).
- 오너 지원 요청: 동결 분리 동의·주 1회 배치 블라인드, 런칭 게시, Search Console 숫자, 12-22 버튼.

## 2026-12-12 D-1212-02 경로 동결 해제: #392는 PREVIEW_LOCK=1, 2-8은 주 1회 배치에서 출시 후보 SHA로 다시 잰다 (결정 회의 26회차, 오너 위임 12-08)
- 맥락: 경로 머지 12-09 뒤 0. 1a8c00b 대리 n=0(재부팅에 /tmp 하네스 소실), 오너 답 0.
- 선택((a) 5/5, 기준 불변):
  - n=0은 미측정(FAIL 아님). 1a8c00b 측정 종료.
  - LOCK=1(3:1:1): blind-paths 꺼짐, preview 덮어쓰기 0.
  - 12-13 봉인 뒤 #392→#407, 12-14 #245→#244→#315→#314→#413·#414(초록·리뷰만). 나머지 D-1211-02.
  - 배치: #278 뒤 후보, 오너 12-19~21, 출시 12-22부터, 잠금 ≤72h.
  - 측정 자산은 .qa-baselines/<판>-<sha7>/에서만 생성·실행.
- 버린 안: (b) 플래그(누출·SHA 불일치), (c) 유지, learn 즉시(주 2편 초과).
- 반대: PM LOCK=0, 성장 브랜치 잠금·배치 12-22 뒤, 엔지·성장 48h.
- 실행: #418·#419. 오너 지원 요청: 1a8c00b 플레이 보류, 주 1회 20분 슬롯.

## 2026-12-13 D-1213-01 Show HN 12-22 창: 2-8 배치는 15:00 컷까지, 컷~12-23 12시 동결 (회의 27회차·위임 12-08)
- 맥락: 잠금(≤72h)이 HN과 겹침. 잠금 중 세 경로 핫픽스=출시 검사 실패(pr-guard :294). 머지마다 배포.
- 선택:
  - (5/5) LOCK=SHA 12-19 09~15시, #218 12-22 09시~, 15:00 main LOCK=1. 미완·무응답·잠금 중 핫픽스면 선리뷰 LOCK=1, 2-8은 다음 배치. 기준 불변.
  - (3:2) 15:00~12-23 12시 revert·단일 원인 핫픽스·문서만. CF 롤백 뒤 revert 전 머지 0. '12-22 뒤' 대기열은 그 뒤.
  - (4:1) 12-14 #423→#421→#422 먼저, #315 맨 끝. #423 놓치면 첫 장면만, main-diff 0이면 12-15~18.
  - 블라인드: 미출시 판 답 0, 풀이는 공략 링크.
- 버린 안: 배치 12-24 뒤(대비일 12-26 잠김)·잠금 예외 라벨.
- 반대: 아트·성장 동결 12-24 23시, 게임 #315 먼저.
- 실행: #425·#426·#427. 오너: 슬롯 ≤12-21 12시·12-22 버튼·P0 CF 롤백·사전 확인 2회.

## 2026-12-13 D-1213-02 먼저 공개: 레벨은 기계 관문 뒤 공개, 블라인드는 공개 뒤 (오너 답 21:30, 총괄 전달)
- 맥락: 2-7(12-02) 뒤 공개 0. 오너: 자동 검사 통과면 먼저 공개, 주 2판.
- 선택: 공개 조건 = spill:verify·level-gate·CI 초록 + 리뷰(D-1208-03·D-1211-03 대체). 2-8 배치·12-22 컷 폐기, LOCK=1 유지. #218 12-14 09:17(달력 맨 앞) → #262 base main·첫 CI 뒤 12-14~15. 블라인드는 오너가 공개된 주 안(12-16~20) 직접 플레이.
- 유지: 관문 기준·2중 리뷰·동결 창·게시 승인.
- 실행: #418·#419.

## 2026-12-14 D-1214-01 주 2판: 2-10 12-21·2-11 12-23~24, 레벨 PR은 머지 날 열기, 공개 조건 = 기계 그대로 + ② 고정 7항목 (회의 28회차·위임 12-08)
- 맥락: 2-8 12일 중 대기·봉인 ~9.5일(이제 공개 뒤). 기계 판당 ~1h. 병목 = 설계 공급(2-11 0판)·노트 누설(② 2/2).
- 선택:
  - (5/5) 레벨 PR 하나씩, 머지 날 09시 열기(겹침은 draft 포함). 관문·사전 ①②는 브랜치. D-1211-02 7일 창 밖. 12-22 0시~12-23 12시 0.
  - (5/5) 2-10 #281 r3 12-21. 2-11 α∥β 종이 12-17 20시(미달=예비), 12-23 12시~24, 컷 12-26 12시. 거울안 12-28 주 뒤.
  - (5/5) CI·`level:gate --as mid` + ①② #438. 새 검사 0, 727effb 바닥, C1 기록만.
  - (4:1) rule을 문 안으로(#441, 12-14 17시 전 또는 12-23 12시 뒤).
  - 블라인드 미달: 삭제·intro 0, 문구 48h, revert P0.
- 반대: PM #441 보류.
- 실행: #439·#440. 오너 지원 요청: 2-10·2-11 블라인드 시점.

## 2026-12-16 D-1216-02 2-11은 W2 11번째(id 2-11)·WORLD_SIZE 10 그대로, #458은 안 B(Retry 직후 유지 문장 우선) (회의 29회차·위임 12-08)
- 맥락: 2-10(#439)으로 W2 10판 = WORLD_SIZE, soon 0. intro 17판 Retry L2는 3폭 모두 힌트(captures-299), 7일 첫 클리어는 intro뿐.
- 선택:
  - (4/4) 2-11 = W2 11번째. 3-1 기각: id는 저장 키, 월드 첫 칸 맛보기(catalog.ts:67)로 mid 판이 늘 열림.
  - (4/4) WORLD_SIZE 10·galleryModel 0줄, soon 0, W3 칸 0.
  - 등록 14파일(새 3), ui-next는 play.test.tsx만, learn 'set of ten'은 수 없는 표현. 12-19 20시 브랜치 그대로.
  - (4/4) #458 B: plate.ts:72 토스트>유지>힌트>동사, 360 그대로, 4파일. 수락 1-3×4폭 e2e + plate.test intro 17판(2:2, 진행자). `<main>` 0이면 ≤12-20, 아니면 12-28 뒤.
- 반대: PM r1 A·엔지 r1 3-1(r2 철회), PM·아트 17판 루프 중복.
- 실행: #440 범위, #458 ready.

## 2026-12-17 D-1216-01 #297 2회차 채점 미실시 = 기본안 1 자동 진행(defaulted, 기한 경과)
- 맥락: 마감 12-16 20:00 KST까지 스레드에 형식 맞는 답(`D-1216-01: <번호>`)이 없었다. 되돌릴 수 있고 high-risk가 아니라 SHIFT 8장대로 기본안을 진행한다.
- 선택: 1 — '보류-절차형(점수 열람 전)'으로 기록, 재실시 0, 렌더 동결, #365는 머지 없이 닫기(`card/363-render-r2`는 태그로 보존). 실행 카드 #386.
- 버린 안: 2 로컬 세션 1회 실시(봉인 세트가 오너 로컬뿐), 3 회의로 미룸. 오너가 나중에 2·3으로 답하면 그 답을 따른다(태그로 되살림).

## 2026-12-17 D-1217-01 #212 레인: 레슨 2판 차례 해금 뒤 W2 mid 전부 열림·표시 3칸. 리텐션 1순위 = 레벨 결과→오늘 데일리 줄, AdSense ⑥·⑩ 병행 (회의 30회차·위임 12-17)
- 맥락: 7일 첫 클리어 1-1~1-4뿐(W1 5판 0/6). 클리어 28 vs 데일리 조회 6·D1 5%. /play lastmod 12-02 vs `<main>` 12-14, docs/adsense 1파일.
- 선택:
  - (5/5) 2-5 열림→2-6→2판 뒤. 열림 W2 tier≥mid 전부(2:3, 진행자), 표시 [2-5,2-6,2-8](4:1). Think path·Think 배지만·NEW 끝 1판·W2 잠김만(4:1). via 띠. 12-24~25 20시.
  - (5/5) #463 결과 보조 줄 ≤12-19 20시, `<main>` 0. #464 홈 Continue(3:2) 12-23 12시~24.
  - (5/5) ⑥ #371 ≤12-19 20시, 레벨 PR도 /play 날짜. ⑩ #285 ≤12-20. ⑫는 2-10 머지.
- 반대: PM·엔지 열림 2-8만, GD 셋째 칸 최신 mid, 엔지 레인 늘·2순위 0, PX 2순위 #212.
- 실행: #212 ready, #463·#464, #371·#285.

## 2026-12-18 D-1218-01 AdSense ⑦: 울타리 안 레벨 공개는 T 밖, 6곳 크롤 > max(T, URL별 변경일). ⑥ 유지·⑪⑫⑥ 12-21 문서 스윕 (회의 31회차·위임 12-17)
- 맥락: T=12-17. 주 2판이면 공개마다 T 이동 → ⑦ 상시 거짓. ⑦ 0/6·⑧ 49<58.
- 선택:
  - (5/5) T=`<main>` 바뀐 URL ≥5·URL 증감 배포일. 레벨 공개(생김 새 판 화면·공략 2, 바뀜 ⊆ /play·앞 판 화면·공략, 없어짐 0, 주 ≤2)는 빼고 PR·다음 run 2회 판정(집합 2:3·진행자).
  - (5/5) ⑦=6곳 크롤 > max(T, URL별 변경일), 같은 날 불인정. 새 URL은 ⑧ 분모.
  - (5/5) ⑥=해시 변경(이웃 링크 포함), updated는 본문만.
  - (5/5) #284 예외 0. 12-21 GET 스윕 → 12-22 run 해시로 확정. 매일 20시 판정(3:2), 버튼 권고=모두 참 첫 보고 다음 날.
  - (5/5) #473 ④는 머지 조건.
- 반대: PX·아트 주 1회, GD·아트·엔지 뒤 판 공략 포함.
- 버린 안: 2-10 연기·⑦ URL별만.
- 실행: #489~#493.
