/**
 * Pincode → State / District / Village autofill.
 *
 * Uses api.postalpincode.in — a free, no-key, community-run API whose
 * underlying data comes from India Post. It's NOT an official
 * government-hosted endpoint (no SLA, ~1000 req/hour limit), so every
 * failure path here just leaves the fields empty/editable rather than
 * blocking the form — she can always fill them in by hand.
 *
 * A single pincode commonly covers several villages/post offices, so
 * Village gets a small custom autocomplete dropdown instead of a plain
 * text field — built by hand here rather than with <datalist>, which
 * closes for good once a value matches and won't reopen on refocus.
 *
 * Expected element ids on the page (all optional except #pincode —
 * this script just no-ops if #pincode isn't present):
 *   #pincode            - text input, 6 digits
 *   #state              - text input, gets auto-filled
 *   #district           - text input, gets auto-filled
 *   #village            - text input
 *   #villageSuggestions - a <ul> the dropdown options are rendered into
 *   #pincodeStatus      - any element; used to show status/error text
 */
(function () {
  const pincodeInput = document.getElementById("pincode");
  if (!pincodeInput) return;

  const stateInput = document.getElementById("state");
  const districtInput = document.getElementById("district");
  const villageInput = document.getElementById("village");
  const villageListEl = document.getElementById("villageSuggestions");
  const statusEl = document.getElementById("pincodeStatus");

  let currentVillages = []; // village names found for the last looked-up pincode
  let debounceTimer = null;

  function setStatus(text, isError) {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.style.color = isError ? "#c4534f" : "#3f6b52";
  }

  // ── Village autocomplete dropdown ──────────────────────────────────
  function renderVillageList(filterText) {
    if (!villageListEl) return;
    const query = (filterText || "").trim().toLowerCase();

    villageListEl.innerHTML = "";

    if (currentVillages.length === 0) {
      const li = document.createElement("li");
      li.className = "empty";
      li.textContent = "Type your pincode above to see village suggestions — or just type your village name here.";
      villageListEl.appendChild(li);
      villageListEl.classList.add("open");
      return;
    }

    const matches = currentVillages.filter((v) => v.toLowerCase().includes(query));

    if (matches.length === 0) {
      const li = document.createElement("li");
      li.className = "empty";
      li.textContent = "No match — you can still type your own village name.";
      villageListEl.appendChild(li);
    } else {
      matches.forEach((name) => {
        const li = document.createElement("li");
        li.textContent = name;
        li.addEventListener("mousedown", (e) => {
          // mousedown (not click) so this fires before the input's blur
          e.preventDefault();
          villageInput.value = name;
          closeVillageList();
        });
        villageListEl.appendChild(li);
      });
    }

    villageListEl.classList.add("open");
  }

  function closeVillageList() {
    if (villageListEl) villageListEl.classList.remove("open");
  }

  if (villageInput && villageListEl) {
    villageInput.addEventListener("focus", () => renderVillageList(villageInput.value));
    villageInput.addEventListener("input", () => renderVillageList(villageInput.value));
    villageInput.addEventListener("blur", () => setTimeout(closeVillageList, 100));
    villageInput.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeVillageList();
    });
  }

  // ── Pincode lookup ──────────────────────────────────────────────────
  async function lookupPincode(pincode) {
    setStatus("Looking up pincode…", false);

    try {
      const res = await fetch(`https://api.postalpincode.in/pincode/${pincode}`);

      if (res.status === 429) {
        setStatus("Too many lookups right now — you can fill the fields in yourself.", true);
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const data = await res.json();
      const result = data && data[0];

      if (!result || result.Status !== "Success" || !result.PostOffice || result.PostOffice.length === 0) {
        setStatus("Couldn't find that pincode — you can fill the fields in yourself.", true);
        return;
      }

      const offices = result.PostOffice;

      if (stateInput) stateInput.value = offices[0].State || "";
      if (districtInput) districtInput.value = offices[0].District || "";

      currentVillages = offices.map((o) => o.Name);

      // Don't clobber a village she's already typed/saved — only
      // suggest one if the field is empty.
      if (villageInput && !villageInput.value) villageInput.value = currentVillages[0];

      setStatus(
        `Found ${offices.length} location${offices.length > 1 ? "s" : ""} for this pincode — click the village field to pick one.`,
        false
      );
    } catch (err) {
      console.error("Pincode lookup failed:", err);
      setStatus("Couldn't reach the pincode lookup service — you can fill the fields in yourself.", true);
    }
  }

  pincodeInput.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    const value = pincodeInput.value.trim();

    if (!/^[0-9]{6}$/.test(value)) {
      setStatus("", false);
      return;
    }
    debounceTimer = setTimeout(() => lookupPincode(value), 400);
  });

  // Editing an existing profile — pincode is already filled in, so
  // fetch its village suggestions right away instead of waiting for
  // her to retype it.
  const initialPincode = pincodeInput.value.trim();
  if (/^[0-9]{6}$/.test(initialPincode)) lookupPincode(initialPincode);
})();
