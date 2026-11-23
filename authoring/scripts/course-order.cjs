// Only load course data. Renderers and navigation require a browser.
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const publicDir = path.resolve(__dirname, '../../public');

function readCourse(track = 'main') {
  if (track !== 'main' && track !== 'advanced') throw Error('Unknown course: ' + track);
  const location = {pathname: track === 'advanced' ? '/advanced/' : '/'};
  const context = vm.createContext({window: {location}, location});
  for (const name of ['lesson', 'foundations', 'build', 'concept-lessons', 'make', 'course']) {
    const file = path.join(publicDir, name + '.js');
    if (name === 'concept-lessons' && !fs.existsSync(file)) continue;
    vm.runInContext(fs.readFileSync(file, 'utf8'), context, {filename: file});
  }
  return track === 'advanced' ? context.window.ADVANCED_COURSE : context.window.COURSE;
}

module.exports = readCourse;
if (require.main === module) {
  console.log(JSON.stringify(readCourse(process.argv[2]).map(l => ({concept: l.concept || null}))));
}
