# Show HN 초안 (게시: 오너 계정, 오너 승인 뒤)

## 먼저 읽기: HN 규칙상 글은 오너가 직접 써야 한다
- HN 가이드라인(2026-12-12 확인): "Don't post generated text or AI-edited text." dang의 Show HN 안내도 "Write your text by hand. Don't use an LLM to generate any of it (not even a tiny bit, including to edit or spruce it up)."라고 쓴다. 출처는 https://news.ycombinator.com/newsguidelines.html , https://news.ycombinator.com/item?id=22336638 이다.
- 그래서 이 문서에는 붙여넣을 문장을 두지 않는다. 제목 후보, 착지 URL, 첫 댓글에 담을 사실 메모(ID는 [facts.md](facts.md))만 둔다. **오너가 자기 말로 쓴다.** 댓글 답글도 같다. [faq.md](faq.md)는 사실 확인용이고 붙여넣기용이 아니다.
- showhn.html(12-12 확인)에는 "Off topic: blog posts, sign-up pages, newsletters, lists, and other reading material. Those can't be tried out, so can't be Show HNs."라고 되어 있다. 그래서 **착지 URL은 learn 글이 아니라 직접 해볼 수 있는 홈이다.** 카드 #410은 learn 글을 착지로 적었지만 규칙에 맞춰 바꿨다. learn 글은 첫 댓글에 링크한다.
- 신규 계정 제한: https://news.ycombinator.com/showlim 이 12-12에도 열린다("temporarily restricting Show HNs ... by users who aren't yet familiar with the site"). 기준치는 공개되지 않았다. **오너 계정이 Show HN을 올릴 수 있는지 12-17까지 확인**해야 한다(제출 화면 안내문, [APPROVAL.md](APPROVAL.md) 사전 확인 시트 A2). 계정 이름이 프로젝트 이름과 같으면 안 된다는 안내도 있다.

## 제목 후보 (HN 80자 이내, 대문자·느낌표 금지)
1. `Show HN: Sandlab – falling sand on WebGPU with 2x2 Margolus blocks` (권장. 기술 사실 하나, F3)
2. `Show HN: Sandlab – a 720k-cell falling-sand sandbox in a compute shader, no atomics` (F1·F3)
3. `Show HN: Sandlab – a WebGPU falling-sand sandbox and a daily physics puzzle` (F16·F19, 장난감 쪽)

한국어 요약: 1안은 GPU 기법(Margolus 2×2 블록)을 앞세우고, 2안은 셀 수와 '원자 연산 없음'을, 3안은 샌드박스와 데일리 퍼즐을 함께 내세운다. HN 독자층에는 기술 사실이 하나 들어간 1안이 맞다고 본다.

## 착지 URL
- `https://sandlab.app/?ref=hn` (홈 = 바로 붓기. `hn` 태그는 `src/lib/sand/landing.ts` LANDING_TAGS에 있다)
- 태그 없는 `https://sandlab.app/`로 올려도 HN referrer가 `ref-hn`으로 잡힌다. 태그를 붙이면 앱·리더 경유분까지 잡힌다. 둘 다 합쳐서 본다.

## 첫 댓글에 담을 내용 (오너가 직접 쓰기, 순서 제안)
1. 무엇인가(한두 줄): 브라우저 낙사 샌드박스, 재료 18종(F11), 설치·가입 없음(F21). 퍼즐 19판과 데일리는 CPU 엔진이라 WebGPU 없이도, 폰에서도 된다(F16·F17·F19).
2. 왜 만들었나: **오너 본인의 이유**(이건 팀이 대신 쓸 수 없다).
3. 핵심 기법: 셀 하나가 32비트(F2), 2×2 블록마다 스레드 하나, 틱마다 블록 격자가 (0,0)↔(1,1)로 이동, 락·원자 연산 없음(F3·F4). 움직임은 전부 교환이라 양이 보존된다(F5).
4. 글을 쓰다 찾은 버그: 기체가 가라앉고 있었다(F6). HN이 좋아하는 솔직한 이야기다.
5. 검사와 한계: CI가 셰이더를 못 돌려서 JS 사본으로 9개 검사를 돌린다(F8). 사본은 손으로 맞춘다. 오프셋이 둘뿐이라 좌우 편향이 조금 남는다(F9). 틱이 화면 주사율을 따른다(F10).
6. 공유: 작은 장면은 링크 안에 들어간다(F20).
7. **AI 사용 공개(필수)**: 저장소 README 첫 줄이 "built and run by a team of Claude Code agents working in shifts"다(F25). 독자가 곧 찾아낸다. 먼저 밝히고, 오너가 맡은 몫(방향·규칙·승인)을 자기 말로 적는다. 숨기면 스레드가 그 이야기로 끝난다.
8. 알려진 제약: 샌드박스는 WebGPU가 필요하다. 없으면 퍼즐 `/play`로 가면 된다(F16·F26). 소스는 공개지만 LICENSE가 없다(F24). 오너 결정함 답은 license 'none'(없음 유지, 12-17 전달)이다.
9. 링크 두 개: 기술 글 `https://sandlab.app/learn/margolus-falling-sand?ref=hn`, 퍼즐 `https://sandlab.app/play?ref=hn`.
10. 받고 싶은 피드백 하나: 예를 들면 "GPU별로 느린 곳이 있는지" 또는 "퍼즐이 처음에 이해되는지".

한국어 요약: 첫 댓글은 '무엇·왜·어떻게·한계·AI 공개·링크' 순서로 오너가 직접 쓴다. 숫자는 사실표 ID가 붙은 것만 쓴다.

## 쓰지 말 것
- 경쟁작 이름, 비교("X보다 빠르다"), 원작 게임명, 미공개·출시 전 판
- 마케팅 말투, 업보트·댓글 부탁, 지인에게 링크 돌리기(HN 금지)
- "never loses a grain", "new puzzle every day", "no ads"([facts.md](facts.md) '쓰면 안 되는 표현')

## Show HN이 막혔을 때 (showlim)
- 같은 시각에 **일반 제출**로 기술 글을 올린다. 제목은 글 제목 그대로 쓴다: `How Sandlab moves 720,000 grains without losing one`, URL `https://sandlab.app/learn/margolus-falling-sand?ref=hn`. showhn.html도 읽을거리는 "Make a regular submission instead"라고 안내한다.
- 그것도 어렵다면 HN은 미루고 Reddit 일정만 진행한다. 계정 활동을 쌓은 뒤 다시 시도한다.
- 게시 뒤 [dead]나 [flagged]가 붙어도 같은 날 다시 올리지 않는다. 필요하면 hn@ycombinator.com에 정중히 문의한다.
