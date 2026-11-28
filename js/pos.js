/* Kadai live POS demo - runs fully in the browser with sample data */
(function () {
  "use strict";

  var KEY = "kadai-demo-v1";
  var LOW = 1; // alert when one or none left

  // seeded random so the sample IMEIs are the same on every visit
  var seed = 20261128;
  function rnd() { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }

  function luhn(body) {
    var sum = 0;
    for (var i = 0; i < body.length; i++) {
      var d = +body[body.length - 1 - i];
      if (i % 2 === 0) { d *= 2; if (d > 9) d -= 9; }
      sum += d;
    }
    return (10 - (sum % 10)) % 10;
  }
  function makeImei(tac) {
    var s = tac;
    while (s.length < 14) s += Math.floor(rnd() * 10);
    return s + luhn(s);
  }
  function fmtImei(s) { return s.slice(0, 2) + " " + s.slice(2, 8) + " " + s.slice(8, 14) + " " + s.slice(14); }

  var CATALOG = [
    { id: "a15",  name: "Galaxy A15 5G",      v: "8/128 . Blue",       c: "New",    price: 17499, cost: 14200, tac: "352096", n: 5 },
    { id: "m35",  name: "Galaxy M35 5G",      v: "6/128 . Dark Blue",  c: "New",    price: 16999, cost: 14100, tac: "352381", n: 2 },
    { id: "rn13", name: "Redmi Note 13 5G",   v: "8/256 . Black",      c: "New",    price: 19999, cost: 16900, tac: "861724", n: 4 },
    { id: "r13c", name: "Redmi 13C",          v: "4/128 . Green",      c: "New",    price: 8999,  cost: 7450,  tac: "862113", n: 6 },
    { id: "vt3",  name: "Vivo T3 5G",         v: "8/128 . Cosmic Blue",c: "New",    price: 19499, cost: 16300, tac: "866203", n: 3 },
    { id: "a79",  name: "Oppo A79 5G",        v: "8/128 . Glowing Green", c: "New", price: 17999, cost: 15200, tac: "869417", n: 1 },
    { id: "nz70", name: "Realme Narzo 70 5G", v: "6/128 . Ice Blue",   c: "New",    price: 15499, cost: 12950, tac: "863901", n: 3 },
    { id: "ce4",  name: "OnePlus Nord CE4",   v: "8/256 . Celadon",    c: "New",    price: 26999, cost: 23400, tac: "864522", n: 2 },
    { id: "i13",  name: "iPhone 13",          v: "128 . Midnight . 89% battery", c: "Used", price: 38500, cost: 31000, tac: "353010", n: 2 },
    { id: "s21",  name: "Galaxy S21 FE",      v: "8/128 . Graphite . box", c: "Used", price: 18500, cost: 14000, tac: "350417", n: 1 },
    { id: "i12",  name: "iPhone 12",          v: "64 . Blue . Grade A", c: "Refurb", price: 29999, cost: 24500, tac: "356730", n: 3 },
    { id: "p2a",  name: "Phone (2a)",         v: "8/128 . White . Grade B", c: "Refurb", price: 17999, cost: 14300, tac: "351982", n: 1 },
    { id: "px6",  name: "Poco X6 5G",         v: "8/256 . Grade A",    c: "Refurb", price: 15999, cost: 12600, tac: "867350", n: 2 }
  ];

  function freshState() {
    seed = 20261128;
    var stock = {};
    CATALOG.forEach(function (p) {
      stock[p.id] = [];
      for (var i = 0; i < p.n; i++) stock[p.id].push(makeImei(p.tac));
    });
    return { stock: stock, cart: [], sales: 0, profit: 0, inv: 2381 };
  }

  var S;
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
  if (!S || !S.stock) S = freshState();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  var $ = function (id) { return document.getElementById(id); };
  var list = $("stockList"), cartList = $("cartList"), input = $("scanInput");
  if (!list) return;
  var filter = "all";

  function byId(id) { for (var i = 0; i < CATALOG.length; i++) if (CATALOG[i].id === id) return CATALOG[i]; }
  function rs(n) { return "Rs " + Math.round(n).toLocaleString("en-IN"); }
  function two(n) { return n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function inCart(imei) { return S.cart.some(function (c) { return c.imei === imei; }); }
  function avail(id) { return S.stock[id].filter(function (m) { return !inCart(m); }); }

  function renderList() {
    var q = (input.value || "").trim().toLowerCase().replace(/\s/g, "");
    list.innerHTML = "";
    CATALOG.forEach(function (p) {
      if (filter !== "all" && p.c !== filter) return;
      var a = avail(p.id);
      if (q) {
        var hit = (p.name + p.v).toLowerCase().replace(/\s/g, "").indexOf(q) > -1 ||
          S.stock[p.id].some(function (m) { return m.indexOf(q) > -1; });
        if (!hit) return;
      }
      var li = document.createElement("li");
      li.className = "item" + (a.length ? "" : " sold-out");
      li.dataset.id = p.id;
      var qc = a.length === 0 ? "out" : (a.length <= LOW ? "low" : "");
      li.innerHTML =
        '<b>' + p.name + '<span class="cond ' + p.c + '">' + p.c + '</span></b>' +
        '<span class="price">' + rs(p.price) + '</span>' +
        '<span class="meta">' + p.v + (a.length ? " . " + fmtImei(a[0]).slice(0, 9) + "..." : "") + '</span>' +
        '<span class="qty ' + qc + '">' + (a.length ? a.length + " in stock" : "sold out") + '</span>';
      li.addEventListener("click", function () { add(p.id); });
      list.appendChild(li);
    });
    if (!list.children.length) list.innerHTML = '<li class="empty" style="color:var(--paper-dim);font-size:14px;padding:12px">No phone found for that IMEI or model.</li>';
  }

  function renderCart() {
    cartList.innerHTML = "";
    if (!S.cart.length) cartList.innerHTML = '<li class="empty">Scan a phone to start the bill.</li>';
    var total = 0;
    S.cart.forEach(function (c, i) {
      var p = byId(c.id); total += p.price;
      var li = document.createElement("li");
      li.className = "cart-row";
      li.innerHTML = '<div>' + p.name + '<span class="meta">IMEI ' + fmtImei(c.imei) + '</span></div>' +
        '<span class="mono">' + rs(p.price) + '</span><button class="rm" type="button" aria-label="Remove">&times;</button>';
      li.querySelector(".rm").addEventListener("click", function () { S.cart.splice(i, 1); save(); renderAll(); });
      cartList.appendChild(li);
    });
    var taxable = total / 1.18, gst = total - taxable;
    $("tTaxable").textContent = two(taxable);
    $("tCgst").textContent = two(gst / 2);
    $("tSgst").textContent = two(gst / 2);
    $("tTotal").textContent = rs(total);
    $("payBtn").disabled = !S.cart.length;
  }

  function setKpi(id, txt) {
    var el = $(id);
    if (el.textContent !== txt) { el.textContent = txt; el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); }
  }
  function renderKpis() {
    var total = 0, low = 0;
    CATALOG.forEach(function (p) { var n = avail(p.id).length; total += n; if (n <= LOW) low++; });
    setKpi("kSales", rs(S.sales));
    setKpi("kProfit", rs(S.profit));
    setKpi("kStock", String(total));
    setKpi("kLow", String(low));
  }
  function renderAll() { renderList(); renderCart(); renderKpis(); }

  function add(id) {
    var a = avail(id);
    if (!a.length) return;
    S.cart.push({ id: id, imei: a[0] });
    save(); renderAll();
    var el = list.querySelector('[data-id="' + id + '"]');
    if (el) { el.classList.add("flash"); setTimeout(function () { el.classList.remove("flash"); }, 900); }
  }

  function laser(done) {
    var l = $("scanLaser");
    if (window.gsap) {
      gsap.fromTo(l, { left: -10, opacity: 1 }, { left: "100%", duration: .55, ease: "power2.inOut", onComplete: function () { gsap.set(l, { opacity: 0 }); done(); } });
    } else done();
  }

  function scan() {
    var q = (input.value || "").trim().toLowerCase().replace(/\s/g, "");
    var pick = null;
    if (q) {
      CATALOG.some(function (p) {
        var a = avail(p.id);
        var m = a.filter(function (x) { return x.indexOf(q) > -1; })[0];
        if (m) { pick = { id: p.id, imei: m }; return true; }
        if ((p.name + p.v).toLowerCase().replace(/\s/g, "").indexOf(q) > -1 && a.length) { pick = { id: p.id, imei: a[0] }; return true; }
      });
    } else {
      var pool = [];
      CATALOG.forEach(function (p) { avail(p.id).forEach(function (m) { pool.push({ id: p.id, imei: m }); }); });
      pick = pool[Math.floor(Math.random() * pool.length)];
    }
    laser(function () {
      if (!pick) { input.value = ""; renderList(); return; }
      input.value = "";
      input.placeholder = "Scanned " + fmtImei(pick.imei);
      S.cart.push(pick); save(); renderAll();
      var el = list.querySelector('[data-id="' + pick.id + '"]');
      if (el) { el.classList.add("flash"); el.scrollIntoView({ block: "nearest", behavior: "smooth" }); setTimeout(function () { el.classList.remove("flash"); }, 900); }
      clearTimeout(scan.t);
      scan.t = setTimeout(function () { input.placeholder = "Type or scan IMEI / model"; }, 1800);
    });
  }

  function pay() {
    if (!S.cart.length) return;
    S.inv += 1;
    var now = new Date();
    var wdate = new Date(now.getTime() + 365 * 864e5);
    var d = function (x) { return x.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }); };
    var total = 0, cost = 0, rows = "";
    S.cart.forEach(function (c) {
      var p = byId(c.id); total += p.price; cost += p.cost;
      rows += '<div class="row"><span>' + p.name + ' (' + p.c + ')</span><span>' + two(p.price) + '</span></div>' +
        '<div class="imei">IMEI ' + fmtImei(c.imei) + ' . HSN 8517</div>';
      S.stock[c.id] = S.stock[c.id].filter(function (m) { return m !== c.imei; });
    });
    var taxable = total / 1.18, gst = total - taxable;
    var cust = ($("custName").value || "Walk-in").replace(/[<>&"]/g, "");
    var html =
      '<p class="c big">KADAI DEMO MOBILES</p>' +
      '<p class="c">Mavoor Road, Kozhikode, Kerala</p>' +
      '<p class="c">GSTIN 32AAAAA0000A1Z5 (sample)</p><hr>' +
      '<p class="c" style="font-weight:700">TAX INVOICE</p>' +
      '<div class="row"><span>INV-' + S.inv + '</span><span>' + d(now) + '</span></div>' +
      '<div class="row"><span>Customer</span><span>' + cust + '</span></div><hr>' +
      rows + '<hr>' +
      '<div class="row"><span>Taxable value</span><span>' + two(taxable) + '</span></div>' +
      '<div class="row"><span>CGST 9%</span><span>' + two(gst / 2) + '</span></div>' +
      '<div class="row"><span>SGST 9%</span><span>' + two(gst / 2) + '</span></div><hr>' +
      '<div class="row tot"><span>TOTAL</span><span>Rs ' + two(total) + '</span></div><hr>' +
      '<p class="c">Warranty valid till ' + d(wdate) + '</p>' +
      '<p class="c">Thank you. Visit again.</p>' +
      '<div class="bars"></div>';
    S.sales += total; S.profit += total - cost; S.cart = [];
    save();
    var r = $("receipt");
    r.classList.remove("idle");
    r.innerHTML = html;
    if (window.gsap) {
      gsap.fromTo(r, { yPercent: -100, y: 0 }, { yPercent: 0, duration: 1.6, ease: "steps(14)" });
    } else r.style.transform = "none";
    renderAll();
  }

  function reset() {
    S = freshState(); save();
    var r = $("receipt"); r.classList.add("idle"); r.innerHTML = '<p class="r-wait">Waiting for a bill...</p>';
    if (window.gsap) gsap.set(r, { clearProps: "transform" });
    renderAll();
  }

  $("scanBtn").addEventListener("click", scan);
  input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); scan(); } });
  input.addEventListener("input", renderList);
  $("payBtn").addEventListener("click", pay);
  $("resetBtn").addEventListener("click", reset);
  document.querySelectorAll("#chips .chip").forEach(function (b) {
    b.addEventListener("click", function () {
      document.querySelectorAll("#chips .chip").forEach(function (x) { x.classList.remove("on"); });
      b.classList.add("on"); filter = b.dataset.f; renderList();
    });
  });

  $("receipt").classList.add("idle");
  renderAll();

  // expose helpers for the ticker and the 3D scene
  window.KADAI = {
    sampleImeis: function () {
      var out = [];
      CATALOG.forEach(function (p) { S.stock[p.id].slice(0, 2).forEach(function (m) { out.push({ imei: fmtImei(m), name: p.name, c: p.c }); }); });
      return out;
    },
    fmtImei: fmtImei
  };
})();
