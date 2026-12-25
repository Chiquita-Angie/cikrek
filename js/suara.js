// Efek suara kecil, dibuat langsung oleh browser tanpa berkas audio
let ac = null, nyala = true;
try { nyala = localStorage.getItem("cikrek-suara") !== "mati"; } catch (_) { /* mode privat */ }
const tombol = document.getElementById("suara");

// browser baru mengizinkan suara setelah ada klik atau tombol yang ditekan
for (const e of ["pointerdown", "keydown"]) addEventListener(e, () => {
  try { ac ??= new AudioContext(); if (ac.state === "suspended") ac.resume(); } catch (_) { /* tanpa suara */ }
});
const tulis = () => { tombol.setAttribute("aria-pressed", nyala); tombol.title = nyala ? "Matikan suara" : "Nyalakan suara"; };
export function gantiSuara() {
  nyala = !nyala; tulis();
  try { localStorage.setItem("cikrek-suara", nyala ? "nyala" : "mati"); } catch (_) { /* mode privat */ }
}
tombol.addEventListener("click", () => { gantiSuara(); tombol.blur(); });
tulis();

function nada(dari, ke, lama, { jenis = "triangle", keras = 0.12, tunda = 0 } = {}) {
  const t = ac.currentTime + tunda, o = ac.createOscillator(), g = ac.createGain();
  o.type = jenis;
  o.frequency.setValueAtTime(dari, t); o.frequency.exponentialRampToValueAtTime(ke, t + lama);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(keras, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + lama);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + lama + 0.02);
}
const NADA = [523, 587, 659, 784, 880, 1047, 1175, 1319];
const BUNYI = {
  lompat: () => nada(300, 620, 0.16),
  merunduk: () => nada(360, 190, 0.14),
  kriuk: n => { const f = NADA[n % NADA.length]; nada(f, f * 1.01, 0.13, { keras: 0.09 }); nada(f * 2, f * 2, 0.08, { jenis: "sine", keras: 0.05, tunda: 0.04 }); },
  nyaris: () => { nada(880, 1320, 0.1, { jenis: "sine" }); },
  nabrak: () => { nada(210, 60, 0.32, { jenis: "sawtooth", keras: 0.12 }); nada(120, 45, 0.4, { keras: 0.2 }); },
  super: () => [523, 659, 784, 1047, 1319].forEach((f, i) => nada(f, f, 0.2, { tunda: i * 0.07 })),
  pecah: () => nada(500, 140, 0.15, { jenis: "square", keras: 0.06 }),
  level: () => [659, 880, 1047].forEach((f, i) => nada(f, f, 0.18, { jenis: "sine", tunda: i * 0.09 })),
  kalah: () => [523, 440, 349, 262].forEach((f, i) => nada(f, f * 0.98, 0.26, { tunda: 0.25 + i * 0.16 })),
  rekor: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => nada(f, f, 0.2, { tunda: 0.3 + i * 0.11 })),
  hitung: () => nada(660, 660, 0.1, { jenis: "sine" })
};
export function bunyi(nama, n) { if (ac?.state === "running" && nyala) BUNYI[nama](n); }
