/* Kadai 3D: one phone, one laser, one passport.
   Hero: the phone waits on the counter and gets scanned.
   Passport: scroll moves the phone through its whole life. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const canvas = document.getElementById("gl");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
camera.position.set(0, 0, 9);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const TEAL = new THREE.Color("#19E3B1");
const SAFFRON = new THREE.Color("#FF9F1C");

/* lights */
scene.add(new THREE.AmbientLight(0xffffff, 0.25));
const rim = new THREE.PointLight(TEAL, 30, 20); rim.position.set(-3, 2, 3); scene.add(rim);
const warm = new THREE.PointLight(SAFFRON, 14, 20); warm.position.set(3, -2, 4); scene.add(warm);
const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(2, 4, 6); scene.add(key);

/* ---------- phone ---------- */
const W = 1.5, H = 3.1, D = 0.17;
const phone = new THREE.Group();
scene.add(phone);

const body = new THREE.Mesh(
  new RoundedBoxGeometry(W, H, D, 8, 0.2),
  new THREE.MeshPhysicalMaterial({ color: 0x1a2342, metalness: 0.85, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.15 })
);
phone.add(body);

/* rounded screen with correct UVs */
function roundedRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ShapeGeometry(s, 12);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + h / 2) / h);
  return g;
}
const SW = W - 0.1, SH = H - 0.1;
const scr = document.createElement("canvas"); scr.width = 512; scr.height = 1060;
const sctx = scr.getContext("2d");
const screenTex = new THREE.CanvasTexture(scr);
screenTex.colorSpace = THREE.SRGBColorSpace;
screenTex.anisotropy = 8;
const screen = new THREE.Mesh(roundedRect(SW, SH, 0.16), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
screen.position.z = D / 2 + 0.002;
phone.add(screen);

/* glass reflection layer */
const glass = new THREE.Mesh(roundedRect(SW, SH, 0.16), new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.08, clearcoat: 1 }));
glass.position.z = D / 2 + 0.004;
phone.add(glass);

/* back: camera island */
const island = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.62, 0.06, 4, 0.12), new THREE.MeshPhysicalMaterial({ color: 0x0e1428, metalness: 0.6, roughness: 0.35, clearcoat: 1 }));
island.position.set(-0.36, 1.08, -D / 2 - 0.02);
phone.add(island);
const lensMat = new THREE.MeshPhysicalMaterial({ color: 0x05070d, metalness: 0.2, roughness: 0.05, clearcoat: 1 });
const ringMat = new THREE.MeshStandardMaterial({ color: 0x9aa3b8, metalness: 1, roughness: 0.25 });
[[-0.13, 0.13], [0.13, 0.13], [-0.13, -0.13]].forEach(([x, y]) => {
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 32), ringMat);
  ring.rotation.x = Math.PI / 2; ring.position.set(island.position.x + x, island.position.y + y, -D / 2 - 0.06);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.052, 32), lensMat);
  lens.rotation.x = Math.PI / 2; lens.position.copy(ring.position); lens.position.z -= 0.003;
  phone.add(ring, lens);
});
/* back label: IMEI sticker, like the one on a real box */
const lab = document.createElement("canvas"); lab.width = 512; lab.height = 256;
(function () {
  const c = lab.getContext("2d");
  c.fillStyle = "#F5F1E8"; c.fillRect(0, 0, 512, 256);
  c.fillStyle = "#0B1020"; c.font = "bold 34px JetBrains Mono, monospace"; c.fillText("IMEI 1", 28, 58);
  c.font = "30px JetBrains Mono, monospace"; c.fillText("352096114823376", 28, 100);
  for (let x = 28; x < 484; x += 4) { const w = 1 + ((x * 7) % 5 === 0 ? 3 : (x * 3) % 4 === 0 ? 2 : 0); c.fillRect(x, 124, w, 84); }
  c.font = "22px JetBrains Mono, monospace"; c.fillText("kadai . passport", 28, 236);
})();
const labTex = new THREE.CanvasTexture(lab); labTex.colorSpace = THREE.SRGBColorSpace;
const label = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), new THREE.MeshStandardMaterial({ map: labTex, roughness: 0.6 }));
label.rotation.y = Math.PI; label.position.set(0, -0.8, -D / 2 - 0.003);
phone.add(label);

/* ---------- laser ---------- */
const glowCv = document.createElement("canvas"); glowCv.width = 256; glowCv.height = 128;
(function () {
  const c = glowCv.getContext("2d"), g = c.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, "rgba(25,227,177,0)"); g.addColorStop(0.5, "rgba(25,227,177,1)"); g.addColorStop(1, "rgba(25,227,177,0)");
  c.fillStyle = g; c.fillRect(0, 0, 256, 128);
  const hg = c.createLinearGradient(0, 0, 256, 0);
  hg.addColorStop(0, "rgba(0,0,0,0)"); hg.addColorStop(0.2, "rgba(0,0,0,1)"); hg.addColorStop(0.8, "rgba(0,0,0,1)"); hg.addColorStop(1, "rgba(0,0,0,0)");
  c.globalCompositeOperation = "destination-in"; c.fillStyle = hg; c.fillRect(0, 0, 256, 128);
})();
const glowTex = new THREE.CanvasTexture(glowCv);
const laser = new THREE.Group();
const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.018), new THREE.MeshBasicMaterial({ map: glowTex, color: 0xd9fff4, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.5), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
laser.add(glow, beam);
laser.position.z = D / 2 + 0.03;
phone.add(laser);

/* ---------- IMEI digits that fly out (passport) ---------- */
const DIG = "352096114823376";
const digits = [];
for (let i = 0; i < DIG.length; i++) {
  const c = document.createElement("canvas"); c.width = 64; c.height = 96;
  const x = c.getContext("2d");
  x.fillStyle = "#19E3B1"; x.font = "bold 72px JetBrains Mono, monospace"; x.textAlign = "center"; x.textBaseline = "middle";
  x.shadowColor = "#19E3B1"; x.shadowBlur = 16; x.fillText(DIG[i], 32, 52);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.set(0.2, 0.3, 1);
  s.visible = false;
  scene.add(s);
  digits.push(s);
}

/* ---------- dust: the shop light ---------- */
const dustGeo = new THREE.BufferGeometry();
const dn = 260, dp = new Float32Array(dn * 3);
for (let i = 0; i < dn; i++) { dp[i * 3] = (Math.random() - .5) * 14; dp[i * 3 + 1] = (Math.random() - .5) * 8; dp[i * 3 + 2] = (Math.random() - .5) * 6 - 1; }
dustGeo.setAttribute("position", new THREE.BufferAttribute(dp, 3));
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: TEAL, size: 0.018, transparent: true, opacity: 0.45, depthWrite: false }));
scene.add(dust);

/* ---------- screen UI ---------- */
const STAGES = [
  { t: "RECEIVED", s: "PO-1042 . Sree Distributors", c: "#19E3B1", a: "Rs 14,200 cost" },
  { t: "IN STOCK", s: "Shelf B2 . barcode printed", c: "#19E3B1", a: "Ready to sell" },
  { t: "SOLD", s: "INV-2381 . GST 18%", c: "#19E3B1", a: "Rs 17,499" },
  { t: "WARRANTY", s: "Speaker . day 41 of 365", c: "#FF9F1C", a: "Claim open" },
  { t: "IN REPAIR", s: "RJ-077 . speaker part", c: "#FF9F1C", a: "2 days" },
  { t: "TRADE-IN", s: "Bought back . ID saved", c: "#FF9F1C", a: "Rs 7,500" },
  { t: "REFURB", s: "Grade B . INV-3117", c: "#19E3B1", a: "Rs 9,999" }
];
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function drawScreen(mode, stage, scanK) {
  const c = sctx, w = scr.width, h = scr.height;
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#0E1530"); g.addColorStop(1, "#070B18");
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = "rgba(245,241,232,.7)"; c.font = "500 22px Inter, sans-serif"; c.fillText("9:41", 36, 52);
  c.fillRect(w - 80, 36, 40, 18);
  c.fillStyle = "#19E3B1"; rr(c, 36, 92, 22, 22, 5); c.fill();
  c.fillStyle = "#F5F1E8"; c.font = "700 34px Space Grotesk, sans-serif"; c.fillText("kadai", 70, 113);
  c.fillStyle = "rgba(245,241,232,.5)"; c.font = "20px JetBrains Mono, monospace"; c.fillText("PHONE PASSPORT", 36, 172);
  c.fillStyle = "#F5F1E8"; c.font = "500 30px JetBrains Mono, monospace";
  const imei = "35 209611 482337 6";
  if (mode === "hero" && scanK < 1) {
    let out = ""; const n = Math.floor(imei.length * scanK);
    for (let i = 0; i < imei.length; i++) out += i < n || imei[i] === " " ? imei[i] : "-";
    c.fillText(out, 36, 216);
  } else c.fillText(imei, 36, 216);
  c.fillStyle = "rgba(245,241,232,.75)"; c.font = "26px Inter, sans-serif"; c.fillText("Galaxy A15 5G . 8/128", 36, 260);

  const st = STAGES[Math.max(0, stage)];
  const active = mode === "pp" ? stage >= 0 : scanK >= 1;
  rr(c, 36, 300, w - 72, 190, 26);
  c.fillStyle = active ? (st.c === "#19E3B1" ? "rgba(25,227,177,.14)" : "rgba(255,159,28,.14)") : "rgba(245,241,232,.05)"; c.fill();
  c.strokeStyle = active ? st.c : "rgba(245,241,232,.15)"; c.lineWidth = 2; c.stroke();
  c.fillStyle = active ? st.c : "rgba(245,241,232,.5)"; c.font = "700 56px Space Grotesk, sans-serif";
  c.fillText(active ? st.t : "SCANNING", 64, 380);
  c.fillStyle = "rgba(245,241,232,.8)"; c.font = "22px JetBrains Mono, monospace";
  c.fillText(active ? st.s : "hold IMEI under laser", 64, 424);
  c.fillStyle = "#F5F1E8"; c.font = "600 26px Inter, sans-serif"; c.fillText(active ? st.a : "...", 64, 464);

  /* the timeline list */
  const top = 540;
  for (let i = 0; i < STAGES.length; i++) {
    const y = top + i * 64, on = mode === "pp" ? i <= stage : (active && i <= 1);
    c.fillStyle = on ? "#19E3B1" : "rgba(245,241,232,.15)";
    c.beginPath(); c.arc(52, y, 9, 0, Math.PI * 2); c.fill();
    if (i < STAGES.length - 1) { c.fillRect(51, y + 12, 2, 40); }
    c.fillStyle = on ? "#F5F1E8" : "rgba(245,241,232,.32)"; c.font = "24px Inter, sans-serif";
    c.fillText(STAGES[i].t.charAt(0) + STAGES[i].t.slice(1).toLowerCase(), 80, y + 8);
  }
  c.fillStyle = "rgba(245,241,232,.08)"; rr(c, w / 2 - 70, h - 34, 140, 8, 4); c.fill();
  screenTex.needsUpdate = true;
}

/* ---------- layout ---------- */
let vw = 1, vh = 1, mobile = false;
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  vh = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
  vw = vh * camera.aspect;
  mobile = w < 720;
}
window.addEventListener("resize", resize);
resize();

const mouse = { x: 0, y: 0 };
window.addEventListener("pointermove", (e) => { mouse.x = e.clientX / window.innerWidth - 0.5; mouse.y = e.clientY / window.innerHeight - 0.5; });

const cur = { x: 2, y: 0, s: 1, ry: -0.5, rx: 0, rz: 0 };
/* screen pixel -> world point on the plane z */
const _v = new THREE.Vector3();
function screenToWorld(px, py, z, out) {
  _v.set(px / window.innerWidth * 2 - 1, -(py / window.innerHeight) * 2 + 1, 0.5).unproject(camera).sub(camera.position).normalize();
  return out.copy(camera.position).addScaledVector(_v, (z - camera.position.z) / _v.z);
}
const imeiEl = document.getElementById("ppImei");
const _t = new THREE.Vector3();
let lastStage = -2, lastMode = "", heroScan = 0, heroCycle = 0, lastDrawK = -1;
const clock = new THREE.Clock();

function tick() {
  requestAnimationFrame(tick);
  const st = window.KADAI_STATE || { mode: "hero", p: 0, stage: -1 };
  if (st.mode === "off") return;
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  const tgt = {};

  if (st.mode === "hero") {
    tgt.x = mobile ? 0 : vw * 0.24; tgt.y = mobile ? vh * 0.2 : -0.05; tgt.s = mobile ? 0.62 : 1;
    tgt.ry = -0.45 + Math.sin(t * 0.5) * 0.18 + mouse.x * 0.5; tgt.rx = -0.08 + mouse.y * 0.25; tgt.rz = 0.06;
    /* laser sweeps every 4 seconds and decodes the IMEI */
    heroCycle = (t % 4) / 4;
    const k = Math.min(1, heroCycle / 0.45);
    laser.position.y = THREE.MathUtils.lerp(H / 2 + 0.2, -H / 2 - 0.2, k);
    laser.visible = heroCycle < 0.5;
    heroScan = heroCycle < 0.45 ? k : 1;
    const dk = Math.round(heroScan * 15) / 15;
    if (dk !== lastDrawK || lastMode !== "hero") { drawScreen("hero", 1, heroScan); lastDrawK = dk; }
    digits.forEach((d) => (d.visible = false));
  } else {
    const p = st.p;
    tgt.x = mobile ? 0 : -vw * 0.13; tgt.y = mobile ? vh * 0.14 : -0.25; tgt.s = mobile ? 0.55 : 0.95;
    tgt.rx = mouse.y * 0.1; tgt.rz = 0;
    /* stage 0-4: phone faces you. trade-in: shows the back (IMEI sticker). refurb: spins home. */
    let base = -0.25 + mouse.x * 0.2;
    if (st.stage === 5) base = Math.PI - 0.2;
    if (st.stage >= 6) base = Math.PI * 2 - 0.25;
    tgt.ry = base;
    /* laser scans the phone during the first part */
    const k = THREE.MathUtils.clamp(p / 0.12, 0, 1);
    laser.visible = p < 0.13;
    laser.position.y = THREE.MathUtils.lerp(H / 2 + 0.2, -H / 2 - 0.2, k);
    if (st.stage !== lastStage || lastMode !== "pp") { drawScreen("pp", st.stage, 1); lastStage = st.stage; }
    /* digits fly from the screen to the passport card */
    const f = THREE.MathUtils.clamp((p - 0.05) / 0.12, 0, 1);
    const ir = imeiEl.getBoundingClientRect();
    digits.forEach((d, i) => {
      const di = THREE.MathUtils.clamp(f * 1.6 - i * 0.04, 0, 1);
      d.visible = f > 0 && f < 1 && di > 0 && di < 1;
      const sx = cur.x - 0.5 + (i % 8) * 0.14, sy = cur.y + 1.0 - Math.floor(i / 8) * 0.25;
      screenToWorld(ir.left + (i + 0.5) / 15 * ir.width, ir.top + ir.height / 2, 0.6, _t);
      const e = di * di * (3 - 2 * di);
      d.position.set(THREE.MathUtils.lerp(sx, _t.x, e), THREE.MathUtils.lerp(sy, _t.y, e) - Math.sin(e * Math.PI) * 0.35, 0.6 + Math.sin(e * Math.PI) * 1.0);
      d.material.opacity = Math.sin(di * Math.PI);
    });
  }
  lastMode = st.mode;

  const a = 1 - Math.pow(0.0025, dt);
  for (const k of ["x", "y", "s", "ry", "rx", "rz"]) cur[k] += (tgt[k] - cur[k]) * a;
  phone.position.set(cur.x, cur.y + Math.sin(t * 1.2) * 0.04, 0);
  phone.scale.setScalar(cur.s);
  phone.rotation.set(cur.rx, cur.ry, cur.rz);
  glow.material.opacity = 0.45 + Math.sin(t * 20) * 0.1;
  dust.rotation.y = t * 0.02;
  dust.position.y = Math.sin(t * 0.3) * 0.1;
  rim.intensity = 26 + Math.sin(t * 1.5) * 6;
  renderer.render(scene, camera);
}
document.fonts && document.fonts.ready.then(() => { lastDrawK = -1; lastStage = -2; });
tick();
