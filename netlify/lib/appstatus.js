// Revisa qué aplicaciones de la suite están en línea en el servidor.
// Una app se considera inactiva si su URL responde 404, 5xx (p. ej. 502 de nginx cuando el servicio está apagado),
// no responde dentro del tiempo límite o falla la conexión. Las redirecciones (p. ej. al login) cuentan como activas.
const KB = require("../functions/kb.json");

const TIMEOUT_MS = 6000;
const TTL_MS = 3 * 60 * 1000;
// Apps que no se revisan (gratuitas) y siempre se muestran normales
const SKIP = new Set(["surfbigc"]);
// Apps marcadas a mano como "a pedido" aunque su URL responda (p. ej. alojadas fuera del servidor).
// También se pueden indicar en Netlify con la variable APPS_A_PEDIDO="marketflex,otra".
const FORCED_OFF = new Set(["marketflex", ...String(process.env.APPS_A_PEDIDO || "").split(",").map((s) => s.trim()).filter(Boolean)]);

const APPS = KB.products.filter((p) => p.app && !SKIP.has(p.slug)).map((p) => ({ slug: p.slug, name: p.name, url: p.app }));

let cache = null;

async function probe(url, slug) {
  if (FORCED_OFF.has(slug)) return { active: false, code: "a-pedido" };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { method: "GET", redirect: "manual", signal: ctrl.signal, headers: { "User-Agent": "IntegralFlex-StatusCheck/1.0" } });
    return { active: res.status < 400 || (res.status >= 400 && res.status < 404) || res.status === 405, code: res.status };
  } catch (e) {
    return { active: false, code: e.name === "AbortError" ? "timeout" : "error" };
  } finally {
    clearTimeout(timer);
  }
}

async function getStatus() {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.data;
  const results = await Promise.all(APPS.map(async (a) => ({ ...a, ...(await probe(a.url, a.slug)) })));
  const data = { checked: new Date().toISOString(), apps: {} };
  results.forEach((r) => (data.apps[r.slug] = { name: r.name, url: r.url, active: r.active, code: r.code }));
  cache = { at: Date.now(), data };
  return data;
}

module.exports = { getStatus, APPS };
