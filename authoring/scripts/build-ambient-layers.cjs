// Capture readable text at presentation size and looping artwork as a separate smaller image.
const { chromium } = require('/opt/homebrew/lib/node_modules/playwright');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const os = require('node:os');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '../..');
const out = path.resolve(process.argv[2] || path.join(root, 'authoring/frames-layers'));
const selected = process.argv[3] ? process.argv[3].split(',').map(Number) : null;
const activeScenes = new Set([1]);
const site = process.env.SCHOOL_SLIDE_SITE || 'http://127.0.0.1:8897';
const full = { x: 0, y: 0, width: 1280, height: 720, scale: 1 };
const preview = { ...full, scale: 0.5 };
const frames = 64;
const cache = new Map();

function backdropSelector() {
  return '#foundation-backdrop, #applied-backdrop';
}

async function capture(client, clip) {
  const shot = await client.send('Page.captureScreenshot', { format:'png', clip, captureBeyondViewport:false });
  return Buffer.from(shot.data, 'base64');
}

async function setTime(page, fraction) {
  await page.evaluate(value => {
    for (const anim of window.ambientAnimations) {
      const t = anim.effect.getTiming();
      const count = String(t.direction).startsWith('alternate') ? 2 : 1;
      const delay = Number(t.delay) || 0;
      anim.currentTime = delay + t.duration * count * value;
    }
  }, fraction);
}

async function captureStage(page, client, n, step, temp) {
  const id = String(n).padStart(2,'0') + '-' + step;
  await page.emulateMedia({ reducedMotion:'reduce' });
  await page.evaluate(([n,s]) => {
    document.documentElement.removeAttribute('data-capture');
    const index=window.COURSE.findIndex((l,i)=>(l.originalNumber||(!l.concept && i+1))===n);
    paint(index+1,s);
  }, [n,step]);
  await page.evaluate(() => Promise.all([...document.querySelectorAll('#stage img')].map(im=>im.decode())));
  await page.emulateMedia({ reducedMotion:'no-preference' });
  const period = await page.evaluate(selector => {
    const hostSelector = selector;
    window.ambientAnimations = [];
    for (const anim of document.getAnimations()) {
      const timing = anim.effect.getTiming();
      if (timing.iterations === Infinity && anim.effect.target?.closest(hostSelector)) {
        anim.pause();
        anim.currentTime = timing.delay;
        window.ambientAnimations.push(anim);
      } else if (timing.iterations !== Infinity) {
        anim.finish();
      } else {
        anim.pause();
      }
    }
    return Math.max(0, ...window.ambientAnimations.map(anim => {
      const t = anim.effect.getTiming();
      return t.duration * (String(t.direction).startsWith('alternate') ? 2 : 1);
    }));
  }, backdropSelector());
  if (!period) throw Error(id + ': no repeating backdrop animation');

  await page.evaluate(() => { document.documentElement.dataset.capture = 'foreground'; });
  await client.send('Emulation.setDefaultBackgroundColorOverride', { color:{r:0,g:0,b:0,a:0} });
  fs.writeFileSync(path.join(out, id + '.png'), await capture(client,full));
  await client.send('Emulation.setDefaultBackgroundColorOverride', {});
  await page.evaluate(() => { document.documentElement.dataset.capture = 'background'; });
  const marks = [];
  for (const i of [0, 0.25, 0.5, 0.75]) {
    await setTime(page,i);
    marks.push(await capture(client,preview));
  }
  if (marks.every(png=>png.equals(marks[0]))) throw Error(id + ': background pixels are constant');
  const hash = crypto.createHash('sha256').update(String(period));
  marks.forEach(png => hash.update(png));
  const key = hash.digest('hex').slice(0,24);
  if (cache.has(key)) return cache.get(key);
  const bg = 'bg-' + key + '.gif';
  const dir = path.join(temp,key);
  fs.mkdirSync(dir);
  for (let i=0; i<frames; i++) {
    let image;
    if (i % (frames/4) === 0) image = marks[i / (frames/4)];
    else { await setTime(page,i/frames); image = await capture(client,preview); }
    fs.writeFileSync(path.join(dir,String(i).padStart(3,'0')+'.png'),image);
  }
  const rate = (frames*1000/period).toFixed(6);
  execFileSync('ffmpeg',['-loglevel','error','-y','-framerate',rate,'-i',path.join(dir,'%03d.png'),
    '-filter_complex','[0:v]split[a][b];[b]palettegen=max_colors=160:stats_mode=full[p];[a][p]paletteuse=dither=none:diff_mode=rectangle',
    '-loop','0',path.join(out,bg)]);
  fs.rmSync(dir,{recursive:true});
  cache.set(key,bg);
  return bg;
}

(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'school-ambient-'));
  const b=await chromium.launch({channel:'chrome'});
  try {
    const p=await b.newPage({viewport:{width:1280,height:900},deviceScaleFactor:1,reducedMotion:'reduce'});
    await p.goto(site+'/');
    await p.evaluate(()=>document.fonts.ready);
    const selector=backdropSelector();
    await p.addStyleTag({content:`
      #present {align-items:flex-start!important;justify-content:flex-start!important}
      #stage {width:1280px!important;height:720px!important}
      html[data-capture="foreground"], html[data-capture="foreground"] body,
      html[data-capture="foreground"] #present, html[data-capture="foreground"] #stage {background:transparent!important}
      html[data-capture="foreground"] :is(${selector}) {visibility:hidden!important}
      html[data-capture="background"] #stage > :not(${selector}) {visibility:hidden!important}
    `});
    const c=await p.context().newCDPSession(p);
    const previous=path.join(out,'layers.json');
    const manifest=selected && fs.existsSync(previous) ? JSON.parse(fs.readFileSync(previous,'utf8')) : {};
    const count=await p.evaluate(()=>window.COURSE.filter(l=>!l.concept).length);
    for(let n=1;n<=count;n++) {
      if ((selected&&!selected.includes(n))||activeScenes.has(n)) continue;
      for(let s=0;s<3;s++) {
        const id=String(n).padStart(2,'0')+'-'+s;
        manifest[id]=await captureStage(p,c,n,s,temp);
        console.log(id,manifest[id]);
      }
    }
    fs.writeFileSync(path.join(out,'layers.json'),JSON.stringify(manifest,null,2)+'\n');
  } finally { await b.close(); fs.rmSync(temp,{recursive:true,force:true}); }
})().catch(e=>{console.error(e);process.exitCode=1});
