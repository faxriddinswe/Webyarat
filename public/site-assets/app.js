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

/* PWA: service worker, install prompt, iOS hint */
(function () {
  "use strict";
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("/sw.js").catch(function () {});
    });
  }
  var btn = document.getElementById("install");
  var hint = document.getElementById("ios-hint");
  var deferred = null;
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferred = e;
    if (btn) btn.hidden = false;
  });
  if (btn) {
    btn.addEventListener("click", function () {
      if (!deferred) return;
      deferred.prompt();
      deferred.userChoice.finally(function () { deferred = null; btn.hidden = true; });
    });
  }
  window.addEventListener("appinstalled", function () { if (btn) btn.hidden = true; });
  var ua = navigator.userAgent;
  var ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var safari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
  var standalone = window.navigator.standalone === true || window.matchMedia("(display-mode: standalone)").matches;
  if (hint && ios && safari && !standalone) hint.hidden = false;
})();
