/* Kadai - scroll story. Motion language: a barcode scanner.
   Things are revealed by a scan line, digits decode, paper prints. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.KADAI_STATE = { mode: "hero", p: 0, stage: -1 };

  /* IMEI ticker: the live stock feed */
  var ticker = document.getElementById("ticker");
  if (ticker && window.KADAI) {
    var items = window.KADAI.sampleImeis();
    var html = items.map(function (x) {
      return '<span>IMEI <b>' + x.imei + '</b> ' + x.name + ' <em class="' + (x.c === "New" ? "" : "s") + '">' + x.c.toUpperCase() + '</em></span>';
    }).join("");
    ticker.innerHTML = html + html;
  }

  if (!window.gsap) return;
  gsap.registerPlugin(ScrollTrigger);

  /* Hero intro: lines rise like paper from a slot */
  gsap.from(".hero-title .line > span", { yPercent: 110, duration: 1, ease: "power4.out", stagger: .09, delay: .15 });
  gsap.from([".hero-sub", ".hero-cta", ".hero-stack", ".hero-hud"], { opacity: 0, y: 16, duration: .8, ease: "power3.out", stagger: .08, delay: .6 });
  gsap.from(".nav", { y: -30, opacity: 0, duration: .8, ease: "power3.out", delay: .2 });

  /* HUD IMEI cycles through the sample stock with a decode effect */
  var hudImei = document.getElementById("hudImei"), hudStatus = document.getElementById("hudStatus");
  function decode(el, target, dur) {
    if (!el) return;
    var t0 = performance.now(), chars = "0123456789";
    function step(now) {
      var k = Math.min(1, (now - t0) / dur), n = Math.floor(target.length * k), out = "";
      for (var i = 0; i < target.length; i++) out += i < n || target[i] === " " ? target[i] : chars[Math.floor(Math.random() * 10)];
      el.textContent = out;
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  window.KADAI_decode = decode;
  if (window.KADAI && hudImei && !reduce) {
    var pool = window.KADAI.sampleImeis(), hi = 0;
    var statuses = ["IN STOCK", "VERIFIED", "IN STOCK", "WARRANTY OK"];
    setInterval(function () {
      hi = (hi + 1) % pool.length;
      decode(hudImei, pool[hi].imei, 700);
      hudStatus.textContent = statuses[hi % statuses.length];
    }, 3200);
  }

  /* Scan reveal: a teal line sweeps down and uncovers the heading */
  gsap.utils.toArray("[data-scan]").forEach(function (el) {
    var line = document.createElement("span");
    line.className = "scan-line";
    el.appendChild(line);
    var tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 82%", once: true } });
    tl.set(el, { clipPath: "inset(0 0 100% 0)" })
      .set(line, { top: 0, opacity: 1 })
      .to(el, { clipPath: "inset(0 0 0% 0)", duration: .9, ease: "power2.inOut" }, 0)
      .to(line, { top: "100%", duration: .9, ease: "power2.inOut" }, 0)
      .to(line, { opacity: 0, duration: .25 });
  });

  /* Counter chaos: notes start scattered, then snap into a tidy grid */
  gsap.utils.toArray(".note").forEach(function (n, i) {
    var r = +n.dataset.mess || 0;
    gsap.fromTo(n,
      { rotate: r, y: 60 + i * 24, x: (i % 2 ? 1 : -1) * 30 },
      { rotate: 0, y: 0, x: 0, ease: "none",
        scrollTrigger: { trigger: ".chaos-grid", start: "top 95%", end: "top 35%", scrub: .6 } });
  });

  /* Passport: pinned story, drives the 3D phone */
  var pp = document.getElementById("passport");
  var steps = document.querySelectorAll("#ppSteps li");
  var ppImei = document.getElementById("ppImei"), ppGrade = document.getElementById("ppGrade"), ppBar = document.getElementById("ppBar");
  var ppCard = document.getElementById("ppCard");
  var imeiFull = "35 209611 482337 6", decoded = false, lastStage = -2;
  gsap.set(ppCard, { autoAlpha: 0, x: 40 });
  ScrollTrigger.create({
    trigger: pp, start: "top top", end: "bottom bottom",
    onUpdate: function (self) {
      var p = self.progress;
      window.KADAI_STATE.p = p;
      ppBar.style.width = (p * 100).toFixed(1) + "%";
      var showCard = p > .08;
      if (showCard && !decoded) { decoded = true; gsap.to(ppCard, { autoAlpha: 1, x: 0, duration: .6, ease: "power3.out" }); decode(ppImei, imeiFull, 900); }
      if (!showCard && decoded) { decoded = false; gsap.to(ppCard, { autoAlpha: 0, x: 40, duration: .3 }); ppImei.textContent = "-- ------ ------ -"; }
      var stage = p < .16 ? -1 : Math.min(6, Math.floor((p - .16) / .8 * 7));
      window.KADAI_STATE.stage = stage;
      if (stage !== lastStage) {
        lastStage = stage;
        steps.forEach(function (li, i) {
          li.classList.toggle("done", i < stage);
          li.classList.toggle("now", i === stage);
        });
        var graded = stage >= 5;
        ppGrade.textContent = stage >= 6 ? "REFURB . GRADE B" : stage === 5 ? "TRADE-IN" : stage >= 2 ? "SOLD" : "NEW";
        ppGrade.classList.toggle("b", graded);
      }
    }
  });

  /* Which scene is on screen: hero or passport. Off otherwise to save battery. */
  var gl = document.getElementById("gl");
  var vis = { hero: true, pp: false };
  function upd() {
    window.KADAI_STATE.mode = vis.pp ? "pp" : (vis.hero ? "hero" : "off");
    gl.classList.toggle("off", !vis.pp && !vis.hero);
  }
  ScrollTrigger.create({ trigger: "#hero", start: "top bottom", end: "bottom top", onToggle: function (s) { vis.hero = s.isActive; upd(); } });
  ScrollTrigger.create({ trigger: pp, start: "top bottom", end: "bottom top", onToggle: function (s) { vis.pp = s.isActive; upd(); } });

  /* Demo window rises in */
  gsap.from(".app", { y: 80, opacity: 0, duration: 1, ease: "power3.out", scrollTrigger: { trigger: ".app", start: "top 88%", once: true } });

  /* Tools: tiles are scanned in one by one */
  gsap.from(".tile", { opacity: 0, y: 30, duration: .6, ease: "power3.out", stagger: .06, scrollTrigger: { trigger: ".bento", start: "top 80%", once: true } });
  gsap.from(".spark i", { scaleY: 0, duration: .8, ease: "power3.out", stagger: .05, scrollTrigger: { trigger: ".spark", start: "top 90%", once: true } });

  /* Repair video only plays while visible */
  document.querySelectorAll("video[data-autoplay]").forEach(function (v) {
    ScrollTrigger.create({ trigger: v, start: "top bottom", end: "bottom top",
      onToggle: function (s) { if (s.isActive) { v.preload = "auto"; v.play().catch(function () {}); } else v.pause(); } });
  });

  /* Multi-shop vaults: each shop locks in, one after another */
  var vaults = document.getElementById("vaults");
  if (vaults) {
    var towns = ["Kozhikode", "Kannur", "Malappuram", "Kasaragod", "Wayanad", "", "", "Thrissur", "Palakkad", "", "", "Kochi", "Kottayam", "Alappuzha", "Kollam", "Trivandrum"];
    var n = 0;
    towns.forEach(function (t) {
      var d = document.createElement("div");
      d.className = "vault";
      if (!t) { d.style.visibility = "hidden"; }
      else { n++; d.innerHTML = '<span>SHOP ' + (n < 10 ? "0" + n : n) + '</span><div class="lock"></div><b>' + t + '</b>'; }
      vaults.appendChild(d);
    });
    var vs = vaults.querySelectorAll(".vault:not([style])");
    ScrollTrigger.create({ trigger: vaults, start: "top 70%", once: true, onEnter: function () {
      vs.forEach(function (v, i) { setTimeout(function () { v.classList.add("on"); }, i * 140); });
    } });
  }

  /* Ownership layers stack up like the real architecture */
  gsap.from(".layer", { y: 50, opacity: 0, duration: .7, ease: "power3.out", stagger: .12, scrollTrigger: { trigger: ".stack", start: "top 82%", once: true } });

  /* Final: the IMEI decodes one last time */
  var fin = document.getElementById("finalImei");
  ScrollTrigger.create({ trigger: ".final", start: "top 70%", once: true, onEnter: function () { decode(fin, "35 209611 482337 6", 1100); } });
})();
