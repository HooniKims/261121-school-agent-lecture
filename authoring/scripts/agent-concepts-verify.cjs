const {chromium} = require('/opt/homebrew/lib/node_modules/playwright');
const assert = require('node:assert/strict');
const site = process.argv[2] || 'http://127.0.0.1:8897';
const oldExample = /안내 방송|기차표|부산행|37초|28초/;
const teamTerms = /멀티\s*에이전트|서브\s*에이전트|총괄|기획 담당|디자인 담당/;

async function walkCourse(page, path, count) {
  await page.goto(site + path + '#1');
  await page.waitForFunction(() => window.COURSE?.length);
  const lessons = await page.evaluate(() => window.COURSE);
  assert.equal(lessons.length, count);
  const scenes = [];
  for (const [i, lesson] of lessons.entries()) {
    const stages = [];
    for (let s=0; s<3; s++) {
      assert.equal(await page.locator('#count').innerText(), (path === '/advanced/' ? '심화 ' : '') + (i+1)+'/'+count+' · '+(s+1)+'/3');
      assert.equal(new URL(page.url()).pathname, path);
      const text = await page.locator('#frame').innerText();
      assert.ok(text.trim().length > 15);
      stages.push(text);
      if (lesson.originalNumber === 1) assert.equal(await page.locator('.foundation-cover-window img[src="/art/foundation-cover.webp"]').count(), 1);
      if (lesson.originalNumber >= 2 && lesson.originalNumber <= 5) {
        assert.equal(await page.locator('#foundation-backdrop img[src="/art/cardnews/foundation-cardnews.webp"]').count(), 1);
      }
      if (lesson.originalNumber === 12 && s === 0) {
        const folder = page.locator('#drawing img[src="/art/meeting-skill-folder.webp"]').first();
        assert.ok(await folder.evaluate(async img => { await img.decode(); return img.naturalWidth > 0; }));
      }
      if (lesson.originalNumber === 12 && s === 1) {
        assert.match(text, /meeting-minutes/);
        assert.match(text, /스킬/);
        assert.match(text, /회의록/);
      }
      if (lesson.originalNumber <= 6) {
        assert.doesNotMatch(text, teamTerms);
        assert.doesNotMatch(text, oldExample);
      }
      if (lesson.originalNumber === 1 && s === 1) {
        assert.equal(await page.locator('.cn-fan .cn-card').count(), 7);
        assert.equal(await page.locator('.cn-fan .cn-combined .cn-number').innerText(), '05');
      }
      if (lesson.originalNumber === 3 && s === 2) {
        assert.equal(await page.locator('.cn-review .cn-file').count(), 7);
        assert.equal(await page.locator('.cn-review-preview').count(), 5);
        assert.equal(await page.locator('.cn-review-preview:visible strong').last().innerText(), '두 가지?');
      }
      if (lesson.originalNumber === 6 && s === 2) {
        assert.match(text, /AGENTS\.md/);
        assert.deepEqual(await page.locator('.cn-festival-cards > div').allTextContents(), ['솔빛 축제', '공연 순서', '오시는 길']);
      }
      if (lesson.originalNumber === 4) {
        const cards = page.locator('#drawing .cn-grid .cn-card');
        if (s === 0) {
          assert.equal(await cards.count(), 7);
          const topics = page.locator('.cn-issue-card .cn-topic strong');
          assert.deepEqual(await topics.allTextContents(), ['동아리 24개', '텃밭 채소로 차린 급식']);
        } else if (s === 1) {
          assert.deepEqual(await page.locator('.cn-split-result .cn-card strong').allTextContents(),
            ['동아리 24개', '텃밭 채소로 차린 급식']);
          assert.equal(await page.locator('.cn-split-old').isVisible(), false);
          assert.deepEqual(await page.locator('.cn-renumber').allTextContents(), ['06.png →07.png', '07.png →08.png']);
        } else {
          assert.equal(await cards.count(), 8);
          assert.equal(await page.locator('#drawing .cn-file-caption .cn-tick').count(), 8);
        }
      }
      if (lesson.originalNumber === 15 && s === 0) assert.match(text, /# 회의록 에이전트/);
      if (lesson.originalNumber === 15 && s === 2) assert.match(text, /확인 필요/);
      if (lesson.originalNumber === 16 && s === 1) assert.match(text, /AGENTS\.md/);
      if (lesson.originalNumber === 17 || (lesson.originalNumber === 18 && s<2)) {
        const image = page.locator(lesson.originalNumber === 17 ? '#drawing .bd-screen img' : '#drawing .bd-paper img').first();
        assert.ok(await image.evaluate(i => i.decode().then(() => i.naturalWidth>600)));
      }
      if (lesson.concept) {
        assert.equal(lesson.steps.length, 3);
        assert.equal(await page.locator('#headline').innerText(), lesson.headings[s].replace(/<[^>]+>/g, ''));
        assert.equal(await page.locator('#subtitle').innerText(), lesson.captions[s]);
        assert.ok(text.includes(lesson.steps[s]), path + '#' + (i+1) + '.' + (s+1) + ' step label');
      }
      if (i < count-1 || s < 2) await page.keyboard.press('ArrowRight');
    }
    scenes.push(stages);
  }
  await page.locator('#next').click();
  assert.ok(await page.locator('#panel').isVisible());
  assert.equal(await page.locator('#panel-body .entry').count(), count);
  await page.keyboard.press('Escape');
  return {lessons, scenes};
}

async function verifyMenuAndNotes(page, number, course) {
  const lesson = course.lessons[number-1];
  await page.keyboard.press('o');
  const entries = page.locator('#panel-body .entry');
  assert.equal(await entries.count(), course.lessons.length);
  const menuItem = entries.nth(number-1);
  const menuLabel = await menuItem.innerText();
  assert.ok(menuLabel.includes(lesson.title) && menuLabel.includes(lesson.time));
  assert.doesNotMatch(menuLabel, /자율 진행\s*분/);
  await menuItem.click();
  assert.equal(new URL(page.url()).hash, '#' + number);
  await page.keyboard.press('n');
  const notes = await page.locator('#panel-body').textContent();
  assert.ok(notes.includes(lesson.note) && notes.includes(lesson.activity));
  assert.doesNotMatch(notes, /자율 진행\s*분/);
  await page.keyboard.press('Escape');
}

async function verify() {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage({viewport:{width:1280,height:768}, reducedMotion:'reduce'});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const main = await walkCourse(page, '/', 28);
    const {lessons, scenes} = main;
    assert.deepEqual(lessons.filter(l => l.concept).map(l => l.concept), ['single']);
    assert.equal(lessons[6].concept, 'single');
    assert.ok(lessons.every(l => ![7,8,9].includes(l.originalNumber)), 'Delegation and handoff belong to the advanced course');
    let end = 0;
    for (const lesson of lessons) {
      const [start, next] = lesson.time.match(/\d+/g).map(Number);
      assert.equal(start, end, lesson.time);
      assert.ok(next > start, lesson.time);
      end = next;
    }
    assert.equal(end,120);
    assert.match(scenes[0].join(' '), /에이전트/);
    assert.match(scenes[0].join(' '), /목표/);
    const opening = scenes.slice(0, 6).flat().join(' ');
    for (const term of [/솔빛연습학교/, /카드뉴스/, /학교 소개 글\.txt/, /학교로고\.png/, /8장 이내/, /한 장에 한 가지/]) assert.match(opening, term);
    assert.doesNotMatch(opening, /읽기 활동지|인쇄 미리보기/);
    const revision = scenes[3].join(' ');
    for (const term of [/5번/, /동아리/, /급식/, /글자가 작다/, /내용은 그대로/, /여덟 장/, /올릴지 정한다/]) assert.match(revision, term);
    assert.match(scenes[6].join(' '), /에이전트/);
    assert.match(scenes[6].join(' '), /목표/);
    for (const file of ['AGENTS.md', 'CLAUDE.md', 'SKILL.md']) {
      assert.ok(scenes[6][2].includes(file), 'Slide 7.3 must show ' + file);
    }
    assert.match(scenes[6][2], /다시|다음|매번/);
    assert.match(scenes[9].join(' '), /SKILL\.md/);
    assert.match(scenes[10].join(' '), /회의록/);
    assert.match(scenes[17].join(' '), /체험학습/);
    await verifyMenuAndNotes(page, 7, main);
    await page.goto(site + '/#7.3');
    await page.locator('#next').click();
    assert.equal(new URL(page.url()).hash, '#8');
    assert.equal(new URL(page.url()).pathname, '/');
    assert.equal(lessons[7].originalNumber, 10);
    await page.keyboard.press('ArrowLeft');
    assert.equal(new URL(page.url()).hash, '#7.3');
    const advanced = await walkCourse(page, '/advanced/', 4);
    assert.deepEqual(advanced.lessons.map(l => l.concept || l.originalNumber), ['multi',7,8,9]);
    assert.ok(advanced.lessons.every(l => l.time === '자율 진행'));
    assert.match(advanced.scenes[0].join(' '), /멀티/);
    assert.match(advanced.scenes[0].join(' '), /역할/);
    assert.match(advanced.scenes[0].join(' '), /인계|건네|넘/);
    assert.match(advanced.scenes[1].join(' '), /멀티|여러|나눠|나누/);
    await verifyMenuAndNotes(page, 1, advanced);
    await page.goto(site + '/advanced/#3.2');
    await page.reload();
    assert.equal(await page.locator('#count').innerText(), '심화 3/4 · 2/3');
    // The optional track must take the presenter back to the exact stage they left.
    await page.goto(site + '/#10.2');
    await page.locator('#course-link').click();
    assert.equal(new URL(page.url()).pathname, '/advanced/');
    await page.locator('#count').filter({hasText:'심화 1/4 · 1/3'}).waitFor();
    await page.keyboard.press('ArrowRight');
    await page.reload();
    await page.locator('#course-link').click();
    assert.equal(new URL(page.url()).pathname, '/');
    assert.equal(new URL(page.url()).hash, '#10.2');
    await page.locator('#count').filter({hasText:'10/28 · 2/3'}).waitFor();
    await page.keyboard.press('ArrowRight');
    assert.equal(new URL(page.url()).hash, '#10.3');

    const sourceChapter = lessons.findIndex(l => Array.isArray(l.source)) + 1;
    assert.ok(sourceChapter);
    await page.goto(site + '/#' + sourceChapter);
    await page.keyboard.press('n');
    assert.match(await page.locator('#panel-body a').getAttribute('href'), /youtube\.com/);
    await page.keyboard.press('Escape');
    await page.goto(site + '/handout.html');
    assert.equal(await page.locator('article[id^="slide-"]').count(),lessons.length);
    assert.match(await page.locator('#slide-3').textContent(), /학교 소개 글.*카드뉴스/);
    for (const n of [7,10]) {
      const article = page.locator('#slide-' + n);
      const lesson = lessons[n - 1];
      assert.equal(await article.locator('a').first().getAttribute('href'), '/#' + n);
      const text = await article.textContent();
      assert.ok(text.includes(lesson.title) && text.includes(lesson.note));
      assert.doesNotMatch(text, /자율 진행\s*분/);
    }
    assert.ok(await page.locator('a[href^="/advanced/"]').count() > 0);
    assert.match(await page.locator('#slide-4').textContent(), /동아리.*급식/);
    assert.doesNotMatch(await page.locator('#slide-4').textContent(), oldExample);
    for (const [name, example] of [['AGENTS.md', /요청을 받으면 `meeting-minutes` 스킬을 사용한다/], ['SKILL.md', /name: meeting-minutes/]]) {
      const link = page.locator('#slide-10 a[download="' + name + '"]');
      const response = await page.request.get(new URL(await link.getAttribute('href'), site).href);
      assert.ok(response.ok(), name + ' example download failed');
      assert.match(await response.text(), example);
    }
    assert.equal(await page.locator('#slide-4 a[href^="/examples/activity-"]').count(), 0);
    await page.getByRole('link', {name:'심화 강의안', exact:true}).click();
    await page.locator('#slide-1 a[href="/advanced/#1"]').waitFor();
    assert.equal(await page.locator('article[id^="slide-"]').count(), advanced.lessons.length);
    for (const [i, lesson] of advanced.lessons.entries()) {
      const article = page.locator('#slide-' + (i+1));
      assert.equal(await article.locator('a').first().getAttribute('href'), '/advanced/#' + (i+1));
      assert.ok((await article.textContent()).includes(lesson.note));
    }
    assert.deepEqual(errors,[]);
    console.log('PASS: 84 core stages in 120 minutes and 12 self-paced advanced stages, plus concept notes, meeting demonstration and teacher handouts.');
  } finally { await browser.close(); }
}
verify().catch(error => {console.error(error);process.exitCode=1;});
