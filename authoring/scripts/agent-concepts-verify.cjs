const {chromium} = require('/opt/homebrew/lib/node_modules/playwright');
const assert = require('node:assert/strict');
const site = process.argv[2] || 'http://127.0.0.1:8897';
const insertedConcepts = ['single', 'multi'];
const oldExample = /안내 방송|기차표|부산행|37초|28초/;
const teamTerms = /멀티\s*에이전트|서브\s*에이전트|총괄|기획 담당|디자인 담당/;

async function verify() {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage({viewport:{width:1280,height:768}, reducedMotion:'reduce'});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(site + '/#1');
    await page.waitForFunction(() => window.COURSE?.length);
    const lessons = await page.evaluate(() => window.COURSE);
    assert.equal(lessons.length, 32);
    assert.deepEqual(lessons.slice(6,8).map(l => l.concept), insertedConcepts);
    assert.equal(lessons.filter(l => l.concept).length, 2);
    let end = 0;
    for (const lesson of lessons) {
      if (lesson.concept) {
        assert.equal(lesson.time, '자율 진행');
        assert.equal(lesson.steps.length, 3);
        continue;
      }
      const [start, next] = lesson.time.match(/\d+/g).map(Number);
      assert.equal(start, end, lesson.time);
      assert.ok(next > start, lesson.time);
      end = next;
    }
    assert.equal(end,120);
    assert.match(lessons[8].time,/^25/);
    const scenes = [];
    for (let n=1; n<=lessons.length; n++) {
      const stages = [];
      for (let s=0; s<3; s++) {
        assert.equal(await page.locator('#count').innerText(), n+'/'+lessons.length+' · '+(s+1)+'/3');
        const text = await page.locator('#frame').innerText();
        assert.ok(text.trim().length > 15);
        stages.push(text);
        if (n === 1) assert.equal(await page.locator('.foundation-cover-window img[src="/art/foundation-cover.webp"]').count(), 1);
        if (n === 2) assert.equal(await page.locator('#foundation-backdrop img[src="/art/foundation-worksheet.webp"]').count(), 1);
        if (n<=6) {
          assert.doesNotMatch(text, teamTerms);
          assert.doesNotMatch(text, oldExample);
        }
        if (n === 4 && s === 1) {
          assert.ok(await page.locator('.fm-eraser img').evaluate(async img => { await img.decode(); return img.naturalWidth > 0; }));
          assert.equal(await page.locator('.fm-edit-blank').count(), 2);
          assert.equal(await page.locator('.fm-erase-line').evaluate(el => el.getBoundingClientRect().height), 0);
        }
        if (n === 17 && s === 0) assert.match(text, /# 회의록 에이전트/);
        if (n === 17 && s === 2) assert.match(text, /확인 필요/);
        if (n === 18 && s === 1) assert.match(text, /AGENTS\.md/);
        if (n === 19 || (n === 20 && s<2)) {
          const image = page.locator(n === 19 ? '#drawing .bd-screen img' : '#drawing .bd-paper img').first();
          assert.ok(await image.evaluate(i => i.decode().then(() => i.naturalWidth>600)));
        }
        const lesson = lessons[n - 1];
        if (lesson.concept) {
          const headline = lesson.headings[s].replace(/<[^>]+>/g, '');
          assert.equal(await page.locator('#headline').innerText(), headline);
          assert.equal(await page.locator('#subtitle').innerText(), lesson.captions[s]);
          assert.ok(text.includes(lesson.steps[s]), n + '.' + (s + 1) + ' step label');
        }
        if (n < lessons.length || s < 2) await page.keyboard.press('ArrowRight');
      }
      scenes.push(stages);
    }
    assert.match(scenes[0].join(' '), /에이전트/);
    assert.match(scenes[0].join(' '), /목표/);
    assert.match(scenes.slice(0,3).flat().join(' '), /활동지/);
    const worksheet = scenes[3].join(' ');
    for (const term of [/5번|다섯째|다섯 번째/, /두 쪽|둘째|두 번째|2\s*쪽|2\s*\/\s*2/, /한 쪽|한 장|1\s*쪽|1\s*\/\s*1/, /11\s*(?:pt|포인트)/i, /빈칸|답을\s*쓸/]) assert.match(worksheet,term);
    assert.match(scenes[6].join(' '), /에이전트/);
    assert.match(scenes[6].join(' '), /목표/);
    assert.match(scenes[6].join(' '), /결과/);
    assert.match(scenes[7].join(' '), /멀티/);
    assert.match(scenes[7].join(' '), /역할/);
    assert.match(scenes[7].join(' '), /인계|건네|넘/);
    assert.match(scenes[8].join(' '), /멀티|여러|나눠|나누/);
    assert.match(scenes[14].join(' '), /회의록/);
    assert.match(scenes[21].join(' '), /체험학습/);
    for (const n of [7,8]) {
      const lesson = lessons[n - 1];
      await page.keyboard.press('o');
      const menuItem = page.locator('#panel-body .entry').nth(n - 1);
      assert.equal(await page.locator('#panel-body .entry').count(), lessons.length);
      const menuLabel = await menuItem.innerText();
      assert.ok(menuLabel.includes(lesson.title));
      assert.ok(menuLabel.includes(lesson.time));
      assert.doesNotMatch(menuLabel, /자율 진행\s*분/);
      await menuItem.click();
      assert.equal(new URL(page.url()).hash, '#' + n);
      await page.keyboard.press('n');
      const notes = await page.locator('#panel-body').textContent();
      assert.ok(notes.includes(lesson.note));
      assert.ok(notes.includes(lesson.activity));
      assert.doesNotMatch(notes, /자율 진행\s*분/);
      await page.keyboard.press('Escape');
    }
    await page.keyboard.press('ArrowLeft');
    assert.equal(new URL(page.url()).hash, '#7.3');
    await page.locator('#next').click();
    assert.equal(new URL(page.url()).hash, '#8');
    const sourceChapter = lessons.findIndex(l => Array.isArray(l.source)) + 1;
    assert.ok(sourceChapter);
    await page.goto(site + '/#' + sourceChapter);
    await page.keyboard.press('n');
    assert.match(await page.locator('#panel-body a').getAttribute('href'), /youtube\.com/);
    await page.keyboard.press('Escape');
    await page.goto(site + '/handout.html');
    assert.equal(await page.locator('article').count(),lessons.length);
    assert.match(await page.locator('#slide-3').textContent(), /활동지/);
    for (const n of [7,8]) {
      const article = page.locator('#slide-' + n);
      const lesson = lessons[n - 1];
      assert.equal(await article.locator('a').first().getAttribute('href'), '/#' + n);
      const text = await article.textContent();
      assert.ok(text.includes(lesson.title) && text.includes(lesson.note));
      assert.doesNotMatch(text, /자율 진행\s*분/);
    }
    const notes = await page.locator('#slide-4').textContent();
    assert.match(notes, /활동지/);
    assert.doesNotMatch(notes, oldExample);
    for (const version of ['before','after']) {
      const path = '/examples/activity-' + version + '.pdf';
      assert.equal(await page.locator('#slide-4 a[href="' + path + '"]').count(),1);
      const response = await page.request.get(site + path);
      assert.ok(response.ok());
      assert.equal((await response.body()).subarray(0,5).toString(),'%PDF-');
    }
    assert.deepEqual(errors,[]);
    console.log('PASS: 32 slides and 96 stages, including two self-paced concept chapters. The 120-minute baseline, original demos, overview, notes and handout links are intact.');
  } finally { await browser.close(); }
}
verify().catch(error => {console.error(error);process.exitCode=1;});
