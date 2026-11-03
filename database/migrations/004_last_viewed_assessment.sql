   -- Remembers which risk assessment a mother last viewed on the Alerts page.
   -- Already applied to the shared TiDB database. Run this only on a fresh/local database.
   ALTER TABLE users ADD COLUMN last_viewed_assessment_id INT NULL AFTER role;