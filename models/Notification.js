const db = require("../config/db");

async function create(userId, title, message) {
  await db.execute("INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)", [
    userId,
    title,
    message,
  ]);
}

module.exports = { create };
