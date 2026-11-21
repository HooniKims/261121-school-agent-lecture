(() => {
  "use strict";

  // Each cue has its own entrance. A detached scene also drops its animations,
  // so replay, back and direct links always start the same sequence.
  const effects = {
    word: "fm-word", print: "fm-print", strike: "fm-strike",
    land: "fm-land", split: "fm-split", drop: "fm-drop",
    stamp: "fm-stamp", count: "fm-count",
    fold: "fm-fold", highlight: "fm-highlight", slip: "fm-slip"
  };
  function cue(effect, delay = 0) {
    return `data-cue="${effect}" style="--effect:${effects[effect]};--delay:${delay}ms"`;
  }
  const chip = (text, effect, delay) => `<span class="fm-chip" ${cue(effect, delay)}>${text}</span>`;
  const questions = [
    "글의 중심 내용을 쓰세요.",
    "중요한 낱말을 하나 고르세요.",
    "그 낱말을 고른 까닭을 쓰세요.",
    "글에서 근거가 되는 문장을 찾으세요.",
    "자기 생각을 한 문장으로 쓰세요."
  ];
  const instruction = "글을 읽고 물음에 답하세요.";
  const conditions = ["A4 1쪽", "5문항", "본문 11pt", "답칸 유지"];

  function question(number, moving = false) {
    return `<li class="fm-question${moving ? " fm-question-return" : ""}" value="${number}">
      <span>${questions[number - 1]}</span><i class="fm-answer-box" aria-hidden="true"></i>
    </li>`;
  }

  function sheet({ numbers = [], page = "", duplicate = false, moving = false, continuation = false, extra = "" } = {}) {
    return `<div class="fm-sheet ${extra}">
      ${continuation ? "" : `<b>읽기 활동지</b>
        <span class="fm-sheet-instruction">${instruction}</span>
        ${duplicate ? `<span class="fm-sheet-instruction">${instruction}</span>` : ""}
        <span class="fm-sheet-passage">점심시간의 벤치</span>`}
      <ol>${numbers.map(n => question(n, moving && n === 5)).join("")}</ol>
      ${page ? `<span class="fm-sheet-page">${page}</span>` : ""}
    </div>`;
  }

  function definition(s) {
    if (s === 0) return `<div class="fm-cover">
      <div class="fm-cover-type"><strong ${cue("word",80)}>목표를 받아</strong><strong ${cue("word",240)}>일을 이어 가는 AI</strong>
      <div class="fm-verbs">${["도구로 실행","결과 확인","다음 행동"].map((v,i)=>chip(v,"print",580+i*220)).join("<i>→</i>")}</div></div></div>`;
    if (s === 1) return `<div class="fm-intro">
      <div ${cue("word", 160)}><b>이대로<br><em>인쇄해도 될까요?</em></b></div>
      <div class="fm-intro-paper" ${cue("land", 360)}>${sheet({numbers:[1,2,3,4,5]})}</div>
    </div>`;
    return `<div class="fm-work-flow">
      <div ${cue("drop")}>${preview("before")}</div>
      <div class="fm-work-aside" ${cue("word", 670)}><small>내일 나눠 줄 활동지</small><b>둘째 쪽에<br>남은 문항은 하나</b></div>
    </div>`;
  }

  function desk(s) {
    const assigned = s === 2;
    const reply = assigned ? "파일을 열어 확인할게요." : instruction;
    const request = assigned ? "인쇄할 수 있게 준비해 줘." : "활동지 문구를 써 줘.";
    const steps = assigned ? ["파일을 연다", "인쇄 미리보기를 연다", "필요한 부분을 고친다"] :
      ["붙여 넣고 미리보기를 연다", "5번이 2쪽으로 넘어간 걸 본다", "“한 쪽에 들어가게 고쳐 줘.”"];
    return `<div class="fm-desk-flow">
      <div class="fm-desk" ${cue("split")}><small>채팅창 하나, 책상 하나</small>
        <p class="fm-message fm-message-teacher" ${cue("slip", 220)}><b>교사</b><span>${request}</span></p>
        <p class="fm-message fm-message-ai" ${cue("print", 580)}><b>AI</b><span>${reply}</span></p>
        ${s === 1 ? `<div class="fm-desk-peek" ${cue("drop", 960)}><small>인쇄 미리보기</small>
          <span>1~4번</span><span>5번</span></div>` : ""}
        ${assigned ? `<div class="fm-desk-file" ${cue("land", 420)}>첨부 · 읽기 활동지</div>` : ""}
      </div>
      <div class="fm-desk-next">
        ${s === 0 ? `<p class="fm-chat-result" ${cue("word", 720)}><small>채팅창에서 받은 것</small><b>활동지 문구</b></p>` :
          `<small ${cue("word", 620)}>${assigned ? 'AI 한 명이 이어서' : '교사가 이어서'}</small>
          <ol>${steps.map((action, index) => `<li ${cue("print", 750 + index * 310)}>${action}</li>`).join("")}</ol>`}
      </div>
    </div>`;
  }

  function preview(mode) {
    const after = mode === "after";
    const inspect = mode === "inspect";
    const pages = after ? `${sheet({numbers:[1,2,3,4,5],page:"1/1",moving:true})}
        <div class="fm-turn-page" aria-hidden="true">${sheet({page:"2/2",continuation:true})}</div>` :
      `${sheet({numbers:[1,2,3,4],page:"1/2",duplicate:true})}
        ${sheet({numbers:[5],page:"2/2",continuation:true,extra:inspect ? "" : "fm-overflow-sheet"})}`;
    return `<div class="fm-print-window fm-print-${mode}">
      <div class="fm-print-toolbar">${inspect ? "활동지 → 인쇄 미리보기" : "인쇄 미리보기"}<span>A4</span></div>
      <div class="fm-print-pages">${pages}</div>
    </div>`;
  }

  function prepare(s) {
    if (s === 0) return `<div class="fm-work-flow">
      <div class="fm-condition-note" ${cue("slip")}><small>교사가 건넨 조건</small>
        <div class="fm-condition-grid">${conditions.map((condition, i) =>
          `<b ${cue("land", 220 + i * 160)}>${condition}</b>`).join("")}</div>
      </div>
      <div class="fm-work-aside" ${cue("word", 720)}><b>이 조건대로<br>활동지를 준비해 줘.</b></div>
    </div>`;
    if (s === 1) return `<div class="fm-work-flow">
      <div class="fm-editor-window" ${cue("drop")}>
        <div class="fm-print-toolbar">문서 편집기</div>
        <div class="fm-editor-content" ${cue("print", 480)}>${sheet({numbers:[1,2,3,4,5],duplicate:true})}</div>
      </div>
      <div class="fm-work-aside" ${cue("word", 540)}><small>AI 한 명</small><b>활동지 파일 열기</b></div>
    </div>`;
    return `<div class="fm-work-flow">
      <div ${cue("fold")}>${preview("inspect")}</div>
      <div class="fm-work-aside" ${cue("word", 590)}><small>AI 한 명</small><b>인쇄 미리보기<br>열어 확인하기</b></div>
    </div>`;
  }

  function revise(s) {
    if (s === 0) return `<div class="fm-work-flow fm-proof-flow">
      ${preview("before")}
      <div class="fm-work-aside fm-work-alert" ${cue("word", 630)}>
        <b><em>5번만</em><br>2쪽으로 넘어갔다</b><span>목표는 A4 1쪽</span>
      </div>
    </div>`;
    if (s === 1) return `<div class="fm-work-flow fm-proof-flow">
      <div class="fm-edit-proof" ${cue("drop")}>
        <div class="fm-print-toolbar">활동지 편집</div>
        <div class="fm-edit-lines">
          <span>${instruction}</span>
          <del class="fm-duplicate">${instruction}</del>
        </div>
        <div class="fm-edit-locked" ${cue("print", 930)}>5문항 · 본문 11pt · 답칸 유지</div>
      </div>
      <div class="fm-work-aside" ${cue("word", 550)}><b>중복된 안내<br>한 줄만 지운다</b></div>
    </div>`;
    return `<div class="fm-work-flow fm-proof-flow">
      ${preview("after")}
      <div class="fm-work-aside fm-work-finish">
        <small ${cue("print", 1220)}>다시 연 인쇄 미리보기</small>
        <b ${cue("count", 1220)}>1/1</b>
        <span ${cue("print", 1510)}>5문항 · 본문 11pt · 답칸 유지</span>
        <strong ${cue("stamp", 1800)}>인쇄는 교사가 결정</strong>
      </div>
    </div>`;
  }

  const singleTasks = ["열기", "고치기", "확인하기", "저장"];

  function single(s) {
    if (s === 2) return singleQuestion();
    return `<div class="fm-score"><div class="fm-counter"><small>${s===0?"업무 단계":"담당 에이전트"}</small>
      <b ${cue("count")}>${s===0?"4":"1"}</b><span>${s===0?"단계":"명"}</span></div>
      <div class="fm-trackfield"><div class="fm-runner run-${s}">${window.foundationCharacter("runner")}<b>담당자 1명</b></div><div class="fm-course">${singleTasks.map((v,i)=>`<span ${cue("strike",140+i*170)}><i></i>${v}</span>`).join("")}</div></div></div>`;
  }

  function singleQuestion() {
    const stop = 1320;
    return `<div class="fm-score fm-score--question" style="--run-until:${stop}ms">
      <div class="fm-question-case" ${cue("slip")}><small>가정</small>
        <b>그래도 넘친다면</b><span>한 쪽에 맞추려면<br>답칸을 줄여야 한다.</span>
      </div>
      <div class="fm-trackfield">
        <div class="fm-runner fm-runner-stop">${window.foundationCharacter("runner", 0, stop, "runner-stop")}
          <b ${cue("print", stop)}>멈춤</b></div>
        <div class="fm-course">${singleTasks.map((task,i)=>`<span ${cue("strike",140+i*170)}><i></i>${task}</span>`).join("")}</div>
        <p class="fm-runner-ask" ${cue("word", stop + 170)}>“두 쪽을 써도 될까요?”</p>
        <p class="fm-runner-decision" ${cue("print", stop + 760)}><b>쪽수는 선생님이 결정</b><span>자동 인쇄 없음</span></p>
      </div>
    </div>`;
  }

  function instructions(s) {
    if (s === 0) return `<div class="fm-rulepair"><div class="fm-loose" ${cue("land")}><small>이번 활동지</small><b>5문항으로<br>만들기</b></div>
      <div class="fm-manual-cover" ${cue("slip",320)}><small>매번 지킬 규칙</small><b>A4 한 쪽<br>본문 11pt<br>답칸 그대로</b><i></i></div></div>`;
    if (s === 2) return `<div class="fm-proof"><div ${cue("slip")}><small>새 작업</small><b>활동지를 새로 만들어 줘.</b></div>
      <span ${cue("strike",420)}>→</span><div class="fm-proof-sheet" ${cue("print",680)}><small>지침을 읽고 작성</small><b>새 활동지</b><strong ${cue("stamp",1100)}>미리보기 확인</strong></div></div>`;
    const leaf=(name,tool,side)=>`<div class="fm-leaf ${side}" ${cue(side==="right"?"fold":"slip",side==="right"?320:0)}>
      <small>${tool}</small><b>${name}</b><span ${cue("highlight",990)}>프로젝트 지침</span></div>`;
    return `<div class="fm-book">${leaf("AGENTS.md","Codex","left")}${leaf("CLAUDE.md","Claude Code","right")}<i class="fm-bookmark" aria-hidden="true"></i></div>`;
  }

  const drawings=[definition,desk,prepare,revise,single,instructions];
  const labels=["에이전트의 정의","채팅 답과 일 맡기기","활동지 조건과 인쇄 미리보기","활동지를 한 쪽으로 수정","한 담당자의 네 단계","상시 업무 지침","담당자 사이의 파일 인계","총괄과 서브에이전트","작업의 병렬 진행과 합류","작업 공간과 도구","실행 환경과 권한","스킬의 업무 절차"];
  window.drawFoundation=(n,s)=>{
    if(!Number.isInteger(n)||n<1||n>labels.length)return "";
    const step=Number.isInteger(s)?Math.max(0,Math.min(2,s)):0;
    const content=n<=6?drawings[n-1](step):window.drawFoundationLate(n,step);
    return `<section class="fa-scene fa-slide-${n} fa-step-${step}" aria-label="${labels[n-1]}">${content}</section>`;
  };
})();
