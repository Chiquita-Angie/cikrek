// Menempelkan aksesori 3D ke muka: posisi dan arah kepala diambil dari titik-titik muka,
// lalu muka dan kepala tak terlihat menutupi bagian yang memang ada di belakangnya.
import { buatPenghalus } from "./kanvas.js";
import { AKSESORI, cahaya } from "./aksesori.js";

const RUANG = 4; // lebar kanvas riasan, dalam satuan jarak mata
const jepit = (v, a, b) => Math.max(a, Math.min(b, v));
let T = null, r3, adegan, kamera, poros, penutup, geoMuka, kulit, lampu, langit;
const jadi = new Map(), orang = [];
const kecil = document.createElement("canvas"); kecil.width = kecil.height = 8;
const kc = kecil.getContext("2d", { willReadFrequently: true });
let cekCahaya = 0;

export const siap3D = () => !!T;

// jaring = daftar garis FACE_LANDMARKS_TESSELATION, tiap tiga garis membentuk satu segitiga
export function siapkan3D(THREE, jaring) {
  r3 = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
  r3.setClearColor(0, 0);
  r3.autoClear = false;
  r3.toneMapping = THREE.NeutralToneMapping;
  adegan = new THREE.Scene();
  kamera = new THREE.OrthographicCamera(0, 1, 0, -1, 1, 12000);
  kamera.position.z = 6000;
  poros = new THREE.Group();
  poros.matrixAutoUpdate = false;
  adegan.add(poros);

  // studio kecil untuk dipantulkan bahan mengilap
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0.22, 0.21, 0.23);
  const kotak = (x, y, z, l, t, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, t), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k * 0.97), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m);
  };
  kotak(-3, 4, 4, 3.4, 2.2, 9); kotak(4.5, 1.5, 3, 1.2, 4, 5); kotak(0, 6, -1, 6, 3, 3); kotak(-5, 0, -1, 1.4, 5, 2.5); kotak(0, -5, 2, 7, 4, 0.5);
  const pm = new THREE.PMREMGenerator(r3);
  adegan.environment = pm.fromScene(studio, 0.03).texture;
  lampu = new THREE.DirectionalLight(0xfff4e8, 2.6); lampu.position.set(-0.6, 1, 0.9);
  langit = new THREE.HemisphereLight(0xffffff, 0xd8b8aa, 1.3);
  adegan.add(lampu, langit);

  // muka: satu kali menulis kedalaman saja, satu kali untuk riasan dan bayangan
  const idx = [];
  for (let i = 0; i + 2 < jaring.length; i += 3) idx.push(jaring[i].start, jaring[i + 1].start, jaring[i + 2].start);
  geoMuka = new THREE.BufferGeometry();
  geoMuka.setAttribute("position", new THREE.BufferAttribute(new Float32Array(478 * 3), 3));
  geoMuka.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(478 * 2), 2));
  geoMuka.setIndex(idx);
  const gaib = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  const muka = new THREE.Mesh(geoMuka, gaib);
  const batok = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), gaib);
  batok.scale.set(1.13, 1.32, 1.38); batok.position.set(0, 0.32, -1.5);
  penutup = new THREE.Group(); penutup.add(muka, batok);
  kulit = new THREE.Mesh(geoMuka, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  for (const m of [muka, batok, kulit]) m.frustumCulled = false;
  muka.renderOrder = batok.renderOrder = -2; kulit.renderOrder = -1;
  muka.position.z = -0.05; // beri jarak sedikit supaya barang yang menempel tidak terpotong
  poros.add(penutup, kulit);
  T = THREE;
}

function ambil(a) {
  let b = jadi.get(a.id);
  if (b) return b;
  b = a.buat(T);
  const k = document.createElement("canvas"); k.width = k.height = 512;
  const c = k.getContext("2d");
  c.setTransform(512 / RUANG, 0, 0, -512 / RUANG, 256, 256);
  b.cat?.(c);
  b.riasan = new T.CanvasTexture(k); b.riasan.colorSpace = T.SRGBColorSpace;
  b.grup.traverse(n => { n.frustumCulled = false; });
  b.grup.visible = false;
  poros.add(b.grup);
  jadi.set(a.id, b);
  return b;
}

// siapkan semua di layar tunggu, supaya ganti aksesori langsung muncul
export function panaskan3D() {
  for (const a of AKSESORI) if (a.buat) { ambil(a).grup.visible = true; }
  r3.compile(adegan, kamera);
  for (const b of jadi.values()) b.grup.visible = false;
}

// ukur kepala dari titik muka. Hasilnya angka-angka yang sudah dihaluskan.
function ukur(lm, W, H, o, now) {
  const p = i => new T.Vector3((1 - lm[i].x) * W, -lm[i].y * H, -lm[i].z * W);
  const kanan = p(33), kiri = p(263), pusat = kanan.clone().add(kiri).multiplyScalar(0.5);
  const unit = kanan.distanceTo(kiri) / 1.4;
  if (o.unit && pusat.distanceTo(o.pusat) > unit * 1.2) { o.saring.reset(); o.awal = true; } // muka lain
  const X = kanan.sub(kiri).normalize().add(p(234).sub(p(454)).normalize()).normalize();
  const Y = p(10).sub(p(152)).normalize();
  const h = (k, v, beta) => o.saring(k, v, now, beta);
  for (const s of ["x", "y", "z"]) { X[s] = h("X" + s, X[s], 4); Y[s] = h("Y" + s, Y[s], 4); }
  X.normalize(); Y.addScaledVector(X, -Y.dot(X)).normalize();
  const Z = new T.Vector3().crossVectors(X, Y);
  const u = h("unit", unit, 0.02);
  const P = new T.Vector3(h("x", pusat.x, 0.02), h("y", pusat.y, 0.02), 0);
  const lokal = i => { const v = p(i).sub(pusat); return { x: v.dot(X) / unit, y: v.dot(Y) / unit, z: v.dot(Z) / unit }; };
  const titik = (n, i) => { const v = lokal(i); return { x: v.x, y: h(n + "y", v.y, 1), z: h(n + "z", v.z, 1) }; };
  const m = { batang: titik("b", 168), hidung: titik("h", 4), kumis: titik("k", 164), bibir: titik("a", 0), bibirBawah: titik("w", 14), dahi: h("d", lokal(10).y, 1), lebar: h("l", jepit((lokal(234).x - lokal(454).x) / 2, 0.95, 1.5), 1) };
  o.matriks.makeBasis(X.clone().multiplyScalar(u), Y.clone().multiplyScalar(u), Z.clone().multiplyScalar(u)).setPosition(P);

  // pegas: telinga dan pita tertinggal lalu mengayun
  const dt = o.t ? Math.min(0.05, Math.max(0.001, (now - o.t) / 1000)) : 0.016, g = o.goyangan;
  if (o.unit && !o.awal) {
    const miring = Math.atan2(X.y, X.x), vx = (P.x - o.pusat.x) / u / dt + (miring - o.miring) / dt * -1.2, vy = (P.y - o.pusat.y) / u / dt + (Z.y - o.angguk) / dt * 0.6;
    for (const [k, v] of [["goyang", jepit(vx * 0.11, -0.7, 0.7)], ["angguk", jepit(vy * 0.11, -0.7, 0.7)]])
      for (let i = 0; i < 4; i++) { g["d" + k] += ((v - g[k]) * 150 - g["d" + k] * 9) * dt / 4; g[k] += g["d" + k] * dt / 4; }
  }
  // senyum lebar belum dihitung membuka mulut
  const buka = lokal(13).y - lokal(14).y;
  g.lidah += ((buka > 0.26 ? jepit(0.45 + buka * 0.9, 0, 1.15) : 0) - g.lidah) * (1 - Math.exp(-dt * 14));
  Object.assign(o, { unit: u, pusat: pusat.setZ(0).copy(P), miring: Math.atan2(X.y, X.x), angguk: Z.y, t: now, awal: false });

  const pos = geoMuka.attributes.position, uv = geoMuka.attributes.uv;
  return {
    m, pasangMuka() {
      const v = new T.Vector3(), asal = new T.Vector3((1 - (lm[33].x + lm[263].x) / 2) * W, -(lm[33].y + lm[263].y) / 2 * H, -(lm[33].z + lm[263].z) / 2 * W);
      for (let i = 0; i < Math.min(478, lm.length); i++) {
        v.set((1 - lm[i].x) * W, -lm[i].y * H, -lm[i].z * W).sub(asal);
        const x = v.dot(X) / unit, y = v.dot(Y) / unit, z = v.dot(Z) / unit;
        pos.setXYZ(i, x, y, z); uv.setXY(i, x / RUANG + 0.5, y / RUANG + 0.5);
      }
      pos.needsUpdate = uv.needsUpdate = true;
    }
  };
}

// sesuaikan terang aksesori dengan terang ruangan
function ukurCahaya(gambar, now) {
  if (now < cekCahaya) return;
  cekCahaya = now + 300;
  kc.drawImage(gambar, 0, 0, 8, 8);
  const d = kc.getImageData(0, 0, 8, 8).data;
  let n = 0;
  for (let i = 0; i < d.length; i += 4) n += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
  const tuju = jepit(0.55 + n / 64 / 255 * 0.95, 0.6, 1.15);
  cahaya.value += (tuju - cahaya.value) * 0.3;
  r3.toneMappingExposure = cahaya.value;
}

export function gambar3D(ctx, sumber, wajah, aksesori, now) {
  const W = ctx.canvas.width, H = ctx.canvas.height;
  if (r3.domElement.width !== W || r3.domElement.height !== H) {
    r3.setSize(W, H, false);
    kamera.right = W; kamera.bottom = -H; kamera.updateProjectionMatrix();
  }
  ukurCahaya(sumber, now);
  const b = ambil(aksesori);
  b.grup.visible = kulit.visible = penutup.visible = true;
  kulit.material.map !== b.riasan && (kulit.material.map = b.riasan, kulit.material.needsUpdate = true);
  r3.clear();
  const urut = wajah.map((lm, i) => {
    const o = orang[i] ??= { saring: buatPenghalus(), matriks: new T.Matrix4(), goyangan: { goyang: 0, angguk: 0, lidah: 0, dgoyang: 0, dangguk: 0 } };
    if (now - (o.t || 0) > 500) { o.saring.reset(); o.unit = 0; }
    return { o, ...ukur(lm, W, H, o, now) };
  }).sort((a, b) => a.o.unit - b.o.unit); // yang jauh dulu
  for (const { o, m, pasangMuka } of urut) {
    pasangMuka();
    poros.matrix.copy(o.matriks);
    poros.matrixWorldNeedsUpdate = true;
    b.gerak(m, o.goyangan, now / 1000);
    r3.clearDepth();
    r3.render(adegan, kamera);
  }
  b.grup.visible = false;
  if (urut.length) ctx.drawImage(r3.domElement, 0, 0);
}

// gambar tombol: barangnya saja, agak menyamping (dipakai saat membuat assets/aksesori)
export function ikon3D(aksesori, sisi) {
  const b = ambil(aksesori), k = new T.OrthographicCamera(-1, 1, 1, -1, 1, 100);
  k.position.z = 50;
  b.gerak({ batang: { y: 0.1, z: 0.33 }, hidung: { y: -0.6, z: 0.68 }, kumis: { y: -0.85, z: 0.5 }, bibir: { y: -1, z: 0.5 }, bibirBawah: { y: -1.05, z: 0.5 }, dahi: 0.88, lebar: 1.2 }, { goyang: 0, angguk: 0, lidah: 0.8 }, 1.346);
  penutup.visible = kulit.visible = false; b.grup.visible = true;
  poros.matrix.makeRotationFromEuler(new T.Euler(0.12, -0.32, 0)); poros.matrixWorldNeedsUpdate = true;
  for (const n of b.sembunyi ?? []) n.removeFromParent(); // ikon hanya menampilkan bagian yang khas
  adegan.updateMatrixWorld(true);
  const kotak = new T.Box3().setFromObject(b.grup, true), c = kotak.getCenter(new T.Vector3()), u = kotak.getSize(new T.Vector3()), s = Math.max(u.x, u.y) * 0.56;
  Object.assign(k, { left: c.x - s, right: c.x + s, top: c.y + s, bottom: c.y - s }); k.updateProjectionMatrix();
  r3.setSize(sisi, sisi, false); r3.toneMappingExposure = cahaya.value = 1.05;
  r3.clear(); r3.render(adegan, k); b.grup.visible = false;
  const hasil = document.createElement("canvas"); hasil.width = hasil.height = sisi;
  hasil.getContext("2d").drawImage(r3.domElement, 0, 0);
  return hasil;
}
