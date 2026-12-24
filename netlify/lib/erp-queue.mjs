import { randomUUID } from "node:crypto";
import { connectLambda, getStore } from "@netlify/blobs";

const PRODUCTION_HOSTS = new Set(["integralflex.cl", "www.integralflex.cl"]);
export const ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const LIMITS = {nombre: 120, empresa: 140, email: 254, telefono: 48, producto: 140, mensaje: 3500};
const cap = (value, limit) => typeof value === "string" ? value.trim().replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "").slice(0, limit) : "";

export function isLiveRequest(event) {
  try {
    const url = new URL(event.rawUrl);
    return url.protocol === "https:" && PRODUCTION_HOSTS.has(url.hostname) &&
      (!process.env.CONTEXT || process.env.CONTEXT === "production");
  } catch { return false; }
}

export function openStore(event) {
  // v1 receives Blobs context through event; its only operation is a conditional write.
  if (event) connectLambda(event);
  return getStore({name: "integralflex-erp-intake-v1", consistency: event ? "eventual" : "strong",
    fetch: (url, init) => fetch(url, {...init, signal: AbortSignal.timeout(2500)})});
}

export function openVisitStore() {
  return getStore({name: "integralflex-erp-visits-v1", consistency: "strong",
    fetch: (url, init) => fetch(url, {...init, signal: AbortSignal.timeout(4000)})});
}

export function openChatStore(event) {
  if (event) connectLambda(event);
  return getStore({name: "integralflex-erp-chat-v1", consistency: event ? "eventual" : "strong",
    fetch: (url, init) => fetch(url, {...init, signal: AbortSignal.timeout(2500)})});
}

// Preguntas al asistente (ya sin correos, teléfonos ni RUT) para que la Veneti interna del ERP vea qué piden los visitantes.
export async function enqueueChat(event, item, store = null) {
  if (!isLiveRequest(event) || typeof item?.q !== "string" || !item.q.trim()) return false;
  const id = randomUUID();
  const record = {id, received_at: new Date().toISOString(), q: cap(item.q, 400).replace(/[\r\n\t]/g, " "), ok: item.ok !== false,
    p: Array.isArray(item.p) ? item.p.filter((x) => typeof x === "string").slice(0, 5).map((x) => cap(x, 40)) : [], f: item.f === true};
  await (store ?? openChatStore(event)).setJSON("chat/" + id, record, {onlyIfNew: true});
  return id;
}

export async function enqueueContact(event, data, store = null) {
  if (!isLiveRequest(event)) return false;
  const accepted = Object.fromEntries(Object.entries(LIMITS).map(([k,n])=>[k,k==="mensaje" ? cap(data[k],n) : cap(data[k],n).replace(/[\r\n\t]/g," ").trim()]));
  if (!accepted.nombre || !accepted.email || !accepted.mensaje) return false;
  const id = typeof data.erp_submission_id === "string" && ID_PATTERN.test(data.erp_submission_id)
    ? data.erp_submission_id : randomUUID();
  const tipo = data.tipo === "prueba" ? "prueba" :
    data.tipo === "cotizacion" || /^Solicito cotizaci[oó]n\s*:/i.test(accepted.mensaje) ? "cotizacion" : "contacto";
  const visit = {};
  if (typeof data.ifx_vid === "string" && ID_PATTERN.test(data.ifx_vid)) visit.visitor_id = data.ifx_vid;
  if (typeof data.ifx_sid === "string" && ID_PATTERN.test(data.ifx_sid)) visit.session_id = data.ifx_sid;
  // aviso/confirma: el ERP reenvía el correo si el sitio no pudo enviarlo (p. ej., cuota de Resend agotada).
  const record = {id, received_at: new Date().toISOString(), ...accepted, tipo, ...visit,
    aviso: "pendiente", confirma: tipo === "prueba" ? "pendiente" : "no"};
  const target = store ?? openStore(event);
  await target.setJSON("lead/"+id, record, {onlyIfNew:true});
  return {id, record, store: target};
}

// Marca en la cola qué correos sí salieron, para que el ERP no los repita.
export async function markSent(saved, sent) {
  if (!saved) return;
  const record = {...saved.record, ...sent};
  await saved.store.setJSON("lead/"+saved.id, record);
}
