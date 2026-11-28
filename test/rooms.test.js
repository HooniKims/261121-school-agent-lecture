import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { cp, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { once } from "node:events";
import { test } from "node:test";

async function startWorker(directory, project = process.cwd()) {
  const worker = spawn(process.execPath, [
    resolve("node_modules/wrangler/bin/wrangler.js"), "dev", "--local", "--ip", "127.0.0.1",
    "--port", "0", "--inspector-port", "0", "--persist-to", directory,
  ], {
    cwd: project,
    env: { ...process.env, WRANGLER_SEND_METRICS: "false", NO_COLOR: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  const closed = once(worker, "close");
  const stop = async () => {
    worker.kill("SIGTERM");
    await closed;
  };

  try {
    const base = await new Promise((resolve, reject) => {
      let output = "";
      const timer = setTimeout(() => reject(new Error(`Wrangler startup timed out:\n${output}`)), 20000);
      const collect = data => {
        output += data.toString();
        const match = output.match(/Ready on (http:\/\/127\.0\.0\.1:\d+)/);
        if (match) resolve(match[1]);
      };
      worker.stdout.on("data", collect);
      worker.stderr.on("data", collect);
      worker.once("error", reject);
      worker.once("exit", code => reject(new Error(`Wrangler exited (${code}):\n${output}`)));
      closed.finally(() => clearTimeout(timer)).catch(() => {});
    });
    return { base, stop };
  } catch (error) {
    await stop();
    throw error;
  }
}

function post(base, path, value, headers) {
  return fetch(base + path, {
    method: "POST",
    body: JSON.stringify(value),
    headers: { "Content-Type": "application/json", ...headers },
  });
}

async function createRoom(base) {
  const response = await post(base, "/api/rooms", {});
  assert.equal(response.status, 201);
  return response.json();
}

test("local Worker serves the room and persists isolated collaboration in SQLite", async () => {
  const directory = await mkdtemp(join(tmpdir(), "school-agent-lab-"));
  let worker;
  try {
    worker = await startWorker(directory);
    const { base } = worker;
    const root = await fetch(base + "/");
    const lecture = await fetch(base + "/index.html");
    assert.equal(root.status, 200);
    assert.equal(lecture.status, 200);
    const lectureHtml = await lecture.text();
    assert.match(lectureHtml, /href=["']\/room\.html["']/);
    assert.match(lectureHtml, /src="\/make\.js".*src="\/course\.js"/s);
    assert.match(lectureHtml, /src="\/make-art\.js"/);
    const practice = await fetch(base + "/practice.zip");
    assert.equal(practice.status, 200);
    assert.equal(Buffer.from(await practice.arrayBuffer()).subarray(0, 4).toString("hex"), "504b0304");
    assert.equal(await root.text(), lectureHtml);
    const advanced = await fetch(base + "/advanced");
    assert.equal(advanced.status, 200);
    assert.equal(new URL(advanced.url).pathname, "/advanced/");
    assert.match(await advanced.text(), /stage\.js/);
    const event = await fetch(base + "/event");
    assert.equal(event.status, 200);
    assert.equal(new URL(event.url).pathname, "/event/");
    assert.match(await event.text(), /deck\.js/);
    const workbook = await fetch(base + "/event/workbook.html");
    assert.match(await workbook.text(), /content\.js/);
    const eventPractice = await fetch(base + "/event/practice.zip");
    assert.equal(Buffer.from(await eventPractice.arrayBuffer()).subarray(0, 4).toString("hex"), "504b0304");
    const asset = await fetch(base + "/room.html");
    assert.equal(asset.status, 200);
    assert.match(asset.headers.get("Content-Security-Policy"), /connect-src 'self'/);
    assert.match(await asset.text(), /공동 강의실/);
    for (const path of ["/room.js", "/room.css"]) {
      assert.equal((await fetch(base + path)).status, 200);
    }

    const { code, expiresAt } = await createRoom(base);
    const second = await createRoom(base);
    assert.match(code, /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{10}$/);
    assert.notEqual(code, second.code);
    assert.ok(Math.abs(expiresAt - Date.now() - 7 * 86400000) < 10000);
    const roomPath = "/api/rooms/" + code;
    const secondPath = "/api/rooms/" + second.code;

    const empty = await fetch(base + roomPath);
    assert.equal(empty.headers.get("Cache-Control"), "no-store");
    assert.deepEqual(await empty.json(), { code, expiresAt, opinions: [] });
    const etag = empty.headers.get("ETag");
    assert.ok(etag);
    assert.equal((await fetch(base + roomPath, { headers: { "If-None-Match": etag } })).status, 304);

    const opinion = { id: randomUUID(), groupNumber: 1, body: "수업에서 비교할 기준은 <접근성>과 정확도입니다." };
    const opinionPath = roomPath + "/opinions";
    const duplicate = await Promise.all([
      post(base, opinionPath, opinion),
      post(base, opinionPath, opinion),
    ]);
    assert.deepEqual(duplicate.map(response => response.status).sort(), [200, 201]);
    assert.equal((await post(base, opinionPath, { ...opinion, body: "바뀐 의견" })).status, 409);
    const feedback = { id: randomUUID(), groupNumber: 2, body: "모바일 키보드 접근도 확인하면 좋겠습니다." };
    const feedbackSuffix = "/opinions/" + opinion.id + "/feedback";
    assert.equal((await post(base, roomPath + feedbackSuffix, feedback)).status, 201);
    assert.equal((await post(base, roomPath + feedbackSuffix, feedback)).status, 200);
    assert.equal((await post(base, secondPath + feedbackSuffix, feedback)).status, 404);

    const updated = await fetch(base + roomPath, { headers: { "If-None-Match": etag } });
    assert.equal(updated.status, 200);
    assert.notEqual(updated.headers.get("ETag"), etag);
    const snapshot = await updated.json();
    assert.equal(snapshot.opinions.length, 1);
    assert.equal(snapshot.opinions[0].body, opinion.body);
    assert.equal(snapshot.opinions[0].groupNumber, opinion.groupNumber);
    assert.equal(snapshot.opinions[0].feedback.length, 1);
    assert.equal(snapshot.opinions[0].feedback[0].body, feedback.body);
    assert.equal(snapshot.opinions[0].feedback[0].groupNumber, feedback.groupNumber);
    assert.deepEqual((await (await fetch(base + secondPath)).json()).opinions, []);

    for (const value of [
      { ...opinion, groupNumber: 13 },
      { ...opinion, body: " " },
      { ...opinion, body: "가".repeat(1001) },
      { ...opinion, body: "test@example.test" },
      { ...opinion, body: "010-1234-1234" },
    ]) {
      assert.equal((await post(base, opinionPath, value)).status, 400);
    }
    assert.equal((await post(base, opinionPath, { ...opinion, body: "가".repeat(3000) })).status, 413);
    assert.equal((await post(base, opinionPath, opinion, { Origin: "https://elsewhere.example" })).status, 403);
    assert.equal((await post(base, opinionPath, opinion, { "Content-Type": "text/plain" })).status, 415);
    assert.equal((await fetch(base + opinionPath)).headers.get("Allow"), "POST");
    assert.equal((await fetch(base + "/api/rooms/AAAAAAAAAA")).status, 404);
    assert.equal((await fetch(base + "/api/unknown")).status, 404);

    await worker.stop();
    worker = await startWorker(directory);
    const restarted = await fetch(worker.base + roomPath);
    assert.deepEqual(await restarted.json(), snapshot);
  } finally {
    await worker?.stop();
    await rm(directory, { recursive: true, force: true });
  }
});

test("retired PowerPoint downloads return 404 with or without leftover files", async () => {
  const project = await mkdtemp(join(tmpdir(), "school-agent-download-"));
  const publicDir = join(project, "public");
  const chunkDirectory = "pptx-" + "a".repeat(64);
  const retired = [
    "school-agents.pptx",
    "school-agents-light.pptx",
    "school-agents-download.json",
    chunkDirectory + "/0.bin",
  ];
  let worker;
  try {
    await mkdir(publicDir);
    await mkdir(join(project, "authoring", "scripts"), { recursive: true });
    await cp("src", join(project, "src"), { recursive: true });
    await cp("wrangler.jsonc", join(project, "wrangler.jsonc"));
    await cp("authoring/scripts/prepare-site-assets.mjs", join(project, "authoring/scripts/prepare-site-assets.mjs"));
    await writeFile(join(publicDir, "index.html"), "<h1>School Agent Lab</h1>");

    for (const withLeftovers of [false, true]) {
      if (withLeftovers) {
        await mkdir(join(publicDir, chunkDirectory));
        for (const path of retired) await writeFile(join(publicDir, path), "retired download");
      }
      worker = await startWorker(join(project, ".state"), project);
      assert.equal((await fetch(worker.base + "/")).status, 200);
      for (const path of retired) {
        const url = worker.base + "/" + path;
        assert.equal((await fetch(url)).status, 404, path);
        assert.equal((await fetch(url, { method: "HEAD" })).status, 404, path);
        assert.equal((await fetch(url, { headers: { Range: "bytes=0-9" } })).status, 404, path);
      }
      await worker.stop();
      worker = null;
    }
  } finally {
    await worker?.stop();
    await rm(project, { recursive: true, force: true });
  }
});
