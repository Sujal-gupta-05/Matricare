const express = require("express");
const router = express.Router();

const authController = require("../controllers/authController");
const wrapAsync = require("../utils/wrapAsync");
const validate = require("../middleware/validate");
const schemas = require("../validators/schemas");
const { isLoggedOut } = require("../middleware/auth");

router.get("/signup", isLoggedOut, authController.renderSignup);
router.post("/signup", validate(schemas.signup), wrapAsync(authController.signup));

router.get("/login", isLoggedOut, authController.renderLogin);
router.post("/login", validate(schemas.login), wrapAsync(authController.login));

router.get("/logout", authController.logout);

module.exports = router;
