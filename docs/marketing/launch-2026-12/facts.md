# 사실 확인표 — 런칭 키트·SNS 초안의 모든 수치·주장 (2026-12-12, main d41c217 · 12-17 현행화 main ff43353: F17·F19)

초안(show-hn·reddit·itch·faq·sns)에 쓴 주장은 아래 ID로만 쓴다. 여기 없는 수치는 초안에 넣지 않는다. 코드가 바뀌면 이 표부터 고친다.

| ID | 주장(영어 초안 표현) | 근거 |
|---|---|---|
| F1 | 1,200 × 600 grid, 720,000 cells | `CLAUDE.md` 절대 규칙(격자 고정), `src/content/learn/margolus.ts` 1장 |
| F2 | one 32-bit number per cell: low 16 bits = material, high 16 bits = remaining life | `margolus.ts` 1장(출처 `src/lib/sand/shader.ts`) |
| F3 | 2×2 Margolus blocks, one GPU thread per block, block grid at (0,0) on even ticks and (1,1) on odd ticks, no locks, no atomics | `margolus.ts` 'Two-by-two blocks' |
| F4 | one extra row/column of blocks for the shifted grid; outside reads as wall; read one buffer, write the other, swap each tick | `margolus.ts` 같은 장(`src/lib/sand/engine.ts`) |
| F5 | falling, sliding and spreading are swaps, so material counts only change through ageing and reactions | `margolus.ts` 'What happens inside one block' |
| F6 | gases were sinking (empty had density 0, gases 1); fixed with a separate weight scale | `margolus.ts` 'A bug this article found'(weightOf 코드) |
| F7 | coin flips come from a hash of block position and tick; same strokes on the same ticks give the same scene | `margolus.ts` 'Same input, same result' |
| F8 | a JavaScript copy of the movement rules runs 9 checks (mass conservation over 400 ticks, layering after 3,000 ticks, etc.) | `margolus.ts` 'Checking it', `scripts/verify-margolus.mjs`, `package.json` verify |
| F9 | spread test: 96 cells left vs 83 right (7.3%), two offsets leave a small bias | `margolus.ts` 같은 장·'What this does not prove' |
| F10 | one tick per screen refresh, so a 120 Hz display runs faster than 60 Hz | `margolus.ts` 마지막 장 |
| F11 | 18 materials in one table, up to 4 reactions each; the shader only sees numbers | `src/lib/sand/materials.ts`(빈칸 제외 18행), `src/content/learn/materials-as-data.ts` |
| F12 | 25 reaction entries in the sandbox table | `materials.ts` `{ with:` 25개(12-12 node로 셈) |
| F13 | gunpowder becomes fire at 85% per check when fire or lava touches it | `materials.ts` gunpowder, 라이브 `/materials/gunpowder` |
| F14 | water + lava → steam + stone (70% per check) | `materials.ts` water |
| F15 | acid eats metal (25%), stone (15%), wood (30%); acid + water → steam | `materials.ts` acid |
| F16 | puzzles run on a separate CPU simulation in TypeScript, so they work without WebGPU | `src/lib/spill/sim/*.ts`(GPU 호출 없음), `docs/team/OPS.md` 5장 |
| F17 | 19 puzzle levels are public | `src/lib/spill/levels/w1`·`w2` id 1-1~1-10·2-1~2-9(12-17 main, 2-8·2-9는 12-14 공개 D-1213-02). 2-10(#439)이 12-21에 머지되면 20 — 12-22 15:30 고정 칸에서 라이브로 다시 센다 |
| F18 | every level is replayed by a script before it ships (16 seeds, shifted moves, shortcuts) | `src/content/learn/how-spill-puzzles-are-checked.ts` description |
| F19 | daily: same puzzle for everyone on a UTC date; from 2026-12-20 UTC (No.73) it rotates through 16 levels from both worlds (before that, 9 first-world levels) | `src/lib/spill/client/daily.ts`(`DAILY_POOL_V2` = v1 9판 + 2-1~2-7, `DAILY_V2_START = 73`, 보폭 9, UTC). 런칭 첫 글(12-22)부터는 16판 |
| F20 | a scene can travel inside the link (run-length + deflate + base64url); publishing gives a short `/s/<id>` link | `src/lib/sand/urlState.ts` 머리말·`shareUrl` |
| F21 | no signup, no install | 라이브 홈·`/privacy`('without an account') |
| F22 | usage counts carry a random device id made in the browser; votes/uploads store a shortened IP hash | 라이브 `/privacy` |
| F23 | ads are off now; the privacy page says text pages may show AdSense ads | `src/ui-next/ads/config.ts` `ADS_ENABLED = false`, `/privacy` |
| F24 | source is public on GitHub; there is no LICENSE file | `gh repo view`(PUBLIC), 저장소 루트에 LICENSE 없음 |
| F25 | code is written mostly by Claude Code agents working in shifts; the owner sets direction and approves | `README.md` 3·6행 |
| F26 | sandbox needs WebGPU; puzzle 1-1 clear in 4.1 s with 3 stars (par 1 move, 4.7 s) | 라이브 홈(navigator.gpu), 클립 c6 결과 화면 |
| F27 | every image and clip is a real engine capture from the live site | `clips.md` 녹화 방법 |

## 쓰면 안 되는 표현
- "A headless browser cannot run WebGPU"(learn 글 문장): 맥 헤드리스 Chrome(Metal)에서는 돈다. 이번 클립도 그렇게 찍었다. 초안에는 "CI can't run the shader"만 쓴다.
- "new puzzle every day": 데일리는 판을 돌린다(12-19 UTC까지 9판, 12-20 UTC부터 16판, F19). "a daily puzzle, same for everyone"까지만 쓴다.
- "never loses a grain": 검사는 JS 사본 기준이다(F8). "only swaps, so counts are conserved by construction"까지만 쓴다.
- "no ads": 지금 꺼져 있을 뿐이다(F23).
- 미공개·출시 전 판, 경쟁작 이름, 원작 게임명·상표.

## 과장어 검사 (12-12)
```bash
grep -rniE "revolution|best |ultimate|insane|amazing|mind-?blow|incredible|stunning|addictive|game-?chang|world'?s first|first ever|blazing|!" docs/marketing/launch-2026-12 \
  | grep -v "facts.md"
```
결과 0줄(이 파일은 목록 자체라 뺀다).

## URL 200 확인 (12-12, `curl -L` GET, `?ref=qa`)
`/` `/play` `/play/1-1` `/play/1-1/guide` `/daily` `/learn` `/learn/margolus-falling-sand` `/learn/materials-as-data` `/learn/how-sand-piles-in-spill` `/learn/how-spill-puzzles-are-checked` `/materials` `/materials/gunpowder` `/materials/lava` `/materials/acid` `/materials/sand` `/gallery` `/about` → 전부 200.
