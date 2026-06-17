/**
 * MatriCare — Alert Engine
 * ─────────────────────────────────────────────────────────────────
 * Defines evidence-based clinical thresholds for each parameter
 * captured in a risk assessment, and exposes a function that turns
 * any assessment row into a list of structured alert objects.
 *
 * Severity levels:
 *   "critical"  — requires immediate medical attention
 *   "warning"   — outside normal range, monitor closely
 */

"use strict";

// ── Clinical Thresholds ──────────────────────────────────────────
// Each entry has: { label, unit, low?, high?, criticalLow?, criticalHigh? }
// A value triggers "critical" when it breaches criticalLow/criticalHigh,
// "warning" when it breaches low/high (but not critical).
const THRESHOLDS = {
  systolic_bp: {
    label: "Systolic BP",
    unit: "mmHg",
    low: 90,
    criticalLow: 80,
    high: 140,
    criticalHigh: 160,
    hint: {
      high: "Elevated systolic BP may indicate hypertension or pre-eclampsia.",
      criticalHigh: "Severely high systolic BP — risk of eclampsia or stroke.",
      low: "Low systolic BP may cause dizziness or fetal under-perfusion.",
      criticalLow: "Critically low systolic BP — possible shock or haemorrhage.",
    },
  },
  diastolic_bp: {
    label: "Diastolic BP",
    unit: "mmHg",
    low: 60,
    criticalLow: 50,
    high: 90,
    criticalHigh: 110,
    hint: {
      high: "Elevated diastolic BP — monitor for pregnancy-induced hypertension.",
      criticalHigh: "Severely high diastolic BP — consult your doctor immediately.",
      low: "Low diastolic BP — may reduce placental blood flow.",
      criticalLow: "Critically low diastolic BP — seek medical review urgently.",
    },
  },
  body_temp: {
    label: "Body Temperature",
    unit: "°F",
    low: 97.0,
    criticalLow: 95.0,
    high: 99.5,
    criticalHigh: 101.0,
    hint: {
      high: "Mild fever — monitor for infection. Stay hydrated.",
      criticalHigh: "High fever during pregnancy — requires immediate medical care.",
      low: "Low body temperature — may indicate infection or hypothermia.",
      criticalLow: "Critically low temperature — seek urgent care.",
    },
  },
  heart_rate: {
    label: "Heart Rate",
    unit: "bpm",
    low: 60,
    criticalLow: 50,
    high: 100,
    criticalHigh: 120,
    hint: {
      high: "Elevated heart rate — may indicate anaemia, dehydration or stress.",
      criticalHigh: "Very high heart rate — requires prompt medical evaluation.",
      low: "Low heart rate (bradycardia) — monitor for symptoms.",
      criticalLow: "Critically low heart rate — seek immediate medical attention.",
    },
  },
  rr: {
    label: "Respiratory Rate",
    unit: "breaths/min",
    low: 12,
    criticalLow: 10,
    high: 20,
    criticalHigh: 25,
    hint: {
      high: "Elevated breathing rate — may indicate respiratory distress.",
      criticalHigh: "Very rapid breathing — urgent evaluation needed.",
      low: "Low respiratory rate — monitor for CNS depression.",
      criticalLow: "Critically low respiratory rate — seek emergency care.",
    },
  },
  rbs: {
    label: "Random Blood Sugar",
    unit: "mg/dL",
    low: 70,
    criticalLow: 54,
    high: 140,
    criticalHigh: 200,
    hint: {
      high: "Elevated blood sugar — possible gestational diabetes; consult your doctor.",
      criticalHigh: "Critically high blood sugar — risk of gestational diabetes complications.",
      low: "Low blood sugar (hypoglycaemia) — eat small frequent meals.",
      criticalLow: "Critically low blood sugar — requires immediate treatment.",
    },
  },
  hb: {
    label: "Haemoglobin",
    unit: "g/dL",
    low: 11.0,
    criticalLow: 8.0,
    // No upper critical for Hb in pregnancy context
    hint: {
      low: "Low haemoglobin — anaemia in pregnancy; iron supplementation advised.",
      criticalLow: "Severe anaemia — significant risk to mother and baby; seek urgent care.",
    },
  },
  hba1c: {
    label: "HbA1c",
    unit: "%",
    // No lower threshold in pregnancy context
    high: 5.7,
    criticalHigh: 6.5,
    hint: {
      high: "HbA1c in pre-diabetic range — monitor glucose and diet.",
      criticalHigh: "HbA1c indicates diabetes — requires specialist review.",
    },
  },
};

/**
 * Evaluate a single parameter value against its thresholds.
 * Returns an alert object or null if within normal range.
 *
 * @param {string} paramKey  - Key matching THRESHOLDS (e.g. "systolic_bp")
 * @param {number} value     - The measured value
 * @returns {{ paramKey, label, unit, value, severity, direction, message }|null}
 */
function evaluateParam(paramKey, value) {
  const t = THRESHOLDS[paramKey];
  if (!t || value === null || value === undefined || isNaN(value)) return null;

  let severity = null;
  let direction = null;
  let message = null;

  // Check critical first (highest priority)
  if (t.criticalHigh !== undefined && value >= t.criticalHigh) {
    severity = "critical";
    direction = "high";
    message = t.hint?.criticalHigh || `${t.label} critically elevated.`;
  } else if (t.criticalLow !== undefined && value <= t.criticalLow) {
    severity = "critical";
    direction = "low";
    message = t.hint?.criticalLow || `${t.label} critically low.`;
  } else if (t.high !== undefined && value > t.high) {
    severity = "warning";
    direction = "high";
    message = t.hint?.high || `${t.label} above normal range.`;
  } else if (t.low !== undefined && value < t.low) {
    severity = "warning";
    direction = "low";
    message = t.hint?.low || `${t.label} below normal range.`;
  }

  if (!severity) return null;

  return {
    paramKey,
    label: t.label,
    unit: t.unit,
    value: parseFloat(value),
    severity,     // "critical" | "warning"
    direction,    // "high" | "low"
    message,
  };
}

/**
 * Generate all alerts for a risk_assessment row.
 * The row should contain the DB column names (snake_case).
 *
 * @param {object} assessment  - A row from risk_assessments
 * @returns {Array}            - Sorted array of alert objects (critical first)
 */
function generateAlerts(assessment) {
  if (!assessment) return [];

  const paramMap = {
    systolic_bp:  assessment.systolic_bp,
    diastolic_bp: assessment.diastolic_bp,
    body_temp:    assessment.body_temp,
    heart_rate:   assessment.heart_rate,
    rr:           assessment.rr,
    rbs:          assessment.rbs,
    hb:           assessment.hb,
    hba1c:        assessment.hba1c,
  };

  const alerts = [];
  for (const [key, val] of Object.entries(paramMap)) {
    const alert = evaluateParam(key, val);
    if (alert) alerts.push(alert);
  }

  // Sort: critical → warning, then alphabetically by label
  alerts.sort((a, b) => {
    if (a.severity === b.severity) return a.label.localeCompare(b.label);
    return a.severity === "critical" ? -1 : 1;
  });

  return alerts;
}

/**
 * Count alerts for a risk_assessment row (used for badge count).
 *
 * @param {object} assessment
 * @returns {number}
 */
function countAlerts(assessment) {
  return generateAlerts(assessment).length;
}

/**
 * Expose thresholds (useful for rendering normal ranges in UI).
 */
function getThresholds() {
  return THRESHOLDS;
}

module.exports = { generateAlerts, countAlerts, evaluateParam, getThresholds };
