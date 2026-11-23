// The case-study illustrations retain their original scene numbers.
const caseSequence = [
  [5, 75, 79], [6, 79, 83], [7, 83, 87], [8, 87, 92],
  [17, 92, 96], [18, 96, 100], [19, 100, 104], [20, 104, 109],
  [21, 109, 113], [22, 113, 117], [24, 117, 120]
];
const pause = {
  section:'휴식', title:'10분 휴식', time:'54–64', lead:'10분 쉬겠습니다. 쉬는 동안 화면의 주소에서 연습 폴더를 내려받아 두세요.',
  headings:['잠시 <em>쉬어 갑니다</em>','쉬는 동안 <em>연습 폴더</em>를 받아 두세요','돌아오면 <em>직접 만듭니다</em>'],
  captions:['10분 뒤 이 자리에서 다시 만나요.','schoolagent.alluser.kr/practice.zip 에서 연습 폴더를 내려받아 ‘문서’에 풀어 두세요.','화면에서 본 다섯 단계를 이번에는 선생님이 직접 해 봅니다. 입력할 문장은 활동지에 있습니다.'],
  items:['연습 폴더: schoolagent.alluser.kr/practice.zip','활동지: schoolagent.alluser.kr/workbook.html','ChatGPT 데스크톱 앱을 열고 로그인해 둔다.'],
  activity:'쉬는 동안 연습 폴더를 내려받아 ‘문서’에 풀고 ChatGPT 앱을 열어 둡니다.',
  note:'첫 화면을 띄우고 10분 쉽니다. 쉬는 시간이 절반쯤 지나면 둘째 화면으로 넘겨 내려받을 주소를 크게 보여 줍니다. 앱 설치나 로그인이 안 된 분은 이때 도와 드립니다.\n\n돌아오면 셋째 화면에서 물어보세요. “다섯 단계 가운데 첫 단계는 무엇이었지요?” 폴더에 자료를 모으는 일입니다. 연습 폴더에는 자료가 이미 들어 있습니다. 선생님들은 앱에서 그 폴더를 여는 것으로 첫 단계를 마치고 둘째 단계부터 문장을 입력합니다.'
};
const caseChanges = {
  5:{title:'현장체험학습 안내문 한 장',lead:'모둠마다 가상 일정표와 견적서를 펼칩니다. 학생들은 언제 모이나요? 학생 한 명이 낼 금액도 계산해 보세요.'},
  17:{activity:'모둠 점검표에서 한 항목을 골라 어느 자료를 봤는지, 무엇을 비교했는지, 두 값이 맞았는지 한 줄에 적습니다.'},
  18:{activity:'옆 모둠과 점검표를 바꿔 읽고 교사가 허락해야 할 일에 표시합니다.'},
  20:{title:'모둠 활동 · 안내문에서 오류 여섯 곳 찾기'},
  21:{title:'체험학습 안내문을 맡길 지시문'},
  22:{title:'다음 주에 우리 모둠이 맡겨 볼 일'}
};
const applied = caseSequence.map(([scene, start, end]) => {
  const lesson = {...window.LESSON[scene-1], ...caseChanges[scene], scene, section:'학교 적용', time:start+'–'+end};
  return lesson;
});
// Keep renderer and backdrop keys independent of the displayed chapter number.
const originalCourse = [...window.FOUNDATIONS, ...window.BUILD, pause, ...applied]
  .map((lesson, index) => ({ ...lesson, originalNumber: index + 1 }));

const [singleConcept, multiConcept] = window.CONCEPT_LESSONS;
const foundation = number => originalCourse[number - 1];
const make = name => {
  const index = window.MAKE.findIndex(lesson => lesson.make === name);
  return { ...window.MAKE[index], originalNumber: originalCourse.length + index + 1 };
};
// 본편은 세 질문 순서로 간다: 에이전트가 무엇인가, 왜 만드나, 어떻게 만들어 쓰나. 그다음 직접 해 본다.
// 예시는 솔빛연습학교 카드뉴스 하나다. 회의록과 체험학습 안내문은 본편에 넣지 않는다.
const mainPlan = [
  [foundation(1), '00–04'],
  [foundation(2), '04–08'],
  [make('why-repeat'), '08–11'],
  [make('why-once'), '11–14'],
  [make('folder'), '14–17'],
  [make('guide'), '17–22'],
  [make('task'), '22–27'],
  [make('run'), '27–31'],
  [{ ...foundation(4), section: '만들어 쓰기', title: '에이전트가 스스로 확인하고 고친다', activity: '전체 1분: 5번 카드를 고칠 방법을 떠오르는 대로 말해 본다(급식 내용 빼기, 글자 줄이기, 두 장으로 나누기 등). 방법마다 어기는 조건이 무엇인지 함께 짚는다.' }, '31–34'],
  [make('open'), '34–37'],
  [make('feedback'), '37–41'],
  [make('memory'), '41–47'],
  [{ ...singleConcept, section: '정리', title: '다섯 칸으로 다시 보는 에이전트' }, '47–50'],
  [make('summary'), '50–54'],
  [{ ...pause, originalNumber: originalCourse.findIndex(lesson => lesson.section === '휴식') + 1 }, '54–64'],
  [make('practice-setup'), '64–69'],
  [make('practice-make'), '69–82'],
  [make('practice-use'), '82–102'],
  [make('practice-own'), '102–113'],
  [make('practice-share'), '113–120'],
];
const mainCourse = mainPlan.map(([lesson, time], index) => ({ ...lesson, time, displayNumber: index + 1 }));

// 심화: 한 명이 이어서 하는 에이전트에서 여러 명이 나눠 맡는 구조로 넘어간다.
window.ADVANCED_COURSE = [multiConcept, foundation(5), ...originalCourse.slice(6, 9)]
  .map((lesson, index) => ({ ...lesson, displayNumber: index + 1, time: '자율 진행' }));

const advancedMode = /^\/advanced(?:\/index\.html|\/)?$/.test(location.pathname);
window.COURSE = advancedMode ? window.ADVANCED_COURSE : mainCourse;

const lessonTimeLabel = lesson => lesson.time === '자율 진행' ? lesson.time : lesson.time + '분';
