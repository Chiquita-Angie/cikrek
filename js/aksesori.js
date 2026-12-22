// Aksesori muka. Semua digambar dalam satuan "jarak antar mata":
// titik (0,0) ada di tengah kedua mata, y positif ke arah dagu.
const TINTA = "#1c1a17";

function bulat(c, x, y, rx, ry, isi) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
  c.fillStyle = isi;
  c.fill();
}

function kacamataBulat(c) {
  c.strokeStyle = TINTA;
  c.lineWidth = 0.055;
  for (const x of [-0.52, 0.52]) {
    c.beginPath();
    c.arc(x, 0.03, 0.4, 0, 2 * Math.PI);
    c.fillStyle = "rgba(255,255,255,.12)";
    c.fill();
    c.stroke();
  }
  c.beginPath();
  c.moveTo(-0.14, -0.05); c.quadraticCurveTo(0, -0.16, 0.14, -0.05);
  c.moveTo(-0.92, -0.02); c.lineTo(-1.18, -0.1);
  c.moveTo(0.92, -0.02); c.lineTo(1.18, -0.1);
  c.stroke();
}

function kacamataHitam(c) {
  c.fillStyle = TINTA;
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(s * 0.1, -0.22);
    c.lineTo(s * 1.0, -0.26);
    c.quadraticCurveTo(s * 0.98, 0.34, s * 0.55, 0.34);
    c.quadraticCurveTo(s * 0.14, 0.32, s * 0.1, -0.22);
    c.fill();
    c.strokeStyle = "rgba(255,255,255,.35)";
    c.lineWidth = 0.05;
    c.beginPath();
    c.moveTo(s * 0.62 - 0.12, -0.14); c.lineTo(s * 0.62 - 0.24, 0.1);
    c.stroke();
  }
  c.fillRect(-1.2, -0.27, 2.4, 0.07);
}

function kumis(c, m) {
  c.translate(0, m.kumis);
  c.fillStyle = "#2b1d14";
  c.beginPath();
  c.moveTo(0, -0.08);
  for (const s of [1, -1]) {
    c.moveTo(0, -0.08);
    c.bezierCurveTo(s * 0.3, -0.24, s * 0.45, 0.14, s * 0.78, -0.1);
    c.bezierCurveTo(s * 0.68, 0.24, s * 0.26, 0.24, 0, 0.06);
  }
  c.fill();
}

function kucing(c, m) {
  for (const s of [-1, 1]) {
    for (const [warna, k] of [[TINTA, 1], ["#e8a0a8", 0.55]]) {
      c.fillStyle = warna;
      c.beginPath();
      const x = s * 0.85, y = m.dahi + 0.05;
      c.moveTo(x - 0.42 * k, y);
      c.quadraticCurveTo(x + s * 0.1, y - 1.05 * k, x + s * 0.3 * k, y - 0.82 * k);
      c.lineTo(x + 0.42 * k, y + 0.06);
      c.fill();
    }
  }
  bulat(c, 0, m.hidung, 0.14, 0.09, TINTA);
  c.strokeStyle = "rgba(255,255,255,.9)";
  c.lineWidth = 0.028;
  c.beginPath();
  for (const s of [-1, 1])
    for (const d of [-0.16, 0, 0.16]) {
      c.moveTo(s * 0.38, m.kumis + d * 0.4);
      c.quadraticCurveTo(s * 0.9, m.kumis + d * 0.7 - 0.06, s * 1.35, m.kumis + d);
    }
  c.stroke();
}

function mahkotaBunga(c, m) {
  const warna = ["#f4f1ea", "#e2574c", "#f2b33d", "#f4f1ea", "#e2574c", "#f2b33d", "#f4f1ea"];
  warna.forEach((w, i) => {
    const t = i / (warna.length - 1) * 2 - 1;
    const x = t * 1.15, y = m.dahi + t * t * 0.55;
    bulat(c, x + 0.2, y + 0.06, 0.16, 0.08, "#4d7c46");
    for (let p = 0; p < 5; p++) {
      const a = p / 5 * 2 * Math.PI + i;
      bulat(c, x + Math.cos(a) * 0.13, y + Math.sin(a) * 0.13, 0.11, 0.11, w);
    }
    bulat(c, x, y, 0.08, 0.08, "#7a4a12");
  });
}

export const AKSESORI = [
  { nama: "Polos" },
  { nama: "Kacamata bulat", gambar: kacamataBulat },
  { nama: "Kacamata hitam", gambar: kacamataHitam },
  { nama: "Kumis", gambar: kumis },
  { nama: "Kucing", gambar: kucing },
  { nama: "Mahkota bunga", gambar: mahkotaBunga }
];
