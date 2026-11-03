// Signed-in shell: one toggle for the sidebar (collapse on desktop, drawer on mobile),
// plus a reload when the browser restores a page from the back/forward cache.
const STORAGE_KEY = "matricare.sidebar"; // keep in sync with shellInit.js
const DESKTOP_QUERY = window.matchMedia("(min-width: 992px)"); // Bootstrap "lg"

const root = document.documentElement;
const sidebar = document.getElementById("appSidebar");
const toggle = document.getElementById("sidebarToggle");
const collapseButton = document.getElementById("sidebarCollapseBtn");

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, state);
  } catch (error) {
    // Storage blocked: the sidebar still works, it just isn't remembered.
  }
}

const isCollapsed = () => root.classList.contains("sidebar-collapsed");
const isDrawerOpen = () => sidebar.classList.contains("show");
const drawer = () => bootstrap.Offcanvas.getOrCreateInstance(sidebar);

// Keeps the toggle's label and aria-expanded true for the current screen size and state.
function syncToggle() {
  const onDesktop = DESKTOP_QUERY.matches;
  const isOpen = onDesktop ? !isCollapsed() : isDrawerOpen();
  const label = onDesktop ? (isOpen ? "Collapse sidebar" : "Expand sidebar") : isOpen ? "Close menu" : "Open menu";
  toggle.setAttribute("aria-expanded", String(isOpen));
  toggle.setAttribute("aria-label", label);
  toggle.title = label;
}

function setCollapsed(collapsed) {
  root.classList.toggle("sidebar-collapsed", collapsed);
  saveState(collapsed ? "collapsed" : "expanded");
  syncToggle();
}

// On desktop this button is only visible while collapsed, so it always expands.
// It is about to hide, so move focus to the collapse button inside the sidebar.
function handleToggle() {
  if (!DESKTOP_QUERY.matches) return drawer().toggle();
  setCollapsed(false);
  if (collapseButton) collapseButton.focus();
}

// The collapse button lives inside the sidebar, which is about to hide: move focus to the topbar button.
function handleCollapseButton() {
  setCollapsed(true);
  toggle.focus();
}

if (sidebar && toggle) {
  toggle.addEventListener("click", handleToggle);
  if (collapseButton) collapseButton.addEventListener("click", handleCollapseButton);
  sidebar.addEventListener("shown.bs.offcanvas", syncToggle);
  sidebar.addEventListener("hidden.bs.offcanvas", syncToggle);
  DESKTOP_QUERY.addEventListener("change", syncToggle);
  syncToggle();
}

window.addEventListener("pageshow", (event) => {
  if (event.persisted) window.location.reload();
});
