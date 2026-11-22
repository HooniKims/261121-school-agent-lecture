const fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const readCourse=require('./course-order.cjs');

async function build() {
  const course=readCourse();
  if (course.some(l=>l.concept)) {
    // The combined presentation is archived. Rebuild it from its captured frames
    // once the live course has separate main and advanced routes.
    if (!readCourse('advanced')?.length) {
      execFileSync(process.execPath,['authoring/scripts/capture-course-export.cjs'],{stdio:'inherit'});
    }
    execFileSync('python3',['authoring/scripts/export-course-pptx.py',
      'authoring/pptx-templates/original-30.pptx','authoring/course-export','authoring/school-raw.pptx'],{stdio:'inherit'});
    return;
  }
  const Pptx=require('/opt/homebrew/lib/node_modules/pptxgenjs');
  const data=JSON.parse(fs.readFileSync('authoring/frames/meta.json','utf8'));
  const ppt=new Pptx();
  ppt.layout='LAYOUT_WIDE';ppt.author='ALLUSER';ppt.title='AI 에이전트 이해하기';ppt.lang='ko-KR';
  for(let n=1;n<=course.length;n++) {
    const slide=ppt.addSlide();
    const states=data.filter(x=>x.n===n);
    if(states.length!==3)throw Error('Missing stage metadata for slide '+n);
    for(const item of states) {
      const id=String(n).padStart(2,'0')+'-'+item.s;
      const gif='authoring/frames-gif/'+id+'.gif';
      slide.addImage({path:fs.existsSync(gif)?gif:'authoring/frames/'+id+'.png',x:0,y:0,w:13.333333,h:7.5,
        altText:item.t+' · '+item.c,objectName:'장면 '+(item.s+1)});
    }
    slide.addNotes(states.map(x=>(x.s+1)+'단계 · '+x.c).join('\n')+'\n\n'+states[0].note);
  }
  await ppt.writeFile({fileName:'authoring/school-raw.pptx',compression:true});
}
build().catch(e=>{console.error(e);process.exitCode=1;});
