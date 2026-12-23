// NavPer — guarda a app no telemóvel para abrir sem rede.
const VERSAO = 'np-2026-12-21-icone';
const ESSENCIAL = [
  './', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js',
  'https://cdn.jsdelivr.net/npm/@geoman-io/leaflet-geoman-free@2.17.0/dist/leaflet-geoman.css',
  'https://cdn.jsdelivr.net/npm/@geoman-io/leaflet-geoman-free@2.17.0/dist/leaflet-geoman.min.js'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => Promise.all(ESSENCIAL.map(u => c.add(new Request(u, {mode: u.startsWith('http') ? 'cors' : 'same-origin'})).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('np-') && k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;                       // envio de dados: sempre pela rede
  if (u.hostname.includes('script.google')) return;     // servidor de dados: pela rede
  if (u.hostname.includes('arcgisonline') || u.hostname.includes('dgterritorio') || u.hostname.includes('openstreetmap')) return; // imagens: tratadas na app
  const pagina = r.mode === 'navigate' || u.pathname.endsWith('/index.html');
  if (pagina) { // rede primeiro, sem cache do navegador (para receber logo versões novas), guardado se não houver rede
    e.respondWith(fetch(u.href, {cache: 'no-cache'}).then(res => { const cp = res.clone(); caches.open(VERSAO).then(c => c.put('./index.html', cp)); return res; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(VERSAO).then(c => c.put(r, cp)); } return res; })));
});
