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

    // Session expired mid-use — send the user back to login instead of
    // trying (and failing) to parse an error as a prediction result.
    if (res.status === 401) {
      window.location.replace("/login");
      return;
    }

    const json = await res.json();
    if (json.error) throw new Error(json.error);

    const isRisk = json.prediction === 1;
    resultCard.className = isRisk ? "high-risk" : "no-risk";
    resultCard.style.display = "block";
    document.getElementById("resultIcon").textContent  = isRisk ? "⚠️" : "✅";
    document.getElementById("resultTitle").textContent = json.label;
    document.getElementById("valSafe").textContent     = json.probability.no_risk + "%";
    document.getElementById("valDanger").textContent   = json.probability.high_risk + "%";

    const hp = document.getElementById("historyPrompt");
    if (hp) hp.style.display = "";

    setTimeout(() => {
      document.getElementById("barSafe").style.width   = json.probability.no_risk + "%";
      document.getElementById("barDanger").style.width = json.probability.high_risk + "%";
    }, 60);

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