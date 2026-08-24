const db = require("../config/db");

async function listForRoom(roomId) {
  const [rows] = await db.execute(
    `SELECT cm.*, u.name AS sender_name FROM chat_messages cm
     JOIN users u ON u.id = cm.sender_id
     WHERE cm.room_id = ? ORDER BY cm.sent_at ASC`,
    [roomId]
  );
  return rows;
}

async function markReadForOthers(roomId, readerUserId) {
  await db.execute("UPDATE chat_messages SET is_read = 1 WHERE room_id = ? AND sender_id != ?", [
    roomId,
    readerUserId,
  ]);
}

async function send(roomId, senderId, message) {
  await db.execute("INSERT INTO chat_messages (room_id, sender_id, message) VALUES (?, ?, ?)", [
    roomId,
    senderId,
    message,
  ]);
}

async function countUnreadForAsha(ashaId, excludingUserId) {
  const [rows] = await db.execute(
    `SELECT COUNT(*) AS cnt
     FROM chat_messages cm
     JOIN chat_rooms cr ON cr.id = cm.room_id
     WHERE cr.asha_id = ? AND cm.sender_id != ? AND cm.is_read = 0`,
    [ashaId, excludingUserId]
  );
  return rows[0].cnt;
}

module.exports = { listForRoom, markReadForOthers, send, countUnreadForAsha };
