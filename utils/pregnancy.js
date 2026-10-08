"use strict";

/** Time-of-day greeting shown in the dashboard header. */
function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

/**
 * Pregnancy week is entered once at profile setup and, previously, just
 * sat there forever — it never advanced as real time passed. due_date is
 * derived from that same week at save time (see the auto-calc script in
 * setUpProfile.ejs: due_date = today + (40 - week) * 7 days), so the
 * *current* week can always be recovered from due_date on every read.
 * That keeps the number correct on every login/page view without a
 * cron job or an extra column.
 */
function computeCurrentWeek(dueDate) {
  if (!dueDate) return null;

  const due = new Date(dueDate);
  const today = new Date();
  due.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);

  const msPerDay = 24 * 60 * 60 * 1000;
  const daysRemaining = Math.round((due - today) / msPerDay);
  let week = Math.round(40 - daysRemaining / 7);

  if (week < 1) week = 1;
  if (week > 42) week = 42;
  return week;
}

/**
 * Mutates (and returns) a mother_profiles row so its pregnancy_week always
 * reflects "today", not just the value typed in at setup time.
 */
function attachCurrentWeek(profile) {
  if (profile && profile.due_date) {
    profile.pregnancy_week = computeCurrentWeek(profile.due_date);
  }
  return profile;
}

/**
 * Expected due date (as a plain "YYYY-MM-DD" string) for a given pregnancy week:
 * today + (40 - week) * 7 days. Calculated on the server so the browser can't fake it.
 * Kept as a string (not a Date) so MySQL can't shift it by a day because of time zones.
 */
function dueDateFromWeek(week) {
  const d = new Date();
  d.setDate(d.getDate() + (40 - Number(week)) * 7);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

module.exports = { getGreeting, computeCurrentWeek, attachCurrentWeek, dueDateFromWeek };
