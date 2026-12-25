// Memisahkan orang dari latar, supaya efek bisa lewat di belakangnya
import { bersih } from "./kanvas.js";

const MODEL = "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite";

const topeng = document.createElement("canvas");
const tctx = topeng.getContext("2d");
const orang = document.createElement("canvas");
const octx = orang.getContext("2d");
let pemisah = null, piksel = null;

// gagal memuat tidak apa-apa: efek tetap jalan, hanya tidak lewat belakang
export async function siapkanPemisah(ImageSegmenter, vision) {
  const buat = delegate => ImageSegmenter.createFromOptions(vision, {
    baseOptions: { modelAssetPath: MODEL, delegate }, runningMode: "VIDEO",
    outputConfidenceMasks: true, outputCategoryMask: false
  });
  try { pemisah = await buat("GPU").catch(() => buat("CPU")); }
  catch (e) { console.warn("Pemisah latar tidak tersedia", e); }
}

// kembalikan kanvas berisi orangnya saja (sudah dicermin), atau null
export function potongOrang(video, now) {
  if (!pemisah) return null;
  let ada = false;
  pemisah.segmentForVideo(video, now, hasil => {
    const m = hasil.confidenceMasks.at(-1);
    const data = m.getAsFloat32Array();
    if (!piksel || topeng.width !== m.width || topeng.height !== m.height) {
      topeng.width = m.width;
      topeng.height = m.height;
      piksel = tctx.createImageData(m.width, m.height);
    }
    for (let i = 0; i < data.length; i++) {
      const a = Math.min(1, Math.max(0, (data[i] - 0.3) / 0.4)); // tepi dirapikan
      piksel.data[i * 4 + 3] = a * 255;
    }
    tctx.putImageData(piksel, 0, 0);
    ada = true;
  });
  if (!ada) return null;
  if (orang.width !== bersih.width || orang.height !== bersih.height) {
    orang.width = bersih.width;
    orang.height = bersih.height;
  }
  octx.globalCompositeOperation = "copy";
  octx.save();
  octx.scale(-1, 1);
  octx.drawImage(topeng, -orang.width, 0, orang.width, orang.height);
  octx.restore();
  octx.globalCompositeOperation = "source-in";
  octx.drawImage(bersih, 0, 0);
  octx.globalCompositeOperation = "source-over";
  return orang;
}
