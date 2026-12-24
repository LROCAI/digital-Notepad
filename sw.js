// Digital Notepad – Offline-Cache. Bei jeder neuen Version VERSION erhöhen.
const VERSION = 'nb-2027-02-j';
const OCR = 'nb-ocr-1', OCR_FILE = /\/ocr-(modell\.onnx|ort\.mjs|ort-wasm\.mjs|ort\.wasm|woerter\.txt)$/;   // grosse Dateien der Texterkennung bleiben bei Updates erhalten
const SHELL = ['./', 'index.html', 'config.js', 'app-blau.webmanifest', 'vendor/msal-browser.min.js', 'vendor/pdf.min.js', 'vendor/pdf.worker.min.js', 'rl-blau-icon-192.png', 'rl-blau-icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, {cache:'reload'})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSION && x !== OCR).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  const same = url.origin === location.origin, font = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!same && !font) return;                                   // Microsoft-Login und OneDrive nie cachen
  if (same && (req.mode === 'navigate' || /(index\.html|config\.js|app-blau\.webmanifest)$/.test(url.pathname))) {
    e.respondWith(fetch(req, {cache:'no-cache'}).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put(req, c)); return r; }).catch(() => caches.match(req).then(r => r || caches.match('index.html'))));
    return;
  }
  if (same && OCR_FILE.test(url.pathname)) {
    e.respondWith(caches.open(OCR).then(c => c.match(url.pathname).then(hit => hit || fetch(req).then(r => { if (r.ok) e.waitUntil(c.put(url.pathname, r.clone()).catch(() => {})); return r; }))));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(VERSION).then(x => x.put(req, c)); } return r; })));
});
