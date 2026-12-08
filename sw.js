/* Flux · Service Worker
   Cambia VERSION cada vez que publiques una actualización para que
   los teléfonos descarguen los archivos nuevos. */
const VERSION = 'flux-v2.5.0';
const DATA = 'flux-data'; // agenda de avisos que deja la app (no se borra al actualizar)
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png', './icons/favicon-32.png', './icons/badge-96.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== DATA).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  /* La app (HTML): primero red para recibir actualizaciones; sin conexión, la copia guardada */
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put('./index.html', copy)); return res; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  /* Íconos y demás: primero caché */
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return res; })));
});

/* ---------- Avisos de pagos ----------
   La app guarda en Cache Storage (flux-data/agenda.json) los pagos pendientes
   de los próximos 45 días. Aquí se revisan y se avisa una sola vez por etapa:
   'pre' (N días antes), 'today' (el día que vence) y 'over' (vencido, hasta 3 días). */
const pad = n => String(n).padStart(2, '0');
const isoDay = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dayDiff = (a, b) => { const [y1, m1, d1] = a.split('-').map(Number), [y2, m2, d2] = b.split('-').map(Number); return Math.round((new Date(y1, m1 - 1, d1) - new Date(y2, m2 - 1, d2)) / 864e5); };
async function readJSON(cache, key, fallback) { try { const r = await cache.match(key); return r ? await r.json() : fallback; } catch (e) { return fallback; } }
async function checkDue() {
  const cache = await caches.open(DATA), agenda = await readJSON(cache, 'agenda.json', null);
  if (!agenda || !Array.isArray(agenda.items)) return 0;
  const today = isoDay(new Date()), sent = await readJSON(cache, 'notified.json', {}), oldest = isoDay(new Date(Date.now() - 60 * 864e5));
  for (const k of Object.keys(sent)) if (sent[k] < oldest) delete sent[k];
  let shown = 0, badge = 0;
  for (const it of agenda.items) {
    const n = dayDiff(it.due, today);
    if (n <= 0) badge++;
    if (!agenda.enabled || shown >= 5) continue;
    const phase = n < 0 ? (n >= -3 ? 'over' : null) : n === 0 ? 'today' : n <= (agenda.days || 0) ? 'pre' : null;
    if (!phase || sent[it.id + ':' + phase]) continue;
    const when = n < 0 ? `venció hace ${-n} día${n === -1 ? '' : 's'}` : n === 0 ? 'vence hoy' : n === 1 ? 'vence mañana' : `vence en ${n} días`;
    await self.registration.showNotification(`${it.title} ${when}`, {
      body: (agenda.masked ? '' : it.amount + ' · ') + 'Toca para registrar el pago',
      icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', tag: 'flux-' + it.id, renotify: true,
      data: { url: './?pay=' + encodeURIComponent(it.id) }
    });
    sent[it.id + ':' + phase] = today; shown++;
  }
  await cache.put('notified.json', new Response(JSON.stringify(sent), { headers: { 'content-type': 'application/json' } }));
  try { if (self.navigator.setAppBadge) { if (badge) await self.navigator.setAppBadge(badge); else await self.navigator.clearAppBadge(); } } catch (e) {}
  return shown;
}
self.addEventListener('periodicsync', e => { if (e.tag === 'flux-due') e.waitUntil(checkDue()); });

/* Push del servidor de avisos (llega vacío). iPhone y Chrome exigen mostrar
   siempre un aviso: si no hay pagos nuevos que avisar, se muestra un resumen. */
self.addEventListener('push', e => {
  e.waitUntil((async () => {
    const shown = await checkDue();
    if (shown) return;
    const cache = await caches.open(DATA), agenda = await readJSON(cache, 'agenda.json', null), today = isoDay(new Date());
    const pending = agenda && Array.isArray(agenda.items) ? agenda.items.filter(it => dayDiff(it.due, today) <= 0) : [];
    await self.registration.showNotification(pending.length ? `Tienes ${pending.length} pago${pending.length === 1 ? '' : 's'} pendiente${pending.length === 1 ? '' : 's'}` : 'Flux · avisos activos', {
      body: pending.length ? 'Toca para revisarlos en Flux.' : 'Tus avisos funcionan. No hay pagos por avisar ahora.',
      icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', tag: 'flux-info', data: { url: './?tab=reminders' }
    });
  })());
});
/* Si el navegador renueva la suscripción, se vuelve a registrar en el servidor */
self.addEventListener('pushsubscriptionchange', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(DATA), cfg = await readJSON(cache, 'push.json', null);
    if (!cfg || !cfg.server) return;
    const key = e.oldSubscription && e.oldSubscription.options && e.oldSubscription.options.applicationServerKey;
    const sub = e.newSubscription || (key ? await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }) : null);
    if (!sub) return;
    await fetch(cfg.server + '/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subscription: sub.toJSON(), tz: cfg.tz, hour: cfg.hour, dates: cfg.dates }) });
  })());
});
self.addEventListener('message', e => { if (e.data && e.data.type === 'flux-check') e.waitUntil(checkDue()); });

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const open = list.find(c => c.url.startsWith(self.registration.scope));
    return open ? open.focus().then(c => c.navigate(url)) : self.clients.openWindow(url);
  }));
});
