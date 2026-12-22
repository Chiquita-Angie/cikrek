// Elemen dan status yang dipakai bersama
export const layar = document.getElementById("layar");
export const ctx = layar.getContext("2d");
export const info = document.getElementById("info");
export const bersih = document.createElement("canvas"); // frame asli (sudah dicermin)
export const bctx = bersih.getContext("2d");
export const jarak = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const app = { tab: "booth", motret: false };

// One Euro filter: diam = halus (tidak getar), gerak cepat = langsung ngikut.
// beta = seberapa cepat mengejar saat nilainya bergerak
export function buatPenghalus() {
  let simpan = {};
  function saring(k, x, now, beta = 0.01) {
    const s = simpan[k];
    if (!s) { simpan[k] = { x, v: 0, t: now }; return x; }
    const dt = Math.max((now - s.t) / 1000, 0.001);
    const alfa = fc => 1 / (1 + 1 / (2 * Math.PI * fc * dt));
    s.v += alfa(1) * ((x - s.x) / dt - s.v);
    s.x += alfa(1.2 + beta * Math.abs(s.v)) * (x - s.x);
    s.t = now;
    return s.x;
  }
  saring.reset = () => { simpan = {}; };
  return saring;
}
