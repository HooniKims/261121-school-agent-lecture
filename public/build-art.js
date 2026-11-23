// 13~18장 '직접 만들기' 화면: 윈도우 탐색기·메모장·저장 창 모션과 Codex 실행 영상.
// window.drawBuild(장면 1~6, 단계 0~2) 가 HTML 을 돌려주고,
// window.buildMotion(#drawing) 이 타이핑·영상 재생처럼 시간에 따라 진행되는 동작을 시작한다.
(() => {
  "use strict";

  const esc = text => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const ico = kind => `<i class="bd-ico bd-${kind}" aria-hidden="true"></i>`;
  const controls = '<span class="w-ctl" aria-hidden="true"><i></i><i></i><i></i></span>';
  const call = (title, text, extra = "") =>
    `<div class="bd-call"${extra}><strong>${title}</strong><span>${text}</span></div>`;
  const side = (...cards) => `<div class="bd-side">${cards.join("")}</div>`;
  const cued = (n, title, text) => call(title, text, ` data-cue="${n}"`);

  // ── AGENTS.md 본문 (demo/회의록 에이전트/AGENTS.md 와 같은 내용) ──
  const AGENTS = [
    [
      ['# 회의록 에이전트\n\n솔빛연습학교 회의 녹음을 회의록으로 만든다.\n', 0],
      ['"회의록 만들어 줘"라고 하면 묻지 말고 끝까지 진행한다.\n\n', 1],
      ['## 순서\n1. 녹음 폴더에서 회의록이 아직 없는 녹음 파일을 찾아 받아쓴다.\n2. 양식/회의록 양식.hwpx 의 항목 순서대로 내용을 채운다.\n3. 회의록 폴더에 "날짜_회의이름_회의록.hwpx" 로 저장한다.\n4. 저장한 파일을 다시 열어 글자가 잘리거나 겹친 곳이 없는지 확인하고, 있으면 고쳐 다시 저장한다.\n5. 끝나면 저장한 파일 이름과 확인 필요 항목만 짧게 알려 준다. 인사말이나 호칭은 쓰지 않는다.\n', 2],
    ],
    [
      ['\n## 양식\n- 회의명, 일시, 장소, 참석자, 작성자, 안건, 논의 내용, 결정 사항, 다음 회의\n- 결정 사항은 표로 정리한다. (결정 내용 / 담당 / 기한)\n', 0],
      ['\n## 로고\n- 로고/학교로고.png 를 첫 장 왼쪽 위에 넣는다.\n', 1],
      ['\n## 기본 레이아웃\n- A4 세로, 여백 20mm\n- 제목은 가운데 18pt 굵게, 본문 함초롬돋움 11pt\n- 항목 이름과 담당·기한은 가운데, 내용은 왼쪽 정렬\n', 2],
    ],
    [
      ['\n## 분량\n- A4 한 쪽. 발언을 그대로 옮기지 말고 안건마다 3줄 이내로 요약한다.\n', 0],
      ['\n## 지킬 것\n- 녹음에서 확인되지 않는 이름, 날짜, 금액은 지어내지 않고 "확인 필요"로 적는다.\n- 매번 녹음을 처음부터 받아쓴다. 예전에 만든 회의록이나 초안을 가져다 쓰지 않는다.\n', 1],
      ['- 회의록은 초안이다. 결재와 공유는 교사가 한다.', 2],
    ],
  ];
  const agentsText = upTo => AGENTS.slice(0, upTo).flat().map(([text]) => text).join("");
  const TYPE = {
    "agents-0": AGENTS[0], "agents-1": AGENTS[1], "agents-2": AGENTS[2],
    "save-name": [["AGENTS.md", 0]],
    "folder-name": [["회의록 에이전트", 0]],
  };
  window.BUILD_AGENTS_TEXT = agentsText(3);
  const lineCol = text => {
    const lines = text.split("\n");
    return `줄 ${lines.length}, 열 ${lines.at(-1).length + 1}`;
  };

  // ── 윈도우 창 부품 ──
  const titleBar = (icon, name, dirty = false) =>
    `<div class="w-bar"><span class="w-tab">${ico(icon)}<span>${name}</span><b>${dirty ? "●" : "×"}</b></span><span class="w-plus">+</span>${controls}</div>`;

  function notepad({ tab, dirty = true, body, pos = "줄 1, 열 1", menu = "", tone = "" }) {
    return `<div class="w11 np ${tone}">
      ${titleBar("note", tab, dirty)}
      <div class="np-menu"><span${menu ? ' class="on"' : ""}>파일</span><span>편집</span><span>보기</span>${menu}</div>
      <div class="np-text">${body}</div>
      <div class="np-status"><span class="np-pos">${pos}</span><span>100%</span><span>Windows (CRLF)</span><span>UTF-8</span></div>
    </div>`;
  }
  const typed = (done, id) =>
    `<span class="np-done">${esc(done)}</span><span class="np-typing" data-type="${id}"></span><i class="np-caret" aria-hidden="true"></i>`;

  const exRow = (kind, name, type, tone = "", date = "2026-11-18 오후 4:10") =>
    `<div class="ex-row ${tone}">${ico(kind)}<span class="ex-name">${name}</span><span>${date}</span><span>${type}</span></div>`;
  const navTree = (open, kids = []) => `
    <span>${ico("home")}홈</span><span>${ico("desk")}바탕 화면</span>
    <span class="${open ? "" : "on"}">${ico("docs")}문서</span>
    ${open ? `<span class="ex-kid on">${ico("folder")}회의록 에이전트</span>${kids.map(k => `<span class="ex-kid2">${ico("folder")}${k}</span>`).join("")}` : ""}
    <span>${ico("down")}다운로드</span>`;
  function explorer({ title, path, nav, rows, tone = "" }) {
    return `<div class="w11 ex ${tone}">
      ${titleBar("folder", title)}
      <div class="ex-tools"><span class="ex-new">새로 만들기</span><i></i><i></i><i></i><i></i><span>정렬</span><span>보기</span></div>
      <div class="ex-addr"><span class="ex-arrows" aria-hidden="true">←&ensp;→&ensp;↑</span><span class="ex-path">${path.map(p => `<b>${p}</b>`).join("<i>›</i>")}</span><span class="ex-search">${path.at(-1)} 검색</span></div>
      <div class="ex-body"><div class="ex-nav">${nav}</div>
        <div class="ex-list"><div class="ex-head"><span>이름</span><span>수정한 날짜</span><span>유형</span></div>${rows.join("")}</div></div>
    </div>`;
  }
  const FOLDERS = { 녹음: "녹음", 로고: "로고", 양식: "양식", 회의록: "회의록" };
  const folderRow = (name, tone = "") => exRow("folder", FOLDERS[name], "파일 폴더", tone);

  // ── 1. 무엇을 만드나 ──
  function goal(step) {
    if (step === 0) {
      const stepCard = (n, icon, title, text, message = false) =>
        `<div class="bd-step">${ico(icon)}<small>${n}</small><strong>${title}</strong><span${message ? ' data-chat="user" data-chat-delay="700"' : ""}>${text}</span></div>`;
      return `<div class="bd bd-one bd-goal">
        <div class="bd-goal-title"><small>오늘 만들 것</small><strong>회의록 <em>에이전트</em></strong></div>
        <div class="bd-steps">
          ${stepCard("하나", "folder", "폴더를 만든다", "양식과 로고를 넣는다")}<span class="bd-arrow"></span>
          ${stepCard("둘", "note", "메모장에 규칙을 쓴다", "AGENTS.md로 저장한다")}<span class="bd-arrow"></span>
          ${stepCard("셋", "codex", "Codex에 회의록을 맡긴다", "“회의록 만들어 줘”", true)}
        </div>
      </div>`;
    }
    if (step === 1) {
      const chip = (title, text) => `<div class="bd-chip"><strong>${title}</strong><span>${text}</span></div>`;
      return `<div class="bd bd-one bd-manual">
        <div class="bd-who">${ico("person")}<span>지금은 <em>교사가 직접</em></span></div>
        <div class="bd-chain">
          ${chip("녹음 다시 듣기", "처음부터 끝까지")}<span class="bd-arrow"></span>
          ${chip("받아 적기", "놓친 발언은 다시 듣기")}<span class="bd-arrow"></span>
          ${chip("양식에 옮기기", "칸마다 붙여 넣기")}<span class="bd-arrow"></span>
          ${chip("분량 줄이기", "한 쪽에 맞게")}
        </div>
        <div class="bd-return"><span>다음 회의에도 처음부터 다시</span></div>
      </div>`;
    }
    return machine("11월18일_교직원협의회.m4a", "회의록 초안");
  }
  function machine(audioName, outName, extra = "") {
    return `<div class="bd bd-one bd-machine">
      <div class="bd-io bd-in">${ico("audio")}<strong>녹음 파일</strong><span>${audioName}</span>
        <div class="bd-wave" aria-hidden="true">${"<i></i>".repeat(14)}</div></div>
      <span class="bd-pipe"><i></i></span>
      <div class="bd-agent"><small>회의록 에이전트 폴더</small>
        <div class="bd-agent-files"><span>${ico("md")}AGENTS.md</span><span>${ico("hwpx")}양식</span><span>${ico("img")}로고</span></div>
        <em><span data-chat="user" data-chat-delay="250">“회의록 만들어 줘”</span></em></div>
      <span class="bd-pipe bd-pipe-2"><i></i></span>
      <div class="bd-io bd-out"><div class="bd-page" aria-hidden="true"><img src="/build/logo.png" alt=""><b>회 의 록</b><i></i><i></i><i></i><i></i><i></i></div>
        <strong>${outName}</strong><span>양식 · 로고 · 한 쪽</span></div>
      ${extra}
    </div>`;
  }

  // ── 2. 폴더 ──
  function folder(step) {
    if (step === 0) {
      const rows = [
        exRow("folder", "교육과정", "파일 폴더", "ex-dim", "2026-09-02 오전 9:14"),
        exRow("folder", "학급 경영", "파일 폴더", "ex-dim", "2026-10-21 오후 2:40"),
        `<div class="ex-row ex-new-row">${ico("folder")}<span class="ex-name"><span class="ex-rename"><span data-type="folder-name" data-delay="900" data-speed="70"></span><i class="np-caret"></i></span></span><span>2026-11-18 오후 4:02</span><span>파일 폴더</span></div>`,
      ];
      return `<div class="bd">${explorer({ title: "문서", path: ["문서"], nav: navTree(false), rows })}
        ${side(
          call("‘문서’ 폴더의 빈 곳을 오른쪽 클릭", "새로 만들기 → 폴더"),
          call("새 폴더 이름", "회의록 에이전트"),
          call("작업 폴더", "Codex에서 이 폴더를 엽니다"),
        )}</div>`;
    }
    if (step === 1) {
      const rows = [folderRow("로고", "ex-in ex-in-2"), folderRow("양식", "ex-in")];
      return `<div class="bd">${explorer({ title: "회의록 에이전트", path: ["문서", "회의록 에이전트"], nav: navTree(true, ["로고", "양식"]), rows })}
        ${side(
          `<div class="bd-call bd-drop">${ico("hwpx")}<strong>회의록 양식.hwpx</strong><span>학교에서 쓰는 양식을 ‘양식’ 폴더에 복사</span></div>`,
          `<div class="bd-call bd-drop">${ico("img")}<strong>학교로고.png</strong><span>회의록에 넣을 그림을 ‘로고’ 폴더에 복사</span><img class="bd-logo-thumb" src="/build/logo.png" alt="솔빛연습학교 로고"></div>`,
        )}</div>`;
    }
    const rows = [folderRow("녹음", "ex-hot"), folderRow("로고"), folderRow("양식"), folderRow("회의록", "ex-hot ex-hot-2")];
    return `<div class="bd">${explorer({ title: "회의록 에이전트", path: ["문서", "회의록 에이전트"], nav: navTree(true, ["녹음", "로고", "양식", "회의록"]), rows })}
      ${side(
        `<div class="bd-call bd-drop">${ico("audio")}<strong>선생님이 넣는 곳 · 녹음</strong><span>11월18일_교직원협의회.m4a</span></div>`,
        `<div class="bd-call bd-drop bd-result">${ico("hwpx")}<strong>Codex가 저장할 곳 · 회의록</strong><span>회의마다 회의록 초안 한 파일</span></div>`,
      )}</div>`;
  }

  // ── 3. 메모장에 AGENTS.md 쓰기 ──
  const WRITE_NOTES = [
    [["맡길 일", "회의 녹음을 회의록으로 정리"], ["시작할 때", "“회의록 만들어 줘”라고 요청하면"], ["어떤 순서인가", "받아쓰기 → 양식 → 저장 → 확인 → 알리기"]],
    [["양식", "어떤 칸을 어떤 순서로 채울지"], ["로고", "어느 파일을 어디에 넣을지"], ["기본 레이아웃", "종이 · 여백 · 글꼴 · 정렬"]],
    [["분량", "한 쪽, 안건마다 3줄 이내"], ["지어내지 않기", "녹음에 없는 이름은 “확인 필요”"], ["교사가 할 일", "초안 확인 후 결재·공유"]],
  ];
  function write(step) {
    return `<div class="bd">${notepad({ tab: "제목 없음", body: typed(agentsText(step), "agents-" + step) })}
      ${side(...WRITE_NOTES[step].map(([title, text], i) => cued(i, title, text)))}</div>`;
  }

  // ── 4. AGENTS.md 로 저장 ──
  function save(step) {
    if (step === 0) {
      const item = (name, key, tone = "") => `<div class="${tone}"><span>${name}</span><kbd>${key}</kbd></div>`;
      const menu = `<div class="np-drop">
        ${item("새 탭", "Ctrl+N")}${item("새 창", "Ctrl+Shift+N")}${item("열기", "Ctrl+O")}<hr>
        ${item("저장", "Ctrl+S")}${item("다른 이름으로 저장", "Ctrl+Shift+S", "on")}${item("모두 저장", "Ctrl+Alt+S")}<hr>
        ${item("인쇄", "Ctrl+P")}
        <i class="bd-pointer" aria-hidden="true"></i></div>`;
      return `<div class="bd">${notepad({ tab: "제목 없음", body: `<span class="np-done">${esc(agentsText(3))}</span>`, pos: lineCol(agentsText(3)), menu, tone: "np-top" })}
        ${side(
          call("파일 → 다른 이름으로 저장", "그냥 ‘저장’을 눌러도 처음에는 같은 창이 뜬다"),
          `<div class="bd-call bd-keys"><strong>단축키</strong><p><kbd>Ctrl</kbd><b>+</b><kbd>Shift</kbd><b>+</b><kbd>S</kbd></p></div>`,
        )}</div>`;
    }
    if (step === 1) {
      const dialog = `<div class="w11 sv">
        <div class="w-bar sv-bar"><span class="sv-title">다른 이름으로 저장</span><span class="w-ctl sv-x" aria-hidden="true"><i></i></span></div>
        <div class="ex-addr"><span class="ex-arrows" aria-hidden="true">←&ensp;→&ensp;↑</span><span class="ex-path"><b>문서</b><i>›</i><b>회의록 에이전트</b></span><span class="ex-search">회의록 에이전트 검색</span></div>
        <div class="ex-body sv-body"><div class="ex-nav">${navTree(true)}</div>
          <div class="ex-list"><div class="ex-head"><span>이름</span><span>수정한 날짜</span><span>유형</span></div>${["녹음", "로고", "양식", "회의록"].map(n => folderRow(n)).join("")}</div></div>
        <div class="sv-fields">
          <label>파일 이름(N):</label><div class="sv-input sv-name"><span data-type="save-name" data-delay="2300" data-speed="95"></span><i class="np-caret"></i></div>
          <label>파일 형식(T):</label><div class="sv-input sv-type"><span class="sv-type-old">텍스트 문서 (*.txt)</span><span class="sv-type-new">모든 파일 (*.*)</span><b aria-hidden="true">⌄</b></div>
        </div>
        <div class="sv-foot"><span>인코딩(E):</span><span class="sv-enc">UTF-8 <b aria-hidden="true">⌄</b></span><span class="sv-save">저장(S)</span><span class="sv-cancel">취소</span></div>
      </div>`;
      return `<div class="bd">${dialog}
        ${side(
          `<div class="bd-call bd-bad"><strong>텍스트 문서 (*.txt)</strong><span>이름 끝에 <em>.txt</em>가 붙으면 Codex가 지침으로 읽지 못한다.</span></div>`,
          `<div class="bd-call bd-good"><strong>모든 파일 (*.*)</strong><span>이름에 <em>AGENTS.md</em>를 입력하고 저장한다.</span></div>`,
          call("인코딩은 UTF-8", "기본값 그대로 둔다"),
        )}</div>`;
    }
    const rows = [folderRow("녹음"), folderRow("로고"), folderRow("양식"), folderRow("회의록"),
      exRow("md", "AGENTS.md", "MD 파일", "ex-hot ex-in", "2026-11-18 오후 4:21")];
    return `<div class="bd">${explorer({ title: "회의록 에이전트", path: ["문서", "회의록 에이전트"], nav: navTree(true, ["녹음", "로고", "양식", "회의록"]), rows })}
      ${side(
        `<div class="bd-read"><div>${ico("codex")}<strong>이 폴더에서 Codex가 하는 일</strong></div>
          <ol><li><b>AGENTS.md</b>를 지침으로 읽는다</li><li>교사의 요청을 받는다</li><li>지침에 따라 회의록을 쓴다</li></ol></div>`,
        call("끝에 .txt가 없는지 확인", "탐색기 보기 → 표시 → 파일 확장명"),
      )}</div>`;
  }

  // ── 5. Codex 실행 (Recordly 녹화 영상) ──
  // RUN_CUES: 3단계 영상에서 오른쪽 목록이 켜지는 시각(초). 영상 편집 후 값을 맞춘다.
  const RUN = window.BUILD_RUN = {
    cues: [0.2, 0.8, 6.5, 13.9, 17.5],
    labels: [["규칙 확인", "AGENTS.md"], ["녹음 찾기", "아직 회의록을 쓰지 않은 녹음"], ["받아쓰기", "녹음 속 발언을 글로 옮김"], ["양식 채우기", "로고 · 표 · 한 쪽"], ["저장하고 확인", "문서를 다시 열어 잘림 확인"]],
  };
  const video = (name, tone = "") =>
    `<div class="bd-screen ${tone}"><video muted playsinline preload="auto" data-start="/build/${name}-start.jpg" data-end="/build/${name}-end.jpg" data-gif="/build/${name}.gif" src="/build/${name}.mp4"></video></div>`;
  window.buildArtParts = {notepad, video};

  function run(step) {
    if (step === 0) {
      return `<div class="bd bd-run">
        <div class="bd-screen"><img src="/build/codex-open.jpg" alt="ChatGPT 앱 Work 탭에 회의록 에이전트 폴더가 선택된 화면"></div>
        ${side(
          call("ChatGPT 데스크톱 앱 → Work", "내 컴퓨터의 폴더에서 일을 맡기는 곳"),
          call("작업 폴더 고르기", "입력창 아래에서 ‘회의록 에이전트’"),
          call("폴더를 신뢰할지 물으면", "내가 만든 폴더가 맞는지 확인하고 답한다"),
        )}</div>`;
    }
    if (step === 1) {
      return `<div class="bd bd-run">${video("codex-ask")}
        ${side(
          `<div class="bd-call bd-say"><strong>“회의록 만들어 줘”</strong><span>입력한 것은 이 한 문장</span></div>`,
          call("미리 적어 둔 내용", "양식 · 로고 · 글자 크기 · 분량"),
          call("Codex가 읽는 파일", "작업 폴더의 AGENTS.md"),
        )}</div>`;
    }
    return `<div class="bd bd-run">${video("codex-work").replace("</div>", '<span class="bd-fast">실제 3분 59초 · 기다리는 구간은 빠르게</span></div>')}
      <div class="bd-side bd-track"><small>Codex가 요청을 받고 한 일</small>
        ${RUN.labels.map(([title, text], i) => `<div class="bd-tick" data-at="${RUN.cues[i]}"><b>${i + 1}</b><strong>${title}</strong><span>${text}</span></div>`).join("")}
      </div></div>`;
  }

  // ── 6. 결과 확인 ──
  // MARKS: 결과 문서 그림(/build/result.png) 위 강조 상자 [왼쪽, 위, 너비, 높이] (그림 크기에 대한 %).
  // 녹화 때 실제로 나온 회의록에 맞춘 값이다. 결과 그림을 바꾸면 함께 고친다.
  const MARKS = window.BUILD_MARKS = {
    logo: [9.26, 6.54, 18.45, 4.27],
    form: [9.13, 14.43, 81.74, 34.82],
    checks: [[31.3, 19.06, 14.61, 1.91], [63.48, 19.06, 8.88, 1.91], [22.1, 22.48, 13.29, 1.91], [63.48, 22.48, 8.88, 1.91], [65.24, 59.71, 8.88, 1.91], [65.24, 62.91, 8.88, 1.91], [65.24, 72.53, 8.88, 1.91]],
    shift: 16,
  };
  const box = ([x, y, w, h], tone, inner = "") =>
    `<i class="bd-mark ${tone}" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%">${inner}</i>`;
  const paper = (alt, marks, shift = 0) =>
    `<div class="bd-sheet"><div class="bd-paper${shift ? " bd-scroll" : ""}" style="--shift:-${shift}%"><img src="/build/result.png" alt="${alt}">${marks}</div></div>`;
  function result(step) {
    if (step === 0) {
      return `<div class="bd bd-check">
        <div class="bd-doc">${paper("에이전트가 만든 솔빛연습학교 교직원 협의회 회의록", box(MARKS.logo, "bd-mark-1", "<b>1</b>") + box(MARKS.form, "bd-mark-2", "<b>2</b>"))}
          <div class="bd-mini"><small>전체 · A4 한 쪽</small><img src="/build/result.png" alt=""><i class="bd-mark bd-mark-3"><b>3</b></i></div></div>
        <div class="bd-side">
          <div class="bd-call bd-rule"><b>1</b><strong>로고</strong><span>첫 장 왼쪽 위에 학교 로고</span></div>
          <div class="bd-call bd-rule"><b>2</b><strong>양식</strong><span>학교 양식의 항목 순서와 결정 사항 표</span></div>
          <div class="bd-call bd-rule"><b>3</b><strong>분량</strong><span>A4 한 쪽, 안건마다 3줄 이내</span></div>
        </div></div>`;
    }
    if (step === 1) {
      return `<div class="bd bd-check">
        <div class="bd-doc">${paper("회의록에서 확인 필요로 표시된 부분", MARKS.checks.map(mark => box(mark, "bd-mark-warn")).join(""), MARKS.shift)}</div>
        <div class="bd-side">
          <div class="bd-call bd-quote"><small>AGENTS.md · 지킬 것</small><strong>확인되지 않는 이름, 날짜, 금액은 지어내지 않고 “확인 필요”로 적는다.</strong></div>
          <div class="bd-call bd-teacher"><strong>결재 전에 교사가 확인</strong><span>날짜 · 담당 · 기한을 녹음과 대조한다</span></div>
        </div></div>`;
    }
    return machine("12월2일_교직원협의회.m4a", "새 회의록 초안",
      `<div class="bd-next bd-feedback">
        <span><b>이번 회의록에</b> 확인한 담당자 이름을 적는다</span>
        <span><b>AGENTS.md에</b> “담당자를 알 수 없으면 ‘확인 필요’로 적는다”</span>
      </div>`)
      .replace("bd-machine", "bd-machine bd-again");
  }

  const scenes = [goal, folder, write, save, run, result];
  window.drawBuild = (n, step) => scenes[n - 1](step);

  // ── 시간에 따라 진행되는 동작: 타이핑, 영상 재생 ──
  let token = 0;
  window.buildMotion = root => {
    const mine = ++token;
    if (!root.querySelector(".bd, .bd-screen video")) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const alive = () => mine === token && root.isConnected;

    root.querySelectorAll("[data-type]").forEach(target => {
      const segments = TYPE[target.dataset.type];
      const box = target.closest(".np-text");
      const before = box ? box.querySelector(".np-done").textContent : "";
      const pos = box ? box.parentElement.querySelector(".np-pos") : null;
      const scope = target.closest(".bd");
      const light = cue => scope.querySelector(`[data-cue="${cue}"]`)?.classList.add("on");
      const settle = () => {
        if (box) box.scrollTop = box.scrollHeight;
        if (pos) pos.textContent = lineCol(before + target.textContent);
      };
      if (still) {
        target.textContent = segments.map(([text]) => text).join("");
        segments.forEach(([, cue]) => light(cue));
        settle();
        return;
      }
      settle();
      const speed = Number(target.dataset.speed || 15);
      let seg = 0, at = 0;
      const tick = () => {
        if (!alive()) return;
        if (seg >= segments.length) { target.parentElement.classList.add("typed"); return; }
        const [text, cue] = segments[seg];
        if (at === 0) light(cue);
        const char = text[at++];
        target.textContent += char;
        settle();
        let wait = char === "\n" ? speed * 9 : speed + Math.random() * speed * .8;
        if (at >= text.length) { seg++; at = 0; wait = speed * 26; }
        setTimeout(tick, wait);
      };
      setTimeout(tick, Number(target.dataset.delay || 650));
    });

    root.querySelectorAll(".bd-screen video").forEach(video => {
      const ticks = [...root.querySelectorAll(".bd-tick")];
      if (still) {
        // 움직임을 줄인 환경과 PPT 캡처에서는 영상의 마지막 장면을 그림으로 보여 준다.
        const frame = new Image();
        frame.src = video.dataset.end;
        frame.alt = "ChatGPT 앱에서 회의록 에이전트가 작업을 마친 화면";
        video.replaceWith(frame);
        ticks.forEach(tick => tick.classList.add("on"));
        return;
      }
      video.poster = video.dataset.start;
      const sync = () => ticks.forEach(tick => tick.classList.toggle("on", video.currentTime >= Number(tick.dataset.at)));
      video.addEventListener("timeupdate", sync);
      video.addEventListener("ended", () => ticks.forEach(tick => tick.classList.add("on")));
      // 영상을 재생할 수 없는 환경(코덱·자동 재생 차단)에서는 같은 장면의 GIF로 바꾼다.
      // 오른쪽 목록은 GIF 재생 시간에 맞춰 같은 시각에 켠다.
      let swapped = false;
      const useGif = () => {
        if (swapped || !alive()) return;
        swapped = true;
        const gif = new Image();
        gif.src = video.dataset.gif;
        gif.alt = "ChatGPT 앱에서 회의록 에이전트가 일하는 화면";
        video.replaceWith(gif);
        ticks.forEach(tick => setTimeout(() => { if (alive()) tick.classList.add("on"); }, Number(tick.dataset.at) * 1000));
      };
      video.addEventListener("error", useGif);
      setTimeout(() => {
        if (!alive()) return;
        video.play().catch(useGif);
        // 1.5초가 지나도 재생 위치가 움직이지 않으면 GIF로 바꾼다.
        setTimeout(() => { if (alive() && !swapped && video.currentTime === 0) useGif(); }, 1500);
      }, 500);
    });
  };
})();
