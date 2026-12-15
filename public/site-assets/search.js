(function () {
  "use strict";
  var input = document.getElementById("q");
  var list = document.getElementById("results");
  var count = document.getElementById("count");
  if (!input || !list || typeof MiniSearch === "undefined") return;

  function norm(t) {
    return t.toLowerCase().replace(/[ʻʼ’‘`´']/g, "'");
  }
  var docs = [];
  var index = null;

  function esc(s) {
    return s.replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function render(q) {
    list.textContent = "";
    if (!index || !q.trim()) { count.textContent = ""; return; }
    var res = index.search(q, { prefix: true, fuzzy: 0.15, boost: { title: 3, excerpt: 1.5 } }).slice(0, 50);
    count.textContent = res.length ? res.length + " ta natija" : "Hech narsa topilmadi";
    list.innerHTML = res.map(function (r) {
      var d = docs[r.id];
      return '<li><a class="row" href="/maqola/' + esc(d.slug) + '/"><span class="row-title">' + esc(d.title) +
        '</span><span class="row-meta">' + esc(d.date) + "</span></a></li>";
    }).join("");
  }

  var params = new URLSearchParams(location.search);
  input.value = params.get("q") || "";
  fetch("/data/search-index.json")
    .then(function (r) { return r.json(); })
    .then(function (data) {
      docs = data;
      var items = data.map(function (d, i) { return { id: i, title: d.title, excerpt: d.excerpt, text: d.text, topics: d.topics.join(" ") }; });
      index = new MiniSearch({
        fields: ["title", "excerpt", "text", "topics"],
        processTerm: function (t) { return norm(t); },
        searchOptions: { combineWith: "AND" },
      });
      // index in small chunks so typing and scrolling stay responsive on slow phones
      var pos = 0;
      (function chunk() {
        index.addAll(items.slice(pos, pos + 60));
        pos += 60;
        if (pos < items.length) setTimeout(chunk, 0); else render(input.value);
      })();
    });
  input.addEventListener("input", function () {
    var q = input.value;
    history.replaceState(null, "", q ? "?q=" + encodeURIComponent(q) : location.pathname);
    render(q);
  });
})();
