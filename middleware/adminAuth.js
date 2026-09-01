/**
 * Requires a logged-in admin session. Kept on req.session.admin — a
 * separate key from req.session.user — so an admin login can never be
 * confused with (or accidentally grant) a mother/ASHA session, and
 * vice versa.
 */
function isAdminLoggedIn(req, res, next) {
  if (req.session.admin) return next();
  res.redirect("/admin/login");
}

/** Keeps an already-logged-in admin off the admin login page. */
function isAdminLoggedOut(req, res, next) {
  if (req.session.admin) return res.redirect("/admin/dashboard");
  next();
}

module.exports = { isAdminLoggedIn, isAdminLoggedOut };
