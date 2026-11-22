# 학교 에이전트 강의 인수인계

2026-11-21 기준. 이 폴더를 Codex 또는 Claude Code에서 열고 [사용자 요구사항](AGENTS.md)을 먼저 읽으면 된다. 에듀테크 실증교사단 폴더에서 분리한 독립 작업본이다.

## 지금 이어받는 결과물

| 구분 | 현재 상태 |
| --- | --- |
| 공개 강의 | 32장, 장마다 3단계로 진행하는 모션 슬라이드. 방향키로 진행하고 O로 장 목록, N으로 강사 노트를 연다. [공개 첫 장](https://schoolagent.alluser.kr/#1) |
| 공개본 | 2026-11-21 기존 표지와 페더 삽화를 보존하고 6장 뒤에 에이전트와 멀티에이전트 설명 두 장을 추가했다. 새 두 장의 시간은 발표자가 정한다. 웹 강의는 32장 96단계이며 각 단계는 발표자가 직접 넘긴다. 2026-11-22에 각 장의 마지막 화면을 담은 32쪽 PDF(3,339,595바이트)를 배포하고 PowerPoint 원본·경량본의 공개 주소를 닫았다. Worker `school-agent-lab` 버전 `d3952526-b67b-463d-8386-790e23b9f6db`. |
| 강의 흐름 | 첫 25분(1~6장)은 에이전트 한 명의 일을 활동지 인쇄 사례로 설명한다. 7~8장은 에이전트와 멀티에이전트 개념 설명(자율 진행), 9~14장은 역할 나누기와 도구·작업 공간 25분, 15~20장은 회의록 에이전트 직접 만들기 15분, 21장은 휴식 10분, 22~32장은 학교 적용 45분. [직접 만들기 첫 장](https://schoolagent.alluser.kr/#15) · [학교 적용 첫 장](https://schoolagent.alluser.kr/#22) |
| 회의록 에이전트 시연 | Codex(ChatGPT 데스크톱 앱 Work)로 회의 녹음을 한글(HWPX) 회의록으로 만드는 실제 에이전트. [에이전트 폴더 원본](demo/회의록%20에이전트)에 AGENTS.md, 교육청 공개 협의록 사례에 맞춘 [회의록 양식](demo/회의록%20에이전트/양식), 가상 학교 로고, 가상 회의 녹음(3분)이 있다. 15~18장은 윈도우 탐색기·메모장 모션, 19장은 Recordly로 녹화한 실행 영상(빨간 강조 상자·클릭 효과 포함), 20장은 그 실행에서 저장된 회의록이다. 19장 영상이 재생 오류를 내거나 자동 재생이 막히거나 1.5초 안에 시작하지 않으면 같은 장면의 GIF로 바뀐다. [녹화 기록과 재촬영 방법](Recordly%20촬영안.md) · [양식 조사](_tasks/03-학교회의록-조사.md) |
| 교사용·참여자용 자료 | [강사용 진행안](강사용_진행안.md), [상세 강의안](https://schoolagent.alluser.kr/handout.html), [모둠 활동지](https://schoolagent.alluser.kr/workbook.html), [공동 작업방](https://schoolagent.alluser.kr/room.html), [최종 화면 PDF · 32장](https://schoolagent.alluser.kr/school-agents-final.pdf)(원본 `public/school-agents-final.pdf`) |
| 레퍼런스 | [영상 분석](reference/영상%20분석.md), [한국어 타임코드 자막](reference/captions.ko-orig.vtt), [장면 분석과 스토리보드](reference/full), [참고 웹 슬라이드 캡처](reference/slide-design). 원본의 결과 확인·재시도 설명을 강의 4장에서는 5번 문항이 다음 쪽에 넘어간 수업 활동지로 설명한다. |
| 후속 작업 | 한컴오피스에서 [결과 회의록](authoring/recordly/result)과 [양식](demo/회의록%20에이전트/양식/회의록%20양식.hwpx)을 열어 표·글꼴을 확인한다(이 Mac에는 한컴이 없어 rhwp 렌더러로만 확인했다). 윈도우 PC에서 같은 폴더로 한 번 실행해 받아쓰기 도구 설치 안내를 확인한다. 학교 적용 부분은 15분 줄어든 45분에 맞춰 모둠 활동 시간을 실제 연수에서 점검한다. |

4장 두 번째 화면은 안내를 약 4초 보여 준 뒤 지우개가 약 4초 동안 “아래 빈칸에 답을 쓰세요.”라는 안내 한 줄을 지우는 장면이다. 문항과 학생이 답을 쓸 두 줄은 함께 위로 올라온다. 도중에 ‘다음’을 누르면 완성된 활동지가 바로 보인다. [공개 장면](https://schoolagent.alluser.kr/#4.2) · [지우개 원화](public/art/worksheet-eraser.webp)

## 어디를 수정할까

| 바꾸려는 것 | 파일 |
| --- | --- |
| 강의 전체 순서, 휴식, 후반 학교 사례 배치 | `public/course.js`, `public/lesson.js` |
| 개념 장의 제목·단계별 자막·발문·강사 노트 | 기존 장은 `public/foundations.js`, 추가한 7~8장은 `public/concept-lessons.js` |
| 전반부 타이포그래피·모션·삽화 | 1~6장과 공통 화면은 `public/foundation-art.*`, 9~14장은 `public/foundation-late.*`, 1장은 로봇이 돋보기로 왼손의 종이를 살피는 동안 오른팔도 서류함 위에서 종이를 함께 움직이는 10초 표지 영상(`public/art/foundation-cover-loop.mp4`, 재현 코드 `authoring/cover/build.py`)을 세 단계에 걸쳐 이어 재생하고, 2장은 페더 처리한 교사 책상 그림을 움직인다. 장면별 페더 삽화는 `public/foundation-plates.*`와 `public/art/foundation-*.webp`에 있다. `node authoring/scripts/agent-motion-qa.cjs <URL>`로 96단계의 배경 모션과 전반부 다시 보기를 확인한다. |
| 7~8장 신규 GIF | `public/art/concepts/`에 단계별 GIF와 동작 줄이기용 WebP가 있다. 두 장의 생성 원화·프롬프트와 제작 코드는 `authoring/characters/concepts/`에 보관한다. |
| 후반 배경 삽화 | 15~32장은 `public/applied-backdrops.js`와 `public/applied-backdrops.css`에서 장별 소품과 반복 동작을 정하고, `public/art/classroom/`에서 소품 원화를 불러온다. |
| 윤문 | 새 강의와 수정 작업은 [강의안 프롬프트](강의안%20프롬프트.md)와 [강의안 문체 가이드](강의안_문체_가이드.md)를 참고한다. [강의 원고 윤문 기록](_tasks/04-강의원고-윤문.md)에 단계별 수정 예가 있다. |
| 활동지 인쇄 전후 | 4장 상세 강의안에서 [수정 전 두 쪽](public/examples/activity-before.pdf)과 [수정 후 한 쪽](public/examples/activity-after.pdf)을 연다. `node authoring/scripts/build-worksheet-pdfs.cjs`로 두 파일을 다시 만든다. |
| 5·9·10장 캐릭터 원화와 GIF | `authoring/characters/runner/build.py`와 `authoring/characters/late/build.py`를 Python과 Pillow로 실행한다. `public/art/character-*.gif`와 모션 감소용 WebP가 생성된다. 조사·기획·검토 담당은 `authoring/characters/team/build.py`, 총괄이 결과를 회수하는 장면은 `authoring/characters/late/collect.py`로 재생성한다. 재생 순서는 `public/foundation-late.js`에서 정하며 `public/foundation-characters.js`가 각 인물의 대기·동작·완료 그림을 교체한다. |
| 15~20장 회의록 에이전트 만들기의 원고 | `public/build.js` |
| 15~20장의 탐색기·메모장·저장 창 모션, 영상 틀, 결과 강조 위치 | `public/build-art.js`, `public/build-art.css`, 영상과 그림은 `public/build/` |
| 화면에 입력되는 AGENTS.md 본문 | `demo/회의록 에이전트/AGENTS.md`와 `public/build-art.js`의 `AGENTS` 배열을 같은 내용으로 고친다 |
| 시연용 가상 자료(로고, 양식, 회의 녹음) 다시 만들기 | `demo/build/`의 `logo.html`, `audio.sh`, 양식은 `python3 demo/build/hwpx/build_minutes.py`. HWPX를 그림으로 확인할 때는 `node demo/build/tools/hwpx2png.mjs <hwpx 절대경로> <png>` |
| 19장 영상의 자르기·배속·빨간 강조 상자 | `authoring/recordly/cuts.env`, `authoring/recordly/boxes.tsv`를 고치고 `zsh authoring/scripts/build-demo-media.sh`. 이 명령이 영상, 첫·끝 장면, 대체 GIF(12fps, 가로 1040px), 20장 결과 그림을 함께 만든다. 상자 위치는 `authoring/scripts/find-box.py`로 잰다 |
| 슬라이드 조작과 후반부 화면 | `public/index.html`, `public/stage.js`, `public/opening.js`, `public/stage-middle.*`, `public/stage-end.*`, `public/stage.css` |
| 공동 작업방 및 저장 | `public/room.*`, `src/worker.js`, `test/rooms.test.js`. [운영 설명](README.md) |
| PPTX 제작용 화면과 검증 도구 | [90개 장면과 메타데이터](authoring/frames), [제작 스크립트](authoring/scripts). PPTX는 단계마다 움직이는 배경과 발표자 노트를 갖춘다. 화면 글자는 원래 크기로 보존하고 같은 배경 GIF는 여러 단계가 공유한다. 1장은 전체 화면 GIF, 7~8장은 원본 GIF 여섯 개와 장면별 배경·자막을 겹쳐 재생하고, 19장 2·3단계는 시연 GIF를 쓴다(`build-slide-gifs.sh`가 장면 캡처 위에 영상을 겹쳐 만든다). |

## 새 위치에서 실행

다음 명령은 프로젝트 루트에서 실행한다. 현재 Mac에서는 의존성이 설치돼 있다. 새 환경은 Node.js 22.12 이상에서 `npm ci`로 시작한다.

```sh
cd '/Volumes/exDisk/AI-Work/261121_학교에이전트강의'
npm run dev
```

[로컬 첫 장](http://localhost:8787/#1)에서 발표를 열고, 공동 작업방도 같은 서버에서 확인한다. 다른 터미널에서 아래 명령으로 방 동작, 배포 설정, 전체 96단계를 확인할 수 있다.

```sh
npm test
npm run check:deploy
node authoring/scripts/agent-concepts-verify.cjs http://localhost:8787
```

## 강의 문구를 고친 뒤

[강의안 문체 가이드](강의안_문체_가이드.md)를 옆에 두고 각 장의 제목, 자막, 그림 속 설명을 함께 읽는다. 강사용 진행안은 `node authoring/scripts/refresh-agent-notes.cjs`로 동기화한다. 로컬 미리보기가 실행 중이면 다음 명령으로 각 장의 세 번째 화면을 한 쪽씩 담은 배포용 PDF를 갱신할 수 있다.

```sh
node authoring/scripts/export-final-pdf.cjs http://127.0.0.1:8897
pdfinfo public/school-agents-final.pdf
```

현재 강의는 32쪽이고 용량 한도는 5MB다. 로컬에서 수정한 파일과 공개 사이트에 배포한 버전은 구분해 기록한다.

## 보관용 PowerPoint를 다시 만들 때

PPTX는 이제 제작 중간본이며 배포하지 않는다. 배포 자료는 `public/school-agents-final.pdf`다.

브라우저에서 추가한 두 장의 제목·삽화·자막 위치를 캡처하고, 보관한 기존 발표 파일에 새 장을 삽입한다. 기존 캐릭터와 시연 영상의 재생 타이밍은 원본에서 가져온다.

1. 프로젝트 루트에서 `python3 -m http.server 8897 --bind 127.0.0.1 --directory public`으로 정적 미리보기를 연다.
2. 새 두 장의 GIF와 정지 WebP가 `public/art/concepts/`에 준비되면 아래 명령을 실행한다. 원본 템플릿은 `authoring/pptx-templates/original-30.pptx`다.

```sh
node authoring/scripts/refresh-agent-notes.cjs
node authoring/scripts/capture-course-export.cjs
python3 authoring/scripts/export-course-pptx.py
python3 authoring/scripts/verify-course-pptx.py
```

3. 1장에서 돋보기와 양손의 종이가 움직이는 동안 얼굴·스탠드·책장이 제자리에 있는지, 클릭으로 단계를 넘겨도 영상이 이어지는지, 2장의 책상 삽화가 보이는지 확인한다. 4장 활동지의 둘째 쪽과 수정 후 한 쪽 미리보기, 17장 메모장 입력, 19장 실행 영상, 22장 학교 사례를 열어 자막과 화면을 대조한다. 강의 화면이 바뀌었으면 `public/school-agents-final.pdf`도 32장 최종 화면으로 다시 만든다. 공개할 변경이 준비되면 `npm run deploy`로 기존 Cloudflare Worker `school-agent-lab`에 배포한다. 공동 작업방은 `Classroom` Durable Object를 사용한다.

## 다음 세션의 출발점

개념 설명을 다듬을 때는 로컬 미리보기의 4장 활동지 예시를 보고, 원고의 “결과를 보고 다음 행동을 고른다”가 화면에서도 보이는지 확인한다. 공개본은 별도로 배포해야 갱신된다. 회의록 에이전트 시연을 고칠 때는 [17장 메모장 화면](https://schoolagent.alluser.kr/#17)의 AGENTS.md 본문이 실제 폴더의 파일과 같은지 먼저 확인한다. 영상을 다시 찍을 때는 촬영안의 '다시 녹화할 때' 순서를 따른다.

Herdr에서 이전 우측 세션을 재사용할 때는 대상 경로를 새 절대경로로 지정한다. 새 세션은 이 폴더에서 시작한다.
