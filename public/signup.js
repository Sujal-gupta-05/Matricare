// Signup: a three-step form (role, details, password) that posts to /signup.
import { postJson, showError, clearError, showFieldError, clearFieldErrors, clearFlagOnInput, setBusy } from "./authForm.js";

const STEP_TEXT = {
  1: ["Create your account", "Start your maternal care journey with MatriCare."],
  2: ["Tell us about yourself", "We'll personalise your experience."],
  3: ["Secure your account", "Choose a strong password to keep your data safe."],
};
const STRENGTH = [
  { label: "", tone: "" },
  { label: "Weak", tone: "weak" },
  { label: "Fair", tone: "fair" },
  { label: "Good", tone: "good" },
  { label: "Strong", tone: "strong" },
];

const form = document.getElementById("signupForm");
const createButton = document.getElementById("createAccountBtn");
const field = (id) => document.getElementById(id);
let currentStep = 1;

// ── Steps ───────────────────────────────────────────────────────────
function updateStepper(step) {
  document.querySelectorAll(".auth-steps li").forEach((item, index) => {
    const number = index + 1;
    item.classList.toggle("is-done", number < step);
    item.classList.toggle("is-current", number === step);
    if (number === step) item.setAttribute("aria-current", "step");
    else item.removeAttribute("aria-current");
  });
}

function goToStep(step) {
  clearError();
  clearFieldErrors(form);
  field(`step${currentStep}`).hidden = true;
  currentStep = step;
  field(`step${step}`).hidden = false;
  field("stepHeading").textContent = STEP_TEXT[step][0];
  field("stepSub").textContent = STEP_TEXT[step][1];
  updateStepper(step);
}

const selectedRole = () => document.querySelector('input[name="role"]:checked');

// ASHA accounts are reviewed by an admin first, so say so at the moment of choosing.
function updateRoleNote() {
  const role = selectedRole();
  field("roleNote").hidden = !(role && role.value === "asha");
}

// An error tied to one input shows under it; otherwise it goes in the form-level alert.
function failOn(inputId, message) {
  if (!inputId) return showError(message);
  showFieldError(field(inputId), message);
  field(inputId).focus();
}

function continueFromRole() {
  if (!selectedRole()) return failOn(null, "Please select your role before continuing.");
  goToStep(2);
}

function continueFromDetails() {
  const firstName = field("firstName").value.trim();
  const lastName = field("lastName").value.trim();
  const mobile = field("mobile").value.trim();
  if (!firstName) return failOn("firstName", "Please enter your first name.");
  if (!lastName) return failOn("lastName", "Please enter your last name.");
  if (!mobile) return failOn("mobile", "Please enter your mobile number.");
  if (!/^[6-9]\d{9}$/.test(mobile)) return failOn("mobile", "Please enter a valid 10-digit Indian mobile number.");
  goToStep(3);
}

// ── Password strength ───────────────────────────────────────────────
function strengthScore(value) {
  return [value.length >= 8, /[A-Z]/.test(value), /[0-9]/.test(value), /[^A-Za-z0-9]/.test(value)].filter(Boolean).length;
}

function showStrength() {
  const value = field("newPassword").value;
  const score = strengthScore(value);
  const { label, tone } = STRENGTH[score];
  const meter = field("strengthMeter");
  meter.value = score;
  meter.className = `meter ${tone ? `is-${tone}` : ""}`;
  field("strengthLabel").textContent = value ? label : "";
}

// ── Submit ──────────────────────────────────────────────────────────
// Same rule as the server (validators/schemas.js): 8–72 characters with a letter and a number.
function isAcceptablePassword(password) {
  return password.length >= 8 && password.length <= 72 && /[A-Za-z]/.test(password) && /\d/.test(password);
}

async function createAccount() {
  const password = field("newPassword").value;
  if (password !== field("confirmPassword").value) return failOn("confirmPassword", "Passwords do not match");
  if (!isAcceptablePassword(password)) {
    return failOn("newPassword", "Password must be 8-72 characters and contain at least one letter and one number.");
  }

  const body = {
    name: `${field("firstName").value.trim()} ${field("lastName").value.trim()}`,
    mobile: field("mobile").value.trim(),
    password,
    role: selectedRole().value,
  };

  setBusy(createButton, true, "Creating account…", "Create Account");
  try {
    const { ok, result } = await postJson("/signup", body);
    if (ok && result.redirect) {
      // Signup also logs the user in on the server, so go straight into the app.
      window.location.href = result.redirect;
      return;
    }
    showError(result.error || "Signup Failed");
  } catch {
    showError("Signup Failed");
  }
  setBusy(createButton, false, "", "Create Account");
}

// Enter advances the current step instead of submitting early.
function handleSubmit(event) {
  event.preventDefault();
  clearError();
  clearFieldErrors(form);
  if (currentStep === 1) continueFromRole();
  else if (currentStep === 2) continueFromDetails();
  else createAccount();
}

// ── Wiring ──────────────────────────────────────────────────────────
form.addEventListener("submit", handleSubmit);
field("toStep2Btn").addEventListener("click", continueFromRole);
field("toStep3Btn").addEventListener("click", continueFromDetails);
field("backToStep1Btn").addEventListener("click", () => goToStep(1));
field("backToStep2Btn").addEventListener("click", () => goToStep(2));
field("newPassword").addEventListener("input", showStrength);
form.querySelectorAll('input[name="role"]').forEach((radio) => radio.addEventListener("change", updateRoleNote));
clearFlagOnInput(form);

// Arriving from a role-specific link (e.g. "Join as an ASHA Worker") pre-selects
// that role and skips straight to step 2.
const roleFromLink = new URLSearchParams(window.location.search).get("role");
if (roleFromLink === "asha" || roleFromLink === "mother") {
  field(roleFromLink === "asha" ? "roleAsha" : "rolePregnant").checked = true;
  updateRoleNote();
  goToStep(2);
}
