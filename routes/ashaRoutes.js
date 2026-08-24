const express = require("express");
const router = express.Router();

const ashaController = require("../controllers/ashaController");
const chatController = require("../controllers/chatController");
const wrapAsync = require("../utils/wrapAsync");
const { isLoggedIn, isAsha } = require("../middleware/auth");

// Every route here is an ASHA-only page, so guard once instead of
// repeating isLoggedIn/isAsha on each line.
router.use(isLoggedIn, isAsha);

router
  .route("/setup-profile")
  .get(wrapAsync(ashaController.renderSetupProfile))
  .post(wrapAsync(ashaController.saveSetupProfile));

router.get("/home", wrapAsync(ashaController.renderHome));

router.get("/mothers", wrapAsync(ashaController.renderMothers));
router.post("/mothers/add", wrapAsync(ashaController.addMother));
router.get("/mothers/:motherId", wrapAsync(ashaController.renderMotherDetail));

router
  .route("/appointments")
  .get(wrapAsync(ashaController.renderAppointments))
  .post(wrapAsync(ashaController.createAppointment));
router.post("/appointments/:id/status", wrapAsync(ashaController.updateAppointmentStatus));

router.get("/chat/:motherId", wrapAsync(chatController.renderAshaChat));

module.exports = router;
