const db = require("../config/db");
const { attachCurrentWeek } = require("../utils/pregnancy");

async function findByUserId(userId) {
  const [rows] = await db.execute("SELECT * FROM mother_profiles WHERE user_id = ?", [
    userId,
  ]);
  return rows[0] ? attachCurrentWeek(rows[0]) : null;
}

async function findById(id) {
  const [rows] = await db.execute(
    `SELECT mp.*, u.name, u.mobile
     FROM mother_profiles mp
     JOIN users u ON u.id = mp.user_id
     WHERE mp.id = ?`,
    [id]
  );
  return rows[0] ? attachCurrentWeek(rows[0]) : null;
}

/**
 * Insert or update the mother's profile. mother_profiles.user_id is
 * UNIQUE, so a race between two concurrent submits (double-click, retried
 * request) can hit ER_DUP_ENTRY on the INSERT branch even though the
 * initial SELECT found nothing — treated by the caller as "already saved".
 */
async function upsert(
  userId,
  { age, height, weight, pregnancy_week, due_date, blood_group, pincode, state, district, village }
) {
  const [existing] = await db.execute("SELECT id FROM mother_profiles WHERE user_id = ?", [
    userId,
  ]);

  // Trim so "  Sultanwind " and "Sultanwind" match the ASHA's village.
  const clean = (v) => (typeof v === "string" ? v.trim() || null : v ?? null);
  pincode = clean(pincode);
  state = clean(state);
  district = clean(district);
  village = clean(village);

  if (existing.length > 0) {
    await db.execute(
      `UPDATE mother_profiles
       SET age=?, height=?, weight=?, pregnancy_week=?, due_date=?, blood_group=?,
           pincode=?, state=?, district=?, village=?
       WHERE user_id=?`,
      [age, height, weight, pregnancy_week, due_date, blood_group, pincode, state, district, village, userId]
    );
  } else {
    await db.execute(
      `INSERT INTO mother_profiles
         (user_id, age, height, pregnancy_week, due_date, blood_group, weight, pincode, state, district, village)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, age, height, pregnancy_week, due_date, blood_group, weight, pincode, state, district, village]
    );
  }
}

async function updateRiskStatus(userId, riskLabel) {
  await db.execute("UPDATE mother_profiles SET risk_status = ? WHERE user_id = ?", [
    riskLabel,
    userId,
  ]);
}

module.exports = { findByUserId, findById, upsert, updateRiskStatus };
