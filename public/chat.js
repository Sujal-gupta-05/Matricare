// Chat for the mother and ASHA pages: polls for messages and posts new ones.
const POLL_MS = 4000;
const NEAR_BOTTOM_PX = 60;

const root = document.getElementById("chatRoot");
const list = document.getElementById("chatMessages");
const form = document.getElementById("chatForm");
const input = document.getElementById("chatInput");
const status = document.getElementById("chatStatus");
const roomId = root ? root.dataset.roomId : null;
const currentUserId = root ? Number(root.dataset.userId) : null;
let renderedCount = 0;

// ── Server requests ─────────────────────────────────────────────────
async function fetchMessages() {
  const res = await fetch(`/api/chat/${roomId}/messages`);
  if (!res.ok) throw new Error("Could not load messages");
  const data = await res.json();
  return data.messages || [];
}

async function postMessage(message) {
  const res = await fetch(`/api/chat/${roomId}/send`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message }),
  });
  if (!res.ok) throw new Error("Could not send message");
}

// ── Display ─────────────────────────────────────────────────────────
function formatTime(iso) {
  return new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

function buildMessage(message) {
  const isMine = message.sender_id === currentUserId;
  const bubble = document.createElement("div");
  bubble.className = `msg ${isMine ? "mine" : "theirs"}`;
  bubble.append(message.message);

  const meta = document.createElement("span");
  meta.className = "msg-time";
  meta.textContent = `${isMine ? "You" : message.sender_name} · ${formatTime(message.sent_at)}`;
  bubble.append(meta);
  return bubble;
}

function showStatus(text) {
  status.textContent = text || "";
  status.hidden = !text;
}

function renderEmpty() {
  const empty = document.createElement("p");
  empty.className = "chat-empty";
  empty.textContent = "No messages yet. Say hello.";
  list.replaceChildren(empty);
}

function render(messages) {
  if (messages.length === 0) return renderEmpty();
  const wasNearBottom = list.scrollHeight - list.scrollTop - list.clientHeight < NEAR_BOTTOM_PX;
  list.replaceChildren(...messages.map(buildMessage));
  if (wasNearBottom || messages.length !== renderedCount) list.scrollTop = list.scrollHeight;
  renderedCount = messages.length;
}

// ── Actions ─────────────────────────────────────────────────────────
async function refresh() {
  try {
    render(await fetchMessages());
    showStatus("");
  } catch {
    showStatus("Couldn't load messages. Retrying…");
  }
}

async function handleSubmit(event) {
  event.preventDefault();
  const message = input.value.trim();
  if (!message) return;
  input.value = "";
  try {
    await postMessage(message);
    showStatus("");
    refresh();
  } catch {
    input.value = message;
    showStatus("Message not sent. Please try again.");
  }
}

if (root) {
  form.addEventListener("submit", handleSubmit);
  refresh();
  setInterval(refresh, POLL_MS);
}
