// Charts for the health history (mother page and ASHA's mother page).
// Data comes from the data-assessments attribute on #assessmentHistory.
const container = document.getElementById("assessmentHistory");
const assessments = container ? JSON.parse(container.dataset.assessments || "[]") : [];

const styles = getComputedStyle(document.documentElement);
const token = (name) => styles.getPropertyValue(name).trim();
const FONT = { size: 11, family: "DM Sans" };

const labels = assessments.map((a) =>
  new Date(a.assessed_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
);

const SINGLE_CHARTS = [
  { id: "chartRBS", field: "rbs", label: "RBS", y: [40, 250], band: [70, 140] },
  { id: "chartHR", field: "heart_rate", label: "HR", y: [40, 160], band: [60, 100] },
  { id: "chartHB", field: "hb", label: "HB", y: [5, 20], band: [11, 16] },
  { id: "chartHBA1C", field: "hba1c", label: "HbA1c", y: [3, 10], band: [4, 5.7] },
  { id: "chartTemp", field: "body_temp", label: "Temp", y: [95, 104], band: [97, 99] },
  { id: "chartRR", field: "rr", label: "RR", y: [8, 35], band: [12, 20] },
];

function withAlpha(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

// Point colour reflects that assessment's risk level: red, amber or green.
function riskColor(assessment, alpha) {
  const prob = parseFloat(assessment.prob_high_risk) || 0;
  if (assessment.prediction === 1 && prob >= 70) return withAlpha(token("--mc-danger"), alpha);
  if (assessment.prediction === 1 || prob >= 40) return withAlpha(token("--mc-warn"), alpha);
  return withAlpha(token("--mc-ok"), alpha);
}

// Shades the normal range behind the line.
function bandPlugin([min, max]) {
  return {
    id: "band",
    beforeDraw(chart) {
      const { ctx, chartArea: area, scales: { y } } = chart;
      if (!area) return;
      const top = y.getPixelForValue(max);
      ctx.save();
      ctx.fillStyle = withAlpha(token("--mc-ok"), 0.07);
      ctx.fillRect(area.left, top, area.right - area.left, y.getPixelForValue(min) - top);
      ctx.restore();
    },
  };
}

function chartOptions([yMin, yMax]) {
  const axis = { grid: { color: withAlpha("#2c2018", 0.06) }, ticks: { font: FONT, color: token("--mc-text-muted") } };
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          title: (items) => labels[items[0].dataIndex],
          afterLabel: (item) => {
            const a = assessments[item.dataIndex];
            return `Risk: ${a.risk_label} (${a.prob_high_risk ?? "—"}% high-risk prob)`;
          },
        },
      },
    },
scales: {
  x: { ...axis, ticks: { ...axis.ticks, maxRotation: 30 } },
  y: { ...axis, suggestedMin: yMin, suggestedMax: yMax, grace: "5%" },
},  };
}

function lineDataset(label, data, color, pointBorder, pointFill) {
  return {
    label,
    data,
    borderColor: color,
    borderWidth: 2,
    pointRadius: 5,
    pointHoverRadius: 7,
    pointBorderWidth: 2,
    pointBackgroundColor: pointFill,
    pointBorderColor: pointBorder,
cubicInterpolationMode: "monotone",
    fill: false,
    spanGaps: true,
  };
}

function drawSingleChart({ id, field, label, y, band }) {
  const values = assessments.map((a) => (a[field] !== null ? parseFloat(a[field]) : null));
  const dataset = lineDataset(
    label, values, token("--mc-accent"),
    assessments.map((a) => riskColor(a, 1)),
    assessments.map((a) => riskColor(a, 0.18))
  );
  new Chart(document.getElementById(id), {
    type: "line",
    data: { labels, datasets: [dataset] },
    options: chartOptions(y),
    plugins: [bandPlugin(band)],
  });
}

function drawBloodPressureChart() {
  const systolic = lineDataset(
    "Systolic", assessments.map((a) => a.systolic_bp), token("--mc-accent"),
    assessments.map((a) => riskColor(a, 1)), assessments.map((a) => riskColor(a, 0.2))
  );
  const sage = token("--mc-sage");
  const diastolic = lineDataset("Diastolic", assessments.map((a) => a.diastolic_bp), sage, sage, withAlpha(sage, 0.2));
  const options = chartOptions([40, 180]);
  options.plugins.legend = {
    display: true,
    position: "bottom",
    labels: { font: { size: 12, family: "DM Sans" }, color: token("--mc-text-muted"), boxWidth: 12, padding: 16 },
  };
  new Chart(document.getElementById("chartBP"), {
    type: "line",
    data: { labels, datasets: [systolic, diastolic] },
    options,
    plugins: [bandPlugin([60, 120])],
  });
}

function showChartsUnavailable() {
  const note = document.createElement("p");
  note.className = "small text-danger";
  note.textContent = "Charts couldn't load. Use the Table tab to see your readings.";
  document.getElementById("chartView").prepend(note);
}

if (assessments.length > 0) {
  if (window.Chart) {
    drawBloodPressureChart();
    SINGLE_CHARTS.forEach(drawSingleChart);
  } else {
    showChartsUnavailable();
  }
}
