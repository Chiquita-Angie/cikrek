// Mode photobooth: pilih aksesori dan tempelkan ke muka
import { ctx, info, app, bersih } from "./kanvas.js";
import { AKSESORI } from "./aksesori.js";
import { siap3D, gambar3D } from "./muka3d.js";

let pilihan = 1;

const daftar = document.getElementById("aksesori");
AKSESORI.forEach((a, i) => {
  const tombol = document.createElement("button");
  tombol.title = a.nama;
  tombol.setAttribute("aria-label", a.nama);
  const gambar = new Image(96, 96);
  gambar.src = `assets/aksesori/${a.id}.webp`;
  gambar.alt = "";
  tombol.append(gambar);
  tombol.setAttribute("aria-pressed", i === pilihan);
  tombol.addEventListener("click", () => {
    pilihan = i;
    tombol.blur();
    if (i) dispatchEvent(new CustomEvent("chubby-bilang", { detail: a.id === "anjing" ? "Coba buka mulutmu!" : a.nama + "? Cocok!" }));
    [...daftar.children].forEach((t, n) => t.setAttribute("aria-pressed", n === i));
  });
  daftar.append(tombol);
});

export const pakaiAksesori = () => pilihan > 0;

export function prosesBooth(wajah, now) {
  const a = AKSESORI[pilihan];
  if (a.buat && wajah.length && siap3D()) gambar3D(ctx, bersih, wajah, a, now);
  if (app.tab === "booth") info.textContent = wajah.length ? "" : "Mukamu belum kelihatan";
}
