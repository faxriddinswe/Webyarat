(function () {
  "use strict";
  var root = document.documentElement;
  var body = document.body;

  /* Theme */
  var themeBtn = document.getElementById("theme");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = root.dataset.theme === "dark" ? "light" : "dark";
      root.dataset.theme = next;
      try { localStorage.setItem("theme", next); } catch (e) {}
    });
  }

  /* Mobile drawer */
  var menu = document.getElementById("menu");
  var scrim = document.getElementById("scrim");
  function setDrawer(open) {
    body.classList.toggle("drawer-open", open);
    if (scrim) scrim.hidden = !open;
    if (menu) menu.setAttribute("aria-expanded", String(open));
  }
  if (menu) menu.addEventListener("click", function () { setDrawer(!body.classList.contains("drawer-open")); });
  if (scrim) scrim.addEventListener("click", function () { setDrawer(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setDrawer(false); });

  /* Font size (16-24px) */
  function setFs(delta) {
    var cur = parseInt(getComputedStyle(root).getPropertyValue("--fs"), 10) || 19;
    var next = Math.max(16, Math.min(24, cur + delta));
    root.style.setProperty("--fs", next + "px");
    try { localStorage.setItem("fs", String(next)); } catch (e) {}
  }
  var dec = document.getElementById("fs-dec");
  var inc = document.getElementById("fs-inc");
  if (dec) dec.addEventListener("click", function () { setFs(-1); });
  if (inc) inc.addEventListener("click", function () { setFs(1); });

  /* Reading progress */
  var bar = document.getElementById("progress");
  if (bar) {
    var tick = false;
    var update = function () {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = "scaleX(" + (h > 0 ? Math.min(1, window.scrollY / h) : 0) + ")";
      tick = false;
    };
    window.addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }
})();
