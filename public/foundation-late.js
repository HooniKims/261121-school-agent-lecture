// 전반 7~12장 그림. window.drawFoundationLate(장 번호, 단계 0~2) → 장면 내부 HTML.
// 상위 section(fa-scene fa-slide-N fa-step-S)은 foundation-art.js가 감싼다. 파일 이동은 CSS로, 역할별 GIF 재생은 foundation-characters.js로 맞춘다.
// 모션 감소 설정에서는 각 단계의 결과를 정지 화면으로 표시한다.
// SVG 좌표계는 1000 × 272(그림 영역 90cqw × 43cqh와 같은 비율)다.
(() => {
  "use strict";

  const at = (ms, extra = "") => `style="--d:${ms}ms${extra ? ";" + extra : ""}"`;
  const bot = (tone = "") => `<i class="fl-bot ${tone}" aria-hidden="true"><b></b></i>`;
  const doc = (name, tone = "", ms = 0, extra = "") =>
    `<span class="fl-doc ${tone}" ${at(ms, extra)}><i aria-hidden="true"></i>${name}</span>`;
  const svg = body =>
    `<svg class="fl-svg" viewBox="0 0 1000 272" preserveAspectRatio="none" aria-hidden="true" focusable="false">${body}</svg>`;
  const line = (d, ms, tone = "") => `<path class="fl-line ${tone}" pathLength="1" d="${d}" ${at(ms)}/>`;

  /* 7장 · 멀티에이전트: 담당마다 책상, 맥락은 따로, 결과는 파일 릴레이 */
  const TEAM = [
    { role: "조사", character: "research", only: "자료 찾기", ctx: ["출처 12건", "통계 자료", "인터뷰 메모"], take: "", give: "조사.md" },
    { role: "기획", character: "plan", only: "영상 구성 짜기", ctx: ["구성안", "누가 볼지", "장면 순서"], take: "조사.md", give: "기획.md" },
    { role: "검토", character: "review", only: "기획안 살피기", ctx: ["빠진 내용 찾기", "사실 확인", "표현 점검"], take: "기획.md", give: "검토 의견" },
  ];
  // 사람의 시작 신호 → 담당이 일함 → 파일이 다음 책상으로 날아감 → 다시 사람의 신호
  const RELAY = { flag: [450, 4350, 8250], give: [1950, 5850, 9750], fly: [2300, 6200], travel: 1600 };

  function multi(step) {
    const desks = TEAM.map((t, i) => {
      const name = step === 2 && i === 0 ? "handoff" : t.character;
      const start = step === 2 ? RELAY.flag[i] : 400 + i * 1180;
      const actor = window.foundationCharacter(name, start, step === 2 ? 1450 : 1180);
      const head = `<div class="fl-desk-head">${actor}<strong>${t.role} <small>담당</small></strong></div>`;
      if (step === 0) {
        return `<div class="fl-desk" ${at(250 + i * 180)}>${actor}<strong class="fl-role">${t.role} 담당</strong><span class="fl-only">${t.only}</span></div>`;
      }
      if (step === 1) {
        return `<div class="fl-desk fl-desk-ctx" ${at(i * 120)}>${head}
          <small class="fl-tag">작업에 참고할 내용</small>
          <ul class="fl-ctx">${t.ctx.map((c, k) => `<li ${at(300 + k * 260 + i * 110)}>${c}</li>`).join("")}</ul></div>`;
      }
      const action = ["조사 파일 넘기기", "자료를 읽고 구성안 작성", "기획안을 원자료와 비교"][i];
      return `<div class="fl-desk fl-desk-run" ${at(RELAY.flag[i] + 100)}>
        <span class="fl-flag" ${at(RELAY.flag[i])}><b>나</b><span data-chat="user" data-chat-delay="${RELAY.flag[i] + 100}" data-chat-speed="1.35">“${t.role} 시작해 줘.”</span></span>${head}
        <span class="fl-mini">${action}</span>
        <div class="fl-io">${t.take ? doc(t.take, "fl-doc-in", RELAY.fly[i - 1] + RELAY.travel) : '<span class="fl-io-empty">조사부터 시작</span>'}
          <span class="fl-io-arrow" aria-hidden="true"></span>${doc(t.give, "fl-doc-out", RELAY.give[i])}</div></div>`;
    });
    const gap = k => step === 1
      ? `<i class="fl-wall" ${at(150 + k * 120)}><span>각자 따로</span></i>`
      : `<i class="fl-gap" aria-hidden="true"></i>`;
    const grid = `<div class="fl-desks">${desks[0]}${gap(0)}${desks[1]}${gap(1)}${desks[2]}</div>`;
    if (step === 0) {
      return `<div class="fl fl-multi fl-s0">
        <p class="fl-count" ${at(900)}>담당 AI <b>3</b>명</p>
        <div class="fl-goal" ${at(0)}><small>하나의 목표</small><strong>새 영상 만들기</strong></div>
        ${svg(line("M 500 52 C 500 96 148 84 148 128", 120) + line("M 500 52 V 128", 160) + line("M 500 52 C 500 96 852 84 852 128", 200))}
        ${grid}</div>`;
    }
    if (step === 1) return `<div class="fl fl-multi fl-s1">${grid}</div>`;
    return `<div class="fl fl-multi fl-s2">${grid}
      <div class="fl-flight" style="--travel:${RELAY.travel}ms" aria-hidden="true">
        ${doc("조사.md", "fl-fly", RELAY.fly[0], "--x0:14.8%;--x1:50%")}
        ${doc("기획.md", "fl-fly", RELAY.fly[1], "--x0:50%;--x1:85.2%")}
      </div></div>`;
  }

  /* 8장 · 서브에이전트: 목표는 총괄 한 명에게 → 나눠 주기 → 결과 회수 */
  const SUBS = [["조사", "관련 자료를 찾아 줘.", "조사 결과"], ["기획", "이 자료로 영상 구성을 짜 줘.", "구성안"], ["검토", "빠진 내용이 있는지 봐 줘.", "검토 의견"]];
  const XS = [16.5, 50, 83.5];
  function delegate(step) {
    if (step === 0) {
      const idle = SUBS.map(([r], i) => `<div class="fl-idle" style="top:${4 + i * 34}%">${window.foundationCharacter(TEAM[i].character, 0, 0)}<span>${r} 담당</span></div>`).join("");
      return `<div class="fl fl-delegate fl-s0">
        ${svg(line("M 92 120 C 260 20 680 0 818 46", 950, "fl-line-x")
          + line("M 92 136 H 818", 1030, "fl-line-x")
          + line("M 92 152 C 260 252 680 272 818 226", 1110, "fl-line-x")
          + line("M 92 136 H 452", 150, "fl-line-hot"))}
        <div class="fl-me">${bot("fl-bot-me")}<strong>나</strong></div>
        <span class="fl-say" ${at(150)}><span data-chat="user" data-chat-delay="150">“영상을 준비해 줘.”</span></span>
        <div class="fl-boss" ${at(700)}><i class="fl-ring" ${at(700)} aria-hidden="true"></i>${window.foundationCharacter("chief")}<strong>총괄</strong></div>
        <div class="fl-idles">${idle}</div>
        <span class="fl-nope" ${at(1350)}>나는 총괄에게만 요청</span>
      </div>`;
    }
    const top = small => `<div class="fl-boss fl-boss-top">${step === 2 ? window.foundationCharacter("collect", 4400, 3200) : window.foundationCharacter("chief", 0, 1650)}<strong>총괄</strong><small>${small}</small></div>`;
    if (step === 1) {
      const order = [650, 5250, 8050];
      const travel = 1350;
      return `<div class="fl fl-delegate fl-s1">${top("담당별로 일 나누기")}
        ${svg(XS.map((x, i) => line(`M 500 74 C 500 130 ${x * 10} 110 ${x * 10} 166`, order[i])).join(""))}
        ${SUBS.map(([r, task], i) => `<div class="fl-sub" style="left:${XS[i]}%"><em class="fl-num" ${at(order[i])}>${i + 1}</em>${window.foundationCharacter(TEAM[i].character, order[i] + travel, 1280)}<strong>${r} 담당</strong></div>
          <span class="fl-task" ${at(order[i], `--x:${XS[i]}%;--travel:${travel}ms`)}><span data-chat="assistant" data-chat-delay="${order[i]}">${task}</span></span>`).join("")}
        <span class="fl-back" ${at(3500, `--x:${XS[0]}%`)}>조사 결과를 기획 담당에게</span>
      </div>`;
    }
    return `<div class="fl fl-delegate fl-s2">${top("담당별 결과 모으기")}
      ${svg(XS.map((x, i) => line(`M ${x * 10} 166 C ${x * 10} 110 500 130 500 74`, 1750 + i * 1950)).join("") + line("M 590 36 H 700", 7600, "fl-line-hot"))}
      <div class="fl-final" ${at(8050)}><small>요청한 사람에게 전달</small><strong>최종 결과</strong></div>
      ${SUBS.map(([r, , result], i) => `<div class="fl-sub" style="left:${XS[i]}%">${window.foundationCharacter(TEAM[i].character, 250 + i * 1950, 1250)}<strong>${r} 담당</strong>
        <span class="fl-stamp" ${at(1500 + i * 1950)}>${result}</span></div>
        ${doc(result, "fl-rise-doc", 1750 + i * 1950, `--x:${XS[i]}%`)}`).join("")}
    </div>`;
  }

  /* 9장 · 오케스트레이션: 시간축 위의 기다림, 동시 진행, 합류와 대조 */
  const ticks = n => Array.from({ length: n }, (_, i) => `<i style="left:${(i / (n - 1)) * 100}%"></i>`).join("");
  const ruler = `<div class="fl-ruler" aria-hidden="true">${ticks(9)}<span>시간</span></div>`;
  const lane = (top, label, track, cls = "") => `<div class="fl-lane ${cls}" style="top:${top}"><b>${label}</b><div class="fl-track">${track}</div></div>`;
  function orchestrate(step) {
    if (step === 0) {
      return `<div class="fl fl-orch fl-s0">${ruler}
        ${lane("10%", "조사", `<span class="fl-bar" ${at(150, "--l:0%;--w:42%;--t:950ms")}>자료 조사</span>${doc("조사.md", "fl-done", 1100)}`)}
        ${lane("52%", "기획", `<span class="fl-wait" ${at(0, "--l:0%;--w:42%")}>조사 결과 기다리기</span>
          <span class="fl-bar" ${at(1500, "--l:44%;--w:40%;--t:900ms")}>기획 시작</span>`)}
        ${svg(line("M 572 74 C 572 120 556 112 556 150", 1250, "fl-line-hot"))}
      </div>`;
    }
    if (step === 1) {
      return `<div class="fl fl-orch fl-s1">${ruler}
        ${lane("4%", "경쟁사 조사", `<span class="fl-bar" ${at(300, "--l:0%;--w:42%;--t:1100ms")}>경쟁사.md</span>`)}
        ${lane("31%", "고객 조사", `<span class="fl-bar fl-bar-gold" ${at(300, "--l:0%;--w:42%;--t:1100ms")}>고객.md</span>`)}
        <i class="fl-start" ${at(100)}><span>동시에 시작</span></i>
        ${lane("67%", "차례로 하면", `<span class="fl-ghost" ${at(1500, "--l:0%;--w:42%")}>경쟁사</span><span class="fl-ghost" ${at(1700, "--l:43%;--w:42%")}>고객</span>`, "fl-lane-ghost")}
        <p class="fl-save" ${at(1950)}>서로의 결과가 필요 없으면<br><b>동시에 진행</b></p>
      </div>`;
    }
    return `<div class="fl fl-orch fl-s2">${ruler}
      ${lane("4%", "경쟁사 조사", `<span class="fl-bar fl-static" style="--l:0%;--w:100%">경쟁사.md · 이용자 <u>3만 명</u></span>`, "fl-lane-short")}
      ${lane("30%", "고객 조사", `<span class="fl-bar fl-bar-gold fl-static" style="--l:0%;--w:100%">고객.md · 이용자 <u>5만 명</u></span>`, "fl-lane-short")}
      ${svg(line("M 548 40 C 600 40 592 75 640 75", 100) + line("M 548 110 C 600 110 592 75 640 75", 100) + line("M 712 103 V 200", 1550))}
      <div class="fl-merge" ${at(450)}><strong>결과 모으기</strong><span>두 파일 비교</span></div>
      <p class="fl-clash" ${at(950)}>이용자 수가 달라<br><b>출처를 다시 확인</b></p>
      ${lane("72%", "기획", `<span class="fl-bar" ${at(1700, "--l:56%;--w:42%;--t:750ms")}>확인한 수치로 기획</span>`)}
    </div>`;
  }

  /* 10장 · 폴더가 책상, 터미널이 손 */
  const row = (name, kind, extra = "", ms = 0) =>
    `<li class="fl-row ${extra}" ${at(ms)}><i class="fl-ico fl-ico-${kind}" aria-hidden="true"></i><span>${name}</span></li>`;
  const explorer = (title, rows, cls = "", ms = 0) =>
    `<div class="fl-explorer ${cls}" ${at(ms)}><div class="fl-ex-bar"><i class="fl-ico fl-ico-dir" aria-hidden="true"></i>${title}</div><ul>${rows}</ul></div>`;

  function workspace(step) {
    if (step === 0) {
      return `<div class="fl fl-ws fl-s0">
        <div class="fl-chatgone" ${at(0)}><span>채팅창</span><i>묻고 답을 받는 곳</i></div>
        <span class="fl-swap" ${at(250)} aria-hidden="true"></span>
        <div class="fl-bigfolder" ${at(350)}><i class="fl-lid" aria-hidden="true"></i><i class="fl-body" ${at(600)} aria-hidden="true"></i><strong>영상 프로젝트</strong></div>
        <ul class="fl-spill">${[["기획안.md", "md"], ["대본.md", "md"], ["썸네일.png", "img"]].map(([n, k], i) =>
          `<li ${at(950 + i * 170)}><i class="fl-ico fl-ico-${k}" aria-hidden="true"></i>${n}</li>`).join("")}</ul>
        <p class="fl-mega" ${at(1450)}>작업은<br><em>폴더에서</em></p>
      </div>`;
    }
    if (step === 1) {
      const cmds = [["읽기", "기획안.md", 150], ["만들기", "요약.md", 700], ["고치기", "대본.md", 1250], ["열기", "미리보기", 1800]];
      return `<div class="fl fl-ws fl-s1">
        ${explorer("영상 프로젝트", row("기획안.md <mark>읽음</mark>", "md", "fl-read", 550) + row("대본.md <mark>수정</mark>", "md", "fl-mod", 1650)
          + row("썸네일.png", "img") + row("요약.md <mark>새 파일</mark>", "md", "fl-new", 1100))}
        <div class="fl-term"><div class="fl-term-bar"><i aria-hidden="true"></i>터미널 · 파일 작업</div>
          ${cmds.map(([v, o, ms], k) => `<code class="fl-cmd-${k}" ${at(ms)}><b>›</b> <em>${v}</em> ${o}</code>`).join("")}
          <code class="fl-ok" ${at(2250)}>✓ 결과 확인</code></div>
      </div>`;
    }
    return `<div class="fl fl-ws fl-s2">
      ${explorer("작업 전", row("기획안.md", "md") + row("대본.md", "md") + row("썸네일.png", "img"), "fl-before")}
      <span class="fl-arrow-big" ${at(250)} aria-hidden="true"></span>
      ${explorer("작업 후 같은 폴더", row("기획안.md", "md") + row("대본.md <mark>수정</mark>", "md", "fl-mod", 900) + row("썸네일.png", "img")
        + row("요약.md <mark>새 파일</mark>", "md", "fl-new", 1200) + row("미리보기.html <mark>새 파일</mark>", "web", "fl-new", 1450), "fl-after", 350)}
    </div>`;
  }

  /* 11장 · 로컬은 끄면 멈춤, 클라우드는 조건에 깨어남, 접근 범위는 권한으로 */
  function environment(step) {
    if (step === 0) {
      return `<div class="fl fl-env fl-s0">
        <div class="fl-laptop"><div class="fl-screen" ${at(1250)}>
            <small>내 컴퓨터 · 에이전트 작업 중</small><span class="fl-prog"><i ${at(100)}></i></span>
            <b class="fl-off" ${at(1550)}>작업이 멈춤</b></div>
          <div class="fl-base"><i class="fl-power" ${at(1050)} aria-hidden="true"></i><small>전원</small></div></div>
        <p class="fl-mega" ${at(1800)}>끄면<br><em>멈춘다</em></p>
        <span class="fl-local" ${at(200)}>로컬에서 실행 · 내 컴퓨터</span>
      </div>`;
    }
    if (step === 1) {
      const trig = [["예약 시간", "매일 아침 8시"], ["새 자료", "파일 도착"], ["사람의 요청", "지금 확인해 줘."]];
      return `<div class="fl fl-env fl-s1">
        <ul class="fl-triggers">${trig.map(([k, v], i) => `<li class="${i === 0 ? "fl-fire" : ""}" ${at(i === 0 ? 250 : 0)}><small>${k}</small>${i === 2 ? `<span data-chat="user">${v}</span>` : v}</li>`).join("")}</ul>
        ${svg(line("M 268 44 C 360 44 350 104 436 104", 450, "fl-line-hot") + line("M 744 104 H 790", 1450, "fl-line-hot"))}
        <div class="fl-cloud"><div class="fl-server" ${at(800)}><i class="fl-lamp" ${at(800)} aria-hidden="true"></i><strong>클라우드 컴퓨터</strong><span>필요할 때 실행 · 사용량에 따라 과금</span></div></div>
        ${doc("새 자료 확인.md", "fl-cloud-out", 1500)}
        <ol class="fl-cycle"><li ${at(0)}>대기</li><li ${at(800)}>작업 시작</li><li ${at(1900)}>다시 대기</li></ol>
      </div>`;
    }
    const perms = [["캘린더", "일정 읽기", true], ["메일", "읽기", true], ["메일", "보내기", false], ["문서 저장소", "브리핑 파일 만들기", true]];
    return `<div class="fl fl-env fl-s2">
      <div class="fl-consent"><div class="fl-consent-head">출근 준비 비서가 요청한 권한</div>
        ${perms.map(([tool, act, ok], i) => `<div class="fl-perm ${ok ? "fl-yes" : "fl-no"}" ${at(250 + i * 260)}><span><small>${tool}</small>${act}</span><em>${ok ? "허용" : "허용 안 함"}</em><i class="fl-toggle" aria-hidden="true"></i></div>`).join("")}</div>
      <div class="fl-gatebox"><i class="fl-gate" aria-hidden="true"><span>권한</span></i>
        <span class="fl-try fl-try-ok" ${at(1350)}>일정 읽기 ✓</span>
        <span class="fl-try fl-try-no" ${at(1650)}>메일 보내기 ✕</span></div>
      <p class="fl-mega fl-mega-s" ${at(2000)}>허용한 작업만 <em>실행</em></p>
    </div>`;
  }

  /* 12장 · SKILL.md: 절차를 묶어 접어 두고, 맞는 요청에 펼친다 (원본 영상 밖, 강의에서 추가) */
  const STEPS = ["회의록이 없는 새 녹음 찾기", "받아쓰기 도구로 발언 옮기기", "학교 양식의 칸 채우기", "없는 내용은 ‘확인 필요’로 남기고 저장"];
  const added = `<span class="fl-added">강의에서 추가한 내용</span>`;
  // 10.1: 되풀이하던 네 절차가 차례로 보인 뒤 SKILL.md 한 장으로 들어간다. 읽을 시간을 준 다음 하나씩 옮긴다.
  const SHORT = ["녹음 찾기", "받아쓰기", "학교 양식에 옮기기", "확인할 곳 표시"];
  const T0 = { show: 400, gap: 450, move: 4600, each: 700, line: 5100, folder: 8000, label: 8700 };
  // 10.2: ChatGPT 데스크톱 앱의 스킬 목록을 흉내 낸 모의 화면. 사이드바 → 목록 → 이름과 설명 순서로 따라간다.
  const T1 = { menu: 1500, list: 2300, find: 3900, read: 5600, hint: 7000 };
  const SKILL_LIST = [
    ["trip-notice", "체험학습 안내문 초안을 쓸 때", false],
    ["meeting-minutes", "회의 녹음으로 학교 양식에 맞는 회의록 초안 작성", true],
    ["worksheet-print", "활동지를 인쇄하기 전 쪽수를 확인할 때", false],
  ];

  function skills(step) {
    if (step === 0) {
      return `<div class="fl fl-skill fl-s0">${added}
        <ol class="fl-loose" aria-label="회의가 끝날 때마다 되풀이하는 절차">${SHORT.map((s, i) =>
          `<li style="--d:${T0.show + i * T0.gap}ms;--o:${T0.move + i * T0.each}ms;--r:${[-3, 2, -2, 3][i]}deg"><b>${i + 1}</b>${s}</li>`).join("")}</ol>
        <div class="fl-bundle" ${at(T0.folder)}>
          <ul class="fl-tree"><li class="fl-tree-dir"><i class="fl-ico fl-ico-dir" aria-hidden="true"></i>meeting-minutes</li>
            <li class="fl-tree-hot"><i class="fl-ico fl-ico-md" aria-hidden="true"></i>SKILL.md</li></ul>
          <img class="fl-folder-art" src="/art/meeting-skill-folder.webp" alt="" onerror="this.remove()">
        </div>
        <div class="fl-skillcard" ${at(150)}><div class="fl-skill-tab">되풀이하는 절차를 한 장에 적는다</div>
          <div class="fl-skill-page"><b class="fl-file-name">SKILL.md</b>
            <code class="fl-k-name"><span>name:</span> meeting-minutes</code>
            <code class="fl-k-desc"><span>description:</span> 회의 녹음으로 회의록을 써 달라고 하면 사용</code>
            <code class="fl-k-proc"><span>## 절차</span></code>
            <ol>${STEPS.map((s, i) => `<li ${at(T0.line + i * T0.each)}>${s}</li>`).join("")}</ol></div></div>
        <ul class="fl-anat">${[["이름", 0], ["언제 쓰는지", 250], ["절차", 500]].map(([t, ms]) => `<li ${at(T0.label + ms)}>${t}</li>`).join("")}</ul>
      </div>`;
    }
    if (step === 1) {
      return `<div class="fl fl-skill fl-s1">${added}
        <div class="fl-app" ${at(0)} role="img" aria-label="모의 화면. ChatGPT 데스크톱 앱 사이드바에서 스킬을 누르고 목록에서 meeting-minutes의 이름과 설명을 확인한다.">
          <div class="fl-app-bar"><i></i><i></i><i></i><b>ChatGPT</b><span>회의록 에이전트</span><em class="fl-mock">모의 화면</em></div>
          <div class="fl-app-body">
            <ul class="fl-app-side"><li>새 채팅</li><li>검색</li><li class="fl-side-hot" ${at(T1.menu)}>스킬</li>
              <li class="fl-side-dir"><i class="fl-ico fl-ico-dir" aria-hidden="true"></i>회의록 에이전트</li></ul>
            <div class="fl-app-main" ${at(T1.list)}><b class="fl-app-title">스킬</b>
              <ul class="fl-skill-list">${SKILL_LIST.map(([name, desc, hit]) =>
                `<li class="${hit ? "fl-row-hit" : "fl-row-dim"}" ${at(T1.find)}><code>${name}</code><span ${hit ? at(T1.read) : ""}>${desc}</span></li>`).join("")}</ul></div>
          </div>
          <i class="fl-cursor" aria-hidden="true"></i>
        </div>
        <div class="fl-follow">
          <div class="fl-ask fl-ask-sm" ${at(200)}><small>다음 회의가 끝나면</small><span data-chat="user" data-chat-delay="200">“이번 녹음도 회의록으로 써 줘”</span></div>
          <ol class="fl-follow-steps"><li ${at(T1.menu)}><span>사이드바에서 <b>스킬</b>을 누른다</span></li>
            <li ${at(T1.find)}><span>목록에서 <b>meeting-minutes</b>를 찾는다</span></li>
            <li ${at(T1.read)}><span><b>이름과 설명</b>을 읽는다</span></li></ol>
          <p class="fl-hint" ${at(T1.hint)}>절차는 작업 폴더의 이 파일에 있다<code>.agents/skills/meeting-minutes/SKILL.md</code></p>
        </div>
      </div>`;
    }
    const cols = [
      ["지침", "매번 지킨다", "AGENTS.md · CLAUDE.md", ["학교 양식과 로고 쓰기", "분량은 A4 한 쪽"]],
      ["스킬", "필요할 때 절차를 읽는다", "SKILL.md", ["2. 받아쓰기 도구로 발언 옮기기", "3. 학교 양식의 칸 채우기"]],
      ["도구", "받아쓰고 파일을 만든다", "연결된 기능", ["녹음 받아쓰기", "양식 열기", "파일 저장"]],
    ];
    return `<div class="fl fl-skill fl-s2">
      ${cols.map(([k, v, f, items], i) => `<div class="fl-col fl-col-${i}" ${at(i * 160)}><small>${f}</small><strong>${k}</strong><em>${v}</em>
        <ul>${items.map((t, j) => j ? `<li>${t}</li>` : `<li class="${["", "fl-call", "fl-called"][i]}" ${at([0, 1150, 1650][i])}>${t}</li>`).join("")}</ul></div>`).join("")}
      <span class="fl-calls" ${at(1400)}>절차에 따라 <b>도구를 사용한다</b></span>
    </div>`;
  }

  const drawings = { 7: multi, 8: delegate, 9: orchestrate, 10: workspace, 11: environment, 12: skills };

  window.drawFoundationLate = (n, step) => {
    const draw = drawings[n];
    if (!draw) return "";
    return draw(Number.isInteger(step) ? Math.max(0, Math.min(step, 2)) : 0);
  };
})();
