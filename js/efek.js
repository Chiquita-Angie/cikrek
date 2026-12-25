// Filter dan efek bentuk ala Photo Booth, dihitung di kartu grafis (WebGL) supaya mulus
import { bersih } from "./kanvas.js";

export const FILTER = [
  "Asli",
  "Sepia", "Hitam putih", "Glow", "Komik", "Pensil warna", "Thermal", "X-ray", "Pop art",
  "Cembung", "Cekung", "Pusar", "Peras", "Cermin", "Terowongan", "Mata ikan", "Melar"
];

const SHADER_TITIK = `
attribute vec2 pos;
varying vec2 p;
void main() { p = vec2(pos.x + 1.0, 1.0 - pos.y) * 0.5; gl_Position = vec4(pos, 0.0, 1.0); }`;

const SHADER_WARNA = `
precision mediump float;
varying vec2 p;
uniform sampler2D gambar;
uniform vec4 daerah;   // x, y, lebar, tinggi di dalam gambar (0..1)
uniform vec2 piksel;   // ukuran satu piksel gambar
uniform float aspek;
uniform int jenis;

vec3 ambil(vec2 u) { return texture2D(gambar, daerah.xy + clamp(u, 0.0, 1.0) * daerah.zw).rgb; }
vec3 geser(vec2 u, float dx, float dy) { return ambil(u + vec2(dx, dy) * piksel / daerah.zw); }
float terang(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }

float tepi(vec2 u) {
  float kiri = terang(geser(u, -1.6, 0.0)), kanan = terang(geser(u, 1.6, 0.0));
  float atas = terang(geser(u, 0.0, -1.6)), bawah = terang(geser(u, 0.0, 1.6));
  return abs(kanan - kiri) + abs(bawah - atas);
}

vec3 halus(vec2 u, float r) {
  vec3 c = ambil(u) * 2.0;
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.785398;
    c += geser(u, cos(a) * r, sin(a) * r) + geser(u, cos(a + 0.39) * r * 2.0, sin(a + 0.39) * r * 2.0);
  }
  return c / 18.0;
}

// pindahkan titik ambil untuk efek bentuk
vec2 bentuk(vec2 u) {
  vec2 q = (u - 0.5) * vec2(aspek, 1.0);
  float r = length(q), R = 0.5 * min(aspek, 1.0);
  float t = r / R;
  if (jenis == 9 && t < 1.0) q *= mix(0.45, 1.0, t * t);
  if (jenis == 10 && t < 1.0) q *= mix(1.8, 1.0, smoothstep(0.0, 1.0, t));
  if (jenis == 11 && t < 1.2) {
    float a = 2.6 * pow(1.0 - t / 1.2, 2.0);
    q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q;
  }
  if (jenis == 12 && t < 1.0) q.x *= mix(1.9, 1.0, smoothstep(0.0, 1.0, t));
  if (jenis == 14 && r > R * 0.75) q *= R * 0.75 / r;
  if (jenis == 15) q *= mix(0.62, 1.25, clamp(r * r / (R * R * 1.6), 0.0, 1.0));
  vec2 v = q / vec2(aspek, 1.0) + 0.5;
  if (jenis == 13 && v.x > 0.5) v.x = 1.0 - v.x;
  if (jenis == 16) v.x = 0.5 + sign(v.x - 0.5) * pow(abs(v.x - 0.5) * 2.0, 1.8) * 0.5;
  return v;
}

void main() {
  vec2 u = jenis >= 9 ? bentuk(p) : p;
  vec3 c = ambil(u);
  float l = terang(c);
  if (jenis == 1) c = vec3(dot(c, vec3(.39, .77, .19)), dot(c, vec3(.35, .69, .17)), dot(c, vec3(.27, .53, .13)));
  else if (jenis == 2) c = vec3(smoothstep(0.05, 0.95, l));
  else if (jenis == 3) {
    vec3 kabur = halus(u, 5.0);
    c = 1.0 - (1.0 - c) * (1.0 - kabur * 0.75);
  }
  else if (jenis == 4) {
    vec3 s = halus(u, 1.5);
    vec3 rata = floor(s * 4.0 + 0.5) / 4.0;
    rata = mix(vec3(terang(rata)), rata, 1.5);
    c = mix(rata * 1.05 + 0.03, vec3(0.05), smoothstep(0.16, 0.3, tepi(u)));
  }
  else if (jenis == 5) {
    float serat = fract(sin(dot(floor(u * daerah.zw / piksel / 2.0), vec2(12.9, 78.2))) * 43758.5);
    vec3 kertas = vec3(0.93) + c * 0.1 - serat * 0.06;
    c = mix(kertas, c * 0.65, clamp(tepi(u) * 3.5 + (1.0 - l) * 0.35, 0.0, 1.0));
  }
  else if (jenis == 6) {
    float t = terang(halus(u, 2.0));
    c = t < 0.25 ? mix(vec3(0.0, 0.0, 0.35), vec3(0.1, 0.1, 1.0), t * 4.0)
      : t < 0.5 ? mix(vec3(0.1, 0.1, 1.0), vec3(0.9, 0.1, 0.5), (t - 0.25) * 4.0)
      : t < 0.75 ? mix(vec3(0.9, 0.1, 0.5), vec3(1.0, 0.6, 0.0), (t - 0.5) * 4.0)
      : mix(vec3(1.0, 0.6, 0.0), vec3(1.0, 1.0, 0.7), (t - 0.75) * 4.0);
  }
  else if (jenis == 7) c = vec3(0.75, 0.95, 1.1) * pow(1.0 - l, 1.3);
  else if (jenis == 8) {
    // empat salinan dengan warna berbeda
    vec2 v = fract(u * 2.0);
    float k = step(0.5, u.x) + 2.0 * step(0.5, u.y);
    float t = floor(terang(ambil(v)) * 3.0 + 0.5) / 3.0;
    vec3 gelap = k < 0.5 ? vec3(.24, 0.0, .43) : k < 1.5 ? vec3(0.0, .27, .35) : k < 2.5 ? vec3(.43, 0.0, .16) : vec3(.08, .16, .5);
    vec3 muda = k < 0.5 ? vec3(1.0, .82, .24) : k < 1.5 ? vec3(1.0, .47, .67) : k < 2.5 ? vec3(.35, .9, .82) : vec3(1.0, .63, .24);
    c = mix(gelap, muda, t);
  }
  gl_FragColor = vec4(c, 1.0);
}`;

const kanvas = document.createElement("canvas");
const gl = kanvas.getContext("webgl", { alpha: false, antialias: false });
let lokasi = null, perluUnggah = true;

function siapkan() {
  if (!gl) return;
  const program = gl.createProgram();
  for (const [jenis, kode] of [[gl.VERTEX_SHADER, SHADER_TITIK], [gl.FRAGMENT_SHADER, SHADER_WARNA]]) {
    const s = gl.createShader(jenis);
    gl.shaderSource(s, kode);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return console.error(gl.getShaderInfoLog(s));
    gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return console.error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const pos = gl.getAttribLocation(program, "pos");
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
    gl.texParameteri(gl.TEXTURE_2D, k, v);
  lokasi = Object.fromEntries(["daerah", "piksel", "aspek", "jenis"].map(n => [n, gl.getUniformLocation(program, n)]));
  perluUnggah = true;
}
kanvas.addEventListener("webglcontextlost", e => { e.preventDefault(); lokasi = null; });
kanvas.addEventListener("webglcontextrestored", siapkan);
siapkan();

export const frameBaru = () => { perluUnggah = true; };

// gambar bagian (x,y,w,h) dari kamera ke ctx dengan filter nomor `jenis`
export function pakaiFilter(ctx, jenis, x, y, w, h) {
  if (w < 2 || h < 2) return;
  if (!jenis || !lokasi) return ctx.drawImage(bersih, x, y, w, h, x, y, w, h);
  if (kanvas.width !== bersih.width || kanvas.height !== bersih.height) {
    kanvas.width = bersih.width;
    kanvas.height = bersih.height;
  }
  if (perluUnggah) {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, bersih);
    perluUnggah = false;
  }
  const lebar = Math.min(kanvas.width, Math.ceil(w)), tinggi = Math.min(kanvas.height, Math.ceil(h));
  gl.viewport(0, kanvas.height - tinggi, lebar, tinggi);
  gl.uniform4f(lokasi.daerah, x / bersih.width, y / bersih.height, w / bersih.width, h / bersih.height);
  gl.uniform2f(lokasi.piksel, 1 / bersih.width, 1 / bersih.height);
  gl.uniform1f(lokasi.aspek, w / h);
  gl.uniform1i(lokasi.jenis, jenis);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  ctx.drawImage(kanvas, 0, 0, lebar, tinggi, x, y, w, h);
}
