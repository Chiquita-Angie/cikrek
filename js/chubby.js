// Chubby: punya berat, bisa dipegang di bagian mana pun, dielus, dilempar, dan ikut bereaksi
const el = document.querySelector(".chubby");
const diam = matchMedia("(prefers-reduced-motion: reduce)").matches;
const jepit = (v, a, b) => Math.max(a, Math.min(b, v));
const acak = (a, b) => a + Math.random() * (b - a);
const pilih = d => d[Math.floor(Math.random() * d.length)];
const RAD = Math.PI / 180;

const pegas = (k, c) => ({ v: 0, d: 0, k, c });
const J = {
  squash: pegas(260, 12), head: pegas(70, 7.5), hair: pegas(42, 4.5), bow: pegas(110, 5),
  armL: pegas(55, 5.5), armR: pegas(55, 6), legL: pegas(65, 5.5), legR: pegas(60, 5), ex: pegas(160, 22), ey: pegas(160, 22)
};
const langkah = (s, tuju, dt) => { s.d += ((tuju - s.v) * s.k - s.d * s.c) * dt; s.v += s.d * dt; };
const putar = (n, a, x, y) => n && n.setAttribute("transform", `rotate(${a.toFixed(2)} ${x} ${y})`);

let bagian = null, hati = [];
let mode = "diam", t = 0;
let x = 0, y = 0, vx = 0, vy = 0, sudut = 0, putaran = 0; // posisi (px) dan kemiringan (derajat)
let pegang = null, baruDitarik = false, jejak = [];
let lemparKencang = false; // diingat sampai mendarat, karena putaran melemah tiap memantul
let aksi = "", aksiSampai = 0, aksiBerikut = 2, pusingSampai = 0;
let elus = 0, elusSampai = 0, elusArah = 0, hatiBerikut = 0, kedip = 2, lirik = [0, 0];
let sentuhTerakhir = performance.now();
const kursor = { x: 0, y: 0, at: -1e9 };

const bilang = teks => window.dispatchEvent(new CustomEvent("chubby-bilang", { detail: teks }));
const mood = m => { if (el.dataset.mood !== m) el.dataset.mood = m; };
const lakukan = (nama, lama) => { aksi = nama; aksiSampai = t + lama; aksiBerikut = aksiSampai + acak(1.5, 3.5); };
const loncat = daya => { if (mode !== "diam") return; J.squash.d += 2.5; vy = -daya; mode = "terbang"; };
const bangun = () => {
  const tidur = performance.now() - sentuhTerakhir > 40000;
  sentuhTerakhir = performance.now();
  if (tidur && mode === "diam") { loncat(260); bilang("Eh! Aku nggak tidur kok."); }
};

// dipakai pemandu
export function sapa() { if (mode === "diam" && t >= aksiSampai) { lakukan("dadah", 1.5); J.squash.d += 1.6; J.head.d += 60; } }
export function sorak(detik) { bangun(); lakukan("hore", detik); loncat(430); }

// ikut bereaksi saat efek dimunculkan
addEventListener("reaksi", e => {
  bangun();
  const n = e.detail;
  if (n === "hati") lakukan("sayang", 3.5);
  else if (n === "jempol") { lakukan("pose", 2); loncat(380); }
  else if (n === "jempolBawah") lakukan("sedih", 2.5);
  else if (n === "hujan") lakukan("payung", 4);
  else if (n === "laser") lakukan("joget", 4);
  else { lakukan("hore", 3); loncat(400); }
});

// titik tengah badan, dalam px dari sudut kiri atas
const tengah = () => ({ x: el.offsetWidth / 2, y: el.offsetHeight * 0.55 });
// batas gerak supaya tidak keluar layar
function batas() {
  const r = { kiri: el.offsetLeft - scrollX, atas: el.offsetTop - scrollY };
  return { minX: -r.kiri, maxX: document.documentElement.clientWidth - r.kiri - el.offsetWidth, minY: -r.atas };
}

function perbarui(dt) {
  t += dt;
  const vxLama = vx, vyLama = vy;
  const tidur = mode === "diam" && performance.now() - sentuhTerakhir > 40000 && t >= aksiSampai;
  let armL = 4 + Math.sin(t * 1.5) * 4, armR = -4 + Math.sin(t * 1.3 + 1) * 4, legL = 0, legR = 0;
  let head = Math.sin(t * 0.9) * 2.5 + Math.sin(t * 0.37) * 2, squash = Math.sin(t * 2.2) * 0.018;
  let wajah = "";

  if (mode === "dipegang") {
    const b = batas(), lama = performance.now() - pegang.mulai;
    const nx = jepit(kursor.x - pegang.x, b.minX, b.maxX), ny = jepit(kursor.y - pegang.y, b.minY, 40);
    const f = 1 - Math.exp(-dt * 30);
    vx = (nx - x) * f / dt; vy = (ny - y) * f / dt;
    x += vx * dt; y += vy * dt;
    // bandul: titik berat selalu jatuh ke bawah titik pegang, dan tertinggal saat ditarik
    const ax = jepit((vx - vxLama) / dt, -20000, 20000), selisih = (sudut - pegang.seimbang) * RAD;
    const L = Math.max(60, pegang.lengan * 1.6);
    const percepatan = -2600 / L * Math.sin(selisih) + ax / L * Math.cos(selisih) * 0.35; // rad/s²
    putaran += percepatan / RAD * dt;
    putaran *= Math.exp(-dt * 2.6);
    sudut += putaran * dt;
    // anggota badan menjuntai searah gravitasi, meronta sebentar di awal
    const gantung = jepit(-((sudut + 540) % 360 - 180), -150, 150);
    const ronta = Math.sin(t * 17) * 22 * Math.exp(-lama / 900);
    armL = 30 + gantung + ronta; armR = -30 + gantung - ronta;
    legL = 6 + gantung * 0.45 - ronta * 0.7; legR = -6 + gantung * 0.45 + ronta * 0.7;
    head = jepit(gantung * 0.18, -18, 18);
    squash = -jepit(Math.hypot(vx, vy) / 14000, 0, 0.1) - 0.02;
    wajah = "held";
  } else if (mode === "terbang") {
    const b = batas();
    vy += 2200 * dt; x += vx * dt; y += vy * dt; sudut += putaran * dt;
    if (x < b.minX || x > b.maxX) { x = jepit(x, b.minX, b.maxX); vx *= -0.6; putaran *= -0.6; J.squash.d += 2; }
    if (y < b.minY) { y = b.minY; vy = Math.abs(vy) * 0.4; }
    const naik = jepit(-vy / 6, -70, 70);
    armL = 95 + naik; armR = -95 - naik; legL = 18 + naik * 0.2; legR = -18 - naik * 0.2;
    wajah = Math.hypot(vx, vy) > 600 ? "held" : "happy";
    if (y >= 0 && vy > 0) {
      y = 0;
      J.squash.d += jepit(vy / 200, 0.8, 7);
      J.head.d += vy * 0.12;
      if (vy > 650) { vy *= -0.42; vx *= 0.62; putaran *= 0.5; }
      else {
        const keras = lemparKencang || Math.abs(putaran) > 200 || Math.abs(((sudut + 540) % 360) - 180) > 50;
        vx = vy = 0; lemparKencang = false;
        if (keras) { mode = "pusing"; pusingSampai = t + 2; bilang(pilih(["Aduh… pusing.", "Pelan-pelan dong!", "Kepalaku muter."])); }
        else mode = Math.abs(x) > 2 ? "jalan" : "diam";
      }
    }
  } else if (mode === "pusing") {
    head = Math.sin(t * 7) * 12; squash = 0.06; armL = 20 + Math.sin(t * 5) * 10; armR = -20 + Math.sin(t * 5) * 10;
    wajah = "dizzy";
    if (t > pusingSampai) mode = Math.abs(x) > 2 ? "jalan" : "diam";
  } else if (mode === "jalan") {
    const arah = -Math.sign(x), s = Math.sin(t * 12);
    x += jepit(-x, -120 * dt, 120 * dt);
    y = -Math.abs(s) * 7;
    legL = s * 28; legR = -s * 28; armL = 12 - s * 26; armR = -12 - s * 26; head = arah * 4 + s * 2; squash = (1 - Math.abs(s)) * 0.035;
    lirik = [arah * 5, 0];
    if (Math.abs(x) < 1) { x = y = 0; mode = "diam"; aksiBerikut = t + 1; J.squash.d += 1.4; }
  } else if (tidur) {
    head = 14 + Math.sin(t * 0.9) * 3; armL = 8; armR = -8; squash = Math.sin(t * 1.3) * 0.028;
    wajah = "sleep";
    if (Math.random() < dt * 0.15) bilang("Zzz…");
  } else if (t > aksiBerikut) {
    const apa = pilih(["dadah", "lirik", "miring", "pose", "geser", "lirik"]);
    lakukan(apa, acak(1.3, 2.2));
    lirik = [acak(-5, 5), acak(-2, 3)];
  }

  // miring kembali tegak dengan lembut
  if (mode !== "dipegang" && mode !== "terbang") {
    const sisa = ((sudut + 540) % 360) - 180;
    sudut = sisa;
    putaran += (-sisa * 90 - putaran * 10) * dt;
    sudut += putaran * dt;
  }

  if (t < aksiSampai && (mode === "diam" || mode === "terbang")) {
    if (aksi === "dadah") { armR = -115 + Math.sin(t * 11) * 20; head += 7; wajah = "happy"; }
    if (aksi === "miring") head += 13;
    if (aksi === "geser") { const s = Math.sin(t * 3); legL = s * 6; legR = s * 6; head -= s * 6; }
    if (aksi === "pose") { armL = 122 + Math.sin(t * 9) * 8; armR = -122 - Math.sin(t * 9) * 8; wajah = "happy"; }
    if (aksi === "hore") { armL = 142 + Math.sin(t * 14) * 16; armR = -142 - Math.sin(t * 14) * 16; head = Math.sin(t * 7) * 7; wajah = "happy"; if (mode === "diam") loncat(300); }
    if (aksi === "joget") { const s = Math.sin(t * 8); armL = 80 + s * 55; armR = -80 + s * 55; legL = Math.max(0, s) * 20; legR = Math.min(0, s) * 20; head = s * 10; squash = Math.abs(Math.cos(t * 8)) * 0.05; wajah = "happy"; }
    if (aksi === "payung") { armL = 148 + Math.sin(t * 30) * 3; armR = -148 + Math.sin(t * 27) * 3; head = 9; squash = 0.07; wajah = "sedih"; }
    if (aksi === "sedih") { head = 17; armL = -2; armR = 2; squash = 0.05; wajah = "sedih"; }
    if (aksi === "sayang") { elusSampai = Math.max(elusSampai, t + 0.1); }
    if (aksi === "geli") { const s = Math.sin(t * 26); head = s * 6; armL = 50 + s * 12; armR = -50 + s * 12; squash = Math.abs(s) * 0.04; wajah = "happy"; }
    if (aksi === "tosKiri") { armL = 135; head -= 6; wajah = "happy"; }
    if (aksi === "tosKanan") { armR = -135; head += 6; wajah = "happy"; }
    if (aksi === "tendang-legL") { legL = 55; armL = 40; }
    if (aksi === "tendang-legR") { legR = -55; armR = -40; }
  }

  // dielus: merem senang, kepala nempel ke arah tangan, keluar hati
  elus = Math.max(0, elus - 130 * dt);
  if (t < elusSampai && mode === "diam") {
    head = elusArah * 11 + Math.sin(t * 5) * 2.5; armL = 14; armR = -14; squash += 0.025; wajah = "pet";
    if (t > hatiBerikut) { tambahHati(); hatiBerikut = t + acak(0.16, 0.3); }
  }

  mood(wajah);
  const ax = jepit((vx - vxLama) / dt, -9000, 9000), ay = jepit((vy - vyLama) / dt, -9000, 9000);
  const ayun = mode === "dipegang" ? 0 : jepit(-vx * 0.02 - ax * 0.002, -28, 28);
  langkah(J.squash, squash, dt); J.squash.v = jepit(J.squash.v, -0.2, 0.26);
  langkah(J.head, head + ayun * 0.5, dt);
  langkah(J.hair, J.head.v * 0.5 + ayun * 0.7 + jepit(-putaran * 0.04, -20, 20), dt);
  langkah(J.bow, J.head.d * -0.12 + ayun + ay * 0.001, dt);
  for (const [s, v] of [[J.armL, armL], [J.armR, armR], [J.legL, legL], [J.legR, legR]]) langkah(s, v + ayun, dt);

  let [ex, ey] = lirik;
  if (performance.now() - kursor.at < 3000 && mode !== "jalan") {
    const r = el.getBoundingClientRect();
    const dx = kursor.x - (r.left + r.width / 2), dy = kursor.y - (r.top + r.height * 0.4), d = Math.hypot(dx, dy) || 1;
    ex = dx / d * Math.min(d / 30, 6); ey = dy / d * Math.min(d / 30, 6) * 0.7;
  }
  langkah(J.ex, ex, dt); langkah(J.ey, ey, dt);
  if (t > kedip + 0.13) kedip = t + (Math.random() < 0.2 ? 0.12 : acak(1.6, 4.5));

  for (let i = hati.length - 1; i >= 0; i--) {
    const h = hati[i];
    h.umur += dt; h.x += h.vx * dt; h.y += h.vy * dt;
    h.g.setAttribute("transform", `translate(${h.x.toFixed(1)} ${h.y.toFixed(1)}) scale(${(h.r * Math.min(h.umur / 0.2, 1)).toFixed(2)})`);
    h.g.setAttribute("opacity", Math.max(0, 1 - h.umur / 1.4).toFixed(2));
    if (h.umur > 1.4) { h.g.remove(); hati.splice(i, 1); }
  }
}

function tambahHati() {
  if (!bagian.hearts) return;
  const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
  g.innerHTML = '<path d="M0 .38C-1-.2-.5-1 0-.5.5-1 1-.2 0 .38Z" fill="#ff5f95"/>';
  bagian.hearts.appendChild(g);
  hati.push({ g, x: 122 + acak(-42, 42), y: 40 + acak(-8, 8), vx: acak(-14, 14), vy: acak(-55, -30), r: acak(8, 14), umur: 0 });
}

function gambar() {
  const q = J.squash.v, p = bagian;
  el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${sudut.toFixed(2)}deg)`;
  p.rig.setAttribute("transform", `translate(121 279) scale(${(1 + q * 0.8).toFixed(3)} ${(1 - q).toFixed(3)}) translate(-121 -279)`);
  const angkat = mode === "dipegang" ? 0 : jepit(1 + y / 300, 0, 1);
  p.shadow?.setAttribute("opacity", (0.16 * angkat).toFixed(3));
  p.shadow?.setAttribute("transform", `translate(121 ${(279 - y * 240 / (el.clientWidth || 170)).toFixed(1)}) scale(${(0.4 + angkat * 0.6).toFixed(2)}) translate(-121 -279)`);
  putar(p.head, J.head.v, 122, 158); putar(p.hair, J.head.v * 0.8 + J.hair.v * 0.4, 122, 120);
  putar(p.bow, J.bow.v, 170, 50);
  putar(p.armL, J.armL.v, 86, 182); putar(p.armR, J.armR.v, 156, 182);
  putar(p.legL, J.legL.v, 105, 228); putar(p.legR, J.legR.v, 138, 228);
  p.eyes?.setAttribute("transform", `translate(${J.ex.v.toFixed(2)} ${J.ey.v.toFixed(2)})`);
  p.blink?.setAttribute("transform", `translate(0 119) scale(1 ${t > kedip ? 0.1 : 1}) translate(0 -119)`);
  p.brows?.setAttribute("transform", `translate(${(J.ex.v * 0.4).toFixed(2)} ${mode === "dipegang" ? -5 : (J.ey.v * 0.4).toFixed(2)})`);
}

// bagian badan mana yang disentuh
const zona = e => e.target.closest?.("[data-p]:not([data-p=rig])")?.dataset.p || "body";

el.addEventListener("pointerdown", e => {
  if (e.button || diam) return;
  e.preventDefault();
  bangun();
  const r = el.getBoundingClientRect(), c = tengah();
  // posisi titik pegang di badan (badan sedang tegak atau hampir tegak)
  const gx = e.clientX - r.left, gy = e.clientY - r.top;
  pegang = { id: e.pointerId, sx: e.clientX, sy: e.clientY, gx, gy, bagian: zona(e), mulai: performance.now() };
  jejak = []; baruDitarik = false;
  try { el.setPointerCapture(e.pointerId); } catch (_) { /* pointer sudah lepas */ }
  pegang.lengan = Math.max(26, Math.hypot(c.x - gx, c.y - gy));
  pegang.seimbang = Math.atan2(c.x - gx, c.y - gy) / RAD;
});

addEventListener("pointermove", e => {
  kursor.x = e.clientX; kursor.y = e.clientY; kursor.at = performance.now();
  if (!pegang || e.pointerId !== pegang.id) return;
  if (mode !== "dipegang" && Math.hypot(e.clientX - pegang.sx, e.clientY - pegang.sy) > 6) {
    // putaran berpusat di titik yang dipegang
    el.style.transformOrigin = `${pegang.gx}px ${pegang.gy}px`;
    pegang.x = pegang.sx - x; pegang.y = pegang.sy - y;
    mode = "dipegang"; baruDitarik = true;
    bilang(pegang.bagian.startsWith("leg") ? "Heh, kebalik nih!" : pilih(["Eh, mau dibawa ke mana?", "Turunin aku!", "Waa, tinggi banget."]));
  }
  jejak.push([performance.now(), e.clientX, e.clientY]);
  jejak = jejak.filter(p => performance.now() - p[0] < 100);
}, { passive: true });

function lepas(e) {
  if (!pegang || e.pointerId !== pegang.id) return;
  const p = pegang;
  pegang = null;
  if (mode !== "dipegang") return;
  // pindahkan pusat putaran ke tengah badan tanpa membuatnya loncat
  const c = tengah(), a = sudut * RAD, dx = c.x - p.gx, dy = c.y - p.gy;
  x += p.gx + dx * Math.cos(a) - dy * Math.sin(a) - c.x;
  y += p.gy + dx * Math.sin(a) + dy * Math.cos(a) - c.y;
  el.style.transformOrigin = "";
  const d = jejak[0], b = jejak.at(-1), lempar = b && b[0] - d[0] > 8 && performance.now() - b[0] < 80;
  vx = lempar ? jepit((b[1] - d[1]) / (b[0] - d[0]) * 1000, -1600, 1600) : 0;
  vy = lempar ? jepit((b[2] - d[2]) / (b[0] - d[0]) * 1000, -1800, 1200) : 0;
  putaran += vx * 0.25;
  lemparKencang = Math.hypot(vx, vy) > 900;
  y = Math.min(y, -1);
  mode = "terbang";
  if (Math.hypot(vx, vy) > 700) bilang("Waaaa!");
}
addEventListener("pointerup", lepas);
addEventListener("pointercancel", lepas);

// ketukan singkat: tiap bagian badan beda reaksinya
el.addEventListener("click", e => {
  bangun();
  if (baruDitarik || diam) { baruDitarik = false; return; }
  if (mode !== "diam") return;
  const z = e.detail === 0 ? "body" : zona(e); // detail 0 = dari keyboard
  if (z === "armL" || z === "armR") { lakukan(z === "armL" ? "tosKiri" : "tosKanan", 1); J.squash.d += 1; bilang("Tos!"); }
  else if (z.startsWith("leg")) { lakukan("tendang-" + z, 0.6); loncat(220); bilang("Hei, kakiku!"); }
  else if (z === "body") { lakukan("geli", 1.1); J.squash.d += 2; bilang(pilih(["Hihi, geli!", "Perutku jangan dicolek."])); }
  else {
    // kepala terdorong menjauhi arah colekan
    const r = el.getBoundingClientRect();
    J.head.d += (e.clientX < r.left + r.width / 2 ? 1 : -1) * 260; J.hair.d += 120; J.squash.d += 1.2;
    bilang(pilih(["Aduh.", "Iya, kenapa?", "Coba elus, jangan dicolek."]));
  }
});

// dielus: kursor digosok di kepala tanpa menekan tombol
let px = null, py = null;
el.addEventListener("pointerleave", () => { px = null; });
el.addEventListener("pointermove", e => {
  const gerak = px === null ? 0 : Math.hypot(e.clientX - px, e.clientY - py);
  px = e.clientX; py = e.clientY;
  if (pegang || diam || e.buttons || !["head", "hair", "bangs", "bow", "eyes", "blink", "brows"].includes(zona(e))) return;
  bangun();
  const r = el.getBoundingClientRect();
  elusArah = jepit(((e.clientX - r.left) / r.width - 0.5) * 3, -1, 1);
  elus += Math.min(gerak, 40);
  if (elus > 90) {
    if (t >= elusSampai) bilang(pilih(["Hehe, enak.", "Lagi, lagi.", "Aku jadi seneng."]));
    elusSampai = t + 1;
  }
});
addEventListener("keydown", bangun);
addEventListener("pointerdown", bangun);

export function hidupkan() {
  bagian = {};
  for (const n of el.querySelectorAll("[data-p]")) bagian[n.dataset.p] = n;
  if (bagian.wand) bagian.wand.setAttribute("opacity", 0);
  if (diam || !bagian.rig) return;
  let terakhir = performance.now();
  requestAnimationFrame(function ulang(now) {
    let sisa = Math.min((now - terakhir) / 1000, 0.05);
    terakhir = now;
    while (sisa > 0.0005) { const dt = Math.min(sisa, 1 / 120); perbarui(dt); sisa -= dt; }
    gambar();
    requestAnimationFrame(ulang);
  });
}
