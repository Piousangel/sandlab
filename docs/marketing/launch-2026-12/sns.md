# SNS 대기열 12-15~12-20 (#411) — Bluesky 3건 + Threads 3건

> **12-17 갱신(게시 목록 [posting-list-1217.md](posting-list-1217.md))**
> - 12-15 Bluesky·12-16 Threads·12-17 Bluesky는 올리지 못했다(원장 12월 0건). 되살리지 않고 뺀다. 남은 칸은 12-18 Threads·12-19 Bluesky·12-20 Threads다(목록 2·4·5번).
> - **Threads 두 건(12-18·12-20)을 반말로 고쳤다.** 허브와 샌드랩의 Threads는 같은 오너 계정이다. 그 계정의 말투 기준은 오너 11-17 지시('Threads는 일상 반말체, 광고체 금지')다. 오너는 12-02 존댓말 공지체 글에 '말투가 바뀐 것 같은데 유의'라고 지적했다(허브 `docs/marketing/VOICE.md`). 사실·링크·이미지는 그대로다. 영어 UI 용어(Run)와 괄호 설명만 뺐다. 원문은 git 이력에 있다.
> - Bluesky(12-19)는 그대로 둔다. VOICE 기준(첫 단어 `I`, 해시태그 2개)과 다른 점은 경미하다.

## 자동 게시는 켜지 않는다: 대기 폴더에 둔다
- `marketing-post.yml`은 **main에 `docs/marketing/queue/**`가 push되는 순간** 돌고, 그날과 전날 날짜 파일을 바로 게시한다. 리뷰 루틴이 PR을 먼저 머지할 수 있으므로 큐에 미리 넣으면 승인 없이 게시될 수 있다.
- 그래서 초안 JSON은 **`docs/marketing/launch-2026-12/sns/`(대기 폴더)**에 둔다. 이 PR은 `queue/`를 건드리지 않는다. 카드 #411은 queue/에 넣으라고 했지만 '자동 게시 끔' 지시에 맞춰 바꿨다.
- 게시 방법은 둘 중 오너가 고른다.
  - **A(권장)**: 오너가 이 PR에서 6건을 승인한다. 게시 당일, 정해진 시각에 그날 파일 하나를 `git mv`로 `docs/marketing/queue/`에 옮기는 작은 PR을 만들고 오너가 머지한다. 그 머지가 게시 시각이 된다. **옮기는 PR은 당일에만 만든다.**
  - **B**: 오너가 앱에서 직접 올린다. 글은 JSON의 `text`에 링크(`url?ref=<채널>`)를 붙이고, 이미지는 JSON의 `images` 파일을 쓴다.
- 형식 검사(12-12): 6개 파일을 임시 사본의 queue/에 하나씩 넣었다. 가짜 자격증명과 `DRY_RUN=1`로 `scripts/post-social.mjs`를 돌렸더니 6건 모두 `dry-run`이었다(형식·이미지 경로·크기 통과, 네트워크 호출 없음). 글자 수는 링크 포함 Bluesky 290·285·263/300, Threads 200·199·179/500이다(12-17 반말 수정 뒤 12-18 201, 12-20 195).
- OPS 5장 규칙: 채널당 하루 1건, 같은 URL 14일 안 중복 없음(11-16·11-17에 올린 URL과 다르다). 같은 주 같은 채널에 게임 홍보가 연달아 나오지 않게 기술 글·재료 글·퍼즐을 번갈아 배치했다. 사실만 썼다([facts.md](facts.md)).

## 자격증명 상태 (posted.json `skipped-no-credentials` 원인)
- 11-14 Bluesky 건너뜀: 그때는 시크릿이 없었다. `BLUESKY_HANDLE`은 11-14 23:20Z, `BLUESKY_APP_PASSWORD`는 11-15 00:04Z에 등록됐고(시크릿 이름·등록 시각만 조회, 값은 보지 않음) 그 뒤 11-15·11-17 게시는 성공했다.
- 11-17 Threads 건너뜀: 그 실행은 11-16 21:29Z였고 `THREADS_ACCESS_TOKEN`은 **5.5시간 뒤인 11-17 03:04Z**에 등록됐다. 순서 문제였다. 그 뒤로 큐 push가 없어 다시 시도된 적이 없다. 지표 파일(2026-12-13)에 "Threads 토큰: 갱신 성공, 남은 기간 약 60일"이 찍혀 있어 지금은 유효해 보인다(실제 게시로는 미확인).
- **오너 요청**: 같은 줄에 "(새 토큰이 발급됨 — 시크릿 교체 필요할 수 있음)"이 함께 나온다. 첫 Threads 게시일(12-16) 전에 오너가 터미널에서 `THREADS_ACCESS_TOKEN`을 최신 값으로 바꿀지 확인한다. 에이전트는 시크릿을 읽거나 설정하지 않는다.
- Reddit·X 시크릿은 없다. Reddit은 [reddit.md](reddit.md)대로 오너가 직접 올린다.

## 게시안
시각은 KST 기준이다. Bluesky는 미국 아침(ET = KST − 14시간), Threads는 한국 점심에 맞췄다. 이미지는 전부 실제 엔진 캡처다([clips.md](clips.md)). 클립(mp4)은 스크립트가 올리지 못하므로 B 방식(수동)일 때만 쓰는 후보다.

### 12-15 (화) 23:00 KST = 09:00 ET · Bluesky · `sns/2026-12-15.json`
- 링크: `/learn/margolus-falling-sand` · 이미지: `sand-sinks-in-water.jpg` · 클립 후보: `c4_sand_water-1x1.mp4`
- EN: Falling sand on a GPU has a race: two grains can grab the same empty cell. Sandlab cuts its 1200×600 grid into 2×2 blocks, one thread per block, and shifts the blocks every tick. No locks, no atomics. Write-up with tests: #webgpu
- 한국어 요약: GPU 낙사의 경쟁 문제와 2×2 블록 해법을 소개하고 기술 글로 보낸다(F1·F3).

### 12-16 (수) 12:30 KST · Threads · `sns/2026-12-16.json`
- 링크: `/play/1-1/guide` · 이미지: `puzzle-1-1-run.jpg` · 클립 후보: `c6_puzzle_11-9x16.mp4`
- EN 기준: A guide to level 1-1 of the falling-sand puzzle: where you dig once decides your stars. Dig right above the pot, one step in from the right wall. Puzzles run on the CPU, so a phone browser works with no install. The guide page is in English.
- 게시문(KO): 모래와 물이 흐르는 물리 퍼즐, 첫 판(1-1) 공략을 정리했어요. 흙을 어디 한 번 파느냐에 따라 별 개수가 달라져요. 팟 바로 위를 파되, 오른쪽 벽에서 한 칸 안쪽이 좋아요. 퍼즐은 CPU로 돌아서 폰 브라우저에서도 설치 없이 됩니다. 설명 페이지는 영어예요. #퍼즐
- 한국어 요약: 1-1 공략 핵심 한 줄(공략 페이지에 공개된 내용)과 폰 가능을 알린다(F16, `src/content/guides/w1.ts` 1-1 hints).

### 12-17 (목) 23:00 KST = 09:00 ET · Bluesky · `sns/2026-12-17.json`
- 링크: `/materials/gunpowder` · 이미지: `gunpowder-fuse-wood.jpg` · 클립 후보: `c3_fire_oil_wood-1x1.mp4`
- EN: In Sandlab, gunpowder turns to fire 85% of the time per check when fire or lava touches it, so a thin trail works as a fuse. Wood catches only 12% per check, which is why the block keeps burning after the trail is gone. #fallingsand
- 한국어 요약: 화약 85%와 나무 12% 확률로 도화선과 오래 타는 나무를 설명한다(F13, `materials.ts` wood).

### 12-18 (금) 12:30 KST · Threads · `sns/2026-12-18.json`
- 링크: `/materials/lava` · 이미지: `lava-meets-water.jpg` · 클립 후보: `c1_lava_water-9x16.mp4`
- EN 기준: What happens when you pour lava into water? In Sandlab, each time they touch there's a 70% chance the water turns to steam and the lava to stone, so a stone crust forms on the surface with steam rising above it. You can pour it yourself in the browser (the sandbox needs a WebGPU browser).
- 게시문(KO, 12-17 반말 수정본 — 위 갱신 참고): 내가 만든 모래 샌드박스에서 용암을 물에 부어 봤어 🌋 / 둘이 닿을 때마다 70% 확률로 물은 수증기가 되고 용암은 돌로 굳어 / 그래서 수면에 돌 껍질이 덮이고 그 위로 김이 피어올라 / WebGPU 되는 브라우저면 바로 부어 볼 수 있어. 너라면 뭘 먼저 섞어 볼 거야? / #물리 (`/`는 줄바꿈, 링크 포함 201/500)
- 한국어 요약: 용암과 물의 반응(70%)과 WebGPU 필요를 함께 밝힌다(F14·F26).

### 12-19 (토) 23:00 KST = 09:00 ET · Bluesky · `sns/2026-12-19.json`
- 링크: `/daily` · 이미지: `puzzle-1-1-run.jpg`(alt에 1-1이라고 밝힘, 데일리 판이 아님) · 클립 후보: `c6_puzzle_11-1x1.mp4`
- EN: Sandlab has a daily falling-sand puzzle: the same level for everyone on each UTC date. You get one tool and a few moves, press Run, and the water or sand does the rest. It runs on the CPU, so phones work, no install. #puzzle
- 한국어 요약: 데일리를 소개한다. '매일 새 판'이라고는 쓰지 않았다(F19, 9판 순환).

### 12-20 (일) 12:30 KST · Threads · `sns/2026-12-20.json`
- 링크: `/daily` · 이미지: `puzzle-1-1-cleared.jpg` · 클립 후보: `c2_ui_phone-9x16.mp4`
- EN 기준: There's a falling-sand physics puzzle you can solve once a day. It changes at 9 a.m. Korea time (UTC midnight), and everyone gets the same level that day. Open a path with one tool and a few moves, press Run, and the simulation decides. Works on phones with no install or signup.
- 게시문(KO, 12-17 반말 수정본): 내가 만든 모래·물 퍼즐에 하루 한 판씩 푸는 데일리가 있어 💧 / 매일 아침 판이 바뀌고, 그날은 전 세계가 같은 판을 받아 / 도구 하나로 몇 번만 길을 터 놓고 돌리면, 나머지는 물이랑 모래가 알아서 정해 / 폰에서도 설치 없이 돼. 한 판 해 보고 별 몇 개 받았는지 궁금해 / #퍼즐 (링크 포함 195/500. 바뀌는 시각 안내문은 VOICE가 금지해 '매일 아침'으로 줄였다)
- 한국어 요약: 한국 독자에게 바뀌는 시각(09:00 KST)을 알린다(F19·F21).

## 다음 주치
- 12-21~27은 런칭 주라 SNS는 쉰다([APPROVAL.md](APPROVAL.md)). HN 링크를 SNS에 올려 투표를 부탁하는 것은 HN 금지다.
- 12-28 주부터는 S2 마케터(아침 교대)가 **매주 목요일**에 다음 주(월~일) 초안 PR을 이 형식으로 낸다. 하한은 Bluesky 3·Threads 3이다. 담당과 요일은 카드 #411 코멘트로 고정한다.
