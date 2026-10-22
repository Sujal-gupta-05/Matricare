const express = require("express");
const router = express.Router();

const motherController = require("../controllers/motherController");
const chatController = require("../controllers/chatController");
const wrapAsync = require("../utils/wrapAsync");
const { isLoggedIn, isMother, allowGuest } = require("../middleware/auth");
const rateLimit = require("../utils/rateLimit");

// This router is mounted at bare "/" (alongside auth & the landing page),
// so guards are applied per-route rather than with a blanket router.use —
// a blanket guard here would also intercept requests meant for other
// routers mounted at "/", such as /login and /signup.
const guard = [isLoggedIn, isMother];

router
  .route("/setup-profile")
  .get(guard, wrapAsync(motherController.renderSetupProfile))
  .post(guard, wrapAsync(motherController.saveSetupProfile));

router.get("/home", guard, wrapAsync(motherController.renderHome));
// ── Public pages: no account needed ─────────────────────────────────
// Guests can use the risk assessment and read the yoga / nutrition guides.
// Logged-in mothers get the same pages inside their normal layout, and only
// their assessments are saved to history.
router.get("/yogaAndExercises", allowGuest, wrapAsync(motherController.renderYoga));
router.get("/nutrition", allowGuest, wrapAsync(motherController.renderNutrition));
router.get("/riskTracker", allowGuest, wrapAsync(motherController.renderRiskTracker));
router.get("/tracker", allowGuest, motherController.redirectLegacyTracker);

// Open endpoint → capped per IP (see utils/rateLimit.js).
const predictLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 60,
  message: "Too many assessments from this connection. Please wait a few minutes and try again.",
});
router.post("/predict", predictLimiter, wrapAsync(motherController.predict));

// ── Members only ────────────────────────────────────────────────────
router.get("/alerts", guard, wrapAsync(motherController.renderAlerts));
router.get("/history", guard, wrapAsync(motherController.renderHistory));
router.get("/appointments", guard, wrapAsync(motherController.renderAppointments));
router.get("/chat", guard, wrapAsync(chatController.renderMotherChat));

module.exports = router;
