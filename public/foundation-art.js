(() => {
  "use strict";

  // Each cue has its own entrance. A detached scene also drops its animations,
  // so replay, back and direct links always start the same sequence.
  const effects = {
    word: "fm-word", print: "fm-print", strike: "fm-strike",
    land: "fm-land", split: "fm-split", drop: "fm-drop",
    stamp: "fm-stamp", count: "fm-count", rise: "cn-rise", pop: "cn-pop",
    fold: "fm-fold", highlight: "fm-highlight", slip: "fm-slip"
  };
  function cue(effect, delay = 0) {
    return `data-cue="${effect}" style="--effect:${effects[effect]};--delay:${delay}ms"`;
  }
  const chip = (text, effect, delay) => `<span class="fm-chip" ${cue(effect, delay)}>${text}</span>`;
  const art = "/art/cardnews/";
  const logo = "/build/logo.png";
  const folder = "솔빛연습학교 홍보";
  const cards = [
    ["솔빛연습학교를 소개합니다", "신입생과 학부모님께", "gate"],
    ["2012년에 문을 열었습니다", "학생 412명 · 교직원 38명"],
    ["아침 독서 20분", "매일 8시 40분,<br> 모두가 책을 읽습니다", "reading"],
    ["도서관 솔빛마루", "책 2만 1천 권 ·<br> 점심시간에도 엽니다", "library"],
    ["동아리 24개", "밴드 · 과학 탐구 · 목공", "club"],
    ["텃밭 채소로 차린 급식", "학교 텃밭에서 기른<br> 채소를 씁니다", "lunch"],
    ["오시는 길", "솔빛역 2번 출구에서<br> 걸어서 7분"],
    ["더 궁금하다면", "학교 누리집에서 확인하세요", "logo"]
  ];
  const draftOrder = [0, 1, 2, 3, 4, 6, 7];
  const reviewTime = slot => 850 + slot * 1120;
  const groups = [
    ["여덟 장을 넘기지 말고,", "8장 이내"],
    ["한 장에는 한 가지만 담아 줘.", "한 장에 한 가지"],
    ["소개 글에 없는 내용은 넣지 말고", "글에 있는 내용만"],
    ["초안까지만 만들어 줘.", "초안까지만"]
  ];
  const chatRequest = "카드뉴스 문구를 써 줘.";
  const chatReply = ["1번 카드 · 솔빛연습학교를 소개합니다", "2번 카드 · 2012년에 문을 열었습니다", "3번 카드 · 아침 독서 20분"];
  const chat = (text, role, timing) => timing
    ? `<span data-chat="${role}" data-chat-delay="${timing[0]}" data-chat-speed="${timing[1]}">${text}</span>`
    : `<span>${text}</span>`;
  const aside = (label, text, detail = "") => `<div class="cn-aside"><small>${label}</small><b>${text}</b>${detail}</div>`;
  // concept-reveal is the stage’s existing “finish the current sequence before advancing” hook.
  const layout = (left, right, classes = "") => `<div class="cn-layout ${classes}">${left}${right}</div>`;
  const clickMark = `<span class="cn-click" aria-hidden="true"><i></i></span>`;
  const robot = (action, image = "cards") => `<div class="cn-actor cn-actor-${action}" aria-hidden="true">
    <div><img src="${art}robot-${image}.webp" alt=""></div></div>`;
  const taskStatus = (start, gap, makeDuration) => `<div class="cn-status" aria-hidden="true">
    ${["학교 소개 글.txt 읽는 중…", "사진 5장 읽는 중…", "카드 만드는 중…"].map((status, i) =>
      `<span style="--status-at:${start + i * gap}ms;--status-for:${i === 2 ? makeDuration : gap}ms">${status}</span>`).join("")}</div>`;
  const steps = (label, actions, start) => `<div class="cn-steps"><small>${label}</small><ol>${actions.map((text, i) =>
    `<li ${cue("rise", start + i * 450)}>${text}</li>`).join("")}</ol></div>`;

  function cardCopy(index, copy = cards[index]) {
    const [heading, description, photo] = copy;
    return `${photo && photo !== "logo" ? `<img class="cn-photo" src="${art}photo-${photo}.webp" alt="">` : ""}
      <span class="cn-copy"><strong>${heading}</strong><span>${description}</span></span>`;
  }

  function card(index, { combined = false, number = index + 1, delay, copy } = {}) {
    return `<div class="cn-card cn-card-${index + 1}${combined ? " cn-combined" : ""}" ${delay === undefined ? "" : cue("rise", delay)}>
      <img class="cn-logo" src="${logo}" alt="">
      ${combined ? [4, 5].map(i => `<div class="cn-topic">${cardCopy(i)}</div>`).join("") : cardCopy(index, copy)}
      <span class="cn-number">${String(number).padStart(2, "0")}</span></div>`;
  }

  function cardGrid({ finished = false, review = false, alert = false, appear = false, clickFirst = false } = {}) {
    const order = finished ? cards.map((_, index) => index) : draftOrder;
    return `<div class="cn-grid${appear ? " cn-grid-making" : ""}">${order.map((index, slot) => {
      const picked = slot === 4 && (alert || review);
      const pass = finished || (review && slot < 4);
      const delay = reviewTime(slot);
      const stamp = pass ? `<span class="cn-tick" aria-label="확인" ${review ? cue("stamp", delay + 510) : ""}>✓</span>` : "";
      return `<div class="cn-file${picked ? " cn-picked" : ""}" ${appear ? cue("rise", 2680 + slot * 300) : review ? `style="--review-at:${delay}ms"` : ""}>
        ${card(index, { number: slot + 1, combined: !finished && slot === 4 })}
        ${(slot === 4 && alert) || (review && slot < 5) || (clickFirst && slot === 0) ? clickMark : ""}
        
        <div class="cn-file-caption"><small>${String(slot + 1).padStart(2, "0")}.png</small>${stamp}</div></div>`;
    }).join("")}</div>`;
  }

  function reviewPreviews() {
    return `<div class="cn-review-previews">${draftOrder.slice(0, 5).map((index, slot) => {
      const flagged = slot === 4;
      return `<div class="cn-review-preview${flagged ? " cn-review-flagged" : ""}" style="--review-at:${reviewTime(slot)}ms"${flagged ? "" : ' aria-hidden="true"'}>
        ${card(index, { combined: flagged })}
        <strong>${flagged ? "두 가지?" : "한 장에 한 가지 ✓"}</strong></div>`;
    }).join("")}</div>`;
  }

  function explorer(name, content, path = null) {
    const crumbs = (path || ["문서", folder, ...(name === folder ? [] : [name])])
      .map((part, i) => i === 0 ? `<span>${part}</span>` : `<b>${part}</b>`).join("<i>›</i>");
    return `<div class="w11 cn-explorer" aria-label="Windows 파일 탐색기">
      <div class="w-bar"><div class="w-tab"><i class="bd-ico bd-folder" aria-hidden="true"></i>${name}</div><div class="w-ctl" aria-hidden="true"><i></i><i></i><i></i></div></div>
      <div class="ex-addr"><span class="ex-arrows" aria-hidden="true">←　↑</span><span class="ex-path">${crumbs}</span></div>
      <div class="cn-explorer-body">${content}</div></div>`;
  }

  function app(tab, content, input = "", pickFolder = false, extraClass = "") {
    const work = tab === "Work";
    return `<div class="cn-app${extraClass ? " " + extraClass : ""}">
      <div class="cn-app-bar"><img src="${art}app-icon.png" alt=""><b>ChatGPT</b>
        <div class="cn-tabs"><span class="${work ? "" : "cn-tab-active"}">Chat</span><span class="${work ? "cn-tab-active" : ""}">Work</span></div>
      </div>
      <div class="cn-app-rail" aria-hidden="true"><i></i><i></i><i></i></div>
      <div class="cn-app-body">
        <div class="cn-composer">
          ${input}
          <div class="cn-input-tools" aria-hidden="true">
            <span class="cn-plus">+</span><span class="cn-model">GPT-6.2 Sol</span>${input ? '<kbd class="cn-enter">↵ Enter</kbd>' : ""}<i class="cn-mic"></i><i class="cn-send">↑</i>
          </div>
        </div>
        ${content}
        ${work ? `<div class="cn-app-chips"><span class="cn-folder${pickFolder ? " cn-folder-pick" : ""}">
          <i class="bd-ico bd-folder" aria-hidden="true"></i>폴더<span class="cn-linked-name"> · ${folder}</span>${pickFolder ? clickMark : ""}</span>
          <span><i class="bd-ico bd-note" aria-hidden="true"></i>파일</span>
          <span><i class="cn-plugin" aria-hidden="true"></i>플러그인</span></div>` : ""}
      </div></div>`;
  }

  function messages(request, response, responseTiming, transfers = false) {
    return `<div class="cn-conversation${transfers ? " cn-transfer" : ""}">
      <p class="cn-message cn-teacher"><small>교사</small>${chat(request, "user")}</p>
      ${response ? `<p class="cn-message cn-assistant"><small>AI</small>${chat(response, "assistant", responseTiming)}</p>` : ""}</div>`;
  }

  function composerText(request, delay, title = "") {
    return `<div class="cn-input${title ? " cn-input-expanded" : ""}">${title ? `<small>${title}</small>` : ""}
      <span data-chat="user" data-chat-delay="${delay}" data-chat-rhythm="prompt">${request}</span></div>`;
  }

  // The same clock drives the keycap, send animation and assistant reply.
  document.addEventListener("chattyping:start", ({ target }) => {
    const echo = target.closest(".cn-chat-followup")?.querySelector(".cn-followup-echo");
    if (!echo) return;
    // Both views show the same input, including its in-progress Hangul composition.
    const sync = () => echo.replaceChildren(...Array.from(target.childNodes, node => node.cloneNode(true)));
    const mirror = new MutationObserver(sync);
    mirror.observe(target, {subtree:true, childList:true, attributes:true, attributeFilter:["data-c", "active"]});
    sync();
    target.addEventListener("chattyping:end", () => {
      mirror.disconnect();
      echo.textContent = target.textContent;
    }, {once:true});
  });
  document.addEventListener("chattyping:ready", ({ target }) => {
    target.closest(".cn-composer")?.classList.add("cn-ready");
  });
  document.addEventListener("chattyping:end", ({ target }) => {
    const composer = target.closest(".cn-composer");
    if (composer) {
      composer.classList.remove("cn-ready");
      composer.closest(".cn-app").classList.add("cn-sent");
    }
    if (target.matches('[data-chat="assistant"]')) target.closest(".cn-chat-only")?.classList.add("cn-replied");
  });

  function definition(s) {
    if (s === 0) return `<div class="fm-cover">
      <div class="fm-cover-type"><strong ${cue("word",80)}>목표를 받아</strong><strong ${cue("word",240)}>일을 이어 가는 AI</strong>
      <div class="fm-verbs">${["도구 쓰기","결과 살피기","다음 일 정하기"].map((v,i)=>chip(v,"print",580+i*220)).join("<i>→</i>")}</div></div></div>`;
    if (s === 1) {
      const fan = draftOrder.map((_, back) => {
        const slot = draftOrder.length - 1 - back;
        return `<div class="cn-fan-leaf" style="--spread:${slot}">${card(draftOrder[slot], { combined: slot === 4, number: slot + 1 })}</div>`;
      }).join("");
      return layout(`<div class="cn-fan">${fan}</div>`, aside("학교 소개 카드뉴스 · 초안 일곱 장", "이대로<br><em>올려도 될까요?</em>"));
    }
    return layout(explorer("카드뉴스", cardGrid({ alert: true })),
      aside("학교 소개 카드뉴스", "<em>5번 카드에만</em><br>두 가지가 들어갔다",
        `<div class="cn-tags">${chip("동아리", "pop", 940)}${chip("급식", "pop", 1290)}</div>`), "cn-intro-review");
  }

  function desk(s) {
    if (s === 2) {
      const request = "학교 소개 글로 카드뉴스를 만들어 줘.";
      const progress = `<div class="cn-progress" aria-label="작업 순서">${["읽기", "만들기", "확인"].map((text, i) =>
        `<span ${cue("rise", 4480 + i * 450)}><i></i>${text}</span>`).join("")}</div>`;
      const tiles = `<div class="cn-work-follow">${taskStatus(4440, 500, 1060)}${progress}<div class="cn-mini-grid">
        ${[0, 1, 2].map(i => card(i, { delay: 5440 + i * 300 })).join("")}</div></div>`;
      return layout(app("Work", messages(request, "폴더의 소개 글과 사진을 읽고 만들게요.", [3000, 1.45], true) + tiles,
        composerText(request, 610), true),
        steps("AI가 맡은 일", ["소개 글과 사진을 읽는다", "카드를 한 장씩 만든다", "장마다 열어 확인한다"], 4480) + robot("nod"), "cn-work");
    }
    const reply = chatReply.join("<br>");
    if (s === 0) return layout(app("Chat", messages(chatRequest, reply, [2770, 1.35], true), composerText(chatRequest, 180)),
      aside("채팅 답변", "카드 문구"), "cn-chat-only");

    const followup = "5번 카드는 둘로 나눠 줘.";
    const firstCard = `<div class="cn-teacher-tile" ${cue("rise", 300)}>${card(0)}</div>`;
    const emptyTiles = [1, 2].map(i =>
      `<div class="cn-empty-card" aria-label="빈 카드 틀" ${cue("rise", 300 + i * 300)}><i></i><i></i><i></i></div>`).join("");
    const tiles = `<div class="cn-mini-grid cn-empty-grid">${firstCard}${emptyTiles}</div>`;
    return layout(app("Chat", messages(chatRequest, reply) + tiles, composerText(followup, 1570)),
      steps("교사가 할 일", ["문구를 카드 틀에 붙여 넣는다", "사진과 로고를 넣고 크기를 맞춘다", `<span class="cn-followup-echo">${followup}</span>`], 570),
      "cn-chat-followup");
  }

  function prepare(s) {
    if (s === 0) {
      const request = ["학교 소개 글을 카드뉴스로 만들어 줘.", ...groups.map(([sentence]) => `<mark>${sentence}</mark>`)].join(" ");
      const conditions = groups.map(([, tag]) => `<span>${tag}</span>`).join("");
      return layout(app("Work", "", composerText(request, 230, "교사의 요청")),
        `<div class="cn-conditions"><small>교사가 정한 조건</small><div>${conditions}</div></div>`, "cn-prompt concept-reveal");
    }
    if (s === 1) {
      const files = [["note", "학교 소개 글.txt", "읽음"], ["img", "학교로고.png", "읽음"], ["folder", "사진 <small>5장</small>", "읽음"], ["folder", "카드뉴스", "새 폴더"]];
      const rows = files.map(([icon, name, status], i) => `<div class="ex-row cn-input-row" ${i === 3 ? cue("rise", 2250) : ""}>
        <i class="bd-ico bd-${icon}" aria-hidden="true"></i><b class="ex-name">${name}</b>
        <span class="cn-file-status" ${cue("rise", i === 3 ? 2450 : 610 + i * 450)}>${i < 3 ? "✓ " : ""}${status}</span></div>`).join("");
      const note = `<div class="cn-source-note" aria-hidden="true">
        <div class="w11 np">
          <div class="w-bar"><div class="w-tab"><i class="bd-ico bd-note"></i>학교 소개 글.txt</div></div>
          <div class="np-text">솔빛연습학교는 2012년에 문을 열었습니다.<br>매일 8시 40분, 모두가 책을 읽습니다.</div>
        </div></div>`;
      return layout(explorer(folder, `<div class="cn-input-files">${rows}</div>${taskStatus(250, 1110, 2410)}${cardGrid({ appear: true })}${note}`),
        aside("에이전트", "자료를 읽고<br>카드를 만든다") + robot("make"),
        "cn-making concept-reveal");
    }
    return layout(explorer("카드뉴스", cardGrid({ review: true }) + reviewPreviews()),
      aside("에이전트", "카드를 한 장씩<br>열어 확인한다") + robot("review"), "cn-review concept-reveal");
  }

  function revise(s) {
    if (s === 0) {
      const tags = `<div class="cn-issue-tags">${chip("동아리", "pop", 1270)}${chip("급식", "pop", 1550)}${chip("글자가 작다", "pop", 1880)}</div>`;
      return layout(`<div class="cn-issue">${explorer("카드뉴스", cardGrid({ alert: true }))}
        <div class="cn-issue-card">${card(4, { combined: true })}${tags}</div></div>`,
        aside("", "<em>5번 카드에만<br>두 가지가 들어갔다</em>", "<span>한 장에 한 가지여야 한다</span>") + robot("point", "ask"), "cn-issue-view");
    }
    if (s === 1) {
      const shift = [6, 7].map(n => `<span class="cn-renumber"><span>0${n}.png →</span><b>0${n + 1}.png</b></span>`).join("");
      return layout(`<div class="cn-split">
        <div class="cn-split-pair">
          <div class="cn-split-result">${card(4)}${card(5)}</div>
          <div class="cn-split-old" aria-hidden="true">${card(4, { combined: true })}</div>
        </div>
        <div class="cn-renumber-row"><span>뒤 카드 번호</span>${shift}</div>
        <strong class="cn-stamp" ${cue("pop", 5450)}>소개 글의 내용은 그대로 · 8장 이내</strong></div>`,
        aside("", "빼지 않고<br>두 장으로 나눈다"), "cn-revision concept-reveal");
    }
    return layout(explorer("카드뉴스", cardGrid({ finished: true })),
      aside("장마다 한 가지", "여덟 장",
        "<span>8장 이내 · 한 장에 한 가지<br>글에 있는 내용만</span><strong>선생님이 보고 올릴지 정한다</strong>") + robot("present"), "cn-finished");
  }
  const singleTasks = ["읽기", "만들기", "확인하기", "저장하기"];

  function single(s) {
    if (s === 2) return singleQuestion();
    return `<div class="fm-score"><div class="fm-counter"><small>${s===0?"작업 단계":"담당 에이전트"}</small>
      <b ${cue("count")}>${s===0?"4":"1"}</b><span>${s===0?"단계":"명"}</span></div>
      <div class="fm-trackfield"><div class="fm-runner run-${s}">${window.foundationCharacter("runner")}<b>담당자 1명</b></div><div class="fm-course">${singleTasks.map((v,i)=>`<span ${cue("strike",140+i*170)}><i></i>${v}</span>`).join("")}</div></div></div>`;
  }

  function singleQuestion() {
    const stop = 1320;
    return `<div class="fm-score fm-score--question" style="--run-until:${stop}ms">
      <div class="fm-question-case" ${cue("slip")}><small>만약</small>
        <b>이미 여덟 장이라면</b><span>5번을 나누면<br>아홉 장이 된다.</span>
      </div>
      <div class="fm-trackfield">
        <div class="fm-runner fm-runner-stop">${window.foundationCharacter("runner", 0, stop, "runner-stop")}
          <b ${cue("print", stop)}>멈춤</b></div>
        <div class="fm-course">${singleTasks.map((task,i)=>`<span ${cue("strike",140+i*170)}><i></i>${task}</span>`).join("")}</div>
        <p class="fm-runner-ask"><span data-chat="assistant" data-chat-delay="${stop + 170}">“아홉 장으로 만들어도 될까요?”</span></p>
        <p class="fm-runner-decision" ${cue("print", stop + 1280)}><b>교사가 장수를 결정</b><span>누리집 게시는 교사 확인 후</span></p>
      </div>
    </div>`;
  }

  function instructions(s) {
    if (s === 0) return `<div class="fm-rulepair"><div class="fm-loose" ${cue("land")}><small>이번 카드뉴스</small><b>학교 소개 글로<br>만들기</b></div>
      <div class="fm-manual-cover" ${cue("slip",320)}><small>매번 지킬 규칙</small><b>8장 이내<br>한 장에 한 가지<br>글에 있는 내용만</b><i></i></div></div>`;
    if (s === 2) {
      const request = "축제 안내 글도 카드뉴스로 만들어 줘.";
      const work = app("Work", messages(request, "", null, true), composerText(request, 200));
      const rules = groups.slice(0, 3).map(([, label], i) =>
        `<li>${label}<b ${cue("rise", 650 + i * 430)}>✓</b></li>`).join("");
      const festivalCards = ["솔빛 축제", "공연 순서", "오시는 길"].map((title, i) =>
        `<div ${cue("rise", 1680 + i * 300)}>${title}</div>`).join("");
      return `<div class="cn-layout cn-festival concept-reveal">
        ${work}
        <div class="cn-festival-rules" ${cue("rise", 270)}><b>AGENTS.md</b><ul>${rules}</ul></div>
        <div class="cn-festival-result"><b ${cue("rise", 1540)}>축제 카드뉴스</b>
          <div class="cn-festival-cards">${festivalCards}</div>
          <strong class="cn-stamp" ${cue("pop", 2630)}>한 장에 한 가지 확인</strong></div>
      </div>`;
    }
    const leaf=(name,tool,side)=>`<div class="fm-leaf ${side}" ${cue(side==="right"?"fold":"slip",side==="right"?320:0)}>
      <small>${tool}</small><b>${name}</b><span ${cue("highlight",990)}>프로젝트 지침</span></div>`;
    return `<div class="fm-book">${leaf("AGENTS.md","Codex","left")}${leaf("CLAUDE.md","Claude Code","right")}<i class="fm-bookmark" aria-hidden="true"></i></div>`;
  }

  window.cardNewsArt = {app, messages, composerText, explorer, card, cardGrid, cue, chat, robot, groups, cards, folder, clickMark};

  const drawings=[definition,desk,prepare,revise,single,instructions];
  const labels=["에이전트의 정의","채팅 답과 일 맡기기","카드뉴스 조건과 초안 확인","동아리와 급식 카드를 나누기","한 담당자의 네 단계","상시 업무 지침","담당자 사이의 파일 인계","총괄과 서브에이전트","작업의 병렬 진행과 합류","작업 공간과 도구","실행 환경과 권한","스킬의 업무 절차"];
  window.drawFoundation=(n,s)=>{
    if(!Number.isInteger(n)||n<1||n>labels.length)return "";
    const step=Number.isInteger(s)?Math.max(0,Math.min(2,s)):0;
    const content=n<=6?drawings[n-1](step):window.drawFoundationLate(n,step);
    return `<section class="fa-scene fa-slide-${n} fa-step-${step}" aria-label="${labels[n-1]}">${content}</section>`;
  };
})();
