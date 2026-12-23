// Aplicaciones a pedido: si una app está apagada en el servidor, sus enlaces llevan al formulario
// para solicitar una versión de prueba, y el formulario queda listo con el producto y el mensaje.
(function () {
  const NAMES = {"logisdesk":"LogistiDesk Pro","certidesk":"DocumentDesk","crmdesk-pro":"CRMDesk Pro","respelcore":"RespelCore","protocol-controller":"Protocol Controller","transportflex":"TransportFlex","labdesk-pro":"LabDesk Pro","serviceflex":"ServiceDesk Pro","automateflex":"ApprovalDesk Pro","cuentaclara":"Rindex Pro","hotelflex":"PMS-HotelFlex","ferretflex":"FerretFlex","flexmarket":"FlexMarket Chile","surfbigc":"Surf Big-C","fishcool":"FishCool","marketflex":"MarketFlex","legalflex":"LegalFlex"};
  const form = document.getElementById("contactForm");
  const inSub = /\/productos\//.test(location.pathname);
  const formUrl = (slug) => (inSub ? "../index.html" : "") + "?prueba=" + encodeURIComponent(slug) + "#contacto";

  const css = `
  .trial-note{display:flex;gap:12px;align-items:flex-start;margin:0 0 16px;padding:14px 16px;border-radius:10px;background:#eff6fc;border:1px solid #c7e0f4;color:#1b1b1b;font-size:14.5px;line-height:1.5}
  .trial-note svg{flex:none;margin-top:2px;color:#0078d4}
  .trial-note strong{color:#004e8c}
  a.on-request{cursor:pointer}
  a.card-url.on-request{color:#0078d4;font-weight:600}
  a.card-url.on-request::before{content:"🔒 ";}
  `;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  function prefill(slug, scroll) {
    if (!form) return;
    const name = NAMES[slug]; if (!name) return;
    form.dataset.intent = "prueba";
    const sel = form.querySelector("select[name=producto]");
    if (sel) sel.value = name;
    const msg = form.querySelector("textarea[name=mensaje]");
    if (msg && (!msg.value.trim() || msg.dataset.auto === "1" || msg.dataset.auto === "quote")) {
      msg.value = "Hola, quiero probar " + name + ". Por favor creen mi contacto y habilítenme una versión de prueba para mi empresa.";
      msg.dataset.auto = "1";
    }
    let tipo = form.querySelector("input[name=tipo]");
    if (!tipo) { tipo = document.createElement("input"); tipo.type = "hidden"; tipo.name = "tipo"; form.appendChild(tipo); }
    tipo.value = "prueba";
    let note = form.querySelector(".trial-note");
    if (!note) {
      note = document.createElement("div"); note.className = "trial-note"; note.setAttribute("role", "note");
      const grid = form.querySelector(".form-grid"); grid ? grid.before(note) : form.prepend(note);
    }
    note.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>' +
      "<div><strong>" + name + " se habilita a pedido.</strong> Completa este formulario: crearemos tu contacto y te habilitaremos una <strong>versión de prueba</strong> con acceso para tu empresa, gratis por 14 días. Te enviaremos el enlace y los datos de acceso por correo.</div>";
    if (scroll) document.getElementById("contacto")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function clearTrial() {
    if (!form) return;
    delete form.dataset.intent;
    form.querySelector(".trial-note")?.remove();
    const t = form.querySelector("input[name=tipo]"); if (t) t.value = "";
    const msg = form.querySelector("textarea[name=mensaje]"); if (msg) delete msg.dataset.auto;
  }
  window.__ifxTrial = { prefill, clearTrial };

  let offSlugs = new Set();
  if (form) {
    const sel = form.querySelector("select[name=producto]");
    const msg = form.querySelector("textarea[name=mensaje]");
    msg?.addEventListener("input", () => { delete msg.dataset.auto; });
    sel?.addEventListener("change", () => {
      if (form.dataset.intent === "cotizacion") return;
      const slug = Object.keys(NAMES).find((k) => NAMES[k] === sel.value);
      if (slug && offSlugs.has(slug)) prefill(slug, false); else if (form.querySelector(".trial-note")) clearTrial();
    });
    const q = new URLSearchParams(location.search).get("prueba");
    if (q && NAMES[q]) { prefill(q, false); setTimeout(() => document.getElementById("contacto")?.scrollIntoView({ block: "start" }), 300); }
  }

  const norm = (u) => { try { const x = new URL(u, location.href); return (x.origin + x.pathname).replace(/\/+$/, "").toLowerCase(); } catch (e) { return ""; } };

  fetch("/.netlify/functions/app-status").then((r) => (r.ok ? r.json() : null)).then((st) => {
    if (!st || !st.apps) return;
    const off = Object.entries(st.apps).filter(([, a]) => !a.active).map(([slug, a]) => ({ slug, base: norm(a.url) }));
    offSlugs = new Set(off.map((o) => o.slug));
    if (!off.length) return;
    document.querySelectorAll("a[href^='http']").forEach((a) => {
      const h = norm(a.href);
      const hit = off.find((o) => o.base && (h === o.base || h.startsWith(o.base + "/")));
      if (!hit) return;
      a.href = formUrl(hit.slug);
      a.removeAttribute("target"); a.removeAttribute("rel");
      a.classList.add("on-request");
      a.title = NAMES[hit.slug] + " se habilita a pedido: solicita una versión de prueba";
      if (a.classList.contains("card-url") || /^[\w.-]+\.[a-z]{2,}(\/\S*)?$/i.test(a.textContent.trim())) a.textContent = "Acceso a pedido · solicitar prueba";
      else if (/abrir|acceder|ingresar|ir a/i.test(a.textContent)) a.textContent = "Solicitar versión de prueba";
      if (form) a.addEventListener("click", (e) => { e.preventDefault(); prefill(hit.slug, true); history.replaceState(null, "", "?prueba=" + hit.slug + "#contacto"); });
    });
  }).catch(() => {});
})();
