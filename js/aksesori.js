// Aksesori 3D. Satuannya "jarak mata" (kedua sudut luar mata berjarak 1.4):
// (0,0,0) di tengah kedua mata, x ke kanan layar, y ke atas, z ke arah kamera.
// buat(T) mengembalikan { grup, gerak(m, s, t), cat(c) }:
//   m = ukuran muka, s = goyangan pegas, cat = riasan dan bayangan yang ditempel di kulit.
const PI = Math.PI;
const campur = (a, b, t) => a + (b - a) * t;
const halus = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

/* ---------- alat bentuk ---------- */

// permukaan dari fungsi titik(u, v) dengan u memutar, v memanjang
function permukaan(T, nu, nv, titik, warna) {
  const pos = [], uv = [], col = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv;
    pos.push(...titik(u, v)); uv.push(u, v);
    if (warna) col.push(...warna(u, v));
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  if (warna) g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // jahit normal di sambungan u=0 dan u=1
  const n = g.attributes.normal;
  for (let j = 0; j <= nv; j++) {
    const a = j * (nu + 1), b = a + nu;
    const v = new T.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}

// batang lentur berpenampang lonjong. jalur(v) → [x,y,z], lebar(v), tebal(v), cekung = lekuk sisi depan
function batang(T, { jalur, lebar, tebal, cekung = 0, warna, nu = 28, nv = 30 }) {
  return permukaan(T, nu, nv, (u, v) => {
    const p = jalur(v), q = jalur(Math.min(1, v + 0.01)), r = jalur(Math.max(0, v - 0.01));
    const arah = new T.Vector3(q[0] - r[0], q[1] - r[1], q[2] - r[2]).normalize();
    const depan = new T.Vector3(0, 0, 1).addScaledVector(arah, -arah.z).normalize();
    const samping = new T.Vector3().crossVectors(arah, depan);
    const a = u * 2 * PI, sx = Math.sin(a), sz = Math.cos(a);
    const dz = tebal(v) * sz - (sz > 0 ? cekung * lebar(v) * sz * (1 - sx * sx) : 0);
    return [0, 1, 2].map(i => p[i] + samping.getComponent(i) * lebar(v) * sx + depan.getComponent(i) * dz);
  }, warna);
}

// gabungkan banyak bentuk jadi satu supaya ringan: [geometri, matriks, warna]
function gabung(T, daftar) {
  const pos = [], nor = [], col = [];
  for (const [g0, m, w] of daftar) {
    const g = (g0.index ? g0.toNonIndexed() : g0.clone()).applyMatrix4(m), c = new T.Color(w);
    const lama = g.attributes.color;
    for (let i = 0; i < g.attributes.position.count; i++) {
      const k = lama ? lama.getX(i) : 1;
      col.push(c.r * k, c.g * k, c.b * k);
    }
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  return g;
}

/* ---------- bahan ---------- */

export const cahaya = { value: 1 }; // ikut terangnya ruangan, diisi muka3d.js

const plastik = (T, color, o = {}) => new T.MeshPhysicalMaterial({ color, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08, ...o });
const logam = (T, color, o = {}) => new T.MeshStandardMaterial({ color, metalness: 1, roughness: 0.22, ...o });

// kaca lensa: warna bergradasi dan pantulan jendela yang bergeser saat kepala bergerak
function kaca(T, atas, bawah, alfaAtas, alfaBawah, kilap) {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide,
    uniforms: { atas: { value: rgb(atas) }, bawah: { value: rgb(bawah) }, alfa: { value: [alfaAtas, alfaBawah] }, kilap: { value: kilap }, cahaya },
    vertexShader: `varying vec2 p; varying vec3 n;
      void main() { p = position.xy; n = normalize(normalMatrix * vec3(position.x * .35, position.y * .5, 1.)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform vec3 atas, bawah; uniform vec2 alfa; uniform float kilap, cahaya; varying vec2 p; varying vec3 n;
      void main() {
        float t = smoothstep(-.4, .38, p.y);
        vec4 w = vec4(mix(bawah, atas, t), mix(alfa.y, alfa.x, t));
        vec2 r = n.xy * 2.2;
        float g = r.x + r.y * .55;
        float garis = smoothstep(.02, .1, g) * (1. - smoothstep(.3, .42, g)) + .6 * smoothstep(.5, .54, g) * (1. - smoothstep(.6, .66, g));
        garis *= smoothstep(-.35, .5, r.y + .2);
        float pinggir = pow(1. - abs(normalize(n).z), 2.) * .5;
        float k = clamp((garis * .55 + pinggir) * kilap, 0., .85) * clamp(cahaya, .5, 1.2);
        gl_FragColor = vec4(mix(w.rgb * cahaya, vec3(1.), k / max(k + w.a * (1. - k), .001)), k + w.a * (1. - k));
      }`
  });
}

// bulu: kulit yang sama digambar berlapis, makin luar makin jarang dan makin runcing
function bulu(T, geo, { panjang = 0.12, rapat = [70, 46], lapis = 22, sisir = 0.7 }) {
  const g = new T.InstancedBufferGeometry();
  g.index = geo.index;
  for (const k of ["position", "normal", "uv", "color"]) g.setAttribute(k, geo.attributes[k]);
  // arah sisir = arah memanjang permukaan
  const p = geo.attributes.position, uv = geo.attributes.uv, baris = [...uv.array].filter((_, i) => i % 2 === 0).indexOf(1) + 1, arah = [];
  for (let i = 0; i < p.count; i++) {
    const b = Math.min(i + baris, p.count - 1), a = b === i + baris ? i : Math.max(0, i - baris), c = a === i ? b : i;
    const v = new T.Vector3(p.getX(c) - p.getX(a), p.getY(c) - p.getY(a), p.getZ(c) - p.getZ(a)).normalize();
    arah.push(v.x, v.y, v.z);
  }
  g.setAttribute("arah", new T.Float32BufferAttribute(arah, 3));
  g.setAttribute("tingkat", new T.InstancedBufferAttribute(new Float32Array(lapis).map((_, i) => i / (lapis - 1)), 1));
  g.instanceCount = lapis;
  const bahan = new T.ShaderMaterial({
    transparent: true, side: T.DoubleSide, uniforms: { panjang: { value: panjang }, rapat: { value: rapat }, sisir: { value: sisir }, cahaya },
    vertexShader: `attribute vec3 arah; attribute float tingkat; attribute vec3 color; uniform float panjang, sisir;
      varying vec2 vUv; varying vec3 n, w, a; varying float h;
      void main() {
        vUv = uv; h = tingkat; w = color; n = normalize(normalMatrix * normal); a = normalize(normalMatrix * arah);
        vec3 p = position + (normal * h * (1. - sisir * .5 * h) + arah * h * h * sisir) * panjang;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: `uniform vec2 rapat; uniform float cahaya; varying vec2 vUv; varying vec3 n, w, a; varying float h;
      float acak(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec2 q = vUv * rapat; q.x += sin(q.y * .9) * .35;
        vec2 sel = floor(q); sel.x = mod(sel.x, rapat.x); vec2 f = fract(q) - .5;
        float r = acak(sel), tinggi = .45 + .55 * r;
        float jauh = length(f - (vec2(acak(sel + 7.), acak(sel + 3.)) - .5) * .4);
        float tebal = .62 * (1. - h / tinggi);
        float al = h < .01 ? 1. : smoothstep(tebal, tebal - .28, jauh);
        al *= smoothstep(0., .1, vUv.y - r * .05); // pangkalnya menyatu dengan rambut
        if (al < .04 || h > tinggi) discard;
        vec3 cah = normalize(vec3(.35, .75, .6));
        float terang = .5 + .5 * dot(normalize(n), cah);
        float d = dot(normalize(a), cah);
        float kilau = pow(max(0., sqrt(max(0., 1. - d * d))), 24.) * .16 * h;
        float dasar = mix(.34, .8, smoothstep(.25, .9, dot(w, vec3(.33)))); // bulu terang tidak boleh kusam
        vec3 c = w * mix(dasar, 1., h) * (.74 + .5 * terang) * (.88 + .24 * r) + kilau;
        c += pow(1. - abs(normalize(n).z), 3.) * .16 * h * (w + .3);
        gl_FragColor = vec4(c * cahaya, al);
      }`
  });
  const m = new T.Mesh(g, bahan);
  m.frustumCulled = false;
  return m;
}

/* ---------- riasan kulit ---------- */

function noda(c, x, y, rx, ry, warna, alfa) {
  const [r, g, b] = rgb(warna).map(v => Math.round(v * 255));
  c.save(); c.translate(x, y); c.scale(rx, ry);
  const s = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  s.addColorStop(0, `rgba(${r},${g},${b},${alfa})`); s.addColorStop(0.45, `rgba(${r},${g},${b},${alfa * 0.6})`); s.addColorStop(1, `rgba(${r},${g},${b},0)`);
  c.fillStyle = s; c.beginPath(); c.arc(0, 0, 1, 0, 2 * PI); c.fill(); c.restore();
}
const pipi = (c, w = "#ff5a6e", a = 0.34) => { for (const s of [-1, 1]) noda(c, s * 0.74, -0.52, 0.46, 0.32, w, a * 0.55); };
const bayangan = (c, x, y, rx, ry, a) => noda(c, x, y, rx, ry, "#2a1208", a);

/* ---------- kacamata ---------- */

const lengkung = x => -x * x * 0.13; // bingkai sedikit melengkung mengikuti muka
function lentur(g, dx = 0) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + lengkung(p.getX(i) + dx));
  g.computeVertexNormals();
  return g;
}

function gagang(T, bahan, x, y, r) {
  const g = new T.Group();
  for (const s of [-1, 1]) {
    const jalur = new T.CatmullRomCurve3([[x, y, lengkung(x)], [x + 0.13, y, -0.32], [1.24, y - 0.02, -1.1], [1.22, y - 0.08, -1.75], [1.16, y - 0.38, -2.05]].map(p => new T.Vector3(p[0] * s, p[1], p[2])));
    g.add(new T.Mesh(new T.TubeGeometry(jalur, 30, r, 10), bahan));
  }
  return g;
}

function rakitKacamata(T, isi, bayang) {
  const grup = new T.Group(), dalam = new T.Group();
  dalam.add(...isi); grup.add(dalam);
  return {
    grup,
    gerak(m) { dalam.position.set(0, m.batang.y * 0.5 - 0.06, m.batang.z + 0.12); dalam.scale.set(m.lebar / 1.2, m.lebar / 1.2, 1); },
    cat(c) { for (const s of [-1, 1]) bayangan(c, s * 0.5, -0.32, 0.62, 0.3, bayang); bayangan(c, 0, -0.1, 0.24, 0.2, bayang); }
  };
}

function kacamataBulat(T) {
  const emas = logam(T, "#e3b15a"), isi = [gagang(T, emas, 0.93, 0.08, 0.02)];
  for (const s of [-1, 1]) {
    const cincin = new T.TorusGeometry(0.43, 0.027, 14, 72); cincin.translate(s * 0.51, 0, 0);
    const lensa = new T.Mesh(new T.CircleGeometry(0.43, 48), kaca(T, "#ffffff", "#ffffff", 0.07, 0.03, 1));
    lensa.position.set(s * 0.51, 0, lengkung(0.51));
    lensa.rotation.y = s * 0.13;
    isi.push(new T.Mesh(lentur(cincin), emas), lensa);
    // bantalan hidung
    const b = new T.Mesh(new T.SphereGeometry(0.045, 14, 10), plastik(T, "#fff1e2", { transparent: true, opacity: 0.6 }));
    b.scale.set(0.6, 1.3, 0.5); b.position.set(s * 0.13, -0.13, -0.09); isi.push(b);
  }
  const jembatan = new T.CatmullRomCurve3([[-0.1, 0.09, 0], [-0.05, 0.15, 0.03], [0.05, 0.15, 0.03], [0.1, 0.09, 0]].map(p => new T.Vector3(...p)));
  isi.push(new T.Mesh(new T.TubeGeometry(jembatan, 20, 0.025, 10), emas));
  return rakitKacamata(T, isi, 0.16);
}

function kacamataTebal(T, gambarBentuk, warna, lensa, x, yGagang, bayang) {
  const bahan = plastik(T, warna), isi = [gagang(T, bahan, x, yGagang, 0.04)];
  for (const s of [-1, 1]) {
    const luar = new T.Shape(gambarBentuk(T, s, 0).getPoints(40)), dalam = new T.Path(gambarBentuk(T, s, 0.075).getPoints(40));
    luar.holes.push(dalam);
    const g = new T.ExtrudeGeometry(luar, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.028, bevelSize: 0.022, bevelSegments: 5, curveSegments: 40 });
    const k = new T.Mesh(lentur(new T.ShapeGeometry(new T.Shape(gambarBentuk(T, s, 0.05).getPoints(40)), 40)), lensa);
    k.position.z = 0.03;
    isi.push(new T.Mesh(lentur(g), bahan), k);
  }
  const j = new T.CatmullRomCurve3([[-0.17, 0.1, 0.02], [0, 0.14, 0.05], [0.17, 0.1, 0.02]].map(p => new T.Vector3(...p)));
  isi.push(new T.Mesh(new T.TubeGeometry(j, 16, 0.045, 12), bahan));
  return rakitKacamata(T, isi, bayang);
}

const bentukHitam = (T, s, d) => {
  const h = new T.Shape(), q = 1 - d * 2.1, x = v => s * (0.54 + (v - 0.54) * (1 - d * 2.3)), y = v => v * q;
  h.moveTo(x(0.2), y(0.26));
  h.bezierCurveTo(x(0.45), y(0.33), x(0.85), y(0.36), x(1.04), y(0.32));
  h.bezierCurveTo(x(1.04), y(0.05), x(0.98), y(-0.36), x(0.58), y(-0.37));
  h.bezierCurveTo(x(0.22), y(-0.38), x(0.12), y(-0.05), x(0.12), y(0.17));
  h.quadraticCurveTo(x(0.12), y(0.24), x(0.2), y(0.26));
  return h;
};
const bentukHati = (T, s, d) => {
  const h = new T.Shape(), k = 1 - d * 2.1, p = (x, y) => [s * 0.56 + x * k, y * k + 0.02 * (1 - k)];
  h.moveTo(...p(0, 0.24));
  h.bezierCurveTo(...p(0.1, 0.47), ...p(0.47, 0.46), ...p(0.47, 0.13));
  h.bezierCurveTo(...p(0.47, -0.14), ...p(0.2, -0.3), ...p(0, -0.48));
  h.bezierCurveTo(...p(-0.2, -0.3), ...p(-0.47, -0.14), ...p(-0.47, 0.13));
  h.bezierCurveTo(...p(-0.47, 0.46), ...p(-0.1, 0.47), ...p(0, 0.24));
  return h;
};

/* ---------- hewan ---------- */

// pasang dua telinga yang bergoyang mengikuti gerak kepala
function pasang(T, buatSatu, tempat, lentingan) {
  const grup = new T.Group(), sisi = [-1, 1].map(s => {
    const g = new T.Group(); g.add(buatSatu(s)); grup.add(g); return g;
  });
  const gerak = (m, s) => sisi.forEach((g, i) => {
    const k = i ? 1 : -1;
    g.position.set(k * tempat[0] * m.lebar / 1.2, m.dahi + tempat[1], tempat[2]);
    g.rotation.set(s.angguk * lentingan, 0, s.goyang * lentingan - k * s.angguk * lentingan * 0.3);
  });
  return { grup, gerak };
}

// warna telinga: sisi depan bagian tengah beda dari pinggirnya
const warnaTelinga = (luar, dalam, ujung = luar) => {
  const [a, b, c] = [luar, dalam, ujung].map(rgb);
  return (u, v) => {
    const depan = Math.cos(u * 2 * PI), samping = Math.abs(Math.sin(u * 2 * PI));
    const k = depan > 0 ? (1 - halus(0.5, 0.82, samping)) * halus(0.02, 0.15, v) * (1 - halus(0.72, 0.92, v)) : 0;
    const e = halus(0.6, 1, v);
    return [0, 1, 2].map(i => campur(campur(a[i], c[i], e), b[i], k));
  };
};

function hidungHewan(T, warna, lx, ly) {
  const g = new T.SphereGeometry(1, 40, 28), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    x *= 0.72 + 0.34 * halus(-1, 0.5, y); // menyempit ke bawah
    const lubang = Math.exp(-(((Math.abs(x) - 0.42) / 0.2) ** 2 + ((y + 0.12) / 0.2) ** 2)), belah = Math.exp(-((x / 0.07) ** 2)) * halus(0.2, -0.5, y);
    z -= (lubang * 0.45 + belah * 0.16) * (z > 0 ? 1 : 0);
    p.setXYZ(i, x * lx, y * ly, z * ly * 0.8);
  }
  g.computeVertexNormals();
  return new T.Mesh(g, plastik(T, warna, { roughness: 0.42, clearcoat: 0.9, clearcoatRoughness: 0.22 }));
}

function kucing(T) {
  const r = pasang(T, s => bulu(T, batang(T, {
    jalur: v => [s * (0.02 + v * 0.2), v * 0.88, -0.1 * v * v],
    lebar: v => 0.44 * Math.pow(1 - v, 0.72) + 0.012, tebal: v => 0.13 * (1 - v) + 0.012, cekung: 0.42,
    warna: warnaTelinga("#3b3034", "#f3a9ae", "#241c20")
  }), { panjang: 0.13, rapat: [90, 44] }), [0.72, 0.2, -0.45], 0.5);
  const hidung = hidungHewan(T, "#f08a97", 0.15, 0.1), kumis = [];
  const putih = new T.MeshStandardMaterial({ color: "#ffffff", roughness: 0.5 });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const y = (1 - i) * 0.1, g = batang(T, {
      jalur: v => [s * (0.05 + v * 1.0), y + (1 - i) * v * 0.2 - v * v * 0.13, 0.05 + v * 0.16 - v * v * 0.5],
      lebar: v => 0.013 * (1 - v) + 0.002, tebal: v => 0.013 * (1 - v) + 0.002, nu: 6, nv: 16 });
    const k = new T.Mesh(g, putih); k.userData.s = s; kumis.push(k);
  }
  r.grup.add(hidung, ...kumis);
  return {
    sembunyi: [hidung, ...kumis],
    grup: r.grup,
    gerak(m, s, t) {
      r.gerak(m, s);
      hidung.position.set(0, m.hidung.y + 0.03, m.hidung.z + 0.01);
      for (const k of kumis) { k.position.set(k.userData.s * 0.32, m.bibir.y + 0.12, m.bibir.z - 0.06); k.rotation.z = s.goyang * 0.3 + Math.sin(t * 9) * 0.012 * k.userData.s; }
    },
    cat(c) {
      pipi(c, "#ff6f85", 0.3); noda(c, 0, -0.78, 0.55, 0.26, "#ffffff", 0.3); bayangan(c, 0, -0.74, 0.2, 0.1, 0.25);
      c.fillStyle = "rgba(50,25,25,.55)";
      for (const s of [-1, 1]) for (const [x, y] of [[0.3, -0.84], [0.4, -0.76], [0.42, -0.9]]) { c.beginPath(); c.arc(s * x, y, 0.017, 0, 2 * PI); c.fill(); }
    }
  };
}

function anjing(T) {
  const r = pasang(T, s => bulu(T, batang(T, {
    // naik sebentar lalu terkulai ke samping
    jalur: v => [s * (-0.1 + 0.95 * Math.sin(Math.min(v * 1.25, 1) * PI / 2)), 0.36 * Math.sin(Math.min(v * 2.6, 1) * PI / 2) - 1.95 * Math.pow(Math.max(0, v - 0.22), 1.4), 0.1 * Math.sin(v * PI)],
    lebar: v => (0.16 + 0.26 * Math.sin(Math.pow(v, 0.8) * PI * 0.85)) * Math.sqrt(1 - Math.pow(v, 6)) + 0.008, tebal: v => 0.08 * Math.sin(Math.min(1, v * 1.02) * PI * 0.94 + 0.12) + 0.03, cekung: 0,
    warna: warnaTelinga("#a5652f", "#b87a42", "#6d3b1b")
  }), { panjang: 0.17, rapat: [80, 60], sisir: 1 }), [0.62, 0.2, -0.3], 0.9);
  const hidung = hidungHewan(T, "#1b1516", 0.27, 0.19);
  const panjangLidah = 0.95;
  const lidah = new T.Mesh(batang(T, {
    jalur: v => [0, 0.03 * Math.sin(v * PI) - panjangLidah * Math.pow(v, 1.25), -0.22 + 0.42 * Math.sin(Math.min(1, v * 2.6) * PI / 2) - 0.12 * v],
    lebar: v => 0.24 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, v - 0.55) / 0.45, 2.4))) * Math.sqrt(halus(-0.01, 0.16, v)) + 0.006,
    tebal: v => 0.05 * Math.sqrt(1 - v * v * 0.95) + 0.005, cekung: 0.08,
    warna: (u, v) => { const alur = Math.exp(-((Math.sin(u * 2 * PI) / 0.12) ** 2)) * (Math.cos(u * 2 * PI) > 0 ? 0.3 : 0) * (1 - v * 0.6); const w = new T.Color("#f2607a"); return [w.r * (1 - alur), w.g * (1 - alur), w.b * (1 - alur)]; }
  }), plastik(T, "#ffffff", { vertexColors: true, roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.25 }));
  r.grup.add(hidung, lidah);
  return {
    grup: r.grup,
    gerak(m, s) {
      r.gerak(m, s);
      hidung.position.set(0, m.hidung.y + 0.05, m.hidung.z);
      const buka = s.lidah;
      lidah.visible = buka > 0.03;
      lidah.position.set(0, m.bibirBawah.y + 0.02, m.bibirBawah.z - 0.02);
      lidah.scale.set(0.75 + buka * 0.35, Math.max(0.01, buka), 1);
      lidah.rotation.z = s.goyang * 0.8;
    },
    cat(c) {
      noda(c, 0, -0.8, 0.62, 0.36, "#fff3e2", 0.42); noda(c, 0.52, 0.12, 0.62, 0.5, "#8a4d22", 0.4); bayangan(c, 0, -0.72, 0.32, 0.14, 0.35); pipi(c, "#ff7a5c", 0.22);
      c.fillStyle = "rgba(60,30,15,.6)";
      for (const s of [-1, 1]) for (const [x, y] of [[0.28, -0.86], [0.4, -0.8], [0.4, -0.94]]) { c.beginPath(); c.arc(s * x, y, 0.022, 0, 2 * PI); c.fill(); }
    }
  };
}

function kelinci(T) {
  const r = pasang(T, s => bulu(T, batang(T, {
    // telinga kanan terlipat di tengah
    jalur: v => s < 0 ? [-0.3 * v * v, 1.8 * v, -0.12 * v] : [0.12 * v + 0.62 * halus(0.5, 1, v), 1.45 * Math.sin(Math.min(1, v * 1.35) * PI / 2) - 0.75 * Math.pow(Math.max(0, v - 0.58) / 0.42, 1.6), 0.16 * halus(0.4, 1, v)],
    lebar: v => (0.15 + 0.14 * Math.sin(Math.pow(v, 0.9) * PI)) * Math.sqrt(1 - Math.pow(v, 7)) + 0.008, tebal: v => 0.075 * Math.sqrt(1 - Math.pow(v, 6)) + 0.01, cekung: 0.3,
    warna: warnaTelinga("#f8f3f1", "#f7b4bd")
  }), { panjang: 0.1, rapat: [90, 110] }), [0.42, 0.22, -0.45], 1.1);
  const hidung = hidungHewan(T, "#ff93a4", 0.13, 0.085);
  r.grup.add(hidung);
  return {
    sembunyi: [hidung],
    grup: r.grup,
    gerak(m, s, t) { r.gerak(m, s); const e = 1 + Math.max(0, Math.sin(t * 11)) * 0.08 * (Math.sin(t * 1.3) > 0.3 ? 1 : 0); hidung.position.set(0, m.hidung.y + 0.03, m.hidung.z + 0.02); hidung.scale.set(e, e, 1); },
    cat(c) { pipi(c, "#ff5f86", 0.42); noda(c, 0, -0.56, 0.24, 0.18, "#ff7d95", 0.35); }
  };
}

function kumis(T) {
  const grup = new T.Group();
  for (const s of [-1, 1]) {
    const g = batang(T, {
      jalur: v => [s * (0.01 + v * 0.78), 0.02 - 0.17 * Math.sin(v * PI * 0.95) + 0.17 * Math.pow(v, 3), 0.05 - v * v * 0.26],
      lebar: v => 0.125 * Math.sin(Math.min(1, v * 0.86 + 0.2) * PI) + 0.012, tebal: v => 0.08 * Math.sin(Math.min(1, v * 0.86 + 0.2) * PI) + 0.012,
      warna: (u, v) => rgb("#4a2c19").map(x => x * (0.9 + 0.3 * v)), nu: 24 });
    grup.add(bulu(T, g, { panjang: 0.09, rapat: [46, 34], lapis: 24, sisir: 1.7 }));
  }
  return { grup, gerak(m, s) { grup.position.set(0, m.kumis.y + 0.05, m.kumis.z + 0.03); grup.rotation.z = s.goyang * 0.12; }, cat(c) { bayangan(c, 0, -0.92, 0.7, 0.17, 0.32); } };
}

/* ---------- hiasan kepala ---------- */

function kelopak(T, p, l, cekung) { // kelopak melengkung, pangkalnya di titik nol
  const g = permukaan(T, 6, 7, (u, v) => {
    const x = (u - 0.5) * 2, w = l * Math.pow(Math.sin(Math.min(1, v * 0.88 + 0.08) * PI), 0.7);
    return [x * w, p * v, cekung * p * (v * v * 0.8 + x * x * 0.22)];
  }, (u, v) => { const k = 0.62 + 0.38 * v; return [k, k, k]; });
  return g;
}

function mahkotaBunga(T) {
  const M = (...a) => new T.Matrix4().compose(new T.Vector3(...a[0]), new T.Quaternion().setFromEuler(new T.Euler(...a[1])), new T.Vector3().setScalar(a[2] ?? 1));
  const potong = [], mawar = kelopak(T, 0.24, 0.13, 0.55), aster = kelopak(T, 0.2, 0.055, 0.12), daun = kelopak(T, 0.3, 0.075, 0.25), bola = new T.SphereGeometry(1, 12, 9);
  const kali = (a, b) => a.clone().multiply(b);
  function bunga(tempat, jenis, warna, k) {
    if (jenis === "mawar") {
      for (const [n, miring, sk] of [[6, 0.35, 1], [5, 0.75, 0.8], [4, 1.1, 0.58], [3, 1.38, 0.4]])
        for (let i = 0; i < n; i++) potong.push([mawar, kali(tempat, kali(M([0, 0, 0.012 * (4 - n + 2)], [0, 0, i / n * 2 * PI + n], k * sk), M([0, 0.015, 0], [miring, 0, 0]))), new T.Color(warna).multiplyScalar(0.72 + sk * 0.32)]);
    } else {
      for (let i = 0; i < 12; i++) potong.push([aster, kali(tempat, kali(M([0, 0, i % 2 * 0.008], [0, 0, i / 12 * 2 * PI], k), M([0, 0.03, 0], [0.18, 0, 0]))), warna]);
      potong.push([bola, kali(tempat, new T.Matrix4().makeScale(0.065 * k, 0.065 * k, 0.045 * k).setPosition(0, 0, 0.03 * k)), "#f3b21b"]);
    }
  }
  const isi = [["mawar", "#ff9aa8", 1.25], ["aster", "#ffffff", 0.95], ["mawar", "#ffd9c2", 1], ["aster", "#fff3d6", 0.85], ["mawar", "#ef5a6f", 1.05]], N = 21;
  let benih = 7; const acak = () => (benih = benih * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < N; i++) {
    const a = i / N * 2 * PI, x = Math.sin(a) * 1.24, z = -1.18 + Math.cos(a) * 1.42, y = (1 - Math.cos(a)) * 0.13;
    const [jenis, warna, k] = isi[i % isi.length];
    bunga(kali(M([x, y + (acak() - 0.5) * 0.07, z], [-0.15, a, 0]), M([0, 0, 0.05], [0, 0, acak() * 3])), jenis, warna, k);
    for (const s of [-1, 1]) potong.push([daun, kali(M([x, y, z], [0, a, 0]), M([s * 0.1, s * 0.03, -0.01], [0.5, 0, -s * (1.1 + acak() * 0.8)], 0.8 + acak() * 0.4)), acak() > 0.5 ? "#5d8a4c" : "#86a868"]);
    if (i % 2) potong.push([bola, new T.Matrix4().makeScale(0.035, 0.035, 0.035).setPosition(x * 1.05 + 0.06, y + 0.17, z + 0.07), "#8fb4e8"]);
  }
  const grup = new T.Mesh(gabung(T, potong), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: T.DoubleSide }));
  return { grup, gerak(m, s) { grup.position.set(0, m.dahi + 0.12, 0); grup.scale.set(m.lebar / 1.2, 1, 1); grup.rotation.set(s.angguk * 0.08, 0, s.goyang * 0.08); }, cat(c) { bayangan(c, 0, 0.86, 1.3, 0.3, 0.34); pipi(c, "#ff7d8c", 0.26); } };
}

function topi(T) {
  const grup = new T.Group(), kain = w => new T.MeshPhysicalMaterial({ color: w, roughness: 0.85, sheen: 0.12, sheenRoughness: 0.6, sheenColor: "#ffffff", side: T.DoubleSide });
  const biru = kain("#24407f"), kuning = kain("#f7a614"), CZ = -1.3, RX = 1.27, RZ = 1.62;
  // kubah enam panel, tiap jahitannya sedikit masuk
  const kubah = new T.Mesh(permukaan(T, 96, 24, (u, v) => {
    const a = u * 2 * PI, f = v * PI / 2, j = 1 - 0.02 * Math.exp(-(((Math.abs(((a * 3 / PI) % 1 + 1) % 1 - 0.5) - 0.5) / 0.035) ** 2)) * (1 - v * 0.6), c = Math.pow(Math.cos(f), 0.82);
    return [Math.sin(a) * RX * c * j, 1.02 * Math.sin(f) * j, CZ + Math.cos(a) * RZ * c * j];
  }), biru);
  const lidah = g => permukaan(T, 40, 14, (u, v) => {
    const a = (u - 0.5) * 2.3, x = Math.sin(a) * RX * (1 + 0.03 * v), panjang = 0.95 * Math.pow(Math.max(0, Math.cos(a * 1.366)), 0.6);
    return [x, 0.02 - g - v * 0.27 - 0.12 * (x / RX) ** 2 * (0.25 + v * 0.75), CZ + Math.cos(a) * RZ * 0.99 + v * panjang];
  });
  const kancing = new T.Mesh(new T.SphereGeometry(0.07, 18, 12), kuning); kancing.position.set(0, 1.02, CZ); kancing.scale.y = 0.55;
  const pita = new T.Mesh(permukaan(T, 72, 3, (u, v) => [Math.sin(u * 2 * PI) * RX * 1.006, v * 0.08, CZ + Math.cos(u * 2 * PI) * RZ * 1.006]), kain("#24396e"));
  // bordir bintang ciki di depan
  const b = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI + PI / 2, r = i % 2 ? 0.11 : 0.19; b[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); }
  const bintang = new T.Mesh(new T.ExtrudeGeometry(b, { depth: 0.02, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.025, bevelSegments: 4 }), kuning);
  bintang.position.set(0, 0.42, CZ + RZ * 0.93); bintang.rotation.x = -0.32;
  grup.add(kubah, new T.Mesh(lidah(0), kuning), new T.Mesh(lidah(0.035), kuning), kancing, pita, bintang);
  return { grup, gerak(m, s) { grup.position.set(0, m.dahi - 0.02, 0.06); grup.scale.set(m.lebar / 1.2, 1, 1); grup.rotation.set(-0.07 + s.angguk * 0.04, 0, s.goyang * 0.04); }, cat(c) { bayangan(c, 0, 0.62, 1.4, 0.5, 0.5); } };
}

function tanduk(T) {
  const merah = plastik(T, "#ffffff", { vertexColors: true, roughness: 0.3 }), a = new T.Color("#3d0508"), b = new T.Color("#ef2a1c");
  const r = pasang(T, s => new T.Mesh(batang(T, {
    jalur: v => [s * (0.42 * Math.sin(v * 1.9) - 0.1 * v), 0.92 * v, 0.24 * v * v],
    lebar: v => (0.2 * Math.pow(1 - v, 0.8) + 0.004) * (1 + 0.022 * Math.sin(v * 46) * (1 - v)) * halus(-0.01, 0.03, v), tebal: v => (0.2 * Math.pow(1 - v, 0.8) + 0.004) * (1 + 0.022 * Math.sin(v * 46) * (1 - v)) * halus(-0.01, 0.03, v),
    nv: 110, warna: (u, v) => { const k = halus(0.02, 0.5, v); return [campur(a.r, b.r, k), campur(a.g, b.g, k), campur(a.b, b.b, k)]; }
  }), merah), [0.6, 0.16, -0.1], 0.06);
  return { ...r, cat(c) { for (const s of [-1, 1]) noda(c, s * 0.52, 0.12, 0.5, 0.24, "#c4122a", 0.34); } };
}

function kupu(T) {
  const gambar = (dasar, tepi) => {
    const k = document.createElement("canvas"); k.width = k.height = 256;
    const c = k.getContext("2d"), s = c.createRadialGradient(10, 130, 10, 60, 120, 230);
    s.addColorStop(0, "#ffffff"); s.addColorStop(0.22, dasar); s.addColorStop(0.85, tepi); s.addColorStop(1, tepi);
    const sayap = () => { c.beginPath(); c.moveTo(4, 130); c.bezierCurveTo(50, 10, 190, -20, 240, 30); c.bezierCurveTo(262, 90, 190, 140, 120, 140); c.bezierCurveTo(200, 150, 200, 215, 160, 240); c.bezierCurveTo(100, 262, 30, 200, 4, 130); };
    sayap(); c.fillStyle = s; c.fill(); c.lineWidth = 13; c.strokeStyle = "#2b2040"; c.stroke();
    c.save(); sayap(); c.clip(); c.lineWidth = 3.5; c.strokeStyle = "rgba(43,32,64,.65)";
    for (const [x, y] of [[235, 30], [215, 80], [150, 135], [185, 200], [130, 245], [150, 0]]) { c.beginPath(); c.moveTo(4, 130); c.quadraticCurveTo(x * 0.5, y * 0.6 + 40, x, y); c.stroke(); }
    c.fillStyle = "#fff"; for (const [x, y] of [[228, 42], [226, 66], [212, 28], [172, 226], [150, 238]]) { c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); }
    c.restore();
    const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  };
  const bahan = [["#7cc4ff", "#3567e8"], ["#ffb0d0", "#f0508e"], ["#ffdf8a", "#ff9436"], ["#d3b3ff", "#8250df"]].map(w => new T.MeshStandardMaterial({ map: gambar(...w), alphaTest: 0.5, side: T.DoubleSide, roughness: 0.7 }));
  const sayap = new T.PlaneGeometry(1, 1); sayap.translate(0.5, 0, 0);
  const badanB = new T.MeshStandardMaterial({ color: "#2b2040", roughness: 0.6 }), badan = new T.CapsuleGeometry(0.035, 0.42, 4, 8);
  const grup = new T.Group(), semua = [];
  for (let i = 0; i < 9; i++) {
    const g = new T.Group(), kiri = new T.Mesh(sayap, bahan[i % 4]), kanan = new T.Mesh(sayap, bahan[i % 4]);
    kiri.scale.x = -1; g.add(kiri, kanan, new T.Mesh(badan, badanB));
    g.scale.setScalar(0.34 + (i * 37 % 10) * 0.012); g.rotation.order = "YXZ";
    grup.add(g); semua.push({ g, kiri, kanan, i });
  }
  return {
    sembunyi: semua.filter(x => x.i).map(x => x.g),
    grup,
    gerak(m, s, t) {
      for (const { g, kiri, kanan, i } of semua) {
        const a = i / 9 * 2 * PI + t * 0.55, y = m.dahi + 0.18 + Math.sin(t * 1.4 + i * 2.1) * 0.13 + (i % 3 - 1) * 0.16;
        g.position.set(Math.sin(a) * 1.55, y, -1 + Math.cos(a) * 1.7);
        g.rotation.set(-0.75 + Math.sin(t * 2 + i) * 0.15, a, 0.5 + Math.sin(t * 1.7 + i) * 0.25);
        const k = 0.25 + 0.85 * Math.abs(Math.sin(t * (7 + i % 3) + i)); kanan.rotation.y = -k; kiri.rotation.y = k;
      }
    },
    cat(c) { pipi(c, "#ff7d9c", 0.26); c.fillStyle = "rgba(255,255,255,.75)"; for (const s of [-1, 1]) for (const [x, y, r] of [[0.72, -0.3, 0.02], [0.86, -0.36, 0.013], [0.62, -0.38, 0.013], [0.92, -0.22, 0.016]]) { c.beginPath(); c.arc(s * x, y, r, 0, 7); c.fill(); } }
  };
}

export const AKSESORI = [
  { id: "polos", nama: "Polos" },
  { id: "bulat", nama: "Kacamata bulat", buat: kacamataBulat },
  { id: "hitam", nama: "Kacamata hitam", buat: T => kacamataTebal(T, bentukHitam, "#121013", kaca(T, "#0c0a10", "#3a3040", 0.95, 0.8, 0.9), 1.02, 0.24, 0.3) },
  { id: "hati", nama: "Kacamata hati", buat: T => kacamataTebal(T, bentukHati, "#f0305f", kaca(T, "#ff2f6d", "#ff9dbb", 0.72, 0.42, 1), 0.99, 0.18, 0.2) },
  { id: "anjing", nama: "Anjing", buat: anjing },
  { id: "kucing", nama: "Kucing", buat: kucing },
  { id: "kelinci", nama: "Kelinci", buat: kelinci },
  { id: "kumis", nama: "Kumis", buat: kumis },
  { id: "bunga", nama: "Mahkota bunga", buat: mahkotaBunga },
  { id: "topi", nama: "Topi", buat: topi },
  { id: "tanduk", nama: "Tanduk", buat: tanduk },
  { id: "kupu", nama: "Kupu-kupu", buat: kupu }
];
