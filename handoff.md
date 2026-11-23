# 학교 에이전트 강의 인수인계

2026-11-23 기준. 이 폴더를 Codex 또는 Claude Code에서 열고 [사용자 요구사항](AGENTS.md)을 먼저 읽으면 된다. 에듀테크 실증교사단 폴더에서 분리한 독립 작업본이다.

## 지금 이어받는 결과물

| 구분 | 현재 상태 |
| --- | --- |
| 공개 강의 | [본 강의 28장](https://schoolagent.alluser.kr/) · [멀티에이전트 심화 4장](https://schoolagent.alluser.kr/advanced/). 방향키로 진행하고 O로 현재 과정의 장 목록, N으로 강사 노트를 연다. |
| 공개본 | 본편은 84단계, 심화는 12단계다. 각 과정의 마지막 화면을 한 장씩 담은 PDF를 따로 배포한다. Worker `school-agent-lab` 버전 `df5300c0-ed84-487b-b8fa-a90932e452c4`. |
| 강의 흐름 | 처음 25분(1~6장)은 솔빛연습학교 소개 글을 카드뉴스로 만드는 일을 예로 에이전트가 일하는 방식을 다룬다. 7장에서 다음 작업에 지침을 다시 쓰는 이유를 정리하고 8~10장에서 작업 공간, 권한, 스킬을 살펴본다. 11~16장은 회의록 에이전트 만들기, 17장은 휴식, 18~28장은 학교 적용이다. 멀티에이전트는 발표자가 선택한다. [직접 만들기](https://schoolagent.alluser.kr/#11) · [학교 적용](https://schoolagent.alluser.kr/#18) |
| 회의록 에이전트 시연 | Codex(ChatGPT 데스크톱 앱 Work)로 회의 녹음을 한글(HWPX) 회의록으로 만드는 실제 에이전트. [에이전트 폴더 원본](demo/회의록%20에이전트)에 AGENTS.md, 교육청 공개 협의록 사례에 맞춘 [회의록 양식](demo/회의록%20에이전트/양식), 가상 학교 로고, 가상 회의 녹음(3분)이 있다. 11~14장은 윈도우 탐색기·메모장 모션, 15장은 Recordly로 녹화한 실행 영상(빨간 강조 상자·클릭 효과 포함), 16장은 그 실행에서 저장된 회의록이다. 15장 영상이 재생 오류를 내거나 자동 재생이 막히거나 1.5초 안에 시작하지 않으면 같은 장면의 GIF로 바뀐다. [녹화 기록과 재촬영 방법](Recordly%20촬영안.md) · [양식 조사](_tasks/03-학교회의록-조사.md) |
| 교사용·참여자용 자료 | [강사용 진행안](강사용_진행안.md), [상세 강의안](https://schoolagent.alluser.kr/handout.html), [모둠 활동지](https://schoolagent.alluser.kr/workbook.html), [공동 작업방](https://schoolagent.alluser.kr/room.html), [본편 PDF · 28장](https://schoolagent.alluser.kr/school-agents-final.pdf) · [심화 PDF · 4장](https://schoolagent.alluser.kr/advanced/multi-agent.pdf) |
| 레퍼런스 | [영상 분석](reference/영상%20분석.md), [한국어 타임코드 자막](reference/captions.ko-orig.vtt), [장면 분석과 스토리보드](reference/full), [참고 웹 슬라이드 캡처](reference/slide-design). 원본의 결과 확인·재시도 설명을 강의 4장에서는 5번 카드에 두 가지 내용이 들어간 학교 소개 카드뉴스로 설명한다. 카드뉴스 예시와 화면 전개의 바탕은 [딸깍 사장 영상](https://youtu.be/Qv3J47JUNOc)이고 [대본](reference/Qv3J47JUNOc-대본.txt), [장면 모음](reference/Qv3J47JUNOc-frames), [모션 상세](reference/딸깍사장-모션-상세.md)를 함께 둔다. 영상 파일 `reference/Qv3J47JUNOc.mp4`는 저장소에 올리지 않는다. |
| 후속 작업 | 한컴오피스에서 [결과 회의록](authoring/recordly/result)과 [양식](demo/회의록%20에이전트/양식/회의록%20양식.hwpx)을 열어 표·글꼴을 확인한다(이 Mac에는 한컴이 없어 rhwp 렌더러로만 확인했다). 윈도우 PC에서 같은 폴더로 한 번 실행해 받아쓰기 도구 설치 안내를 확인한다. 학교 적용 부분은 15분 줄어든 45분에 맞춰 모둠 활동 시간을 실제 연수에서 점검한다. |

1~7장의 예시는 학교 소개 카드뉴스다. 선생님이 바탕 화면의 `솔빛연습학교 홍보` 폴더에 학교 소개 글, 로고, 사진을 넣고 ChatGPT 앱의 Work 탭에서 “학교 소개 글을 카드뉴스로 만들어 줘. 여덟 장을 넘기지 말고, 한 장에는 한 가지만 담아 줘. 소개 글에 없는 내용은 넣지 말고 초안까지만 만들어 줘.”라고 부탁한다. 에이전트가 만든 첫 결과는 일곱 장이고 5번 카드에 동아리와 급식이 함께 들어 있다. [4장 두 번째 화면](http://127.0.0.1:8787/#4.2)에서 에이전트가 이 카드를 두 장으로 나누고 뒤 카드 번호가 하나씩 밀린다. 도중에 ‘다음’을 누르면 나눈 결과가 바로 보인다. 카드 속 글과 조건 꼬리표는 `public/foundation-art.js`에 있고 원고(`public/foundations.js`)와 같은 값을 써야 한다. 카드 사진과 로봇 그림은 `public/art/cardnews/`, 생성 프롬프트는 `authoring/cardnews/README.md`에 있다.

본편 10장은 회의록 쓰는 순서를 스킬로 옮기는 예다. [나눠 쓴 지침](public/examples/meeting-minutes/AGENTS.md)에 학교 기준과 어떤 요청에 meeting-minutes를 쓸지 적고, 받아쓰기부터 초안 확인까지의 순서는 스킬에 둔다. [스킬 확인 화면](https://schoolagent.alluser.kr/#10.2)은 ChatGPT 데스크톱 앱에서 이름과 설명을 찾는 과정을 보여 준다. 두 장면 모두 설명 도중 ‘다음’을 누르면 현재 장면의 완성된 모습이 보이고, 한 번 더 누르면 다음으로 넘어간다. 실습 폴더의 [회의록 스킬](demo/회의록%20에이전트/.agents/skills/meeting-minutes/SKILL.md)과 [배포용 예제](public/examples/meeting-minutes/SKILL.md)는 같은 내용으로 유지한다. 15장의 녹화는 지침 파일을 사용한 원래 시연이다.

## 11월 23일 작업과 이어 볼 화면

1~7장의 활동지 예시를 학교 소개 카드뉴스로 바꿨다. 같은 날 커밋하고 공개 사이트에 배포했다. 본편 PDF(`public/school-agents-final.pdf`, 28쪽, 3,156,050바이트)는 카드뉴스 판으로 다시 만들었다. [공개 1장](https://schoolagent.alluser.kr/#1)부터 넘겨 볼 수 있다. 바탕은 [딸깍 사장 「AI 써도 일이 안 줄었던 이유」](https://youtu.be/Qv3J47JUNOc?si=srrhE3GVtZKNF2fv)이고, 대화창에 한글이 입력되고 전송되는 순서와 파일·카드가 나타나는 간격을 이 영상에 맞췄다. [영상 구간별 메모](reference/에이전트%20설명%20모션.md) · [모션 상세](reference/딸깍사장-모션-상세.md)

| 로컬 장면 | 발표자가 짚을 내용 | 수정할 파일 |
| --- | --- | --- |
| [2장 셋째 화면](http://127.0.0.1:8787/#2.3) | ChatGPT 앱 Work 탭의 입력창 아래에 `솔빛연습학교 홍보` 폴더가 연결돼 있다. 선생님의 말이 입력창에 쓰이고 전송된 뒤 에이전트가 읽기, 만들기, 확인을 이어 간다. | 도식과 모션은 `public/foundation-art.js`, `public/foundation-art.css` |
| [3장 첫 화면](http://127.0.0.1:8787/#3) | 요청 문장에서 조건 네 가지(8장 이내, 한 장에 한 가지, 글에 있는 내용만, 초안까지만)가 하나씩 오른쪽 판으로 옮겨진다. | 같은 파일. 원고는 `public/foundations.js` |
| [3장 둘째 화면](http://127.0.0.1:8787/#3.2) | 탐색기에서 학교 소개 글, 로고, 사진에 읽음 표시가 붙고 `카드뉴스` 폴더에 카드 일곱 장이 한 장씩 생긴다. | 같은 파일 |
| [4장](http://127.0.0.1:8787/#4) | 5번 카드에 동아리와 급식이 함께 있다. 에이전트가 두 장으로 나누고 여덟 장을 다시 확인한다. 누리집에 올릴지는 선생님이 정한다. | 같은 파일 |
| [7장](http://127.0.0.1:8787/#7) | 다섯 칸에 소개 글·사진, 카드뉴스 만들기, 한 장에 한 가지, 그림 파일 만들기를 놓는다. 다음에는 축제 안내 글만 넣는다. | 원고는 `public/concept-lessons.js`, 배치와 모션은 `public/concept-art.js`와 `public/concept-art.css` |
| [16장 마지막 화면](http://127.0.0.1:8787/#16.3) | 확인한 담당자 이름은 이번 회의록에 적는다. 담당자를 알 수 없을 때 ‘확인 필요’로 적는 기준은 다음 회의에도 쓰도록 `AGENTS.md`에 둔다. | 원고는 `public/build.js`, 화면은 `public/build-art.js`와 `public/build-art.css` |

긴 장면(3.1, 3.2, 4.2)은 재생 도중 ‘다음’을 한 번 누르면 완성된 모습이 보이고, 한 번 더 누르면 다음 화면으로 넘어간다. 다시 살펴볼 때는 ‘다시 보기’를 누른다. 7장과 16장에서 N을 누르면 참고 영상의 해당 구간을 열 수 있다.

작업은 셋이 나눴다. Claude가 영상과 자막을 대조해 원고와 장면별 지시서를 쓰고 검수했다. 오른쪽 Codex가 카드 사진 다섯 점·배경 삽화·로봇 두 점을 만들고 화면과 모션을 구현했다. Antigravity(Gemini)가 영상의 모션을 구간별로 재고 바뀐 원고와 화면을 검토했다. 지시서와 검토 결과는 `_tasks/05a`~`05f`에 있다. ChatGPT 앱의 새 화면 캡처는 앱 접근이 막혀 받지 못했고, 앱 창은 [기존 캡처](public/build/codex-open.jpg)를 보고 HTML로 그렸다.

로컬에서 `npm test`, `agent-concepts-verify.cjs`, `agent-motion-qa.cjs`가 통과했다. 21개 화면의 완성 모습과 재생 중간 모습은 `authoring/cardnews/check/`에 있다.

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

## 다음 세션의 출발점

먼저 사용자가 [로컬 1~7장](http://127.0.0.1:8787/#1)을 넘겨 보고 카드뉴스 예시를 확정한다. 확정되면 커밋하고 `npm run deploy`로 공개본을 갱신한다. 문구를 더 고쳤다면 본편 PDF를 다시 만든다. 과거 PowerPoint 보관본과 `authoring/frames`의 캡처는 활동지 판이다. 7장을 더 다듬을 때는 [4장의 여덟 장](http://127.0.0.1:8787/#4.3)과 나란히 보고, 다섯 카드의 예가 수강자가 앞에서 본 작업과 맞는지 확인한다. 회의록 에이전트 시연을 고칠 때는 [13장 메모장 화면](https://schoolagent.alluser.kr/#13)의 AGENTS.md 본문이 실제 폴더의 파일과 같은지 먼저 확인한다. 영상을 다시 찍을 때는 촬영안의 '다시 녹화할 때' 순서를 따른다.

Herdr에서 이전 우측 세션을 재사용할 때는 대상 경로를 새 절대경로로 지정한다. 새 세션은 이 폴더에서 시작한다.
