const RiskAssessment = require("../models/RiskAssessment");
const { countAlerts } = require("./alertEngine");
const logger = require("./logger");

/**
 * Sidebar alert badge count for a mother, based on her latest risk
 * assessment. Returns 0 once that exact assessment has already been
 * viewed on the /alerts page (see users.last_viewed_assessment_id).
 */
async function getAlertData(userId) {
  try {
    const latestAssessment = await RiskAssessment.latestForUser(userId);
    let alertCount = countAlerts(latestAssessment);

    if (
      latestAssessment &&
      latestAssessment.last_viewed_assessment_id === latestAssessment.id
    ) {
      alertCount = 0;
    }

    return { latestAssessment, alertCount };
  } catch (err) {
    logger.error({ err }, "getAlertData failed");
    return { latestAssessment: null, alertCount: 0 };
  }
}

module.exports = { getAlertData };
