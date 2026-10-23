/* ===================================
   MatriCare — Dashboard Script (Improved)
=================================== */

(function () {
  "use strict";

  /* ── Guard against stale pages served from the back/forward cache ──
     The server already sends Cache-Control: no-store on every response,
     but some browsers still restore a page from bfcache on Back/Forward
     regardless of that header. If that happens here (e.g. the user logs
     out, then hits Back), `pageshow` fires with `event.persisted === true`
     on the restored — and now stale — page. Force a hard reload so the
     browser makes a real request to the server, which will see the
     session is gone and redirect to /login instead of showing this
     cached page. */
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) {
      window.location.reload();
    }
  });

  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebarOverlay");
  const menuBtn = document.getElementById("menuBtn");
  const closeBtn = document.getElementById("sidebarCloseBtn");
  const menuItems = document.querySelectorAll(".menu-item[data-page]");

  function isMobile() {
    return window.innerWidth < 860;
  }

  // Sidebar starts collapsed by default on all screen sizes.
  // It opens only when the hamburger is clicked.

  function openSidebar() {
    sidebar.classList.add("open");
    overlay.classList.add("active");
    document.body.classList.add("sidebar-open");
    if (isMobile()) {
      document.body.style.overflow = "hidden";
    }
  }

  function closeSidebar() {
    sidebar.classList.remove("open");
    overlay.classList.remove("active");
    document.body.classList.remove("sidebar-open");
    document.body.style.overflow = "";
  }

  function toggleSidebar() {
    if (sidebar.classList.contains("open")) {
      closeSidebar();
    } else {
      openSidebar();
    }
  }

  // Hamburger button in topbar — toggles sidebar
  menuBtn && menuBtn.addEventListener("click", toggleSidebar);

  // Close button inside sidebar
  closeBtn && closeBtn.addEventListener("click", closeSidebar);

  // Overlay click closes sidebar
  overlay && overlay.addEventListener("click", closeSidebar);

  // Escape key closes sidebar
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeSidebar();
  });

  // On resize: if going to desktop with sidebar closed, reset overflow
  window.addEventListener("resize", () => {
    if (!isMobile()) {
      document.body.style.overflow = "";
    }
  });

  // Nav item clicks
  const pageRoutes = {
    landing: "/",
    risk: "/riskTracker",
    dashboard: "/home",
    tracker: "/tracker",
    history: "/history",
    alerts: "/alerts",
    yoga: "/yogaAndExercises",
    nutrition: "/nutrition",
    asha: "/chat",
    appointments: "/appointments",
    ai: "/ai",
    "asha-dashboard": "/asha/home",
    "asha-mothers": "/asha/mothers",
    "asha-village": "/asha/village-mothers",
    "asha-appointments": "/asha/appointments",
    "asha-profile": "/asha/setup-profile?edit=true",
  };

  menuItems.forEach((item) => {
    item.addEventListener("click", () => {
      menuItems.forEach((i) => i.classList.remove("active"));
      item.classList.add("active");
      if (isMobile()) closeSidebar();
      const page = item.dataset.page;
      if (pageRoutes[page]) {
        window.location.href = pageRoutes[page];
      }
    });
  });

  function setActiveFromURL() {
    const currentPath = window.location.pathname;

    Object.entries(pageRoutes).forEach(([key, route]) => {
      if (currentPath === route) {
        document
          .querySelectorAll(".menu-item")
          .forEach((i) => i.classList.remove("active"));

        const activeItem = document.querySelector(
          `.menu-item[data-page="${key}"]`
        );

        if (activeItem) activeItem.classList.add("active");
      }
    });
  }

  setActiveFromURL();

  /* ── Vitals ring animation ── */
  function animateRing() {
    const fill = document.getElementById("ringFill");
    if (!fill) return;
    const r = parseFloat(fill.getAttribute("r") || 52);
    const circ = 2 * Math.PI * r;
    const pct = parseFloat(fill.dataset.pct || 0.6);
    fill.style.strokeDasharray = circ;
    fill.style.strokeDashoffset = circ * (1 - pct);
  }

  /* ── Stat counter animation ── */
  function animateCounters() {
    document.querySelectorAll("[data-count]").forEach((el) => {
      const target = parseFloat(el.dataset.count);
      const suffix = el.dataset.suffix || "";
      const decimals = el.dataset.decimals ? parseInt(el.dataset.decimals) : 0;
      let start = null;
      const duration = 900;
      function step(ts) {
        if (!start) start = ts;
        const progress = Math.min((ts - start) / duration, 1);
        const ease = 1 - Math.pow(1 - progress, 3);
        el.textContent = (target * ease).toFixed(decimals) + suffix;
        if (progress < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }

  /* ── Intersection observer ── */
  function setupObserver() {
    const cards = document.querySelectorAll(".card, .stat-card");
    if (!("IntersectionObserver" in window)) {
      cards.forEach((c) => c.classList.add("visible"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    cards.forEach((c) => io.observe(c));
  }

  /* ── Quick action buttons ── */
  document.querySelectorAll(".qa-btn[data-action]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.dispatchEvent(
        new CustomEvent("quickAction", {
          detail: { action: btn.dataset.action },
        })
      );
    });
  });

  /* ── Topbar search ── */
  const searchInput = document.getElementById("topbarSearch");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      const q = e.target.value.toLowerCase().trim();
      menuItems.forEach((item) => {
        const label =
          item.querySelector(".nav-label")?.textContent.toLowerCase() || "";
        item.style.opacity = q && !label.includes(q) ? "0.35" : "1";
      });
    });
  }

  /* ── Notification bell ── */
  const bellBtn = document.getElementById("notifBtn");
  if (bellBtn) {
    bellBtn.addEventListener("click", () => {
      const dot = bellBtn.querySelector(".notif-dot");
      if (dot) dot.style.display = "none";
    });
  }

  /* ── Init ── */
  if (document.readyState !== "loading") {
    animateRing();
    animateCounters();
    setupObserver();
  } else {
    document.addEventListener("DOMContentLoaded", () => {
      animateRing();
      animateCounters();
      setupObserver();
    });
  }
})();