// Capture the web layout for newly inserted lessons and the pagination of preserved slides.
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('/opt/homebrew/lib/node_modules/playwright');

const site = process.env.SCHOOL_SLIDE_SITE || 'http://127.0.0.1:8897';
const out = path.resolve(process.argv[2] || 'authoring/course-export');
const selected=process.argv[3] ? new Set(process.argv[3].split(',').map(Number)) : null;

async function capture() {
  fs.mkdirSync(out, {recursive:true});
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage({viewport:{width:1280,height:768}, reducedMotion:'reduce'});
    await page.goto(site + '/');
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({content:'*,*::before,*::after{transition:none!important}'});
    const lessons = await page.evaluate(() => window.COURSE.map(l => ({title:l.title, originalNumber:l.originalNumber, concept:l.concept, note:l.note})));
    if (out === path.resolve('authoring/course-export') && await page.evaluate(() => Boolean(window.ADVANCED_COURSE?.length))) {
      throw Error('본편과 심화가 분리되어 있습니다. 이 폴더의 캡처는 보관본 PowerPoint 재현에 사용합니다. 새 캡처에는 별도 출력 폴더를 지정하세요.');
    }
    if (!lessons.some(l=>l.concept)) throw Error('The site has no inserted concept lessons.');
    const manifest=path.join(out,'deck.json');
    const old=selected&&fs.existsSync(manifest)?JSON.parse(fs.readFileSync(manifest,'utf8')):[];
    const deck = [];
    let legacy = 0;
    for (const [index, lesson] of lessons.entries()) {
      const slide = index+1;
      const entry = {...lesson,slide,source:lesson.concept ? null : (lesson.originalNumber || ++legacy), states:[]};
      if(selected && !selected.has(slide)) {
        deck.push(old.find(l=>l.slide===slide && l.title===lesson.title) || entry);
        continue;
      }
      for (let s=0;s<3;s++) {
        const id = String(slide).padStart(2,'0')+'-'+s;
        await page.evaluate(([n,s])=>paint(n,s,false),[slide,s]);
        await page.evaluate(async () => {
          await Promise.all([...document.querySelectorAll('#stage img')].map(img => img.decode().catch(()=>{})));
          for (const a of document.getAnimations()) {
            if(a.effect.getTiming().iterations!==Infinity) a.finish();
            else {a.pause();a.currentTime=0;}
          }
        });
        const data = await page.evaluate(({slide,s,concept}) => {
          const stage = document.querySelector('#stage');
          const rect = stage.getBoundingClientRect();
          const relative = r => ({x:r.x-rect.x,y:r.y-rect.y,width:r.width,height:r.height});
          const title = document.querySelector('#headline').textContent;
          const caption = document.querySelector('#subtitle').textContent;
          if (rect.width!==1280||rect.height!==720) throw Error('Expected a 1280×720 stage');
          const data = {title,caption};
          if (concept) {
            const img = [...stage.querySelectorAll('img')].find(img=>(img.currentSrc || img.src).includes('/art/concepts/'));
            if (!img || !img.naturalWidth) throw Error('New concept illustration missing on '+slide+'.'+(s+1));
            img.dataset.pptArt = '';
            const box = relative(img.getBoundingClientRect());
            const style = getComputedStyle(img);
            const nw=img.naturalWidth, nh=img.naturalHeight;
            const scale = style.objectFit==='cover' ? Math.max(box.width/nw,box.height/nh) : Math.min(box.width/nw,box.height/nh);
            if(style.objectFit==='fill' && Math.abs(box.width/box.height - nw/nh)>.01) throw Error('Illustration is distorted in the source layout');
            const ratio = (v,space) => v.endsWith('%') ? space*parseFloat(v)/100 : parseFloat(v)||0;
            const [x,y] = style.objectPosition.split(' ');
            const w=nw*scale, h=nh*scale;
            data.artRect={x:box.x+ratio(x,box.width-w),y:box.y+ratio(y,box.height-h),width:w,height:h};
          } else {
            const label=document.querySelector('#chapter');
            const text=label.firstChild;
            const value=text.textContent;
            const match=/\d+\s*·\s*\d+$/.exec(value);
            if (!match) throw Error('Page number missing from '+value);
            const range=document.createRange();
            range.setStart(text,match.index);range.setEnd(text,value.length);
            const r=relative(range.getBoundingClientRect());
            const pad=8;
            data.counter={x:Math.floor(r.x)-pad,y:Math.floor(r.y)-pad,width:Math.ceil(r.width)+2*pad+2,height:Math.ceil(r.height)+2*pad+2};
            const bar=relative(document.querySelector('.track').getBoundingClientRect());
            data.bar={x:0,y:Math.floor(bar.y)-1,width:1280,height:720-Math.floor(bar.y)+1};
          }
          return data;
        },{slide,s,concept:lesson.concept});
        const stage=page.locator('#stage');
        if (!lesson.concept) {
          const offset=await stage.boundingBox();
          for (const key of ['counter','bar']) {
            const r=data[key];
            await page.screenshot({path:path.join(out,id+'-'+key+'.png'),clip:{...r,x:r.x+offset.x,y:r.y+offset.y}});
          }
        } else {
          const img=page.locator('[data-ppt-art]');
          await img.evaluate(el=>{el.style.visibility='hidden';});
          await stage.screenshot({path:path.join(out,id+'-base.png')});
          // Solid black and white probes capture the original feather, any overlapping text
          // and clips. The resulting alpha matte sits over the unmodified animated GIF.
          for (const colour of ['black','white']) {
            await img.evaluate(async (el,color)=>{
              const w=el.naturalWidth,h=el.naturalHeight;
              const picture=el.closest('picture');
              if (picture) picture.querySelectorAll('source').forEach(source=>source.remove());
              el.removeAttribute('srcset');
              const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
              const ctx=canvas.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,w,h);
              el.src=canvas.toDataURL();await el.decode();el.style.visibility='visible';
            },colour);
            await stage.screenshot({path:path.join(out,id+'-'+colour+'.png')});
          }
          data.art='public/art/concepts/'+lesson.concept+'-'+(s+1)+'.gif';
          if(!fs.existsSync(data.art)) throw Error('Missing '+data.art);
        }
        entry.states.push({id,...data});
      }
      deck.push(entry);
    }
    fs.writeFileSync(path.join(out,'deck.json'),JSON.stringify(deck,null,2)+'\n');
    console.log('Captured '+deck.length+' slides and '+deck.reduce((n,l)=>n+l.states.length,0)+' click states.');
  } finally {await browser.close();}
}
capture().catch(e=>{console.error(e);process.exitCode=1;});
