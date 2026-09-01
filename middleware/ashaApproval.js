const AshaProfile = require("../models/AshaProfile");

/**
 * Gates the real ASHA dashboard (home, mothers, appointments, chat)
 * behind admin approval. Must run after isLoggedIn + isAsha.
 *
 * - No profile yet          → send her to finish setup-profile first.
 * - Profile is pending/rejected → send her to the "under review" page.
 * - Profile is approved      → let her through, and attach the row to
 *   req.ashaProfile so downstream controllers can reuse it instead of
 *   querying it again.
 *
 * Deliberately re-checks the database on every request instead of
 * trusting anything cached in the session, so approval takes effect
 * immediately — an ASHA doesn't have to log out/in again the moment
 * an admin approves her.
 */
async function requireApprovedAsha(req, res, next) {
  const ashaProfile = await AshaProfile.findByUserId(req.session.user.id);

  if (!ashaProfile) return res.redirect("/asha/setup-profile");
  if (ashaProfile.status !== "approved") return res.redirect("/asha/pending-approval");

  req.ashaProfile = ashaProfile;
  next();
}

module.exports = { requireApprovedAsha };
