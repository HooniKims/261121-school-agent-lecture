const fs=require('fs');
const selected=process.argv[2]?.split(',').map(Number);
const manifest='authoring/frames/meta.json';
const sourceCount=require('./course-order.cjs')().filter(l=>!l.concept).length;
if(selected && (!selected.every(n=>Number.isInteger(n)&&n>=1&&n<=sourceCount) || !fs.existsSync(manifest))) {
  throw Error('An incremental capture needs a complete existing manifest and slide numbers 1 through the original course length.');
}
 const {chromium}=require('/opt/homebrew/lib/node_modules/playwright');
(async()=>{const b=await chromium.launch({channel:'chrome',headless:true});const p=await b.newPage({viewport:{width:1280,height:768},reducedMotion:'reduce'});p.on('pageerror',e=>{console.error(e);process.exitCode=1});await p.goto('http://127.0.0.1:8897/');await p.evaluate(()=>document.fonts.ready);fs.mkdirSync('authoring/frames',{recursive:true});const earlier=selected?JSON.parse(fs.readFileSync(manifest,'utf8')):[];
if(selected && earlier.length!==sourceCount*3) throw Error('The previous capture does not cover the original course.');
const measures=earlier.filter(row=>!selected.includes(row.n));
for(let n=1;n<=sourceCount;n++)if(!selected||selected.includes(n))for(let s=0;s<3;s++){await p.evaluate(([n,s])=>paint(window.COURSE.findIndex((l,i)=>(l.originalNumber||(!l.concept && i+1))===n)+1,s),[n,s]);await p.evaluate(()=>Promise.all([...document.querySelectorAll('#stage img')].map(i=>i.decode().catch(()=>{}))));await p.evaluate(()=>document.getAnimations().forEach(a=>{try{a.finish()}catch{}}));const meta=await p.evaluate(()=>{const dr=document.querySelector('#drawing'),sub=document.querySelector('#subtitle').getBoundingClientRect(),r=document.querySelector('#stage').getBoundingClientRect();return {t:document.querySelector('#headline').textContent,c:document.querySelector('#subtitle').textContent,empty:!dr.innerHTML,overflow:[...dr.querySelectorAll('*')].filter(n=>n.childNodes.length&&n.textContent.trim()&&n.children.length===0&&getComputedStyle(n).visibility!=='hidden'&&!n.closest('.np-text')).map(n=>[n.textContent,n.getBoundingClientRect()]).filter(([v,b])=>b.width&&b.height&&(b.bottom>sub.top+1||b.right>r.right+1||b.left<r.left-1)).map(([v])=>v),note:lessons[current-1].note}});measures.push({n,s,...meta});await p.locator('#stage').screenshot({path:'authoring/frames/'+String(n).padStart(2,'0')+'-'+s+'.png'});}
measures.sort((a,b)=>a.n-b.n||a.s-b.s);
fs.writeFileSync(manifest,JSON.stringify(measures));console.log(measures.filter(x=>x.empty||x.overflow.length).map(x=>[x.n,x.s,x.overflow]));await b.close()})().catch(e=>{console.error(e);process.exit(1)})
