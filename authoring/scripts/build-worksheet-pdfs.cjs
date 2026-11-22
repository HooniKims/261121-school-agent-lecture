const { chromium } = require('/opt/homebrew/lib/node_modules/playwright');
const fs = require('node:fs/promises');
const path = require('node:path');

const publicDir = path.resolve(__dirname, '../../public');
const instruction = '글을 읽고 물음에 답하세요.';
const answerInstruction = '답은 아래 답칸에 쓰세요.';
const questions = [
  '글의 중심 내용을 쓰세요.',
  '중요한 낱말을 하나 고르세요.',
  '그 낱말을 고른 까닭을 쓰세요.',
  '글에서 근거가 되는 문장을 찾으세요.',
  '자기 생각을 한 문장으로 쓰세요.'
];

function worksheet(fonts, before) {
  return `<!doctype html>
<html lang="ko"><meta charset="utf-8"><title>읽기 활동지 · 점심시간의 벤치</title>
<style>
  ${fonts}
  @page {size: A4; margin: 15mm 18mm}
  * {box-sizing: border-box}
  body {margin: 0; color: #263d37; font: 11pt/1.55 Paperlogy, sans-serif; word-break: keep-all}
  header {display: flex; justify-content: space-between; align-items: baseline; border-bottom: 1.4pt solid #376158; padding-bottom: 3mm}
  h1 {font-size: 23pt; line-height: 1.2; font-weight: 800; margin: 0}
  .identity {font-size: 11pt}
  .guide {margin: 0}
  .instructions {margin: 4mm 0 3mm}
  .passage {background: #f2f5f3; border-left: 2pt solid #527b6f; padding: 3.5mm 5mm; margin: 0 0 3mm}
  h2 {font-size: 12pt; line-height: 1.45; margin: 0 0 1.5mm}
  .passage p, .prompt {margin: 0}
  .question {break-inside: avoid; padding-top: 3.5mm; padding-bottom: 1.5mm}
  .number {font-weight: 800; color: #27574d; margin-right: 2mm}
  .answer {margin-left: 6.5mm}
  .rule {height: 14.9mm; border-bottom: .6pt solid #b0b9b5}
</style>
<body>
<header><h1>읽기 활동지</h1><div class="identity">반 __________　 이름 __________________</div></header>
<section class="instructions"><p class="guide">${instruction}</p>${before ? `<p class="guide">${answerInstruction}</p>` : ''}</section>
<section class="passage"><h2>점심시간의 벤치</h2><p>점심을 먹고 지우와 민호는 운동장 벤치에 앉았다. 햇볕에 달아오른 나무판이 뜨거워 둘은 금세 일어났다. 나무 그늘로 옮겨 앉으니 같은 나무 벤치인데도 한결 시원했다. 지우가 말했다. “우리 학교에 벤치를 하나 더 놓는다면 어디가 좋을지 알겠어.”</p></section>
${questions.map((prompt, i) => `<section class="question"><p class="prompt"><span class="number">${i + 1}.</span>${prompt}</p><div class="answer"><div class="rule"></div><div class="rule"></div></div></section>`).join('')}
</body></html>`;
}

async function build() {
  const fontFaces = await Promise.all([[500,'Paperlogy-5Medium'],[800,'Paperlogy-8ExtraBold']].map(async ([weight,name]) => {
    const data = await fs.readFile(path.join(publicDir,'art',name+'.woff2'), 'base64');
    return `@font-face {font-family: Paperlogy; font-weight: ${weight}; src: url(data:font/woff2;base64,${data}) format('woff2')}`;
  }));
  const browser = await chromium.launch({channel: 'chrome'});
  try {
    const page = await browser.newPage();
    await page.emulateMedia({media:'print'});
    const outputDir = path.join(publicDir, 'examples');
    await fs.mkdir(outputDir, {recursive:true});
    for (const version of ['before','after']) {
      await page.setContent(worksheet(fontFaces.join('\n'), version === 'before'));
      await page.evaluate(() => document.fonts.ready);
      await page.pdf({path:path.join(outputDir, 'activity-'+version+'.pdf'), preferCSSPageSize:true, printBackground:true});
    }
  } finally {await browser.close();}
}
build().catch(e => {console.error(e);process.exitCode=1;});
