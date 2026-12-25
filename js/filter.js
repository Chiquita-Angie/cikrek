// Menggambar kotak berfilter (grid 3x3 atau satu filter)
import { layar, ctx, app } from "./kanvas.js";
import { FILTER, pakaiFilter } from "./efek.js";

// mode kotak: angka >= 0 = satu filter, -1 = grid warna, -2 = grid bentuk
export const GRID_WARNA = -1, GRID_BENTUK = -2;
// urutan petak di grid, "Asli" di tengah seperti Photo Booth
export const URUTAN = {
  [GRID_WARNA]: [1, 2, 3, 4, 0, 5, 6, 7, 8],
  [GRID_BENTUK]: [9, 10, 11, 12, 0, 13, 14, 15, 16]
};
export const namaMode = m => m === GRID_WARNA ? "Semua warna" : m === GRID_BENTUK ? "Semua bentuk" : FILTER[m];
// urutan ganti filter lewat peace atau spasi
export const PUTARAN = [GRID_WARNA, 1, 2, 3, 4, 5, 6, 7, 8, GRID_BENTUK, 9, 10, 11, 12, 13, 14, 15, 16, 0];

// nama filter di dasar petak, tidak ikut ke foto
function namaPetak(teks, x, y, w, h) {
  const ukuran = Math.min(h * 0.14, w * 0.11, layar.height * 0.032);
  if (app.motret || ukuran < 9) return;
  ctx.font = `700 ${ukuran}px "Bricolage Grotesque", system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.lineWidth = ukuran / 4;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(35,26,51,.85)";
  ctx.strokeText(teks, x + w / 2, y + h - ukuran * 0.6);
  ctx.fillStyle = "#fff";
  ctx.fillText(teks, x + w / 2, y + h - ukuran * 0.6);
}

export function gambarKotak(k, m, garis = "#FFF7E3") {
  const { x, y, w, h } = k;
  const grid = m < 0;

  if (grid) {
    URUTAN[m].forEach((n, i) => {
      const px = x + (i % 3) * w / 3, py = y + Math.floor(i / 3) * h / 3;
      pakaiFilter(ctx, n, px, py, w / 3, h / 3);
      namaPetak(FILTER[n], px, py, w / 3, h / 3);
    });
  } else {
    pakaiFilter(ctx, m, x, y, w, h);
  }

  if (grid) {
    ctx.strokeStyle = "rgba(255,247,227,.8)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const n of [1, 2]) {
      ctx.moveTo(x + n * w / 3, y); ctx.lineTo(x + n * w / 3, y + h);
      ctx.moveTo(x, y + n * h / 3); ctx.lineTo(x + w, y + n * h / 3);
    }
    ctx.stroke();
  }
  ctx.lineWidth = 5;
  ctx.strokeStyle = garis;
  ctx.strokeRect(x, y, w, h);
}
