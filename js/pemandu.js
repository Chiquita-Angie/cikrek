// Chubby: mengarahkan pengguna sesuai mode dan keadaan saat ini
import { info, app } from "./kanvas.js";

const chubby = document.querySelector(".chubby");
const ucapan = document.getElementById("ucapan");
const menunggu = document.getElementById("menunggu");

const PETUNJUK = {
  booth: ["Pilih aksesori, lalu tekan Jepret.", "Tahan telapak terbuka buat foto tanpa nyentuh layar.", "Acungin jempol atau bikin hati dua tangan, lihat efeknya.", "Ramean juga bisa, sampai tiga muka."],
  filter: ["Bentangkan jempol dan telunjuk buat bikin kotak.", "Diam sebentar, nanti kotaknya kekunci.", "Klik salah satu petak buat pilih filternya.", "Telapak terbuka buat hapus kotak terakhir."],
  game: ["Angkat hidung dikit buat lompat.", "Turunin lagi kepalamu sebelum lompat berikutnya.", "Capek dongak? Cubit atau spasi juga bisa."]
};

let urutan = 0, ganti = 0, tabLama = "", senangSampai = 0;

export const senang = () => { senangSampai = performance.now() + 2500; };
// mainkan satu gerakan singkat lalu kembali diam
function gerak(nama, lama) {
  chubby.classList.remove(nama);
  void chubby.offsetWidth; // ulang dari awal
  chubby.classList.add(nama);
  setTimeout(() => chubby.classList.remove(nama), lama);
}
setInterval(() => gerak("kedip", 180), 3200);
setInterval(() => gerak("dadah", 1600), 7000);
chubby.addEventListener("click", () => { urutan++; ganti = performance.now() + 5000; chubby.blur(); gerak("dadah", 1600); });

function pikirkan() {
  const now = performance.now();
  if (app.tab !== tabLama) { tabLama = app.tab; urutan = 0; ganti = now + 5000; }
  if (now > ganti) { urutan++; ganti = now + 5000; }

  const daftar = PETUNJUK[app.tab];
  let teks = info.textContent || daftar[urutan % daftar.length];
  if (!menunggu.hidden) teks = menunggu.querySelector("strong").textContent === "Kamera belum bisa nyala"
    ? "Yah, kameranya belum bisa. Baca pesan di layar ya." : "Tunggu sebentar, aku siapin dulu.";
  else if (app.motret) teks = "Siap-siap… senyum!";
  else if (now < senangSampai) teks = "Cakep! Klik fotonya di bawah buat simpan.";

  if (ucapan.textContent !== teks) { ucapan.textContent = teks; gerak("lompat", 500); }
  chubby.dataset.mood = app.motret || now < senangSampai ? "happy" : "";
}

fetch("assets/chubby.svg")
  .then(r => r.ok ? r.text() : "")
  .then(svg => { chubby.innerHTML = svg; })
  .catch(() => {}); // tanpa gambar pun petunjuknya tetap jalan
setInterval(pikirkan, 200);
