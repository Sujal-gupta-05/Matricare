const express = require("express");
const router = express.Router();

const motherController = require("../controllers/motherController");
const chatController = require("../controllers/chatController");
const wrapAsync = require("../utils/wrapAsync");
const validate = require("../middleware/validate");
const schemas = require("../validators/schemas");
const { isLoggedIn, isMother } = require("../middleware/auth");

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
    // bad input -> back to the form with the message shown on the page
    validate(schemas.motherProfile, {
      onError: (req, res, msg) => res.redirect(`/setup-profile?edit=true&error=${encodeURIComponent(msg)}`),
    }),
    wrapAsync(motherController.saveSetupProfile)
  );

router.get("/home", guard, wrapAsync(motherController.renderHome));
router.get("/yogaAndExercises", guard, wrapAsync(motherController.renderYoga));
router.get("/nutrition", guard, wrapAsync(motherController.renderNutrition));
router.get("/riskTracker", guard, wrapAsync(motherController.renderRiskTracker));
router.get("/tracker", guard, motherController.redirectLegacyTracker);
router.get("/alerts", guard, wrapAsync(motherController.renderAlerts));
router.post("/predict", guard, validate(schemas.riskAssessment), wrapAsync(motherController.predict));
router.get("/history", guard, wrapAsync(motherController.renderHistory));
router.get("/appointments", guard, wrapAsync(motherController.renderAppointments));
router.get("/chat", guard, wrapAsync(chatController.renderMotherChat));

module.exports = router;
