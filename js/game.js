// Game "Lari": lompati botol sambal dan es batu
import { layar, ctx, info, jarak, app } from "./kanvas.js";

let status = "siap"; // siap | main | kalah
let y = 0, vy = 0;   // tinggi lompatan di atas tanah
let rintangan = [], sisaJarak = 0, waktu = 0, selesaiPada = 0, sebelumnya = 0;
let cubit = false;
let dasar = null, siapAngkat = true; // posisi hidung saat santai

// makin lama makin susah: naik level tiap 10 detik
const level = () => 1 + Math.floor(waktu / 10);

// lompat kalau hidung naik cukup jauh dari posisi santai
function bacaHidung(muka, dt) {
  if (!muka) { dasar = null; return null; }
  const hidung = muka[4]; // titik ujung hidung
  const tinggiMuka = muka[152].y - muka[10].y; // dagu - dahi
  dasar ??= hidung.y;
  const naik = (dasar - hidung.y) / tinggiMuka;
  if (siapAngkat && naik > 0.1) { lompat(); siapAngkat = false; }
  else if (naik < 0.04) siapAngkat = true;
  // posisi santai pelan-pelan ngikutin, jadi boleh geser duduk
  dasar += (hidung.y - dasar) * Math.min(1, dt * (siapAngkat ? 2 : 0.5));
  return { x: (1 - hidung.x) * layar.width, y: hidung.y * layar.height };
}
// ukuran benda dan lompatan: dibatasi lebar layar supaya tetap adil di HP (layar tegak)
const satuan = () => Math.min(layar.height, layar.width * 9 / 16);
let rekor = 0;
try { rekor = Number(localStorage.getItem("rekorCiki")) || 0; } catch (_) { /* mode privat */ }

function lompat() {
  const now = performance.now();
  if (status === "kalah" && now - selesaiPada < 700) return; // biar gak kepencet ulang
  if (status !== "main") {
    status = "main";
    rintangan = [];
    waktu = 0; y = 0; vy = 0;
    sisaJarak = layar.width * 0.6;
    return;
  }
  if (y === 0) vy = satuan() * 1.35;
}

addEventListener("keydown", e => {
  if (app.tab !== "game" || (e.code !== "Space" && e.code !== "ArrowUp")) return;
  e.preventDefault();
  if (!e.repeat) lompat();
});
layar.addEventListener("pointerdown", () => { if (app.tab === "game") lompat(); });

function perbarui(dt, now) {
  const W = layar.width, H = layar.height, S = satuan();
  const laju = Math.min(W * 1.1, W * (0.35 + waktu * 0.01));
  const susah = Math.min(1, waktu / 60); // 0 = gampang, 1 = paling susah
  waktu += dt;

  vy -= S * 3.2 * dt;
  y = Math.max(0, y + vy * dt);
  if (y === 0) vy = 0;

  sisaJarak -= laju * dt;
  if (sisaJarak <= 0) {
    const sambal = Math.random() < 0.5;
    const baru = { x: W, sambal, w: S * (sambal ? 0.05 : 0.08), h: S * (sambal ? 0.14 : 0.08) * (1 + susah * 0.35) };
    rintangan.push(baru);
    // level 3 ke atas: kadang muncul dobel
    if (level() >= 3 && Math.random() < susah * 0.5) rintangan.push({ ...baru, x: W + baru.w * 1.15 });
    // jaraknya makin rapat, tapi selalu cukup buat mendarat dulu
    sisaJarak = laju * (1.05 + Math.random() * (0.9 - susah * 0.7));
  }
  for (const r of rintangan) r.x -= laju * dt;
  rintangan = rintangan.filter(r => r.x + r.w > 0);

  // tabrakan: lingkaran Ciki (agak dikecilin biar adil) lawan kotak rintangan
  const jari = S * 0.055, cx = W * 0.15, tanah = H * 0.86, cy = tanah - jari - y;
  const kena = rintangan.some(r => {
    const dx = cx - Math.max(r.x, Math.min(cx, r.x + r.w));
    const dy = cy - Math.max(tanah - r.h, Math.min(cy, tanah));
    return Math.hypot(dx, dy) < jari * 0.8;
  });
  if (kena) {
    status = "kalah";
    selesaiPada = now;
    const skor = Math.floor(waktu * 10);
    if (skor > rekor) { rekor = skor; try { localStorage.setItem("rekorCiki", rekor); } catch (_) { /* mode privat */ } }
  }
}

function kotakBulat(x, atas, w, h, r, warna) {
  ctx.fillStyle = warna;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, atas, w, h, r); else ctx.rect(x, atas, w, h);
  ctx.fill();
}

function lingkaran(x, atas, r, warna) {
  ctx.fillStyle = warna;
  ctx.beginPath();
  ctx.arc(x, atas, r, 0, 2 * Math.PI);
  ctx.fill();
}

function tulis(teks, x, atas, ukuran, rata = "center") {
  ctx.font = `800 ${ukuran}px "Bricolage Grotesque", system-ui, sans-serif`;
  ctx.textAlign = rata;
  ctx.lineWidth = ukuran / 6;
  ctx.strokeStyle = "#2b2040";
  ctx.strokeText(teks, x, atas);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(teks, x, atas);
}

function gambar() {
  const W = layar.width, H = layar.height, S = satuan(), tanah = H * 0.86;
  ctx.fillStyle = "rgba(43, 32, 64, .5)";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#FF9EBF";
  ctx.fillRect(0, tanah, W, H * 0.014);

  for (const r of rintangan) {
    const atas = tanah - r.h;
    if (r.sambal) {
      kotakBulat(r.x, atas + r.h * 0.25, r.w, r.h * 0.75, r.w * 0.2, "#E5321F");
      kotakBulat(r.x + r.w * 0.25, atas, r.w * 0.5, r.h * 0.3, r.w * 0.1, "#ffffff");
    } else {
      kotakBulat(r.x, atas, r.w, r.h, r.w * 0.2, "#BDE6F2");
      kotakBulat(r.x + r.w * 0.15, atas + r.h * 0.15, r.w * 0.25, r.h * 0.4, r.w * 0.08, "#ffffff");
    }
  }

  // si Ciki: bola pink bermata
  const jari = satuan() * 0.055, cx = W * 0.15, cy = tanah - jari - y;
  lingkaran(cx, cy, jari, "#FF9EBF");
  for (const [dx, dy] of [[-0.5, 0.2], [-0.2, -0.6], [0.3, 0.55]]) lingkaran(cx + dx * jari, cy + dy * jari, jari * 0.1, "#d97706");
  for (const dx of [0.15, 0.6]) {
    lingkaran(cx + dx * jari, cy - jari * 0.2, jari * 0.2, "#fff");
    lingkaran(cx + dx * jari + jari * 0.06, cy - jari * 0.2, jari * 0.1, "#111");
  }

  const skor = Math.floor(waktu * 10);
  tulis(`Level ${level()}   Skor ${skor}   Rekor ${rekor}`, W - S * 0.04, H * 0.08, S * 0.045, "right");
  if (status === "siap") tulis("Angkat hidung untuk mulai", W / 2, H * 0.45, S * 0.07);
  if (status === "kalah") {
    tulis("Nabrak", W / 2, H * 0.4, S * 0.1);
    tulis("Angkat hidung untuk main lagi", W / 2, H * 0.52, S * 0.05);
  }
}

export function prosesGame(hasil, muka, now) {
  const dt = Math.min(0.05, (now - sebelumnya) / 1000); // dibatasi kalau sempat nge-lag
  sebelumnya = now;

  // cubit = jempol & telunjuk nempel; lompat hanya saat baru nyubit
  const rasio = Math.min(...hasil.landmarks.map(lm => jarak(lm[4], lm[8]) / jarak(lm[0], lm[9])), 9);
  const baru = rasio < (cubit ? 0.5 : 0.3);
  if (baru && !cubit) lompat();
  cubit = baru;

  const hidung = bacaHidung(muka, dt);

  if (status === "main") perbarui(dt, now);
  gambar();

  // titik penanda tangan
  for (const lm of hasil.landmarks)
    for (const n of [4, 8]) lingkaran((1 - lm[n].x) * layar.width, lm[n].y * layar.height, 8, cubit ? "#E5321F" : "#BDE6F2");

  if (hidung) lingkaran(hidung.x, hidung.y, 14, siapAngkat ? "#BDE6F2" : "#E5321F");

  info.textContent = hidung ? (siapAngkat ? "" : "Lompat") : "Mukamu belum kelihatan";
}
