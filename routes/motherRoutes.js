const express = require("express");
const router = express.Router();

const motherController = require("../controllers/motherController");
const chatController = require("../controllers/chatController");
const wrapAsync = require("../utils/wrapAsync");
const validate = require("../middleware/validate");
const schemas = require("../validators/schemas");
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
  .post(
    guard,
    validate(schemas.motherProfile, {
      onError: (req, res, msg) =>
        res.redirect(`/setup-profile?edit=true&error=${encodeURIComponent(msg)}`),
    }),
    wrapAsync(motherController.saveSetupProfile)
  );

router.get("/home", guard, wrapAsync(motherController.renderHome));

// Public pages: no account needed
router.get("/yogaAndExercises", allowGuest, wrapAsync(motherController.renderYoga));
router.get("/nutrition", allowGuest, wrapAsync(motherController.renderNutrition));
router.get("/riskTracker", allowGuest, wrapAsync(motherController.renderRiskTracker));
router.get("/tracker", allowGuest, motherController.redirectLegacyTracker);

// Open endpoint → capped per IP
const predictLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 60,
  message:
    "Too many assessments from this connection. Please wait a few minutes and try again.",
});

router.post(
  "/predict",
  predictLimiter,
  validate(schemas.riskAssessment),
  wrapAsync(motherController.predict)
);

// Members only
router.get("/alerts", guard, wrapAsync(motherController.renderAlerts));

router.get("/history", guard, wrapAsync(motherController.renderHistory));
router.get("/appointments", guard, wrapAsync(motherController.renderAppointments));
router.get("/chat", guard, wrapAsync(chatController.renderMotherChat));

module.exports = router;
