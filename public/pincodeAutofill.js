// Pincode → state / district / village autofill for the profile forms.
//
// Uses api.postalpincode.in: a free, community-run API (data from India Post), not an
// official endpoint and with no SLA. Every failure path leaves the fields editable, so the
// form is never blocked.
//
// A pincode often covers several villages, so Village gets a small hand-built suggestion
// list (a <datalist> closes once a value matches and won't reopen on refocus).
//
// Element ids: #pincode (required for this script), #state, #district, #village,
// #villageSuggestions (a <ul>) and #pincodeStatus.
const PINCODE_PATTERN = /^[0-9]{6}$/;
const LOOKUP_DELAY_MS = 400;
const HIDE_DELAY_MS = 100;

const pincodeInput = document.getElementById("pincode");
const stateInput = document.getElementById("state");
const districtInput = document.getElementById("district");
const villageInput = document.getElementById("village");
const suggestionList = document.getElementById("villageSuggestions");
const statusElement = document.getElementById("pincodeStatus");
let villages = [];
let debounceTimer = null;

function setStatus(text, isError) {
  if (!statusElement) return;
  statusElement.textContent = text;
  statusElement.classList.toggle("text-danger", Boolean(text) && isError);
  statusElement.classList.toggle("text-success", Boolean(text) && !isError);
}

// ── Village suggestions ─────────────────────────────────────────────
function addListItem(text, className) {
  const item = document.createElement("li");
  if (className) item.className = className;
  item.textContent = text;
  suggestionList.appendChild(item);
  return item;
}

function closeSuggestions() {
  suggestionList.classList.remove("open");
}

function pickVillage(name) {
  villageInput.value = name;
  closeSuggestions();
}

function addVillageOption(name) {
  // mousedown (not click) so it fires before the input's blur closes the list
  addListItem(name).addEventListener("mousedown", (event) => {
    event.preventDefault();
    pickVillage(name);
  });
}

function renderSuggestions(filterText) {
  const query = (filterText || "").trim().toLowerCase();
  suggestionList.innerHTML = "";
  if (villages.length === 0) {
    addListItem("Type your pincode above to see village suggestions — or just type your village name here.", "empty");
  } else {
    const matches = villages.filter((name) => name.toLowerCase().includes(query));
    if (matches.length === 0) addListItem("No match — you can still type your own village name.", "empty");
    matches.forEach(addVillageOption);
  }
  suggestionList.classList.add("open");
}

function watchVillageField() {
  villageInput.addEventListener("focus", () => renderSuggestions(villageInput.value));
  villageInput.addEventListener("input", () => renderSuggestions(villageInput.value));
  villageInput.addEventListener("blur", () => setTimeout(closeSuggestions, HIDE_DELAY_MS));
  villageInput.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeSuggestions();
  });
}

// ── Pincode lookup ──────────────────────────────────────────────────
function applyOffices(offices) {
  if (stateInput) stateInput.value = offices[0].State || "";
  if (districtInput) districtInput.value = offices[0].District || "";
  villages = offices.map((office) => office.Name);
  // Don't overwrite a village that's already typed or saved.
  if (villageInput && !villageInput.value) villageInput.value = villages[0];
  const plural = offices.length > 1 ? "s" : "";
  setStatus(`Found ${offices.length} location${plural} for this pincode — click the village field to pick one.`, false);
}

async function lookupPincode(pincode) {
  setStatus("Looking up pincode…", false);
  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${pincode}`);
    if (res.status === 429) return setStatus("Too many lookups right now — you can fill the fields in yourself.", true);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const result = (await res.json())[0];
    const offices = result && result.Status === "Success" ? result.PostOffice : null;
    if (!offices || offices.length === 0) {
      return setStatus("Couldn't find that pincode — you can fill the fields in yourself.", true);
    }
    applyOffices(offices);
  } catch {
    setStatus("Couldn't reach the pincode lookup service — you can fill the fields in yourself.", true);
  }
}

function handlePincodeInput() {
  clearTimeout(debounceTimer);
  const value = pincodeInput.value.trim();
  if (!PINCODE_PATTERN.test(value)) return setStatus("", false);
  debounceTimer = setTimeout(() => lookupPincode(value), LOOKUP_DELAY_MS);
}

function start() {
  if (villageInput && suggestionList) watchVillageField();
  pincodeInput.addEventListener("input", handlePincodeInput);

  // Editing an existing profile: fetch suggestions for the saved pincode right away.
  const savedPincode = pincodeInput.value.trim();
  if (PINCODE_PATTERN.test(savedPincode)) lookupPincode(savedPincode);
}

if (pincodeInput) start();
