const express = require("express");
const router = express.Router();

const adminController = require("../controllers/adminController");
const wrapAsync = require("../utils/wrapAsync");
const { isAdminLoggedIn, isAdminLoggedOut } = require("../middleware/adminAuth");

router.get("/login", isAdminLoggedOut, adminController.renderLogin);
router.post("/login", isAdminLoggedOut, wrapAsync(adminController.login));
router.get("/logout", adminController.logout);

// Everything below requires an active admin session.
router.use(isAdminLoggedIn);

router.get("/dashboard", wrapAsync(adminController.renderDashboard));
router.get("/asha/:id", wrapAsync(adminController.renderAshaDetail));
router.post("/asha/:id/approve", wrapAsync(adminController.approveAsha));
router.post("/asha/:id/reject", wrapAsync(adminController.rejectAsha));

module.exports = router;
