const db = require("../config/db");

/** Records one approve/reject decision against an ASHA profile. */
async function log(adminId, ashaProfileId, action, reason = null) {
  await db.execute(
    "INSERT INTO admin_actions (admin_id, asha_profile_id, action, reason) VALUES (?, ?, ?, ?)",
    [adminId, ashaProfileId, action, reason]
  );
}

/** Full decision history for one ASHA, newest first — shown on her admin detail page. */
async function listForAsha(ashaProfileId) {
  const [rows] = await db.execute(
    `SELECT aa.*, a.name AS admin_name
     FROM admin_actions aa
     JOIN admins a ON a.id = aa.admin_id
     WHERE aa.asha_profile_id = ?
     ORDER BY aa.created_at DESC`,
    [ashaProfileId]
  );
  return rows;
}

module.exports = { log, listForAsha };
