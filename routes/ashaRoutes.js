const express = require("express");
const router = express.Router();

const ashaController = require("../controllers/ashaController");
const chatController = require("../controllers/chatController");
const wrapAsync = require("../utils/wrapAsync");
const { isLoggedIn, isAsha } = require("../middleware/auth");
const { requireApprovedAsha } = require("../middleware/ashaApproval");

// Every route here is an ASHA-only page, so guard once instead of
// repeating isLoggedIn/isAsha on each line.
router.use(isLoggedIn, isAsha);

// Reachable regardless of admin-approval status: she needs to be able
// to submit her profile, and to see why she's waiting/was rejected.
router
  .route("/setup-profile")
  .get(wrapAsync(ashaController.renderSetupProfile))
  .post(wrapAsync(ashaController.saveSetupProfile));

router.get("/pending-approval", wrapAsync(ashaController.renderPendingApproval));

// Everything below is the real dashboard — requires an approved profile.
router.use(wrapAsync(requireApprovedAsha));

router.get("/home", wrapAsync(ashaController.renderHome));

router.get("/mothers", wrapAsync(ashaController.renderMothers));
router.post("/mothers/add", wrapAsync(ashaController.addMother));
router.get("/mothers/:motherId", wrapAsync(ashaController.renderMotherDetail));

router.get("/village-mothers", wrapAsync(ashaController.renderVillageMothers));
router.post("/village-mothers/:motherId/assign", wrapAsync(ashaController.assignVillageMother));

router
  .route("/appointments")
  .get(wrapAsync(ashaController.renderAppointments))
  .post(wrapAsync(ashaController.createAppointment));
router.post("/appointments/:id/status", wrapAsync(ashaController.updateAppointmentStatus));

router.get("/chat/:motherId", wrapAsync(chatController.renderAshaChat));

module.exports = router;
