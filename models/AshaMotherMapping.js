const db = require("../config/db");
const { attachCurrentWeek } = require("../utils/pregnancy");

async function verifyAccess(ashaId, motherId) {
  const [rows] = await db.execute(
    "SELECT 1 FROM asha_mother_mapping WHERE asha_id = ? AND mother_id = ? AND status = 'active'",
    [ashaId, motherId]
  );
  return rows.length > 0;
}

async function findMapping(ashaId, motherId) {
  const [rows] = await db.execute(
    "SELECT * FROM asha_mother_mapping WHERE asha_id = ? AND mother_id = ?",
    [ashaId, motherId]
  );
  return rows[0] || null;
}

async function reactivate(mappingId) {
  await db.execute(
    "UPDATE asha_mother_mapping SET status='active', assigned_date=CURDATE() WHERE id=?",
    [mappingId]
  );
}

async function create(ashaId, motherId) {
  await db.execute(
    "INSERT INTO asha_mother_mapping (asha_id, mother_id, status) VALUES (?, ?, 'active')",
    [ashaId, motherId]
  );
}

/** Mother list for the ASHA dashboard, with each mother's latest assessment. */
async function listForAshaDashboard(ashaId) {
  const [mothers] = await db.execute(
    `SELECT mp.id AS mother_id, u.name, u.mobile, mp.pregnancy_week, mp.due_date, mp.risk_status,
            (SELECT ra.risk_label FROM risk_assessments ra WHERE ra.user_id = mp.user_id ORDER BY ra.assessed_at DESC LIMIT 1) AS latest_label,
            (SELECT ra.prediction FROM risk_assessments ra WHERE ra.user_id = mp.user_id ORDER BY ra.assessed_at DESC LIMIT 1) AS latest_prediction,
            (SELECT ra.assessed_at FROM risk_assessments ra WHERE ra.user_id = mp.user_id ORDER BY ra.assessed_at DESC LIMIT 1) AS latest_assessed_at
     FROM asha_mother_mapping amm
     JOIN mother_profiles mp ON mp.id = amm.mother_id
     JOIN users u ON u.id = mp.user_id
     WHERE amm.asha_id = ? AND amm.status = 'active'
     ORDER BY latest_prediction DESC, u.name ASC`,
    [ashaId]
  );
  return mothers.map(attachCurrentWeek);
}

/** Fuller mother list (with blood group) for the ASHA "My Mothers" page. */
async function listForAshaRoster(ashaId) {
  const [mothers] = await db.execute(
    `SELECT mp.id AS mother_id, u.name, u.mobile, mp.pregnancy_week, mp.due_date, mp.blood_group,
            (SELECT ra.risk_label FROM risk_assessments ra WHERE ra.user_id = mp.user_id ORDER BY ra.assessed_at DESC LIMIT 1) AS latest_label,
            (SELECT ra.prediction FROM risk_assessments ra WHERE ra.user_id = mp.user_id ORDER BY ra.assessed_at DESC LIMIT 1) AS latest_prediction
     FROM asha_mother_mapping amm
     JOIN mother_profiles mp ON mp.id = amm.mother_id
     JOIN users u ON u.id = mp.user_id
     WHERE amm.asha_id = ? AND amm.status = 'active'
     ORDER BY u.name ASC`,
    [ashaId]
  );
  return mothers.map(attachCurrentWeek);
}

/**
 * Every mother living in the ASHA's area, with her assignment status.
 *
 * scope = "village" (default): same district + same village (case-insensitive via column collation)
 * scope = "pincode":           same pincode — wider, catches spelling variants of
 *                              the village name and neighbouring villages.
 *
 * Because uq_one_active_asha_per_mother allows at most one ACTIVE mapping per
 * mother, the LEFT JOIN below can never duplicate a mother's row.
 */
async function listInAshaArea(ashaProfile, scope = "village") {
  const whereArea =
    scope === "pincode"
      ? "mp.pincode = ?"
      : "mp.district = ? AND mp.village = ?";
  const params =
    scope === "pincode" ? [ashaProfile.pincode] : [(ashaProfile.district || "").trim(), (ashaProfile.village || "").trim()];

  const [rows] = await db.execute(
    `SELECT mp.id AS mother_id, mp.user_id, u.name, u.mobile, mp.pregnancy_week, mp.due_date,
            mp.village, mp.pincode,
            amm.asha_id AS assigned_asha_id, amm.assigned_date, asha_user.name AS assigned_asha_name,
            (SELECT ra.risk_label FROM risk_assessments ra WHERE ra.user_id = mp.user_id ORDER BY ra.assessed_at DESC LIMIT 1) AS latest_label,
            (SELECT ra.prediction FROM risk_assessments ra WHERE ra.user_id = mp.user_id ORDER BY ra.assessed_at DESC LIMIT 1) AS latest_prediction
     FROM mother_profiles mp
     JOIN users u ON u.id = mp.user_id
     LEFT JOIN asha_mother_mapping amm ON amm.mother_id = mp.id AND amm.status = 'active'
     LEFT JOIN asha_profiles ap ON ap.id = amm.asha_id
     LEFT JOIN users asha_user ON asha_user.id = ap.user_id
     WHERE ${whereArea}
     ORDER BY (amm.asha_id IS NULL) DESC, latest_prediction DESC, u.name ASC`,
    params
  );

  return rows.map((r) => {
    let assignment = "unassigned";
    if (r.assigned_asha_id !== null) {
      assignment = r.assigned_asha_id === ashaProfile.id ? "mine" : "other";
    }
    return attachCurrentWeek({ ...r, assignment });
  });
}

/** How many mothers have no location saved yet (so they can't show up in any ASHA's area). */
async function countMothersWithoutLocation() {
  const [rows] = await db.execute(
    `SELECT COUNT(*) AS n FROM mother_profiles
     WHERE village IS NULL OR village = '' OR district IS NULL OR district = ''`
  );
  return rows[0].n;
}

/** Does this mother live in the ASHA's village? Used to guard the "assign to me" action. */
async function motherInAshaVillage(ashaProfile, motherId) {
  const [rows] = await db.execute(
    `SELECT 1 FROM mother_profiles
     WHERE id = ? AND district = ? AND village = ?`,
    [motherId, (ashaProfile.district || "").trim(), (ashaProfile.village || "").trim()]
  );
  return rows.length > 0;
}

/** Mother names for populating an appointment-scheduling dropdown. */
async function listNamesForAsha(ashaId) {
  const [rows] = await db.execute(
    `SELECT mp.id AS mother_id, u.name FROM asha_mother_mapping amm
     JOIN mother_profiles mp ON mp.id = amm.mother_id
     JOIN users u ON u.id = mp.user_id
     WHERE amm.asha_id = ? AND amm.status = 'active' ORDER BY u.name ASC`,
    [ashaId]
  );
  return rows;
}

/** The mother's currently-assigned ASHA worker (for the chat page). */
async function findActiveAshaForMother(motherId) {
  const [rows] = await db.execute(
    `SELECT amm.*, ap.id AS asha_profile_id, ap.health_center, ap.phone, u.name AS asha_name
     FROM asha_mother_mapping amm
     JOIN asha_profiles ap ON ap.id = amm.asha_id
     JOIN users u ON u.id = ap.user_id
     WHERE amm.mother_id = ? AND amm.status = 'active'
     ORDER BY amm.assigned_date DESC LIMIT 1`,
    [motherId]
  );
  return rows[0] || null;
}

module.exports = {
  verifyAccess,
  findMapping,
  reactivate,
  create,
  listForAshaDashboard,
  listForAshaRoster,
  listNamesForAsha,
  listInAshaArea,
  countMothersWithoutLocation,
  motherInAshaVillage,
  findActiveAshaForMother,
};
