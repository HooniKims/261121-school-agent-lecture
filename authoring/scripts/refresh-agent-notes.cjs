const fs = require('node:fs');
const path = require('node:path');
const readCourse = require('./course-order.cjs');

const notes = path.resolve(__dirname, '../../강사용_진행안.md');
const old = fs.readFileSync(notes, 'utf8');
const appendixStart = old.indexOf('## 부록 A.');
if (appendixStart < 0) throw Error('강사용 진행안에서 실습 부록을 찾지 못했습니다.');
const appendix = old.slice(appendixStart);
const main = readCourse();
const advanced = readCourse('advanced');
const out = [
  '# AI 에이전트 이해하기 · 강사용 진행안', '',
  '본편에서는 에이전트 하나가 목표를 받아 일하는 모습을 살펴보고, Codex로 우리 학교의 회의록 에이전트를 만듭니다. 회의록의 양식은 지침 파일에 남깁니다. 되풀이하는 절차를 스킬로 묶는 방법도 살펴봅니다. 휴식 뒤에는 모둠별로 체험학습 안내문을 만들어 봅니다.', '',
  '[본편 열기](https://schoolagent.alluser.kr/) · [멀티에이전트 심화 알아보기](https://schoolagent.alluser.kr/advanced/)', '',
  '발표 화면에서는 방향키로 한 단계씩 넘기고 N으로 현재 장의 강사 노트를 엽니다. 심화는 여러 에이전트가 일을 나눠 맡는 방식을 더 알아보고 싶을 때 엽니다. 모둠 실습에는 부록의 가상 자료를 사용합니다.', '',
];

function appendCourse(lessons, title, url, prefix) {
  const time = l => l.time === '자율 진행' ? l.time : l.time + '분';
  out.push('## ' + title, '', '| 장 | 시간 | 주제 |', '|---|---|---|');
  for (const [i, l] of lessons.entries()) {
    out.push('| [' + (i + 1) + '](' + url + '#' + (i + 1) + ') | ' + time(l) + ' | ' + l.title + ' |');
  }
  out.push('');
  for (const [i, l] of lessons.entries()) {
    out.push('## ' + prefix + (i + 1) + '장 · ' + l.title, '', l.section + ' · ' + time(l), '',
      l.lead, '', l.note, '', '### 발문과 활동', '', l.activity, '', '### 참고할 자료', '',
      ...l.items.map(item => '- ' + item), '');
    if (l.source?.length) {
      out.push('[참고 영상 해당 구간](https://www.youtube.com/watch?v=' + (l.sourceVideo || 'fW7axMVPnQQ') + '&t=' + l.source[0] + 's)', '');
    }
  }
}

appendCourse(main, '본편 강의 순서', 'https://schoolagent.alluser.kr/', '');
appendCourse(advanced, '심화 선택 과정 · 멀티에이전트', 'https://schoolagent.alluser.kr/advanced/', '심화 ');
fs.writeFileSync(notes, out.join('\n') + '\n' + appendix);
