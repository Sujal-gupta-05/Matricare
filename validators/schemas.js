/**
 * One Joi schema per form / endpoint. Used via middleware/validate.js in the routes.
 * Keep the ranges here in sync with the min/max attributes in the matching .ejs form.
 */
const Joi = require("joi");

// ── Reusable pieces ───────────────────────────────────────────────
const mobile = Joi.string()
  .trim()
  .pattern(/^[6-9]\d{9}$/)
  .messages({ "string.pattern.base": "{{#label}} must be a valid 10-digit mobile number" });

const pincode = Joi.string()
  .trim()
  .pattern(/^\d{6}$/)
  .messages({ "string.pattern.base": "{{#label}} must be exactly 6 digits" });

const requiredText = (max, label) => Joi.string().trim().min(1).max(max).required().label(label);

// optional text: "" or missing becomes null (what the DB expects)
const optionalText = (max, label) => Joi.string().trim().max(max).empty("").default(null).label(label);

const int = (min, max, label) => Joi.number().integer().min(min).max(max).required().label(label);
const num = (min, max, label) => Joi.number().min(min).max(max).required().label(label);

// ── Auth ──────────────────────────────────────────────────────────
exports.signup = Joi.object({
  name: Joi.string().trim().min(2).max(100).required().label("Name"),
  mobile: mobile.required().label("Mobile number"),
  // bcrypt only uses the first 72 bytes of a password, so cap it there
  password: Joi.string()
    .min(8)
    .max(72)
    .pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/)
    .required()
    .label("Password")
    .messages({ "string.pattern.base": "Password must contain at least one letter and one number" }),
  role: Joi.string().valid("mother", "asha").required().label("Role"),
});

// No complexity rules on login: they'd only help someone guess passwords.
exports.login = Joi.object({
  mobile: mobile.required().label("Mobile number"),
  password: Joi.string().max(72).required().label("Password"),
});

exports.adminLogin = Joi.object({
  email: Joi.string().trim().email().max(150).required().label("Email"),
  password: Joi.string().max(72).required().label("Password"),
});

// ── Mother profile ────────────────────────────────────────────────
// due_date is intentionally NOT accepted: the server calculates it from pregnancy_week.
exports.motherProfile = Joi.object({
  age: int(10, 60, "Age"),
  height: num(100, 220, "Height").precision(2),
  weight: num(30, 200, "Weight").precision(2),
  pregnancy_week: int(1, 42, "Pregnancy week"),
  blood_group: Joi.string()
    .trim()
    .uppercase()
    .valid("A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-")
    .required()
    .label("Blood group"),
  pincode: pincode.required().label("Pincode"),
  state: requiredText(100, "State"),
  district: requiredText(100, "District"),
  village: requiredText(100, "Village"),
});

// ── ASHA profile ──────────────────────────────────────────────────
exports.ashaProfile = Joi.object({
  employee_code: Joi.string()
    .trim()
    .uppercase()
    .pattern(/^[A-Z0-9-]{3,50}$/)
    .required()
    .label("Employee code")
    .messages({ "string.pattern.base": "Employee code may only contain letters, numbers and hyphens (3-50 chars)" }),
  pincode: pincode.required().label("Pincode"),
  state: requiredText(100, "State"),
  district: requiredText(100, "District"),
  village: requiredText(100, "Village"),
  health_center: requiredText(100, "Health center"),
  qualification: requiredText(100, "Qualification"),
  phone: mobile.required().label("Contact number"),
});

// ── Risk assessment (body sent by riskTracker.js to POST /predict) ──
// Ranges only reject impossible values / typos; they are NOT clinical thresholds.
exports.riskAssessment = Joi.object({
  Age: int(10, 65, "Age"),
  G: int(0, 20, "Gravida (G)"),
  P: int(0, 20, "Para (P)").max(Joi.ref("G")).messages({ "number.max": "Para (P) cannot be more than Gravida (G)" }),
  L: int(0, 20, "Living (L)"),
  A: int(0, 20, "Abortions (A)"),
  D: int(0, 20, "Deaths (D)"),
  SystolicBP: num(50, 260, "Systolic BP"),
  DiastolicBP: num(30, 160, "Diastolic BP")
    .less(Joi.ref("SystolicBP"))
    .messages({ "number.less": "Diastolic BP must be lower than Systolic BP" }),
  BodyTemp: num(90, 110, "Body temperature (°F)"),
  HeartRate: num(30, 220, "Heart rate"),
  RR: num(5, 60, "Respiratory rate"),
  RBS: num(20, 600, "Random blood sugar"),
  HB: num(2, 20, "Haemoglobin"),
  HBA1C: num(3, 15, "HbA1c"),
});

// ── ASHA actions ──────────────────────────────────────────────────
exports.addMother = Joi.object({
  mobile: mobile.required().label("Mobile number"),
});

exports.appointment = Joi.object({
  mother_id: Joi.number().integer().positive().required().label("Mother"),
  // kept as a plain "YYYY-MM-DD" string (NOT a Date) so MySQL can't shift it by a day
  appointment_date: Joi.string()
    .pattern(/^\d{4}-\d{2}-\d{2}$/)
    .required()
    .label("Appointment date")
    .custom((value, helpers) => {
      const today = new Date();
      const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(
        today.getDate()
      ).padStart(2, "0")}`;
      return value < todayStr ? helpers.message("Appointment date can't be in the past") : value;
    })
    .messages({ "string.pattern.base": "Appointment date is not valid" }),
  appointment_time: Joi.string()
    .pattern(/^([01]\d|2[0-3]):[0-5]\d$/)
    .required()
    .label("Appointment time")
    .messages({ "string.pattern.base": "Appointment time is not valid" }),
  purpose: Joi.string().trim().min(2).max(255).required().label("Purpose"),
  hospital: optionalText(255, "Hospital"),
  notes: optionalText(2000, "Notes"),
});

// 'Pending' is only ever set on creation, so it isn't a valid target here.
exports.appointmentStatus = Joi.object({
  status: Joi.string().valid("Confirmed", "Completed", "Cancelled").required().label("Status"),
});

// ── Chat ──────────────────────────────────────────────────────────
exports.chatMessage = Joi.object({
  message: Joi.string().trim().min(1).max(1000).required().label("Message"),
});

// ── Admin ─────────────────────────────────────────────────────────
exports.rejectReason = Joi.object({
  reason: Joi.string().trim().max(200).empty("").default("Not specified").label("Reason"),
});
