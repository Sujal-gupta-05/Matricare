-- MatriCare — Risk Assessment History
-- Run this once against your `matricare` database

CREATE TABLE IF NOT EXISTS `risk_assessments` (
  `id`           INT(11)        NOT NULL AUTO_INCREMENT,
  `user_id`      INT(11)        NOT NULL,
  `assessed_at`  TIMESTAMP      NOT NULL DEFAULT current_timestamp(),

  -- Demographics
  `age`          TINYINT        DEFAULT NULL,
  `gravida`      TINYINT        DEFAULT NULL COMMENT 'G — number of pregnancies',
  `para`         TINYINT        DEFAULT NULL COMMENT 'P — number of births past 20 wks',
  `living`       TINYINT        DEFAULT NULL COMMENT 'L — living children',
  `abortion`     TINYINT        DEFAULT NULL COMMENT 'A — abortions / miscarriages',
  `death`        TINYINT        DEFAULT NULL COMMENT 'D — child deaths',

  -- Vital signs
  `systolic_bp`  SMALLINT       DEFAULT NULL COMMENT 'mmHg',
  `diastolic_bp` SMALLINT       DEFAULT NULL COMMENT 'mmHg',
  `body_temp`    DECIMAL(4,1)   DEFAULT NULL COMMENT '°F',
  `heart_rate`   SMALLINT       DEFAULT NULL COMMENT 'bpm',
  `rr`           TINYINT        DEFAULT NULL COMMENT 'Respiratory rate breaths/min',

  -- Lab values
  `rbs`          SMALLINT       DEFAULT NULL COMMENT 'Random Blood Sugar mg/dL',
  `hb`           DECIMAL(4,1)   DEFAULT NULL COMMENT 'Hemoglobin g/dL',
  `hba1c`        DECIMAL(4,2)   DEFAULT NULL COMMENT 'Glycated Hemoglobin %',

  -- Model output
  `prediction`   TINYINT(1)     NOT NULL COMMENT '0 = No Risk, 1 = High Risk',
  `risk_label`   VARCHAR(20)    NOT NULL DEFAULT 'No Risk',
  `prob_no_risk` DECIMAL(5,2)   DEFAULT NULL COMMENT '% confidence no risk',
  `prob_high_risk` DECIMAL(5,2) DEFAULT NULL COMMENT '% confidence high risk',

  PRIMARY KEY (`id`),
  KEY `idx_user_time` (`user_id`, `assessed_at`),
  CONSTRAINT `ra_user_fk` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
