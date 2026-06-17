/* ===================================
   MatriCare — Dashboard Script
=================================== */

(function () {
  "use strict";

  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebarOverlay");
  const menuBtn = document.getElementById("menuBtn");
  const closeBtn = document.getElementById("sidebarCloseBtn");
  const menuItems = document.querySelectorAll(".menu-item[data-page]");

  function isMobile() {
    return window.innerWidth < 860;
  }

  function openSidebar() {
    sidebar.classList.add("open");
    sidebar.classList.remove("collapsed");
    if (menuBtn) menuBtn.style.display = "none";
    if (isMobile()) {
      overlay.classList.add("active");
      document.body.style.overflow = "hidden";
    }
  }

  function closeSidebar() {
    if (isMobile()) {
      // on mobile: slide it fully off screen
      sidebar.classList.remove("open");
      overlay.classList.remove("active");
      document.body.style.overflow = "";
    } else {
      // on desktop: collapse it, shift content left
      sidebar.classList.add("collapsed");
      const main = document.querySelector(".main-content");
      const topbar = document.querySelector(".topbar");
      if (main) main.classList.add("expanded");
      document.body.classList.add("sidebar-collapsed");
      if (topbar) topbar.classList.add("expanded");
    }
    if (menuBtn) menuBtn.style.display = "flex";
  }

  function reopenDesktop() {
    sidebar.classList.remove("collapsed");
    const main = document.querySelector(".main-content");
    const topbar = document.querySelector(".topbar");
    if (main) main.classList.remove("expanded");
    document.body.classList.remove("sidebar-collapsed");
    if (topbar) topbar.classList.remove("expanded");
    if (menuBtn) menuBtn.style.display = "none";
  }

  // Hamburger button in topbar — opens on mobile, toggles on desktop
  menuBtn &&
    menuBtn.addEventListener("click", () => {
      if (isMobile()) {
        openSidebar();
      } else {
        if (sidebar.classList.contains("collapsed")) {
          reopenDesktop();
        }
        // do nothing if already open — only X button can close it
      }
    });

  // Close button inside sidebar
  closeBtn && closeBtn.addEventListener("click", closeSidebar);

  // Overlay click closes on mobile
  overlay && overlay.addEventListener("click", closeSidebar);

  // Escape key
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeSidebar();
  });

  // When resizing from mobile to desktop, reset mobile state
  window.addEventListener("resize", () => {
    if (!isMobile()) {
      overlay.classList.remove("active");
      document.body.style.overflow = "";
      // if it was open on mobile, keep it open on desktop
      if (sidebar.classList.contains("open")) {
        sidebar.classList.remove("open");
      }
    }
  });

  // Nav item clicks
  const pageRoutes = {
    dashboard: "/home",
    tracker: "/tracker",
    history: "/history",
    alerts: "/alerts",
    yoga: "/yogaAndExercises",
    nutrition: "/nutrition",
    asha: "/asha",
    ai: "/ai",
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
