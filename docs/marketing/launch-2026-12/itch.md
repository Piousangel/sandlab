# itch.io 페이지 초안 (계정·업로드는 오너, 공개는 한 번만)

## 먼저 정할 것: 업로드 방식 (오너·팀 결정)
itch.io 문서(12-12 원문 확인)에 따른 선택지는 둘이다.

| 방식 | 장점 | 위험 |
|---|---|---|
| A. 외부 링크 페이지(sandlab.app으로 안내) | 오늘 바로 만들 수 있다. 엔지니어링 0 | quality-guidelines는 "Avoid only uploading keys or links to other stores"라고 하고, 어기면 "remove your page from itch.io's discovery index" 될 수 있다. 직접 URL은 계속 열린다 |
| B. HTML5 ZIP 업로드(브라우저 실행) | 탐색 목록과 태그 페이지에 정상 노출 | `index.html`을 넣은 ZIP이어야 하고 절대경로는 안 된다(html5 문서의 흔한 실수). Next 정적 산출물은 `/_next/` 절대경로라 따로 빌드해야 한다. 갤러리 API는 동작하지 않는다. WebGPU가 itch iframe 안에서 도는지 미확인. 엔지니어링 카드가 필요하다 |

권고: **런칭 주는 A**로 가고, itch에서 유입이 보이면 B(퍼즐만 담은 정적 묶음)를 별도 카드로 만든다. 출처는 https://itch.io/docs/creators/quality-guidelines , https://itch.io/docs/creators/html5 이다.
- 첫 공개 때만 Most Recent 목록에 오르고 다시 오르지 않는다("It can not be put on the top of the Most Recent page again"). **문안·이미지·링크를 다 채운 뒤 한 번에 공개**한다.
- AI 공개 항목: itch는 생성형 AI 콘텐츠를 밝히라고 한다(quality-guidelines). 이 사이트는 코드 대부분을 AI 코딩 에이전트가 썼고(F25) 페이지 문안도 AI 초안이다. 이미지와 영상은 실제 엔진 캡처다. 양식이 묻는 항목에 사실대로 답한다(정확한 항목명은 미확인).

## 페이지 필드 (영어)
- **Title**: `Sandlab`
- **Project URL**: 오너 계정 아래 `sandlab` (예: `<owner>.itch.io/sandlab`)
- **Short description or tagline**: `Falling sand in your browser: 18 materials, plus physics puzzles that run on phones.`
- **Classification**: Games / **Kind of project**: HTML(B) 또는 Downloadable 없이 외부 링크(A)
  - **12-17 Draft 확인 결과**: Kind of project 선택지에 외부 링크가 없다(Downloadable·HTML·Flash·Java applet·Unity ≤ 5.3). 그래서 방식 A는 **Downloadable + Uploads의 Add External file**로 한다. 주소 `https://sandlab.app/?ref=itch`, 표시 이름 `Play in your browser (sandlab.app)`, 플랫폼 체크 없음. External links만 두면 접힌 "More information" 칸에 들어가 거의 보이지 않는다.
- **Release status**: Released
- **Pricing**: No payments
- **Genre**: Simulation
- **Tags (10개 이하)**: `falling-sand`, `sandbox`, `physics`, `cellular-automata`, `webgpu`, `simulation`, `puzzle`, `pixel-art`, `relaxing`, `browser`
- **External links**(Metadata, 종류: Source만 `Source code`, 나머지 `Other`): `Play in your browser — https://sandlab.app/?ref=itch`, `How it works — https://sandlab.app/learn/margolus-falling-sand?ref=itch`, `Source — https://github.com/Piousangel/sandlab`
- **Cover image** 630×500: `docs/marketing/images/2026-12/itch-cover-630x500.jpg` (실제 엔진 캡처)
- **Screenshots** 3~5장: `lava-meets-water.jpg`, `gunpowder-fuse-wood.jpg`, `acid-through-metal.jpg`, `puzzle-1-1-run.jpg`(전부 `docs/marketing/images/2026-12/`)
- **Gameplay video**: itch는 YouTube·Vimeo 링크만 받는다. 오너 채널이 없으면 비워 둔다.
- **AI 공개**: Yes + Text & Dialog + Code(Graphics·Sounds 체크 안 함). **Statement of AI usage**: `Code and page text were written with the help of AI coding assistants. Every image on this page is a real capture of the game; no AI-generated art or sound is used.`

## 본문 (Description)
> **Pour something. It reacts.**
>
> Sandlab is a falling-sand sandbox that runs in your browser. Pick a tube, drag on the glass, and watch 18 materials fall, flow, burn and react: lava meets water and leaves stone and steam, acid eats through metal, gunpowder carries fire along a trail.
>
> **Two ways to play**
> - **Sandbox** (needs a browser with WebGPU, such as recent Chrome or Edge on desktop): a 1200×600 grid, three brush sizes, and scenes you can share as a link.
> - **Puzzles** (work on phones, no WebGPU needed): 19 levels where you get one tool and a few moves, press Run, and the simulation decides. A daily puzzle is the same for everyone on a given day (UTC).
>
> **How it works**
> The sandbox is a WebGPU compute shader. The grid is cut into 2×2 blocks, each GPU thread owns one block, and the blocks shift every tick, so no two threads ever write the same cell. Every move is a swap, so material is only created or destroyed by reactions. The full write-up, with the tests, is linked below.
>
> No signup, no install. It plays at sandlab.app; the "Play in your browser" link below opens it.
>
> *Made with AI coding assistance; every image and clip on this page is a real capture of the game.*

한국어 요약: 첫 줄은 사이트 문구 'Pour something. It reacts.'를 그대로 쓴다. 샌드박스(WebGPU 필요)와 퍼즐(폰 가능, 19판, 데일리)을 나눠 설명하고, 기술 한 문단과 AI 도움 공개를 붙였다. 근거 F1·F3·F5·F11·F13~F17·F19·F21·F25·F27. 'recent Chrome or Edge on desktop'은 예시이고, 다른 브라우저 지원은 버전마다 다르다. 방식 A를 고르면 마지막 문장에 맞춰 상단 'Play' 버튼을 외부 링크로 둔다.
