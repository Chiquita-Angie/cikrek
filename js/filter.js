// Daftar filter dan cara menggambar kotak berfilter
import { ctx, bersih } from "./kanvas.js";

const olah = document.createElement("canvas");   // tempat ngolah filter
const octx = olah.getContext("2d", { willReadFrequently: true });

// filter dihitung per piksel supaya jalan juga di Safari
const terang = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b;
const warna = (c1, c2) => (r, g, b) => { const t = terang(r, g, b) / 255; return c1.map((v, i) => v + (c2[i] - v) * t); };
const panas = (r, g, b) => { const t = terang(r, g, b) / 255; return [t * 510, (t - 0.35) * 510, t < 0.5 ? 255 - t * 510 : (t - 0.75) * 1020]; };

export const FILTER = [
  { nama: "Asli" },
  { nama: "Hitam putih", f: (r, g, b) => { const l = terang(r, g, b); return [l, l, l]; } },
  { nama: "Negatif", f: (r, g, b) => [255 - r, 255 - g, 255 - b] },
  { nama: "Thermal", f: panas },
  { nama: "Sepia", f: (r, g, b) => [r * .39 + g * .77 + b * .19, r * .35 + g * .69 + b * .17, r * .27 + g * .53 + b * .13] },
  { nama: "Pop pink", f: warna([60, 0, 90], [255, 190, 220]) },
  { nama: "Matrix", f: warna([0, 10, 0], [120, 255, 140]) },
  { nama: "Poster", f: (r, g, b) => [r, g, b].map(v => Math.round(v / 85) * 85) },
  { nama: "Pixel", pixel: true }
];
export const MODE = ["Grid warna-warni", ...FILTER.slice(1).map(x => x.nama), "Asli"];

function pakaiFilter(filter, x, y, w, h) {
  if (w < 2 || h < 2) return;
  const lebar = filter.pixel ? Math.max(2, Math.round(w / 18)) : Math.max(2, Math.round(Math.min(w, 360)));
  olah.width = lebar;
  olah.height = Math.max(2, Math.round(lebar * h / w));
  octx.drawImage(bersih, x, y, w, h, 0, 0, olah.width, olah.height);
  if (filter.f) {
    const img = octx.getImageData(0, 0, olah.width, olah.height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const [r, g, b] = filter.f(d[i], d[i + 1], d[i + 2]);
      d[i] = r; d[i + 1] = g; d[i + 2] = b;
    }
    octx.putImageData(img, 0, 0);
  }
  ctx.imageSmoothingEnabled = !filter.pixel;
  ctx.drawImage(olah, x, y, w, h);
  ctx.imageSmoothingEnabled = true;
}

export function gambarKotak(k, m, garis = "#fff") {
  const { x, y, w, h } = k;
  const grid = m === 0;

  if (grid) {
    FILTER.forEach((filter, i) => pakaiFilter(filter, x + (i % 3) * w / 3, y + Math.floor(i / 3) * h / 3, w / 3, h / 3));
  } else {
    pakaiFilter(FILTER[m % FILTER.length], x, y, w, h);
  }

  ctx.strokeStyle = "rgba(255,255,255,.7)";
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
