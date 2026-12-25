// Mode Lensa: bingkai tangan, kunci kotak, pilih filter
import { layar, ctx, info, jarak, app, buatPenghalus } from "./kanvas.js";
import { URUTAN, GRID_WARNA, GRID_BENTUK, PUTARAN, namaMode, gambarKotak } from "./filter.js";

const saring = buatPenghalus();
let mode = GRID_WARNA, dari = GRID_WARNA; // dari = grid terakhir, tempat kembali
let kotak = null;          // posisi bingkai (dihaluskan)
let peaceSejak = 0, sudahGanti = false;
let jumlahTangan = 0, duaTerakhir = 0, adaTerakhir = 0;

let daftar = [];          // kotak-kotak yang sudah dikunci
let tunggu = false;       // habis ngunci: tunggu tangan turun dulu
let patokan = null, diamSejak = 0, telapakSejak = 0, sudahHapus = false;

function resetAktif() {
  kotak = patokan = null;
  jumlahTangan = 0;
  saring.reset();
}
function kunci() {
  if (!kotak || kotak.w <= 40 || kotak.h <= 40) return;
  daftar.push({ ...kotak, mode });
  if (daftar.length > 4) daftar.shift();
  resetAktif();
  tunggu = true;
}
addEventListener("keydown", e => {
  if (e.repeat || app.tab !== "filter") return;
  if (e.code === "KeyK") kunci();
  if (e.code === "Backspace") { e.preventDefault(); daftar.pop(); }
});

// cari kotak & petak di posisi (px, py); kotak paling atas didahulukan
function petakDi(px, py) {
  const semua = kotak ? [...daftar, kotak] : daftar;
  for (let i = semua.length - 1; i >= 0; i--) {
    const k = semua[i];
    if (k.w <= 40 || k.h <= 40 || px < k.x || py < k.y || px >= k.x + k.w || py >= k.y + k.h) continue;
    return { k, i: Math.floor((px - k.x) / k.w * 3) + 3 * Math.floor((py - k.y) / k.h * 3) };
  }
}
function pencet({ k, i }) {
  const aktif = k === kotak;
  const sekarang = aktif ? mode : k.mode;
  if (sekarang < 0) dari = sekarang;
  const baru = sekarang < 0 ? URUTAN[sekarang][i] : dari;
  if (aktif) mode = baru; else k.mode = baru;
}
layar.addEventListener("pointerdown", e => {
  if (app.tab !== "filter") return;
  const r = layar.getBoundingClientRect();
  const kena = petakDi((e.clientX - r.left) * layar.width / r.width, (e.clientY - r.top) * layar.height / r.height);
  if (kena) pencet(kena);
});
let tunjukKunci = "", tunjukSejak = 0, sudahPencet = false;

const gantiMode = () => mode = PUTARAN[(PUTARAN.indexOf(mode) + 1) % PUTARAN.length];

// tombol pilihan halaman: warna atau bentuk
const tombolHalaman = [...document.querySelectorAll("[data-halaman]")];
for (const t of tombolHalaman) t.addEventListener("click", () => {
  t.blur();
  mode = dari = t.dataset.halaman === "bentuk" ? GRID_BENTUK : GRID_WARNA;
  for (const k of daftar) k.mode = mode;
  for (const x of tombolHalaman) x.setAttribute("aria-pressed", x === t);
});
addEventListener("keydown", e => { if (e.code === "Space" && app.tab === "filter") { e.preventDefault(); gantiMode(); } });


export function prosesBingkai(hasil, now) {
  const titik = [];
  let peace = false, kursor = null;

  hasil.landmarks.forEach((lm, i) => {
    const g = hasil.gestures[i][0];
    if (g.categoryName === "Victory" && g.score > 0.6) { peace = true; return; }
    // satu jari nunjuk (jempol dilipat) di atas kotak terkunci = kursor, bukan bingkai
    const tip = { x: (1 - lm[8].x) * layar.width, y: lm[8].y * layar.height };
    if (g.categoryName === "Pointing_Up" && jarak(lm[4], lm[5]) / jarak(lm[0], lm[9]) < 0.5) {
      const kena = petakDi(tip.x, tip.y);
      if (kena && kena.k !== kotak) { kursor = { ...tip, ...kena }; return; }
    }

    for (const n of [4, 8]) { // ujung jempol & telunjuk
      titik.push({
        x: Math.min(layar.width, Math.max(0, (1 - lm[n].x) * layar.width)),
        y: Math.min(layar.height, Math.max(0, lm[n].y * layar.height))
      });
    }
  });

  // telapak terbuka menghapus kotak terakhir (sekali per angkat)
  const telapak = hasil.gestures.some(g => g[0].categoryName === "Open_Palm" && g[0].score > 0.6);
  if (telapak) {
    telapakSejak ||= now;
    if (!sudahHapus && daftar.length && now - telapakSejak > 700) { daftar.pop(); sudahHapus = true; }
  } else { telapakSejak = 0; sudahHapus = false; }

  if (peace) {
    peaceSejak ||= now;
    if (!sudahGanti && now - peaceSejak > 500) { gantiMode(); sudahGanti = true; }
  } else { peaceSejak = 0; sudahGanti = false; }

  // kalau satu tangan sempat hilang sebentar, tahan kotaknya dulu biar gak loncat
  const n = titik.length / 2;
  if (n === 2) duaTerakhir = now;
  const tahan = n < 2 && jumlahTangan === 2 && now - duaTerakhir < 350;

  if (n) adaTerakhir = now;
  if (tunggu && !n && now - adaTerakhir > 350) tunggu = false;

  if (tunggu || telapak) {
    resetAktif();
  } else if (n && !tahan) {
    jumlahTangan = n;
    const xs = titik.map(p => p.x), ys = titik.map(p => p.y);
    const kiri = saring("kiri", Math.min(...xs), now), atas = saring("atas", Math.min(...ys), now);
    const kanan = saring("kanan", Math.max(...xs), now), bawah = saring("bawah", Math.max(...ys), now);
    kotak = { x: kiri, y: atas, w: kanan - kiri, h: bawah - atas };
  } else if (!n && !peace && now - adaTerakhir > 350) {
    resetAktif();
  }

  daftar.forEach(k => gambarKotak(k, k.mode, "#ffcb3d"));

  if (n && kotak && kotak.w > 120 && kotak.h > 120) {
    const bergerak = !patokan || Object.keys(kotak).some(k => Math.abs(kotak[k] - patokan[k]) > 30);
    if (bergerak) { patokan = { ...kotak }; diamSejak = now; }
    else if (now - diamSejak > 1500) kunci();
  } else patokan = null;

  if (kotak && kotak.w > 40 && kotak.h > 40) gambarKotak(kotak, mode);

  if (kursor) {
    const id = daftar.indexOf(kursor.k) + ":" + (kursor.k.mode < 0 ? kursor.i : "penuh");
    if (id !== tunjukKunci) { tunjukKunci = id; tunjukSejak = now; sudahPencet = false; }
    const maju = Math.min(1, (now - tunjukSejak) / 800);
    ctx.strokeStyle = "#E5321F";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(kursor.x, kursor.y, 24, -Math.PI / 2, -Math.PI / 2 + maju * 2 * Math.PI);
    ctx.stroke();
    if (maju === 1 && !sudahPencet) {
      pencet(kursor);
      sudahPencet = true;
      // setelah berubah, angkat jari dulu sebelum bisa mencet lagi
      tunjukKunci = daftar.indexOf(kursor.k) + ":" + (kursor.k.mode < 0 ? kursor.i : "penuh");
    }
  } else tunjukKunci = "";

  ctx.fillStyle = "#BDE6F2";
  if (!app.motret) for (const p of titik) { ctx.beginPath(); ctx.arc(p.x, p.y, 8, 0, 7); ctx.fill(); }

  const hitung = patokan && now - diamSejak > 400 ? " · tahan, mengunci…" : "";
  const jumlah = daftar.length ? " · " + daftar.length + " kotak terkunci" : "";
  const status = tunggu ? "Terkunci. Turunkan tangan dulu" : "Filter: " + namaMode(mode) + hitung;
  info.textContent = (hasil.landmarks.length ? status : "Tanganmu belum kelihatan") + jumlah;
}
