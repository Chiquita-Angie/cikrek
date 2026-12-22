// Kamera, model deteksi tangan, dan ganti tab
import { GestureRecognizer, FaceLandmarker, FilesetResolver } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs";
import { layar, ctx, info, bersih, bctx, app } from "./kanvas.js";
import { prosesBingkai } from "./bingkai.js";
import { prosesGame } from "./game.js";
import { prosesBooth } from "./booth.js";
import { jepret } from "./jepret.js";

const PAKET = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
const MODEL = "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task";
const MODEL_TITIK = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const video = document.getElementById("video");

for (const tombol of document.querySelectorAll("[data-tab]")) {
  tombol.addEventListener("click", () => {
    app.tab = tombol.dataset.tab;
    tombol.blur(); // biar spasi gak mencet tombol ini lagi
    info.textContent = "";
    for (const el of document.querySelectorAll("[data-untuk]")) el.hidden = !el.dataset.untuk.split(" ").includes(app.tab);
    for (const t of document.querySelectorAll("[data-tab]")) t.classList.toggle("aktif", t === tombol);
    for (const p of document.querySelectorAll("[data-panduan]")) p.hidden = p.dataset.panduan !== app.tab;
  });
}

let peaceSejak = 0, peaceDipakai = false;

// di photobooth, tahan dua jari buat motret tanpa nyentuh laptop
function cekPeace(hasil, now) {
  const peace = hasil.gestures.some(g => g[0].categoryName === "Victory" && g[0].score > 0.6);
  if (!peace) { peaceSejak = 0; peaceDipakai = false; return; }
  peaceSejak ||= now;
  if (!peaceDipakai && now - peaceSejak > 700) { jepret(); peaceDipakai = true; }
}

async function mulai() {
  const vision = await FilesetResolver.forVisionTasks(PAKET + "/wasm");
  const pengenal = await GestureRecognizer.createFromOptions(vision, {
    baseOptions: { modelAssetPath: MODEL, delegate: "GPU" },
    runningMode: "VIDEO",
    numHands: 2,
    minHandDetectionConfidence: 0.6,
    minHandPresenceConfidence: 0.6,
    minTrackingConfidence: 0.6
  });

  const titikMuka = await FaceLandmarker.createFromOptions(vision, {
    baseOptions: { modelAssetPath: MODEL_TITIK, delegate: "GPU" },
    runningMode: "VIDEO",
    numFaces: 3
  });

  info.textContent = "Izinkan akses kamera";
  video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 } });
  await video.play();
  layar.width = bersih.width = video.videoWidth;
  layar.height = bersih.height = video.videoHeight;
  document.getElementById("jepret").disabled = false;

  let terakhir = -1;
  function putar() {
    if (video.currentTime !== terakhir) {
      terakhir = video.currentTime;
      const now = performance.now();
      const hasil = pengenal.recognizeForVideo(video, now);
      bctx.save();
      bctx.scale(-1, 1);
      bctx.drawImage(video, -layar.width, 0, layar.width, layar.height);
      bctx.restore();
      ctx.drawImage(bersih, 0, 0);
      if (app.tab === "game") prosesGame(hasil, titikMuka.detectForVideo(video, now).faceLandmarks[0], now);
      else if (app.tab === "filter") prosesBingkai(hasil, now);
      else {
        prosesBooth(titikMuka.detectForVideo(video, now).faceLandmarks, now);
        cekPeace(hasil, now);
      }
    }
    requestAnimationFrame(putar);
  }
  putar();
}

mulai().catch(e => {
  console.error(e);
  info.textContent = "Error: " + e.message;
});
