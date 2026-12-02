# 오너 10분 플레이 패킷: /play 1-1~1-3 (카드 #177, 2026-12-02)

> 오너 결정(12-02, 추천안)은 두 단계다. 먼저 ③ 이 패킷으로 1-1~1-3을 10분 동안 직접 해 보고 확인한다. 그다음 ① 생성 일러스트·텍스처를 한 벌 만든다(키는 오너가 직접 넣는다).
> 기준은 라이브 sandlab.app이고, 배포된 커밋은 main `e95ac92`다(#179 HUD·결과 다듬기와 #180 레벨 선택·간판 다듬기 포함, deploy Actions 성공 12-02 08:33 KST). 캡처도 이 라이브에서 12-02 09:2x KST에 찍었다.
> 이 문서와 캡처만 추가했고 제품 코드 변경은 0이다.

## 1. 순서 (합계 약 10분, 링크를 누르면 바로 열린다)
처음 온 사람처럼 보려면 시크릿 창에서 연다. 별 기록은 그 기기의 브라우저에만 남는다.

| # | 기기 | 링크 | 할 일 | 시간 |
|---|---|---|---|---|
| 1 | 폰 | https://sandlab.app/play | 첫 화면 훑기. 'First Room 1-1' 카드, World 1 간판, 지도 첫 줄 | 1분 |
| 2 | 폰 | https://sandlab.app/play/1-1 (1번 화면의 **Start**) | 물통 바닥 흙에서 **항아리 바로 위 열**을 위→아래로 짧게 한 번 긁고 **Run** | 1.5분 |
| 3 | 폰 | https://sandlab.app/play/1-2 (결과 시트의 **Next room**) | 흙 바닥 **오른쪽 끝(벽 옆)**을 한 번 긁고 Run. 물이 계단을 타고 오른쪽 항아리로 간다 | 2분 |
| 4 | 폰 | https://sandlab.app/play/1-3 (다시 **Next room**) | 처음엔 한 곳만 열어 **일부러 실패**해 본다. 그다음 흙 마개 **왼쪽 끝·오른쪽 끝 두 곳**을 열면 성공한다(가운데 마개 아래는 Gem) | 2.5분 |
| 5 | 폰 | https://sandlab.app/play | 돌아와서 진행 '7 / 30', 깬 방의 인장, 깃발이 1-4로 옮겨 간 것을 확인 | 0.5분 |
| 6 | PC | https://sandlab.app/play | 1440 폭에서 지도 5열과 간판 보기 | 0.5분 |
| 7 | PC | https://sandlab.app/play/1-3 | 1-3 재도전 1회. 옆 결과 패널과 별 칩 줄을 본다 | 1.5분 |
| 8 | — | — | 7장의 질문 3개에 답 | 0.5분 |

막히면 레벨마다 공략 글이 있다. https://sandlab.app/play/1-1/guide · https://sandlab.app/play/1-2/guide · https://sandlab.app/play/1-3/guide

알아 둘 것: 1-3은 한 판에 별 3개를 받을 수 없다. Par가 2수인데 Gem을 얻으려면 3수째가 필요하기 때문이다. 시도를 나눠 별을 모으도록 만든 설계다. 이번 캡처에서도 1-2·1-3은 정답 경로로 깨서 2별(Gem 놓침)이 나왔다.

## 2. 화면마다 '볼 것' 3개
| 화면 | 볼 것 |
|---|---|
| **레벨 선택 첫 화면** (`/play`) | ① 'Start'(주황 버튼 하나)가 손가락을 대기 전에 바로 보이는가 ② 1-1이 '다음 방'(주황 테·깃발·조금 큼)으로 다른 칸과 구분되는가 ③ 사암 재질이 '고급 보드게임 상자'로 읽히는가, '필터 한 장'으로 읽히는가 |
| **월드 간판** (World 1 Flow) | ① '0 / 30'과 모래 관이 '여기서부터 채워 간다'로 읽히는가 ② 큰 부조 '1'과 지층 띠가 장식이 아니라 간판으로 보이는가 ③ 아래로 내려가는 점선 길이 지도로 읽히는가, 칸 사이 토막으로 읽히는가 |
| **방 시작·계획** (HUD) | ① 위 칩(Pot·Gem·Clear·Gem·Par)만 보고 별을 받는 법을 아는가 ② Dig·Run이 엄지에 편하게 닿는가(Run이 주 행동) ③ 보드와 아래 트레이 사이 빈 모래 띠가 거슬리는가 |
| **실행** (Run 뒤) | ① Run이 Pause로 바뀌고 물이 흐르는 동안 무엇을 봐야 하는지 아는가 ② 항아리 게이지(Pot 0/300)가 차오르는 게 보이는가 ③ 흐르는 동안 다른 크롬이 시선을 뺏지 않는가 |
| **결과 시트** | ① 별 판(Clear·Gem·Par)과 기록 3칸이 '왜 이 별을 받았나'를 설명하는가 ② 'Next room' 주황 버튼 하나가 다음 행동으로 분명한가 ③ 시트가 차오른 항아리를 가리지 않는가(390은 보드가 위로 줄어든다) |
| **다 깬 뒤 `/play`** | ① 깬 방(채운 별·밀랍 인장)과 안 깬 방이 흑백으로도 갈리는가 ② 'Continue · 1-4'가 이어서 할 곳을 바로 알려 주는가 ③ 인장·깃발이 손그림 티가 나는가(①단계 일러스트 후보) |

## 3. 캡처: 오너가 볼 순서 (라이브 `e95ac92`, Playwright 실제 클리어)
찍은 방법은 다음과 같다. Chromium 390×844 모바일 에뮬(터치, DPR 2)과 1440×900(DPR 2, 저장 폭 1440)을 썼다. `/play`에서 1-1 카드를 누르고, 레벨 데이터(`src/lib/spill/levels/w1/*.ts`의 `dev`) 자리를 드래그한 뒤 Run을 눌렀다. 이어서 결과 시트의 Next room으로 1-2와 1-3을 차례로 깼다. 페이지 오류는 0이고, 결과는 1-1 3별(4.1s), 1-2 2별(7.8s), 1-3 2별(4.6s)이다. 전체 24장 중 대표 12장만 넣었다(`owner-10min/`, 2.0MB).

| 폰 390 | | | |
|---|---|---|---|
| 1. 첫 화면·월드 간판 | 2. 1-1 계획 | 3. 1-1 실행 | 4. 1-1 결과 |
| <img src="owner-10min/e95ac92-390-00-select.jpg" width="180"> | <img src="owner-10min/e95ac92-390-1-1-b-planned.jpg" width="180"> | <img src="owner-10min/e95ac92-390-1-1-c-running.jpg" width="180"> | <img src="owner-10min/e95ac92-390-1-1-d-result.jpg" width="180"> |
| 5. 1-2 실행 | 6. 1-3 계획(두 곳) | 7. 1-3 결과 2별 | 8. 다 깬 뒤 7/30 |
| <img src="owner-10min/e95ac92-390-1-2-c-running.jpg" width="180"> | <img src="owner-10min/e95ac92-390-1-3-b-planned.jpg" width="180"> | <img src="owner-10min/e95ac92-390-1-3-d-result.jpg" width="180"> | <img src="owner-10min/e95ac92-390-99-select-after.jpg" width="180"> |

| PC 1440 | |
|---|---|
| 9. 첫 화면·월드 간판·지도 5열 | 10. 1-1 계획 |
| <img src="owner-10min/e95ac92-1440-00-select.jpg" width="380"> | <img src="owner-10min/e95ac92-1440-1-1-b-planned.jpg" width="380"> |
| 11. 1-1 결과(옆 패널) | 12. 1-3 결과 2별 |
| <img src="owner-10min/e95ac92-1440-1-1-d-result.jpg" width="380"> | <img src="owner-10min/e95ac92-1440-1-3-d-result.jpg" width="380"> |

### 개편 전후 (전 = `before/`, #165 진단 때 찍은 v3 이전 라이브)
| | 전 | 후 (`e95ac92`) |
|---|---|---|
| 390 레벨 선택 | <img src="before/play-new-390.jpg" width="200"> | <img src="owner-10min/e95ac92-390-00-select.jpg" width="200"> |
| 390 1-1 계획(HUD) | <img src="before/1-1-planned-390.jpg" width="200"> | <img src="owner-10min/e95ac92-390-1-1-b-planned.jpg" width="200"> |
| 390 1-1 결과 | <img src="before/1-1-result-390.jpg" width="200"> | <img src="owner-10min/e95ac92-390-1-1-d-result.jpg" width="200"> |
| 1440 레벨 선택 | <img src="before/play-new-1440.jpg" width="320"> | <img src="owner-10min/e95ac92-1440-00-select.jpg" width="320"> |
| 1440 1-1 결과 | <img src="before/1-1-result-1440.jpg" width="320"> | <img src="owner-10min/e95ac92-1440-1-1-d-result.jpg" width="320"> |

## 4. 지금 남은 지적: 3단
출처는 다듬기 머지 PR의 혹평 마지막 라운드다. #179(HUD+결과)가 6.8, #180(선택+간판)이 6.4이고, 그 앞 #167 7.4, #172 7.0, #174 6.6, #169 6.6이다. 관문 7.5에 미달했고, 손으로 그린 CSS·SVG만으로는 5라운드째 6.3~7.0에서 멈춰 있다. **'플레이를 막는' 지적은 0건이다.** 위 캡처에서도 세 방을 모두 끊김 없이 클리어했다.

### 4-1. 바로 고침 (CSS·배치, 다듬기 카드 1장, 일러스트 없이 가능)
| 지적 | 출처 |
|---|---|
| 390 별 칩 리듬이 어긋난다(Par 칩만 두 줄) | #179 r-1 |
| 달성 표시가 두 가지다(항아리는 주황 테, 별 칩은 금색 면). 하나로 맞춘다 | #179 r-2 |
| 1-1 3별 결과에서 가운데 큰 메달이 판 테두리에 붙어 있다 | #179 r-4 |
| 진행 줄 위치가 다르다(390은 왼쪽, 1440은 가운데) | #179 r-5 |
| 390에서 보드와 도구 트레이 사이에 빈 모래 띠가 있다(캡처 2). 포커스 링 오프셋도 없다 | #179 r-7 |
| 잠긴 선반의 명판 높이가 들쭉날쭉하다. 390 밀랍 인장이 20px대로 작다 | #180 r2-2·5 |
| How 카드에 제목·짧은 본문 위계가 없다(SEO 본문 문자열은 그대로 둔다) | #180 r2-4 |

### 4-2. 생성 일러스트로 풀 것 (5장 한 벌의 입력)
| 지적 | 출처 |
|---|---|
| 재질 위계가 없다. 배경·간판·카드가 같은 노이즈라 '필터 한 장'처럼 보인다. 텍스처 3종으로 결을 가른다 | #180 r2-3 |
| 모래 더미(잠긴 칸 덮개)가 스티커처럼 보인다 | #180 r2-2 |
| 깃발·밀랍 인장이 손그림 SVG 티가 난다 | #180·#174 |
| 걸쇠 간판의 형태가 열린 간판과 같다. 물리적인 걸쇠·밧줄 띠가 필요하다 | #174 r2-2 |
| 월드 간판의 지층 단면이 평면 줄무늬처럼 보인다. 1440 'Soon' 칸은 스켈레톤처럼 보인다 | #174 r2-1 |
| 1440 별 판·보조 버튼이 아직 '알약 + 아래 턱' 계열이다. 사암 블록 텍스처로 푼다 | #172 ② |

### 4-3. 구조 결정 필요 (오너·기획 결정, 7장 질문 2)
| 지적 | 왜 결정이 필요한가 |
|---|---|
| 길이 주인공이 아니다. 길이 카드 뒤에 숨어 '격자 + 연결 막대' 토막으로 읽힌다(#169 r3-1, #174 r2-5, #180 r2-1) | 카드를 10~15% 줄이거나 행 간격을 60px 이상 벌려야 한다. 그러면 390 지도 높이 예산 ≤2,300px(지금 2,291)을 넘는다 |
| 390 결과 때 보드가 위로 줄어든다(#179 r-3) | 시트 위에 항아리를 보이게 하려는 #164 설계다. 바꾸면 시트가 보드를 가린다 |
| 도구 트레이 실루엣이 섞여 있다(Dig 사각·원형 돌·Run 알약, #179 r-6) | #163 HUD 설계 범위다. 트레이 문법을 하나로 정해야 한다 |

## 5. ① 준비: 생성 일러스트·텍스처 한 벌
한 벌은 샌드랩 9장(5-1)과 허브 4장(5-4)으로 이뤄진다.

### 5-1. 샌드랩 목록 (최종 9장)
기존 관례([GEMINI.md](../../team/GEMINI.md))를 따른다. 이미지 안에 글자를 넣지 않고, 배경은 단색 키잉(`key`)으로 뺀다. 결과는 webp로 `public/art/`에 저장한다. 팔레트는 제품 토큰의 사암 베이지·짙은 갈색·Ember 주황 하나로 고정한다. 기존 게임·브랜드를 흉내 내지 않는다. 표시 크기의 2배로 뽑는다.

| # | id(제안) | 무엇 | 쓰는 곳 | 생성 크기 → 저장 | 형식·배경 | 용량 목표 |
|---|---|---|---|---|---|---|
| 1 | `sand-tex-ground` | 사암 텍스처 A: 고운 모래 바닥, 이음매 없는 반복 | `/play` 배경·지도 바닥 | 1024² → 512² 타일 | webp, 불투명 | ≤60KB |
| 2 | `sand-tex-slab` | 사암 텍스처 B: 거친 사암 판(작은 구멍·결) | 방 액자·다음 방 카드·결과 별 판·보조 버튼 | 1024² → 512² 타일 | webp, 불투명 | ≤60KB |
| 3 | `sand-tex-strata` | 사암 텍스처 C: 가로 지층(층리 4~5단) | 월드 간판 아래 띠·HUD 트레이 | 1024×512 → 1024×256, 가로 반복 | webp, 불투명 | ≤50KB |
| 4 | `prop-flag` | 천 깃발 + 나무 장대(바람에 접힌 3단 주름, Ember 주황) | '지금 방' 표시 | 1024² → 128×192 | webp, 마젠타 키 | ≤20KB |
| 5 | `prop-seal` | 밀랍 인장(흘러 굳은 가장자리, 음각 별 하나) | 깬 방 모서리 | 1024² → 96² | webp, 마젠타 키 | ≤10KB |
| 6 | `prop-sand-pile` | 모래 더미(윗면 빛·알갱이, 잠긴 칸 덮개) | 잠긴 월드 선반 | 1024×512 → 256×128 | webp, 마젠타 키 | ≤20KB |
| 7 | `prop-latch` | 놋쇠 걸쇠 + 밧줄 띠 | 잠긴 월드 간판 가장자리 | 1024² → 128² | webp, 그린 키 | ≤15KB |
| 8 | `sign-bg-wide` | 월드 간판 배경: 지층 단면 + 모래 언덕, 오른쪽에 번호 자리를 비움 | 1440 간판 | 16:9 생성 → 1400×280 크롭 | webp, 불투명 | ≤90KB |
| 9 | `sign-bg-narrow` | 같은 장면의 좁은 크롭(번호 자리 오른쪽 위) | 390 간판 | 4:3 생성 → 700×300 | webp, 불투명 | ≤50KB |

- 첫 화면 총량 증가 예산은 약 200KB다(1·2·3·8 또는 9가 첫 화면에 들어간다). LCP는 #169·#180 기준 2.46~2.49s이고, 증가 허용은 ≤10%다.
- 장수: 초안 9×3후보 = 27장(flash), 최종 9장(pro), 혹평 1~2회. 한 번 다시 뽑는 것까지 넣으면 최대 약 72장이다. 실행당 12장 한도가 있어 요청 PR을 3~6번에 나눈다. 12월 사용량은 장부 `docs/design/asset-ledger.json` 기준 0/150이다(11월 16장).

### 5-2. 예상 비용 (공개 가격 기준, 확실하지 않은 값은 '확인 필요')
| 도구 | 단가 | 이 한 벌(36장 ~ 다시 뽑기 포함 72장) | 비고 |
|---|---|---|---|
| **Gemini 이미지**(이미 연결됨, `gen-assets` Actions) | flash-image 약 ₩97/장, pro-image 약 ₩194/장(팀 문서 11-17 요금표, ₩1,450/$) | 약 **₩4,400 ~ ₩8,800**(약 $3~6) | 월 예산 ₩40,000·150장 안이다. **Batch 할인**: 팀 문서(11-17)에는 '이미지 할인 없음'으로 적혀 있다. 현재 Batch API 50% 할인이 이미지 모델에도 적용되는지는 **확인 필요**. 적용되면 약 절반이다 |
| **Recraft**(벡터·텍스처에 강함, 아직 연동 없음) | 래스터 약 $0.04/장, 벡터 약 $0.08/장(공개 API 가격, **확인 필요**) | 약 **$1.5 ~ $6**(₩2,000 ~ ₩9,000) | 최소 충전 단위·구독 필요 여부 **확인 필요**. 쓰려면 Actions에 Recraft 경로를 붙이는 별도 카드가 필요하다 |

추천은 **Gemini 먼저**다. 키·파이프라인·장부가 이미 있어 추가 설정이 0이다. 텍스처 이음매가 안 맞을 때만 Recraft를 붙인다.

**허브 묶음까지 합친 합계**(5-4, 오너 12-02 동의): 샌드랩 9장에 허브 4장을 더해 최종 13장이다. Gemini 기준 약 **₩6,300 ~ ₩12,700**(약 $4.4~8.8)이다. 샌드랩 9장이 ₩4,400~₩8,800, 허브 4장이 ₩1,900~₩3,900이다. 두 저장소는 장부와 월 한도를 따로 센다(샌드랩 150장/월, 허브 600장/월·실행당 24장, 오너 11-19 상향). 그래서 어느 쪽도 한도에 닿지 않는다. Recraft로 같은 장수를 뽑으면 약 $2~$9(확인 필요)이다.

### 5-4. 허브 묶음 (quickminigames.site): 꽃담 정원·Garden Turf 썸네일과 OG 배경
오너는 12-02에 같은 한 벌에 묶는 데 동의했다. 생성은 **허브 저장소(`Piousangel/minigames-hub`)의 `gen-assets` 경로**로 한다. 요청 JSON은 허브 저장소의 `docs/design/asset-requests/`에 PR로 올린다. 스타일 기준은 허브 `docs/design/asset-style-standard.md`(노을 정원)다. 이 문서는 목록과 프롬프트 초안만 담고, 허브 파일은 고치지 않았다.

**선례.** 허브 썸네일 3개(`thumb-slime-slide`·`thumb-plop-landing`·`thumb-acorn-hop`)는 11-19 Gemini 생성(art-bot 커밋 `bacb6a0` 'chore(art): Gemini 에셋 생성 2026-11-19')으로 들어왔다. 요청은 `redesign-v2-batch2.json`이고 설정은 다음과 같다.
- 모델 `gemini-3-pro-image`, aspect `1:1`, key `none`, size 512
- refs는 그 게임의 표지 + `mallang-wave.webp` + `tori-cheer.webp`
- 결과는 512×512 webp(26~31KB)
- 144 판은 512에서 줄인 사본(`thumb-<slug>-144.webp`, 4~5KB)이다. 홈 `OriginalsToc`·`TodayCard`가 `-144`(72px 2x)와 512를 `srcSet`으로 쓴다
- OG 배경은 표지 `public/art/<slug>-cover.webp`(1200×670, 31~39KB)다. 허브 `src/lib/og/assets/README.md`대로 `cover-<slug>.jpg`(1200×630)로 줄여 `COVER_SLUGS`에 넣는다

| # | 파일 | 무엇 | 생성 → 저장 | 형식 | 용량 목표 |
|---|---|---|---|---|---|
| H1 | `public/art/thumb-fence-garden.webp` + `-144.webp` | 꽃담 정원 썸네일 | pro 1:1 512 → 512 / 144(줄인 사본) | webp, 불투명 | ≤32KB / ≤6KB |
| H2 | `public/art/thumb-garden-turf.webp` + `-144.webp` | Garden Turf 썸네일 | pro 1:1 512 → 512 / 144 | webp, 불투명 | ≤32KB / ≤6KB |
| H3 | `public/art/fence-garden-cover.webp` | 꽃담 정원 OG 배경 후보(표지) | 16:9 1200 → 1200×670 | webp → OG용 `cover-fence-garden.jpg` 1200×630 | ≤40KB |
| H4 | `public/art/garden-turf-cover.webp` | Garden Turf OG 배경 후보(표지) | 16:9 1200 → 1200×670 | webp → `cover-garden-turf.jpg` 1200×630 | ≤40KB |

- 장수: 초안은 flash로 4×3후보 = 12장, 최종은 pro 4장이다. 다시 뽑기까지 넣으면 최대 32장이다.
- 순서: 썸네일(H1·H2)이 먼저다. 표지(H3·H4)는 썸네일 톤이 확정된 뒤 썸네일을 refs에 넣어 뽑는다.
- Garden Turf는 #300(공개 리뷰 중)이 머지된 뒤에 붙인다.

**프롬프트 초안**: 선례의 STYLE LOCK 문장을 글자 그대로 쓰고, 끝 한 줄만 바꾼다.

```json
[
  {"id": "thumb-fence-garden", "model": "gemini-3-pro-image", "aspect": "1:1", "key": "none", "size": 512,
   "refs": ["public/art/mallang-wave.webp", "public/art/thumb-slime-slide.webp", "public/art/thumb-acorn-hop.webp"],
   "prompt": "STYLE LOCK — 'Sunset Garden' world. Cozy hand-drawn storybook illustration for a top-tier mobile casual game brand. Small floating garden islands above a lavender sea of clouds; the sun is always just above the horizon. Warm dark-brown ink outlines (#5b3a1e) of even weight, matte two-tone cel shading (light + one hard-edged shadow), no airbrush, no glow, no neon, no text, no watermark. Exactly match the art style of the references. Square game thumbnail icon, readable at 48px: Mallang the jelly standing inside a small square garden patch on a mossy island, ringed by short wooden fence posts, two tulips inside the fence and one round burr bush just outside it. Character and key prop centred and large, simple golden-hour sky background, thick clean silhouette."},
  {"id": "thumb-garden-turf", "model": "gemini-3-pro-image", "aspect": "1:1", "key": "none", "size": 512,
   "refs": ["public/art/mallang-wave.webp", "public/art/tori-cheer.webp", "public/art/thumb-plop-landing.webp"],
   "prompt": "STYLE LOCK — (위와 같은 문장 그대로) … Square game thumbnail icon, readable at 48px: Mallang the jelly and Tori the squirrel astronaut facing each other across a single wooden log fence on a mossy island split into two soft-coloured patches of turf (coral on Mallang's side, mint on Tori's side). Characters and fence centred and large, simple sunset sky background, thick clean silhouette."},
  {"id": "fence-garden-cover", "model": "gemini-3-pro-image", "aspect": "16:9", "key": "none", "size": 1200,
   "refs": ["public/art/thumb-fence-garden.webp", "public/art/slime-slide-cover.webp"],
   "prompt": "STYLE LOCK — (같은 문장) … Wide game cover, will be cropped to 1200x630: a 5x5 garden of mossy tiles on a floating island, a few wooden fences already standing, Mallang hopping between tiles, tulips inside and burr bushes outside. Keep everything important at least 8% away from all edges (safe area). SCENE: full-bleed illustration, no border, no frame, no UI elements, no text, no letters."},
  {"id": "garden-turf-cover", "model": "gemini-3-pro-image", "aspect": "16:9", "key": "none", "size": 1200,
   "refs": ["public/art/thumb-garden-turf.webp", "public/art/plop-landing-cover.webp"],
   "prompt": "STYLE LOCK — (같은 문장) … Wide game cover, will be cropped to 1200x630: a meadow island divided by log fences into a coral turf and a mint turf, Mallang on the left side and Tori on the right side each claiming their patch, low sun behind. Keep everything important at least 8% away from all edges (safe area). SCENE: full-bleed illustration, no border, no frame, no UI elements, no text, no letters."}
]
```

- 위 '(같은 문장)'은 초안을 줄여 쓴 표시다. 실제 요청에는 첫 항목의 STYLE LOCK 문장을 그대로 넣는다.
- 허브 GEMINI.md의 규칙(글자 없음, 원작 이름·그림을 흉내 내지 않음)을 지킨다. Garden Turf는 규칙상 땅따먹기류라 기존 보드게임의 판·말 모양을 흉내 내지 않는다.
- 요청 PR 본문에는 "기준: asset-style-standard.md" 한 줄을 적는다.

**키**: 허브도 같은 관례다. 허브 저장소의 Actions 시크릿 `GEMINI_API_KEY`(허브 `.github/workflows/gen-assets.yml`)를 쓴다. 허브 장부에 11월 생성 기록이 80장 있어 이미 등록된 것으로 보인다. 바꿀 때만 오너 터미널에서 `gh secret set GEMINI_API_KEY --repo Piousangel/minigames-hub`를 실행해 프롬프트에 붙여 넣는다. 값은 어디에도 쓰지 않는다. 허브 `.gitignore`에도 `.env*`가 없어 파일로 두지 않는다.

### 5-3. 키 넣는 방법 (오너 터미널에서만)
이 저장소의 관례는 **GitHub Actions 시크릿**이다. 팀 세션은 외부 API를 부르지 않는다. 요청 JSON을 PR로 올려 머지하면 `gen-assets` 워크플로가 `secrets.GEMINI_API_KEY`로 생성해 main에 커밋한다(`.github/workflows/gen-assets.yml`, `scripts/gen-assets.py`). 팀은 시크릿을 읽지도 설정하지도 않는다(CLAUDE.md).

**키 값은 이 문서·커밋·PR·Slack·셸 기록 어디에도 쓰지 않는다.**

1. **Gemini**: 11-26·27에 `gen-assets`가 실제로 생성했다(장부 16장). 그래서 `GEMINI_API_KEY`는 이미 등록돼 있는 것으로 보인다. 키를 바꾸거나 새로 넣을 때만 아래를 한다.
   ```bash
   gh secret set GEMINI_API_KEY --repo Piousangel/sandlab
   # 'Paste your secret' 프롬프트에 붙여넣고 Enter. 화면에 보이지 않고 셸 기록에도 남지 않는다
   ```
2. **Recraft**(쓰기로 정했을 때만): 이름만 정해 같은 방식으로 넣는다. 연동 코드는 별도 카드에서 이 이름을 읽는다.
   ```bash
   gh secret set RECRAFT_API_KEY --repo Piousangel/sandlab
   ```
3. **오너 맥에서 직접 한 번 돌려 볼 때**(선택): 키를 파일에 두지 말고 셸 변수로만 잠깐 쓴다.
   ```bash
   read -rs GEMINI_API_KEY && export GEMINI_API_KEY   # 붙여넣기는 화면에 안 보이고 기록에도 안 남는다
   python3 scripts/gen-assets.py                       # 결과는 public/art/, 장부 갱신
   unset GEMINI_API_KEY
   ```
   - `export GEMINI_API_KEY=값`처럼 값을 명령줄에 쓰지 않는다. 셸 기록에 남는다.
   - **주의**: 지금 `.gitignore`에는 `.env`·`.env.local`·`.dev.vars`가 **없다**. 파일로 두고 싶으면 먼저 그 줄을 `.gitignore`에 넣는 PR이 머지돼야 한다. 그 전에는 파일에 쓰지 않는다.
4. 확인은 값 없이 이름만 본다: `gh secret list --repo Piousangel/sandlab`.

## 6. 실기기
이 캡처는 Chromium 모바일 에뮬(터치)이다. iOS Safari와 안드로이드 Chrome 실기기는 이 환경에서 확인하지 못했다. **1장 순서 1~5를 오너 폰으로 하는 것이 곧 실기기 점검이다.** 홈에서 붓기, 결과 시트 끌기, 1-1 클리어를 함께 본다.

## 7. 오너가 답할 질문 (3개)
답은 결정 요청 형식(`D-MMDD-NN: <번호>`)으로 받는다. 계획·운영 루틴이 결정 창에 올린다.
1. **사암 톤 방향 OK?** 따뜻한 베이지 사암 + 주황 Ember 버튼 하나 + 어두운 보드라는 지금 방향을 유지하고, ①은 이 톤의 텍스처·소품으로 '필터 한 장' 느낌만 걷어 낼까? (1. 유지 / 2. 톤부터 다시 / 3. 다른 방향)
2. **길 주인공 구조를 원하나?** 390 지도 높이 예산 ≤2,300px를 풀어 길을 크게 드러낼까? (1. 지금처럼 카드 중심 / 2. 높이 예산 완화(약 2,800px까지) / 3. ① 결과를 보고 다시)
3. **생성 도구·예산**: 이미 연결된 Gemini로 한 벌을 먼저 뽑을까? 샌드랩 9장과 허브 4장을 합쳐 약 ₩6,300~₩12,700이고, 월 ₩40,000 안이다. (1. Gemini 먼저(추천) / 2. Recraft 키도 넣어 비교 / 3. 보류)
