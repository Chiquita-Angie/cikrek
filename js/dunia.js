// Latar game: pasar jajanan yang waktunya berganti tiap level.
// Tiap lapisan digambar sekali ke kanvas, lalu tinggal digeser. Satuan 1 = tinggi layar.
const PI2 = 2 * Math.PI;
export const TEMA = [
  { nama: "Sore di pasar", langit: ["#ff9fa6", "#ffc9a8", "#fff0d2"], bola: ["#fff6d8", 0.72, 0.42, 0.085], awan: "rgba(255,255,255,.5)", jauh: "#e8899f", dekat: "#c9668a", gedung: "#a84f7c", jendela: "#ffd98a", malam: 0.25, jalan: ["#f7c6a8", "#e7a58c", "#fbe0c8"], daun: "#8c4a78" },
  { nama: "Pasar malam", langit: ["#171233", "#35265f", "#7c4a8f"], bola: ["#fdf3cf", 0.76, 0.2, 0.06], awan: "rgba(160,130,210,.18)", jauh: "#3f2f6b", dekat: "#2f2356", gedung: "#231a45", jendela: "#ffcf6b", malam: 1, jalan: ["#6b4f8e", "#513a74", "#8a6cb0"], daun: "#1d1638", bintang: true },
  { nama: "Subuh", langit: ["#6d86cf", "#e9aecb", "#ffe2c4"], bola: ["#fff1c9", 0.6, 0.62, 0.1], awan: "rgba(255,236,240,.55)", jauh: "#a58bc4", dekat: "#8069ac", gedung: "#6a5698", jendela: "#ffe0a0", malam: 0.5, jalan: ["#d9b3cf", "#b98fb8", "#eed3e4"], daun: "#574487" },
  { nama: "Siang bolong", langit: ["#4fb9ea", "#a5e1f4", "#fbf6df"], bola: ["#fffbe0", 0.82, 0.16, 0.07], awan: "rgba(255,255,255,.9)", jauh: "#8ed0a8", dekat: "#5fb58c", gedung: "#3f9a86", jendela: "#dff6ee", malam: 0, jalan: ["#ffe0a8", "#efc07c", "#fff0cf"], daun: "#2f8070" }
];
const L = 3.2; // panjang satu potong latar

const simpanan = new Map();
let skala = 0;
function kanvas(kunci, S, tinggi, gambar, kabut) {
  if (S !== skala) { simpanan.clear(); skala = S; }
  let k = simpanan.get(kunci);
  if (!k) {
    k = document.createElement("canvas");
    k.width = Math.round(L * S); k.height = Math.round(tinggi * S);
    const c = k.getContext("2d");
    for (const isi of [gambar].flat()) for (const geser of [-L, 0, L]) { c.setTransform(k.width / L, 0, 0, S, geser * k.width / L, k.height); isi(c); } // y=0 di dasar
    if (kabut) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-atop"; c.fillStyle = kabut; c.fillRect(0, 0, k.width, k.height); } // latar dibuat pudar supaya rintangan menonjol
    simpanan.set(kunci, k);
  }
  return k;
}
const kotak = (c, x, y, w, h, r, warna) => { c.fillStyle = warna; c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); c.fill(); };
const bulat = (c, x, y, r, warna) => { c.fillStyle = warna; c.beginPath(); c.arc(x, y, r, 0, PI2); c.fill(); };

function bukit(t) {
  return c => {
    for (const [warna, y, a, b, f] of [[t.jauh, -0.3, 0.07, 0.035, 0], [t.dekat, -0.17, 0.05, 0.03, 1.6]]) {
      c.fillStyle = warna; c.beginPath(); c.moveTo(0, 0);
      for (let x = 0; x <= L + 0.001; x += 0.04) c.lineTo(x, y - a * Math.sin(x / L * PI2 * 2 + f) - b * Math.sin(x / L * PI2 * 5 + f * 3));
      c.lineTo(L, 0); c.fill();
    }
    for (let i = 0; i < 11; i++) { // pohon bulat di lereng
      const x = (i * 0.293 + (i * 7 % 5) * 0.03) % L, s = 0.035 + (i * 3 % 4) * 0.009, y = -0.17 - 0.05 * Math.sin(x / L * PI2 * 2 + 1.6);
      c.fillStyle = t.dekat; c.fillRect(x - 0.004, y - 0.03, 0.008, 0.05); bulat(c, x, y - 0.02 - s, s, t.dekat); bulat(c, x + s * 0.6, y - 0.01 - s * 0.5, s * 0.7, t.dekat);
    }
  };
}

const WARUNG = [["CIKI", "#e5321f", "#fff4ea"], ["ES TEH", "#2f9fb8", "#f2fdff"], ["SATE", "#f0a02c", "#fff8e8"], ["BOBA", "#c75a9c", "#fff0f8"]];
function pasar(t) {
  const gelap = 1 - t.malam * 0.38;
  return [c => {
    for (let i = 0; i < 9; i++) { // gedung
      const x = i * L / 9, w = 0.2 + (i * 5 % 3) * 0.05, h = 0.34 + (i * 7 % 5) * 0.052;
      kotak(c, x, -h, w, h, [0.02, 0.02, 0, 0], t.gedung);
      for (let a = 0; a < 3; a++) for (let b = 0; b < Math.floor(h / 0.075) - 1; b++) if ((i * 3 + a * 5 + b * 7) % 4) {
        c.globalAlpha = 0.25 + t.malam * 0.6; kotak(c, x + 0.03 + a * (w - 0.075) / 2, -h + 0.035 + b * 0.07, 0.022, 0.032, 0.005, t.jendela); c.globalAlpha = 1;
      }
    }
  }, c => {
    WARUNG.forEach(([nama, warna, putih], i) => {
      const x = 0.14 + i * L / 4, w = 0.5;
      if (t.malam > 0.2) { // cahaya lampu warung
        const g = c.createRadialGradient(x + w / 2, -0.17, 0.02, x + w / 2, -0.17, 0.42);
        g.addColorStop(0, `rgba(255,205,120,${0.55 * t.malam})`); g.addColorStop(1, "rgba(255,205,120,0)");
        c.fillStyle = g; c.fillRect(x - 0.2, -0.6, w + 0.4, 0.6);
      }
      kotak(c, x + 0.03, -0.27, w - 0.06, 0.2, 0.01, t.malam > 0.4 ? "#ffd794" : "#ffe9c9");
      for (let r = 0; r < 2; r++) for (let n = 0; n < 6; n++) kotak(c, x + 0.07 + n * 0.064, -0.215 + r * 0.055 - (n + i) % 3 * 0.006, 0.03, 0.034 + (n + i) % 3 * 0.006, 0.007, ["#e5321f", "#ffb23e", "#4db6ac", "#ff8fb5", "#7a5cc0"][(n + r * 2 + i) % 5]);
      kotak(c, x + 0.03, -0.29, 0.016, 0.29, 0.004, "#7a4a3a"); kotak(c, x + w - 0.046, -0.29, 0.016, 0.29, 0.004, "#7a4a3a");
      kotak(c, x, -0.115, w, 0.115, [0.012, 0.012, 0, 0], warna); kotak(c, x - 0.012, -0.125, w + 0.024, 0.024, 0.01, putih);
      c.fillStyle = putih; c.font = '800 0.058px "Bricolage Grotesque", system-ui, sans-serif'; c.textAlign = "center"; c.fillText(nama, x + w / 2, -0.036);
      const n = 7, l = (w + 0.08) / n; // tenda bergaris
      for (let k = 0; k < n; k++) {
        c.fillStyle = k % 2 ? putih : warna; c.beginPath();
        const a = x - 0.04 + k * l, atasA = x + 0.03 + k * (w - 0.06) / n, atasB = x + 0.03 + (k + 1) * (w - 0.06) / n;
        c.moveTo(atasA, -0.385); c.lineTo(atasB, -0.385); c.lineTo(a + l, -0.285); c.arc(a + l / 2, -0.285, l / 2, 0, Math.PI); c.closePath(); c.fill();
      }
      if (t.malam) { c.fillStyle = `rgba(30,18,66,${(1 - gelap) * 0.55})`; c.fillRect(x - 0.045, -0.39, w + 0.09, 0.15); }
      const d = x + L / 4; // tali lampu ke warung sebelah
      c.strokeStyle = t.daun; c.lineWidth = 0.005; c.beginPath(); c.moveTo(x + w - 0.03, -0.4); c.quadraticCurveTo((x + w + d) / 2, -0.31, d + 0.03, -0.4); c.stroke();
      for (let k = 1; k < 5; k++) {
        const u = k / 5, px = x + w - 0.03 + (d - x - w + 0.06) * u, py = -0.4 + 0.18 * u * (1 - u);
        if (t.malam > 0.2) { c.globalAlpha = 0.35 * t.malam; bulat(c, px, py + 0.012, 0.032, "#ffd27a"); c.globalAlpha = 1; }
        bulat(c, px, py + 0.012, 0.011, ["#ffd27a", "#ff8fb5", "#8fe0d0", "#fff"][k % 4]);
      }
      const p = x + w + 0.15; // tanaman pot
      kotak(c, p - 0.035, -0.06, 0.07, 0.06, [0.004, 0.004, 0.014, 0.014], "#d9775a");
      for (const [a, b, r] of [[-0.03, -0.085, 0.032], [0.03, -0.09, 0.034], [0, -0.12, 0.038]]) bulat(c, p + a, b, r, t.daun);
    });
  }];
}

function jalan(t, tinggi) {
  return c => {
    c.fillStyle = t.jalan[0]; c.fillRect(0, -tinggi, L, tinggi);
    c.fillStyle = t.jalan[1]; c.fillRect(0, -tinggi + 0.022, L, 0.012);
    c.fillStyle = t.jalan[2]; c.fillRect(0, -tinggi, L, 0.022);
    c.globalAlpha = 0.4;
    for (let b = 0; b < tinggi / 0.05; b++) for (let i = 0; i < 16; i++) kotak(c, i * 0.2 + b % 2 * 0.1 + 0.008, -tinggi + 0.046 + b * 0.05, 0.184, 0.038, 0.012, (i * 7 + b * 5) % 6 === 0 ? t.jalan[1] : (i + b * 3) % 5 === 0 ? t.jalan[2] : t.jalan[0]);
    c.globalAlpha = 1;
  };
}

// ctx sudah berskala: (0,0) di garis tanah sisi kiri, y ke bawah. lebar/atas/bawah = bidang yang terlihat
export function gambarDunia(ctx, i, x, waktu, lebar, atas, bawah, S) {
  const t = TEMA[i], g = ctx.createLinearGradient(0, -atas, 0, 0);
  t.langit.forEach((w, n) => g.addColorStop(n / 2, w));
  ctx.fillStyle = g; ctx.fillRect(0, -atas, lebar, atas + 0.01);
  if (t.bintang) for (let n = 0; n < 40; n++) {
    ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(waktu * 1.3 + n * 2.4)); bulat(ctx, (n * 0.6180339) % 1 * lebar, -atas * (0.35 + (n * 0.7548776) % 1 * 0.64), 0.0018 + n % 3 * 0.0011, "#fff");
  }
  ctx.globalAlpha = 1;
  const [w, bx, by, br] = t.bola, cx = bx * lebar, cy = -atas * (1 - by);
  const h = ctx.createRadialGradient(cx, cy, br * 0.8, cx, cy, br * 4); h.addColorStop(0, w + "88"); h.addColorStop(1, w + "00");
  ctx.fillStyle = h; ctx.fillRect(cx - br * 4, cy - br * 4, br * 8, br * 8); bulat(ctx, cx, cy, br, w);
  for (let n = 0; n < 5; n++) { // awan
    const p = lebar + 0.6, ax = ((n * 0.47 - x * 0.05 - waktu * 0.006) % p + p) % p - 0.3, ay = -atas * (0.62 + (n * 0.37 % 1) * 0.3), s = 0.75 + n % 3 * 0.25;
    ctx.fillStyle = t.awan; ctx.beginPath();
    for (const [a, b, r] of [[-0.08, 0, 0.035], [-0.03, -0.022, 0.048], [0.035, -0.012, 0.042], [0.085, 0.003, 0.03]]) { ctx.moveTo(ax + (a + r) * s, ay + b * s); ctx.arc(ax + a * s, ay + b * s, r * s, 0, PI2); }
    ctx.fill();
  }
  const lapis = (nama, laju, tinggi, dasar, isi, kabut) => {
    const k = kanvas(nama + i, S, tinggi, isi, kabut);
    for (let px = -((x * laju) % L); px < lebar; px += L) ctx.drawImage(k, px, dasar - tinggi, L + 1 / S, tinggi);
  };
  lapis("bukit", 0.15, 0.55, 0, bukit(t));
  lapis("pasar", 0.45, 0.68, 0, pasar(t), t.langit[1] + (t.malam === 1 ? "70" : "66"));
  lapis("jalan" + bawah.toFixed(3), 1, bawah, bawah, jalan(t, bawah));
}
