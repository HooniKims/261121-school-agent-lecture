# 학교 에이전트 강의 인수인계

2026-11-23 기준. 이 폴더를 Codex 또는 Claude Code에서 열고 [사용자 요구사항](AGENTS.md)을 먼저 읽으면 된다. 에듀테크 실증교사단 폴더에서 분리한 독립 작업본이다.

## 지금 이어받는 결과물

| 구분 | 현재 상태 |
| --- | --- |
| 로컬 작업본 | 본 강의 20장 60단계 · 멀티에이전트 심화 5장 15단계. 커밋하고 GitHub에 푸시한 뒤 공개 사이트에 배포했다. 로컬 서버(`npm run dev -- --ip 127.0.0.1 --port 8787`)에서 [1장](http://127.0.0.1:8787/#1)부터 본다. 방향키로 진행하고 O로 장 목록, N으로 강사 노트를 연다. |
| 공개본 | [schoolagent.alluser.kr](https://schoolagent.alluser.kr/)에 새 20장 판을 배포했다(커밋 `188b68a`, Worker 버전 `d3d56b26-1d85-4166-8fdd-be3a4730441e`). 이전 28장 판은 git 태그 `archive/28장-카드뉴스-회의록-체험학습`(커밋 `0dd6f40`)으로 보관했고, 당시 Worker 버전은 `f4ea1885-b637-4c9d-8fb4-f65624cd8cd0`이다. 되돌릴 때는 `npx wrangler rollback f4ea1885-b637-4c9d-8fb4-f65624cd8cd0`을 쓴다. |
| 강의 흐름 | 예시는 솔빛연습학교 카드뉴스 하나다. 1~2장 에이전트란, 3~4장 왜 만드나, 5~12장 만들어 쓰기(다섯 단계), 13~14장 정리, 15장 휴식, 16~20장 직접 해 보기. 총 120분이고 시간은 `public/course.js`의 `mainPlan`에 있다. |
| 다섯 단계 | ① 폴더에 자료 모으기(5장) ② 안내 문서 만들게 하기(6장, `AGENTS.md`가 생긴다) ③ 맡길 일과 조건 정하기(7장) ④ 시키고 고쳐 달라고 하기(8~11장) ⑤ 고쳐 준 말을 기억하게 하기(12장, `MEMORY.md`가 생긴다). 선생님이 입력하는 문장은 `public/make.js`의 `MAKE_SAY`가 원본이고 화면·활동지·검사가 이 값을 쓴다. |
| 실습 자료 | [연습 폴더 원본](demo/솔빛연습학교%20홍보)을 `authoring/scripts/build-practice-zip.sh`로 묶은 `public/practice.zip`, [활동지](public/workbook.html). 축제 안내 글은 압축 파일에서 학교 폴더 바깥에 둔다(5단계 뒤에 넣어 확인하는 글이다). |
| 교사용·참여자용 자료 | [강사용 진행안](강사용_진행안.md), 상세 강의안(`/handout.html`), 본편 PDF 20쪽(`public/school-agents-final.pdf`), 심화 PDF 5쪽(`public/advanced/multi-agent.pdf`) |
| 회의록 에이전트 | 본편의 주 예시에서 내렸다. [19장 둘째 화면](http://127.0.0.1:8787/#19.2)에서 Recordly 녹화본을 "같은 방법으로 다른 업무도 된다"는 예로 쓴다. [에이전트 폴더 원본](demo/회의록%20에이전트) · [녹화 기록과 재촬영 방법](Recordly%20촬영안.md) |
| 유튜브 영상 | [에이전트가 뭐예요? 학교에서 에이전트 활용하기](https://youtu.be/qAgNrtdnsM8)(9분 43초, 공개, 재생목록 ‘AI디지털 활용’). 20장 셋째 화면·장 목록 창·노션 ‘문창중학교(261123)’ 페이지에 이 주소를 넣었다. 슬라이드 쪽은 커밋 `e0f749d`까지만 했고 **푸시·배포 전**이라 공개 사이트에는 아직 없다. 대본·음성·녹화·합성 파일은 `video/`, 과정은 [제작 기록](video/제작기록.md). 다른 강의에도 쓰는 절차와 코드 전체는 저장소 밖 `/Volumes/exDisk/영상_제작_절차.md` 한 파일에 있다. |
| 레퍼런스 | 만들어 쓰는 순서의 바탕은 [딸깍 사장 영상](https://youtu.be/Qv3J47JUNOc)이다. [대본](reference/Qv3J47JUNOc-대본.txt), [장면 모음](reference/Qv3J47JUNOc-frames), [모션 상세](reference/딸깍사장-모션-상세.md). 에이전트의 정의와 책상 비유는 [원본 영상 분석](reference/영상%20분석.md)에서 왔다. |

## 11월 23일 오후 작업: 무엇, 왜, 어떻게 순서로 다시 짜기

사용자가 짚은 문제는 두 가지였다. 예시가 카드뉴스, 회의록, 체험학습 안내문으로 세 번 바뀌어 정신이 없다는 것, 그리고 개념 설명이 길어 "그래서 무엇을 하라는 건가"가 남지 않는다는 것이다. 영상에 있는 기억 파일 단계도 빠져 있었다. 그래서 예시를 카드뉴스 하나로 통일하고, 장마다 선생님이 입력할 문장 하나와 폴더에 생기는 것 하나를 보여 주게 바꿨다.

| 로컬 장면 | 발표자가 짚을 내용 | 수정할 파일 |
| --- | --- | --- |
| [3장](http://127.0.0.1:8787/#3) | 달마다 같은 말을 되풀이한다. 새 대화는 지난달에 한 말을 모른다. | 원고 `public/make.js`, 화면 `public/make-art.js`·`public/make-art.css` |
| [6장 셋째 화면](http://127.0.0.1:8787/#6.3) | 폴더에 `AGENTS.md`가 생겼다. 선생님이 모른다고 답한 학교 색은 ‘미정’으로 적혔다. | 같은 파일 |
| [7장 둘째 화면](http://127.0.0.1:8787/#7.2) | 조건 네 가지. 뒤의 둘은 하면 안 되는 일이다. | 같은 파일 |
| [9장](http://127.0.0.1:8787/#9) | 에이전트가 5번 카드를 스스로 두 장으로 나눈다(이전 4장의 화면 그대로). | `public/foundations.js`, `public/foundation-art.js` |
| [10장 셋째 화면](http://127.0.0.1:8787/#10.3) | 조건은 지켰지만 글자가 작고, 주소가 없고, 교직원 수는 빼고 싶다. 이 세 가지가 11장의 세 문장이 된다. | `public/make.js`, `public/make-art.js` |
| [12장 둘째 화면](http://127.0.0.1:8787/#12.2) | `MEMORY.md`에 두 줄만 적혔고 이번 글에만 해당하는 한 줄은 빠졌다. `AGENTS.md`에 읽으라는 줄이 생겼다. | 같은 파일 |
| [14장 둘째 화면](http://127.0.0.1:8787/#14.2) | 선생님이 입력한 다섯 문장. | 같은 파일 |

Codex가 스스로 읽는 파일은 `AGENTS.md`뿐이다. 그래서 기억은 폴더의 `MEMORY.md`에 두고 `AGENTS.md`가 그것을 읽게 한다. 영상(Claude 앱)의 `CLAUDE.md`와 `.claude/agent-memory/…/MEMORY.md`를 이렇게 옮겼다. **이 동작은 실제 ChatGPT 앱에서 돌려 확인하지 않았다.** 이 Mac의 Codex에는 내장 메모리 기능(`memories`)도 있지만 꺼져 있고 강의에서는 한 줄로만 언급한다.

작업은 셋이 나눴다. Claude가 구성과 원고를 쓰고 윤문 일곱 가지를 돌린 뒤 화면을 검수했다. 오른쪽 Codex가 새 열다섯 장의 화면과 검사 스크립트, 연습 폴더 압축 파일, PDF를 만들었다. Antigravity(Gemini)가 원고를 영상 대본과 대조해 검토했다. 지시서와 결과는 `_tasks/06a`~`06c`에 있다.

로컬에서 `npm test`, `agent-concepts-verify.cjs`, `agent-motion-qa.cjs`, `npm run check:deploy`가 통과했다. 60단계 캡처는 `authoring/make/check/`에 있다.

본편에서 빠진 원고와 화면(이전 3·5·6·8~10장, 회의록 11~16장, 체험학습 18~28장)은 파일에 그대로 있다. `index.html`에서 `opening.js`, `stage-middle.js/css`, `stage-end.js/css`는 빼도 본편이 뜨지만 아직 빼지 않았다. `public/room.html`(공동 작업방)은 체험학습용 그대로이고 본편에서 쓰지 않는다.

## 어디를 수정할까

| 바꾸려는 것 | 파일 |
| --- | --- |
| 채팅 입력과 응답 | 실제 대사를 담은 요소에 `data-chat="user"` 또는 `data-chat="assistant"`를 붙인다. `public/chat-typing.js`와 `public/chat-typing.css`가 한글 입력과 응답을 차례로 보여 준다. 앞 화면에서 이어지는 대사는 완성된 문장으로 둔다. [카드뉴스 대화](http://127.0.0.1:8787/#2) · [모둠 점검표 대화](https://schoolagent.alluser.kr/#21) |
| 강의 전체 순서, 휴식, 후반 학교 사례 배치 | `public/course.js`, `public/lesson.js` |
| 개념 장의 제목·단계별 자막·발문·강사 노트 | 기존 장은 `public/foundations.js`, 본편 7장과 심화 첫 장은 `public/concept-lessons.js` |
| 전반부 타이포그래피·모션·삽화 | 1~6장과 공통 화면은 `public/foundation-art.*`, 본편 8~10장과 심화 2~4장은 `public/foundation-late.*`, 1~6장의 카드뉴스 도식(앱 창, 탐색기, 카드 격자, 조건 꼬리표)과 카드 속 글은 `public/foundation-art.js`에 있다. 1장은 로봇이 돋보기로 왼손의 종이를 살피는 동안 오른팔도 서류함 위에서 종이를 함께 움직이는 10초 표지 영상(`public/art/foundation-cover-loop.mp4`, 재현 코드 `authoring/cover/build.py`)을 세 단계에 걸쳐 이어 재생하고, 2~5장은 페더 처리한 카드와 사진이 놓인 책상 그림(`public/art/cardnews/foundation-cardnews.webp`)을 움직인다. 장면별 페더 삽화는 `public/foundation-plates.*`와 `public/art/foundation-*.webp`에 있다. `node authoring/scripts/agent-motion-qa.cjs <URL>`로 96단계의 배경 모션과 전반부 다시 보기를 확인한다. |
| 본편 7장·심화 1장 GIF | `public/art/concepts/`에 단계별 GIF와 동작 줄이기용 WebP가 있다. 두 장의 생성 원화·프롬프트와 제작 코드는 `authoring/characters/concepts/`에 보관한다. |
| 후반 배경 삽화 | 본편 11~28장은 `public/applied-backdrops.js`와 `public/applied-backdrops.css`에서 장별 소품과 반복 동작을 정하고, `public/art/classroom/`에서 소품 원화를 불러온다. |
| 윤문 | 새 강의와 수정 작업은 [강의안 프롬프트](강의안%20프롬프트.md)와 [강의안 문체 가이드](강의안_문체_가이드.md)를 참고한다. [강의 원고 윤문 기록](_tasks/04-강의원고-윤문.md)에 단계별 수정 예가 있다. |
| 카드뉴스 사진·로봇 그림 | `public/art/cardnews/`의 사진 다섯 점, 배경 삽화, `robot-cards.webp`, `robot-ask.webp`. 프롬프트는 `authoring/cardnews/README.md`에 있고, 원화(`originals/`)와 검수 캡처(`check/`)는 이 Mac에만 두고 저장소에는 올리지 않는다. 예전 활동지 PDF(`public/examples/activity-*.pdf`)와 지우개 원화는 더 쓰지 않는다. |
| 본편 5장·심화 2~3장 캐릭터 원화와 GIF | `authoring/characters/runner/build.py`와 `authoring/characters/late/build.py`를 Python과 Pillow로 실행한다. `public/art/character-*.gif`와 모션 감소용 WebP가 생성된다. 조사·기획·검토 담당은 `authoring/characters/team/build.py`, 총괄이 결과를 회수하는 장면은 `authoring/characters/late/collect.py`로 재생성한다. 재생 순서는 `public/foundation-late.js`에서 정하며 `public/foundation-characters.js`가 각 인물의 대기·동작·완료 그림을 교체한다. |
| 11~16장 회의록 에이전트 만들기의 원고 | `public/build.js` |
| 11~16장의 탐색기·메모장·저장 창 모션, 영상 틀, 결과 강조 위치 | `public/build-art.js`, `public/build-art.css`, 영상과 그림은 `public/build/` |
| 화면에 입력되는 AGENTS.md 본문 | `demo/회의록 에이전트/AGENTS.md`와 `public/build-art.js`의 `AGENTS` 배열을 같은 내용으로 고친다 |
| 시연용 가상 자료(로고, 양식, 회의 녹음) 다시 만들기 | `demo/build/`의 `logo.html`, `audio.sh`, 양식은 `python3 demo/build/hwpx/build_minutes.py`. HWPX를 그림으로 확인할 때는 `node demo/build/tools/hwpx2png.mjs <hwpx 절대경로> <png>` |
| 15장 영상의 자르기·배속·빨간 강조 상자 | `authoring/recordly/cuts.env`, `authoring/recordly/boxes.tsv`를 고치고 `zsh authoring/scripts/build-demo-media.sh`. 이 명령이 영상, 첫·끝 장면, 대체 GIF(12fps, 가로 1040px), 16장 결과 그림을 함께 만든다. 상자 위치는 `authoring/scripts/find-box.py`로 잰다 |
| 슬라이드 조작과 후반부 화면 | `public/index.html`, `public/stage.js`, `public/opening.js`, `public/stage-middle.*`, `public/stage-end.*`, `public/stage.css` |
| 공동 작업방 및 저장 | `public/room.*`, `src/worker.js`, `test/rooms.test.js`. [운영 설명](README.md) |
| PPTX 제작용 화면과 검증 도구 | [90개 장면과 메타데이터](authoring/frames), [제작 스크립트](authoring/scripts). PPTX는 단계마다 움직이는 배경과 발표자 노트를 갖춘다. 화면 글자는 원래 크기로 보존하고 같은 배경 GIF는 여러 단계가 공유한다. 1장은 전체 화면 GIF, 7~8장은 원본 GIF 여섯 개와 장면별 배경·자막을 겹쳐 재생하고, 19장 2·3단계는 시연 GIF를 쓴다(`build-slide-gifs.sh`가 장면 캡처 위에 영상을 겹쳐 만든다). |

## 새 위치에서 실행

다음 명령은 프로젝트 루트에서 실행한다. 현재 Mac에서는 의존성이 설치돼 있다. 새 환경은 Node.js 22.12 이상에서 `npm ci`로 시작한다.

```sh
cd '/Volumes/exDisk/AI-Work/261121_학교에이전트강의'
npm run dev -- --ip 127.0.0.1 --port 8787
```

[로컬 첫 장](http://127.0.0.1:8787/#1)에서 발표를 열고, 공동 작업방도 같은 서버에서 확인한다. 다른 터미널에서 아래 명령으로 방 동작, 배포 설정, 전체 96단계를 확인할 수 있다.

```sh
npm test
npm run check:deploy
node authoring/scripts/agent-concepts-verify.cjs http://127.0.0.1:8787
node authoring/scripts/agent-motion-qa.cjs http://127.0.0.1:8787
```

## 강의 문구를 고친 뒤

[강의안 문체 가이드](강의안_문체_가이드.md)를 옆에 두고 각 장의 제목, 자막, 그림 속 설명을 함께 읽는다. 강사용 진행안은 `node authoring/scripts/refresh-agent-notes.cjs`로 동기화한다. 로컬 미리보기가 실행 중이면 다음 명령으로 각 장의 세 번째 화면을 한 쪽씩 담은 배포용 PDF를 갱신할 수 있다.

```sh
node authoring/scripts/export-final-pdf.cjs http://127.0.0.1:8787
node authoring/scripts/export-final-pdf.cjs http://127.0.0.1:8787/advanced/
pdfinfo public/school-agents-final.pdf
```

본편은 28쪽, 심화는 4쪽이며 각 PDF의 용량 한도는 5MB다. 로컬에서 수정한 파일과 공개 사이트에 배포한 버전은 구분해 기록한다.

## 보관용 PowerPoint를 다시 만들 때

과거 32장 순서의 PowerPoint는 보관본이다. 당시 화면을 다시 조립할 때는 저장된 캡처와 템플릿을 사용한다.

```sh
python3 authoring/scripts/export-course-pptx.py
python3 authoring/scripts/verify-course-pptx.py
```

공개 자료는 본편과 심화 PDF다. 화면을 고치면 해당 과정의 PDF를 갱신한다. `npm run deploy`로 두 과정을 기존 Worker에 함께 배포한다.

## 11월 23일 저녁 작업: 10분 유튜브 영상

슬라이드에서 핵심만 뽑아 내 목소리(일레븐랩스 `HooniKim Voice`, 설정 B)로 읽힌 영상을 만들어 올렸다. 분담은 Claude가 계획·대본·윤문·음성·실제 앱 촬영·장면 자르기·검수, Codex가 영상 모드(`?video=1`)·슬라이드 녹화·합성·유튜브 올리기, Gemini가 대본 검토였다.

- 다시 만들기: `node video/scripts/segments-src.cjs` → `python3 video/scripts/tts.py` → `python3 video/scripts/cut-app-clips.py` → `node video/scripts/record-slides.cjs` → `video/scripts/build-video.sh`. 문장 하나를 고치면 그 토막만 `--only`로 다시 녹화한다.
- 키는 `.env`(`ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID`)에 있다. 일레븐랩스 계정의 API 키는 `hoonikim` 하나만 남겼다.
- 저장소에 없는 것(외장 드라이브에만 있음): 음성 `video/audio/`, 앱 녹화 원본 `video/raw/app-full.mp4`, 앱 장면 `video/clips/*.mp4`, 완성본·썸네일·유튜브 문구 `video/out/`, 실제 실행 결과 `video/demo-result/`.
- 자막은 화면에 구웠다. 유튜브에 자막 파일은 올리지 않는다(겹친다). 설명에 합성 음성 고지는 넣지 않기로 사용자가 정했다.

**실제 ChatGPT 앱에서 다섯 문장을 돌려 본 결과**(촬영 겸 검증). 5단계는 원고대로였다. `MEMORY.md`에 두 줄만 적혔고, 새 대화에서 축제 안내 글만 줬더니 처음부터 큰 글씨와 문의처가 들어갔다. 원고와 다른 점은 두 가지다.

1. 2단계 첫 문장 "이 폴더의 파일을 살펴보고 안내 문서를 만들어 줘…"를 앱이 학교 안내문으로 알아듣고 되물었다. "네가 일할 때 먼저 읽을 안내 문서, AGENTS.md로"라고 답해야 했다.
2. 1단계 폴더 고르기는 실제로는 새 프로젝트를 만들고 폴더를 추가한 뒤 "이 폴더를 신뢰할까요?"에 답한다. 슬라이드 5장 그림은 "입력창 아래에서 폴더를 연다"이다.

## 다음 세션의 출발점

1. **사용자 결정 대기**: 위의 두 가지 차이에 맞춰 `MAKE_SAY.guide`(화면·활동지·검사의 원본)와 5장 그림을 고칠지 묻는다.
2. **푸시·배포**: 커밋 `e0f749d`(20장 영상 주소, 영상 모드)와 그 뒤 기록 커밋을 사용자가 말하면 푸시하고 `npm run deploy`로 배포한다.
3. 유튜브 재생목록 ‘AI디지털 활용’의 설명이 예전 문구(“…에튜테크 활용에 관한 영상”, 오타 포함) 그대로다. 고칠지 묻는다.
4. 윈도우 PC에서 공개 주소의 `practice.zip`을 내려받아 풀고 한글 파일 이름이 깨지지 않는지 확인한다.
5. 19장 둘째 화면의 회의록 영상은 첫 장면이 거의 흰색이다. 결과가 보이는 장면부터 재생하도록 자르면 좋다.
6. 쓰지 않는 스크립트와 `room.html`, 이전 28장 판인 보관용 PowerPoint를 정리하거나 새로 만들지 사용자에게 묻는다.

## 다른 학교 연수 · 행사 준비 에이전트

발표 주소는 `/event/`다. 기존 강의의 장 목록에서도 들어갈 수 있다. Herdr 우측 Gemini가 `public/event/content.js` 원고를, 우측 Codex가 같은 폴더의 발표 화면을 담당한다. 활동지 `/event/workbook.html`는 16~20장의 입력 문장과 확인할 것을 같은 원고에서 읽는다. `demo/학교 행사 실습/`을 ZIP으로 묶을 때 숨은 폴더 `.agents/skills/`를 포함한다. 학부모 메시지 스킬은 수강자가 직접 만든다.

2026-11-28 로컬 실습에서 Codex로 6월 회의의 다섯 초안을 만든 뒤 강당을 체육관으로 변경했다. 브라우저에서 연 두 포스터는 `/event/examples/poster.html`, `/event/examples/poster-revised.html`에 있다. 다른 폴더에서 9월 회의로 다섯 스킬을 다시 사용했다. 작업 폴더 권한에서 `.agents` 쓰기가 제한되면, 일반 폴더에 만든 `parent-message/SKILL.md`를 교사가 `.agents/skills/` 안에 폴더째 옮긴다. 연수판의 활동지와 발표 화면은 같은 입력 문장을 사용한다.

행사판의 각 클릭 단계에는 `public/event/motion-a.*`(1~10장)와 `motion-b.*`(11~20장)의 작업 장면이 있다. 수업 중 부탁하는 장면은 `prompt-motion.js`가 활동지 원문의 해당 입력을 골라 ChatGPT 대화창에 재생한 뒤 결과 장면을 연다. 한글 조합·스트리밍은 본편의 `public/chat-typing.js`를 공유한다. R 키로 현재 장면을 다시 볼 수 있다. 화면 전개는 수도여고·등촌중 바이브코딩의 tool-chat, 에이전트 강의의 자료 조립 장면, 딸깍사장 원본의 입력과 결과 전환을 참고했다.

행사판의 교사 입력 원본은 이제 각 클릭 단계의 `content.js → steps[].turns[]`다. 요청 한 개마다 발표 주소 `#장.단계.p1`, `.p2`가 생기고 응답이 끝나도 대화창이 남는다. 발표자가 다음으로 넘기면 후속 요청 또는 `.result`의 결과 장면을 연다. 활동지와 발표자 입력 목록도 같은 배열을 읽는다.

행사판 전체 무대의 배경은 `public/event/scenery.css`에서 관리한다. `deck.js`의 scenes에서 각 장의 원화와 빛 종류를 지정한다. 입력과 결과 사이에는 배경을 계속 재생하고, 장이 바뀔 때만 원화를 겹쳐 전환한다. 동작 줄이기에서는 정지 원화와 페더 마스크를 쓴다.

## 학부모총회 사례로 바꾼 행사판

`/event/`는 1학기 학부모총회 준비 회의에서 안내 자료 다섯 가지와 총회 당일 발표 사이트를 만드는 연수다. 시작 폴더에는 스킬 다섯 개가 있고, 수강자가 학부모 메시지 스킬을 추가한다. 11장에서는 포스터를 만든 뒤 `발표슬라이드.html` 제작을 요청하고 완성본을 열어 발표한다. 19장에서는 실습자가 같은 과정을 해 본다. 원본 회의 기록은 `demo/학교 행사 실습/`에 있다.

총회 표지, 학교 교육활동, 학급 운영, 질의응답을 담은 네 장은 `/event/examples/presentation.html`에서 시연한다. 장소 변경 후에는 `presentation-revised.html`을 쓴다. `authoring/총회발표/발표.html`을 편집하고 `python3 authoring/총회발표/build.py`를 실행하면 글꼴과 원화를 포함해 오프라인에서도 열리는 두 HTML을 만든다.

실습 ZIP의 presentation-site/assets/발표틀.html에는 발표 조작, 글꼴, 페더 삽화와 비어 있는 안건 자리가 들어 있다. 2학기 회의 메모로 이 스킬을 실제 실행해 만든 결과는 `/event/examples/second-semester.html`(3장)이며 20장의 예시 링크에서 연다.
