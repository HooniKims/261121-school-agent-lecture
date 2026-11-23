const lessons=window.COURSE,total=lessons.length;
const titles=[
 '안내문에서 <em>무엇을 확인할까요?</em>','쓰는 눈과 <em>확인하는 눈</em>','다음 담당에게 <em>무엇을 넘길까?</em>','멀티에이전트는 <em>어떻게 협업할까?</em>',
 '도구는 AI가 <em>할 수 있는 동작</em>','프로젝트가 기억할 <em>업무 규칙</em>','반복하는 절차는 <em>스킬로</em>','우리 모둠의 <em>업무 분장표</em>',
 '잠시 <em>쉬어 갑니다</em>','34,500원, <em>어떻게 계산했나요?</em>','누가 <em>발송을 결정할까?</em>','AI가 <em>언제 멈추고 물어야 할까요?</em>',
 '안내문에 숨은 <em>오류 여섯 곳</em>','안내문을 맡길 때 <em>무엇을 적을까요?</em>','다음 주엔 <em>어떤 일을 맡길까요?</em>','입력하기 전에 <em>덜어 냅니다</em>','체험학습 안내문 <em>다섯 문제</em>'
];
const captions=[
 ['점검표에 “잘 썼나요?”라고만 적으면, AI가 무엇을 확인했는지 알 수 있을까요?','“반마다 버스가 한 대씩인가요?”처럼 자료를 보고 예, 아니요로 답할 질문 네 개를 적어 보세요.','옆 모둠과 점검표를 바꿔 보세요. AI가 자료에서 답을 찾을 수 있나요? 교내 일정은 누가 확인해야 할까요?'],
 ['초안을 쓰는 동안 놓치기 쉬운 항목을 찾아봅시다.','정리·작성·검토 담당이 각각 다른 결과를 만듭니다.','검토 담당에게는 원문과 초안을 함께 건넵니다.'],
 ['원자료에서 사실과 출처를 먼저 정리합니다.','작성 담당은 확인된 사실을 문장으로 바꿉니다.','검토 담당은 원문과 다른 값을 표시해 돌려줍니다.'],
 ['한 에이전트가 역할을 바꿔 말할 수도 있습니다.','멀티에이전트는 별도의 담당들이 결과를 주고받습니다.','하위 담당에게 위임하고 결과를 합치는 순서를 설계합니다.'],
 ['파일 읽기로 일정표의 값을 찾습니다.','계산 도구에 식을 주고 원 단위와 올림 규칙을 확인합니다.','외부 발송처럼 영향이 큰 행동은 교사가 승인합니다.'],
 ['업무가 바뀌어도 지킬 규칙을 프로젝트에 남깁니다.','Codex는 AGENTS.md, Claude Code는 CLAUDE.md에서 지침을 읽습니다.','ChatGPT 앱에서는 같은 규칙을 프로젝트 지침에 적습니다.'],
 ['안내문 검수처럼 되풀이하는 일을 고릅니다.','SKILL.md에 언제 쓰는지와 원문 대조 순서를 적습니다.','파일 읽기는 도구, 그 도구를 써서 검사하는 순서는 스킬입니다.'],
 ['우리 모둠이 맡길 업무 하나를 고릅니다.','담당마다 받을 자료, 쓸 도구, 넘길 결과를 연결합니다.','어디에서 멈추고 누구에게 물을지 정합니다.'],
 ['10분 뒤에 이어 갑니다.','돌아오면 초안의 값 하나를 원문과 대조합니다.','검토자가 되어 다음 장을 열어 주세요.'],
 ['“확인했습니다”라는 답만으로 날짜와 비용까지 믿을 수 있을까요?','먼저 행사 날짜 옆에 적힌 요일부터 봅시다. 2027년 달력에서 4월 16일을 찾아보세요.','버스비를 학생 수로 나눈 뒤 100원 단위로 올립니다. 여기에 입장료와 도시락값을 더해 초안의 부담금과 비교하세요.'],
 ['안내문 초안은 AI가 쓸 수 있습니다. 학부모에게 보낼지는 누가 결정할까요?','AI는 보낼 내용과 받는 사람을 적어 교사에게 보여 줍니다. 교사는 학교의 결재 절차를 밟습니다.','AI는 회신 일정을 학부모에게 알려야 한다고 적고 멈춥니다. 실제로 보낼지는 교사가 결정합니다.'],
 ['기본계획에는 168명, 견적서에는 170명이라고 가정해 봅시다. AI는 버스비를 몇 명으로 나눠야 할까요?','이번에는 견적서와 인원수가 모두 맞습니다. AI는 버스비를 다시 계산해 초안의 부담금을 고칩니다.','이 실습에서는 AI가 두 번까지 고칩니다. 그래도 금액이 맞지 않으면 어느 계산에서 막혔는지 교사에게 알립니다.'],
 ['모둠별로 원자료와 초안을 나란히 놓습니다.','모둠 활동지에 틀린 부분을 표시하고, 어떤 자료를 보고 어떻게 고칠지 적어 보세요.','모둠에서 고친 내용과 화면의 여섯 곳을 비교해 보세요. 학생의 건강 정보가 담긴 문장은 어떻게 처리했나요?'],
 ['먼저 “자료 A~D를 읽고 회신서가 딸린 안내문 한 장을 써 줘”라고 적습니다.','AI가 무엇과 대조해야 하는지, 두 번 고쳐도 틀리면 누구에게 물어야 하는지 적습니다.','시험 감독 배정표에 이 지시문을 쓴다면 어떤 칸을 고칠까요? 공지하기 전에 교사에게 묻는 조건은 계속 쓸 수 있습니다.'],
 ['다음 주에 할 일 중에서 AI에 맡겨 볼 업무를 하나 고르세요.','시험 감독표라면 채워야 할 칸이 몇 개인지 먼저 계산해 봅니다. 나흘 동안 교사 한 명은 평균 몇 번 감독하게 될까요?','모둠 활동지에 AI가 맡을 일과 교사가 결정할 일을 적으세요. 옆 모둠은 교사에게 물어야 할 때가 빠졌는지 봐 주세요.'],
 ['업무에 필요한 정보만 연습 자료로 가져옵니다.','개인 식별 정보와 민감한 메모는 입력 전에 제외합니다.','교사가 근거를 확인한 결과를 학교 절차에 따라 사용합니다.'],
 ['혼자 풀어 보고 모둠 답을 맞춰 보세요. 회신 마감은 4월 9일과 19일 중 어느 날일까요?','안내문 발송, 견적서 정리, 버스 계약 중에서 AI에게 바로 맡길 수 있는 일은 무엇인가요?','다음 시간에는 모둠별로 오늘 쓴 지시문을 실행하고 결과를 원자료와 비교합니다. 작성한 활동지를 챙겨 주세요.']
];
const get=id=>document.getElementById(id);
if(new URLSearchParams(location.search).get('video')==='1')document.documentElement.dataset.video='1';
const courseLink=get('course-link');
const menuCourseLink=get('menu-course-link');
const mainOrigin=new URLSearchParams(location.search).get('from');
const originMatch=mainOrigin?.match(/^([1-9]\d*)(?:\.([123]))?$/);
const mainConceptNumber=mainCourse.find(lesson=>lesson.concept==='single')?.displayNumber || 1;
const returnSlide=originMatch && Number(originMatch[1])<=mainCourse.length ? mainOrigin : mainConceptNumber+'.3';
if(advancedMode){
 courseLink.textContent=menuCourseLink.textContent='본편으로 돌아가기';
 get('course-pdf').href='/advanced/multi-agent.pdf';
 get('course-pdf').textContent='심화 슬라이드 PDF';
 get('course-handout').href='/handout.html?track=advanced';
}
let current=1,step=0;
function paint(n,s,write=true){
 window.chatTyping?.reset();
 const previous=lessons[current-1];
 current=Math.max(1,Math.min(lessons.length,n));step=Math.max(0,Math.min(2,s));
 const l=lessons[current-1];
 const foundation=l.originalNumber<=window.FOUNDATIONS.length?l.originalNumber:0;
 if(l.concept){
   get('headline').innerHTML=l.headings[step];
   get('drawing').replaceChildren(window.drawConcept(l,step));
   get('subtitle').textContent=l.captions[step];
 }else if(l.make){
   get('headline').innerHTML=l.headings[step];
   get('drawing').innerHTML=window.drawMake(l.make,step);
   get('subtitle').textContent=l.captions[step];
 }else if(l.build){
   get('headline').innerHTML=l.headings[step];
   get('drawing').innerHTML=window.drawBuild(l.build,step);
   get('subtitle').textContent=l.captions[step];
 }else if(foundation){
   get('headline').innerHTML=l.headings[step];
   get('drawing').innerHTML=window.drawFoundation(foundation,step);
   get('subtitle').textContent=l.captions[step];
 }else if(!l.scene){
   get('headline').innerHTML=l.headings[step];
   get('drawing').innerHTML=step===1
     ? '<div class="break-time make-break"><a href="/practice.zip" download>schoolagent.alluser.kr/practice.zip</a></div>'
     : '<div class="break-time"><strong>10</strong><span>분 휴식</span></div>';
   get('subtitle').textContent=l.captions[step];
 }else{
   const scene=l.scene;
   get('headline').innerHTML=scene===5&&step===0?'<em>체험학습 안내문</em>을 써 봅시다':scene<8?firstTitles[scene-1][step]:titles[scene-8];
   get('drawing').innerHTML=scene===5&&step===0?'<div class="op-pair"><img class="op-photo" src="/art/unchecked-notice.webp" alt="일정표와 초안을 펼쳐 놓은 책상"><div class="op-card"><small>모둠 실습</small><strong>현장체험학습 안내문</strong><span>일정표와 견적서를 보고 학부모에게 보낼 안내문 초안 쓰기</span></div></div>':scene<8?drawOpening(scene,step):scene<16?window.drawMiddle(scene,step):window.drawEnd(scene,step);
   get('subtitle').textContent=(scene<8?firstCaptions[scene-1]:captions[scene-8])[step];
 }
 get('stage').dataset.foundation = foundation ? String(foundation) : '';
 get('stage').dataset.concept = l.concept || '';
 get('stage').dataset.make = l.make || '';
 const backdrop=get('foundation-backdrop');
 if (l.concept) {
   if (previous.originalNumber<=window.FOUNDATIONS.length) window.renderFoundationBackdrop(backdrop,0,step);
   window.renderConceptBackdrop(backdrop,l.concept,step);
 } else if (foundation) {
   window.renderFoundationBackdrop(backdrop,foundation,step);
 } else if (l.make) {
   if (previous.originalNumber<=window.FOUNDATIONS.length) window.renderFoundationBackdrop(backdrop,0,step);
   window.renderMakeBackdrop(backdrop,l.make,step);
 } else {
   if (previous.originalNumber<=window.FOUNDATIONS.length) window.renderFoundationBackdrop(backdrop,0,step);
   window.renderAppliedBackdrop(backdrop,l.originalNumber,step);
 }
 get('headline').className='motion-title';
 get('stage').classList.toggle('build-page',!!l.build);window.buildMotion(get('drawing'));window.playCharacterCues(get('drawing'));
 window.chatTyping?.play(get('frame'));
 const number=l.displayNumber,hash=number+(step?'.'+(step+1):'');
 const chapterLabel=l.concept?l.section+' · '+lessonTimeLabel(l):l.section;
 get('chapter').textContent=advancedMode
   ? '심화 '+number+'/'+total+' · '+lessonTimeLabel(l)
   : chapterLabel+'  /  '+String(number).padStart(2,'0')+' · '+total;
 get('count').textContent=(advancedMode?'심화 ':'')+number+'/'+total+' · '+(step+1)+'/3';
 get('fill').style.width=((current-1+(step+1)/3)/total*100)+'%';
 get('prev').disabled=current===1&&step===0;get('next').textContent=current===total&&step===2?'장 목록':step===2?'다음 장 →':'다음 →';
 courseLink.href=menuCourseLink.href=advancedMode?'/#'+returnSlide:'/advanced/?from='+hash+'#1';
 if(write)history.replaceState(null,'','#'+hash);
}
function route(){
 const m=location.hash.match(/^#(?:slide-)?(\d+)(?:\.(\d+))?$/);
 const conceptStart=lessons.findIndex(l=>l.concept==='single')+1;
 paint(m?Number(m[1]):location.hash==='#concept'?(conceptStart||1):1,m?Number(m[2]||1)-1:0);
}
function move(delta){
 if(delta>0){
   const completedChat=window.chatTyping?.finish();
   if(completedChat)window.finishCharacterCues(get('drawing'));
   const scene=completedChat ? get('frame') : get('drawing').querySelector('.fl-skill.fl-s0, .fl-skill.fl-s1, .concept-reveal, .bd-feedback');
   const pending=scene?.getAnimations({subtree:true}).filter(animation=>
     (animation.playState==='running' || (completedChat && animation.playState==='paused')) &&
     Number.isFinite(animation.effect.getComputedTiming().endTime));
   if(completedChat || pending?.length){
     pending?.forEach(animation=>animation.finish());
     get('drawing').querySelector('.concept-reveal, .bd-feedback')?.classList.add('reveal-complete');
     return;
   }
 }
 const pos=(current-1)*3+step+delta;
 if(pos>=total*3){openPanel('menu');return}
 if(pos>=0)paint(Math.floor(pos/3)+1,pos%3);
}
function openPanel(kind){
 const body=get('panel-body');body.replaceChildren();get('panel-title').textContent=kind==='menu'?(advancedMode?'심화 장 목록':'장 목록'):'강사 노트 · '+lessons[current-1].displayNumber+'장';
 if(kind==='menu'){lessons.forEach((l,i)=>{const b=document.createElement('button');b.className='entry';b.setAttribute('aria-current',current===i+1);const number=advancedMode?l.displayNumber+'/'+total:String(l.displayNumber).padStart(2,'0');b.textContent=number+'　'+l.title+'　·　'+lessonTimeLabel(l);b.onclick=()=>{get('panel').close();paint(i+1,0)};body.append(b)})}
 else{const l=lessons[current-1];for(const [h,v] of [[lessonTimeLabel(l)+' · '+l.title,l.note],['참여 활동',l.activity],['자료와 예시',l.items.join('\n\n')]]){const label=document.createElement('h3');label.textContent=h;const p=document.createElement('p');p.textContent=v;body.append(label,p)}}
 if(kind==='notes'){
   const range=lessons[current-1].source;
   if(Array.isArray(range)&&Number.isFinite(range[0])){
     const a=document.createElement('a');
     a.href='https://www.youtube.com/watch?v='+(lessons[current-1].sourceVideo || 'fW7axMVPnQQ')+'&t='+Math.floor(range[0])+'s';
     a.target='_blank';a.rel='noopener';a.textContent='참고 영상 · 해당 구간 열기 ↗';body.append(a);
   }
 }
 get('panel').showModal();get('panel').scrollTop=0;
}
function fullscreen(){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{})}
get('prev').onclick=()=>move(-1);get('next').onclick=()=>move(1);get('stage').onclick=event=>{if(!event.target.closest('a'))move(1)};get('again').onclick=()=>paint(current,step);
get('menu').onclick=()=>openPanel('menu');get('notes').onclick=()=>openPanel('notes');get('full').onclick=fullscreen;get('close').onclick=()=>get('panel').close();
window.addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey||get('panel').open)return;
 if(e.key===' '&&['BUTTON','A'].includes(e.target.tagName))return;
 if(['ArrowRight','PageDown',' '].includes(e.key)){e.preventDefault();move(1)}
 else if(['ArrowLeft','PageUp'].includes(e.key)){e.preventDefault();move(-1)}
 else if(e.key==='Home')paint(1,0);else if(e.key==='End')paint(total,2);
 else if(e.key.toLowerCase()==='n')openPanel('notes');else if(e.key.toLowerCase()==='o')openPanel('menu');else if(e.key.toLowerCase()==='f')fullscreen();
});
window.addEventListener('hashchange',route);route();
