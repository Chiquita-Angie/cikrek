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
  x.fillStyle = "#fbfaf7";
  x.fillRect(0, 0, c.width, c.height);
  foto.forEach((f, i) => x.drawImage(f, tepi, tepi + i * (h + tepi), w, h));
  x.fillStyle = "#1c1a17";
  x.font = "600 30px system-ui, sans-serif";
  x.fillText("cikrek", tepi, c.height - 44);
  x.textAlign = "right";
  x.fillText(new Date().toLocaleDateString("id-ID"), c.width - tepi, c.height - 44);
  return c;
}

function tampilkan(c) {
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
