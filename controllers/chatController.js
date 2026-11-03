const MotherProfile = require("../models/MotherProfile");
const AshaProfile = require("../models/AshaProfile");
const AshaMotherMapping = require("../models/AshaMotherMapping");
const ChatRoom = require("../models/ChatRoom");
const ChatMessage = require("../models/ChatMessage");
const { getGreeting } = require("../utils/pregnancy");
const { getAlertData } = require("../utils/alerts");
const ExpressError = require("../utils/ExpressError");

/** Mother's chat page with her assigned ASHA worker. */
module.exports.renderMotherChat = async (req, res) => {
  const profile = await MotherProfile.findByUserId(req.session.user.id);
  const { alertCount } = await getAlertData(req.session.user.id);

  if (!profile) return res.redirect("/setup-profile");

  const asha = await AshaMotherMapping.findActiveAshaForMother(profile.id);

  if (!asha) {
    return res.render("chat", {
      user: req.session.user,
      greeting: getGreeting(),
      profile,
      alertCount,
      asha: null,
      room: null,
    });
  }

  const room = await ChatRoom.getOrCreate(profile.id, asha.asha_profile_id);

  res.render("chat", {
    user: req.session.user,
    greeting: getGreeting(),
    profile,
    alertCount,
    asha,
    room,
  });
};

/** ASHA's chat page with one of her mothers. */
module.exports.renderAshaChat = async (req, res) => {
  const ashaProfile = await AshaProfile.findByUserId(req.session.user.id);
  if (!ashaProfile) return res.redirect("/asha/setup-profile");

  const hasAccess = await AshaMotherMapping.verifyAccess(ashaProfile.id, req.params.motherId);
  if (!hasAccess) throw new ExpressError(403, "You don't have access to this mother's chat.");

  const mother = await MotherProfile.findById(req.params.motherId);
  if (!mother) throw new ExpressError(404, "Mother not found.");

  const room = await ChatRoom.getOrCreate(mother.id, ashaProfile.id);

  res.render("ashaChat", {
    user: req.session.user,
    greeting: getGreeting(),
    ashaProfile,
    mother,
    room,
  });
};

module.exports.getMessages = async (req, res) => {
  const room = await ChatRoom.verifyAccess(req.params.roomId, req.session.user.id);
  if (!room) return res.status(403).json({ error: "Access denied" });

  const messages = await ChatMessage.listForRoom(req.params.roomId);
  await ChatMessage.markReadForOthers(req.params.roomId, req.session.user.id);

  res.json({ messages, currentUserId: req.session.user.id });
};

module.exports.sendMessage = async (req, res) => {
  const room = await ChatRoom.verifyAccess(req.params.roomId, req.session.user.id);
  if (!room) return res.status(403).json({ error: "Access denied" });

  const message = (req.body.message || "").trim();
  if (!message) return res.status(400).json({ error: "Empty message" });

  await ChatMessage.send(req.params.roomId, req.session.user.id, message);
  res.json({ success: true });
};
