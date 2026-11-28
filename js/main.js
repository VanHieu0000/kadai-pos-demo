/* Kadai - scroll story. Motion language: a barcode scanner.
   Things are revealed by a scan line, digits decode, paper prints, stamps land. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.KADAI_STATE = { mode: "hero", p: 0, stage: -1, fp: 0 };
  var IMEI = "35 209611 482337 6";

  /* IMEI ticker: the live stock feed */
  var ticker = document.getElementById("ticker");
  if (ticker && window.KADAI) {
    var html = window.KADAI.sampleImeis().map(function (x) {
      return '<span>IMEI <b>' + x.imei + '</b> ' + x.name + ' <em class="' + (x.c === "New" ? "" : "s") + '">' + x.c.toUpperCase() + '</em></span>';
    }).join("");
    ticker.innerHTML = html + html;
  }

  /* digits decode like a scanner reading them */
  function decode(el, target, dur) {
    if (!el) return;
    if (reduce) { el.textContent = target; return; }
    var t0 = performance.now(), chars = "0123456789";
    function step(now) {
      var k = Math.min(1, (now - t0) / dur), n = Math.floor(target.length * k), out = "";
      for (var i = 0; i < target.length; i++) out += i < n || target[i] === " " ? target[i] : chars[Math.floor(Math.random() * 10)];
      el.textContent = out;
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* smooth anchors */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      var t = document.querySelector(a.getAttribute("href"));
      if (!t) return;
      e.preventDefault();
      window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - (a.getAttribute("href") === "#demo" ? 40 : 0), behavior: reduce ? "auto" : "smooth" });
    });
  });

  if (!window.gsap) return;
  gsap.registerPlugin(ScrollTrigger);

  /* Hero intro: lines rise like paper out of a printer slot */
  gsap.from(".hero-title .line > span", { yPercent: 110, duration: 1.1, ease: "power4.out", stagger: .1, delay: .35 });
  gsap.from([".hero .eyebrow", ".hero-sub", ".hero-cta", ".hero-stack", ".hero-hud"], { opacity: 0, y: 16, duration: .8, ease: "power3.out", stagger: .08, delay: .8 });
  gsap.from(".nav", { y: -30, opacity: 0, duration: .8, ease: "power3.out", delay: .2 });
  gsap.from(".hero-digits span", { opacity: 0, x: 60, duration: 1.6, ease: "power3.out", stagger: .15, delay: .3 });
  gsap.to(".hero-digits", { yPercent: -30, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });

  /* HUD reads the sample stock */
  var hudImei = document.getElementById("hudImei"), hudStatus = document.getElementById("hudStatus");
  if (window.KADAI && hudImei && !reduce) {
    var pool = window.KADAI.sampleImeis(), hi = 0, statuses = ["IN STOCK", "VERIFIED", "IN STOCK", "WARRANTY OK"];
    setInterval(function () {
      hi = (hi + 1) % pool.length;
      decode(hudImei, pool[hi].imei, 700);
      hudStatus.textContent = statuses[hi % statuses.length];
    }, 4000);
  }

  /* Scan reveal for headings */
  gsap.utils.toArray("[data-scan]").forEach(function (el) {
    var line = document.createElement("span");
    line.className = "scan-line";
    el.appendChild(line);
    var tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 84%", once: true } });
    tl.set(el, { clipPath: "inset(0 0 100% 0)" })
      .set(line, { top: 0, opacity: 1 })
      .to(el, { clipPath: "inset(0 0 -10% 0)", duration: .9, ease: "power2.inOut" }, 0)
      .to(line, { top: "100%", duration: .9, ease: "power2.inOut" }, 0)
      .to(line, { opacity: 0, duration: .25 });
  });

  /* 01 Counter chaos: notes scattered, snap into order; photos drift like on a counter */
  gsap.utils.toArray(".note").forEach(function (n, i) {
    var r = +n.dataset.mess || 0;
    gsap.fromTo(n, { rotate: r, x: (i % 2 ? 1 : -1) * 40, y: 40 },
      { rotate: 0, x: 0, y: 0, ease: "none", scrollTrigger: { trigger: n, start: "top 98%", end: "top 55%", scrub: .6 } });
  });
  gsap.fromTo(".snap.s1", { rotate: -10, y: 40 }, { rotate: -4, y: 0, ease: "none", scrollTrigger: { trigger: ".snaps", start: "top 95%", end: "bottom 50%", scrub: .6 } });
  gsap.fromTo(".snap.s2", { rotate: 10, y: 80 }, { rotate: 3, y: 0, ease: "none", scrollTrigger: { trigger: ".snaps", start: "top 95%", end: "bottom 50%", scrub: .6 } });

  /* 02 Passport: drives the 3D phone */
  var pp = document.getElementById("passport");
  var steps = document.querySelectorAll("#ppSteps li");
  var ppImei = document.getElementById("ppImei"), ppGrade = document.getElementById("ppGrade"), ppBar = document.getElementById("ppBar");
  var ppCard = document.getElementById("ppCard"), ppNum = document.getElementById("ppNum"), ppStamp = document.getElementById("ppStamp");
  var decoded = false, lastStage = -2;
  gsap.set(ppCard, { autoAlpha: 0, x: 40 });
  ScrollTrigger.create({
    trigger: pp, start: "top top", end: "bottom bottom",
    onUpdate: function (self) {
      var p = self.progress;
      window.KADAI_STATE.p = p;
      ppBar.style.width = (p * 100).toFixed(1) + "%";
      var showCard = p > .07;
      if (showCard && !decoded) { decoded = true; gsap.to(ppCard, { autoAlpha: 1, x: 0, duration: .6, ease: "power3.out" }); decode(ppImei, IMEI, 900); }
      if (!showCard && decoded) { decoded = false; gsap.to(ppCard, { autoAlpha: 0, x: 40, duration: .3 }); ppImei.textContent = "-- ------ ------ -"; }
      var stage = p < .16 ? -1 : Math.min(6, Math.floor((p - .16) / .78 * 7));
      window.KADAI_STATE.stage = stage;
      if (stage !== lastStage) {
        lastStage = stage;
        steps.forEach(function (li, i) { li.classList.toggle("done", i < stage); li.classList.toggle("now", i === stage); });
        ppGrade.textContent = stage >= 6 ? "REFURB . GRADE B" : stage === 5 ? "TRADE-IN" : stage >= 2 ? "SOLD" : "NEW";
        ppGrade.classList.toggle("b", stage >= 5);
        ppNum.textContent = "0" + (stage + 1);
        ppStamp.classList.toggle("on", stage >= 6);
      }
    }
  });

  /* 03 Scene: film interstitial with timecode, subtitles and a final scan */
  var scene = document.getElementById("scene");
  var subs = scene.querySelectorAll(".sub"), tc = document.getElementById("tc"), sceneScan = document.getElementById("sceneScan");
  var lastSub = 0, scanned = false;
  ScrollTrigger.create({
    trigger: scene, start: "top top", end: "bottom bottom",
    onUpdate: function (self) {
      var p = self.progress, s = p < .33 ? 0 : p < .66 ? 1 : 2;
      if (s !== lastSub) { subs[lastSub].classList.remove("on"); subs[s].classList.add("on"); lastSub = s; }
      var f = Math.floor(p * 10 * 25), sec = 8 + Math.floor(f / 25);
      tc.textContent = "17:42:" + (sec < 10 ? "0" + sec : sec) + ":" + ("0" + (f % 25)).slice(-2);
      if (p > .72 && !scanned) { scanned = true; gsap.fromTo(sceneScan, { left: -10, opacity: 1 }, { left: "100%", duration: 1.1, ease: "power2.inOut", onComplete: function () { gsap.set(sceneScan, { opacity: 0 }); } }); }
      if (p < .6) scanned = false;
    }
  });
  gsap.fromTo(".scene video", { scale: 1.2 }, { scale: 1.02, ease: "none", scrollTrigger: { trigger: scene, start: "top bottom", end: "bottom bottom", scrub: true } });

  /* Which 3D shot is on screen */
  var gl = document.getElementById("gl");
  var vis = { hero: true, pp: false, fin: false };
  function upd() {
    window.KADAI_STATE.mode = vis.fin ? "final" : vis.pp ? "pp" : vis.hero ? "hero" : "off";
    gl.classList.toggle("off", !vis.pp && !vis.hero && !vis.fin);
  }
  ScrollTrigger.create({ trigger: "#hero", start: "top bottom", end: "bottom top", onToggle: function (s) { vis.hero = s.isActive; upd(); } });
  ScrollTrigger.create({ trigger: pp, start: "top bottom", end: "bottom top", onToggle: function (s) { vis.pp = s.isActive; upd(); } });

  /* 04 Demo */
  gsap.from(".app", { y: 80, opacity: 0, duration: 1, ease: "power3.out", scrollTrigger: { trigger: ".app", start: "top 90%", once: true } });
  gsap.from(".howto li", { x: 20, opacity: 0, duration: .5, stagger: .1, ease: "power3.out", scrollTrigger: { trigger: ".howto", start: "top 88%", once: true } });

  /* 05 Tools: tiles scanned in */
  ScrollTrigger.batch(".tile", { start: "top 90%", once: true, onEnter: function (b) { gsap.from(b, { opacity: 0, y: 30, duration: .6, ease: "power3.out", stagger: .07 }); } });
  gsap.from(".spark i", { scaleY: 0, duration: .8, ease: "power3.out", stagger: .05, scrollTrigger: { trigger: ".spark", start: "top 92%", once: true } });

  /* videos only play while visible */
  document.querySelectorAll("video[data-autoplay]").forEach(function (v) {
    ScrollTrigger.create({ trigger: v.closest("section"), start: "top bottom", end: "bottom top",
      onToggle: function (s) { if (s.isActive) { v.preload = "auto"; v.play().catch(function () {}); } else v.pause(); } });
  });

  /* 06 Shops: each shop locks into its own vault */
  var vaults = document.getElementById("vaults");
  if (vaults) {
    var towns = ["Kozhikode", "Kannur", "Malappuram", "Kasaragod", "Wayanad", "", "", "Thrissur", "Palakkad", "", "", "Kochi", "Kottayam", "Alappuzha", "Kollam", "Trivandrum"];
    var n = 0;
    towns.forEach(function (t) {
      var d = document.createElement("div");
      d.className = "vault";
      if (!t) d.style.visibility = "hidden";
      else { n++; d.innerHTML = '<span>SHOP ' + (n < 10 ? "0" + n : n) + '</span><div class="lock"></div><b>' + t + '</b>'; }
      vaults.appendChild(d);
    });
    var vs = vaults.querySelectorAll(".vault:not([style])");
    ScrollTrigger.create({ trigger: vaults, start: "top 72%", once: true, onEnter: function () {
      vs.forEach(function (v, i) { setTimeout(function () { v.classList.add("on"); }, i * 130); });
    } });
  }
  gsap.fromTo(".shops-bg img", { yPercent: -8 }, { yPercent: 0, ease: "none", scrollTrigger: { trigger: ".shops", start: "top bottom", end: "bottom top", scrub: true } });

  /* 07 Ownership: the stack separates into its real layers */
  gsap.fromTo(".plate.p1", { "--z": "10px" }, { "--z": window.innerWidth < 720 ? "80px" : "120px", ease: "none", scrollTrigger: { trigger: "#iso", start: "top 85%", end: "center 45%", scrub: .6 } });
  gsap.fromTo(".plate.p3", { "--z": "-10px" }, { "--z": window.innerWidth < 720 ? "-80px" : "-120px", ease: "none", scrollTrigger: { trigger: "#iso", start: "top 85%", end: "center 45%", scrub: .6 } });
  gsap.from(".layer, .get li", { y: 24, opacity: 0, duration: .6, ease: "power3.out", stagger: .07, scrollTrigger: { trigger: ".layers", start: "top 85%", once: true } });

  /* FINAL: the whole shelf gets scanned */
  var fin = document.getElementById("finalImei"), shelfCount = document.getElementById("shelfCount"), finDone = false;
  ScrollTrigger.create({ trigger: "#final", start: "top bottom", end: "bottom top", onToggle: function (s) { vis.fin = s.isActive; upd(); } });
  ScrollTrigger.create({
    trigger: "#final", start: "top 60%", end: "bottom bottom",
    onUpdate: function (self) {
      var p = self.progress;
      window.KADAI_STATE.fp = p;
      shelfCount.textContent = Math.min(40, Math.floor(p * 1.15 * 40));
      if (p > .82 && !finDone) { finDone = true; decode(fin, IMEI, 1000); }
    }
  });
  gsap.from(".final-title, .final .btn", { y: 40, opacity: 0, duration: .9, ease: "power3.out", stagger: .1, scrollTrigger: { trigger: "#final", start: "60% bottom", once: true } });

  /* Passport rail: the page's own life story */
  var rail = document.querySelector(".rail"), rli = document.querySelectorAll("#rail li");
  ScrollTrigger.create({ trigger: "#chaos", start: "top 60%", endTrigger: "#own", end: "bottom 40%", onToggle: function (s) { rail.classList.toggle("show", s.isActive); } });
  rli.forEach(function (li, i) {
    ScrollTrigger.create({ trigger: li.dataset.t, start: "top 55%", end: "bottom 55%",
      onToggle: function (s) {
        if (!s.isActive) return;
        rli.forEach(function (x, j) { x.classList.toggle("now", j === i); x.classList.toggle("done", j < i); });
      } });
  });

  window.addEventListener("load", function () { ScrollTrigger.refresh(); });
})();
