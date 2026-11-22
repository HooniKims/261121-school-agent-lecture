# 261121_학교에이전트강의

[본 강의](https://schoolagent.alluser.kr/) · [심화로 알아보기 · 멀티에이전트](https://schoolagent.alluser.kr/advanced/) · [본 강의 PDF](https://schoolagent.alluser.kr/school-agents-final.pdf) · [심화 PDF](https://schoolagent.alluser.kr/advanced/multi-agent.pdf)

본 강의는 28장입니다. 교사가 활동지를 맡기는 장면에서 출발해 에이전트가 목표를 받고 도구를 쓰는 과정을 살펴봅니다. 7장에서는 다음 작업에도 같은 기준을 쓰는 법을 짚습니다. 이어서 작업 폴더와 스킬을 살펴보고, 11~16장에서 학교 회의록을 작성하는 에이전트를 직접 만듭니다. 휴식 뒤 45분은 학교 업무 모둠 실습입니다.

발표자는 필요한 때 심화로 이동해 네 장에 걸쳐 역할 분담, 파일 인계와 총괄의 조율을 살펴보고 본 강의로 돌아올 수 있습니다. 두 과정은 같은 발표 프로그램과 원고를 사용합니다. 협업 실습은 [공동 작업방](https://schoolagent.alluser.kr/room.html)에서 진행합니다.

강의안을 새로 쓰거나 고칠 때 참고할 [강의안 문체 가이드](강의안_문체_가이드.md).

## 로컬 실행

이 폴더에서 Node.js 22.12 이상을 실행합니다.

```sh
npm ci
npm run dev
```

[로컬 강의](http://localhost:8787/index.html) 또는 [로컬 공동 강의실](http://localhost:8787/room.html)을 엽니다. 로컬 SQLite 데이터는 `.wrangler/state`에 저장됩니다.

1. 진행자가 **새 방 만들기**를 누르고, **참여 링크 복사**로 받은 링크를 참여자에게 공유합니다. 링크를 열거나 전달받은 10자리 코드를 입력하면 입장합니다.
2. 참여자는 모둠 번호를 선택해 의견을 올립니다. 다른 모둠은 해당 의견의 **피드백**을 열어 답글을 남길 수 있습니다.
3. 화면을 열어 둔 참여자에게 변경 사항이 약 8초 안에 반영됩니다. **새로고침**으로 즉시 확인할 수 있습니다.

방 코드를 아는 사람은 의견과 피드백을 읽고 쓸 수 있습니다. 수업 참가자에게만 공유하고 학생·교사의 이름, 학교명, 연락처 등 식별 정보는 입력하지 마세요. 서버는 일부 이메일·휴대전화·주민등록번호 형식을 검사합니다. 모둠 번호는 1~12번이며, 방마다 의견 80개와 피드백 240개를 저장할 수 있습니다. 방은 생성 7일 후 만료되며 Durable Object 알람이 해당 방의 SQLite 데이터를 지웁니다.

## 검증

```sh
npm test
npm run check:deploy
```

`npm test`는 임시 로컬 DB를 사용해 방 생성과 분리, 의견·피드백, 중복 요청 처리, 입력 검증, Worker 재시작 후 저장 상태를 확인합니다. `npm run check:deploy`는 Worker와 에셋 번들을 검사하는 dry run입니다.

## API

| 메서드 | 경로 | 요청 및 응답 |
| --- | --- | --- |
| POST | `/api/rooms` | JSON `{}`를 보내면 방 코드와 만료 시각을 반환 |
| GET | `/api/rooms/{code}` | 방 정보, 의견, 각 의견의 피드백을 반환. `If-None-Match`가 일치하면 304 |
| POST | `/api/rooms/{code}/opinions` | `{id, groupNumber, body}`로 의견 제출. 최대 1,000자 |
| POST | `/api/rooms/{code}/opinions/{opinionId}/feedback` | 같은 형식으로 피드백 제출. 최대 500자 |

API에는 하이픈 없이 대문자 10자리 코드를 전달합니다. 제출 `id`는 클라이언트가 생성하는 UUID v4입니다. 네트워크 재시도로 동일한 ID와 내용을 보내면 기존 등록 결과를 돌려줍니다. 만료 시각과 작성 시각은 Unix epoch 밀리초로 반환합니다.

## 배포 담당자

`wrangler.jsonc`는 독립 Worker `school-agent-lab`, 전용 SQLite Durable Object `Classroom`, 정적 에셋 배포 경로 `.wrangler/site-assets`를 선언합니다. Wrangler 빌드가 `public/`에서 이 경로를 준비합니다. 본편과 심화 PDF는 각각 `public/school-agents-final.pdf`와 `public/advanced/multi-agent.pdf`에 배포합니다. PDF는 각 장의 마지막 화면을 한 쪽씩 담고, 크기는 5MB 이하로 맞춥니다. Custom Domain은 `schoolagent.alluser.kr` 한 호스트로 지정합니다.

1. Cloudflare에서 `alluser.kr` 존을 관리하는 계정으로 인증하고, `schoolagent.alluser.kr`에 충돌하는 DNS 레코드나 Worker 연결이 있는지 확인합니다. [Cloudflare Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
2. 강의 파일과 참여 링크를 확인한 뒤 이 폴더에서 `npm run deploy`를 실행합니다.
3. 배포 후 `https://schoolagent.alluser.kr/index.html`에서 참여 링크를 열고 두 브라우저로 입장한 뒤 의견과 피드백이 양쪽에 표시되는지 확인합니다.
