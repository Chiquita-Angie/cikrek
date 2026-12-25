// Hanya menyimpan pustaka dan model yang versinya tetap. File situs sendiri selalu diambil baru.
const SIMPANAN = "cikrek-model-1";
const AWALAN = [
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/",
  "https://cdn.jsdelivr.net/npm/three@0.170.0/",
  "https://storage.googleapis.com/mediapipe-models/"
];

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || !AWALAN.some(a => e.request.url.startsWith(a))) return;
  e.respondWith((async () => {
    const simpanan = await caches.open(SIMPANAN);
    const ada = await simpanan.match(e.request);
    if (ada) return ada;
    const r = await fetch(e.request);
    if (r.ok) simpanan.put(e.request, r.clone()).catch(() => {});
    return r;
  })());
});
