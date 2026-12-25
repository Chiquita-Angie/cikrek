// Pelari: badan Chubby dengan muka pemain sendiri (kalau kamera melihatnya)
import { bersih } from "./kanvas.js";

const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
const BAGIAN = ["hair", "legL", "legR", "body", "armL", "armR", "head"], bagian = {};
const PERBESAR = 1.5; // piksel per satuan gambar Chubby

// pecah gambar Chubby jadi potongan supaya bisa digerakkan di kanvas
async function potong(svg, nama, buang = []) {
  const s = svg.cloneNode(true);
  for (const n of s.querySelectorAll("[data-p]")) {
    const p = n.dataset.p;
    if (p === nama || p === "rig" || n.closest(`[data-p="${nama}"]`) || n.querySelector(`[data-p="${nama}"]`)) continue;
    n.remove();
  }
  if (nama === "bangs") for (const n of [...s.querySelector('[data-p="head"]').children]) if (!["bangs", "bow"].includes(n.dataset.p) && !n.querySelector('[data-p="bow"]')) n.remove();
  for (const b of buang) s.querySelector(b)?.remove();
  s.setAttribute("xmlns", "http://www.w3.org/2000/svg"); s.setAttribute("width", 240 * PERBESAR); s.setAttribute("height", 282 * PERBESAR);
  const g = new Image(); g.src = "data:image/svg+xml," + encodeURIComponent(new XMLSerializer().serializeToString(s));
  await g.decode();
  const k = document.createElement("canvas"); k.width = 240 * PERBESAR; k.height = 282 * PERBESAR;
  k.getContext("2d").drawImage(g, 0, 0, k.width, k.height);
  return k;
}
export async function siapkanPelari() {
  const teks = await (await fetch("assets/chubby.svg")).text(), kotak = document.createElement("div");
  kotak.className = "chubby"; kotak.style.cssText = "position:fixed;left:-999px;width:240px;visibility:hidden"; kotak.innerHTML = teks; document.body.append(kotak);
  const versi = mood => { // buang ekspresi yang sedang tidak dipakai
    kotak.dataset.mood = mood;
    const asli = [...kotak.querySelectorAll("svg *")], s = kotak.querySelector("svg").cloneNode(true), salinan = [...s.querySelectorAll("*")];
    asli.forEach((n, i) => { if (getComputedStyle(n).display === "none" && !n.closest("defs")) salinan[i].remove(); });
    return s;
  };
  const biasa = versi(""), pusing = versi("dizzy");
  try {
    for (const n of BAGIAN) bagian[n] = await potong(biasa, n);
    bagian.bangs = await potong(biasa, "bangs");
    bagian.pusing = await potong(pusing, "head");
  } finally { kotak.remove(); }
}

/* ---------- muka pemain ---------- */
const muka = document.createElement("canvas"); muka.width = 280; muka.height = 340;
const mc = muka.getContext("2d");
let mukaPada = -1e9;
const titik = (lm, i) => ({ x: (1 - lm[i].x) * bersih.width, y: lm[i].y * bersih.height });

export function ambilMuka(lm, now) {
  const a = titik(lm, 10), b = titik(lm, 152), tinggi = Math.hypot(b.x - a.x, b.y - a.y);
  if (tinggi < 30) return;
  const s = 300 / tinggi, miring = Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2;
  mc.setTransform(1, 0, 0, 1, 0, 0); mc.clearRect(0, 0, 280, 340);
  mc.save(); mc.translate(140, 170); mc.rotate(-miring); mc.scale(s, s); mc.translate(-(a.x + b.x) / 2, -(a.y + b.y) / 2);
  mc.beginPath(); OVAL.forEach((n, i) => { const p = titik(lm, n); mc[i ? "lineTo" : "moveTo"](p.x, p.y); }); mc.closePath(); mc.clip();
  mc.drawImage(bersih, 0, 0); mc.restore();
  mukaPada = now;
}
export const adaMuka = now => now - mukaPada < 1200;

// foto kotak di sekitar muka, untuk kartu hasil
export function fotoMuka(lm) {
  const k = document.createElement("canvas"); k.width = k.height = 420;
  const c = k.getContext("2d");
  c.fillStyle = "#5d4d73"; c.fillRect(0, 0, 420, 420);
  let x = bersih.width / 2, y = bersih.height / 2, s = Math.min(bersih.width, bersih.height);
  if (lm) { const a = titik(lm, 10), b = titik(lm, 152); s = Math.min(s, Math.hypot(b.x - a.x, b.y - a.y) * 2.1); x = (a.x + b.x) / 2; y = (a.y + b.y) / 2 - s * 0.04; }
  x = Math.max(s / 2, Math.min(bersih.width - s / 2, x)); y = Math.max(s / 2, Math.min(bersih.height - s / 2, y));
  c.drawImage(bersih, x - s / 2, y - s / 2, s, s, 0, 0, 420, 420);
  return k;
}

// gambar pelari; (0,0) = telapak kaki, tinggi badan = t
export function gambarPelari(ctx, t, { langkah, udara, runduk, pusing, gepeng, condong, senang }, now) {
  if (!bagian.pusing) return;
  ctx.imageSmoothingQuality = "high";
  const s = t / 270, r = Math.sin(langkah), q = Math.cos(langkah);
  ctx.save();
  ctx.scale(s * (1 + gepeng * 0.7 + runduk * 0.16), s * (1 - gepeng - runduk * 0.4));
  ctx.rotate(condong);
  ctx.translate(-121, -276 - (udara || runduk > 0.5 ? 0 : Math.abs(q) * 9));
  const bagianPutar = (n, sudut, x, y) => { ctx.save(); ctx.translate(x, y); ctx.rotate(sudut); ctx.drawImage(bagian[n], -x, -y, 240, 282); ctx.restore(); };
  const kepala = (udara ? -0.06 : 0) + r * 0.035;
  bagianPutar("hair", kepala * 1.5 - 0.03 + q * 0.03, 122, 120);
  bagianPutar("legL", udara ? 0.55 : r * 0.62, 105, 228); bagianPutar("legR", udara ? -0.7 : -r * 0.62, 138, 228);
  bagianPutar("body", 0, 121, 200);
  const naik = senang || udara;
  bagianPutar("armL", naik ? 2 + q * 0.12 : 0.35 - r * 0.7, 86, 182); bagianPutar("armR", naik ? -2 - q * 0.12 : -0.35 - r * 0.7, 156, 182);
  ctx.translate(122, 158); ctx.rotate(kepala); ctx.scale(1.12, 1.12); ctx.translate(-122, -158);
  if (adaMuka(now)) {
    ctx.save(); ctx.shadowColor = "rgba(20,10,40,.45)"; ctx.shadowBlur = 8; ctx.drawImage(muka, 122 - 63, 113 - 76, 126, 153); ctx.restore();
    ctx.save(); ctx.translate(0, -17); ctx.drawImage(bagian.bangs, 0, 0, 240, 282); ctx.restore();
  } else ctx.drawImage(pusing ? bagian.pusing : bagian.head, 0, 0, 240, 282);
  ctx.restore();
}
