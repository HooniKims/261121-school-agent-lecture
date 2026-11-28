import { DurableObject } from "cloudflare:workers";

const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const codePattern = new RegExp(`^[${alphabet}]{10}$`);
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const roomLifetimeMs = 7 * 24 * 60 * 60 * 1000;
const maxBodyBytes = 8192;

function json(value, status = 200, headers) {
  const responseHeaders = new Headers(headers);
  responseHeaders.set("Cache-Control", "no-store");
  responseHeaders.set("X-Content-Type-Options", "nosniff");
  return Response.json(value, { status, headers: responseHeaders });
}

function error(status, message, headers) {
  return json({ message }, status, headers);
}

function methodNotAllowed(...methods) {
  return error(405, "지원하지 않는 요청 방식입니다.", { Allow: methods.join(", ") });
}

function generateCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(10)), byte => alphabet[byte % alphabet.length]).join("");
}

class InputError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

async function readInput(request) {
  const reader = request.body?.getReader();
  if (!reader) throw new InputError("입력 내용을 확인해 주세요.");

  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let body = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBodyBytes) {
        await reader.cancel();
        throw new InputError("입력 내용이 너무 깁니다.", 413);
      }
      body += decoder.decode(value, { stream: true });
    }
    const input = JSON.parse(body + decoder.decode());
    if (!input || typeof input !== "object" || Array.isArray(input)) throw new TypeError();
    return input;
  } catch (cause) {
    if (cause instanceof InputError) throw cause;
    throw new InputError("입력 내용을 확인해 주세요.");
  } finally {
    reader.releaseLock();
  }
}

function entryText(value, max) {
  const normalized = typeof value === "string" ? value.normalize("NFC").trim() : "";
  if (!normalized || normalized.length > max) {
    throw new InputError(`내용을 1~${max}자로 입력해 주세요.`);
  }
  const email = /[^\s@]+@[^\s@]+\.[^\s@]+/u;
  const mobile = /\b(?:01[016789]|(?:\+82[ .-]?)?10)[ .-]?\d{3,4}[ .-]?\d{4}\b/u;
  const residentNumber = /\b\d{6}[ -]?[1-8]\d{6}\b/u;
  if ([email, mobile, residentNumber].some(pattern => pattern.test(normalized))) {
    throw new InputError("이메일, 연락처, 주민등록번호로 보이는 내용을 지운 뒤 제출해 주세요.");
  }
  return normalized;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;
    if (pathname === "/event" || pathname.startsWith("/event/")) {
      const destination = new URL("https://newschoolagent.alluser.kr");
      destination.pathname = pathname.slice("/event".length) || "/";
      destination.search = url.search;
      return Response.redirect(destination, 308);
    }
    if (pathname === "/advanced") {
      url.pathname += "/";
      return Response.redirect(url, 308);
    }
    if (["/", "/advanced/"].includes(pathname) && ["GET", "HEAD"].includes(request.method)) {
      url.pathname += "index.html";
      return env.ASSETS.fetch(new Request(url, request));
    }

    if (pathname !== "/api" && !pathname.startsWith("/api/")) {
      return env.ASSETS.fetch(request);
    }

    const segments = pathname.split("/");
    const [, api, resource, code, action, opinionId, subaction] = segments;
    if (api !== "api" || resource !== "rooms") return error(404, "요청 경로를 찾을 수 없습니다.");

    const isCreate = segments.length === 3;
    const isRoom = segments.length === 4;
    const isOpinion = segments.length === 5 && action === "opinions";
    const isFeedback = segments.length === 7 && action === "opinions" &&
      uuidPattern.test(opinionId) && subaction === "feedback";
    if (!isCreate && (!codePattern.test(code) || !(isRoom || isOpinion || isFeedback))) {
      return error(404, "방이나 요청 경로를 찾을 수 없습니다.");
    }

    const allowed = isRoom ? "GET" : "POST";
    if (request.method !== allowed) return methodNotAllowed(allowed);

    if (allowed === "POST") {
      const origin = request.headers.get("Origin");
      if (origin && origin !== url.origin) return error(403, "강의실 페이지에서 제출해 주세요.");
      const contentType = request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase();
      if (contentType !== "application/json") return error(415, "JSON 형식으로 보내 주세요.");
    }

    if (isCreate) {
      for (let attempt = 0; attempt < 4; attempt++) {
        const candidate = generateCode();
        const room = env.ROOMS.getByName(candidate);
        const response = await room.fetch(new Request(`https://classroom.internal/create/${candidate}`, {
          method: "POST",
        }));
        if (response.status !== 409) return response;
      }
      return error(503, "방을 만들지 못했습니다. 잠시 뒤 다시 시도해 주세요.");
    }

    return env.ROOMS.getByName(code).fetch(request);
  },
};

export class Classroom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.storage = ctx.storage;
    this.sql = this.storage.sql;
  }

  getRoom() {
    const initialized = this.sql.exec(
      "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'room'",
    ).toArray().length;
    return initialized && this.sql.exec("SELECT code, expiresAt, version FROM room").toArray()[0];
  }

  async create(code) {
    return this.ctx.blockConcurrencyWhile(async () => {
      if (this.getRoom()) return error(409, "이미 사용 중인 방 코드입니다.");

      const expiresAt = Date.now() + roomLifetimeMs;
      await this.storage.setAlarm(expiresAt);
      this.storage.transactionSync(() => {
        this.sql.exec(`
          CREATE TABLE room (code TEXT PRIMARY KEY, expiresAt INTEGER NOT NULL, version INTEGER NOT NULL);
          CREATE TABLE opinions (
            id TEXT PRIMARY KEY,
            groupNumber INTEGER NOT NULL,
            body TEXT NOT NULL,
            createdAt INTEGER NOT NULL
          );
          CREATE TABLE feedback (
            id TEXT PRIMARY KEY,
            opinionId TEXT NOT NULL REFERENCES opinions(id),
            groupNumber INTEGER NOT NULL,
            body TEXT NOT NULL,
            createdAt INTEGER NOT NULL
          );
          CREATE INDEX feedback_by_opinion ON feedback(opinionId);
        `);
        this.sql.exec("INSERT INTO room VALUES (?, ?, 0)", code, expiresAt);
      });
      return json({ code, expiresAt }, 201);
    });
  }

  snapshot(request, room) {
    const etag = `"${room.expiresAt}-${room.version}"`;
    if (request.headers.get("If-None-Match") === etag) {
      return new Response(null, { status: 304, headers: { ETag: etag, "Cache-Control": "no-store" } });
    }

    const opinions = this.sql.exec("SELECT * FROM opinions ORDER BY createdAt DESC, rowid DESC").toArray();
    const replies = this.sql.exec("SELECT * FROM feedback ORDER BY createdAt, rowid").toArray();
    const byOpinion = new Map(opinions.map(opinion => [opinion.id, []]));
    for (const { opinionId, ...reply } of replies) byOpinion.get(opinionId).push(reply);
    return json({
      code: room.code,
      expiresAt: room.expiresAt,
      opinions: opinions.map(opinion => ({ ...opinion, feedback: byOpinion.get(opinion.id) })),
    }, 200, { ETag: etag });
  }

  saveEntry(input, opinionId) {
    const { id, groupNumber } = input;
    if (typeof id !== "string" || !uuidPattern.test(id)) {
      throw new InputError("제출 번호가 올바르지 않습니다.");
    }
    if (!Number.isInteger(groupNumber) || groupNumber < 1 || groupNumber > 12) {
      throw new InputError("1~12모둠 중에서 선택해 주세요.");
    }
    const body = entryText(input.body, opinionId ? 500 : 1000);

    return this.storage.transactionSync(() => {
      if (opinionId && !this.sql.exec("SELECT 1 FROM opinions WHERE id = ?", opinionId).toArray().length) {
        return error(404, "피드백을 남길 의견을 찾을 수 없습니다.");
      }
      // These are fixed server-side table names, never user input.
      const table = opinionId ? "feedback" : "opinions";
      const existing = this.sql.exec(`SELECT * FROM ${table} WHERE id = ?`, id).toArray()[0];
      if (existing) {
        if (existing.opinionId === opinionId && existing.groupNumber === groupNumber && existing.body === body) {
          return json({ id });
        }
        return error(409, "같은 제출 번호가 이미 사용되었습니다.");
      }

      const limit = opinionId ? 240 : 80;
      if (this.sql.exec(`SELECT COUNT(*) AS count FROM ${table}`).one().count >= limit) {
        return error(409, opinionId ? "이 방의 피드백 제출 한도에 도달했습니다." : "이 방의 의견 제출 한도에 도달했습니다.");
      }

      const createdAt = Date.now();
      if (opinionId) {
        this.sql.exec("INSERT INTO feedback VALUES (?, ?, ?, ?, ?)", id, opinionId, groupNumber, body, createdAt);
      } else {
        this.sql.exec("INSERT INTO opinions VALUES (?, ?, ?, ?)", id, groupNumber, body, createdAt);
      }
      this.sql.exec("UPDATE room SET version = version + 1");
      return json({ id }, 201);
    });
  }

  async fetch(request) {
    const segments = new URL(request.url).pathname.split("/");
    if (segments[1] === "create") return this.create(segments[2]);

    // Read the room after parsing the body so that expiry is checked immediately before a write.
    try {
      const input = request.method === "POST" ? await readInput(request) : undefined;
      const room = this.getRoom();
      if (!room || room.expiresAt <= Date.now()) return error(404, "방을 찾을 수 없습니다. 코드나 이용 기한을 확인해 주세요.");
      if (request.method === "GET") return this.snapshot(request, room);
      return this.saveEntry(input, segments[5]);
    } catch (cause) {
      if (cause instanceof InputError) return error(cause.status, cause.message);
      throw cause;
    }
  }

  async alarm() {
    await this.storage.deleteAll();
  }
}
