/* =============================================
   MatriCare — Chat Script
   Shared by both the mother chat page and the
   ASHA chat page. Polls /api/chat/:roomId/messages
   every few seconds and posts new messages to
   /api/chat/:roomId/send.
   ============================================= */

(function () {
  const roomId = window.CHAT_ROOM_ID;
  if (!roomId) return;

  const currentUserId = window.CHAT_CURRENT_USER_ID;
  const messagesEl = document.getElementById("chatMessages");
  const form = document.getElementById("chatForm");
  const input = document.getElementById("chatInput");

  let lastCount = 0;

  function formatTime(iso) {
    return new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  }

  function render(messages) {
    if (!messages || messages.length === 0) {
      messagesEl.innerHTML = '<div class="chat-empty">No messages yet — say hello 👋</div>';
      return;
    }
    const wasAtBottom =
      messagesEl.scrollHeight - messagesEl.scrollTop - messagesEl.clientHeight < 60;

    messagesEl.innerHTML = messages
      .map((m) => {
        const mine = m.sender_id === currentUserId;
        return `<div class="msg ${mine ? "mine" : "theirs"}">
          ${escapeHtml(m.message)}
          <span class="msg-time">${mine ? "You" : m.sender_name} · ${formatTime(m.sent_at)}</span>
        </div>`;
      })
      .join("");

    if (wasAtBottom || messages.length !== lastCount) {
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }
    lastCount = messages.length;
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  async function fetchMessages() {
    try {
      const res = await fetch(`/api/chat/${roomId}/messages`);
      const data = await res.json();
      if (res.ok) render(data.messages);
    } catch (err) {
      console.error("Chat fetch error:", err);
    }
  }

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const message = input.value.trim();
      if (!message) return;
      input.value = "";
      try {
        await fetch(`/api/chat/${roomId}/send`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message }),
        });
        fetchMessages();
      } catch (err) {
        console.error("Chat send error:", err);
      }
    });
  }

  fetchMessages();
  setInterval(fetchMessages, 4000);
})();
