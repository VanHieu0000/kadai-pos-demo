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

const cur = { x: 2, y: -4, s: 1, ry: -3.5, rx: 0, rz: 0 };
/* screen pixel -> world point on the plane z */
const _v = new THREE.Vector3();
function screenToWorld(px, py, z, out) {
  _v.set(px / window.innerWidth * 2 - 1, -(py / window.innerHeight) * 2 + 1, 0.5).unproject(camera).sub(camera.position).normalize();
  return out.copy(camera.position).addScaledVector(_v, (z - camera.position.z) / _v.z);
}
const imeiEl = document.getElementById("ppImei");
const _t = new THREE.Vector3();

/* ---------- FINAL SHOT: a whole shelf of phones gets its passports ---------- */
const N = 40;
const shelf = new THREE.Group();
shelf.visible = false;
scene.add(shelf);
const sBody = new THREE.InstancedMesh(new RoundedBoxGeometry(0.72, 1.5, 0.09, 4, 0.1),
  new THREE.MeshPhysicalMaterial({ color: 0x1a2342, metalness: 0.85, roughness: 0.3, clearcoat: 1 }), N);
/* one tiny passport UI, tinted per phone: dark until scanned, teal after */
const miniCv = document.createElement("canvas"); miniCv.width = 128; miniCv.height = 280;
(function () {
  const c = miniCv.getContext("2d");
  c.fillStyle = "#3a3a3a"; c.fillRect(0, 0, 128, 280);
  c.fillStyle = "#ffffff"; c.fillRect(12, 16, 14, 14);
  c.fillStyle = "#bdbdbd"; c.fillRect(32, 19, 44, 8);
  c.fillStyle = "#9a9a9a"; c.fillRect(12, 44, 96, 7); c.fillRect(12, 56, 70, 6);
  c.strokeStyle = "#ffffff"; c.lineWidth = 3; c.strokeRect(12, 76, 104, 52);
  c.fillStyle = "#ffffff"; c.fillRect(22, 88, 60, 12); c.fillStyle = "#cfcfcf"; c.fillRect(22, 108, 40, 7);
  for (let i = 0; i < 7; i++) { c.fillStyle = "#e0e0e0"; c.beginPath(); c.arc(18, 150 + i * 17, 3.5, 0, 7); c.fill(); c.fillStyle = "#8a8a8a"; c.fillRect(28, 147 + i * 17, 40 + (i * 13) % 30, 6); }
})();
const miniTex = new THREE.CanvasTexture(miniCv); miniTex.colorSpace = THREE.SRGBColorSpace;
const sScreen = new THREE.InstancedMesh(roundedRect(0.64, 1.4, 0.07), new THREE.MeshBasicMaterial({ map: miniTex, color: 0xffffff, toneMapped: false }), N);
shelf.add(sBody, sScreen);
const DARK = new THREE.Color("#2c3a6e"), WHITE = new THREE.Color("#ffffff"), LIT = new THREE.Color("#3dffd0"), _c = new THREE.Color();
const litAt = new Float32Array(N).fill(-1);
const slots = [];
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _e = new THREE.Euler();

/* the scan curtain: a sheet of light that walks across the shelf */
const curtain = new THREE.Group();
const cGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.6), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
cGlow.position.y = 0.4;
const cLine = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.05), new THREE.MeshBasicMaterial({ map: glowTex, color: 0xd9fff4, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
cLine.rotation.x = -Math.PI / 2; cLine.position.y = 0.06;
curtain.add(cGlow, cLine);
shelf.add(curtain);

function layoutShelf() {
  const cols = mobile ? 5 : 8, rows = N / cols, gx = 0.95, gz = 1.75;
  slots.length = 0;
  for (let i = 0; i < N; i++) {
    const c = i % cols, r = Math.floor(i / cols);
    const x = (c - (cols - 1) / 2) * gx, z = (r - (rows - 1) / 2) * gz;
    const jitter = (((i * 37) % 7) - 3) * 0.02;
    slots.push({ x, z });
    _q.setFromEuler(_e.set(-Math.PI / 2, 0, jitter));
    _p.set(x, 0, z); _m.compose(_p, _q, _s); sBody.setMatrixAt(i, _m);
    _p.set(x, 0.047, z); _m.compose(_p, _q, _s); sScreen.setMatrixAt(i, _m);
    sScreen.setColorAt(i, DARK);
  }
  sBody.instanceMatrix.needsUpdate = true; sScreen.instanceMatrix.needsUpdate = true; sScreen.instanceColor.needsUpdate = true;
  shelf.userData.zmax = (rows - 1) / 2 * gz + 1;
  curtain.scale.x = (cols * gx + 1) / 2.3;
  litAt.fill(-1);
}

let lastStage = -2, lastMode = "", heroScan = 0, heroCycle = 0, lastDrawK = -1, lastMobile = null;
const clock = new THREE.Clock();
const camHome = new THREE.Vector3(0, 0, 9), camLook = new THREE.Vector3(), camLookCur = new THREE.Vector3(), camTgt = new THREE.Vector3(0, 0, 9);

function tick() {
  requestAnimationFrame(tick);
  const st = window.KADAI_STATE || { mode: "hero", p: 0, stage: -1, fp: 0 };
  if (st.mode === "off") { clock.getDelta(); return; }
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  const tgt = { x: cur.x, y: cur.y, s: cur.s, ry: cur.ry, rx: cur.rx, rz: cur.rz };
  if (lastMobile !== mobile) { layoutShelf(); lastMobile = mobile; }
  const isFinal = st.mode === "final";
  phone.visible = !isFinal; shelf.visible = isFinal;

  if (st.mode === "hero") {
    /* intro: the phone rises onto the counter and turns to face you */
    const ik = Math.min(1, t / 1.8), ie = 1 - Math.pow(1 - ik, 3);
    tgt.x = mobile ? 0 : vw * 0.24; tgt.y = (mobile ? vh * 0.29 : -0.05) - (1 - ie) * 3.5; tgt.s = mobile ? 0.44 : 1;
    tgt.ry = -0.45 + Math.sin(t * 0.5) * 0.18 + mouse.x * 0.5 - (1 - ie) * Math.PI * 1.1; tgt.rx = -0.08 + mouse.y * 0.25; tgt.rz = 0.06;
    heroCycle = (Math.max(0, t - 1.4) % 4) / 4;
    const k = Math.min(1, heroCycle / 0.45);
    laser.position.y = THREE.MathUtils.lerp(H / 2 + 0.2, -H / 2 - 0.2, k);
    laser.visible = t > 1.4 && heroCycle < 0.5;
    heroScan = heroCycle < 0.45 ? k : 1;
    const dk = Math.round(heroScan * 15) / 15;
    if (dk !== lastDrawK || lastMode !== "hero") { drawScreen("hero", 1, heroScan); lastDrawK = dk; }
    digits.forEach((d) => (d.visible = false));
    camTgt.copy(camHome); camLook.set(0, 0, 0);
  } else if (st.mode === "pp") {
    const p = st.p;
    tgt.x = mobile ? 0 : -vw * 0.02; tgt.y = mobile ? vh * 0.03 : -0.45; tgt.s = mobile ? 0.5 : 0.85;
    tgt.rx = mouse.y * 0.1; tgt.rz = 0;
    /* stage 0-4: faces you. trade-in: shows its back and IMEI sticker. refurb: spins home. */
    let base = -0.25 + mouse.x * 0.2;
    if (st.stage === 5) base = Math.PI - 0.2;
    if (st.stage >= 6) base = Math.PI * 2 - 0.25;
    tgt.ry = base;
    const k = THREE.MathUtils.clamp(p / 0.12, 0, 1);
    laser.visible = p < 0.13;
    laser.position.y = THREE.MathUtils.lerp(H / 2 + 0.2, -H / 2 - 0.2, k);
    if (st.stage !== lastStage || lastMode !== "pp") { drawScreen("pp", st.stage, 1); lastStage = st.stage; }
    /* digits fly from the screen into the passport card */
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
    camTgt.copy(camHome); camLook.set(0, 0, 0);
  } else if (isFinal) {
    digits.forEach((d) => (d.visible = false));
    const fp = st.fp || 0, zmax = shelf.userData.zmax;
    /* camera: a slow crane shot over the display counter */
    const dolly = 1 - Math.min(1, fp * 1.2);
    camTgt.set(Math.sin(t * 0.15) * 0.5, mobile ? 11 + dolly * 2 : 7.2 + dolly * 1.6, mobile ? 7.5 + dolly * 1.5 : 7.4 + dolly * 2);
    camLook.set(0, 0, mobile ? 1.6 : 1.2);
    const lz = THREE.MathUtils.lerp(-zmax, zmax, Math.min(1, fp / 0.85));
    curtain.position.z = lz;
    curtain.visible = fp > 0.01 && fp < 0.9;
    for (let i = 0; i < N; i++) {
      const passed = slots[i].z < lz && fp > 0.01;
      if (passed && litAt[i] < 0) litAt[i] = t;
      if (!passed) litAt[i] = -1;
      if (litAt[i] < 0) _c.copy(DARK);
      else { const k = Math.min(1, (t - litAt[i]) / 0.6); _c.copy(WHITE).multiplyScalar(2.2 - k * 1.2).lerp(LIT, k); }
      sScreen.setColorAt(i, _c);
    }
    sScreen.instanceColor.needsUpdate = true;
  }
  /* snap the camera when a new shot starts behind an opaque section */
  if (st.mode !== lastMode && (lastMode === "" || st.mode === "final" || lastMode === "final")) { camera.position.copy(camTgt); camLookCur.copy(camLook); }
  lastMode = st.mode;

  const ca = 1 - Math.pow(0.02, dt);
  camera.position.lerp(camTgt, ca);
  camLookCur.lerp(camLook, ca);
  camera.lookAt(camLookCur);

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
