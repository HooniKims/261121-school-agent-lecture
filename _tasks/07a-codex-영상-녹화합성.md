# 07a · Codex · 유튜브 영상용 슬라이드 녹화와 합성 스크립트

작업 루트: `/Volumes/exDisk/AI-Work/261121_학교에이전트강의`
배경: 강의 슬라이드(본편 20장)에서 핵심만 뽑아 10분쯤 되는 유튜브 영상을 만든다. 계획은 `video/계획.html`, 과정 기록은 `video/제작기록.md`.
담당 파일: `video/scripts/` 아래 새 파일, `public/`에서는 영상 모드에 필요한 최소한만. 대본(`video/scripts/segments-src.cjs`, `video/segments.json`, `video/대본.md`)과 음성은 Claude 담당이니 고치지 않는다.

## 입력

- `video/segments.json`: 토막 배열. `{id, part, source, text, tts}`.
  - `source.type === 'slide'`: `lesson`(본편 장 번호 1~20), `step`(화면 단계 1~3).
  - `source.type === 'clip'`: `name`. 실제 앱 녹화 구간이다. Claude가 `video/clips/<name>.mp4`로 넣는다. 아직 없다.
- `video/timing.json`: Claude가 음성을 만든 뒤 넣는다. `{ "<id>": { "audio": "video/audio/<id>.mp3", "duration": 초, "words": [{ "text", "start", "end" }] } }`. 아직 없으니 그동안은 `text.length / 9.6`초로 어림하고 무음으로 시험한다.
- 개발 서버: `http://127.0.0.1:8787`(실행 중. 꺼져 있으면 `npm run dev -- --ip 127.0.0.1 --port 8787`).

## 만들 것

1. **영상 모드**: 주소에 `?video=1`이 있으면
   - 슬라이드 아래 자막(captions)을 숨긴다. 제목과 도식, 배경 모션은 그대로 둔다.
   - 장 번호 표시, 진행 막대, 장 목록 단추 같은 발표용 조작 요소를 숨긴다.
   - 평소 화면(`?video=1` 없음)은 한 픽셀도 바뀌지 않아야 한다.
2. **`video/scripts/record-slides.cjs`**: 토막마다 해당 장·단계를 1920×1080, 30fps로 녹화해 `video/out/seg/<id>.mp4`를 만든다.
   - 길이는 그 토막의 음성 길이 + 앞 0.3초 + 뒤 0.5초.
   - 그 단계의 모션이 토막 시작과 함께 처음부터 재생돼야 한다. 앞 단계의 끝 모습에서 넘어오는 전환이 있으면 그대로 살린다.
   - 같은 장의 다음 단계로 이어지는 토막끼리는 끊기지 않게 한다(예: a1→a2→a3은 1장 1·2·3단계).
   - 영상이 들어간 화면(19장 등)은 녹화에서도 재생돼야 한다.
   - `--only a1,a2`처럼 일부만 다시 뽑을 수 있게 한다.
3. **`video/scripts/build-video.sh`**: 토막 영상과 음성을 순서대로 이어 `video/out/school-agent.mp4`(H.264, AAC, 1920×1080)와 `video/out/school-agent.srt`를 만든다.
   - `clip` 토막은 `video/clips/<name>.mp4`를 1920×1080 안에 맞춰 넣는다. 영상이 음성보다 짧으면 마지막 프레임을 멈춰 두고, 길면 그대로 다 보여 준다(음성 뒤는 무음). 파일이 없으면 "녹화 예정" 글자판으로 자리를 채운다.
   - 자막은 화면 아래 가운데에 굽는다. Pretendard(없으면 Apple SD Gothic Neo), 흰 글자에 어두운 반투명 바탕, 한 번에 한 줄이나 두 줄, 한 줄 28자 이내. 문장이나 쉼표에서 끊고 낱말 중간에서 끊지 않는다. `timing.json`의 `words`가 있으면 그 시각을 쓴다.
   - 자막 글자는 `text`(표기용)에서 가져온다. `tts`는 읽는 법이라 화면에 쓰지 않는다.
   - `--no-burn`이면 자막을 굽지 않는다.
4. **검사**: 완성본 길이, 토막별 시작 시각표(`video/out/chapters.txt`, 유튜브 챕터용), 구간마다 한 장씩 뽑은 확인용 캡처 모음(`video/out/check/`).

## 확인할 것

- 1·2·3·5·9·12·14장을 포함해 7토막 이상을 실제로 녹화해 모션이 처음부터 나오는지, 자막 숨김이 맞는지 캡처로 확인한다.
- 무음 시험본으로 `build-video.sh`가 끝까지 도는지 확인한다.
- `npm test`가 그대로 통과하는지 확인한다.
- 커밋·푸시·배포는 하지 않는다.

## 보고

끝나거나 막히면 `video/제작기록.md`의 "단계 기록" 아래에 "### 4. 슬라이드 녹화·합성 스크립트 (Codex)" 항목으로 한 일, 막힌 곳, 다시 돌리는 명령을 적고,
`HC_SESSION=default ~/.local/bin/hc send t38 "07a 끝: <한 줄 요약>"`으로 알린다.
