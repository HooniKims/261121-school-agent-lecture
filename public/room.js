const byId = id => document.getElementById(id);
const joinForm = byId("join-form");
const codeInput = byId("code");
const createButton = byId("create");
const opinionForm = byId("opinion-form");
const opinionList = byId("opinions");
const codePattern = /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{10}$/;
const dateTime = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Seoul",
});
const pollInterval = 8000;
const cards = new Map();
const drafts = new WeakMap();
let currentRoom;
let joining = false;

function formatCode(code) {
  return `${code.slice(0, 5)}-${code.slice(5)}`;
}

function normalizeCode(text) {
  return text.trim().toUpperCase().replace(/[\s-]/g, "");
}

function setStatus(element, message = "", isError = false) {
  if (element.textContent !== message) element.textContent = message;
  element.toggleAttribute("data-error", isError);
}

function timeLabel(element, timestamp) {
  element.dateTime = new Date(timestamp).toISOString();
  element.textContent = dateTime.format(timestamp);
}

async function request(path, { payload, signal, etag } = {}) {
  const headers = new Headers();
  if (etag) headers.set("If-None-Match", etag);
  if (payload) headers.set("Content-Type", "application/json");
  const timeLimit = AbortSignal.timeout(12000);
  const response = await fetch(path, {
    method: payload ? "POST" : "GET",
    body: payload && JSON.stringify(payload),
    headers,
    signal: signal ? AbortSignal.any([signal, timeLimit]) : timeLimit,
    cache: "no-store",
  });
  if (response.status === 304) return {};
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const error = new Error(data?.message || "강의실 연결에 문제가 생겼습니다. 잠시 뒤 다시 시도해 주세요.");
    error.status = response.status;
    throw error;
  }
  return { data, etag: response.headers.get("ETag") };
}

function fillGroups(select, preferred = "") {
  select.add(new Option("모둠 선택", ""));
  for (let number = 1; number <= 12; number++) {
    select.add(new Option(`${number}모둠`, String(number)));
  }
  select.value = preferred;
}

function updateCount(form) {
  const field = form.elements.body;
  form.querySelector(".count").textContent = `${field.value.length.toLocaleString("ko-KR")} / ${field.maxLength.toLocaleString("ko-KR")}자`;
}

function addFeedback(card, feedback) {
  if (card.feedback.has(feedback.id)) return;
  card.feedback.add(feedback.id);
  const item = document.createElement("li");
  const group = document.createElement("strong");
  group.textContent = `${feedback.groupNumber}모둠`;
  const body = document.createElement("p");
  body.className = "feedback-body";
  body.textContent = feedback.body;
  item.append(group, body);
  card.list.append(item);
}

function buildOpinion(opinion) {
  const element = byId("opinion-template").content.firstElementChild.cloneNode(true);
  element.querySelector("h3").textContent = `${opinion.groupNumber}모둠`;
  element.querySelector(".opinion-body").textContent = opinion.body;
  timeLabel(element.querySelector("time"), opinion.createdAt);

  const form = element.querySelector("form");
  const count = form.querySelector(".count");
  count.id = `count-${opinion.id}`;
  form.elements.body.setAttribute("aria-describedby", `${count.id} privacy`);
  fillGroups(form.elements.groupNumber, opinionForm.elements.groupNumber.value);
  configureForm(form, `/opinions/${opinion.id}/feedback`, "피드백을 보냈습니다.");

  return { element, list: element.querySelector(".feedback-list"), feedback: new Set() };
}

function renderBoard(opinions) {
  byId("board-count").textContent = `총 ${opinions.length}개`;
  byId("empty").hidden = opinions.length !== 0;
  // The API returns newest first. Insert new cards in reverse order and leave open forms in place.
  for (const opinion of [...opinions].reverse()) {
    let card = cards.get(opinion.id);
    if (!card) {
      card = buildOpinion(opinion);
      cards.set(opinion.id, card);
      opinionList.prepend(card.element);
    }
    for (const feedback of opinion.feedback) addFeedback(card, feedback);
    card.element.querySelector(".feedback-count").textContent = opinion.feedback.length;
  }
}

function refreshBoard(room, announce = false) {
  if (room.pending) return room.pending;
  const status = byId("board-status");
  room.pending = (async () => {
    try {
      const { data, etag } = await request(room.path, { signal: room.controller.signal, etag: room.etag });
      if (room !== currentRoom) return;
      if (data) {
        renderBoard(data.opinions);
        room.etag = etag;
      }
      if (announce || status.hasAttribute("data-error")) {
        setStatus(status, data ? "최신 의견을 불러왔습니다." : "새 의견이나 피드백이 없습니다.");
      }
    } catch (error) {
      if (room !== currentRoom) return;
      if (error.status === 404) {
        showEntry("방 이용이 끝났거나 방을 찾을 수 없습니다.", true);
      } else {
        setStatus(status, "의견을 불러오지 못했습니다. 연결을 확인한 뒤 새로고침해 주세요.", true);
      }
    } finally {
      room.pending = null;
    }
  })();
  return room.pending;
}

function showRoom(data, etag) {
  const { code, expiresAt, opinions } = data;
  currentRoom = { code, path: `/api/rooms/${code}`, controller: new AbortController(), etag };
  history.replaceState(null, "", `#${code}`);
  byId("entry").hidden = true;
  setStatus(byId("entry-status"));
  byId("room").hidden = false;
  byId("room-code").textContent = formatCode(code);
  byId("expiry").textContent = `${dateTime.format(expiresAt)}까지 이용할 수 있습니다.`;
  renderBoard(opinions);
  byId("room-title").focus();
}

function showEntry(message, isError = false) {
  const previous = currentRoom;
  currentRoom = undefined;
  previous?.controller.abort();
  history.replaceState(null, "", location.pathname + location.search);
  byId("room").hidden = true;
  byId("share-fallback").hidden = true;
  setStatus(byId("room-status"));
  setStatus(byId("board-status"));
  opinionList.replaceChildren();
  cards.clear();
  opinionForm.reset();
  drafts.delete(opinionForm);
  const submit = opinionForm.querySelector("button");
  submit.disabled = false;
  updateCount(opinionForm);
  setStatus(opinionForm.querySelector(".status"));
  byId("entry").hidden = false;
  setStatus(byId("entry-status"), message, isError);
  codeInput.value = "";
  codeInput.focus();
}

async function enterRoom(code) {
  if (joining) return;
  const status = byId("entry-status");
  if (code && !codePattern.test(code)) {
    setStatus(status, "전달받은 방 코드 10자리를 확인해 주세요.", true);
    codeInput.focus();
    return;
  }

  const joinButton = joinForm.querySelector("button");
  joining = true;
  createButton.disabled = true;
  joinButton.disabled = true;
  setStatus(status, code ? "방에 들어가는 중입니다." : "방을 만드는 중입니다.");
  try {
    if (code) {
      const { data, etag } = await request(`/api/rooms/${code}`);
      showRoom(data, etag);
    } else {
      const { data } = await request("/api/rooms", { payload: {} });
      showRoom({ ...data, opinions: [] });
    }
  } catch (error) {
    setStatus(status, error.status ? error.message : "강의실에 연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요.", true);
    (code ? codeInput : createButton).focus();
  } finally {
    joining = false;
    createButton.disabled = false;
    joinButton.disabled = false;
  }
}

function configureForm(form, route, successMessage) {
  form.elements.body.addEventListener("input", () => updateCount(form));
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const room = currentRoom;
    const submit = form.querySelector("button");
    if (!room || submit.disabled) return;
    const status = form.querySelector(".status");
    const groupNumber = Number(form.elements.groupNumber.value);
    const body = form.elements.body.value.trim();
    if (!body) {
      setStatus(status, "내용을 입력해 주세요.", true);
      form.elements.body.focus();
      return;
    }

    const previous = drafts.get(form);
    const id = previous?.body === body && previous.groupNumber === groupNumber
      ? previous.id
      : crypto.randomUUID();
    drafts.set(form, { id, groupNumber, body });
    submit.disabled = true;
    setStatus(status, "저장하는 중입니다.");
    try {
      await request(room.path + route, { payload: { id, groupNumber, body }, signal: room.controller.signal });
      if (room !== currentRoom) return;
      drafts.delete(form);
      if (form.elements.body.value.trim() === body) form.elements.body.value = "";
      updateCount(form);
      setStatus(status, successMessage);
      // A poll already in flight may have read the board before this write.
      await room.pending;
      if (room === currentRoom) await refreshBoard(room);
    } catch (error) {
      if (room !== currentRoom) return;
      setStatus(status, error.status ? error.message : "저장 여부를 확인하지 못했습니다. 같은 내용으로 다시 시도해 주세요.", true);
    } finally {
      if (room === currentRoom) submit.disabled = false;
    }
  });
}

async function shareRoom() {
  const room = currentRoom;
  if (!room) return;
  const url = new URL("/room.html", location.origin);
  url.hash = room.code;
  const input = byId("share-url");
  input.value = url.href;
  try {
    await navigator.clipboard.writeText(url.href);
    if (room !== currentRoom) return;
    byId("share-fallback").hidden = true;
    setStatus(byId("room-status"), "참여 링크를 복사했습니다.");
  } catch {
    if (room !== currentRoom) return;
    byId("share-fallback").hidden = false;
    input.focus();
    input.select();
    setStatus(byId("room-status"), "선택된 링크를 복사해 공유하세요.");
  }
}

fillGroups(opinionForm.elements.groupNumber);
configureForm(opinionForm, "/opinions", "모둠 의견을 올렸습니다.");
joinForm.addEventListener("submit", event => {
  event.preventDefault();
  const code = normalizeCode(codeInput.value);
  if (code) enterRoom(code);
  else setStatus(byId("entry-status"), "방 코드를 입력해 주세요.", true);
});
createButton.addEventListener("click", () => enterRoom());
byId("leave").addEventListener("click", () => showEntry());
byId("share").addEventListener("click", shareRoom);
byId("refresh").addEventListener("click", async () => {
  const room = currentRoom;
  if (!room) return;
  await room.pending;
  if (room === currentRoom) refreshBoard(room, true);
});
document.querySelector(".skip").addEventListener("click", event => {
  event.preventDefault();
  byId("main").focus();
});
setInterval(() => {
  if (currentRoom && !document.hidden) refreshBoard(currentRoom);
}, pollInterval);
document.addEventListener("visibilitychange", () => {
  if (currentRoom && !document.hidden) refreshBoard(currentRoom);
});

function enterSharedRoom() {
  const fragment = location.hash.slice(1);
  if (!fragment || fragment === "main" || joining) return;
  const code = normalizeCode(fragment);
  if (code === currentRoom?.code) return;
  if (currentRoom) showEntry();
  codeInput.value = fragment;
  if (code) enterRoom(code);
}

window.addEventListener("hashchange", enterSharedRoom);
enterSharedRoom();
