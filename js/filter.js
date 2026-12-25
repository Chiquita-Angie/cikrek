// Daftar filter dan cara menggambar kotak berfilter
import { layar, ctx, bersih, app } from "./kanvas.js";

const olah = document.createElement("canvas");   // tempat ngolah filter
const octx = olah.getContext("2d", { willReadFrequently: true });

// filter dihitung per piksel supaya jalan juga di Safari
const terang = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b;
const jepit = v => v < 0 ? 0 : v > 255 ? 255 : v;

// ubah warna tiap piksel
const titik = fn => (d, w, h) => {
  for (let i = 0; i < d.length; i += 4) {
    const [r, g, b] = fn(d[i], d[i + 1], d[i + 2], (i / 4) % w, Math.floor(i / 4 / w), w, h);
    d[i] = r; d[i + 1] = g; d[i + 2] = b;
  }
};

// seberapa kuat garis tepi di tiap piksel
function tepi(d, w, h) {
  const l = new Float32Array(w * h), t = new Float32Array(w * h);
  for (let i = 0; i < l.length; i++) l[i] = terang(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      t[i] = Math.abs(l[i + 1] - l[i - 1]) + Math.abs(l[i + w] - l[i - w]);
    }
  return t;
}

function komik(d, w, h) {
  const t = tepi(d, w, h);
  for (let i = 0; i < t.length; i++)
    for (let c = 0; c < 3; c++) d[i * 4 + c] = t[i] > 48 ? 20 : jepit(Math.round(d[i * 4 + c] / 64) * 70 + 12);
}

function pensil(d, w, h) {
  const t = tepi(d, w, h);
  for (let i = 0; i < t.length; i++) {
    const garis = Math.min(1, t[i] / 60);
    for (let c = 0; c < 3; c++) {
      const kertas = 225 + d[i * 4 + c] * 0.12;
      d[i * 4 + c] = kertas + (d[i * 4 + c] * 0.6 - kertas) * garis;
    }
  }
}

const panas = titik((r, g, b) => { const t = terang(r, g, b) / 255; return [t * 510, (t - 0.35) * 510, t < 0.5 ? 255 - t * 510 : (t - 0.75) * 1020]; });
const POP = [[[60, 0, 110], [255, 210, 60]], [[0, 70, 90], [255, 120, 170]], [[110, 0, 40], [90, 230, 210]], [[20, 40, 130], [255, 160, 60]]];

export const FILTER = [
  { nama: "Asli" },
  { nama: "Sepia", f: titik((r, g, b) => [r * .39 + g * .77 + b * .19, r * .35 + g * .69 + b * .17, r * .27 + g * .53 + b * .13]) },
  { nama: "Hitam putih", f: titik((r, g, b) => { const l = (terang(r, g, b) - 128) * 1.25 + 128; return [l, l, l]; }) },
  { nama: "Glow", f: titik((r, g, b) => [r, g, b].map(v => 255 - (255 - v) * (255 - v) / 300)) },
  { nama: "Komik", f: komik },
  { nama: "Pensil warna", f: pensil },
  { nama: "Thermal", f: panas },
  { nama: "X-ray", f: titik((r, g, b) => { const l = 255 - terang(r, g, b); return [l * .75, l * .95, l * 1.1]; }) },
  { nama: "Pop art", f: titik((r, g, b, x, y, w, h) => {
    const [gelap, muda] = POP[(x * 2 >= w) + 2 * (y * 2 >= h)];
    const t = Math.round(terang(r, g, b) / 255 * 3) / 3;
    return gelap.map((v, i) => v + (muda[i] - v) * t);
  }) }
];
export const MODE = ["Semua filter", ...FILTER.slice(1).map(x => x.nama), "Asli"];
// urutan petak di grid, "Asli" di tengah seperti Photo Booth
export const URUTAN = [1, 2, 3, 4, 0, 5, 6, 7, 8];

function pakaiFilter(filter, x, y, w, h) {
  if (w < 2 || h < 2) return;
  const lebar = Math.max(2, Math.round(Math.min(w, 256)));
  olah.width = lebar;
  olah.height = Math.max(2, Math.round(lebar * h / w));
  octx.drawImage(bersih, x, y, w, h, 0, 0, olah.width, olah.height);
  if (filter.f) {
    const img = octx.getImageData(0, 0, olah.width, olah.height);
    filter.f(img.data, olah.width, olah.height);
    octx.putImageData(img, 0, 0);
  }
  ctx.drawImage(olah, x, y, w, h);
}

// nama filter di dasar petak, tidak ikut ke foto
function namaPetak(teks, x, y, w, h) {
  const ukuran = Math.min(h * 0.14, w * 0.11, layar.height * 0.032);
  if (app.motret || ukuran < 9) return;
  ctx.font = `700 ${ukuran}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.lineWidth = ukuran / 4;
  ctx.strokeStyle = "rgba(35,26,51,.85)";
  ctx.strokeText(teks, x + w / 2, y + h - ukuran * 0.6);
  ctx.fillStyle = "#fff";
  ctx.fillText(teks, x + w / 2, y + h - ukuran * 0.6);
}

export function gambarKotak(k, m, garis = "#FFF7E3") {
  const { x, y, w, h } = k;
  const grid = m === 0;

  if (grid) {
    URUTAN.forEach((n, i) => {
      const px = x + (i % 3) * w / 3, py = y + Math.floor(i / 3) * h / 3;
      pakaiFilter(FILTER[n], px, py, w / 3, h / 3);
      namaPetak(FILTER[n].nama, px, py, w / 3, h / 3);
    });
  } else {
    pakaiFilter(FILTER[m % FILTER.length], x, y, w, h);
  }

  ctx.strokeStyle = "rgba(255,247,227,.8)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const n of [1, 2]) {
    ctx.moveTo(x + n * w / 3, y); ctx.lineTo(x + n * w / 3, y + h);
    ctx.moveTo(x, y + n * h / 3); ctx.lineTo(x + w, y + n * h / 3);
  }
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.strokeStyle = garis;
  ctx.strokeRect(x, y, w, h);
}
