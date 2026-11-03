const AshaProfile = require("../models/AshaProfile");
const MotherProfile = require("../models/MotherProfile");
const AshaMotherMapping = require("../models/AshaMotherMapping");
const Appointment = require("../models/Appointment");
const RiskAssessment = require("../models/RiskAssessment");
const ChatRoom = require("../models/ChatRoom");
const ChatMessage = require("../models/ChatMessage");
const Notification = require("../models/Notification");
const User = require("../models/User");
const { getGreeting } = require("../utils/pregnancy");
const ExpressError = require("../utils/ExpressError");

// Shared by the normal page load and by a failed save. formValues = what the person had
// typed, so a failed save shows the form filled in instead of blank.
async function renderProfileForm(req, res, { error = null, formValues = null } = {}) {
  const ashaProfile = await AshaProfile.findByUserId(req.session.user.id);
  // Pre-fill Contact Number with the mobile she signed up with, so
  // she isn't asked to type the same number twice.
  const account = await User.findById(req.session.user.id);

  res.render("ashaSetupProfile", {
    user: req.session.user,
    greeting: getGreeting(),
    ashaProfile,
    signupMobile: account ? account.mobile : "",
    editing: req.query.edit === "true" || Boolean(formValues), // keep the form open on errors
    error,
    formValues,
  });
}

module.exports.renderSetupProfile = (req, res) =>
  renderProfileForm(req, res, { error: req.query.error || null });

module.exports.saveSetupProfile = async (req, res) => {
  try {
    await AshaProfile.upsert(req.session.user.id, req.body);
    const ashaProfile = await AshaProfile.findByUserId(req.session.user.id);
    // Only an approved profile gets into the real dashboard — everyone
    // else (freshly submitted, or resubmitted after a rejection) lands
    // on the "under review" page instead.
    res.redirect(ashaProfile.status === "approved" ? "/asha/home" : "/asha/pending-approval");
  } catch (err) {
    // employee_code is UNIQUE — the only expected failure here.
    if (err.code === "ER_DUP_ENTRY") {
      res.status(409);
      return renderProfileForm(req, res, {
        error: "That employee code is already registered to another account.",
        formValues: req.body, // keep everything she typed
      });
    }
    throw err; // anything else -> central error handler
  }
};

module.exports.renderPendingApproval = async (req, res) => {
  const ashaProfile = await AshaProfile.findByUserId(req.session.user.id);
  if (!ashaProfile) return res.redirect("/asha/setup-profile");
  if (ashaProfile.status === "approved") return res.redirect("/asha/home");

  res.render("ashaPendingApproval", {
    user: req.session.user,
    ashaProfile,
  });
};

module.exports.renderHome = async (req, res) => {
  const ashaProfile = await AshaProfile.findByUserId(req.session.user.id);
  if (!ashaProfile) return res.redirect("/asha/setup-profile");

  const mothers = await AshaMotherMapping.listForAshaDashboard(ashaProfile.id);
  const highRiskCount = mothers.filter((m) => m.latest_prediction === 1).length;
  const upcomingAppointments = await Appointment.countUpcomingForAsha(ashaProfile.id);
  const unreadMessages = await ChatMessage.countUnreadForAsha(
    ashaProfile.id,
    req.session.user.id
  );

  res.render("ashaHome", {
    user: req.session.user,
    greeting: getGreeting(),
    ashaProfile,
    mothers,
    totalMothers: mothers.length,
    highRiskCount,
    upcomingAppointments,
    unreadMessages,
  });
};

module.exports.renderMothers = async (req, res) => {
  const ashaProfile = await AshaProfile.findByUserId(req.session.user.id);
  if (!ashaProfile) return res.redirect("/asha/setup-profile");

  const mothers = await AshaMotherMapping.listForAshaRoster(ashaProfile.id);

  res.render("ashaMothers", {
    user: req.session.user,
    greeting: getGreeting(),
    ashaProfile,
    mothers,
    error: req.query.error,
    success: req.query.success,
  });
};

/**
 * Adding a mother to an ASHA's list. A generated-column constraint on
 * asha_mother_mapping rejects this insert/update if the mother already
 * has an active mapping with a *different* ASHA — both branches below
 * catch ER_DUP_ENTRY and explain the real reason instead of a raw 500.
 */
module.exports.addMother = async (req, res) => {
  try {
    const { mobile } = req.body;
    const ashaProfile = await AshaProfile.findByUserId(req.session.user.id);
    if (!ashaProfile) return res.redirect("/asha/setup-profile");

    const motherUser = await User.findByMobile(mobile);
    if (!motherUser || motherUser.role !== "mother") {
      return redirectMothers(res, "error", "No mother account found with that mobile number.");
    }

    const motherProfile = await MotherProfile.findByUserId(motherUser.id);
    if (!motherProfile) {
      return redirectMothers(res, "error", "This mother hasn't completed her pregnancy profile yet.");
    }

    const existingMap = await AshaMotherMapping.findMapping(ashaProfile.id, motherProfile.id);

    try {
      if (existingMap) {
        if (existingMap.status === "active") {
          return redirectMothers(res, "error", "This mother is already in your list.");
        }
        await AshaMotherMapping.reactivate(existingMap.id);
      } else {
        await AshaMotherMapping.create(ashaProfile.id, motherProfile.id);
      }
    } catch (mapErr) {
      if (mapErr.code === "ER_DUP_ENTRY") {
        return redirectMothers(
          res,
          "error",
          "This mother is already assigned to another ASHA worker."
        );
      }
      throw mapErr;
    }

    await ChatRoom.getOrCreate(motherProfile.id, ashaProfile.id);
    await Notification.create(
      motherUser.id,
      "ASHA Assigned",
      `${req.session.user.name} is now your ASHA worker and can view your health logs.`
    );

    redirectMothers(res, "success", `${motherUser.name} has been added to your list.`);
  } catch (err) {
    req.log.error({ err }, "addMother failed");
    redirectMothers(res, "error", "Something went wrong. Please try again.");
  }
};

function redirectMothers(res, key, message) {
  res.redirect(`/asha/mothers?${key}=${encodeURIComponent(message)}`);
}

/**
 * "Village Mothers" — every mother registered in this ASHA's village, with
 * whether she's unassigned, already mine, or assigned to another ASHA.
 */
module.exports.renderVillageMothers = async (req, res) => {
  const ashaProfile = await AshaProfile.findByUserId(req.session.user.id);
  if (!ashaProfile) return res.redirect("/asha/setup-profile");

  const scope = req.query.scope === "pincode" ? "pincode" : "village";
  const filter = ["all", "unassigned", "mine", "other"].includes(req.query.status)
    ? req.query.status
    : "all";

  const all = await AshaMotherMapping.listInAshaArea(ashaProfile, scope);
  const counts = {
    all: all.length,
    unassigned: all.filter((m) => m.assignment === "unassigned").length,
    mine: all.filter((m) => m.assignment === "mine").length,
    other: all.filter((m) => m.assignment === "other").length,
  };
  const mothers = filter === "all" ? all : all.filter((m) => m.assignment === filter);
  const missingLocation = await AshaMotherMapping.countMothersWithoutLocation();

  res.render("ashaVillageMothers", {
    user: req.session.user,
    greeting: getGreeting(),
    ashaProfile,
    mothers,
    counts,
    areaScope: scope, // not "scope": EJS reserves that name as an internal option
    filter,
    missingLocation,
    error: req.query.error,
    success: req.query.success,
  });
};

/** One-click "Assign to me" for an unassigned mother in the ASHA's own village. */
module.exports.assignVillageMother = async (req, res) => {
  const back = (key, msg) =>
    res.redirect(
      `/asha/village-mothers?scope=${req.body.scope === "pincode" ? "pincode" : "village"}` +
        `&status=${encodeURIComponent(req.body.status || "all")}&${key}=${encodeURIComponent(msg)}`
    );

  try {
    const ashaProfile = await AshaProfile.findByUserId(req.session.user.id);
    if (!ashaProfile) return res.redirect("/asha/setup-profile");

    const motherProfile = await MotherProfile.findById(req.params.motherId);
    if (!motherProfile) return back("error", "Mother not found.");

    // Only mothers from her own village can be claimed from this page —
    // the pincode view is read-only so ASHAs don't poach across villages.
    const inVillage = await AshaMotherMapping.motherInAshaVillage(ashaProfile, motherProfile.id);
    if (!inVillage) return back("error", "This mother doesn't live in your village.");

    const existingMap = await AshaMotherMapping.findMapping(ashaProfile.id, motherProfile.id);
    try {
      if (existingMap) {
        if (existingMap.status === "active") return back("error", "This mother is already in your list.");
        await AshaMotherMapping.reactivate(existingMap.id);
      } else {
        await AshaMotherMapping.create(ashaProfile.id, motherProfile.id);
      }
    } catch (mapErr) {
      // uq_one_active_asha_per_mother — another ASHA claimed her first.
      if (mapErr.code === "ER_DUP_ENTRY") {
        return back("error", "This mother was just assigned to another ASHA worker.");
      }
      throw mapErr;
    }

    await ChatRoom.getOrCreate(motherProfile.id, ashaProfile.id);
    await Notification.create(
      motherProfile.user_id,
      "ASHA Assigned",
      `${req.session.user.name} is now your ASHA worker and can view your health logs.`
    );

    back("success", `${motherProfile.name} has been added to your list.`);
  } catch (err) {
    req.log.error({ err }, "assignVillageMother failed");
    back("error", "Something went wrong. Please try again.");
  }
};

module.exports.renderMotherDetail = async (req, res) => {
  const motherId = req.params.motherId;
  const ashaProfile = await AshaProfile.findByUserId(req.session.user.id);
  if (!ashaProfile) return res.redirect("/asha/setup-profile");

  const hasAccess = await AshaMotherMapping.verifyAccess(ashaProfile.id, motherId);
  if (!hasAccess) throw new ExpressError(403, "You don't have access to this mother's records.");

  const mother = await MotherProfile.findById(motherId);
  if (!mother) throw new ExpressError(404, "Mother not found.");

  const assessments = await RiskAssessment.historyForUser(mother.user_id);
  const appointments = await Appointment.listForAshaAndMother(motherId, ashaProfile.id);

  res.render("ashaMotherDetail", {
    user: req.session.user,
    greeting: getGreeting(),
    ashaProfile,
    mother,
    assessments,
    appointments,
  });
};

module.exports.renderAppointments = async (req, res) => {
  const ashaProfile = await AshaProfile.findByUserId(req.session.user.id);
  if (!ashaProfile) return res.redirect("/asha/setup-profile");

  const mothers = await AshaMotherMapping.listNamesForAsha(ashaProfile.id);
  const appointments = await Appointment.listForAsha(ashaProfile.id);

  res.render("ashaAppointments", {
    user: req.session.user,
    greeting: getGreeting(),
    ashaProfile,
    mothers,
    appointments,
    error: req.query.error,
    success: req.query.success,
    presetMotherId: req.query.mother_id || null,
  });
};

module.exports.createAppointment = async (req, res) => {
  try {
    const { mother_id, appointment_date, appointment_time, purpose, hospital, notes } = req.body;
    const ashaProfile = await AshaProfile.findByUserId(req.session.user.id);
    if (!ashaProfile) return res.redirect("/asha/setup-profile");

    const hasAccess = await AshaMotherMapping.verifyAccess(ashaProfile.id, mother_id);
    if (!hasAccess) {
      return res.redirect("/asha/appointments?error=" + encodeURIComponent("Invalid mother selected."));
    }

    await Appointment.create({
      motherId: mother_id,
      ashaId: ashaProfile.id,
      appointment_date,
      appointment_time,
      purpose,
      hospital,
      notes,
    });

    const motherProfile = await MotherProfile.findById(mother_id);
    if (motherProfile) {
      await Notification.create(
        motherProfile.user_id,
        "New Appointment",
        `Your ASHA worker scheduled a check-up on ${appointment_date} at ${appointment_time}.`
      );
    }

    res.redirect("/asha/appointments?success=" + encodeURIComponent("Appointment scheduled."));
  } catch (err) {
    req.log.error({ err }, "createAppointment failed");
    res.redirect("/asha/appointments?error=" + encodeURIComponent("Could not schedule appointment."));
  }
};

module.exports.updateAppointmentStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const ashaProfile = await AshaProfile.findByUserId(req.session.user.id);
    if (!ashaProfile) return res.redirect("/asha/setup-profile");

    const appointment = await Appointment.findByIdForAsha(req.params.id, ashaProfile.id);
    if (!appointment) {
      return res.redirect("/asha/appointments?error=" + encodeURIComponent("Appointment not found."));
    }

    await Appointment.updateStatus(req.params.id, status);

    const motherProfile = await MotherProfile.findById(appointment.mother_id);
    if (motherProfile) {
      await Notification.create(
        motherProfile.user_id,
        "Appointment Update",
        `Your appointment on ${appointment.appointment_date} is now marked as ${status}.`
      );
    }

    res.redirect("/asha/appointments?success=" + encodeURIComponent("Appointment updated."));
  } catch (err) {
    req.log.error({ err }, "updateAppointmentStatus failed");
    res.redirect("/asha/appointments?error=" + encodeURIComponent("Could not update appointment."));
  }
};
