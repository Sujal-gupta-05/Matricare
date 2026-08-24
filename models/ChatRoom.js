const db = require("../config/db");

/**
 * Get (or lazily create) the chat_rooms row linking a mother and an ASHA.
 * With a UNIQUE(mother_id, asha_id) constraint, two concurrent calls can
 * both miss the SELECT and both attempt the INSERT — one wins, one now
 * gets ER_DUP_ENTRY instead of a duplicate row. That's caught below and
 * turned into a re-select instead of an error.
 */
async function getOrCreate(motherId, ashaId) {
  const [existing] = await db.execute(
    "SELECT * FROM chat_rooms WHERE mother_id = ? AND asha_id = ?",
    [motherId, ashaId]
  );
  if (existing.length > 0) return existing[0];

  try {
    const [result] = await db.execute(
      "INSERT INTO chat_rooms (mother_id, asha_id) VALUES (?, ?)",
      [motherId, ashaId]
    );
    const [rows] = await db.execute("SELECT * FROM chat_rooms WHERE id = ?", [result.insertId]);
    return rows[0];
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      const [rows] = await db.execute(
        "SELECT * FROM chat_rooms WHERE mother_id = ? AND asha_id = ?",
        [motherId, ashaId]
      );
      return rows[0];
    }
    throw err;
  }
}

/**
 * Returns the room if sessionUserId (a users.id) is one of its two
 * participants, otherwise null. Uses a LEFT JOIN on asha_profiles since
 * chat_rooms.asha_id can be NULL (ON DELETE SET NULL if the ASHA's
 * account is removed) — an INNER JOIN would silently drop those rooms
 * and make a legitimate mother lose access to her own chat history.
 */
async function verifyAccess(roomId, sessionUserId) {
  const [rows] = await db.execute(
    `SELECT cr.*, mp.user_id AS mother_user_id, ap.user_id AS asha_user_id
     FROM chat_rooms cr
     JOIN mother_profiles mp ON mp.id = cr.mother_id
     LEFT JOIN asha_profiles ap ON ap.id = cr.asha_id
     WHERE cr.id = ?`,
    [roomId]
  );
  if (rows.length === 0) return null;

  const room = rows[0];
  const isParticipant =
    room.mother_user_id === sessionUserId || room.asha_user_id === sessionUserId;
  return isParticipant ? room : null;
}

module.exports = { getOrCreate, verifyAccess };
