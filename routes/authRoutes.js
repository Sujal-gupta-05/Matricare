const express = require("express");
const router = express.Router();

const authController = require("../controllers/authController");
const { isLoggedOut } = require("../middleware/auth");

router.get("/signup", isLoggedOut, authController.renderSignup);
router.post("/signup", authController.signup);

router.get("/login", isLoggedOut, authController.renderLogin);
router.post("/login", authController.login);

router.get("/logout", authController.logout);

module.exports = router;
