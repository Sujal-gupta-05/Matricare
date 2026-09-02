/* =====================================================================
   Migration 002 — Pincode → State/District/Village autofill

   Adds `pincode` and `state` to asha_profiles. district/village already
   existed — they now get auto-filled (but stay editable) from the
   pincode lookup instead of being typed from scratch. See
   public/pincodeAutofill.js for the client-side lookup.
   ===================================================================== */

ALTER TABLE asha_profiles
  ADD COLUMN pincode VARCHAR(6) NULL AFTER village,
  ADD COLUMN state    VARCHAR(100) NULL AFTER pincode;
