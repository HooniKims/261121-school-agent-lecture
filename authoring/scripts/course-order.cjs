// Only evaluate course data. Renderers and navigation require a browser and are not loaded.
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const publicDir = path.resolve(__dirname,'../../public');

function readCourse() {
  const context=vm.createContext({window:{}});
  for (const name of ['lesson','foundations','build','concept-lessons','course']) {
    const file=path.join(publicDir,name+'.js');
    if (name==='concept-lessons' && !fs.existsSync(file)) continue;
    vm.runInContext(fs.readFileSync(file,'utf8'),context,{filename:file});
  }
  return context.window.COURSE;
}
module.exports=readCourse;
if(require.main===module) console.log(JSON.stringify(readCourse().map(l=>({concept:l.concept||null}))));
