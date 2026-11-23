(() => {
  "use strict";

  const arrow = '<span class="end-arrow" aria-hidden="true"></span>';
  const label = text => `<span class="end-label">${text}</span>`;
  const item = (name, value, tone = "") => `<div class="end-item ${tone}">${label(name)}<strong>${value}</strong></div>`;
  const grid = (items, layout = "") => `<div class="end-grid ${layout}">${items.join("")}</div>`;
  const flow = items => `<div class="end-flow">${items.join(arrow)}</div>`;

  function rest(step) {
    const messages = [
      [`<strong>설계표는<br>책상 위에</strong>`, "휴식 후 옆 모둠과 바꿉니다."],
      [`<strong>결재할 때<br><em>어디부터</em> 보나요?</strong>`, "잠깐 떠올려 보세요."],
      [`<strong>돌아오면<br>오류 <em>6개</em> 찾기</strong>`, "틀린 안내문과 원문을 대조합니다."],
    ];
    const [message, detail] = messages[step];
    return `<div class="end-rest">
      <div class="end-dial">
        <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
          <circle cx="50" cy="50" r="45" class="end-dial-track"/>
          <circle cx="50" cy="50" r="45" pathLength="100" class="end-dial-arc"/>
        </svg>
        <span><b>10</b><small>분</small></span>
      </div>
      <div class="end-lead end-new">${message}<p>${detail}</p></div>
    </div>`;
  }

  function evidence(step) {
    if (step === 0) {
      return `<div class="end-lead end-center end-new">
        <strong class="end-claim"><span data-chat="assistant">“확인했습니다.”</span></strong>
        <p>안내문에 적힌 요일과 부담금을 어디서 확인했나요?</p>
      </div>`;
    }
    return `<table class="end-table end-evidence" aria-label="근거 대조 결과">
      <thead><tr><th scope="col">근거</th><th scope="col">확인 방법</th><th scope="col">결과</th></tr></thead>
      <tbody>
        <tr${step === 1 ? ' class="end-new"' : ""}><th scope="row">기본계획 · 2027년 4월 16일</th><td>2027년 달력에서 요일 찾기</td><td><strong>금요일 · 일치</strong></td></tr>
        ${step === 2 ? `<tr class="end-new"><th scope="row">견적서 · 버스 6대, 학생 168명</th><td>버스비 3,600,000 ÷ 168 → 100원 단위로 올림<br>21,500 + 입장료 6,000 + 도시락값 7,000</td><td><strong>34,500원 · 일치</strong></td></tr>` : ""}
      </tbody>
    </table>
    ${step === 2 ? `<div class="end-note end-new">에이전트가 계산하고 견적서와 대조 → 교사가 확인</div>` : ""}`;
  }

  function approval(step) {
    if (step === 0) {
      return grid([
        item("되돌리기 어려운가?", "안내문 발송"),
        item("돈이 오가는가?", "부담금 확정"),
        item("학생 정보가 들어가는가?", "인솔 계획"),
        item("학교 이름으로 나가는가?", "버스 계약"),
      ], "end-four end-new");
    }
    if (step === 1) {
      return `${flow([item("AI", "초안과 발송 대상 정리"), item("교사", "내용과 대상 확인", "end-focus end-gate"), item("발송 전", "학교 결재 절차")])}
        <div class="end-note end-new">발송 · 결제 · 외부 연락 · 기록 수정 전 멈춤</div>`;
    }
    return `<div class="end-request end-new">
      <strong class="end-stamp">승인 요청</strong>
      ${grid([
        item("보낼 문서", "체험학습 안내문"),
        item("보내는 이유", "회신 일정 안내"),
        item("받는 사람", "2학년 학부모"),
        item("발송 뒤", "회수하기 어려움"),
      ], "end-four")}
    </div>`;
  }

  function retry(step) {
    if (step === 0) {
      return `<div class="end-conflict end-new">
        ${item("기본계획", "168명")}
        <span class="end-sign" role="img" aria-label="서로 다름">≠</span>
        ${item("견적서", "170명")}
      </div><div class="end-note">에이전트가 교사에게 묻습니다. <span data-chat="assistant" data-chat-delay="500">“버스비를 몇 명으로 나눌까요?”</span></div>`;
    }
    if (step === 1) {
      return `${flow([item("초안의 부담금", "33,500원"), item("견적서를 보고", "버스비부터 다시 계산", "end-focus"), item("고친 부담금", "34,500원")])}
        <div class="end-note end-new">계산 도구를 쓸 수 없을 때는 결과 옆에 [검산 필요]라고 적습니다.</div>`;
    }
    return `${flow([item("첫 번째", "고치고 다시 계산"), item("두 번째", "고친 뒤 다시 비교"), item("그래도 다르면", "교사에게 질문", "end-focus end-gate")])}
      <div class="end-note end-new">에이전트는 어디까지 확인했는지 적고 교사의 답을 기다립니다.</div>`;
  }

  const errors = [
    ["일시", "4/16(목)", "4/16(금)"],
    ["집합", "08:50 집합·출발", "08:30 집합 / 08:50 출발"],
    ["부담금", "33,500원", "34,500원 · 차액 환급"],
    ["우천 시", "행사 취소", "실내 프로그램"],
    ["참고", "학생 건강 정보", "안내문에서 삭제 · 별도 조사"],
    ["회신 마감", "4/19(월)", "4/9(금)"],
  ];

  function hunt(step) {
    if (step === 0) {
      const draft = [...errors.slice(0, 2), ["장소", "푸른숲 과학체험관"],
        ...errors.slice(2, 4), ["준비물", "필기구 · 물 · 편한 신발"], ...errors.slice(4)];
      return grid(draft.map(([field, draftValue]) => item(field, draftValue)), "end-four end-draft end-new");
    }
    if (step === 1) {
      return `<div class="end-lead end-center end-new">
        <strong>어디를, 어떻게 고칠까?</strong>
        <div class="end-tag-row"><span>위치</span><span>문제</span><span>고칠 내용</span></div>
      </div>`;
    }
    return `<div class="end-corrections end-new">${errors.map(([field, before, after]) =>
      `<div>${label(field)}<del>${before}</del><strong>${after}</strong></div>`).join("")}</div>`;
  }

  function prompt(step) {
    const sections = [
      [
        ["[목표]", "체험학습 가정통신문"], ["[작업 순서]", "자료 읽기 → 초안 쓰기 → 대조하기"],
        ["[도구]", "계산·요일 확인"], ["[자료]", "A~D만 사용"],
      ],
      [
        ["[검증]", "근거 · 방법 · 결과"], ["[막힐 때]", "두 번 고쳐도 틀리면 질문"],
        ["[승인]", "발송 전 교사 승인"], ["[쓰지 않을 내용]", "추측한 값 · 학생 개인정보"],
      ],
    ];
    if (step < 2) {
      return `<div class="end-prompt end-new">${sections[step].map(([name, value]) => item(name,value)).join("")}</div>`;
    }
    return `<div class="end-prompt end-prompt-pair end-new">
      ${item("업무에 맞춰 바꾸기", "목표 · 작업 순서 · 점검표 · 자료", "end-focus")}
      ${item("그대로 쓰기", "계산 확인 · 막힐 때 할 일 · 교사 승인")}
    </div>`;
  }

  function groupDesign(step) {
    if (step === 0) {
      return grid([
        item("후보", "방과후 수강 안내"), item("예시로 선택", "시험 감독 배정표", "end-focus"),
        item("후보", "학부모 상담 시간표"), item("후보", "행사 물품 목록"),
      ], "end-four end-new");
    }
    if (step === 1) {
      return `<div class="end-math end-new">
        <div><span>4일</span><b>×</b><span>3교시</span><b>×</b><span>8교실</span><b>=</b><strong>96칸</strong></div>
        <p>감독 칸 96개 ÷ 교사 12명 → 1명당 평균 <strong>8칸</strong></p>
      </div>`;
    }
    return `<div class="end-counts end-new">
      ${[["1", "목표", "감독 배정표"], ["2", "할 일", "배정한 뒤 빈 칸 확인"], ["4", "점검 항목", "예. 빈 감독 칸이 있나?"], ["2", "교사 확인", "예. 배정표 공지 전"], ["1", "멈춤 조건", "배정 규칙 충돌"]].map(([count, name, example]) =>
      `<div><strong>${count}</strong><span>${name}</span><small>${example}</small></div>`).join("")}
    </div>`;
  }

  function privacy(step) {
    if (step === 0) {
      return `${flow([item("AI에 보내기 전 제거", "이름 · 건강 · 연락처 · 성적"), item("연습용 가상 표기", "A교사 · 1번 학생", "end-focus")])}
        <div class="end-note end-new">학교·교육청 지침부터 확인</div>`;
    }
    if (step === 1) {
      return grid([
        item("자료에 없는 사실", "[확인 필요]로 남김"),
        item("발송 · 결제 · 기록 수정 · 학생 관련 판단", "사람이 결정", "end-focus"),
      ], "end-two end-new");
    }
    return `<div class="end-log end-new">
      ${label("업무 기록에 남길 것")}
      ${flow([item("입력", "쓴 지시문"), item("결과", "받은 초안"), item("수정", "고친 내용", "end-focus")])}
    </div>`;
  }

  const quiz = [
    ["카드뉴스를 맡긴 에이전트는 5번 카드를 나눈 뒤 무엇을 했나요?", "카드를 다시 한 장씩 열어 확인"],
    ["4월 16일 체험학습 회신은 언제까지 받나요?", "4월 9일(금)"],
    ["부담금을 또 틀리지 않게 하려면 무엇을 부탁할까요?", "계산 도구로 계산하고 식 남기기"],
    ["발송·견적 정리·계약 중 AI에 바로 맡길 일은?", "견적서를 표로 정리"],
    ["두 번 고쳐도 부담금이 맞지 않으면?", "계산을 멈추고 교사에게 질문"],
  ];

  function review(step) {
    if (step === 2) {
      return `<div class="end-next end-new">
        ${label("다음 차시")}
        <strong>우리 모둠의 지시문을<br><em>직접 실행합니다</em></strong>
        <div class="end-tag-row"><span>지시문 실행</span><span>초안과 원자료 비교</span><span>고칠 곳 표시</span></div>
      </div>`;
    }
    return `<ol class="end-quiz end-new" role="list">${quiz.map(([question, answer], index) =>
      `<li><span class="end-question-number" aria-hidden="true">0${index + 1}</span><span>${question}</span>${step === 1 ? `<strong>${answer}</strong>` : ""}</li>`).join("")}</ol>`;
  }

  const slides = [rest, evidence, approval, retry, hunt, prompt, groupDesign, privacy, review];
  const topics = ["휴식", "증거로 검증", "교사 승인", "실패와 재시도", "안내문 오류 찾기", "통합 지시문", "모둠 설계", "개인정보와 학교 업무 원칙", "정리 퀴즈"];

  window.drawEnd = (slideNumber, step) => {
    if (!Number.isInteger(slideNumber) || slideNumber < 16 || slideNumber > 24) return "";
    const phase = Number.isInteger(step) ? Math.max(0, Math.min(2, step)) : 0;
    const index = slideNumber - 16;
    return `<section class="end-scene end-slide-${slideNumber} end-step-${phase}" aria-label="${topics[index]}">${slides[index](phase)}</section>`;
  };
})();
