const firstTitles=[
 ['교무실의 <em>AI 에이전트</em>','안내문 한 장, <em>세 가지 일</em>','시각이 비었다면, <em>다음 일은?</em>'],
 ['문장은 <em>금방</em> 나옵니다','그런데, <em>몇 시에</em> 모이나요?','빠진 값은 <em>물어봅니다</em>'],
 ['에이전트는 <em>다음 행동</em>을 고릅니다','날짜를 읽고, <em>빈칸을 발견하고</em>','답을 받아 <em>다시 확인합니다</em>'],
 ['일을 맡기려면 <em>무엇이 필요할까?</em>','판단에 <em>손발</em>을 붙이면','끝낼 조건까지 <em>한 바퀴</em>'],
 ['어떤 자료를 <em>읽게 할까요?</em>','담임 메모는 <em>교사만 봅니다</em>','AI에 건넬 자료는 <em>네 가지</em>입니다'],
 ['<span data-chat="user">“안내문 <em>써 줘</em>.”</span>','<em>8시 50분</em>은 집합 시각일까요?','초안의 집합 시각을 <em>일정표와 비교해 봅시다</em>'],
 ['에이전트 하나가 <em>점검까지 맡습니다</em>','먼저 일정표에서 <em>두 시각을 찾습니다</em>','AI가 점검한 초안을 <em>교사가 읽습니다</em>']
];
const firstCaptions=[
 ['목표를 주면, AI는 결과를 살피며 다음에 할 일을 고릅니다.','교사는 안내문을 부탁했습니다. 그 안에는 서로 다른 일이 들어 있습니다.','일정표에 집합 시각이 없습니다. 여기서 어떤 행동을 골라야 할까요?'],
 ['“체험학습 안내문 써 줘.” 한 문장으로 부탁했습니다.','초안의 9시는 어디에서 왔을까요? 원문에는 시각이 없습니다.','교사에게 필요한 값 하나를 묻고 답을 기다립니다.'],
 ['목표는 가정에 보낼 안내문 초안을 준비하는 것입니다.','에이전트는 관찰한 결과에 따라 다음 행동을 정합니다.','교사가 알려 준 08:30을 반영하고, 확인할 초안을 돌려줍니다.'],
 ['목표는 끝내야 할 일, 지침은 그 일을 하는 동안 지킬 약속입니다.','모델은 판단하고 도구는 자료를 읽거나 계산합니다.','작업 기록을 다시 읽고, 완료 조건에 닿으면 멈춥니다.'],
 ['2학년 현장체험학습 자료 다섯 개를 펼쳐 봅시다.','담임 메모에는 학생의 건강 정보가 있습니다. 이 메모는 AI에 건네지 않습니다.','모둠 활동지에서 기본계획, 일정표, 비용 견적, 안전 자료만 골라 안내문을 맡깁니다.'],
 ['연습용 초안에는 “8시 50분까지 운동장에 모입니다”라고 적혀 있습니다. 일정표에도 그렇게 나올까요?','버스가 떠나는 시각은 8시 50분입니다. 그때 모이면 집합 시각보다 20분 늦습니다.','일정표에는 8시 30분 집합, 8시 50분 출발이라고 적혀 있습니다. 초안에서 고칠 곳을 짚어 보세요.'],
 ['같은 에이전트에게 일정표를 읽고, 안내문을 쓰고, 시각이 맞는지 확인해 달라고 합니다.','에이전트는 집합과 출발을 구분해 적은 뒤 그 시각을 안내문에 옮깁니다.','에이전트는 초안을 일정표와 대조해 교사에게 건넵니다. 교사는 학부모에게 보내기 전에 두 시각을 확인합니다.']
];
function openCard(tag,title,small='',cls=''){return '<div class="op-card '+cls+'"><small>'+tag+'</small><strong>'+title+'</strong><span>'+small+'</span></div>'}
function row(cards){return '<div class="op-row">'+cards.join('')+'</div>'}
function wordSteps(words,phase){return row(words.map(([t,h,s],i)=>openCard(t,h,s,i<=phase?'op-live':'op-future')))}
function studio(){return '<div class="op-cover"><img src="art/agent-studio.webp" alt="교무실 책상 위의 종이 로봇과 자료함"><div class="op-cover-copy"><small>교직원 연수 · ChatGPT</small><b>에이전트는<br>어떻게 <em>일할까?</em></b></div></div>'}
function paper(left,right,filled=false){return '<div class="op-paper"><small>현장체험학습 &nbsp; / &nbsp; 일정표</small><div><span>장소</span><b>과학체험관</b></div><div><span>'+left+'</span><b class="'+(filled?'op-value':'op-blank')+'">'+right+'</b></div></div>'}
const processMarks=[
 '<path d="M21 11h27l12 12v40H21z"/><path d="M48 11v13h12M29 36h22M29 45h17"/>',
 '<path d="M17 20h31v42H17z"/><path d="m30 45 24-24 7 7-24 24-10 3zM52 23l6 6"/>',
 '<circle cx="35" cy="32" r="18"/><path d="m47 46 15 16M25 32l7 7 13-15"/>'
];
function roleStrip(){
 const labels=[['자료 읽기','기본계획 · 일정표'],['초안 쓰기','가정통신문'],['원문 대조','집합 시각']];
 return '<div class="op-role-strip">'+labels.map(([title,desc],i)=>'<div class="op-role"><svg viewBox="0 0 80 80" aria-hidden="true">'+processMarks[i]+'</svg><b>'+title+'</b><small>'+desc+'</small></div>').join('<i>→</i>')+'</div>'
}
function drawOpening(n,s){
 if(n===1){if(s===0)return studio();if(s===1)return roleStrip();return paper('집합','? &nbsp; : &nbsp; ?')}
 if(n===2){return '<div class="op-pair">'+paper('집합','미기재')+'<div class="op-conversation"><small>안내문 작성</small><div class="op-bubble mine">가정통신문을 써 줘.</div><div class="op-bubble">'+['체험학습 일정을 안내드립니다.','오전 <mark>9시</mark>까지 모입니다.','집합 시각을 알려 주시겠어요?'][s]+'</div></div></div>'}
 if(n===3){return '<div class="op-loop loop-step-'+s+'"><span class="op-parcel">'+['업무 요청','시각 확인','08:30'][s]+'</span>'+['목표','관찰','행동','재확인'].map((w,i)=>'<div class="op-stop '+([0,1,3][s]===i?'chosen':'')+'"><span>'+w+'</span><b>'+['안내문 준비','시각 미기재','교사에게 질문','08:30 반영'][i]+'</b></div>').join('<i>→</i>')+'<div class="op-return">↶ &nbsp; 결과가 부족하면 다시 관찰</div></div>'}
 if(n===4){const all=[['방향','목표','안내문 초안'],['약속','지침','자료 밖 추측 금지'],['판단','모델','다음 행동 선택'],['실행','도구','파일 읽기'],['연속성','작업 기록','중간 결과 보관']];return row(all.map(([a,b,c],i)=>openCard(a,b,c,i<=[1,3,4][s]?'op-live':'op-future')))}
 if(n===5){return '<div class="op-files">'+['기본계획','일정표','비용 견적','안전 자료','담임 메모'].map((x,i)=>'<div class="op-file '+(i===4&&s>0?'op-exclude':'')+'"><small>자료 '+String.fromCharCode(65+i)+'</small><b>'+x+'</b><i></i><i></i><span>'+(i===4&&s>0?'교사 보관':s===2?'AI에 전달':'')+'</span></div>').join('')+'</div>'}
 if(n===6){return '<div class="op-pair">'+openCard('안내문 초안','08:50','운동장 집합',s===1?'op-alert':'')+(s===0?'<img class="op-photo" src="art/unchecked-notice.webp" alt="안내문과 원자료를 대조하는 책상">':openCard('원문 · 일정표','08:30','집합 &nbsp; / &nbsp; 08:50 출발',s===2?'op-live':''))+'</div>'}
 return wordSteps([['읽기','일정표','집합 · 출발 확인'],['작성','08:30 집합','08:50 학교 출발'],['검수','일정표와 대조','교사에게 초안 전달']],s)
}
