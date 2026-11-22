const fs = require('node:fs');
const {chromium} = require('/opt/homebrew/lib/node_modules/playwright');
const readCourse = require('./course-order.cjs');

const selected = process.argv[2]?.split(',').map(Number);
const manifest = 'authoring/frames/meta.json';
const site = process.env.SCHOOL_SLIDE_SITE || 'http://127.0.0.1:8897';
const sources = [];
for (const [course, route] of [[readCourse(), '/'], [readCourse('advanced') || [], '/advanced/']]) {
  for (const [i, lesson] of course.entries()) {
    if (!lesson.concept) sources.push({n:lesson.originalNumber || i + 1, slide:i + 1, route});
  }
}
if (selected && (!selected.every(n => sources.some(source => source.n === n)) || !fs.existsSync(manifest))) {
  throw Error('An incremental capture needs an existing manifest and valid original slide numbers.');
}

async function capture() {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage({viewport:{width:1280,height:768}, reducedMotion:'reduce'});
    page.on('pageerror', e => {console.error(e); process.exitCode = 1;});
    fs.mkdirSync('authoring/frames', {recursive:true});
    const earlier = selected ? JSON.parse(fs.readFileSync(manifest,'utf8')) : [];
    if (selected && earlier.length !== sources.length * 3) throw Error('The previous capture does not cover the original course.');
    const measures = earlier.filter(row => !selected.includes(row.n));
    let route;
    for (const source of sources) {
      const {n, slide} = source;
      if (selected && !selected.includes(n)) continue;
      if (route !== source.route) {
        route = source.route;
        await page.goto(site + route);
        await page.evaluate(() => document.fonts.ready);
      }
      for (let s = 0; s < 3; s++) {
        await page.evaluate(([slide,s]) => paint(slide,s), [slide,s]);
        await page.evaluate(async () => {
          await Promise.all([...document.querySelectorAll('#stage img')].map(image => image.decode().catch(() => {})));
          document.getAnimations().forEach(a => {if (a.effect.getTiming().iterations !== Infinity) a.finish();});
        });
        const meta = await page.evaluate(() => {
          const drawing = document.querySelector('#drawing');
          const subtitle = document.querySelector('#subtitle').getBoundingClientRect();
          const stage = document.querySelector('#stage').getBoundingClientRect();
          const overflow = [...drawing.querySelectorAll('*')]
            .filter(el => !el.children.length && el.textContent.trim() && getComputedStyle(el).visibility !== 'hidden' && !el.closest('.np-text'))
            .filter(el => {
              const b = el.getBoundingClientRect();
              return b.width && b.height && (b.bottom > subtitle.top+1 || b.right > stage.right+1 || b.left < stage.left-1);
            })
            .map(el => el.textContent);
          return {t:document.querySelector('#headline').textContent, c:document.querySelector('#subtitle').textContent,
                  empty:!drawing.innerHTML, overflow, note:lessons[current-1].note};
        });
        measures.push({n,s,...meta});
        await page.locator('#stage').screenshot({path:'authoring/frames/'+String(n).padStart(2,'0')+'-'+s+'.png'});
      }
    }
    measures.sort((a,b) => a.n-b.n || a.s-b.s);
    fs.writeFileSync(manifest, JSON.stringify(measures));
    console.log(measures.filter(x => x.empty || x.overflow.length).map(x => [x.n,x.s,x.overflow]));
  } finally {
    await browser.close();
  }
}
capture().catch(e => {console.error(e); process.exitCode = 1;});
