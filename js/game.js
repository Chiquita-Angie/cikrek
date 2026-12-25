// Game "Lari": pelari berkepala pemain. Dongak = lompat, nunduk = merunduk, mangap = menyedot ciki.
// Semua ukuran dalam satuan S (kira-kira tinggi layar), y = tinggi di atas tanah.
import { layar, ctx, info, jarak, app, bersih } from "./kanvas.js";
import { TEMA, gambarDunia } from "./dunia.js";
import { ambilMuka, adaMuka, fotoMuka, gambarPelari } from "./pelari.js";
import { bunyi, gantiSuara } from "./suara.js";
import { rayakan } from "./pemandu.js";
import { tampilkan } from "./jepret.js";

const PI2 = 2 * Math.PI, X = 0.3, TINGGI = 0.27, LAMA_LEVEL = 18, PENUH = 25, NYAWA = 3;
const jepit = (v, a, b) => Math.max(a, Math.min(b, v));
const acak = (a, b) => a + Math.random() * (b - a);
const pilih = d => d[Math.floor(Math.random() * d.length)];
const bilang = teks => dispatchEvent(new CustomEvent("chubby-bilang", { detail: teks }));

let status = "siap"; // siap | main | jeda | kalah
let g, sebelumnya = 0, lebar = 1.78, t = 0, selesaiPada = 0, hitungMundur = 0, detik = 0;
let rekor = 0, kartu = null;
try { rekor = Number(localStorage.getItem("rekorCiki")) || 0; } catch (_) { /* mode privat */ }

const baru = () => ({
  waktu: 0, x: 0, y: 0, vy: 0, runduk: 0, gepeng: 0, dgepeng: 0, langkah: 0, bonus: 0, nyawa: NYAWA, kebal: 0, ciki: 0, isi: 0, beruntun: 0, beruntunSampai: 0,
  super: 0, tema: 0, temaLama: 0, gantiTema: 1, benda: [], jajan: [], serpih: [], teks: [], sisa: 1.6, guncang: 0, beku: 0, terakhir: ""
});
g = baru();
const skor = () => Math.floor(g.x * 10 + g.bonus);
const laju = () => Math.min(1.55, 0.72 + g.waktu * 0.0105) * (g.super > 0 ? 1.3 : 1);
const susah = () => Math.min(1, g.waktu / 75);

/* ---------- kendali ---------- */
const tahan = { tombol: false, hidung: false, tangan: false }, tunduk = { tombol: false, hidung: false };
let inginLompat = -1, pakaiHidung = false, mangap = false, muka = null, gerak = 0, dasar = null, mukaHilang = 0, geserSampai = 0;
const sedangTahan = () => tahan.tombol || tahan.hidung || tahan.tangan;
const sedangTunduk = () => tunduk.tombol || tunduk.hidung || t < geserSampai;

function lompat(dari) {
  pakaiHidung = dari === "hidung";
  if (status === "kalah" && performance.now() - selesaiPada < 1300) return; // biar tidak kepencet ulang
  if (status === "siap" || status === "kalah") { g = baru(); kartu = null; status = "main"; bilang("Lari! Semangat!"); }
  else if (status === "main") inginLompat = t + 0.14; // boleh sedikit lebih awal dari mendarat
}

addEventListener("keydown", e => {
  if (app.tab !== "game") return;
  if (e.code === "Space" || e.code === "ArrowUp") { e.preventDefault(); if (!e.repeat) { tahan.tombol = true; lompat("tombol"); } }
  else if (e.code === "ArrowDown") { e.preventDefault(); tunduk.tombol = true; }
  else if (e.code === "KeyM" && !e.repeat) gantiSuara();
});
addEventListener("keyup", e => {
  if (e.code === "Space" || e.code === "ArrowUp") tahan.tombol = false;
  if (e.code === "ArrowDown") tunduk.tombol = false;
});
addEventListener("blur", () => { tahan.tombol = tunduk.tombol = false; });
// layar sentuh: ketuk = lompat, usap ke bawah = merunduk
let sentuhY = null;
layar.addEventListener("pointerdown", e => { if (app.tab !== "game") return; sentuhY = e.clientY; tahan.tombol = true; lompat("tombol"); });
addEventListener("pointermove", e => { if (sentuhY !== null && e.clientY - sentuhY > 26) { geserSampai = t + 0.6; inginLompat = -1; tahan.tombol = false; sentuhY = null; } });
for (const n of ["pointerup", "pointercancel"]) addEventListener(n, () => { if (sentuhY !== null || !tahan.tombol) sentuhY = null; tahan.tombol = false; });

let cubit = false, bacaTerakhir = 0;
// dipanggil tiap ada gambar kamera baru
export function bacaGame(hasil, lm, now) {
  const dt = Math.min(0.1, (now - bacaTerakhir) / 1000); bacaTerakhir = now;
  const rasio = Math.min(9, ...hasil.landmarks.map(l => jarak(l[4], l[8]) / jarak(l[0], l[9])));
  const nyubit = rasio < (cubit ? 0.5 : 0.3);
  if (nyubit && !cubit) lompat("tangan");
  cubit = tahan.tangan = nyubit;

  muka = lm ?? null;
  if (!lm) { mukaHilang += dt; tahan.hidung = tunduk.hidung = mangap = false; if (mukaHilang > 1) dasar = null; return; }
  mukaHilang = 0;
  ambilMuka(lm, now);
  const tinggi = Math.hypot((lm[152].x - lm[10].x) * bersih.width / bersih.height, lm[152].y - lm[10].y);
  dasar ??= lm[4].y;
  gerak = (dasar - lm[4].y) / tinggi; // + naik, - turun, dalam ukuran muka
  if (!tahan.hidung && !tunduk.hidung && gerak > 0.1) { tahan.hidung = true; lompat("hidung"); }
  else if (gerak < 0.05) tahan.hidung = false;
  if (!tahan.hidung && gerak < -0.11) { if (!tunduk.hidung) pakaiHidung = true; tunduk.hidung = true; } else if (gerak > -0.06) tunduk.hidung = false;
  // posisi santai ikut pelan-pelan; saat sengaja dongak atau nunduk hampir tidak bergeser
  dasar += (lm[4].y - dasar) * Math.min(1, dt * (Math.abs(gerak) < 0.05 ? 1.6 : 0.22));
  mangap = (lm[14].y - lm[13].y) / tinggi > (mangap ? 0.06 : 0.09);
}

/* ---------- isi dunia ---------- */
const JENIS = { sambal: { w: 0.062, h: 0.155 }, es: { w: 0.09, h: 0.09 }, durian: { w: 0.115, h: 0.115 }, lampion: { w: 0.13, h: 0.15, y: 0.185 } };
const tambah = (jenis, x) => g.benda.push({ jenis, x, y: 0, putar: 0, lewat: false, dekat: 9, ...JENIS[jenis] });
const jajan = (x, y, jenis = "ciki") => g.jajan.push({ x, y, jenis, f: Math.random() * 6 });

function munculkan() {
  const x = g.x + lebar + 0.25, s = susah(), v = laju(), daftar = ["sambal", "es", "es"];
  if (g.waktu > 7) daftar.push("lampion", "lampion");
  if (g.waktu > 14) daftar.push("durian", "sambal2");
  if (g.waktu > 28) daftar.push("es2", "durian", "lampion");
  if (g.waktu > 45) daftar.push("campur", "campur");
  let p = pilih(daftar); if (p === g.terakhir) p = pilih(daftar); g.terakhir = p;
  const busur = (tx, puncak) => { for (let i = -2; i <= 2; i++) jajan(tx + i * 0.095, puncak - i * i * 0.022); };
  let akhir = x;
  if (p === "sambal2") { tambah("sambal", x); tambah("sambal", x + 0.075); busur(x + 0.07, 0.36); }
  else if (p === "es2") { tambah("es", x); tambah("es", x + 0.092); g.benda.push({ ...g.benda.at(-1), x: x + 0.046, y: 0.09 }); busur(x + 0.09, 0.38); }
  else if (p === "campur") { tambah("es", x); busur(x + 0.045, 0.3); akhir = x + v * acak(1.15, 1.3); tambah("lampion", akhir); for (let i = 0; i < 3; i++) jajan(akhir - 0.06 + i * 0.1, 0.055); }
  else if (p === "lampion") { tambah(p, x); for (let i = 0; i < 4; i++) jajan(x - 0.1 + i * 0.1, 0.055); }
  else { tambah(p, x); if (Math.random() < 0.6) busur(x + JENIS[p].w / 2, 0.33); }
  const jeda = v * (acak(1.35, 1.95) - s * 0.35);
  // jajan di sela rintangan; hati penambah nyawa sesekali
  const tengah = akhir + jeda * 0.5;
  if (g.nyawa < NYAWA && Math.random() < 0.16) jajan(tengah, 0.2, "hati");
  else if (Math.random() < 0.45) { const y = pilih([0.06, 0.06, 0.24]); for (let i = -1; i <= 1; i++) jajan(tengah + i * 0.09, y); }
  g.sisa = akhir - x + jeda;
}

function serpih(x, y, n, warna, kuat = 0.7) {
  for (let i = 0; i < n && g.serpih.length < 160; i++) { const a = Math.random() * PI2, v = acak(0.2, 1) * kuat; g.serpih.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + kuat * 0.5, u: 0, lama: acak(0.35, 0.8), r: acak(0.005, 0.014), w: pilih(warna), p: Math.random() * 6 }); }
}
const tulisan = (teks, x, y, uk = 0.045, w = "#fff") => g.teks.push({ teks, x, y, uk, w, u: 0 });
const PELANGI = ["#ff5f7e", "#ffb23e", "#ffe45e", "#5fd6a4", "#5fb4ff", "#b48aff"];

function kena() {
  if (g.kebal > 0) return;
  g.nyawa--; g.kebal = 1.7; g.guncang = 1; g.beku = 0.12; g.beruntun = 0; g.dgepeng += 5;
  serpih(g.x + X, g.y + 0.14, 18, ["#fff", "#ffcb3d", "#e5321f"]);
  bunyi("nabrak");
  if (g.nyawa > 0) { bilang(pilih(["Aduh! Hati-hati!", "Nabrak! Ayo bangun!", "Uh, sakit nggak?"])); return; }
  status = "kalah"; selesaiPada = performance.now();
  const n = skor(), pecah = n > rekor;
  kartu = { foto: fotoMuka(muka), skor: n, rekor: pecah, ciki: g.ciki, komentar: pilih(["Muka pas nabrak", "Ekspresi terakhir", "Tertangkap kamera", "Korban jajanan"]) };
  if (pecah) {
    rekor = n; try { localStorage.setItem("rekorCiki", rekor); } catch (_) { /* mode privat */ }
    bunyi("rekor"); rayakan(`Rekor baru! ${n} poin!`);
    if (kartu.foto) tampilkan(kartuFoto()); // masuk galeri supaya bisa disimpan
  } else { bunyi("kalah"); bilang(n > rekor * 0.8 ? "Dikit lagi rekor!" : "Yah. Coba lagi yuk!"); }
}

function perbarui(dt) {
  if (g.beku > 0) { g.beku -= dt; return; }
  g.waktu += dt;
  const v = laju(), dx = v * dt; g.x += dx;

  // lompat: ditahan lebih tinggi, merunduk di udara = jatuh cepat
  const nunduk = sedangTunduk();
  if (t < inginLompat && g.y === 0) { g.vy = 1.36; g.y = 0.001; inginLompat = -1; g.dgepeng -= 3.2; serpih(g.x + X - 0.02, 0.01, 5, ["#fff8"], 0.25); bunyi("lompat"); }
  if (g.y > 0) {
    g.vy -= (nunduk ? 9 : g.vy > 0 && !sedangTahan() ? 4.6 : 3.3) * dt; g.y += g.vy * dt;
    if (g.y <= 0) { g.dgepeng += jepit(-g.vy * 2.4, 1, 5); g.y = 0; g.vy = 0; serpih(g.x + X, 0.01, 6, ["#fff8"], 0.3); }
  }
  const r0 = g.runduk; g.runduk += ((nunduk && g.y < 0.05 ? 1 : 0) - g.runduk) * (1 - Math.exp(-dt * 22));
  if (r0 < 0.3 && g.runduk >= 0.3) bunyi("merunduk");
  g.langkah += dx * 21;
  g.kebal = Math.max(0, g.kebal - dt);
  if (g.super > 0) { g.super -= dt; if (g.super <= 0) { g.super = 0; g.kebal = 1.2; } }

  const lv = Math.floor(g.waktu / LAMA_LEVEL), tema = lv % TEMA.length;
  if (tema !== g.tema) { g.temaLama = g.tema; g.tema = tema; g.gantiTema = 0; tulisan(TEMA[tema].nama, null, 0.62, 0.085); g.bonus += 50; bunyi("level"); bilang(`Level ${lv + 1}! Makin ngebut!`); }
  g.gantiTema = Math.min(1, g.gantiTema + dt / 1.4);

  g.sisa -= dx; if (g.sisa <= 0) munculkan();

  // badan pelari dibuat lebih kecil dari gambarnya supaya adil
  const kiri = g.x + X - 0.036, kanan = g.x + X + 0.036, bawah = g.y + 0.012, atas = g.y + (g.runduk > 0.5 ? 0.135 : 0.235);
  for (const b of g.benda) {
    if (b.jenis === "durian") { b.x -= dt * 0.22; b.putar -= dt * (v + 0.22) / 0.057; }
    const m = 0.012, x1 = b.x + m, x2 = b.x + b.w - m, y1 = b.y + (b.jenis === "lampion" ? 0 : -0.1), y2 = b.jenis === "lampion" ? 9 : b.y + b.h - m;
    if (b.pecah) continue;
    if (kanan > x1 && kiri < x2) {
      if (bawah < y2 && atas > y1) {
        if (g.super > 0) { b.pecah = true; g.bonus += 20; serpih(b.x + b.w / 2, b.y + b.h / 2, 16, PELANGI, 1); tulisan("+20", b.x, b.y + 0.2); bunyi("pecah"); }
        else { kena(); if (status !== "main") return; }
      } else b.dekat = Math.min(b.dekat, bawah >= y2 ? bawah - y2 : y1 - atas);
    } else if (!b.lewat && kiri > x2) {
      b.lewat = true;
      if (b.dekat < 0.03 && g.kebal <= 0 && !g.super) { g.bonus += 25; tulisan("Nyaris! +25", b.x + 0.05, 0.34, 0.042, "#ffe45e"); bunyi("nyaris"); }
    }
  }
  g.benda = g.benda.filter(b => !b.pecah && b.x > g.x - 0.4);

  const mx = g.x + X + 0.02, my = g.y + (g.runduk > 0.5 ? 0.09 : 0.18), sedot = g.super > 0 ? 0.6 : mangap ? 0.42 : 0;
  for (const j of g.jajan) {
    const ax = mx - j.x, ay = my - j.y, d = Math.hypot(ax, ay);
    if (d < sedot) { j.x += ax / d * Math.min(d, dt * 2.4); j.y += ay / d * Math.min(d, dt * 2.4); }
    if (d < 0.085 || (Math.abs(ax) < 0.06 && j.y > g.y && j.y < atas + 0.03)) {
      j.habis = true; serpih(j.x, j.y, 6, ["#ffd34d", "#fff2b8", "#ff9a3c"], 0.45);
      if (j.jenis === "hati") { g.nyawa = Math.min(NYAWA, g.nyawa + 1); tulisan("Nyawa +1", j.x, j.y + 0.08, 0.05, "#ff8a6b"); bunyi("super"); continue; }
      g.beruntun = t < g.beruntunSampai ? g.beruntun + 1 : 0; g.beruntunSampai = t + 0.7;
      g.ciki++; g.bonus += 5; bunyi("kriuk", g.beruntun);
      if (!g.super && ++g.isi >= PENUH) { g.isi = 0; g.super = 6; g.guncang = 0.5; tulisan("MODE KRIUK!", null, 0.66, 0.11, "#ffe45e"); serpih(mx, my, 30, PELANGI, 1.2); bunyi("super"); bilang("Mode kriuk! Tabrak semuanya!"); }
    }
  }
  g.jajan = g.jajan.filter(j => !j.habis && j.x > g.x - 0.2);
  if (g.super > 0 && Math.random() < dt * 50) serpih(g.x + X - 0.06, g.y + acak(0.05, 0.25), 1, PELANGI, 0.2);
}

function hiasan(dt) { // tetap bergerak walau sudah kalah
  for (const s of g.serpih) { s.u += dt; s.vy -= 2.2 * dt; s.x += s.vx * dt; s.y = Math.max(0.004, s.y + s.vy * dt); }
  g.serpih = g.serpih.filter(s => s.u < s.lama);
  for (const s of g.teks) s.u += dt;
  g.teks = g.teks.filter(s => s.u < (s.x === null ? 1.7 : 0.9));
  g.guncang = Math.max(0, g.guncang - dt * 2.8);
  for (let i = 0; i < 3; i++) { g.dgepeng += (-g.gepeng * 320 - g.dgepeng * 16) * dt / 3; g.gepeng = jepit(g.gepeng + g.dgepeng * dt / 3, -0.2, 0.24); }
}

/* ---------- gambar ---------- */
const bulat = (x, y, r, w) => { ctx.fillStyle = w; ctx.beginPath(); ctx.arc(x, y, r, 0, PI2); ctx.fill(); };
const kotak = (x, y, w, h, r, warna) => { ctx.fillStyle = warna; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); ctx.fill(); };
const hatiBentuk = new Path2D("M0 17C-30-2-20-24-7-20-3-19-1-16 0-13 1-16 3-19 7-20 20-24 30-2 0 17Z"), bintangBentuk = new Path2D("M0.0 -20.0L6.8 -9.3L19.0 -6.2L10.9 3.6L11.8 16.2L0.0 11.5L-11.8 16.2L-10.9 3.6L-19.0 -6.2L-6.8 -9.3Z");
function gambarHati(x, y, s, isi = "#f0402e", tepi = "#2b2040") { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineJoin = "round"; if (tepi) { ctx.strokeStyle = tepi; ctx.lineWidth = 9; ctx.stroke(hatiBentuk); } ctx.fillStyle = isi; ctx.fill(hatiBentuk); if (tepi) { ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 3.4; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(-6, -8, 6, 3.3, 4.6); ctx.stroke(); } ctx.restore(); }
function gambarBintang(x, y, s, isi = "#ffcb3d", tepi = "#c9680f") { ctx.save(); ctx.translate(x, y); ctx.rotate(-0.2); ctx.scale(s, s); ctx.lineJoin = "round"; for (const [w, l] of [[tepi, 17], [isi, 11]]) { ctx.strokeStyle = ctx.fillStyle = w; ctx.lineWidth = l; ctx.stroke(bintangBentuk); ctx.fill(bintangBentuk); } ctx.restore(); }
function tulis(teks, x, y, uk, rata = "center", w = "#fff", tepi = "#2b2040") {
  ctx.font = `800 ${uk}px "Bricolage Grotesque", system-ui, sans-serif`; ctx.textAlign = rata; ctx.lineJoin = "round";
  if (tepi) { ctx.lineWidth = uk * 0.2; ctx.strokeStyle = tepi; ctx.strokeText(teks, x, y); }
  ctx.fillStyle = w; ctx.fillText(teks, x, y);
}
function mata(x, y, s, marah) { // mata kecil supaya rintangan punya watak
  for (const k of [-1, 1]) { bulat(x + k * s, y, s * 0.62, "#fff"); bulat(x + k * s - s * 0.2, y + s * 0.08, s * 0.33, "#2b2040"); }
  if (marah) { ctx.strokeStyle = "#2b2040"; ctx.lineWidth = s * 0.34; ctx.lineCap = "round"; ctx.beginPath(); for (const k of [-1, 1]) { ctx.moveTo(x + k * s * 1.65, y - s * 1.05); ctx.lineTo(x + k * s * 0.4, y - s * 0.55); } ctx.stroke(); }
}
const bentukDurian = new Path2D(); for (let i = 0; i <= 36; i++) { const a = i / 36 * PI2, r = i % 2 ? 0.8 : 1.12; bentukDurian[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); }

function gambarBenda(b) {
  const x = b.x - g.x, { w, h } = b, y = -b.y - h, tepi = "#2b2040"; // garis tepi gelap supaya jelas dari jauh
  if (b.jenis === "sambal") { kotak(x + w * 0.22 - 0.006, y - 0.006, w * 0.56 + 0.012, h * 0.4, 0.012, tepi); kotak(x - 0.006, y + h * 0.25 - 0.006, w + 0.012, h * 0.75 + 0.012, w * 0.3, tepi); }
  if (b.jenis === "es") kotak(x - 0.006, y - 0.006, w + 0.012, h + 0.012, w * 0.24, tepi);
  if (b.jenis === "durian") bulat(x + w / 2, y + h / 2, w * 0.5, tepi);
  if (b.jenis !== "lampion" && !b.y) { ctx.fillStyle = "rgba(30,15,50,.22)"; ctx.beginPath(); ctx.ellipse(x + w / 2, 0.006, w * 0.62, 0.012, 0, 0, PI2); ctx.fill(); }
  if (b.jenis === "sambal") {
    kotak(x + w * 0.3, y, w * 0.4, h * 0.2, w * 0.1, "#3f9a5c"); kotak(x + w * 0.22, y + h * 0.15, w * 0.56, h * 0.13, w * 0.1, "#fff4ea");
    kotak(x, y + h * 0.25, w, h * 0.75, w * 0.26, "#d92b1a"); kotak(x + w * 0.1, y + h * 0.32, w * 0.14, h * 0.55, w * 0.07, "rgba(255,255,255,.4)");
    kotak(x, y + h * 0.66, w, h * 0.2, 0, "#fff4ea"); kotak(x + w * 0.2, y + h * 0.725, w * 0.6, h * 0.07, w * 0.05, "#ffb23e"); mata(x + w * 0.5, y + h * 0.47, w * 0.2, true);
  } else if (b.jenis === "es") {
    const s = ctx.createLinearGradient(x, y, x + w, y + h); s.addColorStop(0, "#e8fbff"); s.addColorStop(1, "#7cc8ea");
    kotak(x, y, w, h, w * 0.2, s); ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = w * 0.06; ctx.beginPath(); ctx.roundRect?.(x + w * 0.05, y + h * 0.05, w * 0.9, h * 0.9, w * 0.17); ctx.stroke();
    kotak(x + w * 0.16, y + h * 0.16, w * 0.13, h * 0.36, w * 0.06, "rgba(255,255,255,.9)"); mata(x + w * 0.56, y + h * 0.5, w * 0.13);
  } else if (b.jenis === "durian") {
    ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.save(); ctx.rotate(b.putar); ctx.scale(w * 0.47, w * 0.47);
    ctx.fillStyle = "#8a9a2e"; ctx.fill(bentukDurian); ctx.scale(0.8, 0.8); ctx.fillStyle = "#b7c548"; ctx.fill(bentukDurian); ctx.scale(0.55, 0.55); ctx.fillStyle = "#d2dc6c"; ctx.fill(bentukDurian); ctx.restore(); mata(0, 0, w * 0.13, true); ctx.restore();
  } else {
    const goyang = Math.sin(t * 2.4 + b.x * 5) * 0.05, bawah = -b.y;
    ctx.save(); ctx.translate(x + w / 2, bawah - 1.6); ctx.rotate(goyang * 0.4); ctx.translate(0, 1.6);
    kotak(-0.003, -1.9, 0.006, 1.9 - h, 0, "#5a3a5c");
    const s = ctx.createRadialGradient(0, -h * 0.52, 0.01, 0, -h * 0.52, 0.2); s.addColorStop(0, "rgba(255,200,110,.55)"); s.addColorStop(1, "rgba(255,200,110,0)"); ctx.fillStyle = s; ctx.fillRect(-0.2, -0.3, 0.4, 0.4);
    ctx.fillStyle = "#e5321f"; ctx.beginPath(); ctx.ellipse(0, -h * 0.55, w * 0.5, h * 0.38, 0, 0, PI2); ctx.fill();
    ctx.strokeStyle = "#ffb23e"; ctx.lineWidth = 0.004; for (const k of [0.18, 0.36]) { ctx.beginPath(); ctx.ellipse(0, -h * 0.55, w * k, h * 0.38, 0, 0, PI2); ctx.stroke(); }
    kotak(-w * 0.24, -h * 0.98, w * 0.48, h * 0.12, 0.005, "#ffb23e"); kotak(-w * 0.24, -h * 0.24, w * 0.48, h * 0.1, 0.005, "#ffb23e");
    for (const k of [-1, 0, 1]) kotak(k * 0.012 - 0.002, -h * 0.15, 0.004, h * 0.15, 0.002, "#ffd27a"); mata(0, -h * 0.57, w * 0.12, true); ctx.restore();
  }
}

function gambarJajan(j) {
  const x = j.x - g.x, y = -j.y + Math.sin(t * 4 + j.f) * 0.006;
  if (j.jenis === "hati") { bulat(x, y, 0.045, "rgba(255,255,255,.4)"); return gambarHati(x, y, 0.0014 * (1 + Math.sin(t * 6) * 0.08)); }
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 2 + j.f) * 0.35); // ciki keju berbentuk bintang gembul
  bulat(0, 0, 0.034, "rgba(255,240,170,.35)");
  ctx.lineJoin = "round"; ctx.strokeStyle = "#a8480c"; ctx.fillStyle = "#ffc93c"; ctx.lineWidth = 0.018; ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = i / 10 * PI2 - Math.PI / 2, r = i % 2 ? 0.011 : 0.022; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = "#ffc93c"; ctx.lineWidth = 0.009; ctx.stroke(); ctx.fill(); bulat(-0.006, -0.007, 0.004, "#fff3c4"); bulat(0.007, 0.005, 0.0025, "#e8761a"); bulat(-0.003, 0.009, 0.002, "#e8761a"); ctx.restore();
}

function gambarHud(atas, S) {
  const k = lebar < 1.6 ? 1.3 : 1.08, kiriAtas = ctx.getTransform(); // di HP dibesarkan
  ctx.translate(0, -atas); ctx.scale(k, k); const y = 0, x = 0.03, r = 0.075, tepi = lebar / k;
  // cermin kecil: posisi hidung terhadap garis lompat dan merunduk
  ctx.save(); bulat(x + r, y + 0.035 + r, r + 0.009, adaMuka(performance.now()) ? "#fff" : "#ff9a5c"); ctx.beginPath(); ctx.arc(x + r, y + 0.035 + r, r, 0, PI2); ctx.clip();
  ctx.fillStyle = "#2b2040"; ctx.fillRect(x, y, 0.2, 0.2);
  if (muka && bersih.width) {
    const h = Math.abs(muka[152].y - muka[10].y) * bersih.height * 1.75, cx = (1 - muka[4].x) * bersih.width, cy = (dasar ?? muka[4].y) * bersih.height;
    ctx.drawImage(bersih, cx - h / 2, cy - h / 2, h, h, x, y + 0.035, r * 2, r * 2);
  } else gambarBintang(x + r, y + 0.035 + r, 0.0016, "#5d4d73", "#8a7a99");
  ctx.restore();
  const mx = x + r * 2 + 0.03, m0 = y + 0.035, mh = r * 2, letak = jepit(0.5 - gerak * 2.4, 0.04, 0.96);
  kotak(mx - 0.009, m0, 0.018, mh, 0.009, "rgba(43,32,64,.55)");
  kotak(mx - 0.009, m0, 0.018, mh * 0.26, 0.009, tahan.hidung ? "#5fd6a4" : "rgba(255,255,255,.55)"); kotak(mx - 0.009, m0 + mh * 0.764, 0.018, mh * 0.236, 0.009, tunduk.hidung ? "#5fb4ff" : "rgba(255,255,255,.55)");
  if (muka) { bulat(mx, m0 + mh * letak, 0.015, "#2b2040"); bulat(mx, m0 + mh * letak, 0.011, tahan.hidung ? "#5fd6a4" : tunduk.hidung ? "#5fb4ff" : "#ffcb3d"); }

  const hx = mx + 0.055;
  for (let i = 0; i < NYAWA; i++) i < g.nyawa ? gambarHati(hx + i * 0.066, y + 0.072, 0.00115) : gambarHati(hx + i * 0.066, y + 0.072, 0.00115, "rgba(43,32,64,.4)", null);
  const isi = g.super > 0 ? g.super / 6 : g.isi / PENUH, l = 0.22; // pengisi mode kriuk
  kotak(hx - 0.032, y + 0.118, l, 0.034, 0.017, "rgba(43,32,64,.6)");
  if (isi > 0) { const s = ctx.createLinearGradient(hx, 0, hx + l, 0); if (g.super > 0) PELANGI.forEach((w, i) => s.addColorStop(i / 5, w)); else { s.addColorStop(0, "#ffb23e"); s.addColorStop(1, "#ffe45e"); } kotak(hx - 0.027, y + 0.123, Math.max(0.024, (l - 0.01) * isi), 0.024, 0.012, s); }
  tulis(g.super > 0 ? "KRIUK!" : `${g.isi}/${PENUH} ciki`, hx - 0.032 + l / 2, y + 0.1435, 0.024, "center", "#fff", null);
  tulis(String(skor()), tepi - 0.035, y + 0.105, 0.092, "right"); tulis(`Rekor ${Math.max(rekor, skor())}`, tepi - 0.035, y + 0.152, 0.036, "right"); ctx.setTransform(kiriAtas);
}

function kartuFoto() { // kartu hasil untuk galeri
  const k = document.createElement("canvas"); k.width = 640; k.height = 800; const c = k.getContext("2d"), huruf = '"Bricolage Grotesque", system-ui, sans-serif';
  c.fillStyle = "#fffafc"; c.fillRect(0, 0, 640, 800); c.drawImage(kartu.foto, 40, 40, 560, 560);
  c.fillStyle = "#2b2040"; c.textAlign = "center"; c.font = `800 84px ${huruf}`; c.fillText(kartu.skor + " poin", 320, 694); c.font = `600 28px ${huruf}`; c.fillText(`${kartu.komentar} · cikrek`, 320, 750); return k;
}

function gambarKalah(atas) {
  const u = Math.min(1, (performance.now() - selesaiPada - 250) / 450); if (u <= 0) return;
  const e = 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2, sempit = lebar < 1.6, tengahY = -atas / 2 + (sempit ? 0.02 : 0.05);
  ctx.fillStyle = `rgba(30,20,52,${0.55 * u})`; ctx.fillRect(0, -atas, lebar, atas + 2);
  const px = lebar / 2 - 0.33, tx = lebar / 2 - 0.02;
  const asal = ctx.getTransform(), k = sempit ? 1.35 : 1.1; ctx.translate(lebar / 2, tengahY); ctx.scale(k, k); ctx.translate(-lebar / 2, -tengahY);
  ctx.save(); ctx.translate(px, tengahY); ctx.rotate(-0.07 * e); ctx.scale(e, e); // foto muka saat nabrak
  ctx.shadowColor = "rgba(0,0,0,.4)"; ctx.shadowBlur = 24; kotak(-0.2, -0.24, 0.4, 0.48, 0.018, "#fffafc"); ctx.shadowBlur = 0;
  if (kartu.foto) ctx.drawImage(kartu.foto, -0.178, -0.218, 0.356, 0.356); tulis(kartu.komentar, 0, 0.2, 0.034, "center", "#2b2040", null); gambarBintang(0, -0.24, 0.0013); ctx.restore();
  ctx.globalAlpha = u;
  tulis(kartu.rekor ? "Rekor baru!" : "Nabrak!", tx, tengahY - 0.13, sempit ? 0.09 : 0.1, "left", kartu.rekor ? "#ffe45e" : "#fff");
  tulis(`${kartu.skor} poin`, tx, tengahY - 0.03, 0.075, "left"); tulis(`${kartu.ciki} ciki dimakan`, tx, tengahY + 0.035, 0.036, "left"); tulis(`Rekor ${rekor}`, tx, tengahY + 0.085, 0.036, "left");
  if (u === 1) tulis(pakaiHidung ? "Dongak buat lari lagi" : "Spasi atau ketuk buat lagi", tx, tengahY + 0.17 + Math.sin(t * 4) * 0.004, 0.036, "left", "#ffe45e"); ctx.globalAlpha = 1; ctx.setTransform(asal);
}

function gambarSiap(atas) {
  const y = -atas * 0.62, k = lebar < 1.6 ? 1.3 : 1, asal = ctx.getTransform();
  ctx.translate(lebar / 2, y); ctx.scale(k, k); ctx.translate(-lebar / 2, -y);
  tulis("Mukamu yang lari!", lebar / 2, y, lebar < 1.6 ? 0.115 : 0.14);
  const kiat = [["Dongak", "lompat"], ["Nunduk", "merunduk"], ["Mangap", "sedot ciki"]], l = 0.3;
  kiat.forEach(([a, b], i) => { const x = lebar / 2 + (i - 1) * (l + 0.03); kotak(x - l / 2, y + 0.055, l, 0.12, 0.03, "#fffafc"); tulis(a, x, y + 0.108, 0.046, "center", "#d92b1a", null); tulis(b, x, y + 0.15, 0.033, "center", "#2b2040", null); });
  tulis("Dongak, spasi, atau ketuk layar buat mulai", lebar / 2, y + 0.235 + Math.sin(t * 4) * 0.005, 0.04); ctx.setTransform(asal);
}

// dipanggil tiap layar digambar ulang (bukan tiap frame kamera), supaya gerakannya halus
export function gambarGame(now) {
  const px = Math.min(1.5, devicePixelRatio || 1), W = Math.round(Math.min(1600, layar.clientWidth * px)), H = Math.round(W * layar.clientHeight / layar.clientWidth);
  if (!W || !H) return;
  if (layar.width !== W || layar.height !== H) { layar.width = W; layar.height = H; }
  const lama = now - sebelumnya, dt = jepit(lama / 1000, 0, 0.05); sebelumnya = now; t += dt;
  // kembali dari tab lain atau mukanya hilang: jangan langsung nabrak
  if (status === "main" && (lama > 700 || (pakaiHidung && mukaHilang > 0.9))) { status = "jeda"; hitungMundur = 0; }
  if (status === "jeda") {
    if (pakaiHidung && mukaHilang > 0) hitungMundur = 0;
    else { hitungMundur += dt; const n = Math.ceil(3 - hitungMundur * 1.4); if (n !== detik && n > 0) bunyi("hitung"); detik = n; if (n <= 0) { status = "main"; inginLompat = -1; } }
  }
  const S = Math.min(H, W * 0.64); lebar = W / S;
  if (status === "main") perbarui(dt); else if (status === "siap") { g.x += dt * 0.35; g.langkah += dt * 9; }
  hiasan(dt);

  const bawah = lebar < 1.6 ? 0.22 : 0.15, atas = H / S - bawah;
  ctx.setTransform(S, 0, 0, S, 0, atas * S);
  if (g.guncang > 0) ctx.translate(Math.sin(t * 90) * 0.012 * g.guncang ** 2, Math.cos(t * 77) * 0.012 * g.guncang ** 2);
  if (g.gantiTema < 1) { gambarDunia(ctx, g.temaLama, g.x, t, lebar, atas, bawah, S); ctx.globalAlpha = g.gantiTema; }
  const ganti = g.gantiTema < 1;
  if (ganti) { ctx.globalAlpha = 1; ctx.save(); ctx.beginPath(); ctx.arc(X, -0.15, g.gantiTema * (lebar + atas), 0, PI2); ctx.clip(); } // tema baru membuka dari pelari
  gambarDunia(ctx, g.tema, g.x, t, lebar, atas, bawah, S);
  if (ganti) ctx.restore();
  for (const b of g.benda) if (b.x - g.x < lebar + 0.2) gambarBenda(b);
  for (const j of g.jajan) if (j.x - g.x < lebar + 0.1) gambarJajan(j);

  if (g.super > 0) for (let i = 0; i < 6; i++) { // ekor pelangi
    ctx.strokeStyle = PELANGI[i]; ctx.globalAlpha = Math.min(1, g.super) * 0.85; ctx.lineWidth = 0.021; ctx.beginPath();
    for (let k = 0; k <= 12; k++) ctx.lineTo(X - 0.03 - k * 0.028, -g.y - 0.2 + i * 0.02 + Math.sin(t * 14 - k * 0.7) * 0.007 * k / 5); ctx.stroke(); ctx.globalAlpha = 1;
  }
  ctx.fillStyle = `rgba(30,15,50,${0.26 * (1 - Math.min(0.8, g.y * 2))})`; ctx.beginPath(); ctx.ellipse(X, 0.006, 0.07 * (1 - g.y), 0.013, 0, 0, PI2); ctx.fill();
  {
    ctx.save(); if (g.kebal > 0 && status === "main" && Math.sin(t * 30) > 0) ctx.globalAlpha = 0.4; // kebal sebentar setelah nabrak
    ctx.translate(X, -g.y); const besar = g.super > 0 ? 1.18 + Math.sin(t * 12) * 0.02 : 1;
    gambarPelari(ctx, TINGGI * besar, { langkah: g.langkah, udara: g.y > 0, runduk: g.runduk, pusing: status === "kalah", gepeng: g.gepeng, condong: status === "kalah" ? -0.35 : 0.07 - g.vy * 0.07, senang: g.super > 0 }, now); ctx.restore();
  }
  if (mangap && status === "main") { ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 0.006; for (let i = 0; i < 3; i++) { const r = 0.12 + ((1 - (t * 1.8 + i / 3) % 1)) * 0.2; ctx.globalAlpha = (0.32 - r) * 4; ctx.beginPath(); ctx.arc(X + 0.02, -g.y - 0.18, r, -0.7, 0.7); ctx.stroke(); } ctx.globalAlpha = 1; }
  for (const s of g.serpih) { ctx.globalAlpha = 1 - s.u / s.lama; ctx.save(); ctx.translate(s.x - g.x, -s.y); ctx.rotate(s.p + s.u * 9); kotak(-s.r, -s.r * 0.6, s.r * 2, s.r * 1.2, s.r * 0.4, s.w); ctx.restore(); } ctx.globalAlpha = 1;
  if (g.super > 0) { ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 0.005; ctx.beginPath(); for (let i = 0; i < 9; i++) { const p = lebar + 0.5, x = p - ((t * (2.6 + i % 3 * 0.5) + i * 0.41) % p) - 0.3, y = -atas * (0.12 + (i * 0.618 % 1) * 0.8); ctx.moveTo(x, y); ctx.lineTo(x + 0.22, y); } ctx.stroke(); }
  for (const s of g.teks) { const tengah = s.x === null, lm = tengah ? 1.7 : 0.9; ctx.globalAlpha = Math.min(1, (lm - s.u) * 4); const b = Math.min(1, s.u * 7), k = b * (1 + Math.sin(b * Math.PI) * 0.25); tulis(s.teks, tengah ? lebar / 2 : s.x - g.x, -s.y - (tengah ? 0 : s.u * 0.1), Math.max(0.001, s.uk * k), "center", s.w); } ctx.globalAlpha = 1;

  if (status !== "siap" && status !== "kalah") gambarHud(atas, S);
  if (status === "siap") gambarSiap(atas);
  if (status === "kalah") gambarKalah(atas);
  if (status === "jeda") { ctx.fillStyle = "rgba(30,20,52,.45)"; ctx.fillRect(0, -atas, lebar, atas + bawah); tulis(pakaiHidung && mukaHilang > 0 ? "Mukamu ke mana?" : String(Math.max(1, detik)), lebar / 2, -atas * 0.45, pakaiHidung && mukaHilang > 0 ? 0.1 : 0.24); }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  info.textContent = status === "jeda" && mukaHilang > 0 && pakaiHidung ? "Mukamu ke mana? Balik ke depan kamera ya." : "";
}

export const keadaan = () => ({ status, skor: skor(), rekor, lebar, X, laju: laju(), ...g }); // dipakai uji otomatis
