const { chromium } = require('/opt/homebrew/lib/node_modules/playwright');
const assert = require('node:assert/strict');
const site = process.argv[2] || 'http://127.0.0.1:8897';

async function verifyCoverProps(cover) {
  // The local static server lacks byte-range requests. Seek in the downloaded film.
  const regions = [
    {name:'magnifier rim', box:[383,229,14,46], moves:true},
    {name:'reading sheet top edge', box:[365,277,58,17], moves:true},
    {name:'delivered sheet right edge', box:[769,302,35,47], moves:true},
    {name:'elbow', box:[606,285,35,37], moves:true},
    {name:'left eye', box:[455,215,14,24], moves:false},
    {name:'right eye', box:[508,228,16,25], moves:false},
    {name:'lamp', box:[654,147,96,78], moves:false},
    {name:'bookcase', box:[746,25,103,112], moves:false},
    {name:'tray', box:[650,393,184,63], moves:false},
  ];
  const {changes, simultaneousSamples} = await cover.evaluate(async (coverVideo, regions) => {
    const film = URL.createObjectURL(await (await fetch(coverVideo.currentSrc)).blob());
    const video = document.createElement('video');
    const ready = new Promise(resolve => video.addEventListener('loadeddata', resolve, {once:true}));
    video.src = film;
    await ready;
    const canvas = new OffscreenCanvas(850,567);
    const ctx = canvas.getContext('2d', {willReadFrequently:true});
    const maxChanged = regions.map(() => 0);
    let original, previous;
    let simultaneousSamples = 0;
    for (let time = .1; time < video.duration; time += .25) {
      const sought = new Promise(resolve => video.addEventListener('seeked', resolve, {once:true}));
      video.currentTime = time;
      await sought;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const crops = regions.map(region => ctx.getImageData(...region.box).data);
      if (!original) { original = previous = crops; continue; }
      const movingNow = crops.map((crop, r) => {
        const before = regions[r].moves ? previous[r] : original[r];
        let changed = 0;
        for (let p = 0; p < crop.length; p += 4) {
          if (Math.abs(crop[p] - before[p]) > 12 || Math.abs(crop[p+1] - before[p+1]) > 12 ||
              Math.abs(crop[p+2] - before[p+2]) > 12) changed++;
        }
        maxChanged[r] = Math.max(maxChanged[r], changed);
        return changed > 20;
      });
      if (regions.every((region, i) => !region.moves || movingNow[i])) simultaneousSamples++;
      previous = crops;
    }
    URL.revokeObjectURL(film);
    return {changes:maxChanged, simultaneousSamples};
  }, regions);
  regions.forEach(({name, moves}, i) => {
    if (moves) assert.ok(changes[i] > 20, 'Cover lost its ' + name + ' motion');
    else assert.equal(changes[i], 0, 'Cover drags the ' + name);
  });
  assert.ok(simultaneousSamples >= 4, 'Both arms and their props must move together across multiple frames');
}

async function verifyConceptImage(page, type, step, reduced) {
  const path = '/art/concepts/' + type + '-' + (step + 1) + (reduced ? '.webp' : '.gif');
  const result = await page.locator('#stage').evaluate(async (stage, expected) => {
    const images = [...stage.querySelectorAll('img')];
    await Promise.all(images.map(img => img.decode()));
    const illustration = images.find(img => new URL(img.currentSrc).pathname === expected);
    if (!illustration) return null;
    const {width,height} = illustration.getBoundingClientRect();
    return {
      ratio: illustration.naturalWidth / illustration.naturalHeight,
      displayed: width > 0 && height > 0 && getComputedStyle(illustration).visibility === 'visible'
    };
  }, path);
  assert.ok(result?.displayed, 'Missing visible concept illustration ' + path);
  assert.ok(Math.abs(result.ratio - 1.5) < 0.02, 'Not a 3:2 concept illustration ' + path);
  if (reduced) {
    assert.equal(await page.locator('#stage img').evaluateAll(imgs =>
      imgs.some(img => img.currentSrc.endsWith('.gif'))), false, 'Animated image is still displayed');
    return;
  }
  // Decode the GIF itself. A GIF URL can point to a static or accidentally duplicated frame.
  const stats = await page.evaluate(async url => {
    const response = await fetch(url);
    const decoder = new ImageDecoder({data: await response.arrayBuffer(), type: 'image/gif'});
    try {
      await decoder.tracks.ready;
      await decoder.completed;
      const {frameCount} = decoder.tracks.selectedTrack;
      const ctx = new OffscreenCanvas(192, 128).getContext('2d', {willReadFrequently:true});
      let first;
      let changed = 0;
      for (const index of new Set([0, Math.floor(frameCount/4), Math.floor(frameCount/2),
                                   Math.floor(frameCount*3/4), frameCount-1])) {
        const {image} = await decoder.decode({frameIndex:index});
        ctx.clearRect(0,0,192,128);
        ctx.drawImage(image,0,0,192,128);
        image.close();
        const pixels = ctx.getImageData(0,0,192,128).data;
        if (!first) first = pixels;
        else {
          let diff = 0;
          for (let i=0; i<pixels.length; i+=4) {
            if (Math.abs(first[i]-pixels[i])+Math.abs(first[i+1]-pixels[i+1])+Math.abs(first[i+2]-pixels[i+2]) > 24) diff++;
          }
          changed = Math.max(changed, diff);
        }
      }
      return {frameCount, changed};
    } finally { decoder.close(); }
  }, path);
  assert.ok(stats.frameCount > 1 && stats.changed > 10, 'No visible action in ' + path + ' ' + JSON.stringify(stats));
}

async function verifyChat(page) {
  await page.goto(site + '/#2');
  const teacher = page.locator('.cn-composer [data-chat="user"]');
  const posted = page.locator('.cn-teacher');
  const send = page.locator('.cn-send');
  const reply = page.locator('.cn-assistant [data-chat="assistant"]');
  await page.evaluate(() => {
    const times = window.cardNewsSendTiming = {};
    for (const phase of ['ready', 'end']) {
      document.addEventListener('chattyping:' + phase, event => {
        if (event.target.closest('.cn-composer')) times[phase] = performance.now();
      }, {once:true});
    }
  });
  await page.locator('#again').click();
  await page.waitForFunction(() => document.querySelector('.cn-composer [data-chat="user"].ct-typing ct-cur[data-c]'));
  assert.ok(await reply.evaluate(el => el.classList.contains('ct-wait')), 'Reply appeared while the teacher was typing');
  assert.equal(await posted.isVisible(), false, 'The prompt must type in the composer before moving to the thread');
  const caretCycle = await teacher.evaluate(el => getComputedStyle(el.querySelector('ct-caret'), '::after').animationDuration);
  assert.equal(caretCycle, '1s');
  await page.locator('.cn-enter').waitFor();
  assert.equal(await posted.isVisible(), false, 'Enter needs to precede the posted prompt');
  await page.locator('.cn-app.cn-sent').waitFor();
  const hold = await page.evaluate(() => window.cardNewsSendTiming.end - window.cardNewsSendTiming.ready);
  assert.ok(hold >= 300 && hold <= 500, 'Enter keycap duration was ' + hold + ' ms');
  assert.ok(await send.evaluate(el => el.getAnimations().some(a => a.animationName === 'cn-press')), 'Missing send press');
  await page.waitForFunction(() =>
    document.querySelector('.cn-assistant [data-chat="assistant"].ct-typing ct-on')?.textContent.includes('카드'));
  assert.ok(await teacher.evaluate(el => el.classList.contains('ct-done')), 'Reply started before the request was complete');
  await page.waitForFunction(() => !window.chatTyping.playing);
  assert.match(await posted.innerText(), /카드뉴스 문구를 써 줘\./);
  assert.equal(await teacher.isVisible(), false, 'The sent prompt should be visible only in the thread');
  const result = page.locator('.cn-chat-only.cn-replied .cn-aside');
  assert.equal(await result.count(), 1);
  assert.ok(await result.evaluate(el => el.getAnimations().some(animation => {
    const {delay, duration} = animation.effect.getTiming();
    return animation.animationName === 'cn-result-in' && delay + duration <= 300;
  })), 'Chat conclusion should follow the finished reply within 300ms');
  assert.match(await reply.innerText(), /1번 카드 · 솔빛연습학교를 소개합니다[\s\S]*3번 카드 · 아침 독서 20분/);
  await page.locator('#again').click();
  await page.locator('#next').click();
  assert.equal(await page.locator('#count').innerText(), '2/28 · 1/3');
  assert.equal(await page.locator('#frame ct-node').count(), 0);
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('#count').innerText(), '2/28 · 2/3');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(() => !window.chatTyping.playing);
  await page.locator('#again').click();
  assert.equal(await page.locator('#frame ct-node').count(), 0);
  await page.emulateMedia({reducedMotion:'no-preference'});
}

async function verify() {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' });
    await verifyChat(page);
    await page.goto(site + '/#2.2');
    await page.locator('#again').click();
    assert.equal(await page.locator('.cn-teacher-tile .cn-copy strong').innerText(), '솔빛연습학교를 소개합니다');
    assert.equal(await page.locator('.cn-empty-card').count(), 2);
    assert.match(await page.locator('.cn-composer [data-chat="user"]').textContent(), /5번 카드는 둘로 나눠 줘/);
    await page.waitForFunction(() => {
      const original = document.querySelector('.cn-composer ct-on')?.textContent;
      const echo = document.querySelector('.cn-followup-echo ct-on')?.textContent;
      return original && original === echo;
    });
    await page.goto(site + '/#2.3');
    assert.equal(await page.locator('.cn-tabs .cn-tab-active').innerText(), 'Work');
    assert.match(await page.locator('.cn-folder-pick').innerText(), /솔빛연습학교 홍보/);
    assert.equal(await page.locator('.cn-click').count(), 1);
    assert.deepEqual(await page.locator('.cn-status span').allTextContents(), [
      '학교 소개 글.txt 읽는 중…', '사진 5장 읽는 중…', '카드 만드는 중…'
    ]);
    await page.goto(site + '/#3.1');
    assert.equal(await page.locator('.cn-input-expanded [data-chat="user"]').count(), 1);
    await page.goto(site + '/#3.3');
    const reviewOrder = await page.locator('.cn-review').evaluate(scene => {
      const animations = scene.getAnimations({subtree:true});
      const previews = [...scene.querySelectorAll('.cn-review-preview')];
      return [1480, 2600, 3720, 4840, 6650].map(time => {
        animations.forEach(animation => {
          animation.pause();
          animation.currentTime = time;
        });
        return previews.filter(node => getComputedStyle(node).visibility === 'visible' &&
          Number(getComputedStyle(node).opacity) > .5).map(node => node.querySelector('.cn-number').textContent);
      });
    });
    assert.deepEqual(reviewOrder, [['01'], ['02'], ['03'], ['04'], ['05']]);
    await page.goto(site + '/#1');
    const cover = await page.locator('.foundation-cover-window video').elementHandle();
    await page.waitForFunction(video => video.currentTime > 0.3, cover);
    const start = await cover.evaluate(video => video.currentTime);
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    assert.ok(await cover.evaluate((video, t) => video.isConnected && video.loop &&
      !video.paused && video.currentTime >= t, start), 'Cover restarts between steps');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForFunction(video => video.paused, cover);
    await verifyCoverProps(cover);
    await page.keyboard.press('ArrowRight');
    assert.equal(await cover.evaluate(video => video.isConnected), false);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const decks = [{path:'/', total:28}, {path:'/advanced/', total:4}];
    const conceptRoutes = [{path:'/#7', type:'single'}, {path:'/advanced/#1', type:'multi'}];
    const chapterEffects = [];
    for (const deck of decks) {
      await page.goto(site + deck.path + '#1');
      const lessons = await page.evaluate(() => window.COURSE);
      assert.equal(lessons.length, deck.total);
      for (let n = 1; n <= lessons.length; n++) {
        const concept = lessons[n - 1].concept;
        const originalFoundation = lessons[n - 1].originalNumber <= 12;
        const effects = new Set();
        for (let step = 0; step < 3; step++) {
          await page.locator('#again').click();
          if (deck.path === '/' && n === 3 && step === 1) {
            const thumbnails = page.locator('#drawing .cn-grid-making .cn-file');
            assert.equal(await thumbnails.count(), 7);
            const timings = await thumbnails.evaluateAll(cards => cards.map(card => {
              const [reveal] = card.getAnimations();
              const {delay, duration} = reveal.effect.getTiming();
              return [delay, duration];
            }));
            assert.deepEqual(timings, Array.from({length: 7}, (_, i) => [2680 + i * 300, 400]), 'Draft thumbnails should rise one by one');
          }
          if (originalFoundation) {
            const names = await page.locator('#drawing').evaluate(root =>
              root.getAnimations({ subtree: true }).map(animation => animation.animationName)
            );
            if (lessons[n - 1].originalNumber === 4 && step === 2) {
              assert.deepEqual(names, ['cn-actor-offer'], 'All eight cards must be immediately readable while the robot moves');
              assert.equal(await page.locator('#drawing .cn-file').count(), 8);
              assert.equal(await page.locator('#drawing .cn-tick').count(), 8);
              assert.ok(await page.locator('.cn-finished .cn-aside strong').isVisible());
            } else if (lessons[n - 1].originalNumber === 2 && step === 0) {
              assert.equal(await page.locator('.cn-composer .ct-wait').count(), 1, 'The first motion is composer typing');
            } else {
              assert.ok(names.length, 'No artwork motion at ' + n + '.' + (step + 1));
            }
            names.forEach(name => effects.add(name));
          }
          if (concept) {
            await verifyConceptImage(page, concept, step, false);
          } else {
            const backgroundMoves = await page.locator('#foundation-backdrop').evaluate(host =>
              [...host.querySelectorAll('video')].some(video => video.loop && !video.paused) ||
              host.getAnimations({subtree:true}).some(a => a.effect.getTiming().iterations === Infinity)
            );
            assert.ok(backgroundMoves, 'No looping background at ' + n + '.' + (step + 1));
          }
          if (n < lessons.length || step < 2) {
            const before = await page.locator('#count').innerText();
            await page.keyboard.press('ArrowRight');
            const held = await page.locator('#count').innerText() === before;
            const skillScene = lessons[n - 1].originalNumber === 12 && step < 2;
            const original = lessons[n - 1].originalNumber;
            const cardNewsReveal = original === 3 || (original === 4 && step === 1) || (original === 6 && step === 2);
            if (skillScene || cardNewsReveal) assert.ok(held, 'First click should finish the current animation');
            if (held) {
              const conceptReveal = concept === 'single' && step < 2;
              assert.ok(skillScene || conceptReveal || cardNewsReveal || await page.locator('#frame [data-chat]').count(), 'Unexpected extra navigation step');
              if (cardNewsReveal) {
                const scene = page.locator('.cn-layout.reveal-complete');
                assert.equal(await scene.count(), 1);
                assert.equal(await scene.evaluate(el => el.getAnimations({subtree:true}).filter(a =>
                  a.playState === 'running' && Number.isFinite(a.effect.getComputedTiming().endTime)).length), 0);
                if (n === 3 && step === 2) {
                  const visiblePreviews = page.locator('.cn-review-preview:visible');
                  assert.equal(await visiblePreviews.count(), 1);
                  assert.match(await visiblePreviews.innerText(), /05[\s\S]*두 가지\?/);
                }
                if (n === 6) {
                  assert.equal(await page.locator('.cn-festival-result strong').evaluate(el => getComputedStyle(el).opacity), '1');
                }
                if (n === 4) {
                  assert.equal(await page.locator('.cn-split-old').isVisible(), false);
                  assert.equal(await page.locator('.cn-stamp').evaluate(el => getComputedStyle(el).opacity), '1');
                }
              }
              if (conceptReveal) {
                assert.equal(await page.locator('.concept-reveal.reveal-complete').count(), 1);
                const detail = page.locator(step === 0 ? '.concept-kit img' : '.concept-comparison dd b');
                assert.equal(await detail.count(), step === 0 ? 5 : 2);
                assert.ok(await detail.evaluateAll(nodes => nodes.every(node =>
                  getComputedStyle(node).opacity === '1' && !node.getAnimations().length)));
              }
              await page.keyboard.press('ArrowRight');
              assert.notEqual(await page.locator('#count').innerText(), before);
            }
          }
        }
        if (originalFoundation) chapterEffects.push([...effects].sort().join(','));
      }
    }
    assert.equal(new Set(chapterEffects).size, 12, 'Some chapters use exactly the same set of effects');
    // The individual work GIFs start only when a file or instruction reaches its owner.
    for (const [hash, expected] of [
      ['/advanced/#2.3', ['handoff','plan','review']],
      ['/advanced/#3.2', ['chief','research','plan','review']],
      ['/advanced/#3.3', ['research','plan','review','collect']],
    ]) {
      await page.goto(site + hash);
      const played = await page.evaluate(async () => {
        const drawing = document.querySelector('#drawing');
        const started = [];
        const observer = new MutationObserver(records => {
          for (const {target} of records) {
            if (target.matches('.character-sprite.is-working') && !started.includes(target.dataset.character))
              started.push(target.dataset.character);
          }
        });
        observer.observe(drawing, {subtree:true, attributes:true, attributeFilter:['class']});
        document.querySelector('#again').click();
        const actors = [...drawing.querySelectorAll('[data-duration]')];
        const lastEnd = Math.max(...actors.map(el => +el.dataset.start + +el.dataset.duration));
        await new Promise(resolve => setTimeout(resolve, lastEnd + 1750));
        observer.disconnect();
        return {started, settled: actors.every(el => !el.classList.contains('is-working'))};
      });
      assert.deepEqual(played.started, expected, hash + ' recipient/action order');
      assert.ok(played.settled, hash + ' final poses');
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const deck of decks) {
      for (let n=1; n<=deck.total; n++) {
        await page.goto(site + deck.path + '#' + n);
        const moving = await page.locator('#foundation-backdrop').evaluate(host =>
          host.getAnimations({subtree:true}).some(a => a.effect.getTiming().iterations === Infinity) ||
          [...host.querySelectorAll('video')].some(video => !video.paused));
        assert.equal(moving, false, 'Background still running in reduced motion on ' + deck.path + '#' + n);
      }
    }
    for (const path of ['/#5.3', '/advanced/#2.3', '/advanced/#3.3']) {
      await page.goto(site + path);
      const still = await page.locator('.character-sprite img').evaluateAll(async images => {
        await Promise.all(images.map(img => img.decode()));
        return images.length > 0 && images.every(img => img.currentSrc.endsWith('.webp'));
      });
      assert.ok(still, path + ' reduced-motion stills');
    }
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(site + '/#5.1');
      await page.evaluate(() => document.fonts.ready);
      const labels = page.locator('.fm-course span');
      assert.equal(await labels.count(), 4);
      const gap = await labels.evaluateAll(labels => {
        const captionTop = document.querySelector('#subtitle').getBoundingClientRect().top;
        return captionTop - Math.max(...labels.map(label => label.getBoundingClientRect().bottom));
      });
      assert.ok(gap > 0, 'Slide 5.1 caption covers the workflow labels at width ' + width);
      await page.goto(site + '/#10.1');
      const procedures = page.locator('.fl-skill-page ol li');
      assert.equal(await procedures.count(), 4);
      const proceduresFit = await procedures.evaluateAll(items => {
        const card = items[0].closest('.fl-skill-page').getBoundingClientRect();
        return items.every(item => {
          const row = item.getBoundingClientRect();
          return row.bottom <= card.bottom && row.right <= card.right;
        });
      });
      assert.ok(proceduresFit, 'Slide 10.1 overflows the procedure card at width ' + width);
      await page.goto(site + '/#10.2');
      const description = page.locator('.fl-row-hit span');
      assert.ok(await description.isVisible(), 'The meeting skill description is hidden');
      const fits = await description.evaluate(el => {
        const window = el.closest('.fl-app').getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(el);
        return [...range.getClientRects()].every(r => r.bottom <= window.bottom && r.right <= window.right);
      });
      assert.ok(fits, 'Slide 10.2 clips the selected skill description at width ' + width);
    }
    for (const [width, height] of [[1280, 720], [1920, 1080]]) {
      await page.setViewportSize({width, height});
      for (const route of ['2.3', '3.3', '4.3']) {
        await page.goto(site + '/#' + route);
        const result = await page.evaluate(async () => {
          await document.fonts.ready;
          const rect = el => el.getBoundingClientRect();
          const windowBox = rect(document.querySelector('.cn-app, .cn-explorer'));
          const stage = rect(document.querySelector('#stage'));
          const headline = rect(document.querySelector('#headline'));
          const emphasis = document.querySelector('#headline em');
          const headingBottom = Math.max(headline.bottom, emphasis ? rect(emphasis).bottom : 0);
          const caption = rect(document.querySelector('#subtitle'));
          const fit = [...document.querySelectorAll('.cn-grid .cn-copy > span')].every(text => {
            const card = rect(text.closest('.cn-card'));
            const range = document.createRange();
            range.selectNodeContents(text);
            const lines = [...range.getClientRects()].filter(line => line.width > .1);
            return lines.length > 0 && lines.length <= 2 && lines.every(line =>
              line.left >= card.left - .5 && line.right <= card.right + .5 &&
              line.top >= card.top - .5 && line.bottom <= card.bottom + .5);
          });
          const ticks = [...document.querySelectorAll('.cn-tick')].every(tick =>
            !!tick.closest('.cn-file-caption') && rect(tick).top >= rect(tick.closest('.cn-file').querySelector('.cn-card')).bottom);
          return {gaps: [windowBox.top - headingBottom, caption.top - windowBox.bottom].map(px => px * 100 / stage.height), fit, ticks};
        });
        assert.ok(result.gaps.every(gap => gap >= 2.2), width + ' px #' + route + ' has gaps ' + result.gaps);
        assert.ok(result.fit && result.ticks, width + ' px #' + route + ' has cropped card copy or a tick over the card');
      }
    }
    await page.setViewportSize({width:1280,height:720});
    await page.goto(site + '/#7.2');
    const comparisonsFit = await page.locator('.concept-comparison dd').evaluateAll(rows => rows.every(row => {
      const badge = row.querySelector('.concept-comparison-badge');
      const boundary = row.getBoundingClientRect();
      return parseFloat(getComputedStyle(badge).fontSize) >= 13.5 &&
        [...row.children].every(el => el.getBoundingClientRect().right <= boundary.right);
    }));
    assert.ok(comparisonsFit, 'Slide 7.2 comparison or badge overflows');
    await page.setViewportSize({width:390,height:844});
    for (let n = 1; n <= 7; n++) {
      for (let step = 1; step <= 3; step++) {
        await page.goto(site + '/#' + n + '.' + step);
        await page.evaluate(() => document.fonts.ready);
        const artFits = await page.evaluate(() => {
          const stage = document.querySelector('#stage').getBoundingClientRect();
          const headline = document.querySelector('#headline').getBoundingClientRect();
          const caption = document.querySelector('#subtitle').getBoundingClientRect();
          const diagram = document.querySelectorAll('#drawing :is(.cn-app, .cn-explorer, .cn-split, .cn-aside, .cn-steps, .cn-actor, .fm-runner-decision, .concept-comparison, .cn-festival-rules, .cn-festival-result)');
          const actor = document.querySelector('#drawing .cn-actor')?.getBoundingClientRect();
          if (actor) {
            const overlaps = el => {
              const text = el.getBoundingClientRect();
              return actor.top < text.bottom && actor.bottom > text.top && actor.left < text.right && actor.right > text.left;
            };
            if ([...document.querySelectorAll('#drawing :is(.cn-aside > *, .cn-steps li)')].some(overlaps)) return false;
          }
          return [...diagram].every(el => {
            const box = el.getBoundingClientRect();
            return box.top >= headline.bottom - 1 && box.bottom <= caption.top + 1 &&
              box.left >= stage.left - 1 && box.right <= stage.right + 1 && el.scrollWidth <= el.clientWidth + 1;
          });
        });
        assert.ok(artFits, 'Mobile illustration overlaps the headline or subtitle at #' + n + '.' + step);
      }
    }
    for (const path of ['/#1', '/#4.3', '/advanced/#4.3', '/#10.3']) {
      await page.goto(site + path);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
      assert.equal(await page.locator('.fa-scene').evaluate(el => el.getAnimations({ subtree: true }).length), 0);
    }
    for (const {path, type} of conceptRoutes) {
      for (let step = 0; step < 3; step++) {
        await page.goto(site + path + '.' + (step+1));
        await verifyConceptImage(page, type, step, true);
        const layout = await page.evaluate(() => {
          const stage = document.querySelector('#stage').getBoundingClientRect();
          return ['#headline','#subtitle'].map(selector => {
            const rect = document.querySelector(selector).getBoundingClientRect();
            return rect.left >= stage.left-1 && rect.right <= stage.right+1 &&
              rect.top >= stage.top-1 && rect.bottom <= stage.bottom+1;
          });
        });
        assert.ok(layout.every(Boolean), 'Mobile text overflows on ' + path + '.' + (step+1));
      }
    }
    console.log('PASS: motion across 28 core and four advanced slides, immediate card-news result, cover playback, concept GIFs, actor cue order and reduced-motion alternatives.');
  } finally {
    await browser.close();
  }
}
verify().catch(error => { console.error(error); process.exitCode = 1; });
