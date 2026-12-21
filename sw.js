// Offline cache for BI Copilot. Bump VERSION when files change so every installed copy updates.
const VERSION = "bicopilot-v4";
const FILES = ["assets/icons/favicon.png", "assets/icons/icon-192.png", "assets/icons/icon-512.png", "assets/icons/maskable-512.png", "assets/profile-square.jpg", "assets/profile.jpg", "assets/shots/ask.jpg", "assets/shots/dax.jpg", "assets/shots/designer.jpg", "assets/shots/docqa.jpg", "assets/shots/narrator.jpg", "assets/shots/perf.jpg", "content.js", "index.html", "lib/chart.umd.js", "lib/daxfmt.js", "lib/jszip.min.js", "lib/pbip-audit.js", "lib/pbip.js", "lib/samples.js", "lib/shared.css", "lib/shared.js", "lib/sql-wasm.js", "lib/sql-wasm.wasm", "lib/xlsx.full.min.js", "manifest.webmanifest", "tools/ask-your-data/index.html", "tools/dashboard-designer/index.html", "tools/dashboard-doc-qa/index.html", "tools/dashboard-doc-qa/sample-project.js", "tools/dax-copilot/index.html", "tools/index.html", "tools/performance-doctor/index.html", "tools/performance-doctor/sample-perf.js", "tools/report-narrator/index.html"];
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(["./", ...FILES]))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return; // AI calls and fonts go to the network
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
