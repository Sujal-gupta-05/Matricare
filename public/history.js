/* =============================================
   MatriCare — Health History Page Script
   All chart rendering & view-toggle logic.
   Behavior is unchanged from the original inline
   <script> block — only moved out of history.ejs.
   Relies on `window.ASSESSMENTS` being set by a
   small inline script in history.ejs BEFORE this
   file is loaded.
   ============================================= */

(function () {
  const ASSESSMENTS = window.ASSESSMENTS || [];

  const labels = ASSESSMENTS.map((a) => {
    const d = new Date(a.assessed_at);
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  });

  /* Colour each point by risk level for that assessment */
  function riskColor(a, alpha) {
    const prob = parseFloat(a.prob_high_risk) || 0;
    if (a.prediction === 1 && prob >= 70) return `rgba(192,57,43,${alpha})`;
    if (a.prediction === 1 || prob >= 40) return `rgba(243,156,18,${alpha})`;
    return `rgba(39,174,96,${alpha})`;
  }

  /* ── Normal-range band plugin ── */
  const bandPlugin = (min, max) => ({
    id: "band",
    beforeDraw(chart) {
      const { ctx, chartArea: ca, scales: { y } } = chart;
      if (!ca) return;
      const yMin = y.getPixelForValue(min);
      const yMax = y.getPixelForValue(max);
      ctx.save();
      ctx.fillStyle = "rgba(39,174,96,0.07)";
      ctx.fillRect(ca.left, yMax, ca.right - ca.left, yMin - yMax);
      ctx.restore();
    },
  });

  /* ── Default chart options factory ── */
  function makeOpts(yMin, yMax) {
    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 700 },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: (items) => labels[items[0].dataIndex],
            afterLabel: (item) => {
              const a = ASSESSMENTS[item.dataIndex];
              return `Risk: ${a.risk_label} (${a.prob_high_risk ?? "—"}% high-risk prob)`;
            },
          },
        },
      },
      scales: {
        x: {
          grid: { color: "rgba(44,32,24,0.05)" },
          ticks: { font: { size: 11, family: "DM Sans" }, color: "#8a7a6e", maxRotation: 30 },
        },
        y: {
          min: yMin,
          max: yMax,
          grid: { color: "rgba(44,32,24,0.05)" },
          ticks: { font: { size: 11, family: "DM Sans" }, color: "#8a7a6e" },
        },
      },
    };
  }

  /* ── Build a dataset ── */
  function buildDataset(field, label) {
    const vals = ASSESSMENTS.map((a) => (a[field] !== null ? parseFloat(a[field]) : null));
    const pointColors = ASSESSMENTS.map((a) => riskColor(a, 1));
    const pointBg = ASSESSMENTS.map((a) => riskColor(a, 0.18));
    return {
      label,
      data: vals,
      borderColor: "#c4707a",
      borderWidth: 2,
      pointRadius: 5,
      pointHoverRadius: 7,
      pointBackgroundColor: pointBg,
      pointBorderColor: pointColors,
      pointBorderWidth: 2,
      tension: 0.35,
      fill: false,
      spanGaps: true,
    };
  }

  /* ── Render charts ── */
  function initCharts() {
    const A = ASSESSMENTS;

    // Blood Pressure (dual-line)
    new Chart(document.getElementById("chartBP"), {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "Systolic",
            data: A.map((a) => a.systolic_bp),
            borderColor: "#c4707a",
            borderWidth: 2,
            pointBackgroundColor: A.map((a) => riskColor(a, 0.2)),
            pointBorderColor: A.map((a) => riskColor(a, 1)),
            pointRadius: 5,
            pointBorderWidth: 2,
            tension: 0.35,
            fill: false,
            spanGaps: true,
          },
          {
            label: "Diastolic",
            data: A.map((a) => a.diastolic_bp),
            borderColor: "#7ba68a",
            borderWidth: 2,
            pointBackgroundColor: "rgba(123,166,138,0.2)",
            pointBorderColor: "#7ba68a",
            pointRadius: 5,
            tension: 0.35,
            fill: false,
            spanGaps: true,
          },
        ],
      },
      options: {
        ...makeOpts(40, 180),
        plugins: {
          ...makeOpts(40, 180).plugins,
          legend: {
            display: true,
            position: "bottom",
            labels: { font: { size: 12, family: "DM Sans" }, color: "#8a7a6e", boxWidth: 12, padding: 16 },
          },
        },
      },
      plugins: [bandPlugin(60, 120)],
    });

    // RBS
    new Chart(document.getElementById("chartRBS"), {
      type: "line",
      data: { labels, datasets: [buildDataset("rbs", "RBS")] },
      options: makeOpts(40, 250),
      plugins: [bandPlugin(70, 140)],
    });

    // Heart Rate
    new Chart(document.getElementById("chartHR"), {
      type: "line",
      data: { labels, datasets: [buildDataset("heart_rate", "HR")] },
      options: makeOpts(40, 160),
      plugins: [bandPlugin(60, 100)],
    });

    // HB
    new Chart(document.getElementById("chartHB"), {
      type: "line",
      data: { labels, datasets: [buildDataset("hb", "HB")] },
      options: makeOpts(5, 20),
      plugins: [bandPlugin(11, 16)],
    });

    // HbA1c
    new Chart(document.getElementById("chartHBA1C"), {
      type: "line",
      data: { labels, datasets: [buildDataset("hba1c", "HbA1c")] },
      options: makeOpts(3, 10),
      plugins: [bandPlugin(4, 5.7)],
    });

    // Body Temp
    new Chart(document.getElementById("chartTemp"), {
      type: "line",
      data: { labels, datasets: [buildDataset("body_temp", "Temp")] },
      options: makeOpts(95, 104),
      plugins: [bandPlugin(97, 99)],
    });

    // RR
    new Chart(document.getElementById("chartRR"), {
      type: "line",
      data: { labels, datasets: [buildDataset("rr", "RR")] },
      options: makeOpts(8, 35),
      plugins: [bandPlugin(12, 20)],
    });
  }

  /* ── View toggle ── */
  function switchView(v) {
    const isChart = v === "chart";
    document.getElementById("chartView").style.display = isChart ? "block" : "none";
    document.getElementById("tableView").style.display = isChart ? "none" : "block";
    document.getElementById("btnChart").classList.toggle("active", isChart);
    document.getElementById("btnTable").classList.toggle("active", !isChart);
  }
  // exposed for the inline onclick handlers in history.ejs
  window.switchView = switchView;

  /* ── Init ── */
  document.addEventListener("DOMContentLoaded", () => {
    if (ASSESSMENTS.length > 0) initCharts();
  });
})();