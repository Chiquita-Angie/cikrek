// Efek reaksi ala panggilan video: dipicu gerakan tangan atau tombol.
// Digambar di kanvas, jadi ikut masuk ke foto.
import { layar, ctx, jarak } from "./kanvas.js";

const LAMA = 3500;
const TAU = 2 * Math.PI;
let aktif = []; // { nama, mulai }

// angka acak yang tetap untuk tiap nomor, supaya partikel tidak loncat-loncat
const acak = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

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

/* ---------- animasi (t berjalan 0 sampai 1) ---------- */
const WARNA = ["#E5321F", "#FF9EBF", "#f7b32b", "#3f9ddb", "#57b86b", "#9b6bd6"];

const EFEK = {
  hati(t, W, H) {
    for (let i = 0; i < 26; i++) {
      const u = t * 1.5 - acak(i) * 0.5;
      if (u < 0 || u > 1) continue;
      hati(ctx, W * acak(i + 1) + Math.sin(u * 9 + i) * H * 0.03, H * (1.1 - u * 1.3), H * (0.025 + acak(i + 2) * 0.05), i % 3 ? "#E5321F" : "#ff6f9f", true);
    }
  },
  jempol: (t, W, H) => cap(t, W, H, false),
  jempolBawah: (t, W, H) => cap(t, W, H, true),
  balon(t, W, H) {
    for (let i = 0; i < 14; i++) {
      const u = t * 1.4 - acak(i) * 0.4;
      if (u < 0) continue;
      balon(ctx, W * (0.05 + acak(i + 3) * 0.9) + Math.sin(u * 6 + i) * H * 0.02, H * (1.25 - u * 1.7), H * (0.06 + acak(i + 4) * 0.04), WARNA[i % WARNA.length]);
    }
  },
  hujan(t, W, H) {
    ctx.fillStyle = "rgba(20,30,55,.35)";
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 6; i++) awan(ctx, W * (i / 5), H * (0.04 + acak(i) * 0.05), H * 0.13, "#8792a8");
    ctx.strokeStyle = "rgba(190,220,255,.85)";
    ctx.lineWidth = H * 0.004;
    ctx.beginPath();
    for (let i = 0; i < 140; i++) {
      const x = W * acak(i), y = H * ((acak(i + 200) + t * 5) % 1);
      ctx.moveTo(x, y);
      ctx.lineTo(x - H * 0.012, y + H * 0.05);
    }
    ctx.stroke();
  },
  confetti(t, W, H) {
    for (let i = 0; i < 160; i++) {
      const y = H * (t * (1.3 + acak(i)) - acak(i + 50) * 0.6);
      if (y < 0) continue;
      ctx.save();
      ctx.translate(W * acak(i + 100) + Math.sin(t * 12 + i) * H * 0.02, y);
      ctx.rotate(t * 14 + i);
      ctx.fillStyle = WARNA[i % WARNA.length];
      ctx.fillRect(-H * 0.008, -H * 0.004, H * 0.016, H * 0.008 * Math.abs(Math.cos(t * 20 + i)) + 1);
      ctx.restore();
    }
  },
  laser(t, W, H) {
    ctx.fillStyle = "rgba(10,5,30,.45)";
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineWidth = H * 0.006;
    for (let i = 0; i < 14; i++) {
      const x = i % 2 ? W : 0, a = Math.sin(t * 9 + i * 1.7) * 0.7 + 0.15;
      ctx.strokeStyle = `hsl(${(i * 47 + t * 500) % 360} 100% 60%)`;
      ctx.beginPath();
      ctx.moveTo(x, H * 0.1);
      ctx.lineTo(x + (i % 2 ? -1 : 1) * Math.cos(a) * W * 1.5, H * 0.1 + Math.sin(a) * W * 1.5);
      ctx.stroke();
    }
    ctx.restore();
  },
  kembangApi(t, W, H) {
    ctx.fillStyle = "rgba(10,10,35,.45)";
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) {
      const u = (t - i * 0.08) / 0.32;
      if (u < 0 || u > 1) continue;
      ctx.save();
      ctx.globalAlpha *= 1 - u * u;
      pecahan(ctx, W * (0.1 + acak(i) * 0.8), H * (0.1 + acak(i + 7) * 0.45), H * 0.22 * Math.sqrt(u), WARNA[i % WARNA.length], 22, 0.55);
      ctx.restore();
    }
  }
};

// lencana jempol yang muncul membesar di atas
function cap(t, W, H, bawah) {
  const skala = Math.min(1, t * 6) * (1 + Math.sin(Math.min(1, t * 3) * Math.PI) * 0.25);
  const x = W * 0.78, y = H * (bawah ? 0.3 + t * 0.08 : 0.34 - t * 0.08), r = H * 0.14 * skala;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.35)";
  ctx.shadowBlur = r * 0.4;
  ctx.shadowOffsetY = r * 0.15;
  ctx.fillStyle = kilap(ctx, x, y, r * 1.35, "#FFF1D0");
  ctx.beginPath();
  ctx.arc(x, y, r * 1.35, 0, TAU);
  ctx.fill();
  ctx.restore();
  jempol(ctx, x, y, r * 0.85, bawah ? "#5b4f6e" : "#E5321F", bawah);
}

export const REAKSI = [
  { id: "hati", nama: "Hati", ikon: (c, r) => hati(c, 0, 0, r, "currentColor") },
  { id: "jempol", nama: "Jempol", ikon: (c, r) => jempol(c, 0, 0, r, c.fillStyle, false) },
  { id: "jempolBawah", nama: "Jempol bawah", ikon: (c, r) => jempol(c, 0, 0, r, c.fillStyle, true) },
  { id: "balon", nama: "Balon", ikon: (c, r) => balon(c, 0, -r * 0.4, r * 0.7, c.fillStyle) },
  { id: "hujan", nama: "Hujan", ikon: (c, r) => { awan(c, 0, -r * 0.2, r * 0.8, c.fillStyle); for (const x of [-0.5, 0, 0.5]) c.fillRect(x * r, r * 0.5, r * 0.14, r * 0.45); } },
  { id: "confetti", nama: "Confetti", ikon: (c, r) => corong(c, 0, 0, r * 0.9, c.fillStyle) },
  { id: "laser", nama: "Laser", ikon: (c, r) => pecahan(c, 0, 0, r, c.fillStyle, 14, 0.12) },
  { id: "kembangApi", nama: "Kembang api", ikon: (c, r) => { pecahan(c, -r * 0.3, -r * 0.3, r * 0.65, c.fillStyle, 8, 0.4); pecahan(c, r * 0.45, r * 0.45, r * 0.5, c.fillStyle, 8, 0.4); } }
];

export function picu(nama) {
  if (aktif.some(a => a.nama === nama)) return;
  aktif.push({ nama, mulai: performance.now() });
}

export function gambarReaksi(now) {
  aktif = aktif.filter(a => now - a.mulai < LAMA);
  for (const { nama, mulai } of aktif) {
    const t = Math.max(0, now - mulai) / LAMA;
    ctx.save();
    ctx.globalAlpha = Math.min(1, t * 9 + 0.05, (1 - t) * 5); // muncul dan hilang perlahan
    EFEK[nama](t, layar.width, layar.height);
    ctx.restore();
  }
}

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
  if (g && !sudah && now - sejak > 700) { picu(g); sudah = true; }
}
