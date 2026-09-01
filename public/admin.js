// ── Dashboard tabs (Pending / Approved / Rejected) ──────────────────
document.querySelectorAll(".admin-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".admin-tab").forEach((t) => t.classList.remove("active"));
    document.querySelectorAll(".admin-tab-panel").forEach((p) => p.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById(tab.dataset.panel).classList.add("active");
  });
});

// ── Reject modal: fills the hidden form's action + shows a reason box ──
const rejectOverlay = document.getElementById("rejectModal");
const rejectForm = document.getElementById("rejectForm");
const rejectNameEl = document.getElementById("rejectAshaName");

document.querySelectorAll("[data-reject-url]").forEach((btn) => {
  btn.addEventListener("click", () => {
    rejectForm.action = btn.dataset.rejectUrl;
    rejectNameEl.textContent = btn.dataset.rejectName || "this ASHA";
    rejectOverlay.classList.add("open");
    document.getElementById("rejectReason").value = "";
    document.getElementById("rejectReason").focus();
  });
});

document.querySelectorAll("[data-close-modal]").forEach((el) => {
  el.addEventListener("click", () => rejectOverlay.classList.remove("open"));
});
