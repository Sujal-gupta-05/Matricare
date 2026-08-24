const express = require("express");
const router = express.Router();

const chatController = require("../controllers/chatController");
const wrapAsync = require("../utils/wrapAsync");
const { isLoggedIn } = require("../middleware/auth");

router.get("/:roomId/messages", isLoggedIn, wrapAsync(chatController.getMessages));
router.post("/:roomId/send", isLoggedIn, wrapAsync(chatController.sendMessage));

module.exports = router;
