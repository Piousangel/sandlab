# 오너 승인 묶음 — 12월 런칭 (한 장)

> **12-17 갱신**: 번호로 승인하는 게시 목록은 [posting-list-1217.md](posting-list-1217.md)다(허브와 합친 표, 승인 문장 한 줄). 아래 표의 12-15·12-16·12-17 SNS 칸은 올리지 못했고 뺀다. 오너 결정함 답(12-17 전달): r/proceduralgeneration 'later'(12-28 칸은 반응을 보고 따로), 라이선스 'none'(요청 4 = 없음 유지, FAQ 9 그대로), 테스터 모집 'sns'(허브).

**목표: 외부 유입 주 22 → 150(landing 세션 기준, 아래 '성공 지표').** 판정일은 12-29(화)이고, 런칭 주 12-22~28의 7일로 본다.
게시는 전부 오너 계정에서 오너가 승인한 뒤에만 한다. 팀은 초안과 소재만 만들었다. 외부 게시·가입·업로드는 0건이다.

## 무엇을, 언제, 어디에 (ET = KST − 14시간)
| 날짜 | KST | 미 동부(ET) | 어디 | 무엇 | 문서 |
|---|---|---|---|---|---|
| 12-15 화 | 23:00 | 화 09:00 | Bluesky | 기술 글(GPU 2×2 블록) + 이미지 | [sns.md](sns.md) |
| 12-16 수 | 12:30 | 화 22:30 | Threads | 1-1 공략 + 이미지 | sns.md |
| 12-17 목 | 23:00 | 목 09:00 | Bluesky | 재료 글(화약) + 이미지 | sns.md |
| 12-18 금 | 12:30 | 목 22:30 | Threads | 재료 글(용암+물) + 이미지 | sns.md |
| 12-19 토 | 23:00 | 토 09:00 | Bluesky | 데일리 + 이미지 | sns.md |
| 12-20 일 | 12:30 | 토 22:30 | Threads | 데일리 + 이미지 | sns.md |
| 12-15·12-18 저녁 | — | — | — | 오너 사전 확인 세션 A·B(아래 '오너 사전 확인 시트') | — |
| 12-21 월 | 22:00 | 월 08:00 | itch.io | 페이지 공개(한 번만) | [itch.md](itch.md) |
| **12-22 화** | **22:30** | **화 08:30** | **Hacker News** | **Show HN + 첫 댓글(오너가 직접 씀)** | [show-hn.md](show-hn.md) |
| 12-23 수 | 22:00 | 수 08:00 | r/cellular_automata | 영상 + 기술 댓글 | [reddit.md](reddit.md) |
| 12-26 토 | 23:00 | 토 09:00 | r/webgpu | 기술 글(모더레이터 허락이 있을 때만) | reddit.md |
| 12-27 일 | 23:00 | 일 09:00 | r/WebGames | 퍼즐 링크 게시물 | reddit.md |
| 12-28 월 | 22:00 | 월 08:00 | r/proceduralgeneration | 선택. 앞 반응을 보고 결정 | reddit.md |

같은 계정 다른 사이트 일정(허브 quickminigames.site, 오너 결정 12-13, #410):
- 12-20 일 23:00 KST(일 09:00 ET): 허브 r/WebGames. 같은 서브에 7일 간격을 두려고 샌드랩 r/WebGames는 12-27에 올린다.
- 12-29 화 22:00 KST(화 08:00 ET): 허브 Show HN(같은 HN 계정).

- 오너가 직접 올리는 게시(HN·Reddit·itch)는 허브까지 합쳐 하루 1건 이하다. 12-20은 샌드랩 Threads(12:30)와 허브 r/WebGames(23:00)가 같은 날이라, Threads는 대기열 방식 A(옮기는 PR 머지만, 오너 요청 7)로 올리기를 권한다.
- 시각을 고른 이유: Show HN 3.2만 건(2026-03~11, HN Algolia API로 조사 에이전트가 집계, 12-12)을 보면 시각 차이는 작고(50점 도달 평일 정오~15시 ET 3.8%, 주말 4.0~4.2%), 내용과 응대가 더 중요하다. 그래서 **오너가 2시간 깨어 있을 수 있는 KST 밤 = 미국 아침**으로 잡았다. 크리스마스(12-24·25)는 비웠다.
- 대비안: 12-22에 사정이 생기면 HN을 12-26(토) 23:00 KST(토 09:00 ET)로 옮긴다. 12-26은 허브 일정(12-20·12-29)과 겹치지 않는다. **대신 Reddit 두 곳도 하루씩 밀린다.** r/webgpu는 12-27(일) 23:00 KST(일 09:00 ET), r/WebGames는 12-28(월) 23:00 KST(월 09:00 ET)다. r/proceduralgeneration(선택)은 12-28이 r/WebGames, 12-29가 허브 HN이라 12-30(수) 22:00 KST(수 08:00 ET) 이후로 미루거나 건너뛴다.
- 순서: HN이 가장 크고 한 번뿐이라 먼저 올린다. Reddit은 HN 피드백을 반영해 하루 한 곳씩 올린다(모두 `?ref=reddit`이라 날짜로 서브를 구분한다).
- 팀 선행 조건: #412 공유 카드가 배포돼 있어야 한다(Reddit·itch·Bluesky 미리보기). #414 무GPU 대체 화면이 동결 때문에 배포되지 못하면, 첫 댓글과 r/WebGames에서 퍼즐(`/play`, CPU)로 안내한다(이미 초안에 반영).

## 런칭 창 (D-1213-01) — 12-19~12-23 머지 순서
main 머지마다 배포된다(`deploy.yml:5-8`). 그래서 HN 앞뒤로 무엇이 배포될 수 있는지를 시각으로 묶는다. 기준은 바꾸지 않는다.

| KST | 무엇 | 그동안 머지 |
|---|---|---|
| 12-19 09:00~15:00 | `PREVIEW_LOCK=<출시 후보 SHA>` PR 머지 → 2-8 배치 측정 시작 | 평소대로 |
| 잠금 ~12-22 15:00(≤72h) | 오너 배치 슬롯은 12-21 12:00까지 | 세 경로(`src/lib/spill`·`src/ui-next`·`src/components`) 0. 잠금 중 세 경로 핫픽스 = 출시 검사 실패(`scripts/checks/pr-guard.mjs:294`) → 아래 '안 되면' |
| 12-22 09:00~15:00 | #218 칸(오너 12-22 버튼 뒤 머지) | #218 |
| **12-22 15:00** | **컷.** main `PREVIEW_LOCK=1`. 안 되면(#218 미완·무응답, 잠금 중 핫픽스가 필요) 미리 리뷰해 둔 LOCK=1 PR을 머지하고(핫픽스는 그 뒤) 2-8은 다음 배치 | LOCK=1 PR |
| 12-22 15:00~12-23 12:00 | **동결.** Show HN 22:30이 이 안에 있다 | revert·단일 원인 핫픽스·문서만. CF 롤백 뒤에는 revert 전 머지 0 |
| 12-22 15:30 | 사실표 고정 칸(아래) | 다르면 문서 PR 1건 |
| 12-23 12:00~ | D-1211-02 '12-22 뒤' 대기열을 연다 | 평소대로 |

### 사실표 고정 칸 (12-22 15:30, 15:00 머지의 deploy가 끝난 뒤)
- 먼저 `gh run list -R Piousangel/sandlab --workflow deploy.yml -L 1`이 success인지 본다.
- F17(공개 판 수) = 라이브 `/play` 판 링크 수: `curl -sL "https://sandlab.app/play?ref=qa" | grep -oE 'href="/play/[0-9]+-[0-9]+/?"' | sort -u | wc -l` (12-13: 17)
- F19·faq 7(데일리 풀 길이) = 그날 main의 `src/lib/spill/client/daily.ts` 풀: `git fetch -q origin main && git show origin/main:src/lib/spill/client/daily.ts | grep -E "^export const DAILY_POOL_[A-Z0-9]+ = \[" | grep -oE "'[0-9]+-[0-9]+'" | sort -u | wc -l` (12-13: 9, #421이 들어가면 16)
- 다르면 그 자리에서 문서 PR 1건(동결 창 허용): facts.md F17·F19, faq 7, 초안의 같은 숫자. 고칠 곳 찾기: `grep -rnE '17 (puzzle )?levels|17판|9판|9 (first-world )?levels' docs/marketing/launch-2026-12 --exclude=APPROVAL.md`

## 게시 뒤 2시간 응대 요령
1. 게시 후 5분 안에 첫 댓글을 단다. **HN은 글·답글 모두 오너가 직접 쓴다**(AI 글 금지 규칙). [faq.md](faq.md)는 사실 확인용 메모다.
2. 처음 2시간은 자리를 지킨다. 새 댓글에는 15분 안에 답한다. 그 뒤로는 하루 2~3번 들른다.
3. 비판에는 "고맙다 → 사실 → 한계 인정" 순서로 답한다. 방어하지 않는다. 경쟁작과 비교해 달라고 하면 이름을 대지 않고 우리 방식만 설명한다. AI 사용 질문에는 바로 그렇다고 답한다(FAQ 8).
4. 업보트 부탁, 지인 동원, 부계정, 제목을 거듭 고치는 것, 같은 날 재게시는 모두 하지 않는다. [dead]가 붙으면 hn@ycombinator.com에 정중히 문의한다.
5. 버그 제보는 브라우저·OS·GPU·URL을 받아 이슈로 남긴다. **P0(빈 화면·전 페이지 오류)는 이 순서**: ① 오너가 Cloudflare 롤백(dash.cloudflare.com → Workers & Pages → `sandlab` → Deployments → 직전 버전 ⋯ → Rollback) ② Slack #sandlab에 한 줄(`P0 CF 롤백함 — revert 전 머지 0`) ③ 팀이 원인 PR의 revert PR. 롤백 뒤 revert 머지 전에는 다른 머지 0(문서 포함): main 머지마다 배포돼(`deploy.yml:5-8`) 롤백이 덮인다. `SANDLAB_UI` 롤백은 쓸 수 없다(`next.config.ts:14-15`가 빌드를 멈춘다).
6. **갤러리 감시**: 30분마다 `/gallery` 새 업로드를 본다. 신고·숨김 기능이 없고, 운영 D1 삭제는 오너만 할 수 있다(에이전트 금지).
7. 숫자: 실시간은 Cloudflare 대시보드(오너)로 본다. 팀은 다음 날 지표 파일의 '유입 태그(?ref=)·referrer 분류' 줄로 채널별 유입을 확인한다.
8. 판 질문은 [faq.md](faq.md) '답하지 말 것'의 블라인드 3줄을 따른다: 미출시 판 답 0, 공개 판 풀이 질문은 `/play/<id>/guide` 링크, 오너가 풀이 글 0.

## 성공 지표
- 기준선은 12-12 지표 파일의 7일 외부 landing 22(google 14·bing 4·ddg 2·facebook 1·other 1)이다. direct와 `tag-qa`는 뺀다. 이 22는 고유 기기 수가 아니라 **landing 세션 수**다: landing은 세션당 1회 보내는 이벤트이고(`src/lib/sand/landing.ts` 머리말), 지표 줄은 그 이벤트를 출처별로 더한 값이다(`scripts/daily-metrics.mjs:128-131`).
- 판정(12-29): 주 **150 이상이면 성공**, 50~149면 부분 성공(재게시나 다른 채널 검토), 50 미만이면 실패(채널별 원인 기록). D-1212-01의 '팀 기기 제외 외부 유입 고유 기기' 줄이 지표 파일에 생기면 그 줄을 쓰고, 없으면 landing 분류 합을 대리값으로 쓰고 그렇다고 적는다.
- 채널 태그: `hn`·`reddit`·`bluesky`·`threads`는 분류 목록에 있다. `itch`는 없어서 `tag-other`로 잡힌다. 같은 주에 `other` 태그를 쓰는 채널은 itch뿐이라 그대로 읽는다. `src/lib/sand/landing.ts` 목록에 `itch`를 넣는 한 줄 코드 PR은 후속으로 따로 낸다(이 PR은 문서만 바꾼다).

## 오너 요청 (오너만 할 수 있는 것)
1. [ ] 이 묶음 승인(일정·채널·초안). 빼거나 바꿀 항목을 PR에 코멘트로 남긴다.
2. [ ] HN 계정이 Show HN을 올릴 수 있는지 확인(showlim 제한, 12-17까지). 안 되면 같은 시각에 기술 글을 일반 제출한다.
3. [ ] Reddit 4곳의 규칙을 로그인 상태로 확인(reddit.md 체크칸, 12-20까지). 팀은 403 때문에 원문을 못 봤다. r/webgpu에 허락이 필요하면 게시 3일 전인 12-23까지 모드메일을 보낸다.
4. [x] 라이선스 결정: 'none'(없음 유지, 오너 결정함 답 12-17 전달). FAQ 9·F24 그대로. 저장소 Website 칸은 이미 `https://sandlab.app`이다(12-13 `gh repo view` 확인).
5. [ ] Threads 시크릿 최신화 확인(지표 파일 "새 토큰 발급" 안내, sns.md, 12-15까지).
6. [ ] itch.io 계정과 페이지 생성(방식 A 권장, itch.md, 12-20까지 초안 저장). AI 공개 항목에 사실대로 답한다.
7. [ ] SNS 게시 당일: 그날 JSON을 `docs/marketing/queue/`로 옮기는 PR을 머지(A)하거나 앱에서 직접 올린다(B).

## 오너 사전 확인 시트 (요청 2~6, D-1213-01 '사전 확인 2회')
메인 세션이 오너와 같이 진행할 때 그대로 쓰는 대본이다. 오너 손은 로그인·비밀번호·최종 클릭만이다. 화면 찾기·값 입력·결과 기록은 팀이 한다. 팀은 외부에 로그인·제출·가입하지 않는다. 시크릿 값은 채팅·명령줄·캡처에 나오지 않게 하고, `gh secret list`는 갱신일만 본다. URL 뒤 괄호는 12-13 curl GET 상태다(로그인·제출 0).
마감: ⑤ ≤12-15 · ② ≤12-17 · ③⑥④ ≤12-20 · r/webgpu 모드메일 ≤12-23.

### 세션 A — 12-15(화) 저녁: ⑤ Threads → ② showlim
**A1. ⑤ Threads 시크릿** (첫 Threads 게시 12-16 12:30)
- 팀 준비(세션 전): `grep "Threads 토큰" docs/daily/metrics/2026-12-15.md`, 갱신일 `gh secret list -R Piousangel/sandlab --json name,updatedAt -q '.[]|select(.name=="THREADS_ACCESS_TOKEN")|.updatedAt'`(12-13: 2026-11-17T03:04:57Z).
- 판정: '갱신 성공'이면 교체 0, 오너 동작 없음. 장기 토큰은 60일이고 만료 전 토큰만 갱신된다(Threads 문서 long-lived-tokens). 매일 성공 = 저장된 토큰이 살아 있다. 11-17 등록 + 60일로 셈해도 마지막 Threads 게시(12-20)보다 뒤다. '갱신 실패'면 아래 교체.
- 교체 때만 열 URL: https://developers.facebook.com/apps/ (200)
- 오너 손: Meta 로그인 → 앱의 Threads 사용 사례에서 새 장기 토큰 발급 → 복사 버튼(메뉴 이름 미확인, 메인 세션이 같이 찾는다). 이어서 오너가 직접 `! pbpaste | gh secret set THREADS_ACCESS_TOKEN -R Piousangel/sandlab`, `! pbcopy < /dev/null`(클립보드 비움). 막히면 별도 터미널에서 `!` 없이. 토큰을 채팅·명령줄에 붙여 넣지 않는다.
- 팀 확인: 위 갱신일이 오늘로 바뀜(교체했을 때) · 다음 날 지표 파일 '갱신 성공' · 12-16 게시 뒤 `git pull -q && jq -r '.[]|select(.date=="2026-12-16" and .channel=="threads")|.status' docs/marketing/posted.json` = `posted`.

**A2. ② HN showlim**
- 열 URL: https://news.ycombinator.com/login (200) → https://news.ycombinator.com/submit (200) → https://news.ycombinator.com/showlim (200)
- 오너 손: 로그인(비밀번호)만. submit 화면은 읽기만 하고 **제출 버튼은 누르지 않는다.**
- 팀 준비: 볼 것 두 가지(submit 화면에 Show HN 제한 안내가 있나, 계정 이름이 `sandlab`과 다른가). 제목 후보·착지 URL·막혔을 때 안은 [show-hn.md](show-hn.md). 붙여 넣을 본문은 없다(HN AI 글 금지).
- 팀 확인(계정 상태는 밖에서 못 봐 명령 없음): 오너 답(가능·제한·안내 없음)을 요청 2에 적는 문서 PR. 제한이면 12-22 칸을 show-hn.md '막혔을 때'(일반 제출)로 확정. 안내가 없으면 12-22에 Show HN으로 내고, 제출 뒤 showlim으로 가면 그 자리에서 일반 제출로 바꾼다.

### 세션 B — 12-18(금) 저녁: ③ Reddit 4곳 → ⑥ itch → ④ 라이선스
**B1. ③ Reddit 규칙**
- 열 URL: https://www.reddit.com/login/ (200). 서브마다 `https://www.reddit.com/r/<서브>/about/rules/`(301 → `/mod/<서브>/rules/` 200)와 사이드바 `https://www.reddit.com/r/<서브>/`(200). 서브 = cellular_automata · webgpu · WebGames · proceduralgeneration.
- 오너 손: 로그인(비밀번호). r/webgpu가 사전 허락을 요구하면 모드메일 '보내기' 한 번.
- 팀 준비: [reddit.md](reddit.md) 서브별 체크칸(AI 글 금지 여부 포함)을 메인 세션이 같은 화면에서 읽어 부른다. 모드메일 문안(reddit.md 2절), 화면 https://www.reddit.com/message/compose/?to=r/webgpu (200).
- 팀 확인: 결과를 reddit.md 체크칸에 적는 문서 PR(12-20까지). 어긋난 서브는 일정표에서 뺀다. r/webgpu 허락이 게시 전까지 없으면 12-26 칸은 건너뛴다.

**B2. ⑥ itch.io 초안** (공개는 12-21 22:00 한 번)
- 열 URL: https://itch.io/game/new (302 → 로그인)
- 오너 손: 가입 또는 로그인(이메일·비밀번호). 맨 끝에 Visibility **Draft**로 저장 한 번. Public은 누르지 않는다(첫 공개 때만 Most Recent에 오른다).
- 팀 준비: [itch.md](itch.md) 필드 값 전부(방식 A, 태그 10개, 외부 링크 3개, 본문), 표지 630×500·스크린샷 4장(`docs/marketing/images/2026-12/`), AI 공개 답(코드 대부분 AI 에이전트, 문안 AI 초안, 이미지·영상은 실제 캡처). 입력은 메인 세션, 오너는 확인.
- 팀 확인: `curl -s -o /dev/null -w '%{http_code}\n' "https://<오너>.itch.io/sandlab"` → 공개 전 404(초안이 새지 않음, 예상), 12-21 22:00 공개 뒤 200.

**B3. ④ 라이선스** (고르는 것은 오너)
- 열 URL: https://choosealicense.com/ (200, 비교) → https://github.com/Piousangel/sandlab/new/main?filename=LICENSE (302 → 로그인. 파일 이름이 LICENSE면 'Choose a license template' 버튼이 뜬다)
- 오너 손: 라이선스를 고른다. 커밋 창에서 **'Create a new branch for this commit and start a pull request'** → 'Propose changes' → 'Create pull request'. main에 바로 커밋하지 않는다(main 커밋 = 배포). 정하지 않으면 '없음 유지'라고만 말한다(FAQ 9 그대로).
- 팀 준비: 고르지 않는다. 결과에 따라 고칠 곳만 든다: F24, faq 9, show-hn 첫 댓글 8번.
- 팀 확인: PR CI 초록 → 리뷰 루틴 머지 → `gh repo view Piousangel/sandlab --json homepageUrl,licenseInfo` = homepageUrl `https://sandlab.app`(12-13에 이미 맞음), licenseInfo가 null이 아님 → F24·faq 9·show-hn 8번 문서 PR.
