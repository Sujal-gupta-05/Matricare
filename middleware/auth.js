const ExpressError = require("../utils/ExpressError");

/**
 * Requires a logged-in session. Anonymous visitors are sent to /login.
 */
function isLoggedIn(req, res, next) {
  if (req.session.user) return next();
  res.redirect("/login");
}

/**
 * Keeps already-logged-in users off /login and /signup by bouncing them
 * straight to their dashboard.
 */
function isLoggedOut(req, res, next) {
  if (req.session.user) {
    return res.redirect(req.session.user.role === "asha" ? "/asha/home" : "/home");
  }
  next();
}

/**
 * Restricts a route to the "mother" role. Requires isLoggedIn to have run
 * first so req.session.user is guaranteed to exist.
 */
function isMother(req, res, next) {
  if (req.session.user.role === "mother") return next();
  next(new ExpressError(403, "This page is only available to mothers."));
}

/**
 * Restricts a route to the "asha" role. Requires isLoggedIn to have run
 * first so req.session.user is guaranteed to exist.
 */
function isAsha(req, res, next) {
  if (req.session.user.role === "asha") return next();
  next(new ExpressError(403, "This page is only available to ASHA workers."));
}

/**
 * For the public pages (risk assessment, nutrition, yoga): lets anonymous
 * visitors AND mothers through. Guests get no session and nothing about them
 * is ever written to the database.
 *
 * ASHA workers have their own dashboard, so one who lands here is sent
 * back to it instead of seeing the mother/guest layout.
 */
function allowGuest(req, res, next) {
  if (req.session.user && req.session.user.role === "asha") {
    return res.redirect("/asha/home");
  }
  next();
}

module.exports = { isLoggedIn, isLoggedOut, isMother, isAsha, allowGuest };
