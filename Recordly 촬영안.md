# 회의록 에이전트 시연 · Recordly 녹화 기록

2026-11-21에 녹화했다. 강의 15장에 들어간 영상은 실제 실행 화면이다. ChatGPT 데스크톱 앱의 Work(Codex)에서 `회의록 에이전트` 폴더를 열고 "회의록 만들어 줘" 한 문장을 보내면, 회의 녹음이 한글(HWPX) 회의록이 된다. 실제 실행 시간은 3분 59초였다. Recordly의 창 녹화로 담았고, 기다리는 구간만 빠르게 돌렸다.

## 무엇이 어디에 있나

| 구분 | 위치 |
|---|---|
| 에이전트 폴더 원본 | [demo/회의록 에이전트](demo/회의록%20에이전트) · AGENTS.md, 양식/회의록 양식.hwpx, 로고/학교로고.png, 녹음/11월18일_교직원협의회.m4a |
| 양식의 근거 | [교육청 공개 협의록 조사](_tasks/03-학교회의록-조사.md). 실제 작성본 1건과 교육청 예시·서식 4건을 비교했다. 그 결과 가운데 정렬 제목, 회색 항목 칸, 작성자 칸을 두고 결재란은 생략했다 |
| 가상 자료를 만든 스크립트 | [demo/build](demo/build) · `logo.html`(로고), `audio.sh`(회의 녹음), `hwpx/build_minutes.py`(양식과 견본) |
| Recordly에서 내보낸 영상과 결과 회의록 | [authoring/recordly](authoring/recordly) · `회의록-에이전트-recordly.mp4`(4분 54초, 1560×876), `result/2026-11-18_교직원협의회_회의록.hwpx` |
| 자르기·배속·강조 상자 설정 | `authoring/recordly/cuts.env`, `authoring/recordly/boxes.tsv` |
| 슬라이드에 쓰는 영상과 그림 | [public/build](public/build) · `codex-open.jpg`, `codex-ask.mp4`(19초), `codex-work.mp4`(35초), 같은 장면의 `codex-ask.gif`·`codex-work.gif`(영상을 재생할 수 없는 브라우저에서 자동으로 대신 나온다), `result.png` |
| 보관용 PowerPoint 19장의 움직이는 그림 | `authoring/frames-gif/17-1.gif`, `17-2.gif`. 장면 캡처 뒤 `zsh authoring/scripts/build-slide-gifs.sh`로 만들고, `build-agent-slides.cjs`가 있으면 PNG 대신 쓴다 |

시연 자료는 모두 가상이다. 학교 이름은 솔빛연습학교, 회의는 2026년 11월 18일 교직원 협의회다. 녹음은 macOS 한국어 음성 합성으로 만든 약 3분짜리 파일이고, 실제 사람의 목소리나 실제 회의 내용은 들어 있지 않다.

## 영상 구성과 강조

| 강의 화면 | 영상 | 빨간 네모로 강조한 곳 |
|---|---|---|
| 15장 1단계 | `codex-open.jpg` | 입력창 아래 작업 폴더 `회의록 에이전트` |
| 15장 2단계 | `codex-ask.mp4` | 폴더 → 입력한 요청 → 보낸 요청 말풍선. 입력창 클릭과 보내기 클릭에 빨간 Ripple 효과가 보인다 |
| 15장 3단계 | `codex-work.mp4` | 진행 메시지 세 개(녹음 찾기, 받아쓰고 다시 열어 확인, 표 다듬고 최종 확인) → 결과 파일과 확인 필요 항목 |
| 16장 | `result.png` | 로고·양식 칸·한 쪽 분량, 그리고 확인 필요로 남은 일곱 칸 |

강조 상자는 두께 4px의 빨간 테두리(#E5262B)에 바깥 2px 흰 테두리를 둘렀다. 위치는 `authoring/scripts/find-box.py`가 해당 프레임에서 글자 영역을 찾아 잰 값이다. 왼쪽 아래 계정 사진은 창 배경색 상자로 가렸다.

## 다시 녹화할 때

1. 폴더를 처음 상태로 되돌린다. `rsync -a --delete "demo/회의록 에이전트/" "$HOME/Documents/회의록 에이전트/"`
2. 이전 실행이 남긴 임시 폴더를 지운다. `/private/tmp`의 `solbit-*`, `meeting-*`가 남아 있으면 에이전트가 예전 결과를 다시 쓴다.
3. ChatGPT 앱에서 새 채팅을 연다. 사이드바를 접고(다른 대화 목록이 보이지 않게), 보기 → 확대를 두 번 누르고, 창 크기를 1560×878로 맞춘다.
4. Recordly 설정의 클릭 효과는 Ripple, 빨강, 1.8배, 0.8초다(`~/Library/Application Support/Recordly/app-settings.json`, 원래 설정은 같은 폴더의 `.bak-20261121`). 녹화 대상은 ChatGPT 창으로 고른다.
5. 녹화 중 다른 앱의 충돌 알림이 창 위에 뜨면 영상에 그대로 남는다. 녹화하는 동안만 `defaults write com.apple.CrashReporter DialogType none`으로 끄고, 끝나면 `defaults delete com.apple.CrashReporter DialogType`으로 되돌린다.
6. 폴더 칩을 잠시 가리킨다. 그다음 입력창을 클릭해 "회의록 만들어 줘"를 넣고 보내기 버튼을 클릭한다. 완료 보고가 뜰 때까지 마우스를 움직이지 않는다.
7. Recordly 편집기에서 MP4(원본 해상도, Quality, 30fps)로 내보내 `authoring/recordly/회의록-에이전트-recordly.mp4`로 둔다. 그다음 `cuts.env`와 `boxes.tsv`의 시각·위치를 새 영상에 맞추고 `zsh authoring/scripts/build-demo-media.sh`를 실행한다. 이 명령이 대체 GIF(12fps·가로 1040px)도 함께 만든다. 결과가 바뀌었으면 `public/build-art.js`의 `MARKS`(16장 강조 위치)와 `RUN.cues`(15장 오른쪽 목록이 켜지는 시각)도 맞춘다.
8. 영상이 내보내졌으면 Recordly의 녹화 원본(`recordings/recording-*.mp4`)은 지워 용량을 아낀다.

## 녹화하면서 확인한 점

- Herdr 오른쪽 Codex의 컴퓨터 조작 도구는 ChatGPT 앱 창을 조작할 수 없다(자기 앱에 대한 안전 제한). 그래서 앱 조작과 Recordly 조작은 Claude Code가 했다. 양식 조사와 HWPX 양식 제작, 원고 검수는 Codex가 맡았다.
- 첫 HWPX 녹화본에서는 에이전트가 문서에 예전 줄 배치 정보를 남겨 안건·논의 칸이 잘려 보였다. AGENTS.md에 "저장한 파일을 다시 열어 글자가 잘리거나 겹친 곳이 없는지 확인한다"는 줄을 넣은 뒤 다시 녹화해 해결했다. 강의에서는 결과를 확인하는 규칙의 예로 그대로 보여 준다.
- 응답에 호칭이 붙지 않게 하려고 "인사말이나 호칭은 쓰지 않는다"는 줄도 넣었다. 보고 형식을 정하는 규칙의 예다.
- 실제 회의 녹음에는 이름과 학생 정보가 들어갈 수 있다. 연수에서는 학교의 개인정보 처리 기준과 도구의 데이터 정책을 먼저 확인하도록 안내한다(15장 강사 노트).
