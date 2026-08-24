const db = require("../config/db");

/** Create a user and return the new auto-increment id. */
async function create({ name, mobile, hashedPassword, role }) {
  const [result] = await db.execute(
    "INSERT INTO users(name, mobile, password, role) VALUES (?, ?, ?, ?)",
    [name, mobile, hashedPassword, role]
  );
  return result.insertId;
}

async function findByMobile(mobile) {
  const [rows] = await db.execute("SELECT * FROM users WHERE mobile = ?", [mobile]);
  return rows[0] || null;
}

async function findById(id) {
  const [rows] = await db.execute("SELECT * FROM users WHERE id = ?", [id]);
  return rows[0] || null;
}

/**
 * "Viewed" state for the latest risk assessment is persisted on
 * users.last_viewed_assessment_id (not the session) so it survives
 * logout/login — a fresh login must not bring the alert badge back for
 * an assessment the mother already looked at.
 */
async function markAssessmentViewed(userId, assessmentId) {
  await db.execute("UPDATE users SET last_viewed_assessment_id = ? WHERE id = ?", [
    assessmentId,
    userId,
  ]);
}

module.exports = { create, findByMobile, findById, markAssessmentViewed };
