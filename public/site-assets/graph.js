(function () {
  "use strict";
  var canvas = document.getElementById("map");
  if (!canvas) return;
  var wrap = document.getElementById("map-wrap");
  var tip = document.getElementById("map-tip");
  var chips = document.getElementById("map-chips");
  var ctx = canvas.getContext("2d");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var PALETTE = ["#2F6F6A", "#C2703D", "#5B7DB1", "#A5568F", "#7A9A3B", "#D1A33A", "#B8524F", "#4B8F9E", "#8B6BB8", "#6E8B74", "#C77D9B", "#8C7B5A"];

  var nodes = [], edges = [], byId = {}, colors = {};
  var active = "";
  var w = 0, h = 0, dpr = 1;
  var view = { k: 1, x: 0, y: 0 };
  var userMoved = false;
  var alpha = 1, running = false;
  var hover = null;

  fetch("/data/graph.json").then(function (r) { return r.json(); }).then(init);

  function init(data) {
    var topics = data.topics || [];
    topics.forEach(function (t, i) { colors[t.slug] = PALETTE[i % PALETTE.length]; });
    var dots = document.querySelectorAll("[data-topic-dot]");
    for (var d = 0; d < dots.length; d++) dots[d].style.background = colors[dots[d].getAttribute("data-topic-dot")] || "";

    var T = Math.max(1, topics.length);
    var ringR = Math.sqrt(data.nodes.length) * 9;
    var centers = {};
    topics.forEach(function (t, i) {
      var a = (i / T) * Math.PI * 2;
      centers[t.slug] = { x: Math.cos(a) * ringR, y: Math.sin(a) * ringR };
    });
    nodes = data.nodes.map(function (n, i) {
      var c = centers[n.topic] || { x: 0, y: 0 };
      var a = Math.random() * Math.PI * 2, r = Math.random() * ringR * 0.5 + 5;
      var node = {
        id: n.id, title: n.title, slug: n.slug, topic: n.topic,
        r: 3 + Math.min(5, Math.sqrt(n.size) * 1.4),
        c: colors[n.topic] || "#8a8a8a",
        x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r, vx: 0, vy: 0, i: i,
      };
      byId[n.id] = node;
      return node;
    });
    edges = data.edges.map(function (e) { return { a: byId[e.source], b: byId[e.target], w: e.weight }; })
      .filter(function (e) { return e.a && e.b; });
    centers.__ = { x: 0, y: 0 };
    nodes.forEach(function (n) { n.center = centers[n.topic] || centers.__; });

    resize();
    if (reduce) { for (var s = 0; s < 260 && alpha > 0.02; s++) tick(); fit(); draw(); }
    else { running = true; requestAnimationFrame(loop); }
  }

  function tick() {
    var cell = 36, grid = {}, i, n, m, k, key;
    for (i = 0; i < nodes.length; i++) {
      n = nodes[i];
      key = Math.floor(n.x / cell) + "," + Math.floor(n.y / cell);
      (grid[key] || (grid[key] = [])).push(n);
    }
    for (i = 0; i < nodes.length; i++) {
      n = nodes[i];
      var cx = Math.floor(n.x / cell), cy = Math.floor(n.y / cell);
      for (var gx = -1; gx <= 1; gx++) for (var gy = -1; gy <= 1; gy++) {
        var list = grid[(cx + gx) + "," + (cy + gy)];
        if (!list) continue;
        for (k = 0; k < list.length; k++) {
          m = list[k];
          if (m === n) continue;
          var dx = n.x - m.x, dy = n.y - m.y, d2 = dx * dx + dy * dy;
          if (d2 > 1296) continue;
          if (d2 < 0.01) { dx = Math.random() - 0.5; dy = Math.random() - 0.5; d2 = 0.25; }
          var d = Math.sqrt(d2), f = (36 - d) / d * 0.35 * alpha;
          n.vx += dx * f; n.vy += dy * f;
        }
      }
      // pull toward the topic cluster centre and (weakly) the origin
      n.vx += (n.center.x - n.x) * 0.012 * alpha; n.vy += (n.center.y - n.y) * 0.012 * alpha;
      n.vx -= n.x * 0.0012 * alpha; n.vy -= n.y * 0.0012 * alpha;
    }
    for (i = 0; i < edges.length; i++) {
      var e = edges[i], ex = e.b.x - e.a.x, ey = e.b.y - e.a.y, ed = Math.sqrt(ex * ex + ey * ey) || 0.01;
      var pull = (ed - 38) / ed * 0.03 * alpha * (0.5 + Math.min(1, e.w * 2));
      e.a.vx += ex * pull; e.a.vy += ey * pull; e.b.vx -= ex * pull; e.b.vy -= ey * pull;
    }
    for (i = 0; i < nodes.length; i++) {
      n = nodes[i]; n.vx *= 0.82; n.vy *= 0.82; n.x += n.vx; n.y += n.vy;
    }
    alpha *= 0.985;
  }

  function loop() {
    if (!running) return;
    tick(); tick();
    if (!userMoved) fit();
    draw();
    if (alpha > 0.03) requestAnimationFrame(loop); else { running = false; if (!userMoved) fit(); draw(); }
  }

  function fit() {
    if (!nodes.length) return;
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    nodes.forEach(function (n) { if (n.x < x0) x0 = n.x; if (n.x > x1) x1 = n.x; if (n.y < y0) y0 = n.y; if (n.y > y1) y1 = n.y; });
    var bw = Math.max(1, x1 - x0) + 60, bh = Math.max(1, y1 - y0) + 60;
    view.k = Math.max(0.03, Math.min(3, Math.min(w / bw, h / bh)));
    view.x = w / 2 - ((x0 + x1) / 2) * view.k;
    view.y = h / 2 - ((y0 + y1) / 2) * view.k;
  }

  function css(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "#888"; }

  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr * view.k, 0, 0, dpr * view.k, dpr * view.x, dpr * view.y);
    var i, e, n;
    ctx.lineWidth = 1 / view.k;
    ctx.strokeStyle = css("--muted");
    ctx.globalAlpha = active ? 0.07 : 0.28;
    ctx.beginPath();
    for (i = 0; i < edges.length; i++) {
      e = edges[i];
      if (active && !(e.a.topic === active && e.b.topic === active)) { ctx.moveTo(e.a.x, e.a.y); ctx.lineTo(e.b.x, e.b.y); }
      else if (!active) { ctx.moveTo(e.a.x, e.a.y); ctx.lineTo(e.b.x, e.b.y); }
    }
    ctx.stroke();
    if (active) {
      ctx.globalAlpha = 0.6; ctx.strokeStyle = colors[active] || "#888"; ctx.beginPath();
      for (i = 0; i < edges.length; i++) {
        e = edges[i];
        if (e.a.topic === active && e.b.topic === active) { ctx.moveTo(e.a.x, e.a.y); ctx.lineTo(e.b.x, e.b.y); }
      }
      ctx.stroke();
    }
    for (i = 0; i < nodes.length; i++) {
      n = nodes[i];
      ctx.globalAlpha = active && n.topic !== active ? 0.13 : 1;
      ctx.fillStyle = n.c;
      ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, 6.2832); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (hover) {
      ctx.lineWidth = 2 / view.k; ctx.strokeStyle = css("--text");
      ctx.beginPath(); ctx.arc(hover.x, hover.y, hover.r + 2 / view.k, 0, 6.2832); ctx.stroke();
    }
  }

  function resize() {
    dpr = window.devicePixelRatio || 1;
    w = wrap.clientWidth; h = wrap.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    if (!userMoved) fit();
    draw();
  }
  window.addEventListener("resize", resize);
  new MutationObserver(function () { draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  function world(px, py) { return { x: (px - view.x) / view.k, y: (py - view.y) / view.k }; }
  function pick(px, py) {
    var p = world(px, py), best = null, bd = Infinity, slack = 5 / view.k;
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (active && n.topic !== active) continue;
      var dx = n.x - p.x, dy = n.y - p.y, d = dx * dx + dy * dy, lim = (n.r + slack) * (n.r + slack);
      if (d < lim && d < bd) { bd = d; best = n; }
    }
    return best;
  }
  function pos(ev) { var r = canvas.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }

  var pointers = {}, dragged = false, startPos = null, pinch = null, raf = false;
  canvas.addEventListener("pointerdown", function (ev) {
    canvas.setPointerCapture(ev.pointerId);
    pointers[ev.pointerId] = pos(ev);
    startPos = pos(ev); dragged = false;
    var ids = Object.keys(pointers);
    if (ids.length === 2) pinch = pinchState();
    tip.hidden = true;
  });
  function pinchState() {
    var ids = Object.keys(pointers), a = pointers[ids[0]], b = pointers[ids[1]];
    return { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
  }
  canvas.addEventListener("pointermove", function (ev) {
    var p = pos(ev), ids = Object.keys(pointers);
    if (pointers[ev.pointerId]) {
      var prev = pointers[ev.pointerId];
      pointers[ev.pointerId] = p;
      if (ids.length >= 2 && pinch) {
        var s = pinchState();
        zoomAt(s.cx, s.cy, s.d / pinch.d);
        view.x += s.cx - pinch.cx; view.y += s.cy - pinch.cy;
        pinch = s; userMoved = true; dragged = true; schedule();
        return;
      }
      if (Math.hypot(p.x - startPos.x, p.y - startPos.y) > 4) dragged = true;
      if (dragged) {
        view.x += p.x - prev.x; view.y += p.y - prev.y; userMoved = true;
        canvas.classList.add("dragging"); tip.hidden = true; schedule();
      }
    } else if (ev.pointerType !== "touch") {
      var n = pick(p.x, p.y);
      if (n !== hover) { hover = n; schedule(); }
      canvas.style.cursor = n ? "pointer" : "";
      if (n) {
        tip.textContent = n.title; tip.hidden = false;
        var tw = tip.offsetWidth;
        tip.style.left = Math.min(w - tw - 6, Math.max(6, p.x + 12)) + "px";
        tip.style.top = Math.max(6, p.y - 34) + "px";
      } else tip.hidden = true;
    }
  });
  function endPointer(ev) {
    var wasDrag = dragged;
    var p = pos(ev);
    delete pointers[ev.pointerId];
    canvas.classList.remove("dragging");
    pinch = null;
    if (ev.type === "pointerup" && !wasDrag && Object.keys(pointers).length === 0) {
      var n = pick(p.x, p.y);
      if (n) location.href = "/maqola/" + n.slug + "/";
    }
  }
  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);
  canvas.addEventListener("pointerleave", function () { tip.hidden = true; if (hover) { hover = null; schedule(); } });
  canvas.addEventListener("wheel", function (ev) {
    ev.preventDefault();
    var p = pos(ev);
    zoomAt(p.x, p.y, Math.exp(-ev.deltaY * 0.0015));
    userMoved = true; schedule();
  }, { passive: false });

  function zoomAt(px, py, f) {
    var k = Math.max(0.03, Math.min(8, view.k * f)), r = k / view.k;
    view.x = px - (px - view.x) * r; view.y = py - (py - view.y) * r; view.k = k;
  }
  function schedule() { if (!raf) { raf = true; requestAnimationFrame(function () { raf = false; draw(); }); } }

  if (chips) {
    chips.addEventListener("click", function (ev) {
      var b = ev.target.closest("button[data-topic]");
      if (!b) return;
      active = b.getAttribute("data-topic") || "";
      var all = chips.querySelectorAll("button");
      for (var i = 0; i < all.length; i++) all[i].setAttribute("aria-pressed", String(all[i] === b));
      draw();
    });
  }
})();
