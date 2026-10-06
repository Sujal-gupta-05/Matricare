/* =====================================================================
   MatriCare — Database Schema
   Target: TiDB Cloud (MySQL 8.0-wire-compatible)

   This is the single source of truth for the schema — run it top to
   bottom against an empty database to stand up MatriCare from scratch.
   It reflects what is actually running in production; no seed/test
   data is included here (kept out of version control on purpose).

   Design notes:
   - TiDB does not support triggers, stored procedures, or
     user-defined functions. Two rules that would normally be
     triggers are instead enforced as:
       (a) a GENERATED column + UNIQUE index — asha_mother_mapping.
           active_mother_guard guarantees at most one ACTIVE ASHA
           per mother, at the database level, with no app code
           needed to enforce it.
       (b) a derived GENERATED column — mother_profiles.bmi is
           always correct, computed from height/weight on read.
     Anything that needs to *write* derived data (e.g. keeping
     mother_profiles.risk_status in sync with the latest prediction)
     is handled in the app layer — see the /predict handler in
     index.js, which does it inside a transaction.
   - ON DELETE CASCADE is used wherever a child row has no meaning
     without its parent (a mother's own profile, appointments, chat
     history). ON DELETE SET NULL is used for asha_id on appointments
     and chat_rooms specifically so a mother's history survives her
     ASHA's account being removed or reassigned.
===================================================================== */


/* ─────────────────────────────────────────────────────────────────
   1. USERS — the root table everything else hangs off of
   ───────────────────────────────────────────────────────────────── */
CREATE TABLE users (
  id          INT NOT NULL AUTO_INCREMENT,
  name        VARCHAR(100) NOT NULL,
  mobile      VARCHAR(15)  NOT NULL,
  password    VARCHAR(255) NOT NULL,
  role        ENUM('mother','asha') NOT NULL DEFAULT 'mother',
  -- id of the risk_assessments row this user last opened the Alerts
  -- page for. Lets the "seen it" state survive logout/login, unlike
  -- storing it in the session. NULL = never viewed any assessment.
  last_viewed_assessment_id INT NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_mobile (mobile)          -- one account per phone number
);


/* ─────────────────────────────────────────────────────────────────
   2. ADMINS — kept separate from `users` on purpose: there is no
      signup route that can create a row here. The only way an admin
      account is created is via scripts/createAdmin.js, run from the
      server's own terminal.
   ───────────────────────────────────────────────────────────────── */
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


/* ─────────────────────────────────────────────────────────────────
   3. MOTHER_PROFILES — one-to-one with users (role='mother')
   ───────────────────────────────────────────────────────────────── */
CREATE TABLE mother_profiles (
  id              INT NOT NULL AUTO_INCREMENT,
  user_id         INT NOT NULL,
  age             TINYINT UNSIGNED,
  height          DECIMAL(5,2),                 -- cm
  weight          DECIMAL(5,2),                 -- kg
  pregnancy_week  TINYINT UNSIGNED,
  due_date        DATE,
  blood_group     VARCHAR(10),
  -- Where the mother lives. Matched against asha_profiles.district/village
  -- so an ASHA can see every mother in her village (see migration 003).
  pincode         VARCHAR(6),
  state           VARCHAR(100),
  district        VARCHAR(100) COLLATE utf8mb4_general_ci,  -- case-insensitive so matching
  village         VARCHAR(100) COLLATE utf8mb4_general_ci,  -- ASHA village = mother village
  risk_status     VARCHAR(50) NOT NULL DEFAULT 'Low Risk',
  bmi             DECIMAL(5,2)
    GENERATED ALWAYS AS (weight / POWER(height / 100, 2)) STORED,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_mother_profiles_user (user_id), -- exactly one profile per user
  KEY idx_mother_location (district, village),
  KEY idx_mother_pincode (pincode),
  CONSTRAINT mother_profiles_fk_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);


/* ─────────────────────────────────────────────────────────────────
   4. ASHA_PROFILES — one-to-one with users (role='asha')
   ───────────────────────────────────────────────────────────────── */
CREATE TABLE asha_profiles (
  id                INT NOT NULL AUTO_INCREMENT,
  user_id           INT NOT NULL,
  employee_code     VARCHAR(50),
  district          VARCHAR(100),
  village           VARCHAR(100),
  pincode           VARCHAR(6),
  state             VARCHAR(100),
  health_center     VARCHAR(100),
  qualification     VARCHAR(100),
  phone             VARCHAR(15),
  -- Admin review workflow: a new ASHA profile is 'pending' until an
  -- admin approves it. She can't reach her dashboard or be assigned
  -- mothers until then — see middleware/ashaApproval.js.
  status            ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  rejection_reason  VARCHAR(255) NULL,
  reviewed_by       INT NULL,
  reviewed_at       TIMESTAMP NULL,
  created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_asha_profiles_user (user_id),   -- exactly one profile per user
  UNIQUE KEY uq_asha_employee_code (employee_code),
  KEY idx_asha_status (status),
  CONSTRAINT asha_profiles_fk_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT asha_profiles_fk_reviewed_by
    FOREIGN KEY (reviewed_by) REFERENCES admins(id) ON DELETE SET NULL
);


/* ─────────────────────────────────────────────────────────────────
   5. ASHA_MOTHER_MAPPING — which ASHA is assigned to which mother.
      A mother can be reassigned over time (old rows go 'inactive'),
      but the generated column + unique index below guarantees she
      can never have two ACTIVE assignments at once.
   ───────────────────────────────────────────────────────────────── */
CREATE TABLE asha_mother_mapping (
  id             INT NOT NULL AUTO_INCREMENT,
  asha_id        INT NOT NULL,
  mother_id      INT NOT NULL,
  assigned_date  DATE NOT NULL DEFAULT (CURRENT_DATE),
  status         ENUM('active','inactive') NOT NULL DEFAULT 'active',
  -- NULL for inactive rows, so only ONE active row per mother can exist
  active_mother_guard INT
    GENERATED ALWAYS AS (CASE WHEN status = 'active' THEN mother_id END) VIRTUAL,
  PRIMARY KEY (id),
  KEY idx_asha (asha_id),
  KEY idx_mother (mother_id),
  UNIQUE KEY uq_one_active_asha_per_mother (active_mother_guard),
  CONSTRAINT amm_fk_asha
    FOREIGN KEY (asha_id) REFERENCES asha_profiles(id) ON DELETE CASCADE,
  CONSTRAINT amm_fk_mother
    FOREIGN KEY (mother_id) REFERENCES mother_profiles(id) ON DELETE CASCADE
);


/* ─────────────────────────────────────────────────────────────────
   6. RISK_ASSESSMENTS — every /predict result, one row per submission
   ───────────────────────────────────────────────────────────────── */
CREATE TABLE risk_assessments (
  id             INT NOT NULL AUTO_INCREMENT,
  user_id        INT NOT NULL,
  assessed_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  -- Demographics
  age            TINYINT,
  gravida        TINYINT COMMENT 'G — number of pregnancies',
  para           TINYINT COMMENT 'P — number of births past 20 wks',
  living         TINYINT COMMENT 'L — living children',
  abortion       TINYINT COMMENT 'A — abortions / miscarriages',
  death          TINYINT COMMENT 'D — child deaths',

  -- Vital signs
  systolic_bp    SMALLINT COMMENT 'mmHg',
  diastolic_bp   SMALLINT COMMENT 'mmHg',
  body_temp      DECIMAL(4,1) COMMENT '°F',
  heart_rate     SMALLINT COMMENT 'bpm',
  rr             TINYINT COMMENT 'Respiratory rate breaths/min',

  -- Lab values
  rbs            SMALLINT COMMENT 'Random Blood Sugar mg/dL',
  hb             DECIMAL(4,1) COMMENT 'Hemoglobin g/dL',
  hba1c          DECIMAL(4,2) COMMENT 'Glycated Hemoglobin %',

  -- Model output
  prediction     TINYINT(1) NOT NULL COMMENT '0 = No Risk, 1 = High Risk',
  risk_label     VARCHAR(20) NOT NULL DEFAULT 'No Risk',
  prob_no_risk   DECIMAL(5,2) COMMENT '% confidence no risk',
  prob_high_risk DECIMAL(5,2) COMMENT '% confidence high risk',

  PRIMARY KEY (id),
  KEY idx_user_time (user_id, assessed_at),
  CONSTRAINT ra_fk_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);


/* ─────────────────────────────────────────────────────────────────
   7. APPOINTMENTS — mother deleted → appointment gone (CASCADE);
      ASHA account removed → appointment stays, just unassigned
      (SET NULL), so a mother's history is never silently deleted
      because her ASHA's account happened to be removed.
   ───────────────────────────────────────────────────────────────── */
CREATE TABLE appointments (
  id                INT NOT NULL AUTO_INCREMENT,
  mother_id         INT NOT NULL,
  asha_id           INT NULL,
  appointment_date  DATE,
  appointment_time  TIME,
  purpose           VARCHAR(255),
  hospital          VARCHAR(255),
  notes             TEXT,
  status            ENUM('Pending','Confirmed','Completed','Cancelled') NOT NULL DEFAULT 'Pending',
  created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_appt_mother (mother_id),
  KEY idx_appt_asha (asha_id),
  KEY idx_appt_status (status),
  CONSTRAINT appt_fk_mother
    FOREIGN KEY (mother_id) REFERENCES mother_profiles(id) ON DELETE CASCADE,
  CONSTRAINT appt_fk_asha
    FOREIGN KEY (asha_id) REFERENCES asha_profiles(id) ON DELETE SET NULL
);


/* ─────────────────────────────────────────────────────────────────
   8. CHAT_ROOMS — exactly one room per (mother, asha) pair
   ───────────────────────────────────────────────────────────────── */
CREATE TABLE chat_rooms (
  id          INT NOT NULL AUTO_INCREMENT,
  mother_id   INT NOT NULL,
  asha_id     INT NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_chat_rooms_pair (mother_id, asha_id),
  CONSTRAINT room_fk_mother
    FOREIGN KEY (mother_id) REFERENCES mother_profiles(id) ON DELETE CASCADE,
  CONSTRAINT room_fk_asha
    FOREIGN KEY (asha_id) REFERENCES asha_profiles(id) ON DELETE SET NULL
);


/* ─────────────────────────────────────────────────────────────────
   9. CHAT_MESSAGES — room deleted → messages go with it
   ───────────────────────────────────────────────────────────────── */
CREATE TABLE chat_messages (
  id         INT NOT NULL AUTO_INCREMENT,
  room_id    INT NOT NULL,
  sender_id  INT NOT NULL,
  message    TEXT NOT NULL,
  sent_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  is_read    TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_room_sent (room_id, sent_at),         -- matches the app's actual query
  KEY idx_sender (sender_id),
  CONSTRAINT msg_fk_room
    FOREIGN KEY (room_id) REFERENCES chat_rooms(id) ON DELETE CASCADE,
  CONSTRAINT msg_fk_sender
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
);


/* ─────────────────────────────────────────────────────────────────
   10. NOTIFICATIONS — user deleted → their notifications go with them
   ───────────────────────────────────────────────────────────────── */
CREATE TABLE notifications (
  id          INT NOT NULL AUTO_INCREMENT,
  user_id     INT NOT NULL,
  title       VARCHAR(255) NOT NULL,
  message     TEXT NOT NULL,
  is_read     TINYINT(1) NOT NULL DEFAULT 0,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_notif_user_unread (user_id, is_read), -- matches the "unread badge" query
  CONSTRAINT notif_fk_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);


/* ─────────────────────────────────────────────────────────────────
   11. ADMIN_ACTIONS — audit log of every approve/reject decision an
       admin makes on an ASHA profile
   ───────────────────────────────────────────────────────────────── */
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
