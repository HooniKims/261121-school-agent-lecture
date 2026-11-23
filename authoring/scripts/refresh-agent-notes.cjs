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
  '솔빛연습학교 카드뉴스를 예로 에이전트가 무엇인지, 왜 만드는지 살펴봅니다. 다섯 단계로 안내 문서와 기억을 남긴 뒤 연습 폴더에서 직접 만들어 봅니다.', '',
  '[본편 열기](https://schoolagent.alluser.kr/) · [멀티에이전트 심화 알아보기](https://schoolagent.alluser.kr/advanced/)', '',
  '발표 화면에서는 방향키로 한 단계씩 넘기고 N으로 현재 장의 강사 노트를 엽니다. 심화는 여러 에이전트가 일을 나눠 맡는 방식을 더 알아보고 싶을 때 엽니다. 실습에는 [연습 폴더](https://schoolagent.alluser.kr/practice.zip)와 [활동지](https://schoolagent.alluser.kr/workbook.html)를 사용합니다. 아래 부록은 이전 회의록·체험학습 과정의 가상 자료입니다.', '',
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
