   -- Adds location fields to mother_profiles (used by the pincode autofill on the setup-profile form).
   -- Already applied to the shared TiDB database. Run this only on a fresh/local database.
   ALTER TABLE mother_profiles ADD COLUMN pincode VARCHAR(6) NULL AFTER blood_group;
   ALTER TABLE mother_profiles ADD COLUMN state VARCHAR(100) NULL AFTER pincode;
   ALTER TABLE mother_profiles ADD COLUMN district VARCHAR(100) NULL AFTER state;
   ALTER TABLE mother_profiles ADD COLUMN village VARCHAR(100) NULL AFTER district;
   ALTER TABLE mother_profiles ADD KEY idx_mother_location (district, village);
   ALTER TABLE mother_profiles ADD KEY idx_mother_pincode (pincode);