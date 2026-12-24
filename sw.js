// NavPer — guarda a app no telemóvel para abrir sem rede.
const VERSAO = 'np-2026-12-24-rapido';
const ESSENCIAL = [
  './', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js',
  'https://cdn.jsdelivr.net/npm/@geoman-io/leaflet-geoman-free@2.17.0/dist/leaflet-geoman.css',
  'https://cdn.jsdelivr.net/npm/@geoman-io/leaflet-geoman-free@2.17.0/dist/leaflet-geoman.min.js'
];
/* páginas: abre logo a que está guardada e vai buscar a nova por trás; se for diferente, fica guardada e avisa quem está aberto */
function avisar(e) { return new Promise(r => setTimeout(r, 4000)).then(() => self.clients.matchAll({includeUncontrolled: true})).then(cs => cs.forEach(c => c.postMessage({novaVersao: self.registration.scope}))); }
async function servirPagina(e, url, chave, forcar) {
  const c = await caches.open(VERSAO), g = await c.match(chave), velho = g && g.clone();
  const rede = fetch(url, {cache: 'no-cache'}).then(async res => {
    if (!res.ok) return res;
    if (!velho) { await c.put(chave, res.clone()); return res; }
    const [a, b] = await Promise.all([velho.text(), res.clone().text()]);
    if (a !== b) { await c.put(chave, res.clone()); if (!forcar) e.waitUntil(avisar(e)); }
    return res;
  });
  if (!g) return rede;
  if (forcar) return rede.catch(() => g);
  e.waitUntil(rede.catch(() => {}));
  return g;
}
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
  if (r.mode === 'navigate' || u.origin === location.origin && /(\/|\.html)$/.test(u.pathname)) {
    const chave = './index.html';
    e.respondWith(servirPagina(e, u.href, chave, r.mode !== 'navigate' && (r.cache === 'no-store' || r.cache === 'reload'))); // o botão de atualizar pede sempre à rede
    return;
  }
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(VERSAO).then(c => c.put(r, cp)); } return res; })));
});
