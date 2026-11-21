#!/usr/bin/env node
// PowerPoint 1·4·5·7·8장을 웹에서 재생해 PowerPoint용 GIF를 만든다. 표지는 전체 화면을, 나머지는 투명 전경을 녹화한다.
//
// 녹화 방식(기본 1·4·5·7·8장): 모션을 켠 브라우저에서 장면을 띄우고 폰트·이미지를 준비한 뒤 #again(다시 보기)으로
// 처음부터 재생한다. Chrome 화면 중계(CDP Page.startScreencast)가 보내는 장면을 시각 기록과 함께 모아
// 12fps로 다시 맞추므로 파일 이동, 역할별 순차 움직임, 캐릭터 GIF가 웹과 같은 속도로 담긴다.
// 장면 길이는 기본 5초, 1.1은 배경 영상 움직임이 보이게 6.5초, 7.3·8.2·8.3은 7초다(--seconds로 바꿀 수 있다).
// 배경 영상(<video>)이 있으면 재생할 수 있을 때까지 기다린 뒤 녹화한다.
// 용량: 녹화 장면 전체(표지 및 5·7·8장 12개) 합계를 --budget(기본 14MiB) 안에 둔다. 예산을 장면 길이에 비례해
// 나누고, 각 장면은 960px·9fps·144색에서 시작해 몫을 넘으면 장면 수·색 수·너비를 단계적으로 낮춘다.
// 일부 장만 다시 만들어도 각 장면이 자기 몫을 지키므로 합계가 예산을 넘지 않는다.
// 4장의 활동지 인쇄 미리보기는 마지막 장면에서 멈춘다. 이 장에 배정한 용량은 2.5MiB다.
//
// 5.3의 주자는 웹 동작에 따라 멈춘 뒤 교사의 결정을 기다린다.
// 겹치기 방식은 --record-slides에서 제외한 장에 적용한다.
// 1) scan-school-stage.cjs와 같은 조건(1280×768 창, reduced-motion, 모션 즉시 완료)으로 각 단계를 띄운다.
// 2) 화면에 보이는 `.character-sprite img`의 최종 위치·크기·회전·좌우 반전·투명도를 잰다.
// 3) 그 이미지만 숨기고 #stage를 캡처해 배경을 만든다(원래 정지 그림의 잔상이 남지 않게).
// 4) 배경 위에 public/art/<같은 이름>.gif를 같은 자리에 겹쳐 authoring/frames-gif/NN-S.gif로 저장한다.
//    build-agent-slides.cjs는 이 GIF가 있으면 정지 화면 대신 사용한다.
//
// 실행: 프로젝트 루트에서 정적 미리보기(127.0.0.1:8897)를 연 뒤
//   node authoring/scripts/build-character-slide-gifs.cjs
// 옵션:
//   --site URL          미리보기 주소 (기본 http://127.0.0.1:8897)
//   --slides 1,4,5,7,8  대상 장
//   --steps 1,2,3      선택할 단계(화면 표기)
//   --out DIR           저장 폴더 (기본 authoring/frames-gif)
//   --selector CSS      캐릭터 이미지 선택자 (기본 .character-sprite img)
//   --gif PATH          모든 캐릭터에 쓸 GIF를 직접 지정(시험용)
//   --fps N             GIF 초당 장면 수 (기본 12)
//   --dry-run           측정 결과만 출력하고 파일은 만들지 않음
//   --record-slides 1,4,5,7,8 녹화 방식으로 만들 장 (나머지는 겹치기 방식)
//   --budget 14         표지와 5·7·8장 녹화 장면의 합계 용량(MiB)
//   --opening-budget 4  2·3장 투명 전경 GIF의 합계 용량(MiB)
//   --worksheet-budget 2.5  4장 녹화 장면의 합계 용량(MiB)
//   --weights 1.1=2.7   예산 배분 가중치(장.단계=배수). 기본은 표지 첫 단계(배경 영상)에 2.7배
//   --allow-missing     녹화 때 불러오지 못한 그림을 경고만 하고 계속(시험용)
//   --seconds 5,7.2=7   녹화 길이. 첫 값은 기본, 장.단계=초 로 개별 지정 (단계는 화면 표기 1~3)
// 한 파일이 24MiB를 넘으면 장면 수·색 수·크기를 단계적으로 낮춰 다시 만든다(배포 용량 고려).
"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const { chromium } = require("/opt/homebrew/lib/node_modules/playwright");

const ROOT = path.resolve(__dirname, "../..");
const arg = (name, fallback) => {
  const i = process.argv.indexOf("--" + name);
  return i > 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith("--") ? process.argv[i + 1] : fallback;
};
const flag = name => process.argv.includes("--" + name);

const SITE = arg("site", "http://127.0.0.1:8897");
const SLIDES = arg("slides", "1,4,5,7,8").split(",").map(Number).filter(Boolean);
const OUT = path.resolve(ROOT, arg("out", "authoring/frames-gif"));
const STEPS = arg("steps", "1,2,3").split(",").map(v => Number(v) - 1);
if (!STEPS.length || STEPS.some(s => ![0,1,2].includes(s))) throw Error("--steps accepts 1,2,3");
const SELECTOR = arg("selector", ".character-sprite img");
const GIF_OVERRIDE = arg("gif", "");
const FPS = Number(arg("fps", "12"));
const DRY = flag("dry-run");
const RECORD = new Set(arg("record-slides", "1,4,5,7,8").split(",").map(Number).filter(Boolean));
const SECONDS = (() => {
  const spec = arg("seconds", "5,1.1=6.5,4.1=3.4,4.2=3.7,4.3=3.7,7.3=7,8.2=7,8.3=7").split(",");
  const map = { default: 5 };
  for (const part of spec) {
    const [k, v] = part.split("=");
    if (v === undefined) map.default = Number(k); else map[k] = Number(v);
  }
  return (n, s) => map[`${n}.${s + 1}`] || map.default;
})();
const WORKSHEET_SLIDE = 4;
const layeredForeground = !flag("flat");
const WEIGHT = (() => {
  const map = {};
  for (const part of arg("weights", "1.1=2.7").split(",").filter(Boolean)) { const [k, v] = part.split("="); map[k] = Number(v); }
  return (n, s) => map[`${n}.${s + 1}`] || 1;
})();
const recordBudgets = [
  { slides: [...RECORD].filter(n => ![2,3,WORKSHEET_SLIDE].includes(n)), budget: Number(arg("budget", "14")) * 1024 * 1024 },
  { slides: [...RECORD].filter(n => n === 2 || n === 3), budget: Number(arg("opening-budget", "4")) * 1024 * 1024 },
  { slides: [...RECORD].filter(n => n === WORKSHEET_SLIDE), budget: Number(arg("worksheet-budget", arg("broadcast-budget", "2.5"))) * 1024 * 1024 }
].filter(group => group.slides.length);
const sceneWeight = (n, s) => SECONDS(n, s) * WEIGHT(n, s);
function shareOf(n, s) {
  const { budget, slides } = recordBudgets.find(group => group.slides.includes(n));
  const units = slides.flatMap(slide => [0, 1, 2].map(step => sceneWeight(slide, step))).reduce((a, b) => a + b, 0);
  return Math.floor(budget * sceneWeight(n, s) / units);
}
// 녹화 장면의 단계. 첫 단계는 960px·9fps·144색.
const RECORD_TIERS = [
  { fps: 9, colors: 144, width: 960 },
  { fps: 8, colors: 128, width: 960 },
  { fps: 8, colors: 112, width: 854 },
  { fps: 7, colors: 96, width: 800 },
  { fps: 6, colors: 80, width: 720 },
  { fps: 5, colors: 64, width: 640 },
];
const LIMIT = 24 * 1024 * 1024; // 한 장면이 배포 용량을 독점하지 않게 한다.
const name = (n, s) => `${String(n).padStart(2, "0")}-${s}`;

function sh(cmd, args) {
  return execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

// 웹에서 쓰는 이미지(.webp 등)와 같은 이름의 움직이는 GIF를 찾는다. ffmpeg은 움직이는 WebP를 읽지 못한다.
function gifFor(src) {
  if (GIF_OVERRIDE) return path.resolve(ROOT, GIF_OVERRIDE);
  const pathname = decodeURIComponent(new URL(src).pathname);
  const base = path.basename(pathname).replace(/\.[^.]+$/, "");
  const candidate = path.join(ROOT, "public", path.dirname(pathname), base + ".gif");
  if (!fs.existsSync(candidate)) throw new Error(`움직이는 GIF가 없습니다: ${path.relative(ROOT, candidate)} (화면 이미지 ${pathname})`);
  return candidate;
}

// GIF 한 바퀴 길이(초). 메타데이터가 없으면 장면 길이를 더한다.
function gifDuration(file) {
  const d = Number(sh("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]));
  if (Number.isFinite(d) && d > 0) return d;
  const pk = sh("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "packet=duration_time", "-of", "csv=p=0", file])
    .split("\n").map(Number).filter(Number.isFinite);
  const sum = pk.reduce((a, b) => a + b, 0);
  return sum > 0 ? sum : 2;
}

// 페이지 안에서 실행: 보이는 캐릭터 이미지의 최종 배치를 #stage 기준 좌표로 잰다.
function measure(selector) {
  const stage = document.getElementById("stage").getBoundingClientRect();
  const linear = el => {
    // 요소와 조상의 transform·scale·rotate를 곱해 2D 선형 부분만 구한다.
    let m = new DOMMatrix();
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const cs = getComputedStyle(n);
      let own = new DOMMatrix();
      if (cs.rotate && cs.rotate !== "none") {
        const deg = parseFloat(cs.rotate.match(/(-?[\d.]+)deg/)?.[1] || "0");
        own = own.rotate(deg);
      }
      if (cs.scale && cs.scale !== "none") {
        const [sx, sy = sx] = cs.scale.split(/\s+/).map(Number);
        own = own.scale(sx, sy);
      }
      if (cs.transform && cs.transform !== "none") own = own.multiply(new DOMMatrix(cs.transform));
      m = own.multiply(m);
      if (n.id === "stage") break;
    }
    return m;
  };
  const opacity = el => {
    let o = 1;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      o *= Number(getComputedStyle(n).opacity);
      if (n.id === "stage") break;
    }
    return o;
  };
  return [...document.querySelectorAll(selector)].map((img, index) => {
    const r = img.getBoundingClientRect();
    const cs = getComputedStyle(img);
    const m = linear(img);
    const angle = Math.atan2(m.b, m.a) * 180 / Math.PI;
    const det = m.a * m.d - m.b * m.c;
    const scale = Math.sqrt(Math.abs(det)) || 1;
    return {
      index,
      src: img.currentSrc || img.src,
      left: r.left - stage.left, top: r.top - stage.top, width: r.width, height: r.height,
      boxW: img.offsetWidth * scale, boxH: img.offsetHeight * scale,
      angle, flip: det < 0,
      opacity: opacity(img),
      visible: cs.visibility !== "hidden" && cs.display !== "none" && r.width > 1 && r.height > 1
        && r.right > stage.left && r.left < stage.right && r.bottom > stage.top && r.top < stage.bottom,
      fit: cs.objectFit, position: cs.objectPosition,
      natural: [img.naturalWidth, img.naturalHeight],
      masked: (cs.maskImage && cs.maskImage !== "none") || (cs.clipPath && cs.clipPath !== "none"),
    };
  }).filter(x => x.visible && x.opacity > 0.01);
}

// ffmpeg 필터: GIF를 웹과 같은 크기·맞춤·회전·투명도로 만든다.
function spriteFilter(sp, input, label, fps) {
  const rotated = Math.abs(sp.angle) > 0.5;
  const W = Math.max(2, Math.round(rotated ? sp.boxW : sp.width));
  const H = Math.max(2, Math.round(rotated ? sp.boxH : sp.height));
  const [nw, nh] = sp.natural;
  const steps = [`[${input}:v]fps=${fps}`, "format=rgba"];
  const [px, py] = (sp.position || "50% 50%").split(/\s+/).map(v => v.endsWith("%") ? parseFloat(v) / 100 : 0.5);
  if (nw && nh && (sp.fit === "contain" || sp.fit === "scale-down" || sp.fit === "cover")) {
    const k = sp.fit === "cover" ? Math.max(W / nw, H / nh) : Math.min(W / nw, H / nh, sp.fit === "scale-down" ? 1 : Infinity);
    const cw = Math.max(2, Math.round(nw * k)), ch = Math.max(2, Math.round(nh * k));
    steps.push(`scale=${cw}:${ch}:flags=lanczos`);
    if (sp.fit === "cover") steps.push(`crop=${W}:${H}:${Math.round((cw - W) * px)}:${Math.round((ch - H) * py)}`);
    else steps.push(`pad=${W}:${H}:${Math.round((W - cw) * px)}:${Math.round((H - ch) * py)}:color=black@0`);
  } else if (sp.fit === "none" && nw && nh) {
    steps.push(`pad=${Math.max(W, nw)}:${Math.max(H, nh)}:0:0:color=black@0`, `crop=${W}:${H}:${Math.round((Math.max(W, nw) - W) * px)}:${Math.round((Math.max(H, nh) - H) * py)}`);
  } else {
    steps.push(`scale=${W}:${H}:flags=lanczos`);
  }
  if (sp.flip) steps.push("hflip");
  if (rotated) steps.push(`rotate=${(sp.angle * Math.PI / 180).toFixed(5)}:c=none:ow=rotw(${(sp.angle * Math.PI / 180).toFixed(5)}):oh=roth(${(sp.angle * Math.PI / 180).toFixed(5)})`);
  if (sp.opacity < 0.995) steps.push(`colorchannelmixer=aa=${sp.opacity.toFixed(3)}`);
  return `${steps.join(",")}[${label}]`;
}

function encode(bg, sprites, out, duration, tier) {
  const { fps, colors, width } = tier;
  const args = ["-loglevel", "error", "-y", "-loop", "1", "-framerate", String(fps), "-t", duration.toFixed(3), "-i", bg];
  sprites.forEach(sp => args.push("-ignore_loop", "0", "-t", duration.toFixed(3), "-i", sp.gif));
  const parts = sprites.map((sp, i) => spriteFilter(sp, i + 1, `c${i}`, fps));
  let last = "0:v";
  sprites.forEach((sp, i) => {
    parts.push(`[${last}][c${i}]overlay=${Math.round(sp.left)}:${Math.round(sp.top)}:shortest=1:format=auto[o${i}]`);
    last = `o${i}`;
  });
  const shrink = width < 1280 ? `scale=${width}:-2:flags=lanczos,` : "";
  parts.push(`[${last}]${shrink}split[a][b]`, `[a]palettegen=max_colors=${colors}:stats_mode=diff[p]`,
    "[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle");
  args.push("-filter_complex", parts.join(";"), "-loop", "0", out);
  execFileSync("ffmpeg", args, { stdio: ["ignore", "inherit", "inherit"] });
  return fs.statSync(out).size;
}

const TIERS = [
  { fps: FPS, colors: 200, width: 1280 },
  { fps: Math.min(FPS, 10), colors: 160, width: 1280 },
  { fps: 8, colors: 128, width: 1280 },
  { fps: 8, colors: 128, width: 1024 },
];

// 녹화 방식: #again으로 처음부터 재생하며 화면 중계 장면을 모은 뒤 GIF로 만든다.
async function recordScene(page, n, s, seconds, work, out) {
  const transparent = layeredForeground && n !== 1;
  await page.evaluate(value => { document.documentElement.toggleAttribute("data-ppt-foreground", value); }, transparent);
  await page.evaluate(([n, s]) => paint(window.COURSE.findIndex((l,i) => (l.originalNumber || (!l.concept && i+1)) === n)+1, s), [n, s]);
  // 초기 준비: 폰트와 #stage 안의 모든 그림(캐릭터 GIF 포함)을 받아 둔다.
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => Promise.all([...document.querySelectorAll("#stage img")].map(i => i.complete && i.naturalWidth ? null : i.decode().catch(() => {}))));
  const broken = await page.evaluate(() => [...document.querySelectorAll("#stage img")].filter(i => !i.naturalWidth).map(i => i.currentSrc || i.src));
  if (broken.length) {
    const msg = `${name(n, s)}: 그림을 불러오지 못했습니다 ${broken.join(", ")}`;
    if (!flag("allow-missing")) throw new Error(msg);
    console.warn("경고 " + msg);
  }
  // 배경 영상은 재생 가능한 상태가 될 때까지 기다린다.
  await page.evaluate(() => Promise.all([...document.querySelectorAll("#stage video")].map(v => v.readyState >= 3 ? null :
    new Promise(ok => { v.addEventListener("canplay", ok, { once: true }); setTimeout(ok, 8000); }))));
  await page.waitForTimeout(600);
  const box = await page.evaluate(() => { const r = document.getElementById("stage").getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); });

  const client = await page.context().newCDPSession(page);
  if (transparent) await client.send("Emulation.setDefaultBackgroundColorOverride", {color:{r:0,g:0,b:0,a:0}});
  const frames = [];
  client.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    frames.push({ t: metadata.timestamp, data });
    client.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  });
  const view = page.viewportSize();
  await client.send("Page.startScreencast", { format: "png", maxWidth: view.width, maxHeight: view.height, everyNthFrame: 1 });
  await page.waitForTimeout(400);
  // 페이지 안에서 #again이 실제로 눌린 시각을 기록한다(화면 중계 시각과 같은 벽시계 기준).
  await page.evaluate(() => {
    window.__againAt = 0;
    document.getElementById("again").addEventListener("click", () => { window.__againAt = Date.now() / 1000; }, { once: true, capture: true });
  });
  await page.click("#again");
  const videos = await page.evaluate(() => [...document.querySelectorAll("#stage video")].length);
  await page.waitForTimeout(seconds * 1000 + 500);
  await client.send("Page.stopScreencast");
  if (transparent) await client.send("Emulation.setDefaultBackgroundColorOverride", {});
  await client.detach();
  const t0 = (await page.evaluate(() => window.__againAt)) + 0.035; // 클릭 직후 한 장면은 이전 화면일 수 있다.

  // #again을 누른 뒤 처음 그려진 장면부터 정해진 길이만큼 시각대로 늘어놓는다.
  // 클릭 전 장면은 앞서 paint()로 시작된 재생 도중의 화면이라 쓰지 않는다.
  const after = frames.filter(f => f.t >= t0);
  const start = after.length ? after[0].t : t0;
  const list = after.filter(f => f.t <= start + seconds);
  if (list.length < 2) throw new Error(`${name(n, s)}: 녹화 장면이 부족합니다(${frames.length}장).`);
  const dir = path.join(work, name(n, s));
  fs.mkdirSync(dir, { recursive: true });
  let concat = "ffconcat version 1.0\n";
  list.forEach((f, i) => {
    const file = path.join(dir, String(i).padStart(4, "0") + ".png");
    fs.writeFileSync(file, Buffer.from(f.data, "base64"));
    const next = i + 1 < list.length ? list[i + 1].t : start + seconds;
    concat += `file '${file}'\nduration ${Math.max(0.001, next - f.t).toFixed(4)}\n`;
  });
  concat += `file '${path.join(dir, String(list.length - 1).padStart(4, "0") + ".png")}'\n`;
  const listFile = path.join(dir, "list.ffconcat");
  fs.writeFileSync(listFile, concat);

  // 받은 장면 크기와 창 크기의 비율로 무대 영역을 잘라 1280×720으로 맞춘다.
  const png = Buffer.from(list[0].data, "base64");
  const k = png.readUInt32BE(16) / view.width;
  const [x, y, w, h] = box.map(v => Math.round(v * k));
  if (y + h > png.readUInt32BE(20) + 1) throw new Error(`${name(n, s)}: 화면 중계 장면이 무대보다 작습니다(${png.readUInt32BE(16)}×${png.readUInt32BE(20)}).`);
  const encodeAt = (tier, file) => {
    const shrink = tier.width < 1280 ? `,scale=${tier.width}:-2:flags=lanczos` : (w !== 1280 || h !== 720 ? ",scale=1280:720:flags=lanczos" : "");
    execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", listFile,
      "-filter_complex", `[0:v]crop=${w}:${h}:${x}:${y},fps=${tier.fps}${shrink},split[a][b];[a]palettegen=max_colors=${tier.colors}:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle`,
      "-t", seconds.toFixed(3), "-loop", [2,3,WORKSHEET_SLIDE].includes(n) || (n === 5 && s === 2) ? "-1" : "0", file], { stdio: ["ignore", "inherit", "inherit"] });
    return fs.statSync(file).size;
  };
  let size = 0, level = 0;
  const limit = Math.min(LIMIT, shareOf(n, s));
  for (level = 0; level < RECORD_TIERS.length; level++) {
    size = encodeAt(RECORD_TIERS[level], out);
    if (size <= limit) break;
  }
  level = Math.min(level, RECORD_TIERS.length - 1);
  const span = list.length > 1 ? list.at(-1).t - list[0].t : 0;
  return { size, level, used: RECORD_TIERS[level], limit, encodeAt, captured: list.length, rate: span ? (list.length - 1) / span : 0, videos };
}

// 같은 조건으로 이미지를 보이게 찍어 정지 화면(authoring/frames)과 배치가 같은지 비교한다.
function frameDiff(a, b) {
  try {
    const out = sh("ffmpeg", ["-v", "error", "-i", a, "-i", b, "-filter_complex", "[0:v]format=gray[x];[1:v]format=gray,scale=1280:720[y];[x][y]blend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-", "-f", "null", "-"]);
    const m = out.match(/YAVG=([\d.]+)/);
    return m ? Number(m[1]) : NaN;
  } catch { return NaN; }
}

(async () => {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "character-gifs-"));
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const report = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 768 }, reducedMotion: "reduce" });
    page.on("pageerror", e => { console.error(e); process.exitCode = 1; });
    await page.goto(SITE + "/");
    await page.waitForFunction(() => typeof paint === "function" && window.COURSE?.length);
    await page.evaluate(() => document.fonts.ready);
    if (!DRY) fs.mkdirSync(OUT, { recursive: true });

    let motion = null;
    const recorded = [];
    for (const n of SLIDES) for (const s of STEPS) {
      const id = name(n, s);
      if (RECORD.has(n)) {
        const seconds = SECONDS(n, s);
        if (DRY) { report.push(`${id}: 녹화 ${seconds}초 예정`); continue; }
        if (!motion) {
          // 1280×768 창에서는 Chrome 화면 중계가 681px 높이로 잘려 와서, 무대(1280×720)가 같은 크기로 나오는 900px 창을 쓴다.
          motion = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, reducedMotion: "no-preference" });
          motion.on("pageerror", e => { console.error(e); process.exitCode = 1; });
          await motion.goto(SITE + "/");
          await motion.addStyleTag({content:`
            html[data-ppt-foreground], html[data-ppt-foreground] body,
            html[data-ppt-foreground] #present, html[data-ppt-foreground] #stage {background:transparent!important}
            html[data-ppt-foreground] #foundation-backdrop {visibility:hidden!important}
          `});
          await motion.waitForFunction(() => typeof paint === "function" && window.COURSE?.length);
          await motion.evaluate(() => document.fonts.ready);
        }
        const tmp = path.join(work, id + ".gif");
        const r = await recordScene(motion, n, s, seconds, work, tmp);
        report.push(`${id}: 녹화 ${seconds}초${r.videos ? ` · 영상 ${r.videos}개` : ""} · 화면 중계 ${r.captured}장(초당 약 ${r.rate.toFixed(0)}장) → ${r.used.fps}fps ${r.used.width}px · ${r.used.colors}색 · ${(r.size / 1048576).toFixed(2)}/${(r.limit / 1048576).toFixed(2)}MiB${r.size > r.limit ? " · 몫 초과" : ""}`);
        if (r.size > r.limit) throw new Error(id + ": 장면 용량이 몫을 넘습니다. --budget을 늘리거나 단계를 더 낮추세요.");
        recorded.push({ n, id, file: path.join(OUT, id + ".gif"), ...r });
        fs.copyFileSync(tmp, path.join(OUT, id + ".gif"));
        continue;
      }
      await page.evaluate(([n, s]) => paint(window.COURSE.findIndex((l,i) => (l.originalNumber || (!l.concept && i+1)) === n)+1, s), [n, s]);
      await page.evaluate(() => Promise.all([...document.querySelectorAll("#stage img")].map(i => i.decode().catch(() => {}))));
      await page.evaluate(() => document.getAnimations().forEach(a => { try { a.finish(); } catch {} }));
      await page.waitForTimeout(80);
      const sprites = await page.evaluate(measure, SELECTOR);
      const target = path.join(OUT, id + ".gif");
      if (!sprites.length) throw new Error(id + ": 캐릭터 위치를 확인할 수 없습니다.");
      for (const sp of sprites) sp.gif = gifFor(sp.src);
      const info = sprites.map(sp => `${path.basename(sp.gif)} @${Math.round(sp.left)},${Math.round(sp.top)} ${Math.round(sp.width)}×${Math.round(sp.height)}`
        + (Math.abs(sp.angle) > 0.5 ? ` ${sp.angle.toFixed(1)}°` : "") + (sp.flip ? " 반전" : "") + (sp.opacity < 0.995 ? ` 투명도 ${sp.opacity.toFixed(2)}` : "")
        + (sp.masked ? " (마스크·클립은 GIF에 반영 안 됨)" : "")).join(" / ");
      if (DRY) { report.push(`${id}: ${info}`); continue; }

      const shot = path.join(work, id + "-with.png");
      await page.locator("#stage").screenshot({ path: shot });
      const frame = path.join(ROOT, "authoring/frames", id + ".png");
      const diff = fs.existsSync(frame) ? frameDiff(shot, frame) : NaN;

      // 캐릭터 이미지만 숨긴 배경
      await page.evaluate(sel => document.querySelectorAll(sel).forEach(i => { i.dataset.gifHidden = i.style.visibility; i.style.visibility = "hidden"; }), SELECTOR);
      await page.waitForTimeout(50);
      const bg = path.join(work, id + "-bg.png");
      await page.locator("#stage").screenshot({ path: bg });
      await page.evaluate(sel => document.querySelectorAll(sel).forEach(i => { i.style.visibility = i.dataset.gifHidden || ""; delete i.dataset.gifHidden; }), SELECTOR);

      const duration = Math.max(...sprites.map(sp => gifDuration(sp.gif)));
      let size = 0, used = null;
      for (const tier of TIERS) {
        size = encode(bg, sprites, path.join(work, id + ".gif"), duration, tier);
        used = tier;
        if (size <= LIMIT) break;
      }
      const note = Number.isFinite(diff) && diff > 2 ? ` · 주의: 정지 화면과 차이 ${diff.toFixed(1)} (scan-school-stage.cjs 재실행 필요)` : "";
      report.push(`${id}: ${info} · ${duration.toFixed(2)}초 ${used.fps}fps ${used.width}px · ${(size / 1048576).toFixed(2)}MiB${size > LIMIT ? " · 한도 초과" : ""}${note}`);
      if (size > LIMIT) throw new Error(id + ": 장면 용량 초과");
      fs.copyFileSync(path.join(work, id + ".gif"), target);
    }
    if (!DRY) for (const { slides, budget } of recordBudgets) {
      // 이번 실행 여부와 상관없이 녹화 대상 장의 GIF 전체 합계를 확인한다.
      const all = slides.flatMap(n => [0, 1, 2].map(s => path.join(OUT, name(n, s) + ".gif"))).filter(f => fs.existsSync(f));
      const sum = () => all.reduce((a, f) => a + fs.statSync(f).size, 0);
      // 남은 예산으로, 몫 때문에 낮춰진 장면을 가장 많이 낮춰진 것부터 한 단계씩 되돌린다.
      for (const job of recorded.filter(j => j.level > 0 && slides.includes(j.n)).sort((a, b) => b.level - a.level)) {
        for (let level = job.level - 1; level >= 0; level--) {
          const trial = path.join(work, job.id + "-up.gif");
          const size = job.encodeAt(RECORD_TIERS[level], trial);
          if (size > LIMIT || sum() - fs.statSync(job.file).size + size > budget) break;
          fs.copyFileSync(trial, job.file);
          const t = RECORD_TIERS[level];
          report.push(`${job.id}: 남은 예산으로 올림 → ${t.fps}fps ${t.width}px · ${t.colors}색 · ${(size / 1048576).toFixed(2)}MiB`);
        }
      }
      const total = sum();
      report.push(`녹화 장면 ${all.length}개 합계 ${(total / 1048576).toFixed(2)}MiB / 예산 ${budget / 1048576}MiB`);
      if (total > budget) { report.push("주의: 합계가 예산을 넘습니다. 이전에 만든 큰 GIF가 남아 있으면 해당 장을 다시 만드세요."); process.exitCode = 1; }
    }
  } finally {
    await browser.close();
    fs.rmSync(work, { recursive: true, force: true });
  }
  console.log(report.join("\n"));
})().catch(e => { console.error(e.message || e); process.exit(1); });
