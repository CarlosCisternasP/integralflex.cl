// GA4: el sitio funciona sin analítica. La etiqueta no se descarga sin aceptación.
(() => {
  'use strict';
  const id = 'G-BFXPQZTX0B';
  const key = 'ifx-analytics-choice-v1';
  const disableKey = 'ga-disable-' + id;
  const allowed = /^(\/|\/index\.html|\/(?:productos|servicios|hotelflex)\/[a-z0-9/-]+(?:\.html)?)$/;
  if (location.protocol !== 'https:' ||
      !['integralflex.cl', 'www.integralflex.cl'].includes(location.hostname) ||
      !allowed.test(location.pathname)) return;
  let choice = null;
  try { choice = localStorage.getItem(key); } catch (_) { /* No storage available. */ }
  if (!['yes', 'no'].includes(choice)) choice = null;
  let started = false;
  let panel;
  let control;
  function gtag() { window.dataLayer.push(arguments); }
  function startAnalytics() {
    window[disableKey] = false;
    if (started) {
      gtag('consent', 'update', { analytics_storage: 'granted' });
      sendPageView();
      return;
    }
    started = true;
    window.dataLayer = window.dataLayer || [];
    const consents = {
      analytics_storage: 'granted',
      ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'
    };
    gtag('consent', 'default', consents);
    gtag('js', new Date());
    gtag('config', id, {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_domain: 'none', cookie_prefix: 'ifx',
      ...pageContext()
    });
    const tag = document.createElement('script');
    tag.async = true;
    tag.referrerPolicy = 'no-referrer';
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(tag);
    sendPageView();
  }
  function pageContext() {
    let referrer = '';
    try {
      const origin = new URL(document.referrer);
      if (origin.protocol === 'https:' || origin.protocol === 'http:') referrer = origin.origin + '/';
    } catch (_) { /* Direct visit. */ }
    return {
      page_location: location.origin + location.pathname,
      page_referrer: referrer
    };
  }
  function sendPageView() { gtag('event', 'page_view', { send_to: id, ...pageContext() }); }
  // Conversiones: solo se envían con la analítica aceptada. No incluyen datos del formulario.
  function sendEvent(name, params) {
    if (!started || choice !== 'yes') return;
    gtag('event', name, { send_to: id, page_location: location.origin + location.pathname, ...params });
  }
  function appFromPath() {
    const m = location.pathname.match(/^\/(?:productos|hotelflex)\/([a-z0-9-]+)/);
    return m ? (location.pathname.startsWith('/hotelflex/') ? 'hotelflex' : m[1]) : 'sitio';
  }
  document.addEventListener('click', (e) => {
    const link = e.target.closest && e.target.closest('a[href]');
    if (!link) return;
    let url;
    try { url = new URL(link.href, location.href); } catch (_) { return; }
    if (url.hostname === 'wa.me' || url.hostname === 'api.whatsapp.com') {
      sendEvent('contacto_whatsapp', { app: appFromPath() });
    } else if (url.protocol === 'mailto:') {
      sendEvent('contacto_correo', { app: appFromPath() });
    } else if (url.origin === location.origin && url.searchParams.get('prueba')) {
      sendEvent('clic_prueba', { app: url.searchParams.get('prueba') });
    } else if (url.hostname === 'flexmusic.netlify.app') {
      sendEvent('clic_prueba', { app: 'flexmusic' });
    }
  }, true);
  window.addEventListener('ifx-lead', (e) => {
    const d = (e && e.detail) || {};
    sendEvent('generate_lead', { tipo: String(d.tipo || 'contacto').slice(0, 40), app: String(d.producto || '').slice(0, 60) });
  });
  function eraseAnalyticsCookies() {
    document.cookie.split(';').forEach(part => {
      const name = part.trim().split('=')[0];
      if (/^ifx_+ga(?:_|$)[A-Za-z0-9_]*$/.test(name)) {
        document.cookie = name + '=; Max-Age=0; Path=/; Secure; SameSite=Lax';
      }
    });
  }
  function save(next) {
    const previous = choice;
    choice = next;
    try { localStorage.setItem(key, next); } catch (_) { /* Current page only. */ }
    panel.hidden = true;
    try { window.dispatchEvent(new CustomEvent('ifx-consent', { detail: next })); } catch (_) {}
    if (control) control.focus({ preventScroll: true });
    if (next === 'yes') {
      if (previous !== 'yes' || !started) startAnalytics();
    } else {
      window[disableKey] = true;
      if (started) gtag('consent', 'update', { analytics_storage: 'denied' });
      eraseAnalyticsCookies();
    }
  }
  function mount() {
    if (document.getElementById('ifx-analytics-choice')) return;
    const style = document.createElement('style');
    style.textContent = '#ifx-analytics-choice{position:fixed;inset:auto 1rem 1rem auto;width:min(28rem,calc(100vw - 2rem));box-sizing:border-box;padding:1rem;z-index:10000;background:#fff;color:#10213e;border:1px solid #aebcce;border-radius:.75rem;box-shadow:0 4px 20px #0003;font:1rem/1.5 system-ui,sans-serif}#ifx-analytics-choice[hidden]{display:none}#ifx-analytics-choice p{margin:.5rem 0}#ifx-analytics-choice button,#ifx-analytics-control{font:inherit;cursor:pointer;border:1px solid #75879e;border-radius:.35rem;padding:.4rem .7rem;color:#10213e;background:#fff}#ifx-analytics-choice button{margin:.4rem .4rem 0 0}#ifx-analytics-control{margin:.75rem 1rem}';
    document.head.append(style);
    panel = document.createElement('section');
    panel.id = 'ifx-analytics-choice';
    panel.setAttribute('aria-label', 'Preferencias de analítica');
    panel.hidden = choice !== null;
    const title = document.createElement('strong');
    title.textContent = '¿Permites las cookies de analítica?';
    const desc = document.createElement('p');
    desc.textContent = 'Usamos Google Analytics y una medición propia de IntegralFlex para saber qué páginas y aplicaciones se visitan, no para publicidad. Si luego nos escribes, tu recorrido por el sitio se asocia a tu solicitud para atenderte mejor. Es opcional: puedes seguir navegando sin aceptar y cambiar tu decisión en Preferencias de analítica.';
    const privacy = document.createElement('a');
    privacy.href = 'https://policies.google.com/technologies/partner-sites?hl=es';
    privacy.textContent = 'Cómo usa Google estos datos';
    const own = document.createElement('a');
    own.href = '/privacidad/';
    own.textContent = 'Nuestra política de privacidad';
    const link = document.createElement('p');
    link.append(own, document.createTextNode(' · '), privacy);
    const no = document.createElement('button');
    no.type = 'button';
    no.textContent = 'No permitir';
    no.addEventListener('click', () => save('no'));
    const yes = document.createElement('button');
    yes.type = 'button';
    yes.textContent = 'Permitir';
    yes.addEventListener('click', () => save('yes'));
    panel.append(title, desc, link, no, yes);
    control = document.createElement('button');
    control.type = 'button';
    control.id = 'ifx-analytics-control';
    control.textContent = 'Preferencias de analítica';
    control.setAttribute('aria-controls', panel.id);
    control.addEventListener('click', () => { panel.hidden = false; no.focus(); });
    (document.querySelector('footer') || document.body).append(control);
    document.body.append(panel);
    if (choice === 'yes') startAnalytics();
    else window[disableKey] = true;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
