// 슬라이드 8~15 가운데 영역 모션 도식
// window.drawMiddle(slideNumber, step) → HTML 문자열 (step 0,1,2)
// 지금 단계에서 처음 나타나는 요소만 움직이고, 이전 단계 요소는 그대로 보인다.
(function () {
  var MAX = 2;

  function make(step) {
    var s = Math.max(0, Math.min(MAX, step | 0));
    // n단계부터 보이는 요소의 클래스
    function at(n) {
      return s > n ? "mid-in" : s === n ? "mid-in mid-new" : "mid-out";
    }
    function d(ms) {
      return ' style="--d:' + ms + 'ms"';
    }
    return { s: s, at: at, d: d };
  }

  function arrow(cls, delay) {
    return (
      '<svg class="mid-arrow ' + cls + '" viewBox="0 0 60 20" aria-hidden="true"' +
      (delay ? ' style="--d:' + delay + 'ms"' : "") +
      '><path class="mid-draw" d="M2 10 H52"/><path d="M46 4 L56 10 L46 16"/></svg>'
    );
  }

  var slides = {};

  // 8. 모둠 활동 1: 점검표 만들기
  slides[8] = function (t) {
    var question = '"잘 썼는가?"';
    var reply = "네, 잘 썼습니다 ✓";
    if (t.s === 0) {
      question = '<span data-chat="user">' + question + '</span>';
      reply = '<span data-chat="assistant" data-chat-delay="1750">' + reply + '</span>';
    }
    return (
      '<div class="mid-row mid-s8">' +
      '<div class="mid-card mid-col ' + t.at(0) + '">' +
      '<div class="mid-cap">무엇을 볼지 정하지 않은 질문</div>' +
      '<div class="mid-q mid-bad">' + question + '</div>' +
      '<div class="mid-bubble mid-ai"' + t.d(t.s === 0 ? 1750 : 250) + ">" + reply + "</div>" +
      '<div class="mid-tip"' + (t.s === 0 ? t.d(2920) : '') + '>무엇을 확인했을까?</div>' +
      "</div>" +
      '<div class="' + t.at(1) + '">' + arrow("", 0) + '<div class="mid-arrow-cap">질문 바꾸기</div></div>' +
      '<div class="mid-card mid-col mid-grow ' + t.at(1) + '">' +
      '<div class="mid-cap">확인할 수 있는 항목</div>' +
      checkRow(t, "반마다 버스가 한 대씩인가?", "6대 = 6개 반", "AI", 100) +
      checkRow(t, "출발 전에 모이는가?", "08:30 &lt; 08:50", "AI", 250) +
      checkRow(t, "체험일 전에 회신을 받는가?", "4.9. &lt; 4.16.", "AI", 400) +
      checkRow(t, "같은 날 교내 행사가 있는가?", "학교 일정표 필요", "교사", 550) +
      "</div>" +
      "</div>"
    );
    function checkRow(t, label, val, who, delay) {
      var badge =
        '<span class="mid-badge ' + (who === "교사" ? "mid-badge-hu" : "") + " " + t.at(2) + '"' + t.d(delay) + ">" +
        (who === "교사" ? "교사 확인" : "AI 확인") + "</span>";
      return (
        '<div class="mid-check"' + t.d(delay) + '><span class="mid-box">✓</span><span class="mid-grow">' + label +
        '</span><code class="mid-code">' + val + "</code>" + badge + "</div>"
      );
    }
  };

  // 9. 왜 역할을 나눌까
  slides[9] = function (t) {
    return (
      '<div class="mid-row mid-s9">' +
      '<div class="mid-card mid-col ' + t.at(0) + '">' +
      '<div class="mid-cap">한 명이 쓰고 스스로 검토</div>' +
      '<div class="mid-doc"><div>일시: 4월 16일<mark class="mid-hide-err">(목)</mark></div><div>집합: 08:30 / 출발 08:50</div></div>' +
      '<div class="mid-bubble mid-ai"' + t.d(300) + '>"모든 내용을 확인했습니다"</div>' +
      '<div class="mid-tip">내가 쓴 글은 내 눈에 안 보인다</div>' +
      "</div>" +
      '<div class="' + t.at(1) + '">' + arrow("", 0) + '<div class="mid-arrow-cap">역할 나누기</div></div>' +
      '<div class="mid-col mid-grow mid-gap">' +
      '<div class="mid-row mid-gap ' + t.at(1) + '">' +
      '<div class="mid-card mid-role"><div class="mid-who">작성 담당</div><div class="mid-doc mid-sm">일시: 4월 16일(목)</div></div>' +
      '<div class="mid-vs">대조</div>' +
      '<div class="mid-card mid-role mid-role-b"><div class="mid-who">검토 담당</div><div class="mid-doc mid-sm">표: 4.16. = 금요일</div></div>' +
      '<div class="mid-card mid-result"' + t.d(350) + '><code>위치</code> 일시 <code>문제</code> 요일 틀림 <code>고칠 내용</code> (금)</div>' +
      "</div>" +
      '<div class="mid-chain ' + t.at(2) + '">' +
      '<span class="mid-cap">학교 결재선과 같다</span>' +
      '<span class="mid-pill">기안자 → 작성 담당</span>' +
      '<span class="mid-pill"' + t.d(150) + ">검토자 → 검토 담당</span>" +
      '<span class="mid-pill mid-pill-hu"' + t.d(300) + ">결재권자 → 교사 승인</span>" +
      "</div>" +
      "</div>" +
      "</div>"
    );
  };

  // 10. 세 역할이 차례로 일하는 지시문
  slides[10] = function (t) {
    function role(name, line, input, output, delay) {
      return (
        '<div class="mid-card mid-stage-card"' + t.d(delay) + ">" +
        '<div class="mid-who">' + name + "</div>" +
        '<code class="mid-syntax">' + line + "</code>" +
        '<div class="mid-io ' + t.at(1) + '"' + t.d(delay + 150) + '><span class="mid-in-tag">입력</span>' + input + "</div>" +
        '<div class="mid-io ' + t.at(1) + '"' + t.d(delay + 300) + '><span class="mid-out-tag">산출</span>' + output + "</div>" +
        "</div>"
      );
    }
    return (
      '<div class="mid-col mid-s10">' +
      '<div class="mid-row mid-pipe ' + t.at(0) + '">' +
      role("정리 담당", "[정리 담당] 사실만 표로", "자료 A~D", "사실 표 + 계산식", 0) +
      arrow("", 200) +
      role("작성 담당", "[작성 담당] 표에 있는 것만", "사실 표", "안내문 초안", 250) +
      arrow("", 450) +
      role("검토 담당", "[검토 담당] 칭찬 없이 대조", "표 + 안내문", "위치/문제/고칠 내용 또는 \"통과\"", 500) +
      "</div>" +
      '<div class="mid-loop ' + t.at(2) + '">' +
      '<svg class="mid-loop-svg" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><path class="mid-draw" d="M83 0 V6 H50 V0" vector-effect="non-scaling-stroke"/></svg>' +
      '<div class="mid-row mid-gap mid-center">' +
      '<span class="mid-pill mid-pill-warn">반려 → 작성 담당이 고쳐 다시 검토 (최대 2번)</span>' +
      '<span class="mid-pill"' + t.d(200) + ">남은 문제 → [교사 확인 필요]</span>" +
      '<span class="mid-pill mid-pill-hu"' + t.d(400) + ">마지막 → [교사 승인 항목] · 발송·결제·외부 연락 안 함</span>" +
      "</div></div>" +
      "</div>"
    );
  };

  // 11. 멀티에이전트, 서브에이전트, 오케스트레이션
  slides[11] = function (t) {
    var s = t.s;
    var title = ["멀티에이전트: 여러 에이전트가 나눠 일한다", "서브에이전트: 총괄이 떼어 맡기고 결과 요약만 돌려받는다", "오케스트레이션: 공통 기준을 나눠 주고, 합칠 때 대조한다"][s];
    var lines =
      '<svg class="mid-tree-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
      (s === 0
        ? '<path class="mid-draw mid-new-line" d="M30 62 H45 M55 62 H70" vector-effect="non-scaling-stroke"/>'
        : '<path class="mid-draw' + (s === 1 ? " mid-new-line" : "") + '" d="M50 30 V44 M20 44 H80 M20 44 V58 M50 44 V58 M80 44 V58" vector-effect="non-scaling-stroke"/>') +
      "</svg>";
    var nodes;
    if (s === 0) {
      nodes =
        '<div class="mid-node mid-new" style="left:20%;top:62%">정리</div>' +
        '<div class="mid-node mid-new" style="left:50%;top:62%;--d:150ms">작성</div>' +
        '<div class="mid-node mid-new" style="left:80%;top:62%;--d:300ms">검토</div>';
    } else {
      nodes =
        '<div class="mid-node mid-node-boss ' + (s === 1 ? "mid-new" : "") + '" style="left:50%;top:18%">총괄 에이전트</div>' +
        sub("20%", "안내문", "08:50 출발", 100) +
        sub("50%", "버스 좌석표", s === 2 ? '<b class="mid-err">09:00 출발</b>' : "09:00 출발", 250) +
        sub("80%", "정산 계획", "34,500원", 400);
    }
    function sub(x, name, res, delay) {
      return (
        '<div class="mid-node mid-node-sub ' + (s === 1 ? "mid-new" : "") + '" style="left:' + x + ";top:66%;--d:" + delay + 'ms">' +
        "<span>" + name + '</span><small class="mid-space">자기 작업 공간</small>' +
        '<span class="mid-ret">↑ 결과: ' + res + "</span></div>"
      );
    }
    var extra = "";
    if (s === 2) {
      extra =
        '<div class="mid-std mid-new">공통 기준표 <code>168명</code><code>버스 6대</code><code>08:50 출발</code></div>' +
        '<div class="mid-merge mid-new" style="--d:350ms">합류 대조: <b class="mid-err">09:00 ≠ 08:50</b> → 좌석표 다시 요청</div>';
    }
    return (
      '<div class="mid-col mid-s11">' +
      '<div class="mid-head mid-new" >' + title + "</div>" +
      '<div class="mid-tree">' + lines + nodes + extra + "</div>" +
      "</div>"
    );
  };

  // 12. 도구
  slides[12] = function (t) {
    return (
      '<div class="mid-row mid-s12 mid-gap">' +
      col("읽기", "위험 낮음", ["견적서 파일 읽기", "일정표 표로 정리"], "", 0) +
      '<div class="mid-card mid-col mid-tool-col mid-hot ' + t.at(0) + '"' + t.d(150) + ">" +
      '<div class="mid-who">계산 <small>정확성</small></div>' +
      '<div class="mid-chip">1인 부담금</div><div class="mid-chip">요일 확인</div>' +
      '<div class="mid-term ' + t.at(1) + '">' +
      '<div><span class="mid-prompt">&gt;</span> 3600000 / 168</div>' +
      '<div class="mid-res"' + t.d(300) + ">21428.57… → 올림 21,500</div>" +
      '<div' + t.d(500) + '><span class="mid-prompt">&gt;</span> 21500 + 6000 + 7000</div>' +
      '<div class="mid-res"' + t.d(700) + ">34,500원</div>" +
      "</div>" +
      "</div>" +
      '<div class="mid-card mid-col mid-tool-col mid-danger ' + t.at(0) + '"' + t.d(300) + ">" +
      '<div class="mid-who">보내기·바꾸기 <small>위험 높음</small></div>' +
      '<div class="mid-chip">학부모 문자 발송</div><div class="mid-chip">일정 등록</div><div class="mid-chip">업체 확정 메일</div>' +
      '<div class="mid-gate ' + t.at(2) + '">🔒 사람 승인 뒤에만</div>' +
      "</div>" +
      '<div class="mid-side ' + t.at(2) + '"' + t.d(250) + ">" +
      '<div class="mid-cap">도구를 못 쓰면</div><code class="mid-syntax">"쓸 수 없다"고 말하고<br>[확인 필요]</code></div>' +
      "</div>"
    );
    function col(name, sub, chips, extra, delay) {
      return (
        '<div class="mid-card mid-col mid-tool-col ' + t.at(0) + '"' + t.d(delay) + ">" +
        '<div class="mid-who">' + name + " <small>" + sub + "</small></div>" +
        chips.map(function (c) { return '<div class="mid-chip">' + c + "</div>"; }).join("") +
        extra + "</div>"
      );
    }
  };

  // 13. CLAUDE.md와 AGENTS.md
  slides[13] = function (t) {
    var open = t.s >= 1;
    return (
      '<div class="mid-row mid-s13 mid-gap">' +
      '<div class="mid-card mid-col mid-tree-files ' + t.at(0) + '">' +
      '<div class="mid-cap">📁 2학년부/</div>' +
      '<div class="mid-file mid-file-on">📄 CLAUDE.md <small>Claude Code</small></div>' +
      '<div class="mid-file mid-file-on"' + t.d(150) + ">📄 AGENTS.md <small>Codex</small></div>" +
      '<div class="mid-file"' + t.d(300) + ">📁 data/</div>" +
      '<div class="mid-file mid-file-x"' + t.d(450) + ">claude.md ✗</div>" +
      '<div class="mid-file mid-file-x"' + t.d(550) + ">Agents.txt ✗</div>" +
      '<div class="mid-tip"' + t.d(650) + ">대문자 이름 + .md 그대로</div>" +
      "</div>" +
      '<div class="mid-card mid-paper mid-grow ' + (open ? "mid-unfold " + t.at(1) : t.at(0) + " mid-folded") + '">' +
      '<div class="mid-paper-top">AGENTS.md · 늘 지킬 규칙 (인수인계서)</div>' +
      (open
        ? '<pre class="mid-pre"># 2학년부 안내문 작업 규칙\n## 꼭 지킬 것\n- 학생 이름, 건강 정보는 쓰지 않는다.\n- 금액과 요일은 계산하고 식을 남긴다.\n- 자료에 없으면 [확인 필요]\n- 발송은 하지 않고 [승인 요청]으로 멈춘다.</pre>'
        : '<div class="mid-fold-hint">접힌 파일 · 다음 단계에서 펼침</div>') +
      "</div>" +
      '<div class="mid-col mid-readers ' + t.at(2) + '">' +
      '<div class="mid-reader">Claude Code <span>→ CLAUDE.md 자동으로 읽음</span></div>' +
      '<div class="mid-reader"' + t.d(150) + ">Codex <span>→ AGENTS.md 자동으로 읽음</span></div>" +
      '<div class="mid-reader mid-reader-web"' + t.d(300) + ">ChatGPT 웹 <span>→ 파일 이름만으로 자동 적용 ✗</span>" +
      '<em>프로젝트 지침 칸에 붙여 넣기<br>또는 첨부 + "이 규칙을 따라 줘"</em></div>' +
      "</div>" +
      "</div>"
    );
  };

  // 14. SKILL.md 스킬
  slides[14] = function (t) {
    var s = t.s;
    return (
      '<div class="mid-row mid-s14 mid-gap">' +
      '<div class="mid-col mid-skill-left ' + t.at(0) + '">' +
      '<div class="mid-cap">📁 field-trip-notice/</div>' +
      '<div class="mid-card mid-paper">' +
      '<pre class="mid-pre mid-front">---\nname: field-trip-notice\ndescription: 현장체험학습 가정통신문을\n  자료만 근거로 작성·점검할 때 사용\n---</pre>' +
      (s >= 1
        ? '<pre class="mid-pre mid-unfold ' + t.at(1) + '"' + t.d(400) + '>## 절차\n1. 자료를 표로 정리\n<b class="mid-mark">2. 금액·요일은 계산 도구로 확인</b>\n3. 값이 다르면 멈추고 보고\n4. 안내문 + 회신서 작성\n5. 점검 후 [승인 요청]</pre>'
        : '<div class="mid-fold-hint">본문(절차)은 접혀 있음 · 평소엔 표지만</div>') +
      "</div>" +
      '<div class="mid-file"' + t.d(200) + ">📄 안내문_양식 (보조 자료)</div>" +
      "</div>" +
      '<div class="mid-col mid-grow mid-gap">' +
      '<div class="mid-match ' + t.at(1) + '">' +
      '<div class="mid-bubble mid-user">"체험학습 안내문 만들어 줘"</div>' +
      arrow("", 150) +
      '<div class="mid-pill"' + t.d(300) + ">description과 맞음 → SKILL.md 펼침</div>" +
      "</div>" +
      '<div class="mid-rel ' + t.at(2) + '">' +
      '<div class="mid-rel-row"><span class="mid-pill mid-pill-blue">스킬 = 업무 절차서</span><span class="mid-rel-arrow">절차 2단계가 부른다 →</span><span class="mid-pill">도구 = 계산하기</span></div>' +
      '<div class="mid-rel-row"' + t.d(200) + '><span class="mid-pill">CLAUDE.md·AGENTS.md = 늘 지킬 규칙</span><span class="mid-pill">스킬 = 그 업무 때만 꺼냄</span></div>' +
      '<div class="mid-tip"' + t.d(400) + '>ChatGPT 웹: 폴더 자동 인식 가정 ✗ → SKILL.md 첨부 + "이 절차대로"</div>' +
      "</div>" +
      "</div>" +
      "</div>"
    );
  };

  // 15. 모둠 활동 2: 역할·도구 설계표
  slides[15] = function (t) {
    var head = ["역할", "맡은 일", "받는 자료", "쓸 도구", "금지 도구", "넘겨줄 결과", "멈추고 물을 때"];
    var r1 = ["정리 담당", "사실을 표로", "자료 A~D", "파일 읽기, 계산", "발송", "사실 표 + 식", "자료끼리 값이 다를 때"];
    var r2 = ["검토 담당", "표와 안내문 대조", "표 + 안내문", "계산, 요일 확인", "직접 발송", "위치/문제/고칠 내용", "2번 고쳐도 남을 때"];
    function row(cells, cls, delay) {
      return (
        '<div class="mid-tr ' + cls + '"' + t.d(delay) + ">" +
        cells.map(function (c, i) { return '<div class="mid-td' + (i === 6 ? " mid-stop" : "") + '">' + c + "</div>"; }).join("") +
        "</div>"
      );
    }
    return (
      '<div class="mid-col mid-s15' + (t.s >= 2 ? " mid-focus" : "") + '">' +
      '<div class="mid-table">' +
      row(head, "mid-th mid-in", 0) +
      row(r1, t.at(0), 150) +
      row(r2, t.at(1), 0) +
      "</div>" +
      '<div class="mid-stamp ' + t.at(2) + '">"멈추고 물을 때" 칸은 비워 두지 않는다 · 역할은 2~3개</div>' +
      "</div>"
    );
  };

  window.drawMiddle = function (slideNumber, step) {
    var fn = slides[slideNumber];
    if (!fn) return "";
    var t = make(step);
    return '<div class="mid-root mid-step-' + t.s + '" data-slide="' + slideNumber + '">' + fn(t) + "</div>";
  };
})();
