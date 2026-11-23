#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { finished } = require('node:stream/promises');
const { parseArgs } = require('node:util');

const ROOT = path.resolve(__dirname, '../..');
const FPS = 30;
const SIZE = { width: 1920, height: 1080 };
const { values } = parseArgs({ options: {
  only: { type: 'string' },
  url: { type: 'string', default: 'http://127.0.0.1:8787' },
  estimate: { type: 'boolean' },
} });
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch (error) {
  if (error.code !== 'MODULE_NOT_FOUND') throw error;
  ({ chromium } = require(process.env.PLAYWRIGHT_PATH || '/opt/homebrew/lib/node_modules/playwright'));
}

const read = name => JSON.parse(fs.readFileSync(path.join(ROOT, 'video', name), 'utf8'));
const segments = read('segments.json');
const timing = !values.estimate && fs.existsSync(path.join(ROOT, 'video/timing.json')) ? read('timing.json') : {};
const selected = values.only ? new Set(values.only.split(',')) : null;
const output = path.join(ROOT, 'video/out/seg');
if (selected) {
  for (const id of selected) {
    if (!segments.some(segment => segment.id === id)) throw new Error('Unknown segment: ' + id);
  }
}

function recordingGroups() {
  const groups = [];
  let previous;
  for (const segment of segments) {
    if (segment.source.type !== 'slide' || (selected && !selected.has(segment.id))) {
      previous = null;
      continue;
    }
    if (!/^[\w-]+$/.test(segment.id)) throw new Error('Invalid segment id: ' + segment.id);
    const { lesson, step } = segment.source;
    if (previous?.source.lesson === lesson && previous.source.step + 1 === step) {
      groups.at(-1).push(segment);
    } else {
      groups.push([segment]);
    }
    previous = segment;
  }
  return groups;
}

async function encode(segment, frames, count) {
  const file = path.join(output, segment.id + '.mp4');
  const temp = file + '.tmp.mp4';
  const ffmpeg = spawn('ffmpeg', ['-nostdin', '-loglevel', 'error', '-y',
    '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', 'pipe:0',
    '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-threads', '4', '-crf', '16',
    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', temp],
  { stdio: ['pipe', 'ignore', 'inherit'] });
  const exited = once(ffmpeg, 'exit');
  const piped = finished(ffmpeg.stdin);
  piped.catch(() => {});
  try {
    let index = 0;
    for (let n = 0; n < count; n++) {
      while (index + 1 < frames.length && frames[index + 1].time <= n / FPS + .001) index++;
      if (!ffmpeg.stdin.write(frames[index].jpeg)) await once(ffmpeg.stdin, 'drain');
    }
    ffmpeg.stdin.end();
    await piped;
    const [code] = await exited;
    if (code !== 0) throw new Error('ffmpeg exited with ' + code);
    fs.renameSync(temp, file);
  } catch (error) {
    ffmpeg.kill();
    await exited;
    fs.rmSync(temp, { force: true });
    throw error;
  }
  console.log(segment.id + ' ' + count + ' frames (' + frames.length + ' browser samples)');
}

async function recordGroup(page, session, group, takeFrames) {
  const first = group[0].source;
  const url = new URL(values.url);
  url.searchParams.set('video', '1');
  url.hash = first.lesson + '.' + first.step;
  await page.goto(url.href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const layout = await page.evaluate(() => {
    const stage = document.querySelector('#stage').getBoundingClientRect();
    return [stage.x, stage.y, stage.width, stage.height, getComputedStyle(document.querySelector('#subtitle')).display];
  });
  if (layout.join(',') !== '0,0,1920,1080,none') throw new Error('Unexpected video mode layout: ' + layout);
  const cover = page.locator('.foundation-cover-film video');
  if (await cover.count()) {
    await page.waitForFunction(() => document.querySelector('.foundation-cover-film video')?.readyState >= 2);
    await cover.evaluate(video => new Promise(resolve => {
      video.pause();
      if (video.currentTime === 0) return resolve();
      video.addEventListener('seeked', resolve, { once: true });
      video.currentTime = 0;
    }));
  }
  takeFrames();
  const recordings = [];
  for (const segment of group) {
    const { lesson, step } = segment.source;
    const duration = timing[segment.id]?.duration ?? Array.from(segment.text).length / 9.6;
    if (!Number.isFinite(duration) || duration < 0) throw new Error('Invalid duration: ' + segment.id);
    const count = Math.round((duration + .8) * FPS);
    const start = await page.evaluate(({ lesson, step, resumeCover }) => {
      const start = Date.now() / 1000;
      paint(lesson, step - 1);
      if (resumeCover) void document.querySelector('.foundation-cover-film video')?.play();
      return start;
    }, { lesson, step, resumeCover: segment === group[0] });
    await page.waitForTimeout(1000 * count / FPS);
    const frames = takeFrames().filter(frame => frame.time >= start && frame.time < start + count / FPS)
      .map(frame => ({ ...frame, time: frame.time - start }));
    if (!frames.length) throw new Error('No browser frames for ' + segment.id);
    recordings.push({ segment, frames, count });
  }
  return recordings;
}

async function main() {
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--window-size=1920,1200', '--autoplay-policy=no-user-gesture-required'],
  });
  try {
    const page = await browser.newPage({ viewport: SIZE, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
    const session = await page.context().newCDPSession(page);
    await session.send('Emulation.setVisibleSize', SIZE);
    let frames = [];
    let capturing = false;
    session.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
      void session.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
      if (capturing) frames.push({ time: metadata.timestamp, jpeg: Buffer.from(data, 'base64') });
    });
    const takeFrames = () => {
      const result = frames;
      frames = [];
      capturing = true;
      return result;
    };
    for (const group of recordingGroups()) {
      await session.send('Page.startScreencast', { format: 'jpeg', quality: 94, maxWidth: SIZE.width, maxHeight: SIZE.height });
      let recordings;
      try {
        recordings = await recordGroup(page, session, group, takeFrames);
      } finally {
        await session.send('Page.stopScreencast');
        capturing = false;
        frames = [];
      }
      for (const { segment, frames, count } of recordings) await encode(segment, frames, count);
    }
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
