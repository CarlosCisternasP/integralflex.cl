// Medición propia de visitas de IntegralFlex. Solo funciona si la persona aceptó la analítica.
// No usa cookies: un identificador aleatorio en el navegador (12 meses) y otro por sesión (30 min).
(() => {
  'use strict';
  if (location.protocol !== 'https:' || !['integralflex.cl', 'www.integralflex.cl'].includes(location.hostname)) return;
  const CHOICE = 'ifx-analytics-choice-v1';
  const VID = 'ifx-vid-v1';
  const SID = 'ifx-sid-v1';
  const ENDPOINT = '/.netlify/functions/visit';
  const YEAR = 365 * 24 * 3600 * 1000;
  const IDLE = 30 * 60 * 1000;
  const started = Date.now();
  const events = [];
  let maxScroll = 0;
  let sent = false;
  let active = false;

  const uuid = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : null;
  const allowed = () => { try { return localStorage.getItem(CHOICE) === 'yes'; } catch (_) { return false; } };
  const secs = () => Math.round((Date.now() - started) / 1000);
  const clip = (v, n) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, n);

  function visitor() {
    try {
      const raw = JSON.parse(localStorage.getItem(VID) || 'null');
      if (raw && raw.id && Date.now() - raw.at < YEAR) return raw.id;
      const id = uuid(); if (!id) return null;
      localStorage.setItem(VID, JSON.stringify({ id, at: Date.now() }));
      return id;
    } catch (_) { return null; }
  }
  function session() {
    try {
      const raw = JSON.parse(sessionStorage.getItem(SID) || 'null');
      const now = Date.now();
      const id = raw && raw.id && now - raw.seen < IDLE ? raw.id : uuid();
      if (!id) return null;
      const landing = !(raw && raw.id === id);
      sessionStorage.setItem(SID, JSON.stringify({ id, seen: now }));
      return { id, landing };
    } catch (_) { return null; }
  }
  function forget() {
    try { localStorage.removeItem(VID); sessionStorage.removeItem(SID); } catch (_) {}
  }

  let ids = null;
  function campaign() {
    const q = new URLSearchParams(location.search);
    return { source: clip(q.get('utm_source'), 60), medium: clip(q.get('utm_medium'), 60), campaign: clip(q.get('utm_campaign'), 80) };
  }
  function refHost() {
    try { const u = new URL(document.referrer); return /^https?:$/.test(u.protocol) ? u.hostname.toLowerCase() : ''; } catch (_) { return ''; }
  }
  function add(type, detail) {
    if (!active || events.length >= 40) return;
    events.push({ t: type, s: secs(), ...detail });
  }
  function classify(a) {
    const href = a.getAttribute('href') || '';
    let url;
    try { url = new URL(href, location.href); } catch (_) { return null; }
    const label = clip(a.textContent || a.getAttribute('aria-label') || '', 60);
    if (/wa\.me|whatsapp/i.test(url.href)) return ['whatsapp', { l: label }];
    if (url.protocol === 'mailto:') return ['correo', { l: label }];
    if (/\.pdf$/i.test(url.pathname)) return ['manual', { h: url.pathname.slice(0, 120), l: label }];
    if (url.hostname === location.hostname) {
      if (url.pathname.startsWith('/disenos/')) return ['diseno', { h: url.pathname.slice(0, 120), l: label }];
      if (/[?&]prueba=/.test(url.search) || /prueba/i.test(label)) return ['prueba', { h: (url.pathname + url.search).slice(0, 120), l: label }];
      if (/cotiz/i.test(label + url.hash)) return ['cotizar', { l: label }];
      if (url.pathname !== location.pathname) return ['enlace', { h: url.pathname.slice(0, 120), l: label }];
      return null;
    }
    return ['salida', { h: url.hostname.slice(0, 80), l: label }];
  }
  function onClick(e) {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    const r = classify(a);
    if (r) add(r[0], r[1]);
  }
  function onScroll() {
    const doc = document.documentElement;
    const h = doc.scrollHeight - window.innerHeight;
    const pct = h > 0 ? Math.min(100, Math.round((window.scrollY / h) * 100)) : 100;
    if (pct > maxScroll) maxScroll = pct;
  }
  function payload() {
    return JSON.stringify({
      v: 1, vid: ids.vid, sid: ids.sid, landing: ids.landing,
      path: location.pathname.slice(0, 160), title: clip(document.title, 140),
      ref: refHost(), ...campaign(), dur: secs(), scroll: maxScroll,
      lang: clip(navigator.language, 12), events
    });
  }
  function flush() {
    if (!active || sent || !ids) return;
    sent = true;
    const body = payload();
    if (body.length > 7800) return;
    try {
      if (!(navigator.sendBeacon && navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'text/plain' })))) {
        fetch(ENDPOINT, { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(() => {});
      }
    } catch (_) {}
  }
  function start() {
    if (active || !allowed()) return;
    const vid = visitor(); const s = session();
    if (!vid || !s) return;
    ids = { vid, sid: s.id, landing: s.landing };
    active = true;
    document.addEventListener('click', onClick, true);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('ifx-veneti', (e) => add('veneti', { q: clip(e.detail && e.detail.q, 200) }));
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
    window.addEventListener('pagehide', flush);
    onScroll();
  }
  window.__ifxVisit = {
    ids: () => (active && ids ? { vid: ids.vid, sid: ids.sid } : null),
    mark: (type, label) => add(type === 'formulario' ? 'formulario' : 'evento', { l: clip(label, 40) })
  };
  window.addEventListener('ifx-consent', (e) => {
    if (e.detail === 'yes') start();
    else { active = false; events.length = 0; forget(); }
  });
  start();
})();
