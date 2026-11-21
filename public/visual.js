(() => {
  "use strict";

  const descriptions = [
    {
      summary: "목표, 관찰, 행동, 재관찰을 거쳐 다시 목표로 돌아가는 순환입니다.",
      phases: ["목표를 정합니다.", "현재 상태를 관찰합니다.", "관찰한 내용을 바탕으로 행동합니다.", "행동의 결과를 다시 관찰하고 목표로 돌아갑니다."],
    },
    {
      summary: "조율자가 작성과 대조를 나누어 맡기고, 두 결과를 합쳐 교사에게 보냅니다.",
      phases: ["조율자가 일을 나눕니다.", "작성과 대조를 나란히 진행합니다.", "작성 결과와 대조 결과를 합칩니다.", "교사가 합친 결과를 검토하고 승인합니다."],
    },
    {
      summary: "공통규칙은 AGENTS.md와 CLAUDE.md에 각각 기록되고, 두 파일의 규칙이 업무에 적용됩니다.",
      phases: ["업무에 쓸 공통규칙을 정합니다.", "공통규칙을 두 파일에 담습니다.", "두 파일의 규칙을 업무에 전달합니다.", "업무에 공통규칙을 적용합니다."],
    },
    {
      summary: "서랍에서 SKILL.md를 꺼내 세 가지 검수 항목을 펼치고, 검수 결과를 표로 반환합니다.",
      phases: ["서랍에서 검수에 사용할 파일을 찾습니다.", "SKILL.md에서 검수 항목을 펼칩니다.", "체크리스트에 따라 항목을 확인합니다.", "확인한 내용을 표로 반환합니다."],
    },
    {
      summary: "원문은 09시 30분, 초안은 09시 00분입니다. 초안을 09시 30분으로 고친 뒤 교사가 승인합니다.",
      phases: ["원문 시각 09시 30분을 확인합니다.", "초안의 09시 00분과 원문을 비교합니다.", "초안을 09시 30분으로 수정합니다.", "교사가 수정된 시각을 승인합니다."],
    },
  ];

  const active = (phase, ...steps) => steps.includes(phase);
  const state = yes => yes ? " vc-active" : "";

  function label(x, y, text, extra = "") {
    return `<text x="${x}" y="${y}" class="vc-label ${extra}">${text}</text>`;
  }

  function edge(d, on, marker, later = false) {
    return `<g class="vc-edge${state(on)}${later ? " vc-later" : ""}">
      <path d="${d}" class="vc-wire" marker-end="url(#${marker})"/>
      ${on ? `<path d="${d}" pathLength="100" class="vc-pulse"/>` : ""}
    </g>`;
  }

  function block(x, y, w, h, text, on, round = 8) {
    return `<g class="vc-node${state(on)}">
      <rect class="vc-shape" x="${x}" y="${y}" width="${w}" height="${h}" rx="${round}"/>
      ${label(x + w / 2, y + h / 2, text)}
    </g>`;
  }

  function check(x, y) {
    return `<path class="vc-check" d="M ${x - 6} ${y} l 4 4 l 8 -9"/>`;
  }

  function loop(width, phase, marker) {
    const small = width < 400;
    const w = small ? 94 : 140;
    const left = small ? 21 : 54;
    const right = width - left - w;
    const leftCenter = left + w / 2;
    const rightCenter = right + w / 2;
    const top = 25;
    const bottom = 134;
    const h = 43;
    const topY = top + h / 2;
    const bottomY = bottom + h / 2;

    const routes = [
      `M ${left + w + 4} ${topY} H ${right - 6}`,
      `M ${rightCenter} ${top + h + 4} V ${bottom - 7}`,
      `M ${right - 4} ${bottomY} H ${left + w + 6}`,
      `M ${leftCenter} ${bottom - 4} V ${top + h + 7}`,
    ];
    const points = [
      [left, top, "목표"], [right, top, "관찰"],
      [right, bottom, "행동"], [left, bottom, "재관찰"],
    ];

    return `<ellipse class="vc-guide" cx="${width / 2}" cy="101" rx="${small ? 42 : 66}" ry="23"/>
      ${label(width / 2, 101, "반복", "vc-note")}
      ${routes.map((d, i) => edge(d, phase === i, marker)).join("")}
      ${points.map(([x, y, text], i) => block(x, y, w, h, text, phase === i, 21)).join("")}`;
  }

  function orchestration(width, phase, marker) {
    const small = width < 400;
    const start = small ? 12 : 27;
    const startW = small ? 72 : 116;
    const branches = small ? 108 : 213;
    const branchW = small ? 64 : 109;
    const merge = small ? 207 : 408;
    const approval = small ? 245 : 492;
    const approvalW = small ? 87 : 123;
    const mergeRadius = small ? 14 : 21;
    const center = 99;
    const lanes = [47, 151];
    const splitAt = (start + startW + branches) / 2;
    const mergeAt = (branches + branchW + merge - mergeRadius) / 2;

    const split = lanes.map(y => edge(
      `M ${start + startW + 3} ${center} C ${splitAt} ${center}, ${splitAt} ${y}, ${branches - 6} ${y}`,
      active(phase, 0), marker,
    )).join("");
    const join = lanes.map(y => edge(
      `M ${branches + branchW + 3} ${y} C ${mergeAt} ${y}, ${mergeAt} ${center}, ${merge - mergeRadius - 6} ${center}`,
      active(phase, 1), marker,
    )).join("");

    return `${split}${join}
      ${edge(`M ${merge + mergeRadius + 3} ${center} H ${approval - 6}`, active(phase, 2, 3), marker)}
      ${block(start, center - 23, startW, 46, "조율자", active(phase, 0), 23)}
      ${block(branches, lanes[0] - 20, branchW, 40, "작성", active(phase, 1))}
      ${block(branches, lanes[1] - 20, branchW, 40, "대조", active(phase, 1))}
      <g class="vc-node${state(active(phase, 2))}">
        <path class="vc-shape" d="M ${merge} ${center - mergeRadius} l ${mergeRadius} ${mergeRadius} l -${mergeRadius} ${mergeRadius} l -${mergeRadius} -${mergeRadius} Z"/>
        ${label(merge, center + 33, "합류", "vc-note")}
      </g>
      <g class="vc-node${state(active(phase, 3))}">
        <path class="vc-shape" d="M ${approval} 72 h ${approvalW - 10} l 10 10 v 35 l -10 10 h -${approvalW - 10} Z"/>
        ${label(approval + approvalW / 2 - 2, phase === 3 ? 92 : 99, "교사 승인")}
        ${phase === 3 ? check(approval + approvalW / 2 - 2, 110) : ""}
      </g>`;
  }

  function rules(width, phase, marker) {
    const center = width / 2;
    const small = width < 400;
    const w = small ? 110 : 142;
    const columns = [width * .25, width * .75];

    function sheet(x, title) {
      const left = x - w / 2;
      return `<g class="vc-node${state(active(phase, 1, 2))}">
        <path class="vc-shape" d="M ${left} 76 h ${w - 14} l 14 14 v 36 h -${w} Z"/>
        <path class="vc-fold" d="M ${left + w - 14} 76 v 14 h 14"/>
        ${label(x, 103, title, "vc-file-label")}
      </g>`;
    }

    return `${columns.map(x => edge(
      `M ${center} 48 V 56 H ${x} V 70`, active(phase, 0, 1), marker,
    )).join("")}
      ${columns.map(x => edge(
        `M ${x} 130 V 143 H ${center} V 150`, active(phase, 2, 3), marker,
      )).join("")}
      ${block(center - w / 2, 12, w, 34, "공통규칙", active(phase, 0), 17)}
      ${sheet(columns[0], "AGENTS.md")}
      ${sheet(columns[1], "CLAUDE.md")}
      ${block(center - w / 2, 156, w, 36, "업무 적용", active(phase, 2, 3), 6)}
      ${phase === 3 ? check(center + w / 2 + 15, 174) : ""}`;
  }

  function comparison(width, phase, marker) {
    const small = width < 400;
    const cardW = small ? 129 : 180;
    const center = width / 2;
    const near = small ? 8 : 19;
    const first = center - near - cardW;
    const second = center + near;
    const correctedX = small ? 31 : 133;
    const correctedW = small ? 142 : 164;
    const approvalX = small ? 207 : 365;
    const approvalW = small ? 106 : 142;
    const correctedCenter = correctedX + correctedW / 2;

    function clock(left, title, minutes, on) {
      const cx = left + (small ? 29 : 43);
      const cy = 69;
      const tx = left + (small ? 87 : 116);
      return `<g class="vc-node${state(on)}">
        <rect class="vc-shape" x="${left}" y="30" width="${cardW}" height="75" rx="7"/>
        <circle class="vc-clock-ring" cx="${cx}" cy="${cy}" r="17"/>
        <path class="vc-clock-hand" d="M ${cx - 7} ${minutes === "30" ? cy - 2 : cy} L ${cx} ${cy} v ${minutes === "30" ? 10 : -10}"/>
        ${label(tx, 51, title, "vc-note")}
        ${label(tx, 76, `09:${minutes}`, "vc-time")}
      </g>`;
    }

    return `${edge(`M ${first + cardW / 2} 110 V 124 H ${correctedCenter} V 145`, active(phase, 0, 1, 2), marker)}
      ${edge(`M ${second + cardW / 2} 110 V 124 H ${correctedCenter} V 145`, active(phase, 1, 2), marker)}
      ${edge(`M ${correctedX + correctedW + 4} 172 H ${approvalX - 6}`, active(phase, 3), marker, true)}
      ${clock(first, "원문", "30", active(phase, 0, 1, 2))}
      ${clock(second, "초안", "00", active(phase, 1))}
      ${phase === 1 ? label(center, 69, "≠", "vc-difference") : ""}
      ${block(correctedX, 150, correctedW, 44, "수정 09:30", active(phase, 2, 3))}
      <g class="vc-node${state(active(phase, 3))}">
        <rect class="vc-shape" x="${approvalX}" y="150" width="${approvalW}" height="44" rx="19"/>
        ${label(approvalX + approvalW / 2 - (phase === 3 ? 7 : 0), 172, "교사 승인")}
        ${phase === 3 ? check(approvalX + approvalW - 15, 173) : ""}
      </g>`;
  }

  const diagrams = [loop, orchestration, rules, null, comparison];
  let graphicCount = 0;

  function diagramMarkup(scene, phase, size, id) {
    const width = size === "compact" ? 344 : 640;
    const marker = `vc-arrow-${id}-${size}`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 204"
      class="vc-diagram vc-${size}" aria-hidden="true" focusable="false">
      <defs>
        <marker id="${marker}" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
          <path d="M 1 1 L 5 3 L 1 5" class="vc-arrow"/>
        </marker>
      </defs>
      ${diagrams[scene](width, phase, marker)}
    </svg>`;
  }

  function checklist(phase) {
    const items = ["원문 대조", "누락 확인", "표기 확인"];
    const states = [
      ["대기", "대기", "대기"],
      ["확인 전", "확인 전", "확인 전"],
      ["확인", "확인 중", "확인 전"],
      ["확인", "확인", "확인"],
    ];
    return `<div class="vc-checklist">
      <div class="vc-drawer" aria-hidden="true">
        <svg viewBox="0 0 116 111" focusable="false">
          <path class="vc-cabinet" d="M 13 38 L 27 21 H 97 L 104 38 V 99 H 13 Z"/>
          <g class="vc-sheet">
            <path d="M 23 10 H 81 L 92 21 V 65 H 23 Z"/>
            <path class="vc-fold" d="M 81 10 V 21 H 92"/>
            ${label(57, 34, "SKILL.md", "vc-drawer-file")}
          </g>
          <path class="vc-drawer-front" d="M 10 59 L 23 45 H 104 L 107 59 V 92 H 10 Z"/>
          <rect class="vc-drawer-handle" x="45" y="64" width="28" height="9" rx="4"/>
        </svg>
        <span>스킬 서랍</span>
      </div>
      <span class="vc-transfer" aria-hidden="true"></span>
      <div class="vc-table-wrap">
        <table>
          <caption>검수 결과표</caption>
          <thead><tr><th scope="col">검수 항목</th><th scope="col">상태</th></tr></thead>
          <tbody>
            ${items.map((item, i) => {
              const status = states[phase][i];
              return `<tr><th scope="row">${item}</th><td data-status="${status === "확인" ? "checked" : status === "확인 중" ? "current" : "pending"}">${status}</td></tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>
    </div>`;
  }

  window.renderConceptGraphic = (sceneIndex, phase) => {
    const scene = Number.isInteger(sceneIndex) && descriptions[sceneIndex] ? sceneIndex : 0;
    const step = Number.isInteger(phase) ? Math.min(3, Math.max(0, phase)) : 0;
    const description = descriptions[scene];
    const element = document.createElement(scene === 3 ? "figure" : "div");
    element.className = "lab-concept";
    element.dataset.scene = String(scene);
    element.dataset.phase = String(step);
    element.setAttribute("role", scene === 3 ? "figure" : "img");
    element.setAttribute("aria-label", `${description.summary} 현재 단계. ${description.phases[step]}`);

    if (scene === 3) {
      element.innerHTML = checklist(step);
    } else {
      const id = ++graphicCount;
      element.innerHTML = diagramMarkup(scene, step, "wide", id) + diagramMarkup(scene, step, "compact", id);
    }
    return element;
  };
})();
