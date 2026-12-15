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

  var nodes = [], edges = [], byId = {}, colors = {}, groups = [];
  var active = "";
  var w = 0, h = 0, dpr = 1;
  var view = { k: 1, x: 0, y: 0 };
  var userMoved = false;
  var hover = null;
  var settled = false;

  /* Force layout runs in a Web Worker so the main thread only draws. */
  function layoutWorker() {
    var N, X, Y, VX, VY, CX, CY, EA, EB, EW, alpha = 1, parity = 0;
    function cellKey(cx, cy) { return (cx + 32768) * 65536 + (cy + 32768); }
    function tick() {
      var cell = 36, grid = new Map(), i, j, k, list, key;
      for (i = 0; i < N; i++) {
        key = cellKey(Math.floor(X[i] / cell), Math.floor(Y[i] / cell));
        list = grid.get(key);
        if (list) list.push(i); else grid.set(key, [i]);
      }
      var half = N > 1500;
      parity ^= 1;
      for (i = 0; i < N; i++) {
        if (half && (i & 1) !== parity) { VX[i] += (CX[i] - X[i]) * 0.012 * alpha; VY[i] += (CY[i] - Y[i]) * 0.012 * alpha; continue; }
        var cx = Math.floor(X[i] / cell), cy = Math.floor(Y[i] / cell), boost = half ? 2 : 1;
        for (var gx = -1; gx <= 1; gx++) for (var gy = -1; gy <= 1; gy++) {
          list = grid.get(cellKey(cx + gx, cy + gy));
          if (!list) continue;
          for (k = 0; k < list.length; k++) {
            j = list[k];
            if (j === i) continue;
            var dx = X[i] - X[j], dy = Y[i] - Y[j], d2 = dx * dx + dy * dy;
            if (d2 > 1296) continue;
            if (d2 < 0.01) { dx = Math.random() - 0.5; dy = Math.random() - 0.5; d2 = 0.25; }
            var d = Math.sqrt(d2), f = (36 - d) / d * 0.35 * alpha * boost;
            VX[i] += dx * f; VY[i] += dy * f;
          }
        }
        VX[i] += (CX[i] - X[i]) * 0.012 * alpha; VY[i] += (CY[i] - Y[i]) * 0.012 * alpha;
        VX[i] -= X[i] * 0.0012 * alpha; VY[i] -= Y[i] * 0.0012 * alpha;
      }
      for (i = 0; i < EA.length; i++) {
        var a = EA[i], b = EB[i], ex = X[b] - X[a], ey = Y[b] - Y[a], ed = Math.sqrt(ex * ex + ey * ey) || 0.01;
        var pull = (ed - 38) / ed * 0.03 * alpha * (0.5 + Math.min(1, EW[i] * 2));
        VX[a] += ex * pull; VY[a] += ey * pull; VX[b] -= ex * pull; VY[b] -= ey * pull;
      }
      for (i = 0; i < N; i++) { VX[i] *= 0.82; VY[i] *= 0.82; X[i] += VX[i]; Y[i] += VY[i]; }
      alpha *= 0.975;
    }
    function send(done) {
      var p = new Float32Array(2 * N);
      for (var i = 0; i < N; i++) { p[2 * i] = X[i]; p[2 * i + 1] = Y[i]; }
      self.postMessage({ pos: p, done: done }, [p.buffer]);
    }
    self.onmessage = function (ev) {
      var d = ev.data;
      N = d.n; X = d.x; Y = d.y; CX = d.cx; CY = d.cy; EA = d.ea; EB = d.eb; EW = d.ew;
      VX = new Float64Array(N); VY = new Float64Array(N);
      if (d.sync) { while (alpha > 0.03) tick(); send(true); return; }
      var last = 0;
      (function step() {
        var t0 = Date.now();
        do { tick(); } while (alpha > 0.03 && Date.now() - t0 < 25);
        var done = alpha <= 0.03;
        if (done || Date.now() - last > 400) { send(done); last = Date.now(); }
        if (!done) setTimeout(step, 0);
      })();
    };
  }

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
    var zero = { x: 0, y: 0 };
    nodes = data.nodes.map(function (n, i) {
      var c = centers[n.topic] || zero;
      var a = Math.random() * Math.PI * 2, r = Math.random() * ringR * 0.5 + 5;
      var node = {
        id: n.id, title: n.title, slug: n.slug, topic: n.topic,
        r: 3 + Math.min(5, Math.sqrt(n.size) * 1.4),
        c: colors[n.topic] || "#8a8a8a",
        x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r, cx: c.x, cy: c.y, i: i,
      };
      byId[n.id] = node;
      return node;
    });
    var ea = [], eb = [], ew = [];
    data.edges.forEach(function (e) {
      var a = byId[e.source], b = byId[e.target];
      if (!a || !b) return;
      edges.push({ a: a, b: b, w: e.weight });
      ea.push(a.i); eb.push(b.i); ew.push(e.weight);
    });
    var gmap = {};
    nodes.forEach(function (n) {
      var g = gmap[n.topic] || (gmap[n.topic] = { topic: n.topic, c: n.c, nodes: [] });
      g.nodes.push(n);
    });
    groups = Object.keys(gmap).map(function (k) { return gmap[k]; });

    resize();
    var blob = new Blob(["(" + layoutWorker.toString() + ")()"], { type: "text/javascript" });
    var url = URL.createObjectURL(blob);
    var worker = new Worker(url);
    URL.revokeObjectURL(url);
    worker.onmessage = function (ev) {
      var p = ev.data.pos;
      for (var i = 0; i < nodes.length; i++) { nodes[i].x = p[2 * i]; nodes[i].y = p[2 * i + 1]; }
      settled = !!ev.data.done;
      if (!userMoved) fit();
      schedule();
      if (settled) worker.terminate();
    };
    var N = nodes.length;
    worker.postMessage({
      n: N, sync: reduce,
      x: Float64Array.from(nodes, function (n) { return n.x; }),
      y: Float64Array.from(nodes, function (n) { return n.y; }),
      cx: Float64Array.from(nodes, function (n) { return n.cx; }),
      cy: Float64Array.from(nodes, function (n) { return n.cy; }),
      ea: Int32Array.from(ea), eb: Int32Array.from(eb), ew: Float64Array.from(ew),
    });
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

  var themeCache = { theme: null, muted: "#888", text: "#000" };
  function themeColors() {
    var t = document.documentElement.dataset.theme || "light";
    if (themeCache.theme !== t) {
      var cs = getComputedStyle(document.documentElement);
      themeCache = { theme: t, muted: cs.getPropertyValue("--muted").trim() || "#888", text: cs.getPropertyValue("--text").trim() || "#000" };
    }
    return themeCache;
  }

  function draw() {
    var tc = themeColors();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr * view.k, 0, 0, dpr * view.k, dpr * view.x, dpr * view.y);
    var i, e, n;
    ctx.lineWidth = 1 / view.k;
    ctx.strokeStyle = tc.muted;
    ctx.globalAlpha = active ? 0.07 : 0.28;
    ctx.beginPath();
    for (i = 0; settled && i < edges.length; i++) {
      e = edges[i];
      if (!active || !(e.a.topic === active && e.b.topic === active)) { ctx.moveTo(e.a.x, e.a.y); ctx.lineTo(e.b.x, e.b.y); }
    }
    ctx.stroke();
    if (active && settled) {
      ctx.globalAlpha = 0.6; ctx.strokeStyle = colors[active] || "#888"; ctx.beginPath();
      for (i = 0; i < edges.length; i++) {
        e = edges[i];
        if (e.a.topic === active && e.b.topic === active) { ctx.moveTo(e.a.x, e.a.y); ctx.lineTo(e.b.x, e.b.y); }
      }
      ctx.stroke();
    }
    // one path per topic colour keeps draw calls few even with thousands of nodes
    for (var g = 0; g < groups.length; g++) {
      var grp = groups[g];
      ctx.globalAlpha = active && grp.topic !== active ? 0.13 : 1;
      ctx.fillStyle = grp.c;
      ctx.beginPath();
      for (i = 0; i < grp.nodes.length; i++) {
        n = grp.nodes[i];
        ctx.moveTo(n.x + n.r, n.y);
        ctx.arc(n.x, n.y, n.r, 0, 6.2832);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (hover) {
      ctx.lineWidth = 2 / view.k; ctx.strokeStyle = tc.text;
      ctx.beginPath(); ctx.arc(hover.x, hover.y, hover.r + 2 / view.k, 0, 6.2832); ctx.stroke();
    }
  }

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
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
    if (Object.keys(pointers).length === 2) pinch = pinchState();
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
