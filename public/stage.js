const lessons=window.COURSE,total=lessons.length;
const titles=[
 '안내문에서 <em>무엇을 확인할까요?</em>','쓰는 눈과 <em>확인하는 눈</em>','다음 담당에게 <em>무엇을 넘길까?</em>','멀티에이전트는 <em>어떻게 협업할까?</em>',
 '도구는 AI가 <em>할 수 있는 동작</em>','프로젝트가 기억할 <em>업무 규칙</em>','반복하는 절차는 <em>스킬로</em>','우리 모둠의 <em>업무 분장표</em>',
 '잠시 <em>쉬어 갑니다</em>','34,500원, <em>어떻게 계산했나요?</em>','누가 <em>발송을 결정할까?</em>','견적서가 <em>빠졌다면?</em>',
 '안내문에 숨은 <em>오류 여섯 곳</em>','한 지시문에 <em>무엇을 적을까?</em>','다음 주엔 <em>어떤 일을 맡길까요?</em>','입력하기 전에 <em>덜어 냅니다</em>','체험학습 안내문 <em>다섯 문제</em>'
];
const captions=[
 ['날짜와 금액, 안내문에 실어도 되는 정보부터 살펴봅시다.','일정표와 견적서에서 무엇을 대조할지 한 줄씩 적으세요.','옆 모둠과 점검표를 바꿔 읽고 빠진 항목을 하나 보태세요.'],
 ['초안을 쓰는 동안 놓치기 쉬운 항목을 찾아봅시다.','정리·작성·검토 담당이 각각 다른 결과를 만듭니다.','검토 담당에게는 원문과 초안을 함께 건넵니다.'],
 ['원자료에서 사실과 출처를 먼저 정리합니다.','작성 담당은 확인된 사실을 문장으로 바꿉니다.','검토 담당은 원문과 다른 값을 표시해 돌려줍니다.'],
 ['한 에이전트가 역할을 바꿔 말할 수도 있습니다.','멀티에이전트는 별도의 담당들이 결과를 주고받습니다.','하위 담당에게 위임하고 결과를 합치는 순서를 설계합니다.'],
 ['파일 읽기로 일정표의 값을 찾습니다.','계산 도구에 식을 주고 원 단위와 올림 규칙을 확인합니다.','외부 발송처럼 영향이 큰 행동은 교사가 승인합니다.'],
 ['업무가 바뀌어도 지킬 규칙을 프로젝트에 남깁니다.','Codex는 AGENTS.md, Claude Code는 CLAUDE.md에서 지침을 읽습니다.','ChatGPT 앱에서는 같은 규칙을 프로젝트 지침에 적습니다.'],
 ['안내문 검수처럼 되풀이하는 일을 고릅니다.','SKILL.md에 언제 쓰는지와 원문 대조 순서를 적습니다.','파일 읽기는 도구, 그 도구를 써서 검사하는 순서는 스킬입니다.'],
 ['우리 모둠이 맡길 업무 하나를 고릅니다.','담당마다 받을 자료, 쓸 도구, 넘길 결과를 연결합니다.','어디에서 멈추고 누구에게 물을지 정합니다.'],
 ['10분 뒤에 이어 갑니다.','돌아오면 초안의 값 하나를 원문과 대조합니다.','검토자가 되어 다음 장을 열어 주세요.'],
 ['“확인했습니다”라는 답만으로 날짜와 비용까지 믿을 수 있을까요?','그 숫자가 나온 자료와 계산 과정을 찾아봅니다.','견적서의 금액과 초안의 금액을 나란히 놓고 계산식을 확인하세요.'],
 ['안내문 초안은 AI가 쓸 수 있습니다. 학부모에게 보낼지는 누가 결정할까요?','어떤 내용이 누구에게 가는지 교사가 확인합니다.','승인 전에는 초안 상태에서 멈춥니다.'],
 ['견적서가 빠졌다면 어느 자료가 필요한지 교사에게 묻습니다.','어느 시각이 맞는지 일정표에서 찾았으면 초안을 고쳐 다시 봅니다.','두 번 고쳐도 안 맞으면 남은 문제를 적고 교사의 답을 기다립니다.'],
 ['모둠별로 원자료와 초안을 나란히 놓습니다.','틀린 값, 빠진 조건, 드러나면 안 되는 정보를 찾습니다.','각 오류 옆에 근거와 고칠 내용을 남깁니다.'],
 ['학부모에게 보낼 안내문 한 장, 자료는 A부터 D까지라고 적습니다.','역할별 순서와 점검 기준을 붙입니다.','자료가 빠졌을 때 할 일과 발송 전에 누구에게 물을지도 적으세요.'],
 ['반복하는 학교 업무를 하나 적습니다.','자료와 결과물을 연결하고 꼭 확인할 값 하나를 고릅니다.','다른 모둠에 설계를 건네고 빠진 조건을 찾습니다.'],
 ['업무에 필요한 정보만 연습 자료로 가져옵니다.','개인 식별 정보와 민감한 메모는 입력 전에 제외합니다.','교사가 근거를 확인한 결과를 학교 절차에 따라 사용합니다.'],
 ['혼자 풀어 보고 모둠 답을 맞춰 보세요. 회신 마감은 4월 9일과 19일 중 어느 날일까요?','견적서를 표로 정리하는 일과 버스를 계약하는 일, 어느 쪽에 승인이 필요한가요?','다음 차시에는 오늘 만든 지시문을 직접 실행합니다. 모둠 활동지를 챙겨 주세요.']
];
const get=id=>document.getElementById(id);
let current=1,step=0;
function paint(n,s,write=true){
 const previous=lessons[current-1];
 current=Math.max(1,Math.min(lessons.length,n));step=Math.max(0,Math.min(2,s));
 const l=lessons[current-1];
 const foundation=l.originalNumber<=window.FOUNDATIONS.length?l.originalNumber:0;
 if(l.concept){
   get('headline').innerHTML=l.headings[step];
   get('drawing').replaceChildren(window.drawConcept(l,step));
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
   get('drawing').innerHTML='<div class="break-time"><strong>10</strong><span>분 휴식</span></div>';
   get('subtitle').textContent=l.captions[step];
 }else{
   const scene=l.scene;
   get('headline').innerHTML=scene===5&&step===0?'<em>체험학습 안내문</em>을 써 봅시다':scene<8?firstTitles[scene-1][step]:titles[scene-8];
   get('drawing').innerHTML=scene===5&&step===0?'<div class="op-pair"><img class="op-photo" src="/art/unchecked-notice.webp" alt="일정표와 초안을 펼쳐 놓은 책상"><div class="op-card"><small>모둠 실습</small><strong>현장체험학습 안내문</strong><span>일정표와 견적을 보고 학부모에게 보낼 초안 한 장 쓰기</span></div></div>':scene<8?drawOpening(scene,step):scene<16?window.drawMiddle(scene,step):window.drawEnd(scene,step);
   get('subtitle').textContent=(scene<8?firstCaptions[scene-1]:captions[scene-8])[step];
 }
 get('stage').dataset.foundation = foundation ? String(foundation) : '';
 get('stage').dataset.concept = l.concept || '';
 const backdrop=get('foundation-backdrop');
 if (l.concept) {
   if (previous.originalNumber<=window.FOUNDATIONS.length) window.renderFoundationBackdrop(backdrop,0,step);
   window.renderConceptBackdrop(backdrop,l.concept,step);
 } else if (foundation) {
   window.renderFoundationBackdrop(backdrop,foundation,step);
 } else {
   if (previous.originalNumber<=window.FOUNDATIONS.length) window.renderFoundationBackdrop(backdrop,0,step);
   window.renderAppliedBackdrop(backdrop,l.originalNumber,step);
 }
 get('headline').className='motion-title';
 get('stage').classList.toggle('build-page',!!l.build);window.buildMotion(get('drawing'));window.playCharacterCues(get('drawing'));
 const chapterLabel=l.concept?l.section+' · '+lessonTimeLabel(l):l.section;
 get('chapter').textContent=chapterLabel+'  /  '+String(current).padStart(2,'0')+' · '+total;
 get('count').textContent=current+'/'+total+' · '+(step+1)+'/3';get('fill').style.width=((current-1+(step+1)/3)/total*100)+'%';
 get('prev').disabled=current===1&&step===0;get('next').textContent=current===total&&step===2?'장 목록':step===2?'다음 장 →':'다음 →';
 if(write)history.replaceState(null,'','#'+current+(step?'.'+(step+1):''));
}
function route(){
 const m=location.hash.match(/^#(?:slide-)?(\d+)(?:\.(\d+))?$/);
 const conceptStart=lessons.findIndex(l=>l.concept==='single')+1;
 paint(m?Number(m[1]):location.hash==='#concept'?(conceptStart||3):1,m?Number(m[2]||1)-1:0);
}
function move(delta){const pos=(current-1)*3+step+delta;if(pos>=total*3){openPanel('menu');return}if(pos>=0)paint(Math.floor(pos/3)+1,pos%3)}
function openPanel(kind){
 const body=get('panel-body');body.replaceChildren();get('panel-title').textContent=kind==='menu'?'장 목록':'강사 노트 · '+current+'장';
 if(kind==='menu'){lessons.forEach((l,i)=>{const b=document.createElement('button');b.className='entry';b.setAttribute('aria-current',current===i+1);b.textContent=String(i+1).padStart(2,'0')+'　'+l.title+'　·　'+lessonTimeLabel(l);b.onclick=()=>{get('panel').close();paint(i+1,0)};body.append(b)})}
 else{const l=lessons[current-1];for(const [h,v] of [[lessonTimeLabel(l)+' · '+l.title,l.note],['참여 활동',l.activity],['자료와 예시',l.items.join('\n\n')]]){const label=document.createElement('h3');label.textContent=h;const p=document.createElement('p');p.textContent=v;body.append(label,p)}}
 if(kind==='notes'){
   const range=lessons[current-1].source;
   if(Array.isArray(range)&&Number.isFinite(range[0])){
     const a=document.createElement('a');
     a.href='https://www.youtube.com/watch?v=fW7axMVPnQQ&t='+Math.floor(range[0])+'s';
     a.target='_blank';a.rel='noopener';a.textContent='참고 영상 · 해당 구간 열기 ↗';body.append(a);
   }
 }
 get('panel').showModal();get('panel').scrollTop=0;
}
function fullscreen(){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{})}
get('prev').onclick=()=>move(-1);get('next').onclick=()=>move(1);get('stage').onclick=()=>move(1);get('again').onclick=()=>paint(current,step);
get('menu').onclick=()=>openPanel('menu');get('notes').onclick=()=>openPanel('notes');get('full').onclick=fullscreen;get('close').onclick=()=>get('panel').close();
window.addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey||get('panel').open)return;
 if(e.key===' '&&e.target.tagName==='BUTTON')return;
 if(['ArrowRight','PageDown',' '].includes(e.key)){e.preventDefault();move(1)}
 else if(['ArrowLeft','PageUp'].includes(e.key)){e.preventDefault();move(-1)}
 else if(e.key==='Home')paint(1,0);else if(e.key==='End')paint(total,2);
 else if(e.key.toLowerCase()==='n')openPanel('notes');else if(e.key.toLowerCase()==='o')openPanel('menu');else if(e.key.toLowerCase()==='f')fullscreen();
});
window.addEventListener('hashchange',route);route();
