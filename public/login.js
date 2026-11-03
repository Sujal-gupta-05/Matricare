// Login: posts to /login; the server answers with { redirect } or { error }.
import { postJson, showError, clearError, markInvalid, clearFieldErrors, clearFlagOnInput, setBusy } from "./authForm.js";

const form = document.getElementById("loginForm");
const submitButton = document.getElementById("submitBtn");
const mobileInput = document.getElementById("pw-mobile");
const passwordInput = document.getElementById("pw-pass");

async function handleSubmit(event) {
  event.preventDefault();
  clearError();
  clearFieldErrors(form);

  const mobile = mobileInput.value.trim();
  const password = passwordInput.value;
  if (!mobile || !password) {
    showError("Please enter your mobile number and password.");
    if (!mobile) markInvalid(mobileInput);
    if (!password) markInvalid(passwordInput);
    (mobile ? passwordInput : mobileInput).focus();
    return;
  }

  setBusy(submitButton, true, "Signing in…", "Sign In");
  try {
    const { ok, result } = await postJson("/login", { mobile, password });
    if (ok && result.redirect) {
      window.location.href = result.redirect;
      return;
    }
    showError(result.error || "Login Failed");
  } catch {
    showError("Login Failed");
  }
  setBusy(submitButton, false, "", "Sign In");
}

form.addEventListener("submit", handleSubmit);
clearFlagOnInput(form);
