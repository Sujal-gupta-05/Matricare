const db = require("../config/db");

async function findByUserId(userId) {
  const [rows] = await db.execute("SELECT * FROM asha_profiles WHERE user_id = ?", [userId]);
  return rows[0] || null;
}

/** Insert or update an ASHA worker's profile. */
async function upsert(
  userId,
  { employee_code, district, village, health_center, qualification, phone }
) {
  const existing = await findByUserId(userId);

  if (existing) {
    await db.execute(
      `UPDATE asha_profiles
       SET employee_code=?, district=?, village=?, health_center=?, qualification=?, phone=?
       WHERE user_id=?`,
      [employee_code, district, village, health_center, qualification, phone, userId]
    );
  } else {
    await db.execute(
      `INSERT INTO asha_profiles (user_id, employee_code, district, village, health_center, qualification, phone)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [userId, employee_code, district, village, health_center, qualification, phone]
    );
  }
}

module.exports = { findByUserId, upsert };
