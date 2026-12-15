// Service worker : l'app (et le son du piano) fonctionne hors connexion après la première visite.
const CACHE = 'plab-v4';
const SAMPLES = [];
for (let o = 1; o <= 7; o++) for (const n of ['C', 'Ds', 'Fs', 'A']) SAMPLES.push('samples/' + n + o + '.mp3');
SAMPLES.push('samples/C8.mp3');
const FILES = ['./', 'index.html', 'css/style.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png',
  'js/app.js', 'js/theory.js', 'js/voicings.js', 'js/harmony.js', 'js/rhythm.js', 'js/audio.js', 'js/svg.js', 'js/exercises.js', 'js/custom.js', 'js/midi.js', 'js/store.js', 'js/scales.js'].concat(SAMPLES);
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
// Échantillons : cache d'abord (ils ne changent jamais). Le reste : réseau d'abord pour recevoir les mises à jour.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (e.request.url.includes('/samples/')) { e.respondWith(caches.match(e.request).then(r => r || fetch(e.request))); return; }
  e.respondWith(fetch(e.request).then(r => {
    const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r;
  }).catch(() => caches.match(e.request)));
});
