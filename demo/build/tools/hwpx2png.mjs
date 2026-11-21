// node hwpx2png.mjs input.hwpx out.png  : rhwp WASM으로 1쪽 SVG를 만들고 Chrome으로 PNG 저장
import fs from "node:fs"; import {createRequire} from "node:module";
const require=createRequire(import.meta.url);
const vend="/Users/hoonikim/.claude/skills/hwpx/scripts/vendor/rhwp/rhwp.js";
const [inp,out]=process.argv.slice(2);
const {chromium}=require('/opt/homebrew/lib/node_modules/playwright');
const b=await chromium.launch({channel:'chrome',headless:true});const p=await b.newPage();
const ctx=await b.newContext();const page=await ctx.newPage();
// 브라우저 안에서 WASM 을 돌려 실제 글자 폭(canvas measureText)을 쓰게 한다.
await page.route('**/*',r=>{const u=new URL(r.request().url());const f={'/rhwp.js':vend,'/rhwp_bg.wasm':vend.replace('rhwp.js','rhwp_bg.wasm'),'/doc.hwpx':inp}[u.pathname];if(f)return r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.wasm')?'application/wasm':f.endsWith('.js')?'text/javascript':'application/octet-stream'});return r.fulfill({body:'<html><body style="margin:0;background:#fff"></body></html>',contentType:'text/html'})});
await page.goto('http://local/');
const svg=await page.evaluate(async()=>{const c=document.createElement('canvas').getContext('2d');globalThis.measureTextWidth=(font,text)=>{c.font=font;return c.measureText(text).width};
const m=await import('/rhwp.js');await m.default('/rhwp_bg.wasm');const buf=new Uint8Array(await (await fetch('/doc.hwpx')).arrayBuffer());const d=new m.HwpDocument(buf);return {n:d.pageCount(),svg:d.renderPageSvg(0)}});
console.log('pages',svg.n,'images',(svg.svg.match(/<image/g)||[]).length);if(process.env.SVG)fs.writeFileSync(process.env.SVG,svg.svg);
// svg 를 block 으로 두고 요소만 캡처해야 아래쪽에 잔상이 생기지 않는다.
const scale=Number(process.env.SCALE||2);
const p2=await ctx.browser().newPage({deviceScaleFactor:scale});
await p2.setContent('<html><body style="margin:0;background:#fff">'+svg.svg.replace('<svg ','<svg style="display:block" ')+'</body></html>');
const el=await p2.$('svg');const bb=await el.boundingBox();await p2.setViewportSize({width:Math.ceil(bb.width),height:Math.ceil(bb.height)});
await el.screenshot({path:out});await b.close();
