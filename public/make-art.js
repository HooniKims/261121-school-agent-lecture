(() => {
  "use strict";

  const {app, messages, composerText, explorer, card, cardGrid, cue, chat, robot, groups, cards, folder, clickMark} = window.cardNewsArt;
  const {notepad, video} = window.buildArtParts;
  const say = window.MAKE_SAY;
  const lessons = new Map(window.MAKE.map(lesson => [lesson.make, lesson]));
  const art = "/art/cardnews/";
  const ruleNames = groups.map(([, label]) => label);
  const photoNames = [["gate","정문"],["reading","아침 독서"],["library","도서관"],["club","동아리"],["lunch","급식"]];
  const filenames = {guide:"AGENTS.md", memory:"MEMORY.md", output:"카드뉴스", source:"학교 소개 글.txt", logo:"학교로고.png", photos:"사진"};
  const {guide, memory, output, source, logo, photos} = filenames;
  const steps = ["폴더", "안내 문서", "일과 조건", "시키고 고치기", "기억"];
  const results = ["자료", guide, "카드뉴스 만들기 대목", "카드 여덟 장", memory];
  const stepArt = [() => folderShape, () => '<img src="/art/concepts/kit-rules.webp" alt="">',
    () => '<img src="/art/concepts/kit-task.webp" alt="">', () => `<div class="mk-timeline-preview">${card(0)}</div>`,
    () => '<i class="mk-memory-icon bd-ico bd-note" aria-hidden="true"></i>'];
  const workflow = [["2단계",say.guide],["3단계",say.task],["4단계",say.run],["4단계(고치기)",say.feedback],["5단계",say.memory]];

  const tag = (text, delay = 420, tone = "") => `<span class="mk-tag ${tone}" ${cue("pop", delay)}>${text}</span>`;
  const tags = (text, start = 420, gap = 450) => text.map((label, i) => tag(label, start + i * gap)).join("");
  const folderShape = '<i class="mk-folder-icon" aria-hidden="true"></i>';
  const aside = (text, details = "") => `<div class="cn-aside mk-keypoint"><b>${text}</b>${details}</div>`;
  const hero = (name, image) => `<div class="mk-hero-robot">${robot(name, image)}</div>`;
  const split = (left, right, modifier = "") => `<div class="mk-split ${modifier}">${left}${right}</div>`;
  const list = (lines, start = 350, gap = 450, klass = "") => `<ul class="mk-list ${klass}">${lines.map((line, i) =>
    `<li ${cue("rise", start + gap * i)}>${line}</li>`).join("")}</ul>`;
  const assistant = (words, delay) => `<p class="cn-message cn-assistant"><small>AI</small>${chat(words, "assistant", [delay, 1.35])}</p>`;
  const teacher = (words, delay) => `<p class="cn-message cn-teacher"><small>교사</small>${chat(words, "user", [delay, 1.35])}</p>`;
  const plainRequest = request => `<p class="cn-message cn-teacher"><small>교사</small><span>${request}</span></p>`;
  const newChat = `<span class="mk-new-chat" ${cue("rise", 140)}>+ 새로 만들기${clickMark}</span>`;
  const key = label => `<kbd class="mk-key">${label}</kbd>`;

  function requestApp(request, {shown = request, talk = "", after = "", past = "", fresh = false, wide = false} = {}) {
    const history = past ? `<div class="mk-past">${past}</div>` : "";
    const turns = messages(request, "", null, true) + talk;
    return `<div class="mk-chat${wide ? " mk-chat-wide" : ""}">
      ${fresh ? newChat : ""}${app("Work", history + turns, composerText(shown, fresh ? 880 : 210))}
      ${after ? `<div class="mk-after">${after}</div>` : ""}</div>`;
  }

  function fileRow(icon, name, detail = "", delay = 0) {
    return `<div class="ex-row mk-file" ${cue("rise", delay)}>
      <i class="bd-ico bd-${icon}" aria-hidden="true"></i><b class="ex-name">${name}</b>${detail}</div>`;
  }
  const files = (...rows) => `<div class="mk-files">${rows.join("")}</div>`;
  const doc = (name, text) => notepad({tab:name, dirty:false, tone:"mk-notepad", body:text});
  const line = (text, delay) => `<div ${delay === undefined ? "" : cue("rise", delay)}>${text}</div>`;
  const status = (text, start = 280) => list(text, start, 450, "mk-status");
  const conditions = (start, forbid = false) => `<div class="mk-conditions">${ruleNames.map((label, i) =>
    tag((forbid && i >= 2 ? "<small>하면 안 되는 일</small>" : "") + label, start + i * 450)).join("")}</div>`;
  const markTail = (text, tail) => `${text.slice(0, -tail.length)}<mark>${tail}</mark>`;
  const loading = ["학교 소개 글.txt 읽는 중…", "사진 5장 읽는 중…"];

  function timeline(detail = false) {
    return `<ol class="mk-timeline">${steps.map((step, i) => `<li style="--beat:${i * 450}ms">
      <div ${cue("rise", 240 + i * 450)}><i>${i + 1}</i><b>${step}</b>${stepArt[i]()}${detail ? `<small>${results[i]}</small>` : ""}</div></li>`).join("")}</ol>`;
  }

  function months(repeat = false) {
    const monthCards = [card(0),card(1,{number:1,copy:["솔빛 축제","","club"]}),card(6,{number:1,copy:["체험학습 안내","",undefined]})];
    const dates = [["3월","학교 소개"],["5월","축제 안내"],["6월","체험학습 안내"]];
    return `<div class="mk-month-deck">
      <div class="mk-trio">${dates.map(([month, title], i) => `<div class="mk-month" ${cue("rise", 250 + i * 450)}>
        <header><small>${month}</small><b>${title}</b></header><div class="mk-month-stack">${monthCards[i]}</div>
        ${repeat ? `<p class="mk-repeat-prompt">${chat("여덟 장 안에, 한 장에 한 가지만.", "user", [530 + i * 450, 2])}</p><span class="mk-zero" ${cue("rise", 160)}>기억 0</span>` : ""}</div>`).join("")}</div>
      ${repeat ? `<div class="mk-month-result">${tag("새 대화는 매번 처음부터", 820)}</div>` : ""}</div>`;
  }

  function folderConnection() {
    return split(app("Work", "", "", true, "mk-folder-connect"),
      aside("작업 폴더<br>확인", `<div class="mk-folder-lens" ${cue("pop",750)}><i class="bd-ico bd-folder" aria-hidden="true"></i>${folder}</div>`),
      "mk-connect");
  }

  function materials() {
    const images = `<div class="mk-photo-strip">${photoNames.map(([photo, label], i) =>
      `<figure ${cue("rise", 1300 + 300 * i)}><img src="${art}photo-${photo}.webp" alt=""><figcaption>${label}</figcaption></figure>`).join("")}</div>`;
    return explorer(folder, files(fileRow("note", source, "", 360), fileRow("img", logo, "", 810),
      fileRow("folder", photos, "", 1260)) + images, ["문서", folder]);
  }

  function guideDoc() {
    return doc(guide, [
      line("<b># 솔빛연습학교 홍보</b>"), line("이 폴더에서는 솔빛연습학교를 알리는 자료를 만든다."),
      line("<b>## 자료</b>"), line("- 학교 소개 글.txt"), line("- 학교로고.png"),
      line("- 사진 5장 (정문, 아침 독서, 도서관, 동아리, 급식)"), line("<b>## 읽는 사람과 말투</b>"),
      line("- 신입생과 학부모가 읽는다. 높임말로 짧게 쓴다."), line("- 학교 색: <mark>미정</mark>"),
      line("<b>## 지킬 것</b>"), line("- 글에 없는 내용은 지어내지 않는다. <span class=\"mk-check\">✓</span>")
    ].join(""));
  }

  function taskDoc() {
    const lines = ["## 카드뉴스 만들기", "- 글을 받으면 정사각형 카드뉴스로 만든다.",
      "- 여덟 장 이내로 만든다.", "- 한 장에는 한 가지만 담는다.", "- 글에 있는 내용만 쓴다.",
      "- 초안까지만 만든다. 누리집에는 올리지 않는다.", "- 만든 카드는 한 장씩 다시 열어 확인한다."];
    return doc(guide, lines.map((text, i) => line(text, 250 + i * 430)).join(""));
  }

  function kit() {
    const icons = [["model","AI 모델"],["context","참고 자료"],["task","맡은 일"],["rules","지킬 기준"],["tools","도구"]];
    return `<div class="mk-kit-label">예시 화면</div><div class="mk-kit">${icons.map(([icon, label], i) =>
      `<div ${cue("rise", 1480 + i * 300)}><img src="/art/concepts/kit-${icon}.webp" alt=""><b>${label}</b></div>`).join("")}</div>`;
  }

  const reportLines = ["카드 여덟 장을 만들었습니다.", "5번 카드는 동아리와 급식 두 장으로 나눴습니다.",
    "누리집에는 올리지 않았습니다.", "확인할 점: 학교 색이 미정이라 로고의 색을 썼습니다."];
  const report = () => `<div class="mk-report">${reportLines.map((text, i) =>
    `<div ${cue("rise", 360 + i * 450)}>${text}${i > 1 ? tag(i === 2 ? "초안까지만" : "선생님이 확인", 520 + i * 450) : ""}</div>`).join("")}</div>`;

  function viewer() {
    return `<div class="mk-viewer">${[0,1,2].map((slot) => `<div class="mk-view-panel" style="--view-at:${930 + slot * 1220}ms"${slot === 2 ? "" : ' aria-hidden="true"'}>
      ${card(slot)}<span>${slot === 0 ? key("×2") : key("→")}</span></div>`).join("")}</div>`;
  }

  function compareFeedback() {
    const newLast = [cards[7][0], "solbit.example<br>교무실 02-000-0000", cards[7][2]];
    const newSecond = [cards[1][0], "학생 412명", undefined];
    return `<div class="mk-card-compare">
      <div><b>고치기 전</b><div class="mk-compare-tiles mk-small-copy">${card(1)}${card(7)}</div></div>
      <i aria-hidden="true" ${cue("rise", 700)}>→</i>
      <div><b>고친 뒤</b><div class="mk-compare-tiles">${card(1,{copy:newSecond,delay:850})}${card(7,{copy:newLast,delay:1150})}</div>
        <div class="mk-compare-marks">${tags(["글자가 커짐", "학생 412명", "누리집 주소와 교무실 전화번호"], 1350, 450)}</div></div></div>`;
  }

  function memories() {
    const saved = doc(memory, line("<b># 기억</b>") + line("- 글자는 크게 쓴다. <span class=\"mk-check\">✓</span>", 1250) +
      line("- 마지막 장에 누리집 주소와 교무실 전화번호를 넣는다. <span class=\"mk-check\">✓</span>", 1700));
    const omitted = `<aside class="mk-omitted" ${cue("rise", 2170)}><del>2번 카드에서 교직원 수 빼기</del>${tag("이번 글에만 해당",2450)}</aside>`;
    const called = `<div class="mk-memory-link" ${cue("rise", 2580)}><b>${guide}</b><p>일을 시작하기 전에 MEMORY.md를 읽는다.</p>
      ${tag("새로 적힌 줄", 2870)}<span class="mk-links" aria-hidden="true">←</span></div>`;
    return `<div class="mk-memory-wrap">
      ${explorer(folder, files(fileRow("note", memory, key("×2") + clickMark, 220)))}
      <div class="mk-memory-doc">${saved}${omitted}</div>${called}</div>`;
  }

  function festival() {
    return `<div class="cn-festival-result mk-festival-result">
      ${status(["MEMORY.md 읽는 중…"],150)}<b ${cue("rise",650)}>축제 카드뉴스</b>
      <div class="cn-festival-cards">${["솔빛 축제","공연 순서","오시는 길"].map((title, i) =>
        `<div ${cue("rise", 950+i*300)}>${title}${i === 2 ? "<small>solbit.example<br>· 02-000-0000</small>" : ""}</div>`).join("")}</div>
      ${tag("아무 말도 덧붙이지 않음",1920)}</div>`;
  }

  function checklist(values) {
    return `<ol class="mk-checklist">${values.map((label, i) =>
      `<li ${cue("rise", 230 + i * 450)}><i aria-hidden="true"></i>${label}</li>`).join("")}</ol>`;
  }

  function practice(number, prompts, checks, example = "") {
    return `<div class="mk-practice">
      <div class="mk-practice-input" ${cue("rise", 170)}><small>지금 할 일 · ${number}단계</small>
        ${prompts.map(text => `<p>${text}</p>`).join("")}${example ? `<span class="mk-practice-example">${example}</span>` : ""}</div>
      <div class="mk-practice-check"><b>확인할 것</b>${list(checks, 510)}</div>
      ${robot("make")}</div>`;
  }

  const scenes = {
    "why-repeat": [
      () => months(),
      () => months(true),
      () => `<div class="mk-burdens">${list(["카드를 직접 만든다","같은 말을 달마다 되풀이한다"])}${robot("point","ask")}</div>`
    ],
    "why-once": [
      () => requestApp(say.festival, {wide:true,after:aside("장수도 말투도<br>다시 말하지 않는다", `<div class="mk-crossed">${tags(["장수","말투"],190,350)}</div>`)}),
      () => split(explorer(folder, files(fileRow("note", source), fileRow("note", guide, tag("선생님이 정한 규칙",650),450),
        fileRow("note", memory, tag("고쳐 준 내용",1100),900), fileRow("folder", output,"",1350))), `<div class="mk-hero-robot">${robot("make")}</div>`),
      () => timeline()
    ],
    folder: [
      () => split(explorer("문서", files(fileRow("folder", '<span class="mk-folder-name">' + chat(folder,"user",[720,1.1]) + '</span>', clickMark, 240)), ["문서"]), aside(folder, folderShape), "mk-folder-stage"),
      materials,
      () => folderConnection()
    ],
    guide: [
      () => requestApp(say.guide, {shown:markTail(say.guide,"모르는 건 먼저 질문해 줘."), wide:true,after:aside("모르는 건<br>먼저 질문",tag("먼저 질문",200))}),
      () => split(app("Work", status(loading) + assistant("학교 색이 정해져 있나요?",1420) + teacher("아직 모르겠어.",2260)),
        aside("지어내지 않음",hero("point","ask"))),
      () => split(explorer(folder, files(fileRow("note", source), fileRow("img", logo, "",310), fileRow("folder", photos,"",570), fileRow("note", guide, tag("새 파일",1180),1000))), guideDoc(), "mk-document-pair")
    ],
    task: [
      () => requestApp(say.task, {talk:["카드는 몇 장까지 만들까요?","한 장에 얼마나 담을까요?","누리집에 올리는 일까지 할까요?"].map(q => assistant(q,0)).join("")}),
      () => `<div class="mk-task-conditions">${conditions(320,true)}${kit()}
        <p class="cn-message cn-teacher">${chat("좋아, 이대로 만들어 줘.","user",[3300,1.8])}</p></div>`,
      () => split(explorer(folder, files(fileRow("note", guide, tag("새로 적힌 대목",1350))), ["문서", folder]), taskDoc(), "mk-document-pair")
    ],
    run: [
      () => requestApp(say.run,{fresh:true,wide:true,after:aside("한 문장으로<br>맡긴다",tag("장수·말투는 말하지 않음",250))}),
      () => `<div class="mk-permission-app">${app("Work", `<div class="mk-permission-scene">${status([`${guide} 읽는 중… ${tag("가장 먼저",510)}`,loading[0],"학교로고.png 읽는 중…",loading[1]])}
        <div class="mk-permission" ${cue("rise",2200)}><b>‘카드뉴스’ 폴더를 만들고 그림 파일을 저장해도 될까요?</b><span class="mk-allow">허용${clickMark}</span>${tag("이 폴더 안의 일",3020)}</div></div>`)}</div>`,
      () => split(explorer(output, cardGrid({appear:true})),
        `<div class="mk-run-end">${tag("일곱 장 · 처음부터 다시 여는 중",4720)}${robot("make")}</div>`, "mk-run")
    ],
    open: [
      () => `<div class="mk-full-app">${app("Work", report())}</div>`,
      () => explorer(output, cardGrid({finished:true,clickFirst:true}) + viewer()),
      () => split(explorer(output, `<div class="mk-small-copy">${cardGrid({finished:true})}</div>`),
        `<div class="mk-magnify">${card(0)}${tag("글자가 작다",850)}${tag("8번 카드 · 주소가 없다",1510)}${tag("2번 카드 · 교직원 수는 빼고 싶다",1930)}</div>`)
    ],
    feedback: [
      () => requestApp(say.feedback, {shown:say.feedback.split(/(?<=\.) /).map((part,i)=>
        `<mark class="mk-feedback-mark" data-number="${i+1}">${part}</mark>`).join(" "),past:reportLines[0], wide:true}),
      compareFeedback,
      () => split(explorer(output, files(fileRow("folder","이전",tag("예전 카드는 그대로",850),250)) + cardGrid({finished:true}),
        ["문서",folder,output]), `<strong class="cn-stamp" ${cue("pop",1150)}>누리집에 올릴지는 선생님이</strong>`, "mk-archive")
    ],
    memory: [
      () => requestApp(say.memory, {shown:markTail(say.memory,"앞으로도 적용될 피드백만 적어 줘."),past:plainRequest(say.feedback), wide:true}),
      memories,
      () => requestApp(say.festival, {fresh:true,after:festival()})
    ],
    summary: [
      () => timeline(true),
      () => list(workflow.map(([label,text])=>`<b>${label}</b><span>${text}</span>`),180,450,"mk-summary-lines"),
      () => `<div class="mk-summary-mistakes">${list(["자료 없이 바로 시킨다","바라는 결과를 흐릿하게 말한다","여러 에이전트를 한꺼번에 만든다"])}
        ${tag("하나를 믿고 쓸 수 있게 다듬은 뒤 둘째를",1760)}${hero("present")}</div>`
    ],
    "practice-setup": [
      () => split(`<div class="mk-download"><a href="/practice.zip" download>schoolagent.alluser.kr/<wbr>practice.zip</a>${tag("연습 폴더",380)}</div>`,
        `<div class="mk-unzip">${folderShape}${files(fileRow("note",source,"",650),fileRow("img",logo,"",1100),fileRow("folder",photos,"",1550))}</div>`, "mk-download-stage"),
      () => `<div class="mk-connect-practice">${folderConnection()}${tag("보이면 손을 들어 주세요",960)}</div>`,
      () => checklist(steps.map((text,i)=>`${i+1}　${text}`))
    ],
    "practice-make": [
      () => practice(2,[say.guide],["에이전트가 물으면 아는 만큼 답한다.", "모르면 “아직 모르겠어”라고 답한다."]),
      () => practice(3,[say.task],[`조건 네 가지를 직접 말한다.${conditions(530)}`, "읽어 보고 “좋아, 이대로 만들어 줘.”라고 답한다."]),
      () => practice(3,[say.task],["AGENTS.md를 메모장으로 연다.", "짝과 바꿔 읽고 조건 네 가지를 확인한다."])
    ],
    "practice-use": [
      () => practice(4,[say.run],["허용할지 묻는 창을 읽는다.", "이 폴더 안의 일이면 허용한다."]),
      () => practice(4,["고치고 싶은 곳 두 가지를 평소 말투로 쓴다"],["카드뉴스 폴더에서 한 장씩 넘겨 본다.", "고칠 곳 두 가지를 같은 대화에 쓴다."],"예: 글자를 더 크게 해 줘."),
      () => practice(5,[say.memory,say.festival],["MEMORY.md에 앞으로도 쓸 말만 적혔는지 본다.", "AGENTS.md에 MEMORY.md를 읽으라는 줄이 생겼다.", "모둠에서 한 사람이 축제 안내를 맡겨 확인한다."])
    ],
    "practice-own": [
      () => split(list([["학교 소개 글","카드뉴스"],["회의 녹음","회의록"],["행사 계획서","가정통신문"],["일정표","체험학습 안내문"]]
        .map(([from,to],i)=>`<span><i class="bd-ico bd-${i===1 ? "audio" : "note"}" aria-hidden="true"></i>${from}</span><i aria-hidden="true">→</i><b><i class="bd-ico bd-${i===0 ? "img" : "docx"}" aria-hidden="true"></i>${to}</b>`),240,450,"mk-own-examples"),aside("다섯 단계는 그대로",hero("present")), "mk-own"),
      () => `<div class="mk-video">${video("codex-work").replace('data-start="/build/codex-work-start.jpg"', 'poster="/build/codex-work-end.jpg" data-start="/build/codex-work-end.jpg"')}${tag("실제 실행 화면",520)}</div>`,
      () => `<div class="mk-own-sheet"><dl class="mk-work-form">${["폴더에 넣을 자료","맡길 일 한 문장","조건 세 가지","선생님이 직접 정할 일"].map((label,i) => `<div ${cue("rise", 220+i*450)}><dt>${label}</dt><dd></dd></div>`).join("")}</dl>
        ${tag("실제 학생 정보가 든 파일은 넣지 않는다",2050,"mk-warning")}</div>`
    ],
    "practice-share": [
      () => `<div class="mk-summary-mistakes">${list(["폴더가 맞는지 본다","허용 창은 읽고 누른다","하루에 한두 벌만"])}</div>`,
      () => split(`<div class="mk-share-talk">${teacher("제 업무는 …",250)}${assistant("선생님이 직접 정할 것은 무엇인가요?",1950)}</div>`,`<div class="mk-hero-robot">${robot("point","ask")}</div>`),
      () => split(`<div class="mk-take-wrap">${list(["연습 폴더","다섯 문장","내 업무 표"],280,450,"mk-take-home")}<a class="mk-review-video" href="https://youtu.be/qAgNrtdnsM8" target="_blank" rel="noopener" ${cue("rise",1750)}><b>10분 복습 영상</b><span>youtu.be/qAgNrtdnsM8</span></a></div>`, `<div class="mk-hero-robot">${robot("present")}</div>`, "mk-farewell")
    ]
  };

  window.drawMake = (name, step) => {
    const scene = scenes[name]?.[step];
    if (!scene) return "";
    const prompt = step === 2 && say[lessons.get(name)?.say];
    return `<section class="fa-scene mk-scene concept-reveal${prompt ? " mk-with-say" : ""}" data-make-scene="${name}" data-step="${step}">
      <div class="mk-body">${scene()}</div>
      ${prompt ? `<div class="mk-say"><b>선생님이 입력한 문장</b><span>${prompt}</span></div>` : ""}</section>`;
  };

  window.renderMakeBackdrop = (host, name, step) => {
    const action = ["folder","why-once","practice-setup"].includes(name) ? "folder"
      : ["guide","task","memory","summary"].includes(name) ? "write" : "cards";
    host.innerHTML = `<div class="mk-backdrop" data-action="${action}" data-phase="${step}" aria-hidden="true">
      <img src="${art}foundation-cardnews.webp" alt=""><span><i></i><i></i><i></i></span></div>`;
  };
})();
