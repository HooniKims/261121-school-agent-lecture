const {chromium}=require('/opt/homebrew/lib/node_modules/playwright');
(async()=>{const b=await chromium.launch({channel:'chrome',headless:true});const p=await b.newPage({viewport:{width:900,height:260},deviceScaleFactor:2});
await p.goto('file://'+process.argv[2]);await p.screenshot({path:process.argv[3],omitBackground:true});await b.close()})();
