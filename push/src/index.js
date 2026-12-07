/* Flux · servidor de avisos (Cloudflare Worker + Durable Object con SQLite)

   Por cada teléfono suscrito guarda SOLO: la suscripción push, su zona
   horaria, la hora preferida y las FECHAS en que hay algo que avisar.
   No guarda nombres de pagos ni montos: el push viaja vacío y la app del
   teléfono arma el aviso con sus propios datos guardados en el equipo.

   Rutas (todas con CORS para ALLOWED_ORIGINS):
     GET  /vapid        → { publicKey }   llave pública VAPID (se crea sola la 1.ª vez)
     POST /subscribe    → { subscription, tz, hour, dates[] }   alta o actualización
     POST /unsubscribe  → { endpoint }
     POST /test         → { endpoint }    envía un push de prueba ahora
     GET  /health       → { ok, subscribers }
   Cron (cada hora, minuto 5): envía un push a quien tenga una fecha hoy y ya
   sea su hora local. Un push por teléfono por día como máximo. */

const PUSH_HOSTS = [/(^|\.)fcm\.googleapis\.com$/, /(^|\.)android\.googleapis\.com$/, /(^|\.)push\.apple\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)notify\.windows\.com$/];
const MAX_SUBS = 50, MAX_DATES = 120, STALE_DAYS = 120;

const enc = s => new TextEncoder().encode(s);
const b64u = buf => { let s = ''; for (const b of new Uint8Array(buf)) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });
const isDay = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const cleanDates = d => Array.isArray(d) ? [...new Set(d.filter(isDay))].sort().slice(0, MAX_DATES) : [];
const cleanHour = h => Number.isInteger(+h) && +h >= 0 && +h <= 23 ? +h : 9;
function cleanTz(tz) { try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return tz; } catch (e) { return 'America/Mexico_City'; } }
function validEndpoint(endpoint) { try { const u = new URL(endpoint); return u.protocol === 'https:' && PUSH_HOSTS.some(re => re.test(u.hostname)); } catch (e) { return false; } }
async function keyFor(endpoint) { return 'sub:' + b64u(await crypto.subtle.digest('SHA-256', enc(endpoint))).slice(0, 32); }
export function localParts(date, tz) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(date).map(x => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hour: +p.hour % 24 };
}

export class PushHub {
  constructor(ctx, env) { this.storage = ctx.storage; this.env = env || {}; }

  async vapid() {
    let k = await this.storage.get('vapid');
    if (!k) {
      const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
      k = { jwk: await crypto.subtle.exportKey('jwk', pair.privateKey), pub: b64u(await crypto.subtle.exportKey('raw', pair.publicKey)), createdAt: new Date().toISOString() };
      await this.storage.put('vapid', k);
    }
    return k;
  }

  /* JWT VAPID (RFC 8292) firmado con ES256 */
  async authHeader(endpoint) {
    const k = await this.vapid();
    const key = await crypto.subtle.importKey('jwk', k.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
    const head = b64u(enc(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
    const body = b64u(enc(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: this.env.VAPID_SUBJECT || 'https://razek123.github.io/FLUX/' })));
    const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc(`${head}.${body}`));
    return `vapid t=${head}.${body}.${b64u(sig)}, k=${k.pub}`;
  }

  /* Push sin contenido: el service worker del teléfono decide qué mostrar */
  async push(sub) {
    try {
      const r = await fetch(sub.endpoint, { method: 'POST', headers: { TTL: '86400', Urgency: 'high', Authorization: await this.authHeader(sub.endpoint) }, body: new Uint8Array(0) });
      const status = r.status; try { await r.body?.cancel(); } catch (e) {}
      return status;
    } catch (e) { return 0; }
  }

  async fetch(request) {
    const url = new URL(request.url), path = url.pathname.replace(/\/+$/, '') || '/';
    const body = request.method === 'POST' ? await request.json().catch(() => ({})) : {};
    if (path === '/vapid' && request.method === 'GET') return json({ publicKey: (await this.vapid()).pub });
    if (path === '/health') return json({ ok: true, subscribers: (await this.storage.list({ prefix: 'sub:' })).size });
    if (path === '/tick' && request.method === 'POST') return json(await this.tick(new Date()));
    if (request.method !== 'POST') return json({ error: 'Ruta no encontrada' }, 404);

    if (path === '/subscribe') {
      const s = body.subscription || {};
      if (!validEndpoint(s.endpoint)) return json({ error: 'Suscripción no válida' }, 400);
      const key = await keyFor(s.endpoint), prev = await this.storage.get(key);
      if (!prev && (await this.storage.list({ prefix: 'sub:' })).size >= MAX_SUBS) return json({ error: 'Límite de dispositivos alcanzado' }, 429);
      const sub = { endpoint: s.endpoint, tz: cleanTz(body.tz), hour: cleanHour(body.hour), dates: cleanDates(body.dates), lastSent: prev ? prev.lastSent : null, seen: new Date().toISOString(), createdAt: prev ? prev.createdAt : new Date().toISOString() };
      await this.storage.put(key, sub);
      return json({ ok: true, dates: sub.dates.length, hour: sub.hour, tz: sub.tz });
    }
    if (path === '/unsubscribe') {
      if (!body.endpoint) return json({ error: 'Falta endpoint' }, 400);
      await this.storage.delete(await keyFor(body.endpoint));
      return json({ ok: true });
    }
    if (path === '/test') {
      const sub = body.endpoint && await this.storage.get(await keyFor(body.endpoint));
      if (!sub) return json({ error: 'Este teléfono no está suscrito' }, 404);
      const status = await this.push(sub);
      if (status === 404 || status === 410) await this.storage.delete(await keyFor(sub.endpoint));
      return json({ ok: status >= 200 && status < 300, status }, status >= 200 && status < 300 ? 200 : 502);
    }
    return json({ error: 'Ruta no encontrada' }, 404);
  }

  /* Cada hora: avisa a quien tenga una fecha hoy y ya haya llegado su hora */
  async tick(now) {
    const subs = await this.storage.list({ prefix: 'sub:' }), out = { checked: subs.size, sent: 0, removed: 0 };
    const stale = Date.now() - STALE_DAYS * 864e5;
    for (const [key, sub] of subs) {
      if (Date.parse(sub.seen) < stale) { await this.storage.delete(key); out.removed++; continue; }
      const { day, hour } = localParts(now, sub.tz);
      if (hour < sub.hour || sub.lastSent === day || !sub.dates.includes(day)) continue;
      const status = await this.push(sub);
      if (status === 404 || status === 410) { await this.storage.delete(key); out.removed++; continue; }
      if (status >= 200 && status < 300) { sub.lastSent = day; await this.storage.put(key, sub); out.sent++; }
    }
    return out;
  }
}

function cors(request, env, response) {
  const origin = request.headers.get('Origin') || '', allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  const h = new Headers(response.headers);
  if (allowed.includes(origin)) { h.set('Access-Control-Allow-Origin', origin); h.set('Vary', 'Origin'); h.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS'); h.set('Access-Control-Allow-Headers', 'Content-Type'); h.set('Access-Control-Max-Age', '86400'); }
  return new Response(response.body, { status: response.status, headers: h });
}
const hub = env => env.HUB.get(env.HUB.idFromName('main'));

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return cors(request, env, new Response(null, { status: 204 }));
    const url = new URL(request.url);
    if (url.pathname === '/' || url.pathname === '') return cors(request, env, json({ ok: true, service: 'Flux · avisos de pagos' }));
    if (url.pathname.replace(/\/+$/, '') === '/tick') return cors(request, env, json({ error: 'Ruta no encontrada' }, 404));
    return cors(request, env, await hub(env).fetch(request));
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(hub(env).fetch('https://flux-push/tick', { method: 'POST' }));
  }
};
