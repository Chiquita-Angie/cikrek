// Efek reaksi ala FaceTime: berlapis, sebagian lewat di belakang orang, ruangan ikut meredup.
// Digambar di kanvas, jadi ikut masuk ke foto.
import { layar, ctx, jarak } from "./kanvas.js";

const LAMA = 4200;
const TAU = 2 * Math.PI;
let aktif = []; // { nama, mulai, asal }

// angka acak yang tetap untuk tiap nomor, supaya partikel tidak loncat-loncat
const acak = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const jepit = v => v < 0 ? 0 : v > 1 ? 1 : v;

/* ---------- bentuk dasar (ukuran r, berpusat di x,y) ---------- */
// gradasi supaya bendanya terlihat bulat dan mengkilap
function kilap(c, x, y, r, warna) {
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.05, x, y, r * 1.25);
  g.addColorStop(0, "#fff");
  g.addColorStop(0.3, warna);
  g.addColorStop(1, warna);
  return g;
}

function hati(c, x, y, r, warna, mengkilap) {
  c.fillStyle = mengkilap ? kilap(c, x, y, r, warna) : warna;
  c.beginPath();
  c.moveTo(x, y + r * 0.9);
  c.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.75, y - r * 1.15, x, y - r * 0.4);
  c.bezierCurveTo(x + r * 0.75, y - r * 1.15, x + r * 1.5, y - r * 0.1, x, y + r * 0.9);
  c.fill();
}

// bentuk jempol digambar pada bidang 24 x 24
const JEMPOL = new Path2D("M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z");

function jempol(c, x, y, r, warna, bawah) {
  c.save();
  c.translate(x, y);
  c.scale(r / 11, (bawah ? -r : r) / 11);
  c.translate(-12, -11);
  c.fillStyle = warna;
  c.fill(JEMPOL);
  c.restore();
}

function balon(c, x, y, r, warna) {
  c.strokeStyle = warna;
  c.lineWidth = Math.max(1, r * 0.08);
  c.beginPath();
  c.moveTo(x, y + r);
  c.quadraticCurveTo(x - r * 0.5, y + r * 1.7, x + r * 0.1, y + r * 2.5);
  c.stroke();
  c.fillStyle = r > 20 ? kilap(c, x, y, r, warna) : warna;
  c.beginPath();
  c.ellipse(x, y, r * 0.82, r, 0, 0, TAU);
  c.fill();
  c.fillStyle = "rgba(255,255,255,.45)";
  c.beginPath();
  c.ellipse(x - r * 0.3, y - r * 0.4, r * 0.16, r * 0.28, 0.5, 0, TAU);
  c.fill();
}

function awan(c, x, y, r, warna) {
  c.fillStyle = warna;
  c.beginPath();
  for (const [dx, dy, k] of [[-0.6, 0.1, 0.45], [0, -0.2, 0.65], [0.65, 0.1, 0.45], [0, 0.2, 0.5]]) {
    c.moveTo(x + (dx + k) * r, y + dy * r);
    c.arc(x + dx * r, y + dy * r, k * r, 0, TAU);
  }
  c.fill();
}

function pecahan(c, x, y, r, warna, jumlah = 12, dalam = 0.35) {
  c.strokeStyle = warna;
  c.lineWidth = Math.max(1, r * 0.1);
  c.lineCap = "round";
  c.beginPath();
  for (let i = 0; i < jumlah; i++) {
    const a = i / jumlah * TAU;
    c.moveTo(x + Math.cos(a) * r * dalam, y + Math.sin(a) * r * dalam);
    c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  c.stroke();
}

function corong(c, x, y, r, warna) {
  c.fillStyle = warna;
  c.beginPath();
  c.moveTo(x - r, y + r); c.lineTo(x - r * 0.4, y - r * 0.3); c.lineTo(x + r * 0.3, y + r * 0.4);
  c.fill();
  for (let i = 0; i < 7; i++) {
    c.beginPath();
    c.arc(x + acak(i) * r * 1.2 - r * 0.2, y - acak(i + 9) * r * 1.2 + r * 0.2, r * 0.11, 0, TAU);
    c.fill();
  }
}

/* ---------- gambar benda 3D, dibuat sekali lalu dipakai berulang ---------- */
const simpanan = {};
function sprite(kunci, lebar, tinggi, gambar) {
  if (simpanan[kunci]) return simpanan[kunci];
  const c = document.createElement("canvas");
  c.width = lebar; c.height = tinggi;
  gambar(c.getContext("2d"));
  // versi buram untuk benda yang jauh atau terlalu dekat: dikecilkan dan dibesarkan bertahap
  const ubahUkuran = (sumber, w, h) => {
    const k = document.createElement("canvas");
    k.width = Math.max(1, Math.round(w)); k.height = Math.max(1, Math.round(h));
    k.getContext("2d").drawImage(sumber, 0, 0, k.width, k.height);
    return k;
  };
  let buram = c;
  for (const bagi of [2, 4, 7]) buram = ubahUkuran(buram, lebar / bagi, tinggi / bagi);
  for (const bagi of [4, 2, 1]) buram = ubahUkuran(buram, lebar / bagi, tinggi / bagi);
  return simpanan[kunci] = { tajam: c, buram };
}

// gradasi melingkar: [posisi, warna]
function pendar(c, x, y, r, warna) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  warna.forEach(([p, w]) => g.addColorStop(p, w));
  return g;
}
const isi = (c, gaya, x, y, w, h) => { c.fillStyle = gaya; c.fillRect(x, y, w, h); };

// beri volume pada bentuk: terang di kiri atas, gelap di tepi, pantulan tipis di bawah, kilap
function volume(c, path, [muda, warna, tua], w, h) {
  c.save();
  const g = c.createRadialGradient(w * 0.36, h * 0.28, w * 0.02, w * 0.5, h * 0.45, w * 0.62);
  g.addColorStop(0, muda); g.addColorStop(0.45, warna); g.addColorStop(1, tua);
  c.fillStyle = g;
  c.fill(path);
  c.clip(path);
  isi(c, pendar(c, w * 0.68, h * 0.74, w * 0.3, [[0, "rgba(255,255,255,.35)"], [1, "rgba(255,255,255,0)"]]), 0, 0, w, h);
  c.translate(w * 0.34, h * 0.25);
  c.rotate(-0.6);
  c.scale(1, 1.8);
  isi(c, pendar(c, 0, 0, w * 0.11, [[0, "rgba(255,255,255,.95)"], [0.5, "rgba(255,255,255,.45)"], [1, "rgba(255,255,255,0)"]]), -w, -w, w * 2, w * 2);
  c.restore();
}

const WARNA_BALON = [
  ["#ffb3b8", "#f0303f", "#8e0716"], ["#ffe6a3", "#ffb11f", "#a85c00"], ["#b9e2ff", "#2d8cf0", "#0b3f8a"],
  ["#c6f5c9", "#34c759", "#11662a"], ["#e6c9ff", "#a455e8", "#511a86"], ["#ffd0e4", "#ff5fa2", "#a3134f"]
];

const spriteBalon = i => sprite("balon" + i, 300, 520, c => {
  c.strokeStyle = "rgba(255,255,255,.75)";
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(150, 345); c.bezierCurveTo(115, 395, 185, 440, 145, 515);
  c.stroke();
  const p = new Path2D("M150 8C232 8 290 70 290 150c0 92-86 168-140 186C96 318 10 242 10 150 10 70 68 8 150 8Z");
  volume(c, p, WARNA_BALON[i], 300, 340);
  c.fillStyle = WARNA_BALON[i][2];
  c.beginPath(); c.moveTo(150, 328); c.lineTo(134, 354); c.lineTo(166, 354); c.fill();
});

const spriteHati = () => sprite("hati", 320, 300, c => {
  const p = new Path2D("M160 288C60 222 8 164 8 98 8 46 46 12 92 12c32 0 56 18 68 42 12-24 36-42 68-42 46 0 84 34 84 86 0 66-52 124-152 190Z");
  volume(c, p, ["#ff9aa5", "#f5203a", "#82001a"], 320, 300);
});

const spriteAwan = i => sprite("awan" + i, 600, 320, c => {
  for (let n = 0; n < 46; n++) {
    const a = acak(n + i * 60), b = acak(n + 17 + i * 60);
    const x = 100 + a * 400, y = 110 + b * 90 - Math.sin(a * Math.PI) * 40, r = 55 + acak(n + 5) * 50;
    const terang = Math.round(150 - b * 90);
    isi(c, pendar(c, x, y, r, [[0, `rgba(${terang},${terang + 6},${terang + 24},.95)`], [0.6, `rgba(${terang - 20},${terang - 14},${terang + 8},.7)`], [1, "rgba(60,66,90,0)"]]), x - r, y - r, r * 2, r * 2);
  }
});

const spriteCahaya = warna => sprite("cahaya" + warna, 80, 80, c =>
  isi(c, pendar(c, 40, 40, 40, [[0, "#fff"], [0.18, warna], [1, "rgba(0,0,0,0)"]]), 0, 0, 80, 80));

// gambar sprite berpusat di (x,y) dengan lebar tertentu
function tempel(s, x, y, lebar, buram, putar = 0) {
  const gbr = buram ? s.buram : s.tajam, tinggi = lebar * gbr.height / gbr.width;
  ctx.save();
  ctx.translate(x, y);
  if (putar) ctx.rotate(putar);
  ctx.drawImage(gbr, -lebar / 2, -tinggi / 2, lebar, tinggi);
  ctx.restore();
}

function redupkan(W, H, warna, kuat) {
  ctx.save();
  ctx.globalAlpha *= kuat;
  isi(ctx, warna, 0, 0, W, H);
  ctx.restore();
}

/* ---------- animasi: tiap efek punya lapisan belakang dan depan (t dari 0 sampai 1) ---------- */
const WARNA = ["#ff3b30", "#ff9500", "#ffd60a", "#34c759", "#32ade6", "#af52de", "#ff2d92"];

// benda yang melayang naik dengan kedalaman: z kecil = jauh (di belakang), z besar = dekat kamera
function naik(t, W, H, depan, jumlah, gambar) {
  for (let i = 0; i < jumlah; i++) {
    const z = i < jumlah * 0.7 ? 0.35 + acak(i + 30) * 0.65 : 1.05 + acak(i + 30) * 0.9;
    if ((z > 1.05) !== depan) continue;
    const u = (t - acak(i) * 0.3) / 0.7;
    if (u < 0) continue;
    const goyang = Math.sin(u * 5 + i * 2) * H * 0.025 * z;
    gambar(i, z, W * ((i * 0.618 + acak(i + 3) * 0.12) % 1) + goyang, H * 1.25 - u * H * (1.2 + z * 0.55), Math.sin(u * 4 + i) * 0.14);
  }
}
const buramkah = z => z < 0.55 || z > 1.65;

const balonan = depan => (t, W, H) => naik(t, W, H, depan, 22, (i, z, x, y, miring) =>
  tempel(spriteBalon(i % WARNA_BALON.length), x, y, H * 0.19 * z, buramkah(z), miring));

const hatian = depan => (t, W, H, asal) => naik(t, W, H, depan, 26, (i, z, x, y, miring) => {
  // menyebar keluar dari tangan
  const u = jepit((t - acak(i) * 0.3) * 2.2), lepas = 1 - (1 - u) * (1 - u);
  const awalX = asal.x * W, awalY = asal.y * H;
  tempel(spriteHati(), awalX + (x - awalX) * lepas, awalY + (y - H * 0.35 - awalY) * lepas, H * 0.12 * z * lepas, buramkah(z), miring * 2);
});

function confetti(depan) {
  return (t, W, H) => {
    for (let i = depan ? 0 : 1; i < 420; i += 1) {
      if ((i % 4 === 0) !== depan) continue;
      const z = depan ? 1 + acak(i + 8) * 0.9 : 0.4 + acak(i + 8) * 0.6;
      const u = t * (0.85 + acak(i) * 0.8) * (0.6 + z * 0.4) - acak(i + 50) * 0.35;
      if (u < 0 || u > 1.3) continue;
      const balik = Math.cos(t * (16 + acak(i + 2) * 14) + i);
      const w = H * 0.018 * z, h = H * 0.011 * z * Math.abs(balik) + 1;
      ctx.save();
      ctx.translate(W * acak(i + 100) + Math.sin(t * 9 + i) * H * 0.04, H * (u * 1.15 - 0.08));
      ctx.rotate(t * 7 * (acak(i + 4) - 0.5) * 3 + i);
      ctx.fillStyle = WARNA[i % WARNA.length];
      ctx.fillRect(-w / 2, -h / 2, w, h);
      // sisi yang menghadap cahaya lebih terang, sisi belakang lebih gelap
      ctx.fillStyle = balik > 0 ? `rgba(255,255,255,${balik * 0.5})` : `rgba(0,0,0,${-balik * 0.35})`;
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.restore();
    }
  };
}

function hujanTetes(t, H, W, jumlah, panjang, tebal, alfa, benih) {
  ctx.strokeStyle = `rgba(200,220,255,${alfa})`;
  ctx.lineWidth = H * tebal;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = 0; i < jumlah; i++) {
    const y = ((acak(i + benih) + t * (5 + acak(i) * 2)) % 1.2 - 0.1) * H, x = acak(i + benih + 300) * W * 1.15 - y * 0.12;
    ctx.moveTo(x, y);
    ctx.lineTo(x - H * panjang * 0.12, y + H * panjang);
  }
  ctx.stroke();
}
const kilatPetir = t => Math.max(0, 1 - Math.abs(t - 0.34) * 30) + Math.max(0, 1 - Math.abs(t - 0.66) * 22) * 0.7;

function kembang(t, W, H) {
  ctx.globalCompositeOperation = "lighter";
  for (let n = 0; n < 7; n++) {
    const u = (t - n * 0.11) / 0.42;
    if (u < 0 || u > 1) continue;
    const cx = W * (0.12 + ((n * 0.618) % 1) * 0.76), cy = H * (0.14 + acak(n + 7) * 0.34);
    const warna = WARNA[(n * 3) % WARNA.length], sebar = H * (0.26 + acak(n) * 0.14);
    // langit ikut terang saat meledak
    ctx.save();
    ctx.globalAlpha *= (1 - u) * 0.45;
    isi(ctx, pendar(ctx, cx, cy, sebar * 2.2, [[0, warna], [1, "rgba(0,0,0,0)"]]), 0, 0, W, H);
    ctx.restore();
    const s = spriteCahaya(warna);
    for (let i = 0; i < 90; i++) {
      const a = acak(i + n * 91) * TAU, v = 0.35 + Math.sqrt(acak(i + n * 33)) * 0.65;
      for (let ekor = 0; ekor < 4; ekor++) {
        const k = Math.max(0, u - ekor * 0.035), jauh = (1 - Math.pow(1 - k, 3)) * sebar * v;
        ctx.save();
        ctx.globalAlpha *= (1 - u * u) * (1 - ekor * 0.24) * (u > 0.6 && (i + Math.floor(u * 40)) % 3 === 0 ? 0.3 : 1);
        tempel(s, cx + Math.cos(a) * jauh, cy + Math.sin(a) * jauh + k * k * H * 0.12, H * 0.022 * (1 - ekor * 0.18), false);
        ctx.restore();
      }
    }
  }
}

function sinar(t, W, H) {
  redupkan(W, H, "#05020f", 0.72);
  ctx.globalCompositeOperation = "lighter";
  const sumber = [[W * 0.04, H * 0.06], [W * 0.96, H * 0.06], [W * 0.5, -H * 0.1]];
  sumber.forEach(([x, y], n) => {
    const warna = `hsl(${(t * 420 + n * 120) % 360} 100% 60%)`;
    const arah = Math.atan2(H * 0.7 - y, W / 2 - x);
    for (let i = 0; i < 6; i++) {
      const a = arah + (i - 2.5) * (0.13 + 0.09 * Math.sin(t * 13 + n)) + Math.sin(t * 8 + n * 2) * 0.35;
      for (const [tebal, alfa, c] of [[0.05, 0.1, warna], [0.016, 0.3, warna], [0.004, 0.95, "#fff"]]) {
        ctx.save();
        ctx.globalAlpha *= alfa;
        ctx.strokeStyle = c;
        ctx.lineWidth = H * tebal;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(a) * W * 1.4, y + Math.sin(a) * W * 1.4);
        ctx.stroke();
        ctx.restore();
      }
    }
    tempel(spriteCahaya(warna), x, y, H * 0.22, false);
  });
}

// tangan Chubby mengacungkan jempol: kulit, manset pink, lengan balon krem. r = setengah tinggi
function tanganChubby(c, x, y, r, bawah) {
  c.save();
  c.translate(x, y);
  c.scale(r / 11, (bawah ? -r : r) / 11);
  c.translate(-12.5, -11.5);
  c.lineCap = "round";
  const garis = (warna, tebal, ...t) => { c.strokeStyle = warna; c.lineWidth = tebal; c.beginPath(); c.moveTo(t[0], t[1]); c.lineTo(t[2], t[3]); c.stroke(); };
  c.fillStyle = "#fff1d0";
  c.beginPath(); c.ellipse(20, 14.8, 4.6, 6.2, 0, 0, TAU); c.fill();
  garis("#ffd2bc", 5.2, 11.2, 11, 9.6, 3.8);
  garis("#ffd2bc", 10.6, 9.8, 14.8, 11.6, 14.8);
  garis("#ff8fb5", 2.6, 16.8, 10.8, 16.8, 18.8);
  for (const g of [12.4, 15, 17.6]) garis("#e9a98f", 0.75, 5.6, g, 8.8, g);
  c.restore();
}

// gelembung permen karet: tembus pandang, isi video di belakangnya sedikit diperbesar
function gelembung(x, y, r) {
  if (r < 1) return;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.18)"; ctx.shadowBlur = r * 0.35; ctx.shadowOffsetY = r * 0.1;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = "rgba(255,143,181,.3)"; ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.clip();
  const sisi = r * 2 / 1.18;
  ctx.drawImage(layar, x - sisi / 2, y - sisi / 2, sisi, sisi, x - r, y - r, r * 2, r * 2);
  isi(ctx, "rgba(255,120,168,.42)", x - r, y - r, r * 2, r * 2);
  isi(ctx, pendar(ctx, x, y, r, [[0, "rgba(255,255,255,.04)"], [0.72, "rgba(255,255,255,.1)"], [1, "rgba(255,255,255,.55)"]]), x - r, y - r, r * 2, r * 2);
  ctx.restore();

  ctx.save();
  const tepi = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  tepi.addColorStop(0, "#ffd3e2"); tepi.addColorStop(0.5, "#ff8fb5"); tepi.addColorStop(1, "#e0457c");
  ctx.strokeStyle = tepi;
  ctx.lineWidth = Math.max(1, r * 0.028);
  ctx.beginPath(); ctx.arc(x, y, r * 0.985, 0, TAU); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,.75)";
  ctx.lineCap = "round";
  ctx.lineWidth = r * 0.06;
  ctx.beginPath(); ctx.arc(x, y, r * 0.84, -1.35, -0.45); ctx.stroke();
  ctx.lineWidth = r * 0.03;
  ctx.beginPath(); ctx.arc(x, y, r * 0.86, 2.05, 2.55); ctx.stroke();
  ctx.restore();
}

// gelembung pikiran: dua gelembung kecil mengalir dari tangan ke gelembung besar
function cap(t, W, H, asal, bawah) {
  const sisi = asal.x > 0.55 ? -1 : 1; // muncul ke arah tengah layar
  const ax = asal.x * W, ay = asal.y * H, R = H * 0.135;
  const tx = Math.min(W - R * 1.1, Math.max(R * 1.1, ax + sisi * H * 0.4));
  const ty = Math.min(H - R * 1.1, Math.max(R * 1.1, ay - H * 0.24)) + Math.sin(t * 14) * H * 0.008;
  const muncul = awal => { const u = jepit((t - awal) * 7); return u && 1 + (u - 1) ** 3 * 2.7 + (u - 1) ** 2 * 1.7; };

  for (const [jarakDari, besar, awal] of [[1.85, 0.2, 0], [1.3, 0.46, 0.035]])
    gelembung(tx - sisi * R * jarakDari * 0.86, ty + R * jarakDari * 0.6, R * besar * muncul(awal));

  const k = muncul(0.07);
  if (!k) return;
  gelembung(tx, ty, R * k);
  tanganChubby(ctx, tx, ty, R * k * 0.66, bawah);
}

const EFEK = {
  hati: {
    belakang(t, W, H, asal) { redupkan(W, H, "#3a0414", 0.28); hatian(false)(t, W, H, asal); },
    depan: hatian(true)
  },
  jempol: { depan: (t, W, H, asal) => cap(t, W, H, asal, false) },
  jempolBawah: { depan: (t, W, H, asal) => cap(t, W, H, asal, true) },
  balon: { belakang: balonan(false), depan: balonan(true) },
  hujan: {
    belakang(t, W, H) {
      redupkan(W, H, "#0b1430", 0.62);
      for (let i = 0; i < 7; i++) tempel(spriteAwan(i % 3), W * (i / 6) + Math.sin(t * 3 + i) * H * 0.03, H * (0.08 + acak(i) * 0.08), H * (0.75 + acak(i + 2) * 0.3), false);
      hujanTetes(t, H, W, 260, 0.045, 0.0018, 0.4, 11);
      redupkan(W, H, "#dbe6ff", kilatPetir(t) * 0.55);
    },
    depan(t, W, H) {
      hujanTetes(t, H, W, 90, 0.09, 0.004, 0.55, 77);
      redupkan(W, H, "#dbe6ff", kilatPetir(t) * 0.18);
    }
  },
  confetti: { belakang: confetti(false), depan: confetti(true) },
  laser: { belakang: sinar, depan: (t, W, H) => redupkan(W, H, `hsl(${(t * 420) % 360} 100% 55%)`, 0.1) },
  kembangApi: {
    belakang(t, W, H) { redupkan(W, H, "#04041a", 0.68); kembang(t, W, H); }
  }
};

const taruh = (c, gbr, x, y, w) => c.drawImage(gbr, x - w / 2, y - w * gbr.height / gbr.width / 2, w, w * gbr.height / gbr.width);
export const REAKSI = [
  { id: "hati", nama: "Hati", ikon: (c, r) => taruh(c, spriteHati().tajam, 0, 0, r * 2) },
  { id: "jempol", nama: "Jempol", ikon: (c, r) => tanganChubby(c, 0, 0, r, false) },
  { id: "jempolBawah", nama: "Jempol bawah", ikon: (c, r) => tanganChubby(c, 0, 0, r, true) },
  { id: "balon", nama: "Balon", ikon: (c, r) => { taruh(c, spriteBalon(2).tajam, r * 0.42, r * 0.1, r * 1.05); taruh(c, spriteBalon(0).tajam, -r * 0.4, 0, r * 1.15); } },
  { id: "hujan", nama: "Hujan", ikon: (c, r) => {
    c.strokeStyle = "#3f8fe0"; c.lineWidth = r * 0.17; c.lineCap = "round"; c.beginPath();
    for (const x of [-0.5, 0.05, 0.6]) { c.moveTo(x * r, r * 0.45); c.lineTo((x - 0.14) * r, r * 0.92); }
    c.stroke(); awan(c, 0, -r * 0.25, r * 0.95, "#8b86b3");
  } },
  { id: "confetti", nama: "Confetti", ikon: (c, r) => { for (let i = 0; i < 13; i++) { c.save(); c.translate((acak(i + 3) * 2 - 1) * r, (acak(i + 40) * 2 - 1) * r); c.rotate(i); c.fillStyle = WARNA[i % WARNA.length]; c.fillRect(-r * 0.17, -r * 0.1, r * 0.34, r * 0.2); c.restore(); } } },
  { id: "laser", nama: "Laser", ikon: (c, r) => ["#ff2d92", "#af52de", "#2d8cf0", "#22b573"].forEach((w, i) => { c.strokeStyle = w; c.lineWidth = r * 0.16; c.lineCap = "round"; c.beginPath(); c.moveTo(-r * 0.9, -r * 0.9); c.lineTo(r * (1 - i * 0.55), r * (-0.35 + i * 0.42)); c.stroke(); }) },
  { id: "kembangApi", nama: "Kembang api", ikon: (c, r) => { pecahan(c, -r * 0.25, -r * 0.25, r * 0.75, "#d92b1a", 10, 0.4); pecahan(c, r * 0.55, r * 0.55, r * 0.45, "#f0a000", 8, 0.35); } }
];

export function picu(nama, asal = { x: 0.5, y: 0.6 }) {
  if (aktif.some(a => a.nama === nama)) return;
  aktif.push({ nama, asal, mulai: null }); // waktunya dihitung sejak gambar pertama
  globalThis.dispatchEvent?.(new CustomEvent("reaksi", { detail: nama }));
}

export const butuhOrang = () => aktif.some(a => EFEK[a.nama].belakang);

function lapisan(mana, now) {
  for (const { nama, mulai, asal } of aktif) {
    const t = Math.max(0, now - mulai) / LAMA;
    if (!EFEK[nama][mana] || t >= 1) continue;
    ctx.save();
    ctx.globalAlpha = Math.min(1, t * 8 + 0.05, (1 - t) * 4); // muncul dan hilang perlahan
    EFEK[nama][mana](t, layar.width, layar.height, asal);
    ctx.restore();
  }
}

// dipanggil setelah frame kamera digambar, sebelum aksesori. `orang` = potongan orangnya, boleh null
export function reaksiBelakang(now, orang) {
  for (const a of aktif) a.mulai ??= now;
  aktif = aktif.filter(a => now - a.mulai < LAMA);
  if (!butuhOrang()) return;
  lapisan("belakang", now);
  if (orang) ctx.drawImage(orang, 0, 0, layar.width, layar.height);
}
export const reaksiDepan = now => lapisan("depan", now);

// tebak reaksi dari bentuk tangan
function bacaGestur({ landmarks, gestures }) {
  const nama = gestures.map(g => (g[0].score > 0.55 ? g[0].categoryName : ""));
  const dua = n => nama.filter(x => x === n).length === 2;
  if (landmarks.length === 2) {
    const [a, b] = landmarks;
    const telapak = jarak(a[0], a[9]);
    // hati: ujung telunjuk bertemu di atas, ujung jempol bertemu di bawah
    if (jarak(a[8], b[8]) < telapak * 0.5 && jarak(a[4], b[4]) < telapak * 0.5 && a[4].y > a[8].y + telapak * 0.3) return "hati";
  }
  if (dua("Thumb_Up")) return "kembangApi";
  if (dua("Thumb_Down")) return "hujan";
  if (dua("Victory")) return "confetti";
  if (dua("ILoveYou")) return "laser";
  if (nama.includes("Thumb_Up")) return "jempol";
  if (nama.includes("Thumb_Down")) return "jempolBawah";
  if (nama.includes("Victory")) return "balon";
  return "";
}

let calon = "", sejak = 0, sudah = false;

export function cekReaksi(hasil, now) {
  const g = bacaGestur(hasil);
  if (g !== calon) { calon = g; sejak = now; sudah = false; }
  if (g && !sudah && now - sejak > 500) {
    // efek muncul dari posisi tangan
    const t = hasil.landmarks.map(lm => lm[9]);
    picu(g, { x: 1 - t.reduce((a, p) => a + p.x, 0) / t.length, y: t.reduce((a, p) => a + p.y, 0) / t.length });
    sudah = true;
  }
}
