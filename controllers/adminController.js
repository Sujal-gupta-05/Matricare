const bcrypt = require("bcrypt");

const Admin = require("../models/Admin");
const AshaProfile = require("../models/AshaProfile");
const AshaMotherMapping = require("../models/AshaMotherMapping");
const AdminAction = require("../models/AdminAction");
const Notification = require("../models/Notification");
const ExpressError = require("../utils/ExpressError");

module.exports.renderLogin = (req, res) => {
  res.render("adminLogin", { error: null });
};

module.exports.login = async (req, res) => {
  const { email, password } = req.body;
  const admin = await Admin.findByEmail(email);

  // Same generic message whether the email doesn't exist or the
  // password is wrong — don't reveal which one it was.
  if (!admin || !(await bcrypt.compare(password, admin.password))) {
    return res.render("adminLogin", { error: "Invalid email or password." });
  }

  req.session.admin = { id: admin.id, name: admin.name, email: admin.email };
  res.redirect("/admin/dashboard");
};

module.exports.logout = (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error(err);
      return res.send("Error logging out");
    }
    res.clearCookie("connect.sid");
    res.redirect("/admin/login");
  });
};

module.exports.renderDashboard = async (req, res) => {
  const [pending, approved, rejected, counts] = await Promise.all([
    AshaProfile.listByStatus("pending"),
    AshaProfile.listByStatus("approved"),
    AshaProfile.listByStatus("rejected"),
    AshaProfile.countByStatus(),
  ]);

  res.render("adminDashboard", {
    admin: req.session.admin,
    pending,
    approved,
    rejected,
    counts,
    success: req.query.success || null,
  });
};

module.exports.renderAshaDetail = async (req, res) => {
  const ashaProfile = await AshaProfile.findByIdWithUser(req.params.id);
  if (!ashaProfile) throw new ExpressError(404, "ASHA profile not found");

  // Only an approved ASHA can actually have mothers assigned, but the
  // mapping table has no such rows for a pending/rejected profile anyway —
  // this just avoids a pointless query for those cases.
  const mothers =
    ashaProfile.status === "approved"
      ? await AshaMotherMapping.listForAshaRoster(ashaProfile.id)
      : [];

  const history = await AdminAction.listForAsha(ashaProfile.id);

  res.render("adminAshaDetail", {
    admin: req.session.admin,
    ashaProfile,
    mothers,
    history,
  });
};

module.exports.approveAsha = async (req, res) => {
  const ashaProfile = await AshaProfile.findByIdWithUser(req.params.id);
  if (!ashaProfile) throw new ExpressError(404, "ASHA profile not found");

  await AshaProfile.approve(ashaProfile.id, req.session.admin.id);
  await AdminAction.log(req.session.admin.id, ashaProfile.id, "approved");
  await Notification.create(
    ashaProfile.user_id,
    "You're verified!",
    "Your ASHA worker registration has been approved. You can now log in and start adding mothers to your care list."
  );

  res.redirect(`/admin/dashboard?success=${encodeURIComponent(`${ashaProfile.name} approved.`)}`);
};

module.exports.rejectAsha = async (req, res) => {
  const reason = (req.body.reason || "").trim() || "Not specified";
  const ashaProfile = await AshaProfile.findByIdWithUser(req.params.id);
  if (!ashaProfile) throw new ExpressError(404, "ASHA profile not found");

  await AshaProfile.reject(ashaProfile.id, req.session.admin.id, reason);
  await AdminAction.log(req.session.admin.id, ashaProfile.id, "rejected", reason);
  await Notification.create(
    ashaProfile.user_id,
    "Registration needs attention",
    `Your ASHA worker registration wasn't approved. Reason: ${reason}. You can update your profile and resubmit it for review.`
  );

  res.redirect(`/admin/dashboard?success=${encodeURIComponent(`${ashaProfile.name} rejected.`)}`);
};
