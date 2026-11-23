const {chromium} = require('/opt/homebrew/lib/node_modules/playwright');
const assert = require('node:assert/strict');
const site = process.argv[2] || 'http://127.0.0.1:8897';

async function walkCourse(page, path, size) {
  const advanced = path === '/advanced/';
  await page.goto(site + path + '#1');
  const {lessons, say} = await page.evaluate(() => ({lessons:window.COURSE, say:window.MAKE_SAY}));
  assert.equal(lessons.length, size);
  const scenes = [];
  for (const lesson of lessons) {
    const stages = [];
    for (let step = 0; step < 3; step++) {
      const route = path + '#' + lesson.displayNumber + '.' + (step + 1);
      assert.equal(await page.locator('#count').innerText(),
        (advanced ? '심화 ' : '') + lesson.displayNumber + '/' + size + ' · ' + (step + 1) + '/3', route);
      assert.equal(new URL(page.url()).pathname, path);
      const text = await page.locator('#drawing').innerText();
      assert.ok(text.trim().length > 3, route + ' empty');
      assert.equal(await page.locator('#headline').innerText(), lesson.headings[step].replace(/<[^>]+>/g, ''), route);
      assert.equal(await page.locator('#subtitle').innerText(), lesson.captions[step], route);
      stages.push(text);
      if (lesson.concept) assert.ok(text.includes(lesson.steps[step]), route);
      if (lesson.make) {
        assert.equal(await page.locator('[data-make-scene]').getAttribute('data-make-scene'), lesson.make, route);
        assert.equal(await page.locator('#foundation-backdrop img[src="/art/cardnews/foundation-cardnews.webp"]').count(), 1);
        if (lesson.say && step === 0) {
          assert.equal(await page.locator('.cn-composer [data-chat="user"]').textContent(), say[lesson.say], route);
        }
        if (lesson.say && step === 2) {
          assert.equal(await page.locator('.mk-say b').innerText(), '선생님이 입력한 문장');
          assert.equal(await page.locator('.mk-say span').textContent(), say[lesson.say], route);
        }
      }
      if (lesson.originalNumber === 1 && step === 1) {
        assert.equal(await page.locator('.cn-fan .cn-card').count(), 7);
        assert.equal(await page.locator('.cn-fan .cn-combined .cn-number').innerText(), '05');
      }
      if (lesson.originalNumber === 4) {
        const cards = page.locator('#drawing .cn-grid .cn-card');
        if (step === 0) {
          assert.equal(await cards.count(), 7);
          assert.deepEqual(await page.locator('.cn-issue-card .cn-topic strong').allTextContents(), ['동아리 24개', '텃밭 채소로 차린 급식']);
        } else if (step === 1) {
          assert.deepEqual(await page.locator('.cn-renumber b').allTextContents(), ['07.png','08.png']);
          assert.equal(await page.locator('.cn-split-old').isVisible(), false);
        } else {
          assert.equal(await cards.count(), 8);
          assert.equal(await page.locator('.cn-file-caption .cn-tick').count(), 8);
        }
      }
      if (lesson.make === 'memory' && step === 1) {
        const rules = page.locator('.mk-memory-doc .np-text');
        assert.match(await rules.innerText(), /글자는 크게 쓴다/);
        assert.match(await rules.innerText(), /마지막 장에 누리집 주소와 교무실 전화번호를 넣는다/);
        assert.doesNotMatch(await rules.innerText(), /교직원/);
        assert.equal(await page.locator('.mk-omitted del').innerText(), '2번 카드에서 교직원 수 빼기');
        assert.equal(await page.locator('.mk-memory-link p').innerText(), '일을 시작하기 전에 MEMORY.md를 읽는다.');
      }
      if (lesson.make === 'task' && step === 1) {
        for (const label of ['8장 이내','한 장에 한 가지','글에 있는 내용만','초안까지만','예시 화면']) assert.ok(text.includes(label));
        assert.equal(await page.locator('.mk-kit > div').count(), 5);
      }
      if (lesson.make === 'run' && step === 1) {
        assert.match(text, /AGENTS\.md 읽는 중[\s\S]*학교 소개 글\.txt 읽는 중[\s\S]*학교로고\.png 읽는 중[\s\S]*사진 5장 읽는 중/);
      }
      if (lesson.make === 'summary' && step === 1) {
        const prompts = page.locator('.mk-summary-lines li');
        assert.deepEqual(await prompts.locator('b').allTextContents(), ['2단계','3단계','4단계','4단계(고치기)','5단계']);
        assert.deepEqual(await prompts.locator('span').allTextContents(), ['guide','task','run','feedback','memory'].map(key => say[key]));
      }
      if (lesson.make === 'practice-use' && step === 1) {
        assert.equal(await page.locator('.mk-practice-input p').innerText(), '고치고 싶은 곳 두 가지를 평소 말투로 쓴다');
        assert.equal(await page.locator('.mk-practice-example').innerText(), '예: 글자를 더 크게 해 줘.');
        assert.ok(!text.includes(say.feedback));
      }
      if (lesson.make === 'practice-own' && step === 1) {
        assert.equal(await page.locator('.mk-video .bd-screen img[src$="codex-work-end.jpg"]').count(), 1);
      }
      if (lesson.displayNumber < size || step < 2) await page.keyboard.press('ArrowRight');
    }
    scenes.push(stages);
  }
  await page.locator('#next').click();
  assert.ok(await page.locator('#panel').isVisible());
  assert.equal(await page.locator('#panel-body .entry').count(), size);
  await page.keyboard.press('Escape');
  return {lessons, scenes};
}

async function verify() {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const main = await walkCourse(page, '/', 20);
    assert.equal(main.lessons.filter(l => l.make).length, 15);
    assert.deepEqual(main.lessons.filter(l => l.say).map(l => l.say), ['guide','task','run','feedback','memory']);
    assert.equal(main.lessons[8].originalNumber, 4);
    assert.equal(main.lessons[12].concept, 'single');
    assert.equal(main.lessons[14].section, '휴식');
    assert.ok(main.lessons.every(l => !l.build && !l.scene));
    let end = 0;
    for (const lesson of main.lessons) {
      const [start, next] = lesson.time.match(/\d+/g).map(Number);
      assert.equal(start, end, lesson.time);
      assert.ok(next > start);
      end = next;
    }
    assert.equal(end, 120);
    const concept = main.lessons.find(l => l.concept === 'single');
    for (const file of ['AGENTS.md', 'CLAUDE.md', 'MEMORY.md']) assert.ok(main.scenes[concept.displayNumber-1][2].includes(file));
    assert.doesNotMatch(main.scenes[concept.displayNumber-1][2], /SKILL\.md/);
    assert.match(main.scenes[5][0], /모르는 건 먼저 질문해 줘/);
    assert.doesNotMatch(main.lessons[5].captions[0], /이 폴더의 파일을 살펴보고 안내 문서를 만들어/);
    await page.goto(site + '/#concept');
    await page.locator('#count').filter({hasText:concept.displayNumber+'/20 · 1/3'}).waitFor();
    assert.equal(new URL(page.url()).hash, '#'+concept.displayNumber);
    await page.keyboard.press('n');
    assert.ok((await page.locator('#panel-body').textContent()).includes(concept.note));
    await page.keyboard.press('Escape');
    const advanced = await walkCourse(page, '/advanced/', 5);
    assert.deepEqual(advanced.lessons.map(l => l.concept || l.originalNumber), ['multi',5,7,8,9]);
    assert.ok(advanced.lessons.every(l => l.time === '자율 진행'));
    await page.goto(site + '/advanced/#3.2');
    await page.reload();
    assert.equal(await page.locator('#count').innerText(), '심화 3/5 · 2/3');
    assert.equal(await page.locator('#course-link').getAttribute('href'), '/#'+concept.displayNumber+'.3');
    await page.goto(site + '/#12.2');
    await page.locator('#count').filter({hasText:'12/20 · 2/3'}).waitFor();
    const advancedLink = page.getByRole('link', {name:'심화 알아보기',exact:true});
    assert.match(await advancedLink.getAttribute('href'), /from=12\.2/);
    await advancedLink.click();
    const returnLink = page.getByRole('link', {name:'본편으로 돌아가기',exact:true});
    await returnLink.waitFor();
    assert.equal(new URL(page.url()).pathname, '/advanced/');
    assert.equal(await returnLink.getAttribute('href'), '/#12.2');
    await returnLink.click();
    await page.waitForURL(site + '/#12.2');
    await page.keyboard.press('o');
    assert.equal(await page.locator('#panel a[download][href="/practice.zip"]').innerText(), '연습 폴더');
    assert.ok((await page.request.get(site + '/practice.zip')).ok());
    await page.keyboard.press('Escape');
    for (const [path, lessons] of [['/handout.html',main.lessons], ['/handout.html?track=advanced',advanced.lessons]]) {
      await page.goto(site + path);
      assert.equal(await page.locator('article[id^="slide-"]').count(), lessons.length);
      for (const lesson of lessons) {
        const article = page.locator('#slide-'+lesson.displayNumber);
        assert.ok((await article.textContent()).includes(lesson.note));
      }
    }
    assert.deepEqual(errors, []);
    console.log('PASS: 60 main stages, 15 advanced stages, 120 minutes, all five verbatim prompts, rules, memory, download and handouts.');
  } finally { await browser.close(); }
}
verify().catch(error => {console.error(error);process.exitCode=1;});
