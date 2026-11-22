// The case-study illustrations retain their original scene numbers.
const caseSequence = [
  [5, 75, 79], [6, 79, 83], [7, 83, 87], [8, 87, 92],
  [17, 92, 96], [18, 96, 100], [19, 100, 104], [20, 104, 109],
  [21, 109, 113], [22, 113, 117], [24, 117, 120]
];
const pause = {
  section:'휴식', title:'10분 휴식', time:'65–75', lead:'회의록 초안을 닫고 10분 쉬겠습니다.',
  headings:['잠시 <em>쉬어 갑니다</em>','회의 녹음으로 <em>회의록</em>을 썼습니다','일정표와 견적서로 <em>체험학습 안내문</em>을 씁니다'],
  captions:['10분 뒤 이 자리에서 다시 만나요.','선생님이 녹음을 건네자 에이전트가 회의에서 결정한 일을 찾아 초안에 담았습니다. 다른 문서를 맡길 때는 어떤 자료를 건네면 될까요?','이번엔 학부모에게 출발 시각과 비용을 알려야 합니다. 모둠별로 일정표에서 시각을 찾고, 견적서를 보고 학생 한 명이 낼 금액을 계산해 봅시다.'],
  items:['모둠 활동지에는 체험학습 일정표와 비용 견적서가 있습니다.'],
  activity:'휴식 뒤 모둠 활동지를 열고 체험학습 안내문에 필요한 자료를 고릅니다.',
  note:'첫 화면을 띄우고 10분 쉽니다. 돌아오면 둘째 화면에서 방금 만든 회의록을 떠올리게 합니다. “에이전트가 회의에서 결정한 일을 어떻게 알았지요?” 녹음을 들었다는 답이 나오면 셋째 화면으로 넘깁니다.\n\n“이번에는 학부모가 읽을 체험학습 안내문을 준비합니다. 에이전트에게 출발 시각을 알려 주려면 어떤 자료가 필요할까요? 학생 한 명이 낼 금액은 어디서 알 수 있을까요?” 일정표와 견적서가 나오면 다음 장에서 모둠 활동지를 함께 펼칩니다.'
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
const mainTimes = ['30–34', '34–38', '38–43', '43–46', '46–49', '49–53', '53–57', '57–61', '61–65'];
const mainCourse = [
  ...originalCourse.slice(0, 6),
  { ...singleConcept, time: '25–30' },
  ...originalCourse.slice(9).map((lesson, index) => ({
    ...lesson, time: mainTimes[index] ?? lesson.time
  })),
].map((lesson, index) => ({ ...lesson, displayNumber: index + 1 }));

window.ADVANCED_COURSE = [multiConcept, ...originalCourse.slice(6, 9)]
  .map((lesson, index) => ({ ...lesson, displayNumber: index + 1, time: '자율 진행' }));

const advancedMode = /^\/advanced(?:\/index\.html|\/)?$/.test(location.pathname);
window.COURSE = advancedMode ? window.ADVANCED_COURSE : mainCourse;

const lessonTimeLabel = lesson => lesson.time === '자율 진행' ? lesson.time : lesson.time + '분';
