const fs=require('fs'),vm=require('vm');const context=vm.createContext({window:{}});for(const name of ['lesson','foundations','build','concept-lessons','course'])vm.runInContext(fs.readFileSync('public/'+name+'.js','utf8'),context);
const lessons=context.window.COURSE;const p='강사용_진행안.md';const old=fs.readFileSync(p,'utf8');const start=old.indexOf('## 부록 A.');if(start===-1)throw Error('appendices missing');let appendix=old.slice(start).split('## 부록 F.')[0].replace(/슬라이드 (\d+)/g,(m,n)=>({5:'14장',7:'16장',8:'17장',12:'도구 분류 추가 활동',20:'21장',21:'22장',22:'23장',24:'24장'}[n]||m)).replaceAll('모둠 활동 3','오류 찾기').replaceAll('모둠 활동 2, 4','학교 업무 설계');
const timeLabel=l=>l.concept?l.time:l.time+'분';
const out=['# AI 에이전트 이해하기 · 강사용 진행안','','첫 25분은 활동지 한 장으로 진행합니다. 교사가 미리보기를 보고 활동지를 직접 고칠 때와 에이전트에게 수정을 맡길 때를 비교해 보세요. 7~8장은 에이전트와 멀티에이전트가 일하는 방식을 그림으로 설명합니다. 두 장의 진행 시간은 발표자가 정합니다. 9장부터는 여러 담당자가 파일을 주고받는 모습을 살펴봅니다. 15~20장에서는 Codex로 회의록 에이전트를 만듭니다. 10분 쉬고 나면 45분 동안 모둠별로 학교 업무를 하나씩 맡겨 봅니다.','', '발표 화면에서 방향키로 단계를 넘기고 N으로 현재 장의 강사 노트를 엽니다. 원본 영상 구간은 개념을 다시 찾아볼 수 있는 위치입니다. 모둠 실습에는 부록의 가상 자료를 사용합니다.','','## 강의 순서','','| 장 | 시간 | 주제 |','|---|---|---|',...lessons.map((l,i)=>'| '+(i+1)+' | '+timeLabel(l)+' | '+l.title+' |'),''];
for(const [i,l] of lessons.entries()){
out.push('## '+(i+1)+'장 · '+l.title,'',l.section+' · '+timeLabel(l),'',l.lead,'',l.note,'','### 발문과 활동','',l.activity,'','### 참고할 자료','',...l.items.map(x=>'- '+x),'');
if(l.source?.length)out.push('[참고 영상 해당 구간](https://www.youtube.com/watch?v=fW7axMVPnQQ&t='+l.source[0]+'s)','');
}
fs.writeFileSync(p,out.join('\n')+'\n'+appendix);
