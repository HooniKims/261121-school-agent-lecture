// Export the last click of each lesson from the running local preview.
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('/opt/homebrew/lib/node_modules/playwright');

const site = process.argv[2] || 'http://127.0.0.1:8897';
const advanced = new URL(site).pathname.split('/').includes('advanced');
const target = path.resolve(process.argv[3] || (advanced ? 'public/advanced/multi-agent.pdf' : 'public/school-agents-final.pdf'));
const fileLimit = 5_000_000;

async function capture(page, number) {
  await page.evaluate(async n => {
    paint(n, 2, false);
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    await document.fonts.ready;
    const stage = document.querySelector('#stage');
    await Promise.all([...stage.querySelectorAll('img')].map(img => img.decode()));
    for (const animation of stage.getAnimations({ subtree: true })) {
      if (animation.effect.getTiming().iterations === Infinity) {
        animation.pause();
        animation.currentTime = 0;
      } else {
        animation.finish();
      }
    }
    if (current !== n || step !== 2 || !document.querySelector('#count').textContent.endsWith('3/3')) {
      throw new Error('마지막 단계가 아닙니다: ' + n);
    }
  }, number);
  return page.locator('#stage').screenshot({type:'png'});
}

async function exportPdf() {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage({viewport:{width:1600,height:948},reducedMotion:'reduce'});
    await page.goto(site);
    const total = await page.evaluate(() => window.COURSE.length);
    const print = await browser.newPage();
    await print.setContent('<html lang="ko"><meta charset="utf-8"><title>AI 에이전트 이해하기</title><style>@page{size:960pt 540pt;margin:0}body{margin:0}img{display:block;width:960pt;height:540pt;break-after:page}img:last-of-type{break-after:auto}</style><body></body></html>');
    await print.evaluate(title => { document.title = title; }, await page.title());
    const frames = [];
    for (let n=1; n<=total; n++) frames.push(await capture(page, n));
    for (const quality of [0.8, 0.74, 0.68, 0.6]) {
      await print.evaluate(() => document.body.replaceChildren());
      for (const frame of frames) {
        await print.evaluate(async ({png, quality}) => {
          const source = new Image();
          source.src = 'data:image/png;base64,' + png;
          await source.decode();
          const canvas = document.createElement('canvas');
          canvas.width = source.width;
          canvas.height = source.height;
          canvas.getContext('2d').drawImage(source, 0, 0);
          const image = new Image();
          image.src = canvas.toDataURL('image/jpeg', quality);
          await image.decode();
          document.body.append(image);
        }, {png:frame.toString('base64'),quality});
      }
      const pdf = await print.pdf({preferCSSPageSize:true,printBackground:true});
      if (pdf.length <= fileLimit) {
        await fs.writeFile(target,pdf);
        console.log(total + ' pages, ' + pdf.length + ' bytes');
        return;
      }
    }
    throw new Error('5 MB 이내로 저장하지 못했습니다.');
  } finally {
    await browser.close();
  }
}
exportPdf().catch(error => {console.error(error);process.exitCode=1;});
