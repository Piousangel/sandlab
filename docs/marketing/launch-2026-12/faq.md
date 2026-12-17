# 예상 질문 10개와 답 (응대용 사실 메모)

- **HN에서는 붙여넣지 않는다.** HN은 AI가 쓰거나 다듬은 글을 금지한다([show-hn.md](show-hn.md)). 아래는 오너가 답을 쓰기 전에 사실을 확인하는 메모다. Reddit·itch에서는 오너 말투로 고쳐 쓴다.
- 괄호 안 ID는 [facts.md](facts.md) 근거다.

**1. "It's a black screen / says my browser isn't supported."**
EN: The sandbox runs on WebGPU. Recent Chrome and Edge on desktop have it; other browsers depend on version and OS. The puzzles at /play use a separate CPU simulation and work without WebGPU, including on phones. (F16, F26)
KO: 샌드박스는 WebGPU가 필요하다. 퍼즐은 CPU 엔진이라 폰에서도 된다. 사용자에게 브라우저·OS·GPU를 물어서 기록한다.

**2. "How do you stop two grains moving into the same cell on the GPU?"**
EN: Margolus neighbourhood. The grid is cut into 2x2 blocks and each thread owns one block, so no two threads write the same cell. The block grid alternates between (0,0) and (1,1) each tick so grains can cross block edges. No locks, no atomics. (F3, F4)
KO: 2×2 블록마다 스레드 하나, 틱마다 블록 격자 이동, 락·원자 연산 없음.

**3. "Is anything ever lost or duplicated?"**
EN: Falling, sliding and spreading are swaps inside a block, so counts only change through reactions and lifetimes, on purpose. A JavaScript copy of the movement rules checks mass conservation over 400 ticks; the copy is kept in sync by hand, so it isn't proof about the shader itself. (F5, F8)
KO: 움직임은 전부 교환이라 양이 보존된다. 검사는 JS 사본 기준이라 셰이더 자체를 증명하지는 않는다. 이 한계까지 말한다.

**4. "Why does it run faster on my other monitor?"**
EN: It advances one tick per screen refresh, so a 120 Hz display runs about twice as fast as 60 Hz. A fixed tick rate is a reasonable request; it isn't there today. (F10)
KO: 틱이 주사율을 따른다. 고정 틱은 없다고 인정한다.

**5. "Can I make the grid bigger / change resolution?"**
EN: Not right now. The grid is fixed at 1200x600 (720k cells), partly because share links depend on that size. (F1)
KO: 격자는 1200×600 고정이다. 공유 링크가 크기에 묶여 있다.

**6. "How does sharing work? Is there a server?"**
EN: A small scene fits inside the link itself: the grid is run-length encoded, deflated and base64url-encoded into the URL. You can also publish to the gallery, which gives a short /s/ link. (F20)
KO: 작은 장면은 링크 안에 들어가고, 갤러리에 발행하면 짧은 /s/ 링크가 생긴다.

**7. "Is the daily puzzle new every day?"**
EN: It's the same puzzle for everyone on a given UTC date. Since Dec 20 (UTC) it rotates through 16 levels from both worlds, so it repeats about every two weeks; newer levels are not in the daily pool yet. (F19)
KO: 날마다 전 세계가 같은 판을 받는다. 12-20 UTC부터 두 월드 16판을 돌려서 16일마다 반복된다(그 전은 1월드 9판). 2-8 이후 판을 데일리에 넣는 날짜는 약속하지 않는다.

**8. "Did you use AI to build this?"**
EN (오너가 자기 말로): Yes. Most of the code is written by Claude Code agents working in shifts; I set the direction, write the rules and checks, and approve what ships. The repo README says this up front. (F25)
KO: 그렇다고 바로 답한다. 오너가 맡은 몫을 구체적으로 말한다. 방어적으로 굴지 않는다.

**9. "Is it open source?"**
EN: The source is public on GitHub, but there's no license file yet, so it isn't open source in the legal sense. (F24) — 게시 전에 오너가 라이선스를 정하면 이 답을 바꾼다.
KO: 소스는 공개지만 LICENSE가 없다. 게시 전에 정하는 것을 권한다(오너 요청).

**10. "Ads? Tracking? Do I need an account?"**
EN: No account. Usage is counted with a random device id generated in your browser; votes and uploads store a shortened IP hash to stop spam. There are no ads at the moment; the privacy page says text pages may show AdSense ads, and the rule is to keep them off the game screens. (F21, F22, F23)
KO: 계정이 없다. 익명 기기 id로 집계하고, 투표·업로드에만 IP 해시를 저장한다. 지금은 광고가 꺼져 있다. 앞으로도 게임 화면에는 넣지 않는다(절대 규칙).

## 나오면 답하지 말고 기록만 할 것
- 특정 경쟁작과의 비교 요청: 이름을 대지 않는다. 우리가 하는 방식(F3·F11·F18)만 설명한다.
- 블라인드 3줄(D-1213-01):
  - 미출시 판·출시 예정 기능의 일정: 답 0. 판이 있는지 없는지도 말하지 않는다.
  - 공개 판의 풀이 질문: 풀이를 쓰지 않고 그 판 공략 링크 하나만 준다(`https://sandlab.app/play/<id>/guide`, 채널 `?ref=` 태그).
  - 오너는 풀이 글(해답·수순)을 쓰지 않는다. 댓글·게시물 모두 0.
- 버그 제보: 브라우저·OS·GPU·URL을 받아 이슈로 남긴다. 고칠 날짜는 약속하지 않는다.
