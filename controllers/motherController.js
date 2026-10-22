const axios = require("axios");

const MotherProfile = require("../models/MotherProfile");
const RiskAssessment = require("../models/RiskAssessment");
const Appointment = require("../models/Appointment");
const { getGreeting } = require("../utils/pregnancy");
const { getAlertData } = require("../utils/alerts");
const { generateAlerts, getThresholds } = require("../utils/alertEngine");
const User = require("../models/User");

module.exports.renderSetupProfile = async (req, res) => {
  const profile = await MotherProfile.findByUserId(req.session.user.id);
  const { alertCount } = await getAlertData(req.session.user.id);

  res.render("setUpProfile", {
    user: req.session.user,
    greeting: getGreeting(),
    profile,
    editing: req.query.edit === "true",
    alertCount,
  });
};

module.exports.saveSetupProfile = async (req, res) => {
  try {
    await MotherProfile.upsert(req.session.user.id, req.body);
    res.redirect("/home");
  } catch (err) {
    console.error(err);
    // mother_profiles.user_id is UNIQUE — a double-submit race can hit
    // ER_DUP_ENTRY even though we just checked "no existing row". Treat
    // it as a harmless already-saved outcome rather than an error.
    if (err.code === "ER_DUP_ENTRY") {
      return res.redirect("/home");
    }
    res.send("Profile Save Failed");
  }
};

module.exports.renderHome = async (req, res) => {
  try {
    const profile = await MotherProfile.findByUserId(req.session.user.id);
    const { alertCount } = await getAlertData(req.session.user.id);

    res.render("home", {
      user: req.session.user,
      profile,
      greeting: getGreeting(),
      alertCount,
    });
  } catch (err) {
    console.error("HOME ERROR", err);
    res.send(err.message);
  }
};

/**
 * Shared view data for the three public pages (yoga, nutrition, risk
 * tracker). A guest has no session, so everything about them is null/0 and
 * NOTHING is read from or written to the database for them.
 */
async function publicPageData(req) {
  const sessionUser = req.session.user;
  if (!sessionUser) {
    return { user: null, isGuest: true, profile: null, greeting: getGreeting(), alertCount: 0 };
  }
  const profile = await MotherProfile.findByUserId(sessionUser.id);
  const { alertCount } = await getAlertData(sessionUser.id);
  return { user: sessionUser, isGuest: false, profile, greeting: getGreeting(), alertCount };
}

module.exports.renderYoga = async (req, res) => {
  res.render("yogaAndExercises", await publicPageData(req));
};

module.exports.renderNutrition = async (req, res) => {
  res.render("nutrition", await publicPageData(req));
};

module.exports.renderRiskTracker = async (req, res) => {
  res.render("riskTracker", await publicPageData(req));
};

// /tracker is a legacy URL kept working for anyone with it bookmarked.
module.exports.redirectLegacyTracker = (req, res) => res.redirect("/riskTracker");

module.exports.renderAlerts = async (req, res) => {
  try {
    const profile = await MotherProfile.findByUserId(req.session.user.id);
    const latestAssessment = await RiskAssessment.latestForUser(req.session.user.id);
    const alerts = generateAlerts(latestAssessment);

    // Was this exact assessment already looked at on a previous visit to
    // this page (even in an earlier login session)? If so, the warning
    // cards/summary shouldn't show again — the reference table still
    // reflects the real status of every parameter either way.
    const alreadyViewed =
      !!latestAssessment &&
      latestAssessment.last_viewed_assessment_id === latestAssessment.id;

    // The mother is looking at these alerts right now — persist that
    // against her user row (not the session) so it survives logout/login,
    // and clears the sidebar badge here and on every other page.
    if (latestAssessment && !alreadyViewed) {
      await User.markAssessmentViewed(req.session.user.id, latestAssessment.id);
    }

    res.render("alerts", {
      user: req.session.user,
      profile,
      greeting: getGreeting(),
      latestAssessment,
      alerts,
      alertCount: 0,
      alreadyViewed,
      thresholds: getThresholds(),
    });
  } catch (err) {
    console.error("ALERTS ERROR:", err);
    res.status(500).send("Could not load alerts.");
  }
};

// The 14 clinical values the model expects. Only these are forwarded.
const PREDICT_FIELDS = [
  "Age", "G", "P", "L", "A", "D",
  "SystolicBP", "DiastolicBP", "BodyTemp", "HeartRate", "RR",
  "RBS", "HB", "HBA1C",
];

/**
 * Proxy /predict to the Python model server.
 *
 * Open to guests. The result is only SAVED when the request comes from a
 * logged-in mother; for a guest (or anyone else) the answer is returned to
 * the browser and then forgotten — no database write, no session data.
 */
module.exports.predict = async (req, res) => {
  // Whitelist + validate: the endpoint is public, so don't pass arbitrary
  // JSON through to the model server.
  const input = {};
  for (const field of PREDICT_FIELDS) {
    const value = Number(req.body?.[field]);
    if (req.body?.[field] === "" || req.body?.[field] === null || !Number.isFinite(value)) {
      return res.status(400).json({ error: `Please enter a valid number for ${field}.` });
    }
    input[field] = value;
  }

  let response;
  try {
    const modelServiceUrl = process.env.MODEL_SERVICE_URL || "http://127.0.0.1:5001";
    response = await axios.post(`${modelServiceUrl}/predict`, input);
  } catch (err) {
    return res.status(503).json({
      error: "Model server unavailable. It may still be starting — try again in a moment.",
    });
  }

  // Persist only for a logged-in mother. Best-effort so a transient DB
  // hiccup doesn't hide a result the user is waiting on.
  const sessionUser = req.session.user;
  if (sessionUser && sessionUser.role === "mother") {
    await RiskAssessment.recordAssessment(sessionUser.id, input, response.data);
  }

  res.json(response.data);
};

module.exports.renderHistory = async (req, res) => {
  try {
    const profile = await MotherProfile.findByUserId(req.session.user.id);
    const { alertCount } = await getAlertData(req.session.user.id);
    const assessments = await RiskAssessment.historyForUser(req.session.user.id);

    res.render("history", {
      user: req.session.user,
      profile,
      greeting: getGreeting(),
      assessments,
      alertCount,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Could not load history.");
  }
};

module.exports.renderAppointments = async (req, res) => {
  try {
    const profile = await MotherProfile.findByUserId(req.session.user.id);
    const { alertCount } = await getAlertData(req.session.user.id);
    const appointments = profile ? await Appointment.listForMother(profile.id) : [];

    res.render("appointments", {
      user: req.session.user,
      greeting: getGreeting(),
      profile,
      alertCount,
      appointments,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send(err.message);
  }
};
