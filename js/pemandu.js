// Chubby: mengarahkan pengguna sesuai mode dan keadaan saat ini
import { info, app } from "./kanvas.js";
import { hidupkan, sapa, sorak } from "./chubby.js";

const chubby = document.querySelector(".chubby");
const ucapan = document.getElementById("ucapan");
const menunggu = document.getElementById("menunggu");

const PETUNJUK = {
  booth: ["Pilih aksesori, lalu tekan Jepret.", "Tahan telapak terbuka buat foto tanpa nyentuh layar.", "Acungin jempol atau bikin hati dua tangan, lihat efeknya.", "Ramean juga bisa, sampai tiga muka."],
  filter: ["Bentangkan jempol dan telunjuk buat bikin kotak.", "Diam sebentar, nanti kotaknya kekunci.", "Klik salah satu petak buat pilih filternya.", "Telapak terbuka buat hapus kotak terakhir."],
  game: ["Dongak buat lompat, nunduk buat lewat bawah lampion.", "Buka mulut, cikinya kesedot sendiri!", "Kumpulin 25 ciki buat Mode Kriuk.", "Capek? Pakai panah atas dan bawah juga bisa."]
};

let urutan = 0, ganti = 0, tabLama = "", senangSampai = 0;

export const senang = () => { senangSampai = performance.now() + 2500; sorak(2.5); pikirkan(); };
// celetukan Chubby saat disentuh, mengalahkan petunjuk sebentar
export const rayakan = teks => { sorak(3); dispatchEvent(new CustomEvent("chubby-bilang", { detail: teks })); };
let celetuk = "", celetukSampai = 0;
addEventListener("chubby-bilang", e => { celetuk = e.detail; celetukSampai = performance.now() + 2200; pikirkan(); });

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

  const nyeletuk = now < celetukSampai && !app.motret && now >= senangSampai; // soal foto selalu didahulukan
  if (nyeletuk) teks = celetuk;
  if (ucapan.textContent !== teks) {
    ucapan.textContent = teks;
    ucapan.classList.remove("muncul");
    void ucapan.offsetWidth; // ulang animasi
    ucapan.classList.add("muncul");
    if (!nyeletuk) sapa();
  }
}

fetch("assets/chubby.svg")
  .then(r => r.ok ? r.text() : "")
  .then(svg => { chubby.innerHTML = svg; hidupkan(); })
  .catch(() => {}); // tanpa gambar pun petunjuknya tetap jalan
setInterval(pikirkan, 200);
