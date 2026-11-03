const bcrypt = require("bcrypt");

const User = require("../models/User");
const MotherProfile = require("../models/MotherProfile");
const AshaProfile = require("../models/AshaProfile");

module.exports.renderSignup = (req, res) => {
  res.render("signup");
};

module.exports.renderLogin = (req, res) => {
  res.render("login");
};

module.exports.signup = async (req, res) => {
  // req.body has already been validated + cleaned by validate(schemas.signup)
  const { name, mobile, password, role } = req.body;
  const hashedPassword = await bcrypt.hash(password, 10);

  let userId;
  try {
    userId = await User.create({ name, mobile, hashedPassword, role });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res
        .status(409)
        .json({ error: "This mobile number is already registered. Please log in instead." });
    }
    throw err; // anything else -> central error handler (generic message + logged)
  }

  // Auto-login right after signup — create the session immediately
  // instead of sending the new user to /login to sign in again.
  req.session.user = { id: userId, name, role };

  const redirect = role === "asha" ? "/asha/setup-profile" : "/setup-profile";
  res.json({ success: true, redirect });
};

module.exports.login = async (req, res) => {
  const { mobile, password } = req.body;
  const user = await User.findByMobile(mobile);

  if (!user) {
    return res.status(401).json({ error: "User Not Found" });
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    return res.status(401).json({ error: "Incorrect Password" });
  }

  req.session.user = { id: user.id, name: user.name, role: user.role };

  if (user.role === "asha") {
    const ashaProfile = await AshaProfile.findByUserId(user.id);
    if (!ashaProfile) return res.json({ redirect: "/asha/setup-profile" });
    return res.json({
      redirect: ashaProfile.status === "approved" ? "/asha/home" : "/asha/pending-approval",
    });
  }

  const motherProfile = await MotherProfile.findByUserId(user.id);
  return res.json({ redirect: motherProfile ? "/home" : "/setup-profile" });
};

module.exports.logout = (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err); // logged + generic message by the central handler

    // Belt-and-braces: also drop the (now meaningless) session cookie
    // from the browser so nothing lingers client-side after logout.
    res.clearCookie("connect.sid");
    res.redirect("/?loggedout=1");
  });
};
