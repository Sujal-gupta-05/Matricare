// Runs in <head> before the first paint: restores the saved sidebar state so a collapsed
// sidebar never flashes open. The key must match public/shell.js.
(function () {
  try {
    if (localStorage.getItem("matricare.sidebar") === "collapsed") {
      document.documentElement.classList.add("sidebar-collapsed");
    }
  } catch (error) {
    // Storage blocked (private mode): fall back to the default, expanded.
  }
})();
