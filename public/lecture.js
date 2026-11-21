const scenes = [
  {tab:'에이전트',title:'목표를 받고, 결과를 보고, 다음 일을 고릅니다.',nodes:['목표 받기','자료 읽기','빠진 값 발견','다음 행동 선택'],captions:['“가정에 보낼 체험학습 안내문 초안을 준비해 줘.” 교사가 산출물과 끝낼 조건을 정합니다.','에이전트가 허용된 일정표를 열어 날짜와 장소를 가져옵니다. 읽은 결과가 다음 판단의 재료입니다.','집합 시각 칸이 비었습니다. 자연스러운 문장을 쓰더라도 여기서 임의의 시각을 채우면 틀립니다.','빈칸을 표시하고 교사에게 묻습니다. 답을 받으면 초안을 고쳐 원문과 대조하고 멈춥니다.'],question:'일정표를 열 수 없는 환경이라면? 교사가 자료를 붙여 넣거나 읽기 권한을 제공해야 합니다.'},
  {tab:'멀티에이전트',title:'같은 원문을 두 역할에 건네고, 결과를 합칩니다.',nodes:['조율자','↗ 작성 담당\n↘ 대조 담당','초안 + 차이 목록','교사 승인'],captions:['조율자가 일정표, 공지 양식, 완료 조건을 두 담당에게 건넵니다.','작성 담당은 문장을 만들고 대조 담당은 원문의 필수 항목 표를 만듭니다. 서로 다른 작업 맥락을 사용합니다.','조율자가 초안과 표를 합쳐 누락을 표시합니다. 초안에 9시, 원문에 9시 30분이면 근거를 붙여 되돌려 보냅니다.','교사가 충돌을 해결하고 배포 여부를 결정합니다. 단순 요약은 한 담당으로도 충분해 인수인계 비용을 줄일 수 있습니다.'],question:'서브에이전트는 상위 에이전트가 일부 작업을 맡긴 하위 담당입니다. 누가 무엇을 넘기고 언제 멈출지 정하는 일을 오케스트레이션이라고 합니다.'},
  {tab:'프로젝트 지침',title:'매번 지킬 약속을 프로젝트에 남깁니다.',nodes:['학교 공통 규칙','Codex · AGENTS.md\nClaude Code · CLAUDE.md','새 작업에서 참조','초안에 반영'],captions:['“자료에 없는 값은 확인 필요로 표시한다.” 안내문을 쓸 때마다 적용할 약속입니다.','해당 도구가 읽는 프로젝트 위치에 지침 파일을 둡니다. 두 도구의 파일 이름과 탐색 규칙은 다릅니다.','다음 안내문에서도 공통 규칙을 참고합니다. 오늘만 바뀐 출발 시각은 이번 요청에 적습니다.','ChatGPT 앱으로 수업할 때는 같은 약속을 프로젝트 지침에 적고 일정표를 자료로 추가합니다.'],question:'지침은 행동을 안내하는 텍스트입니다. 파일 접근이나 외부 공유를 제한하려면 별도로 도구 권한도 설정해야 합니다.'},
  {tab:'스킬',title:'반복하는 검수 절차를 한 묶음으로 꺼냅니다.',nodes:['요청과 용도 대조','SKILL.md 열기','순서대로 대조','검수표 반환'],captions:['“안내문을 검수해 줘.” 스킬 이름과 설명을 보고 이 작업에 맞는 절차를 고릅니다.','안내문 검수 스킬에는 적용 시점, 필요한 원문, 비교할 항목, 반환 형식을 적어 둡니다.','날짜 → 시각 → 장소를 원문과 대조합니다. 파일을 읽는 것은 도구 사용이고, 무엇을 어떤 순서로 볼지는 스킬의 절차입니다.','검수표에 항목·원문·초안·판정을 남깁니다. 자료가 없으면 확인을 요청합니다.'],question:'다음 달 행사에도 같은 절차를 쓰려면 무엇을 남길까요? 행사 날짜는 입력 자료로 받고 대조 순서와 결과 양식을 스킬에 남깁니다.'},
  {tab:'검증과 승인',title:'문장 하나를 원문의 값으로 되돌려 확인합니다.',nodes:['원문 09:30','초안 09:00','불일치 → 수정','교사 재확인'],captions:['연습용 일정표의 집합 시각은 09:30입니다.','문장은 매끄럽지만 초안의 09:00은 원문과 다릅니다.','검수자가 해당 줄과 원문 위치를 건네면 작성자가 09:30으로 고칩니다.','재검수 결과가 일치해도 가정에 보낼 권한과 최종 결정은 교사에게 둡니다.'],question:'계속 다른 값이 나오면? 재시도 횟수를 정하고 해결하지 못한 항목을 교사에게 돌려줍니다.'}
];
const $ = id => document.getElementById(id);
const el = (tag, text, cls) => {const n=document.createElement(tag); if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
const lessons=window.LESSON || [];
let scene=0, phase=0, timer, index=0;
function stop(){clearInterval(timer);timer=null;$('play').textContent='자동 재생';$('auto').textContent='자동 재생'}
function draw(){
  const s=scenes[scene], chart=el('div',null,'graphic');
  chart.append(el('small','도해용 미니 사례  ·  '+(phase+1)+' / '+s.nodes.length),el('h3',s.title));
  const nodes=el('div',null,'nodes'+(scene===1?' split':''));
  s.nodes.forEach((name,i)=>nodes.append(el('div',name,'node'+(i===phase?' on':''))));
  chart.append(window.renderConceptGraphic ? window.renderConceptGraphic(scene,phase) : nodes,el('p',s.captions[phase]));const target=$('slide').hidden?'canvas':'minigraph';$(target).replaceChildren(chart);$('detail').textContent=s.question;
  Array.from($('tabs').children).forEach((n,i)=>n.setAttribute('aria-pressed',i===scene));
  $('step').textContent=$('advance').textContent=phase===s.nodes.length-1?'처음부터 ↺':'다음 단계 →';
}
scenes.forEach((s,i)=>{const b=el('button',s.tab);b.onclick=()=>{stop();scene=i;phase=0;draw()};$('tabs').append(b)});
$('step').onclick=()=>{stop();phase=(phase+1)%scenes[scene].nodes.length;draw()};
$('play').onclick=()=>{if(timer){stop();return}phase=0;draw();$('play').textContent=$('auto').textContent='재생 멈춤';timer=setInterval(()=>{phase++;draw();if(phase===scenes[scene].nodes.length-1)stop()},3800)};
$('advance').onclick=$('step').onclick;$('auto').onclick=$('play').onclick;
function itemCard(text){
  const card=el('div',null,'item');card.append(el('p',text));
  if(/지시문.*[①②③④]|^---\n|^자료 [A-D] /.test(text)){
    const button=el('button','복사');button.className='copy';
    button.onclick=async()=>{try{await navigator.clipboard.writeText(text);button.textContent='복사됨'}catch{const range=document.createRange();range.selectNodeContents(card.firstChild);const sel=getSelection();sel.removeAllRanges();sel.addRange(range);button.textContent='선택됨 · 직접 복사'}};
    card.append(button);
  }
  return card;
}
function topic(l){
  const t=l.title+' '+l.lead;
  if(/스킬|SKILL/i.test(t))return 3;
  if(/CLAUDE\.md|AGENTS\.md|프로젝트 지침/i.test(t))return 2;
  if(/멀티|다중|서브|조율|오케스트|인수인계|역할을 나|세 역할/.test(t))return 1;
  if(/오류|검수|검증|승인|재시도/.test(t))return 4;
  return 0;
}
let last;
lessons.forEach((l,i)=>{
  const choice=el('option',(i+1)+'. '+l.title);choice.value=i;$('jump').append(choice);
  if(l.section!==last){const a=el('a');a.href='#slide-'+(i+1);a.append(el('small',l.time.split(/[–~—-]/)[0]+'분'),el('span',l.section),el('span','↗'));$('contents').append(a);last=l.section}
});
function goto(i){if(i>=0&&i<lessons.length)location.hash='slide-'+(i+1)}
function show(){
  stop();const hash=location.hash.slice(1), match=/^slide-(\d+)$/.exec(hash);
  const panel=match&&lessons.length?'slide':hash==='concept'?'concept':'home';
  ['home','concept','slide'].forEach(k=>$(k).hidden=k!==panel);
  if(panel==='concept')draw();
  if(panel==='slide'){
    index=Math.min(lessons.length-1,Math.max(0,Number(match[1])-1));const l=lessons[index];
    $('jump').value=index;$('section').textContent=l.section+'   /   '+l.time+'분';$('title').textContent=l.title;$('lead').textContent=l.lead;
    $('items').replaceChildren(...l.items.map(itemCard));
    $('activity').textContent=l.activity;$('activity').hidden=!l.activity;$('note').textContent=l.note;$('notes').open=false;
    scene=topic(l);phase=0;
    const isConcept = !/모둠 활동|휴식|쉬는 시간|퀴즈|자료 한눈|지시문/.test(l.title) && /에이전트|역할|스킬|SKILL|CLAUDE|AGENTS|검증|승인|재시도|지침/i.test(l.title);
    $('minigraph').hidden=$('inline-controls').hidden=!isConcept;
    if(isConcept)draw();$('reading').open=!isConcept;$('backslide').href='#slide-'+(index+1);
    $('prev').disabled=index===0;$('next').textContent=index===lessons.length-1?'강의 순서로':'다음 →';
  }
  window.scrollTo(0,0);
}
$('jump').onchange=e=>goto(Number(e.target.value));$('prev').onclick=()=>goto(index-1);$('next').onclick=()=>index===lessons.length-1?location.hash='home':goto(index+1);
window.addEventListener('hashchange',show);window.addEventListener('keydown',e=>{if($('slide').hidden||e.target.matches('select,input,textarea')||e.altKey||e.metaKey||e.ctrlKey)return;if(e.key==='ArrowRight')goto(index+1);if(e.key==='ArrowLeft')goto(index-1)});show();
