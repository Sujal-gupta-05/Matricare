/* =====================================================================
   Migration 001 — Admin approval workflow for ASHA workers
                                                           
   What this adds:
     1. asha_profiles gets a review workflow: status / rejection_reason /
        reviewed_by / reviewed_at. Every ASHA profile starts 'pending'
        and can't be treated as a real ASHA until an admin flips it to
        'approved'.
     2. admins — a separate table from `users` on purpose. Admin
        accounts are never created through a public signup form (see
        scripts/createAdmin.js); keeping them in their own table means
        there's no code path anywhere that lets a website visitor
        register themselves as an admin.
     3. admin_actions — a small audit log of every approve/reject
        decision, so there's a record of who approved which ASHA and
        why one was rejected.
   ===================================================================== */


/* ── 1. asha_profiles: add the review-workflow columns ────────────── */
ALTER TABLE asha_profiles
  ADD COLUMN status ENUM('pending', 'approved', 'rejected')
    NOT NULL DEFAULT 'pending'
    COMMENT 'Set by an admin. An ASHA cannot access her dashboard or be assigned mothers until this is approved.'
    AFTER phone,
  ADD COLUMN rejection_reason VARCHAR(255) NULL AFTER status,
  ADD COLUMN reviewed_by INT NULL AFTER rejection_reason,
  ADD COLUMN reviewed_at TIMESTAMP NULL AFTER reviewed_by;

-- Existing ASHA rows predate this workflow — treat them as already
-- approved so nobody already using the app gets locked out.
UPDATE asha_profiles SET status = 'approved' WHERE status = 'pending';

ALTER TABLE asha_profiles
  ADD KEY idx_asha_status (status);


/* ── 2. admins ──────────────────────────────────────────────────── */
CREATE TABLE admins (
  id          INT NOT NULL AUTO_INCREMENT,
  name        VARCHAR(100) NOT NULL,
  email       VARCHAR(150) NOT NULL,
  password    VARCHAR(255) NOT NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_admins_email (email)
);


/* ── 3. admin_actions — audit log of approve/reject decisions ─────── */
CREATE TABLE admin_actions (
  id               INT NOT NULL AUTO_INCREMENT,
  admin_id         INT NOT NULL,
  asha_profile_id  INT NOT NULL,
  action           ENUM('approved', 'rejected') NOT NULL,
  reason           VARCHAR(255) NULL,
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_admin_actions_asha (asha_profile_id),
  CONSTRAINT admin_actions_fk_admin
    FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE,
  CONSTRAINT admin_actions_fk_asha
    FOREIGN KEY (asha_profile_id) REFERENCES asha_profiles(id) ON DELETE CASCADE
);


/* Now, wire reviewed_by up as a real foreign key (kept separate from
   the ADD COLUMN above so the column exists first). */
ALTER TABLE asha_profiles
  ADD CONSTRAINT asha_profiles_fk_reviewed_by
    FOREIGN KEY (reviewed_by) REFERENCES admins(id) ON DELETE SET NULL;
