/* ══════════════════════════════════════════════
   ALL EXISTING FUNCTIONALITY PRESERVED EXACTLY
   New additions: validation UI, keyboard nav,
   green check, Enter key — non-breaking only
   ══════════════════════════════════════════════ */

const FIELDS = [
  "Age","G","P","L","A","D",
  "SystolicBP","DiastolicBP","BodyTemp","HeartRate","RR",
  "RBS","HB","HBA1C",
];

/* ── Live validation: green check / red error ── */
function updateFieldState(id, forceError) {
  const el = document.getElementById(id);
  if (!el) return;
  const v = el.value;
  if (forceError) {
    el.classList.add("field-error");
    el.classList.remove("field-ok");
  } else if (v !== "" && v !== null) {
    el.classList.add("field-ok");
    el.classList.remove("field-error");
  } else {
    el.classList.remove("field-ok", "field-error");
  }
}

/* Attach live listeners */
FIELDS.forEach(id => {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener("input", () => updateFieldState(id, false));
  el.addEventListener("blur", () => updateFieldState(id, false));
});

/* ── Enter key triggers prediction ── */
document.addEventListener("keydown", function(e) {
  if (e.key === "Enter" && !e.shiftKey) {
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === "INPUT") {
      e.preventDefault();
      runPrediction();
    }
  }
});

/* ── Arrow-key navigation between fields ── */
(function setupArrowNav() {
  const inputs = FIELDS.map(id => document.getElementById(id)).filter(Boolean);
  inputs.forEach((el, idx) => {
    el.addEventListener("keydown", function(e) {
      let next = null;
      const cols = getGridCols();
      if (e.key === "ArrowDown")  { e.preventDefault(); next = inputs[idx + cols] || inputs[inputs.length - 1]; }
      if (e.key === "ArrowUp")    { e.preventDefault(); next = inputs[idx - cols] || inputs[0]; }
      if (e.key === "ArrowRight") { e.preventDefault(); next = inputs[idx + 1] || inputs[idx]; }
      if (e.key === "ArrowLeft")  { e.preventDefault(); next = inputs[idx - 1] || inputs[idx]; }
      if (next) { next.focus(); next.select(); }
    });
  });

  function getGridCols() {
    const grid = document.querySelector(".fields-grid");
    if (!grid) return 3;
    const style = window.getComputedStyle(grid);
    const cols = style.gridTemplateColumns.split(" ").filter(Boolean).length;
    return cols || 3;
  }
})();

/* ══════════════════════════════════════════
   EXISTING runPrediction — UNCHANGED LOGIC,
   only UI feedback enhanced
   ══════════════════════════════════════════ */
async function runPrediction() {
  const btn = document.getElementById("submitBtn");
  const resultCard = document.getElementById("resultCard");

  /* Validate — same logic, now also sets CSS class */
  let firstError = null;
  FIELDS.forEach(f => {
    const v = document.getElementById(f).value;
    if (v === "" || v === null) {
      updateFieldState(f, true);
      if (!firstError) firstError = f;
    }
  });
  if (firstError) {
    document.getElementById(firstError).focus();
    return;
  }

  /* Loading state */
  btn.disabled = true;
  btn.classList.add("loading");
  btn.querySelector(".btn-spinner").style.display = "block";
  btn.lastChild.textContent = " Analysing…";
  resultCard.style.display = "";
  resultCard.className = "";

  const data = {};
  FIELDS.forEach(f => (data[f] = parseFloat(document.getElementById(f).value)));

  try {
    const res = await fetch("/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (json.error) throw new Error(json.error);

    const isRisk = json.prediction === 1;
    resultCard.className = isRisk ? "high-risk" : "no-risk";
    resultCard.style.display = "block";
    document.getElementById("resultIcon").textContent  = isRisk ? "⚠️" : "✅";
    document.getElementById("resultTitle").textContent = json.label;
    document.getElementById("resultSub").textContent   = isRisk
      ? "Your values suggest a higher pregnancy risk. Please consult your ASHA worker or doctor."
      : "Your values are within the range we'd expect — no risk detected right now.";

    // Members see "View in History"; guests see a sign-up prompt instead.
    const hp = document.getElementById("historyPrompt");
    if (hp) hp.style.display = "";
    const gp = document.getElementById("guestSavePrompt");
    if (gp) gp.style.display = "";

    setTimeout(() => {
      const main = document.querySelector(".main-content") || window;
      const card = document.getElementById("resultCard");
      if (main === window) {
        card.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        const cardTop = card.getBoundingClientRect().top;
        const mainTop = main.getBoundingClientRect().top;
        main.scrollBy({ top: cardTop - mainTop - 20, behavior: "smooth" });
      }
    }, 80);

  } catch (err) {
    resultCard.className = "high-risk";
    resultCard.style.display = "block";
    document.getElementById("resultIcon").textContent  = "✕";
    document.getElementById("resultTitle").textContent = "Error";
    document.getElementById("resultSub").textContent   = err.message;
  }

  btn.disabled = false;
  btn.classList.remove("loading");
  btn.querySelector(".btn-spinner").style.display = "none";
  btn.lastChild.textContent = " Run Risk Assessment";
}
/* ── Parameter help tooltips ──────────────────────────────────
   Hovering (or tapping, on touch) a field's label shows a
   plain-language explanation of what that field means.

   The tooltip is a single element appended to <body> and positioned
   with getBoundingClientRect(), so it always escapes .tracker-card's
   overflow:hidden and is clamped to stay fully on-screen even when
   the window is narrow. ── */
(function setupInfoTooltips() {
  const labels = document.querySelectorAll(".form-section label[data-tooltip]");
  if (!labels.length) return;

  const tip = document.createElement("div");
  tip.className = "param-tooltip";
  document.body.appendChild(tip);

  let activeLabel = null;

  function positionTip(label) {
    const anchor = label.querySelector(".param-name") || label;
    const margin = 10;
    const rect = anchor.getBoundingClientRect();
    const tipRect = tip.getBoundingClientRect();

    let left = rect.left + rect.width / 2 - tipRect.width / 2;
    left = Math.max(margin, Math.min(left, window.innerWidth - tipRect.width - margin));

    // Default to opening ABOVE the label, arrow pointing down onto
    // it — flip below only if there's no room above (e.g. near the
    // top of the screen). Small gap so the arrow sits right on top
    // of the label instead of floating with visible whitespace
    // between it and the text.
    const gap = 6;
    let top = rect.top - tipRect.height - gap;
    let below = false;
    if (top < margin) {
      top = rect.bottom + gap;
      below = true;
    }

    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
    // arrow-top = arrow sits at the tooltip's TOP edge, pointing up
    // at an anchor above it (used when the tooltip itself is BELOW
    // the anchor). arrow-bottom = arrow at the tooltip's BOTTOM
    // edge pointing down (used when the tooltip is ABOVE the anchor).
    tip.classList.toggle("arrow-top", below);
    tip.classList.toggle("arrow-bottom", !below);

    const arrowLeft = rect.left + rect.width / 2 - left;
    const clampedArrowLeft = Math.max(14, Math.min(arrowLeft, tipRect.width - 14));
    tip.style.setProperty("--arrow-left", `${clampedArrowLeft}px`);
  }

  function showTip(label, text) {
    activeLabel = label;
    tip.textContent = text;
    tip.classList.add("visible");
    positionTip(label);
  }

  function hideTip() {
    activeLabel = null;
    tip.classList.remove("visible");
  }

  labels.forEach((label) => {
    const text = label.getAttribute("data-tooltip");
    if (!text) return;

    label.classList.add("has-tip");
    label.setAttribute("tabindex", "0");

    label.addEventListener("mouseenter", () => showTip(label, text));
    label.addEventListener("mouseleave", hideTip);
    label.addEventListener("focus", () => showTip(label, text));
    label.addEventListener("blur", hideTip);

    // Touch/tap support: toggle open, close on outside tap.
    label.addEventListener("click", (e) => {
      e.stopPropagation();
      if (activeLabel === label) {
        hideTip();
      } else {
        showTip(label, text);
      }
    });
  });

  document.addEventListener("click", hideTip);
  window.addEventListener("scroll", () => activeLabel && positionTip(activeLabel), true);
  window.addEventListener("resize", () => activeLabel && positionTip(activeLabel));
})();