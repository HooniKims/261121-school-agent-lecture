// The case-study illustrations retain their original scene numbers.
const caseSequence = [
  [5, 75, 79], [6, 79, 83], [7, 83, 87], [8, 87, 92],
  [17, 92, 96], [18, 96, 100], [19, 100, 104], [20, 104, 109],
  [21, 109, 113], [22, 113, 117], [24, 117, 120]
];
const pause = {
  section:'휴식', title:'10분 휴식', time:'65–75', lead:'회의록 초안을 닫고 10분 쉬겠습니다.',
  headings:['잠시 <em>쉬어 갑니다</em>','회의록을 만든 <em>에이전트는 몇 개</em>였을까요?','돌아오면 <em>체험학습 안내문</em>을 씁니다'],
  captions:['10분 뒤 이 자리에서 다시 만나요.','에이전트 하나가 녹음을 찾아 받아쓰고 회의록 파일까지 저장했습니다.','휴식 뒤에는 모둠별로 일정표와 견적서를 펴 주세요.'],
  items:['장 목록 아래에서 모둠 활동지를 열 수 있습니다.'],
  activity:'휴식 후 모둠별로 가상 자료를 펼칩니다.',
  note:'10분간 쉬고 연수 시작 75분에 다시 모입니다. 돌아오면 “녹음을 찾던 에이전트가 회의록도 저장했나요?”라고 물어보세요. 두 일을 같은 에이전트가 맡았습니다. 이제 모둠 활동지를 펴고 첫 번째 자료를 읽습니다.'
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
