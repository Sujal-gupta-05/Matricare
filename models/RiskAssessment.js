const db = require("../config/db");
const logger = require("../utils/logger");

async function latestForUser(userId) {
  const [rows] = await db.execute(
    `SELECT ra.*, u.last_viewed_assessment_id
     FROM risk_assessments ra
     JOIN users u ON u.id = ra.user_id
     WHERE ra.user_id = ?
     ORDER BY ra.assessed_at DESC
     LIMIT 1`,
    [userId]
  );
  return rows[0] || null;
}

async function historyForUser(userId) {
  const [rows] = await db.execute(
      `SELECT * FROM risk_assessments
       WHERE user_id = ?
       ORDER BY assessed_at DESC
       LIMIT 30`,
      [userId]
  );

  return rows.slice().reverse();
}

/**
 * Persist a model prediction and keep mother_profiles.risk_status in sync
 * in the same transaction. mother_profiles.risk_status is a denormalized
 * field the old schema never kept in sync — nothing wrote to it after
 * initial profile creation. TiDB has no triggers, so the sync happens
 * here, wrapped in a transaction with the risk_assessments INSERT, so the
 * two writes succeed or fail together.
 *
 * If the write fails, the model result the caller already has is still
 * valid to show the user — this only logs the persistence failure rather
 * than throwing, matching the original "don't fail the request" behavior.
 */
async function recordAssessment(userId, formBody, prediction) {
  const b = formBody;
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    await conn.execute(
      `INSERT INTO risk_assessments
        (user_id, age, gravida, para, living, abortion, death,
         systolic_bp, diastolic_bp, body_temp, heart_rate, rr,
         rbs, hb, hba1c,
         prediction, risk_label, prob_no_risk, prob_high_risk)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        userId,
        b.Age, b.G, b.P, b.L, b.A, b.D,
        b.SystolicBP, b.DiastolicBP, b.BodyTemp, b.HeartRate, b.RR,
        b.RBS, b.HB, b.HBA1C,
        prediction.prediction,
        prediction.label,
        prediction.probability?.no_risk ?? null,
        prediction.probability?.high_risk ?? null,
      ]
    );

    await conn.execute("UPDATE mother_profiles SET risk_status = ? WHERE user_id = ?", [
      prediction.label,
      userId,
    ]);

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    logger.error({ err }, "Failed to save risk assessment");
  } finally {
    conn.release();
  }
}

module.exports = { latestForUser, historyForUser, recordAssessment };
