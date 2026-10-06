const db = require("../config/db");

async function create({ motherId, ashaId, appointment_date, appointment_time, purpose, hospital, notes }) {
  await db.execute(
    `INSERT INTO appointments (mother_id, asha_id, appointment_date, appointment_time, purpose, hospital, notes, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending')`,
    [motherId, ashaId, appointment_date, appointment_time, purpose, hospital, notes]
  );
}

async function findByIdForAsha(id, ashaId) {
  const [rows] = await db.execute("SELECT * FROM appointments WHERE id = ? AND asha_id = ?", [
    id,
    ashaId,
  ]);
  return rows[0] || null;
}

async function updateStatus(id, status) {
  await db.execute("UPDATE appointments SET status = ? WHERE id = ?", [status, id]);
}

async function listForAsha(ashaId) {
  const [rows] = await db.execute(
    `SELECT a.*, u.name AS mother_name, u.mobile AS mother_mobile
     FROM appointments a
     JOIN mother_profiles mp ON mp.id = a.mother_id
     JOIN users u ON u.id = mp.user_id
     WHERE a.asha_id = ?
     ORDER BY a.appointment_date DESC, a.appointment_time DESC`,
    [ashaId]
  );
  return rows;
}

// async function listForAshaAndMother(motherId, ashaId, limit = 10) {
//   const [rows] = await db.execute(
//     `SELECT * FROM appointments WHERE mother_id = ? AND asha_id = ? ORDER BY appointment_date DESC, appointment_time DESC LIMIT ?`,
//     [motherId, ashaId, limit]
//   );
//   return rows;
// }
async function listForAshaAndMother(motherId, ashaId, limit = 10) {
  const safeLimit = Math.max(1, Math.min(100, Number.parseInt(limit, 10) || 10));
  const [rows] = await db.execute(
    `SELECT * FROM appointments WHERE mother_id = ? AND asha_id = ? ORDER BY appointment_date DESC, appointment_time DESC LIMIT ${safeLimit}`,
    [motherId, ashaId]
  );
  return rows;
}

/**
 * appointments.asha_id can be NULL (ON DELETE SET NULL), so an inner join
 * to asha_profiles would silently drop any appointment whose ASHA account
 * was later removed — a mother would lose visibility into her own past
 * checkups. Views should guard `asha_name` with a fallback such as
 * "ASHA no longer available".
 */
async function listForMother(motherId) {
  const [rows] = await db.execute(
    `SELECT a.*, u.name AS asha_name, ap.phone AS asha_phone
     FROM appointments a
     LEFT JOIN asha_profiles ap ON ap.id = a.asha_id
     LEFT JOIN users u ON u.id = ap.user_id
     WHERE a.mother_id = ?
     ORDER BY a.appointment_date DESC, a.appointment_time DESC`,
    [motherId]
  );
  return rows;
}

async function countUpcomingForAsha(ashaId) {
  const [rows] = await db.execute(
    `SELECT COUNT(*) AS cnt FROM appointments
     WHERE asha_id = ? AND status IN ('Pending','Confirmed') AND appointment_date >= CURDATE()`,
    [ashaId]
  );
  return rows[0].cnt;
}

module.exports = {
  create,
  findByIdForAsha,
  updateStatus,
  listForAsha,
  listForAshaAndMother,
  listForMother,
  countUpcomingForAsha,
};
