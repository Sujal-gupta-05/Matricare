// Shared by the login and signup scripts: JSON requests and form feedback.
const errorBox = document.getElementById("formError");

export async function postJson(url, body) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return { ok: response.ok, result: await response.json() };
}

// ── Messages that apply to the whole form (server errors, missing choices) ──
export function showError(message) {
  errorBox.textContent = message;
  errorBox.hidden = false;
}

export function clearError() {
  errorBox.hidden = true;
}

// ── Field-level feedback ────────────────────────────────────────────
// Marks an input invalid and points assistive tech at the message that explains it.
export function markInvalid(input, describedById = "formError") {
  input.classList.add("is-invalid");
  input.setAttribute("aria-invalid", "true");
  input.setAttribute("aria-describedby", describedById);
}

// Shows the message in the `<id>Error` element that follows the input.
export function showFieldError(input, message) {
  const feedback = document.getElementById(`${input.id}Error`);
  feedback.textContent = message;
  markInvalid(input, feedback.id);
}

function clearInvalid(input) {
  input.classList.remove("is-invalid");
  input.removeAttribute("aria-invalid");
  input.removeAttribute("aria-describedby");
}

export function clearFieldErrors(form) {
  form.querySelectorAll(".is-invalid").forEach(clearInvalid);
}

// Typing in a flagged field clears its flag.
export function clearFlagOnInput(form) {
  form.addEventListener("input", (event) => {
    if (event.target.classList.contains("is-invalid")) clearInvalid(event.target);
  });
}

export function setBusy(button, isBusy, busyText, idleText) {
  button.disabled = isBusy;
  button.textContent = isBusy ? busyText : idleText;
}
