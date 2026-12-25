// Tombol jepret, hitung mundur, strip 4 foto, dan hasil foto
import { layar, app } from "./kanvas.js";
import { senang } from "./pemandu.js";

const tombol = document.getElementById("jepret");
const angka = document.getElementById("hitung");
const kilat = document.getElementById("kilat");
const hasil = document.getElementById("hasil");
const pilihStrip = document.getElementById("strip");
const tunda = ms => new Promise(r => setTimeout(r, ms));

function salin() {
  const c = document.createElement("canvas");
  c.width = layar.width;
  c.height = layar.height;
  c.getContext("2d").drawImage(layar, 0, 0);
  return c;
}

function susunStrip(foto) {
  const w = 720, h = Math.round(w * foto[0].height / foto[0].width), tepi = 36;
  const c = document.createElement("canvas");
  c.width = w + tepi * 2;
  c.height = tepi + foto.length * (h + tepi) + 80;
  const x = c.getContext("2d");
  const gaya = getComputedStyle(document.documentElement);
  x.fillStyle = gaya.getPropertyValue("--dinding").trim();
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = gaya.getPropertyValue("--lantai").trim();
  x.fillRect(0, c.height - 116, c.width, 116);
  foto.forEach((f, i) => {
    x.save();
    x.beginPath();
    if (x.roundRect) x.roundRect(tepi, tepi + i * (h + tepi), w, h, 22); else x.rect(tepi, tepi + i * (h + tepi), w, h);
    x.clip();
    x.drawImage(f, tepi, tepi + i * (h + tepi), w, h);
    x.restore();
  });
  x.fillStyle = "#2b2040";
  x.font = '800 46px "Bricolage Grotesque", system-ui, sans-serif';
  x.fillText("cikrek", tepi, c.height - 32);
  x.font = '600 26px "Bricolage Grotesque", system-ui, sans-serif';
  x.textAlign = "right";
  x.fillText(new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }), c.width - tepi, c.height - 34);
  // bintang ciki kecil di tengah bawah
  x.translate(c.width / 2, c.height - 44);
  const bintang = new Path2D("M0.0 -20.0L6.8 -9.3L19.0 -6.2L10.9 3.6L11.8 16.2L0.0 11.5L-11.8 16.2L-10.9 3.6L-19.0 -6.2L-6.8 -9.3Z");
  x.lineJoin = "round"; x.scale(0.8, 0.8);
  for (const [warna, tebal] of [["#c9680f", 17], ["#ffcb3d", 11]]) { x.strokeStyle = x.fillStyle = warna; x.lineWidth = tebal; x.stroke(bintang); x.fill(bintang); }
  return c;
}

export function tampilkan(c) {
  const url = c.toDataURL("image/png");
  const link = document.createElement("a");
  link.href = url;
  link.download = `cikrek-${Date.now()}.png`;
  link.title = "Klik untuk simpan";
  const img = document.createElement("img");
  img.src = url;
  img.alt = "Hasil foto, klik untuk simpan";
  link.append(img);
  hasil.prepend(link);
  document.getElementById("galeri").hidden = false;
}

export async function jepret() {
  if (app.motret || app.tab === "game" || tombol.disabled) return;
  app.motret = true;
  tombol.disabled = true;
  const foto = [];
  const jumlah = pilihStrip.checked ? 4 : 1;
  for (let i = 0; i < jumlah; i++) {
    for (let n = 3; n > 0; n--) { angka.textContent = n; await tunda(800); }
    angka.textContent = "";
    await tunda(100);
    foto.push(salin());
    kilat.classList.remove("nyala");
    void kilat.offsetWidth; // ulang animasi
    kilat.classList.add("nyala");
    await tunda(500);
  }
  tampilkan(jumlah > 1 ? susunStrip(foto) : foto[0]);
  app.motret = false;
  tombol.disabled = false;
  senang();
}

tombol.addEventListener("click", () => { tombol.blur(); jepret(); });
addEventListener("keydown", e => {
  const enter = e.code === "Enter" && e.target === document.body;
  const spasi = e.code === "Space" && app.tab === "booth";
  if (!enter && !spasi) return;
  e.preventDefault();
  if (!e.repeat) jepret();
});
