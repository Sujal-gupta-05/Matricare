# Pincode Autofill — Setup (final, simplified)

**This replaces both earlier zips** — ignore anything from before. District-based
lookup was tried and then intentionally removed (added a lot of moving
parts — a 155k-row imported table, 3 extra backend files — for a
problem that doesn't really exist: a pincode never spans multiple
districts, so pincode-only already covers the real need. See chat for
the full reasoning).

## What it does

Type a 6-digit pincode in the ASHA profile form → State and District
auto-fill (still editable), and the Village field gets suggestions in
a dropdown-like `<datalist>` (a pincode commonly covers several
villages — e.g. one real pincode in the dataset covers 14 — so it's
a suggestion list, not a single overwrite).

## Data source

`api.postalpincode.in` — free, no API key. **Not an official
government-hosted API** (no SLA, ~1000 requests/hour limit), but the
underlying data comes from India Post. If it's ever down or rate
limited, the fields just stay empty and editable — nothing blocks
the form.

## New files
- `database/migrations/002_pincode_autofill.sql` — adds `pincode` / `state` columns to `asha_profiles`
- `public/pincodeAutofill.js` — the autofill logic (vanilla JS, no deps)

## Modified files
- `database/schema.sql` — fresh installs already get the new columns
- `models/AshaProfile.js` — `upsert()` now also saves `pincode` / `state`
- `views/ashaSetupProfile.ejs` — added Pincode + State fields, wired up the script
- `views/adminAshaDetail.ejs` — admin can now see Pincode/State too
- `public/setupProfile.css` — added `.field select` styling (kept for
  future use even though this version doesn't use a `<select>`, so any
  dropdown you add later already matches the rest of the form)

## Install steps

1. Copy the files above into your project.
2. Run the migration once:
   ```
   mysql -u youruser -p yourdb < database/migrations/002_pincode_autofill.sql
   ```
   (or paste it into phpMyAdmin's SQL tab)
3. Restart the app. No new npm packages, no env vars, nothing else to configure.
