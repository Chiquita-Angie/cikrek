// Gerak Chubby, dibawa dari portofolio: tiap bagian badan punya pegas sendiri, bisa ditarik dan dilempar
const el = document.querySelector(".chubby");
const diam = matchMedia("(prefers-reduced-motion: reduce)").matches;
const jepit = (v, a, b) => Math.max(a, Math.min(b, v));
const acak = (a, b) => a + Math.random() * (b - a);

const pegas = (k, c) => ({ v: 0, d: 0, k, c });
const J = {
  rot: pegas(90, 9), squash: pegas(260, 13), head: pegas(70, 8), hair: pegas(45, 5), bow: pegas(120, 6),
  armL: pegas(60, 6), armR: pegas(60, 7), legL: pegas(80, 7), legR: pegas(70, 6.5), ex: pegas(160, 22), ey: pegas(160, 22)
};
const langkah = (s, tuju, dt) => { s.d += ((tuju - s.v) * s.k - s.d * s.c) * dt; s.v += s.d * dt; };
const putar = (n, a, x, y) => n && n.setAttribute("transform", `rotate(${a.toFixed(2)} ${x} ${y})`);

let bagian = null;
let mode = "diam", x = 0, y = 0, vx = 0, vy = 0, t = 0;
let aksi = "", aksiSampai = 0, aksiBerikut = 1.5, senangSampai = 0, kedip = 2, lirikX = 0, lirikY = 0;
let pegang = null, ditarik = false, jejak = [];
const kursor = { x: 0, y: 0, at: -1e9 };
addEventListener("pointermove", e => { kursor.x = e.clientX; kursor.y = e.clientY; kursor.at = performance.now(); }, { passive: true });

const mood = m => { if (el.dataset.mood !== m) el.dataset.mood = m; };
const lakukan = (nama, lama) => { aksi = nama; aksiSampai = t + lama; aksiBerikut = aksiSampai + acak(1.2, 3); };
const loncat = daya => { if (mode !== "diam") return; J.squash.d += 3; vy = -daya; mode = "loncat"; };

// dipakai pemandu: menyapa saat ada petunjuk baru, bersorak setelah memotret
export function sapa() { if (mode === "diam" && t >= aksiSampai) { lakukan("dadah", 1.6); loncat(230); } }
export function sorak(detik) { senangSampai = t + detik; lakukan("hore", detik); loncat(420); }

function perbarui(dt) {
  t += dt;
  const px = vx;
  let rot = Math.sin(t * 0.8) * 1.6, armL = 4 + Math.sin(t * 1.5) * 4, armR = -4 + Math.sin(t * 1.3 + 1) * 4, legL = 0, legR = 0;
  let head = Math.sin(t * 0.9) * 3 + Math.sin(t * 0.37) * 2.5, squash = Math.sin(t * 2.3) * 0.018;

  if (mode === "dipegang") {
    const f = 1 - Math.exp(-dt * 22);
    const nx = kursor.x - pegang.x, ny = Math.min(0, kursor.y - pegang.y);
    vx = (nx - x) * f / dt; vy = (ny - y) * f / dt;
    x += vx * dt; y += vy * dt;
    const tendang = Math.sin(t * 13) * 16;
    rot = jepit(vx * 0.035, -50, 50) + Math.sin(t * 5) * 3;
    armL = 62 + tendang; armR = -62 + tendang * 0.8; legL = 12 + tendang; legR = -12 + Math.sin(t * 13 + 2) * 16;
    squash = -0.05;
  } else if (mode === "loncat") {
    vy += 2300 * dt; x += vx * dt; y += vy * dt;
    armL = 100 + Math.sin(t * 20) * 20; armR = -100 + Math.sin(t * 19) * 20; legL = 18; legR = -18;
    if (y >= 0 && vy > 0) {
      y = 0;
      J.squash.d += jepit(vy / 190, 1, 7);
      if (vy > 700) { vy *= -0.4; vx *= 0.6; }
      else { vy = 0; vx = 0; mode = Math.abs(x) > 2 ? "jalan" : "diam"; J.rot.v %= 360; }
    }
  } else if (mode === "jalan") {
    x += jepit(-x, -130 * dt, 130 * dt);
    const s = Math.sin(t * 11);
    rot = s * 4 - Math.sign(x) * 3; legL = s * 24; legR = -s * 24; armL = 10 - s * 20; armR = -10 - s * 20; squash = Math.abs(s) * 0.03;
    if (Math.abs(x) < 1) { x = 0; mode = "diam"; aksiBerikut = t + 0.6; }
  } else if (t > aksiBerikut) {
    const pilihan = ["dadah", "lirik", "miring", "loncat", "pose"][Math.floor(Math.random() * 5)];
    lakukan(pilihan, acak(1.4, 2.2));
    lirikX = acak(-5, 5); lirikY = acak(-2, 3);
    if (pilihan === "loncat") loncat(320);
  }

  if (t < aksiSampai && mode !== "dipegang" && mode !== "jalan") {
    if (aksi === "dadah") { armR = -112 + Math.sin(t * 11) * 17; head += 6; rot -= 2; }
    if (aksi === "miring") head += 12;
    if (aksi === "pose") { armL = 118 + Math.sin(t * 9) * 9; armR = -118 - Math.sin(t * 9) * 9; squash -= 0.03; }
    if (aksi === "hore") { armL = 140 + Math.sin(t * 14) * 14; armR = -140 - Math.sin(t * 14) * 14; head = Math.sin(t * 7) * 6; }
  }
  if (aksi === "hore" && t < senangSampai && mode === "diam") loncat(300);

  mood(mode === "dipegang" ? "held" : t < senangSampai || (t < aksiSampai && (aksi === "dadah" || aksi === "pose")) ? "happy" : "");

  langkah(J.rot, rot, dt);
  const ax = jepit((vx - px) / dt, -9000, 9000), ayun = jepit(-vx * 0.02 - ax * 0.002, -26, 26);
  langkah(J.squash, squash, dt); J.squash.v = jepit(J.squash.v, -0.24, 0.3);
  langkah(J.head, head + ayun * 0.5, dt);
  langkah(J.hair, J.head.v * 0.5 + ayun * 0.6, dt);
  langkah(J.bow, J.head.d * -0.12 + ayun, dt);
  for (const [s, v] of [[J.armL, armL], [J.armR, armR], [J.legL, legL], [J.legR, legR]]) langkah(s, v + ayun, dt);

  // mata mengikuti kursor kalau baru bergerak, kalau tidak melirik sendiri
  let ex = lirikX, ey = lirikY;
  if (performance.now() - kursor.at < 2500) {
    const r = el.getBoundingClientRect();
    const dx = kursor.x - (r.left + r.width / 2), dy = kursor.y - (r.top + r.height * 0.4), d = Math.hypot(dx, dy) || 1;
    const jauh = Math.min(d / 35, 6);
    ex = dx / d * jauh; ey = dy / d * jauh * 0.7;
  }
  langkah(J.ex, ex, dt); langkah(J.ey, ey, dt);
  if (t > kedip + 0.13) kedip = t + (Math.random() < 0.2 ? 0.12 : acak(1.6, 4.5));
}

function gambar() {
  const q = J.squash.v, p = bagian;
  el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  p.rig.setAttribute("transform", `translate(121 279) scale(${(1 + q * 0.8).toFixed(3)} ${(1 - q).toFixed(3)}) translate(-121 -279) rotate(${J.rot.v.toFixed(2)} 121 ${mode === "dipegang" ? 150 : 279})`);
  const angkat = jepit(1 + y / 420, 0, 1);
  p.shadow?.setAttribute("opacity", (0.15 * angkat).toFixed(3));
  p.shadow?.setAttribute("transform", `translate(121 ${(279 - y * 240 / (el.clientWidth || 160)).toFixed(1)}) scale(${(0.4 + angkat * 0.6).toFixed(2)}) translate(-121 -279)`);
  putar(p.head, J.head.v, 122, 158); putar(p.hair, J.head.v * 0.8 + J.hair.v * 0.35, 122, 120);
  putar(p.bow, J.bow.v, 170, 50);
  putar(p.armL, J.armL.v, 86, 182); putar(p.armR, J.armR.v, 156, 182);
  putar(p.legL, J.legL.v, 105, 228); putar(p.legR, J.legR.v, 138, 228);
  p.eyes?.setAttribute("transform", `translate(${J.ex.v.toFixed(2)} ${J.ey.v.toFixed(2)})`);
  p.blink?.setAttribute("transform", `translate(0 119) scale(1 ${t > kedip ? 0.1 : 1}) translate(0 -119)`);
  p.brows?.setAttribute("transform", `translate(${(J.ex.v * 0.4).toFixed(2)} ${(J.ey.v * 0.4).toFixed(2)})`);
}

// tarik lalu lepas
el.addEventListener("pointerdown", e => {
  if (e.button || diam) return;
  pegang = { x: e.clientX - x, y: e.clientY - y, sx: e.clientX, sy: e.clientY, id: e.pointerId };
  ditarik = false; jejak = [];
  try { el.setPointerCapture(e.pointerId); } catch (_) { /* pointer sudah lepas */ }
});
addEventListener("pointermove", e => {
  if (!pegang || e.pointerId !== pegang.id) return;
  if (!ditarik && Math.hypot(e.clientX - pegang.sx, e.clientY - pegang.sy) > 6) { ditarik = true; mode = "dipegang"; }
  const now = performance.now();
  jejak.push([now, e.clientX, e.clientY]);
  jejak = jejak.filter(p => now - p[0] < 100);
}, { passive: true });
function lepas(e) {
  if (!pegang || e.pointerId !== pegang.id) return;
  pegang = null;
  if (!ditarik) return;
  const a = jejak[0], b = jejak.at(-1), baru = b && b[0] - a[0] > 8 && performance.now() - b[0] < 80;
  vx = baru ? jepit((b[1] - a[1]) / (b[0] - a[0]) * 1000, -900, 900) : 0;
  vy = baru ? jepit((b[2] - a[2]) / (b[0] - a[0]) * 1000, -1400, 900) : 0;
  mode = "loncat";
}
addEventListener("pointerup", lepas);
addEventListener("pointercancel", lepas);
el.addEventListener("click", () => { if (!ditarik) { lakukan("pose", 1.6); loncat(480); } });

export function hidupkan() {
  bagian = {};
  for (const n of el.querySelectorAll("[data-p]")) bagian[n.dataset.p] = n;
  if (diam || !bagian.rig) return;
  let terakhir = performance.now();
  requestAnimationFrame(function ulang(now) {
    let sisa = Math.min((now - terakhir) / 1000, 0.05);
    terakhir = now;
    while (sisa > 0.0005) { const dt = Math.min(sisa, 1 / 60); perbarui(dt); sisa -= dt; }
    gambar();
    requestAnimationFrame(ulang);
  });
}
