// Risk tracker: validates the 14 inputs, posts them to /predict and shows the result.
// Input ids are the field names the server expects.
const FIELDS = [
  "Age", "G", "P", "L", "A", "D",
  "SystolicBP", "DiastolicBP", "BodyTemp", "HeartRate", "RR",
  "RBS", "HB", "HBA1C",
];

const form = document.getElementById("trackerForm");
const submitButton = document.getElementById("submitBtn");
const submitSpinner = document.getElementById("submitSpinner");
const submitLabel = document.getElementById("submitLabel");
const resultCard = document.getElementById("resultCard");
const inputs = FIELDS.map((id) => document.getElementById(id));

const RESULT_TEXT = {
  risk: "Your values suggest a higher pregnancy risk. Please consult your ASHA worker or doctor.",
  noRisk: "Your values are within the range we'd expect — no risk detected right now.",
};

// ── Field state: green when filled, red when a required value is missing ──
function setFieldState(input, state) {
  input.classList.toggle("is-valid", state === "ok");
  input.classList.toggle("is-invalid", state === "error");
}

function refreshFieldState(input) {
  setFieldState(input, input.value !== "" ? "ok" : "none");
}

function firstEmptyInput() {
  const empty = inputs.filter((input) => input.value === "");
  empty.forEach((input) => setFieldState(input, "error"));
  return empty[0] || null;
}

// ── Request ─────────────────────────────────────────────────────────
function readValues() {
  const values = {};
  FIELDS.forEach((id, index) => (values[id] = parseFloat(inputs[index].value)));
  return values;
}

async function requestPrediction(values) {
  const res = await fetch("/predict", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(values),
  });
  const json = await res.json();
  if (json.error) throw new Error(json.error);
  return json;
}

// ── Display ─────────────────────────────────────────────────────────
function setLoading(isLoading) {
  submitButton.disabled = isLoading;
  submitSpinner.hidden = !isLoading;
  submitLabel.textContent = isLoading ? "Analysing…" : "Run Risk Assessment";
}

// kind: "risk" | "clear" | "error". Each has its own icon and wording, so an error can
// never be mistaken for a result.
function showResult(kind, title, text, probability) {
  resultCard.className = `result-panel result-${kind}`;
  document.getElementById("resultTitle").textContent = title;
  document.getElementById("resultSub").textContent = text;
  showProbability(probability);
  resultCard.hidden = false;
}

// The model reports its own probability estimate; show it as given, never recalculated.
function showProbability(probability) {
  const meta = document.getElementById("resultMeta");
  const highRisk = probability && Number(probability.high_risk);
  meta.hidden = !Number.isFinite(highRisk);
  if (!meta.hidden) meta.textContent = `Model's estimated probability of High Risk: ${highRisk.toFixed(1)}%`;
}

// Members see "View in History"; guests see a sign-up prompt instead.
function showFollowUp() {
  ["historyPrompt", "guestSavePrompt"].forEach((id) => {
    const element = document.getElementById(id);
    if (element) element.hidden = false;
  });
}

async function handleSubmit(event) {
  event.preventDefault();
  const missing = firstEmptyInput();
  if (missing) {
    missing.focus();
    return;
  }

  setLoading(true);
  resultCard.hidden = true;
  try {
    const result = await requestPrediction(readValues());
    const isRisk = result.prediction === 1;
    showResult(isRisk ? "risk" : "clear", result.label, isRisk ? RESULT_TEXT.risk : RESULT_TEXT.noRisk, result.probability);
    showFollowUp();
    resultCard.scrollIntoView({ block: "nearest" });
  } catch (error) {
    showResult("error", "Error", error.message);
  }
  setLoading(false);
}

// ── Arrow keys move between fields (up/down jump a whole row) ────────
function fieldsPerRow() {
  const firstTop = inputs[0].getBoundingClientRect().top;
  const count = inputs.filter((input) => input.getBoundingClientRect().top === firstTop).length;
  return count || 3;
}

function handleArrowKeys(event, index) {
  const step = { ArrowDown: fieldsPerRow(), ArrowUp: -fieldsPerRow(), ArrowRight: 1, ArrowLeft: -1 }[event.key];
  if (step === undefined) return;
  event.preventDefault();
  const target = inputs[index + step] || (step > 0 ? inputs[inputs.length - 1] : inputs[0]);
  target.focus();
  target.select();
}

inputs.forEach((input, index) => {
  input.addEventListener("input", () => refreshFieldState(input));
  input.addEventListener("blur", () => refreshFieldState(input));
  input.addEventListener("keydown", (event) => handleArrowKeys(event, index));
});

form.addEventListener("submit", handleSubmit);

// Plain-language help on each label (hover, keyboard focus or tap).
document.querySelectorAll('[data-bs-toggle="tooltip"]').forEach((label) => new bootstrap.Tooltip(label));
