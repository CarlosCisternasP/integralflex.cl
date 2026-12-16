// Recibe una vista de página de la medición propia (solo con consentimiento) y la deja en cola para el ERP.
// No guarda IP ni el agente de usuario completo: solo país/ciudad aproximados y tipo de dispositivo.
import { randomUUID } from "node:crypto";
import { getStore } from "@netlify/blobs";

const HOSTS = new Set(["integralflex.cl", "www.integralflex.cl"]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const TYPES = new Set(["whatsapp", "correo", "manual", "diseno", "prueba", "cotizar", "enlace", "salida", "veneti", "formulario", "evento"]);
const BOTS = /bot|crawl|spider|slurp|headless|lighthouse|preview|monitor|curl|python|wget/i;
const ok = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
const clean = (v, n) => typeof v === "string" ? v.replace(/[\x00-\x1F\x7F]/g, " ").replace(/\s+/g, " ").trim().slice(0, n) : "";
const int = (v, max) => Number.isFinite(v) ? Math.max(0, Math.min(max, Math.round(v))) : 0;

export default async function visit(request, context) {
  if (request.method !== "POST") return new Response(null, { status: 405 });
  let url;
  try { url = new URL(request.url); } catch { return ok(); }
  if (!HOSTS.has(url.hostname) || (process.env.CONTEXT && process.env.CONTEXT !== "production")) return ok();
  const origin = request.headers.get("origin");
  if (origin && !["https://integralflex.cl", "https://www.integralflex.cl"].includes(origin)) return ok();
  const ua = request.headers.get("user-agent") || "";
  if (!ua || BOTS.test(ua)) return ok();
  const text = await request.text().catch(() => "");
  if (!text || text.length > 8000) return ok();
  let d;
  try { d = JSON.parse(text); } catch { return ok(); }
  if (!d || d.v !== 1 || !UUID.test(d.vid || "") || !UUID.test(d.sid || "")) return ok();
  const path = clean(d.path, 160);
  if (!path.startsWith("/")) return ok();
  const events = (Array.isArray(d.events) ? d.events : []).slice(0, 40)
    .filter(e => e && TYPES.has(e.t))
    .map(e => ({ t: e.t, s: int(e.s, 86400), ...(e.h ? { h: clean(e.h, 120) } : {}), ...(e.l ? { l: clean(e.l, 60) } : {}), ...(e.q ? { q: clean(e.q, 200) } : {}) }));
  const geo = context && context.geo ? context.geo : {};
  const row = {
    id: randomUUID(), received_at: new Date().toISOString(),
    vid: d.vid, sid: d.sid, landing: d.landing === true,
    path, title: clean(d.title, 140), ref: clean(d.ref, 80).toLowerCase(),
    source: clean(d.source, 60), medium: clean(d.medium, 60), campaign: clean(d.campaign, 80),
    dur: int(d.dur, 86400), scroll: int(d.scroll, 100), lang: clean(d.lang, 12),
    device: /iPad|Tablet/i.test(ua) ? "tablet" : /Mobi|Android|iPhone/i.test(ua) ? "celular" : "computador",
    country: clean(geo.country && geo.country.name, 60), city: clean(geo.city, 60), events
  };
  try {
    const store = getStore({ name: "integralflex-erp-visits-v1", consistency: "eventual" });
    await store.setJSON("visit/" + row.id, row, { onlyIfNew: true });
  } catch {
    console.error("[visit] No se pudo guardar la vista");
  }
  return ok();
}
