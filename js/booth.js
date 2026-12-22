// Mode photobooth: tempel aksesori di muka
import { layar, ctx, info, app, buatPenghalus } from "./kanvas.js";
import { AKSESORI } from "./aksesori.js";

let pilihan = 1;
let posisi = []; // posisi tiap muka
const penghalus = [];
const BETA = { x: 0.01, y: 0.01, unit: 0.01, sudut: 3, hidung: 1, kumis: 1, dahi: 1 };

const daftar = document.getElementById("aksesori");
AKSESORI.forEach((a, i) => {
  const tombol = document.createElement("button");
  tombol.textContent = a.nama;
  tombol.setAttribute("aria-pressed", i === pilihan);
  tombol.addEventListener("click", () => {
    pilihan = i;
    tombol.blur();
    [...daftar.children].forEach((t, n) => t.setAttribute("aria-pressed", n === i));
  });
  daftar.append(tombol);
});

// ukur posisi aksesori dari titik-titik muka
function ukur(lm) {
  const p = i => ({ x: (1 - lm[i].x) * layar.width, y: lm[i].y * layar.height });
  const a = p(263), b = p(33); // sudut luar kedua mata (sudah dicermin)
  const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
  const sudut = Math.atan2(b.y - a.y, b.x - a.x);
  // kedalaman (z) ikut dihitung, supaya aksesori tidak mengecil saat kepala menoleh
  const unit = Math.hypot(b.x - a.x, b.y - a.y, (lm[33].z - lm[263].z) * layar.width) / 1.4;
  // jarak titik ke garis mata, searah dagu
  const turun = i => (-(p(i).x - x) * Math.sin(sudut) + (p(i).y - y) * Math.cos(sudut)) / unit;
  return { x, y, sudut, unit, hidung: turun(4), kumis: (turun(164) + turun(0)) / 2, dahi: turun(10) };
}

export function prosesBooth(wajah, now) {
  posisi = wajah.map((lm, i) => {
    const baru = ukur(lm), lama = posisi[i];
    const saring = penghalus[i] ??= buatPenghalus();
    // kalau loncat jauh berarti muka lain, mulai dari nol
    if (lama && Math.hypot(baru.x - lama.x, baru.y - lama.y) > baru.unit) saring.reset();
    for (const k in baru) baru[k] = saring(k, baru[k], now, BETA[k]);
    return baru;
  });

  const { gambar } = AKSESORI[pilihan];
  if (gambar) for (const m of posisi) {
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(m.sudut);
    ctx.scale(m.unit, m.unit);
    gambar(ctx, m);
    ctx.restore();
  }

  if (app.tab === "booth") info.textContent = posisi.length ? "" : "Mukamu belum kelihatan";
}
