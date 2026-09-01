const db = require("../config/db");

async function findByUserId(userId) {
  const [rows] = await db.execute("SELECT * FROM asha_profiles WHERE user_id = ?", [userId]);
  return rows[0] || null;
}

/** Same row, but joined with the user's name/mobile — for the admin views. */
async function findByIdWithUser(id) {
  const [rows] = await db.execute(
    `SELECT ap.*, u.name, u.mobile
     FROM asha_profiles ap
     JOIN users u ON u.id = ap.user_id
     WHERE ap.id = ?`,
    [id]
  );
  return rows[0] || null;
}

/** Insert or update an ASHA worker's profile. */
async function upsert(
  userId,
  { employee_code, district, village, health_center, qualification, phone }
) {
  const existing = await findByUserId(userId);

  if (existing) {
    if (existing.status === "rejected") {
      // Resubmitting after a rejection puts her back in the review
      // queue and clears the old verdict. Editing a profile that's
      // already 'pending' or 'approved' doesn't touch its status.
      await db.execute(
        `UPDATE asha_profiles
         SET employee_code=?, district=?, village=?, health_center=?, qualification=?, phone=?,
             status='pending', rejection_reason=NULL, reviewed_by=NULL, reviewed_at=NULL
         WHERE user_id=?`,
        [employee_code, district, village, health_center, qualification, phone, userId]
      );
    } else {
      await db.execute(
        `UPDATE asha_profiles
         SET employee_code=?, district=?, village=?, health_center=?, qualification=?, phone=?
         WHERE user_id=?`,
        [employee_code, district, village, health_center, qualification, phone, userId]
      );
    }
  } else {
    await db.execute(
      `INSERT INTO asha_profiles
         (user_id, employee_code, district, village, health_center, qualification, phone, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [userId, employee_code, district, village, health_center, qualification, phone]
    );
  }
}

/** All ASHA profiles in a given review state, newest-submitted first — admin queue/list pages. */
async function listByStatus(status) {
  const [rows] = await db.execute(
    `SELECT ap.*, u.name, u.mobile
     FROM asha_profiles ap
     JOIN users u ON u.id = ap.user_id
     WHERE ap.status = ?
     ORDER BY ap.created_at DESC`,
    [status]
  );
  return rows;
}

/** { pending, approved, rejected } counts for the admin dashboard's summary cards. */
async function countByStatus() {
  const [rows] = await db.execute("SELECT status, COUNT(*) AS count FROM asha_profiles GROUP BY status");
  const counts = { pending: 0, approved: 0, rejected: 0 };
  rows.forEach((r) => (counts[r.status] = r.count));
  return counts;
}

async function approve(id, adminId) {
  await db.execute(
    `UPDATE asha_profiles
     SET status='approved', reviewed_by=?, reviewed_at=NOW(), rejection_reason=NULL
     WHERE id=?`,
    [adminId, id]
  );
}

async function reject(id, adminId, reason) {
  await db.execute(
    `UPDATE asha_profiles
     SET status='rejected', reviewed_by=?, reviewed_at=NOW(), rejection_reason=?
     WHERE id=?`,
    [adminId, reason, id]
  );
}

module.exports = {
  findByUserId,
  findByIdWithUser,
  upsert,
  listByStatus,
  countByStatus,
  approve,
  reject,
};
