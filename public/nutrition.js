// Nutrition page: trimester guide and "craving swap" drawer.
import { esc } from "./dom.js";
import { trimesterData, foodsToAvoid, cravingData } from "./nutritionData.js";

const ORDINAL = { 1: "1st", 2: "2nd", 3: "3rd" };

const trimCards = document.querySelectorAll(".trim-card");
const detailSection = document.getElementById("detailSection");
const cravingResult = document.getElementById("cravingResult");

// ── Trimester panels ────────────────────────────────────────────────
function overviewHtml(n, data) {
  return `
    <div class="alert alert-info">
      <strong>Primary nutritional focus — ${ORDINAL[n]} trimester:</strong> ${esc(data.focus)}
    </div>
    <div class="row g-3">
      <div class="col-sm-6"><div class="card card-body">
        <div class="text-meta">Extra Calories / Day</div>
        <div class="fs-5 fw-semibold">${esc(data.calories)}</div>
      </div></div>
      <div class="col-sm-6"><div class="card card-body">
        <div class="text-meta">Weight Gain Guide</div>
        <div class="fs-5 fw-semibold">${esc(data.weight)}</div>
      </div></div>
    </div>`;
}

function listWithNoteHtml(category, title, items, noteLabel, note) {
  return `
    <div class="row g-3">
      <div class="col-md-6"><div class="card card-body h-100">
        <div class="text-meta">${esc(category)}</div>
        <h3 class="h6">${esc(title)}</h3>
        <ul class="mb-0 ps-3">${items.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
      </div></div>
      <div class="col-md-6"><div class="card card-body h-100">
        <div class="text-meta">${esc(noteLabel)}</div>
        <p class="mb-0">${esc(note)}</p>
      </div></div>
    </div>`;
}

function guidanceHtml(n, heading, text) {
  return `
    <div class="card card-body">
      <div class="text-meta">${ORDINAL[n]} Trimester</div>
      <h3 class="h6">${esc(heading)}</h3>
      <p class="mb-0">${esc(text)}</p>
    </div>`;
}

function avoidHtml() {
  const cards = foodsToAvoid
    .map(
      (item) => `
      <div class="col"><div class="card card-body h-100">
        <div class="text-meta">${esc(item.cat)}</div>
        <h3 class="h6">${esc(item.foods)}</h3>
        <p class="small mb-0"><strong>Why:</strong> ${esc(item.why)}</p>
      </div></div>`
    )
    .join("");
  return `
    <p>These foods should be avoided in <strong>all trimesters</strong>.</p>
    <div class="row row-cols-1 row-cols-md-2 g-3">${cards}</div>`;
}

function setPanel(id, html) {
  document.getElementById(id).innerHTML = html;
}

function renderTrimester(n) {
  const data = trimesterData[n];
  document.getElementById("panelTrimTitle").innerHTML =
    `${ORDINAL[n]} Trimester <span class="fs-6 fw-normal text-body-secondary">· Weeks ${esc(data.weeks)}</span>`;
  setPanel("ptab-overview", overviewHtml(n, data));
  setPanel("ptab-produce", listWithNoteHtml("Recommended", "Fruits & Vegetables", data.produce.items, "Why", data.produce.why));
  setPanel("ptab-protein", listWithNoteHtml("Sources", "Protein, Dairy & Fish", data.protein.items, "Notes", data.protein.note));
  setPanel("ptab-street", guidanceHtml(n, "Fast Food / Street Food Guidance", data.street));
  setPanel("ptab-sweets", guidanceHtml(n, "Sweet / Sugary Food Guidance", data.sweets));
  setPanel("ptab-avoid", avoidHtml());
}

function selectTrimester(card) {
  trimCards.forEach((c) => c.classList.toggle("active", c === card));
  renderTrimester(Number(card.dataset.trim));
  bootstrap.Tab.getOrCreateInstance(document.getElementById("ptabBtn-overview")).show();
  detailSection.hidden = false;
  detailSection.scrollIntoView({ block: "start" });
}

function clearTrimester() {
  detailSection.hidden = true;
  trimCards.forEach((c) => c.classList.remove("active"));
  window.scrollTo(0, 0);
}

trimCards.forEach((card) => card.addEventListener("click", () => selectTrimester(card)));
document.getElementById("backBtn").addEventListener("click", clearTrimester);

// ── Craving drawer ──────────────────────────────────────────────────
function cravingItemsHtml(items) {
  return items
    .map((item) => `<li class="mb-2"><strong>${esc(item.name)}</strong><br /><span class="small">${esc(item.tip)}</span></li>`)
    .join("");
}

function cravingHtml(data) {
  return `
    <div class="row g-3">
      <div class="col-md-6"><div class="alert alert-success mb-0">
        <h3 class="h6">Eat These Instead</h3>
        <p class="small">${esc(data.reason)}</p>
        <ul class="list-unstyled mb-0">${cravingItemsHtml(data.good)}</ul>
      </div></div>
      <div class="col-md-6"><div class="alert alert-warning mb-0">
        <h3 class="h6">Avoid These</h3>
        <p class="small">The unhealthy versions of this craving to skip.</p>
        <ul class="list-unstyled mb-0">${cravingItemsHtml(data.avoid)}</ul>
      </div></div>
    </div>`;
}

const chips = document.querySelectorAll(".chip");
chips.forEach((chip) =>
  chip.addEventListener("click", () => {
    chips.forEach((c) => c.classList.toggle("active", c === chip));
    cravingResult.innerHTML = cravingHtml(cravingData[chip.dataset.craving]);
  })
);
