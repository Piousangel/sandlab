# Reddit 초안 4곳 (게시: 오너 계정, 오너 승인 뒤, 하루 한 곳)

## 규칙 확인 근거와 한계 (먼저 읽기)
- 12-12에 reddit.com, old.reddit.com, reddithelp, web.archive.org를 모두 열어 보려 했지만 403이었다. 우회(UA 변경 등)는 하지 않았다. 그래서 **아래 서브 규칙은 전부 제3자 요약이나 검색 스니펫이고, 원문으로 확인하지 못했다(미확인).**
- 그래서 게시 전에 **오너가 로그인한 브라우저로 각 서브의 `/about/rules`와 사이드바를 직접 확인**해야 한다. 아래 체크칸을 채우고 올린다. 어긋나면 그 서브는 건너뛴다.
- Reddit 전체 지침은 Reddiquette의 "Feel free to post links to your own content (within reason)"와, 흔히 쓰는 경험칙인 9:1 비율("only 1 out of every 10 of your submissions should be your own content")이다. 원 URL은 https://support.reddithelp.com/hc/en-us/articles/205926439 이고, 403이라 https://redreplier.com/blog/reddiquette 의 인용으로 봤다(미확인). 오너 계정에 활동 기록이 거의 없으면 자기 글만 연달아 올리는 계정으로 보일 수 있다.
- 공통: 같은 날 여러 서브에 올리지 않는다(크로스포스트 금지). 업보트를 부탁하지 않는다. 댓글은 오너가 직접 단다. 초안 문장은 오너 말투로 고쳐 써도 좋다. AI로 쓴 글을 금지하는 서브가 있는지도 규칙에서 확인한다.
- 유입 태그는 4곳 모두 `?ref=reddit`이다(LANDING_TAGS에 서브별 값이 없다). 서브는 **게시일로 구분**하므로 하루 한 곳만 올린다.
- 게시일(KST, 정본은 [APPROVAL.md](APPROVAL.md) 표): r/cellular_automata 12-23(수) 22:00 → r/webgpu 12-26(토) 23:00(허락이 있을 때만) → r/WebGames 12-27(일) 23:00 → r/proceduralgeneration 12-28(월) 22:00(선택). 같은 오너 계정이 12-20(일)에 허브(quickminigames.site)를 r/WebGames에 올리므로 같은 서브에 7일 간격을 둔다. HN이 대비안(12-26)으로 옮겨지면 r/webgpu·r/WebGames도 하루씩 밀린다(APPROVAL.md).

---

## 1. r/cellular_automata (적합도 가장 높음)
- 규칙 근거: 정리된 규칙 요약을 찾지 못함(Thread Otter: "We haven't profiled r/cellular_automata yet", https://www.threadotter.com/subreddit-rules/cellular_automata). 미러로 본 최근 글은 GIF·영상 시연 위주다(미확인).
- 오너 확인: [ ] 자기 작품 허용 [ ] 영상 게시 허용 [ ] 플레어 필요 여부
- 형식: **영상 게시물**(클립 `c4_sand_water-2x1.mp4` 또는 `c1_lava_water-2x1.mp4`). 링크는 첫 댓글에 단다.
- 제목: `Margolus 2x2 blocks on the GPU: a 1200x600 falling-sand grid where every move is a swap`
- 첫 댓글:

> This is a falling-sand sandbox I've been building that runs as a WebGPU compute shader. The grid is 1200x600 cells, one 32-bit value each.
>
> The update is a Margolus neighbourhood: the grid is cut into 2x2 blocks, each GPU thread owns one block, reads its four cells and writes the same four back. On even ticks the blocks start at (0,0), on odd ticks at (1,1), so a grain on a block edge is in the middle of a block next tick and can keep moving. No two threads touch the same cell, so there are no locks or atomics.
>
> Falling, sliding and spreading are all swaps inside a block, so material counts can only change through reactions and lifetimes (fire burning out). In the clip, sand sinks through water and the water level rises by the volume of the sand.
>
> One known limit: with only two offsets there is a small left-right bias in spreading (a test column settles 96 cells left vs 83 right).
>
> Write-up with the rule and the tests: https://sandlab.app/learn/margolus-falling-sand?ref=reddit
> Try it (needs WebGPU): https://sandlab.app/?ref=reddit

한국어 요약: CA 커뮤니티라 Margolus 규칙 자체를 설명한다. 2×2 블록 소유, (0,0)↔(1,1) 이동, 교환만 쓰니 양이 보존된다는 점, 좌우 편향이라는 한계를 담았다. 근거 F1·F3·F5·F9.

---

## 2. r/webgpu (기술 적합도 높음, 규칙 위험 있음)
- 규칙 근거: Thread Otter 요약("last checked October 2026")에 "Promotion is allowed only with moderator permission (or inside designated threads)"라고 나온다. 원문은 미확인이다. https://www.threadotter.com/subreddit-rules/webgpu
- 오너 확인: [ ] 홍보에 모더레이터 사전 허락이 필요한가 → 필요하면 **게시 3일 전(12-23까지) 모드메일**(아래 문안) [ ] 허락을 받았다
- 모드메일(영어): `Hi mods — I built a falling-sand sandbox that runs as a WebGPU compute shader (Margolus 2x2 blocks, no atomics) and wrote up how it works. Would a post with a short clip and the write-up link be OK here? Happy to follow any format you prefer.`
- 형식: 텍스트 게시물 + 클립 1개(`c1_lava_water-2x1.mp4`)
- 제목: `Falling sand in a WGSL compute shader: one thread per 2x2 block, no atomics`
- 본문:

> I wanted falling sand on the GPU without the classic race (two grains claiming the same empty cell). The approach is a Margolus neighbourhood:
>
> - 1200x600 grid, one u32 per cell (low 16 bits material, high 16 bits remaining life)
> - each invocation owns one 2x2 block; the block grid alternates between (0,0) and (1,1) every tick, with one extra row/column of blocks for the shifted case
> - read from one buffer, write the other, swap each tick
> - coin flips come from a hash of block position and tick, so the same strokes on the same ticks give the same result
>
> The part I got wrong at first: gases had density 1 and empty space density 0, so steam was "heavier" than air and sank. The fix was a separate weight scale for the sink test:
>
> ```wgsl
> fn weightOf(mat : u32) -> u32 {
>   if (mat == EMPTY) { return 3u; }
>   return densityOf(mat) * 2u;
> }
> ```
>
> CI can't run the shader, so a JavaScript copy of the movement rules runs 9 checks (mass conservation, layering by weight, spreading). The copy is kept in sync by hand, which is exactly how the gas bug survived.
>
> Write-up: https://sandlab.app/learn/margolus-falling-sand?ref=reddit
> Sandbox: https://sandlab.app/?ref=reddit
>
> Questions about the shader or the block layout welcome.

한국어 요약: WGSL 개발자용으로 셀 레이아웃, 블록 이동, 이중 버퍼, 해시 난수, 기체 버그와 수정 코드(우리 코드)를 담았다. 근거 F2~F8. 모더레이터 허락이 필요하다면 허락을 받은 뒤에만 올린다.

---

## 3. r/WebGames (일반 플레이어)
- 규칙 근거(전부 미확인): 위키 규칙 P2 스니펫에 "The title of a post must start with the game's name"가 있다. 태그는 [HTML5] 같은 것만 허용하고 플레어를 선호한다. 게임 하나로 바로 가는 링크여야 하며 "collections or directories"는 안 된다. 재게시는 대기 기간이 있다. 출처는 https://threadfox.vip/rules/for/games , https://dinogame.gg/blog/best-browser-game-subreddits/ 이고, 구독자는 약 14.4만(제3자)이다.
- 오너 확인: [ ] 제목이 게임 이름으로 시작해야 하는가 [ ] 플레어 이름(HTML5·PZL 등) [ ] 자기 게임 허용·빈도
- 형식: **링크 게시물**. 착지는 `https://sandlab.app/play?ref=reddit`(퍼즐 목록, CPU라 대부분 기기에서 된다). 홈은 WebGPU가 없으면 빈 화면이 될 수 있다(#414 배포 전).
- 제목: `Sandlab – falling-sand physics puzzles: make one cut, then the water and sand decide`
- 첫 댓글:

> Made this. Each level is a small falling-sand simulation: you get a tool like Dig and a few moves, then press Run and the water, sand or lava does the rest. 19 levels plus a daily puzzle that is the same for everyone on a given day (UTC). Runs on the CPU, so it works on phones; no signup.
>
> There's also a free sandbox with 18 materials (lava + water makes stone and steam, acid eats metal), but that part needs a browser with WebGPU: https://sandlab.app/?ref=reddit
>
> Feedback on the first two levels is especially useful — whether it's clear what to do without reading anything.

한국어 요약: 플레이어용으로 퍼즐을 앞세웠다. 도구 하나와 수 제한, Run, 19판, 데일리(UTC 기준 모두 같은 판), 폰 가능을 쓰고, 샌드박스는 WebGPU가 필요하다고 밝혔다. 근거 F11·F14·F15·F16·F17·F19·F21.

---

## 4. r/proceduralgeneration (적합도 중간, 선택)
- 규칙 근거: 정리된 규칙을 찾지 못했다(미확인). 제3자 요약은 주 형식을 "showcase, guide, discussion", 권장 형식을 "short, descriptive headline with screenshots or a demo link"로 적었다(Thread Otter 검색 스니펫, 2026-09). 구독자 약 9.9만(미확인).
- 위험: 낙사는 생성(procedural generation)이라기보다 시뮬레이션이라 주제 밖으로 볼 수 있다. 그래서 **'두 줄 규칙에서 생기는 지형'** 같은 창발 쪽으로 잡는다. r/cellular_automata 반응이 나빴거나 규칙이 허용하지 않으면 건너뛴다.
- 오너 확인: [ ] 시뮬레이션·CA 쇼케이스 허용 [ ] 자기 작품 링크 허용
- 형식: 영상 게시물(`c4_sand_water-1x1.mp4`) + 첫 댓글 링크
- 제목: `No water level in the code: sand sinks through water and lifts it by exactly its own volume`
- 첫 댓글:

> Nothing in this sandbox draws a slope or a water level. Each 2x2 block runs the same short rules every tick: a grain falls if the cell below is lighter, otherwise it may slide diagonally, and liquids may swap sideways with a lighter neighbour. Every move is a swap.
>
> That's enough for sand to sink through water and lift the surface by exactly its own volume (in the clip), because nothing is ever created or deleted by a move. The material table has 18 materials and 25 reaction entries; the shader only sees numbers.
>
> How the rules work: https://sandlab.app/learn/margolus-falling-sand?ref=reddit
> The sandbox (WebGPU): https://sandlab.app/?ref=reddit

한국어 요약: 생성 커뮤니티라 '규칙 몇 줄에서 모양이 생긴다'는 창발을 내세웠다. 코드에 수면이 없는데도 가라앉는 모래가 물을 제 부피만큼 밀어 올린다(움직임이 전부 교환이라서). 재료 18종·반응 25개도 쓴다. 근거 F5·F11·F12. '45° 더미'는 learn 글이 퍼즐 엔진에서 잰 값이라 샌드박스 초안에는 쓰지 않았다.
