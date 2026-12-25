// Kamera, model deteksi tangan, dan ganti tab
import { layar, ctx, info, bersih, bctx, app } from "./kanvas.js";
import { prosesBingkai } from "./bingkai.js";
import { bacaGame, gambarGame } from "./game.js";
import { siapkanPelari } from "./pelari.js";
import { prosesBooth, pakaiAksesori } from "./booth.js";
import { siapkan3D, panaskan3D } from "./muka3d.js";
import { jepret } from "./jepret.js";
import "./pemandu.js";
import { frameBaru } from "./efek.js";
import { REAKSI, picu, cekReaksi, butuhOrang, reaksiBelakang, reaksiDepan } from "./reaksi.js";
import { siapkanPemisah, potongOrang } from "./orang.js";

const PAKET = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
const PAKET_3D = "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js";
const MODEL = "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task";
const MODEL_TITIK = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const video = document.getElementById("video");

for (const tombol of document.querySelectorAll("[data-tab]")) {
  tombol.addEventListener("click", () => {
    if (app.motret) return; // jangan ganti mode saat hitung mundur
    app.tab = tombol.dataset.tab;
    tombol.blur(); // biar spasi gak mencet tombol ini lagi
    info.textContent = "";
    for (const el of document.querySelectorAll("[data-untuk]")) el.hidden = !el.dataset.untuk.split(" ").includes(app.tab);
    for (const t of document.querySelectorAll("[data-tab]")) t.classList.toggle("aktif", t === tombol);
    for (const p of document.querySelectorAll("[data-panduan]")) p.hidden = p.dataset.panduan !== app.tab;
  });
}

let telapakSejak = 0, telapakDipakai = false;

// di mode foto, tahan telapak terbuka buat motret tanpa nyentuh laptop
function cekTelapak(hasil, now) {
  const telapak = hasil.gestures.some(g => g[0].categoryName === "Open_Palm" && g[0].score > 0.6);
  if (!telapak) { telapakSejak = 0; telapakDipakai = false; return; }
  telapakSejak ||= now;
  if (!telapakDipakai && now - telapakSejak > 1000) { jepret(); telapakDipakai = true; }
}

const barisReaksi = document.getElementById("reaksi");
for (const r of REAKSI) {
  const tombol = document.createElement("button");
  tombol.title = r.nama;
  tombol.setAttribute("aria-label", "Efek " + r.nama);
  const ikon = document.createElement("canvas");
  ikon.width = ikon.height = 96;
  const c = ikon.getContext("2d");
  c.translate(48, 48);
  r.ikon(c, 36);
  tombol.append(ikon);
  tombol.addEventListener("click", () => { tombol.blur(); picu(r.id); });
  barisReaksi.append(tombol);
}

const menunggu = document.getElementById("menunggu");
const judul = menunggu.querySelector("strong");
const catatan = menunggu.querySelector(".catatan");
const ulang = document.getElementById("ulang");
ulang.addEventListener("click", () => location.reload());

function gagal(pesan) {
  menunggu.hidden = false;
  judul.textContent = "Kamera belum bisa nyala";
  catatan.textContent = pesan;
  ulang.hidden = false;
  document.getElementById("jepret").disabled = true;
}

function pesanError(e) {
  if (e.name === "NotAllowedError") return "Akses kamera ditolak. Izinkan kamera di pengaturan browser, lalu coba lagi.";
  if (e.name === "NotFoundError") return "Kamera tidak ditemukan di perangkat ini.";
  if (e.name === "NotReadableError") return "Kamera sedang dipakai aplikasi lain. Tutup dulu aplikasinya, lalu coba lagi.";
  if (e.name === "BrowserLama") return "Browser ini tidak bisa memakai kamera. Buka lewat Chrome atau Safari, bukan dari dalam aplikasi chat atau media sosial.";
  return "Gagal memuat. Cek koneksi internet, lalu coba lagi.";
}

// unduh model sambil melaporkan jumlah byte yang sudah masuk
async function unduh(url, lapor) {
  const r = await fetch(url);
  if (!r.ok) throw new Error("Unduhan gagal: " + r.status);
  if (!r.body) return new Uint8Array(await r.arrayBuffer());
  const potongan = [], pembaca = r.body.getReader();
  let jumlah = 0;
  for (;;) {
    const { done, value } = await pembaca.read();
    if (done) break;
    potongan.push(value);
    jumlah += value.length;
    lapor(jumlah);
  }
  return new Uint8Array(await new Blob(potongan).arrayBuffer());
}

// coba pakai GPU dulu, kalau perangkatnya tidak sanggup pindah ke CPU
async function buatModel(Kelas, vision, data, opsi) {
  const buat = delegate => Kelas.createFromOptions(vision, { ...opsi, baseOptions: { modelAssetBuffer: data.slice(), delegate }, runningMode: "VIDEO" });
  try { return await buat("GPU"); } catch (e) { console.warn("GPU gagal, pakai CPU", e); return buat("CPU"); }
}

async function nyalakanKamera() {
  if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: "BrowserLama" });
  video.srcObject = await navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" } });
  video.srcObject.getVideoTracks()[0].addEventListener("ended", () => gagal("Kamera terputus. Sambungkan lagi, lalu coba lagi."));
  await video.play();
}

async function mulai() {
  await nyalakanKamera(); // minta izin dulu, baru unduh yang berat
  judul.textContent = "Menyiapkan…";
  catatan.textContent = "Mengunduh pendeteksi tangan dan wajah. Pertama kali agak lama.";

  // dimuat di sini supaya tab tetap jalan walau internet/CDN bermasalah
  const { GestureRecognizer, FaceLandmarker, ImageSegmenter, FilesetResolver } = await import(PAKET + "/vision_bundle.mjs");

  const tigaD = import(PAKET_3D).catch(e => { console.warn("Aksesori 3D tidak tersedia", e); });
  const masuk = [0, 0];
  const lapor = i => n => { masuk[i] = n; judul.textContent = `Menyiapkan… ${((masuk[0] + masuk[1]) / 1048576).toFixed(1)} MB`; };
  const [dataTangan, dataMuka, vision] = await Promise.all([
    unduh(MODEL, lapor(0)), unduh(MODEL_TITIK, lapor(1)), FilesetResolver.forVisionTasks(PAKET + "/wasm")
  ]);
  const pengenal = await buatModel(GestureRecognizer, vision, dataTangan, { numHands: 2, minHandDetectionConfidence: 0.6, minHandPresenceConfidence: 0.6, minTrackingConfidence: 0.6 });
  const titikMuka = await buatModel(FaceLandmarker, vision, dataMuka, { numFaces: 3 });
  await siapkanPemisah(ImageSegmenter, vision);

  // tanpa WebGL, foto tetap jalan dan hanya aksesorinya yang tidak ada
  const THREE = await tigaD;
  if (THREE) try { siapkan3D(THREE, FaceLandmarker.FACE_LANDMARKS_TESSELATION); } catch (e) { console.warn("Aksesori 3D tidak tersedia", e); }

  // pemanasan selagi layar tunggu masih tampil: panggilan pertama tiap model lambat
  judul.textContent = "Sebentar lagi…";
  await new Promise(r => setTimeout(r, 50));
  bersih.width = video.videoWidth || 1280;
  bersih.height = video.videoHeight || 720;
  for (const panaskan of [() => titikMuka.detectForVideo(video, performance.now()), () => potongOrang(video, performance.now()), () => THREE && panaskan3D()])
    try { panaskan(); } catch (e) { console.warn("Pemanasan dilewati", e); }

  let terakhir = -1, ke = 0, tangan = null, wajah = [], errorBeruntun = 0;
  function satuFrame() {
    if (video.currentTime === terakhir || !video.videoWidth) return;
    terakhir = video.currentTime;
    // ukuran bisa berubah kalau HP diputar
    if (bersih.width !== video.videoWidth || bersih.height !== video.videoHeight) { bersih.width = video.videoWidth; bersih.height = video.videoHeight; }
    if (app.tab !== "game" && (layar.width !== bersih.width || layar.height !== bersih.height)) { layar.width = bersih.width; layar.height = bersih.height; }
    const now = performance.now();
    // frame disalin sebelum dideteksi, supaya gambar dan posisi aksesori berasal dari saat yang sama
    bctx.save();
    bctx.scale(-1, 1);
    bctx.drawImage(video, -bersih.width, 0, bersih.width, bersih.height);
    bctx.restore();
    // deteksi wajah dan tangan digilir, tidak di frame yang sama, supaya video tetap mulus
    ke++;
    const butuhTangan = app.tab === "filter" || ke % (app.tab === "game" ? 3 : 4) === 1;
    if (!tangan || butuhTangan) tangan = pengenal.recognizeForVideo(video, now);
    // selama memakai aksesori, muka dibaca tiap frame supaya aksesorinya tidak tertinggal
    if (app.tab !== "filter" && (ke % 2 === 0 || app.tab === "game" || pakaiAksesori())) wajah = titikMuka.detectForVideo(video, now).faceLandmarks;

    if (app.tab === "game") return bacaGame(tangan, wajah[0], now); // gambarnya diurus gambarGame
    frameBaru();
    ctx.drawImage(bersih, 0, 0);
    if (app.tab === "filter") prosesBingkai(tangan, now);
    else {
      reaksiBelakang(now, butuhOrang() ? potongOrang(video, now) : null);
      prosesBooth(wajah, now);
      cekReaksi(tangan, now);
      cekTelapak(tangan, now);
      reaksiDepan(now);
    }
    if (!menunggu.hidden && ulang.hidden) {
      menunggu.hidden = true;
      document.getElementById("jepret").disabled = false;
    }
  }
  function putar() {
    try { satuFrame(); if (app.tab === "game") gambarGame(performance.now()); errorBeruntun = 0; }
    catch (e) {
      // satu frame gagal tidak boleh menghentikan semuanya
      console.error(e);
      if (++errorBeruntun > 60) return gagal("Pendeteksinya berhenti. Coba muat ulang halaman.");
    }
    requestAnimationFrame(putar);
  }
  putar();
}

siapkanPelari().catch(e => console.warn("Gambar pelari gagal dimuat", e));

// simpan pustaka dan model di perangkat supaya kunjungan berikutnya cepat
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

mulai().catch(e => {
  console.error(e);
  gagal(pesanError(e));
});
