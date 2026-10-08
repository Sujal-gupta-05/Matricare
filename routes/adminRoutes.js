const express = require("express");
const router = express.Router();

const adminController = require("../controllers/adminController");
const wrapAsync = require("../utils/wrapAsync");
const validate = require("../middleware/validate");
const schemas = require("../validators/schemas");
const { isAdminLoggedIn, isAdminLoggedOut } = require("../middleware/adminAuth");

router.get("/login", isAdminLoggedOut, adminController.renderLogin);
router.post(
  "/login",
  isAdminLoggedOut,
  validate(schemas.adminLogin, {
    onError: (req, res, msg) => res.render("adminLogin", { error: msg }),
  }),
  wrapAsync(adminController.login)
);
router.get("/logout", adminController.logout);

// Everything below requires an active admin session.
router.use(isAdminLoggedIn);

router.get("/dashboard", wrapAsync(adminController.renderDashboard));
router.get("/asha/:id", wrapAsync(adminController.renderAshaDetail));
router.post("/asha/:id/approve", wrapAsync(adminController.approveAsha));
router.post("/asha/:id/reject", validate(schemas.rejectReason), wrapAsync(adminController.rejectAsha));

module.exports = router;
