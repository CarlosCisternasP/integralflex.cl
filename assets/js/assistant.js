// Veneti IA — asistente de integralflex.cl: botón en el encabezado, barra en el hero y widget flotante que consulta /.netlify/functions/assistant
(function () {
  if (window.__ifxAssistant) return;
  window.__ifxAssistant = true;

  const ENDPOINT = "/.netlify/functions/assistant";
  const STORE = "ifx-assistant-v1";
  let openPanel = () => {};
  const SUGGEST = [
    "¿Qué aplicación me sirve para gestionar residuos?",
    "Tengo un restaurante, ¿qué me ofrecen?",
    "¿Cuánto cuesta para 10 usuarios?",
    "¿Qué incluye el soporte remoto?",
  ];

  const css = `
  .ifx-fab{position:fixed;right:20px;bottom:20px;z-index:9998;display:flex;align-items:center;gap:12px;padding:15px 24px 15px 18px;border:0;border-radius:999px;background:linear-gradient(135deg,#0078d4,#5b3cc4);color:#fff;font:700 17px/1 "Segoe UI",system-ui,sans-serif;box-shadow:0 6.4px 14.4px rgba(0,0,0,.18),0 1.2px 3.6px rgba(0,0,0,.14);cursor:pointer;transition:background .15s,transform .15s}
  .ifx-fab:hover{filter:brightness(1.08);transform:translateY(-1px)}
  .ifx-fab:focus-visible{outline:3px solid #9fd0ff;outline-offset:2px}
  .ifx-fab svg{flex:none}
  .ifx-fab .ifx-dot{width:8px;height:8px;border-radius:50%;background:#6ee7a8;box-shadow:0 0 0 3px rgba(110,231,168,.25)}
  .ifx-panel{position:fixed;right:20px;bottom:20px;z-index:9999;width:380px;max-width:calc(100vw - 32px);height:min(600px,calc(100vh - 40px));display:none;flex-direction:column;background:#fff;border:1px solid #e1dfdd;border-radius:12px;box-shadow:0 25.6px 57.6px rgba(0,0,0,.22),0 4.8px 14.4px rgba(0,0,0,.18);overflow:hidden;font:14px/1.5 "Segoe UI",system-ui,sans-serif;color:#1b1b1b}
  .ifx-panel.open{display:flex}
  .ifx-head{display:flex;align-items:center;gap:10px;padding:14px 14px 14px 16px;background:linear-gradient(135deg,#0b1f3a,#0f2b52);color:#fff}
  .ifx-avatar{width:38px;height:38px;border-radius:50%;background:linear-gradient(135deg,#0078d4,#5b3cc4);display:grid;place-items:center;flex:none}
  .ifx-head strong{display:block;font-size:17px;letter-spacing:.2px}
  .ifx-head span{display:block;font-size:12px;color:#c7d6ea}
  .ifx-x{margin-left:auto;background:transparent;border:0;color:#fff;cursor:pointer;padding:6px;border-radius:6px;line-height:0}
  .ifx-x:hover{background:rgba(255,255,255,.12)}
  .ifx-body{flex:1;overflow-y:auto;padding:16px;background:#faf9f8;display:flex;flex-direction:column;gap:10px}
  .ifx-msg{max-width:88%;padding:10px 12px;border-radius:10px;white-space:normal;word-wrap:break-word}
  .ifx-bot{align-self:flex-start;background:#fff;border:1px solid #edebe9}
  .ifx-user{align-self:flex-end;background:#0078d4;color:#fff}
  .ifx-msg p{margin:0 0 6px}.ifx-msg p:last-child{margin:0}
  .ifx-msg ul{margin:4px 0 6px;padding-left:18px}
  .ifx-msg a{color:#005a9e;text-decoration:underline}
  .ifx-user a{color:#fff}
  .ifx-src{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;padding-top:8px;border-top:1px solid #edebe9}
  .ifx-src a{font-size:12px;text-decoration:none;color:#005a9e;background:#eff6fc;border:1px solid #deecf9;border-radius:999px;padding:2px 9px}
  .ifx-src a:hover{background:#deecf9}
  .ifx-lead{display:grid;gap:6px;margin-top:10px;padding-top:10px;border-top:1px solid #edebe9;position:relative}
  .ifx-lead strong{font-size:13px;color:#0b1f3a}
  .ifx-lead input:not([type=checkbox]){border:1px solid #c8c6c4;border-radius:6px;padding:7px 9px;font:14px "Segoe UI",system-ui,sans-serif;color:#1b1b1b;background:#fff;min-width:0}
  .ifx-lead input:focus{outline:none;border-color:#0078d4;box-shadow:0 0 0 1px #0078d4}
  .ifx-lead label{font-size:12px;color:#605e5c;display:flex;gap:6px;align-items:flex-start}
  .ifx-lead button{border:0;border-radius:6px;background:#0078d4;color:#fff;font:600 14px "Segoe UI",system-ui,sans-serif;padding:8px;cursor:pointer}
  .ifx-lead button:disabled{background:#c8c6c4}
  .ifx-err{color:#a4262c;font-size:12px}
  .ifx-done{margin-top:10px;padding:8px 10px;border-radius:8px;background:#dff6dd;color:#0b5a1d;font-size:13px}
  .ifx-chips{display:flex;flex-wrap:wrap;gap:6px}
  .ifx-chip{border:1px solid #c7e0f4;background:#fff;color:#005a9e;border-radius:999px;padding:6px 11px;font:13px "Segoe UI",system-ui,sans-serif;cursor:pointer;text-align:left}
  .ifx-chip:hover{background:#eff6fc}
  .ifx-typing{display:inline-flex;gap:4px;padding:4px 0}
  .ifx-typing i{width:6px;height:6px;border-radius:50%;background:#8a8886;animation:ifxb 1s infinite ease-in-out}
  .ifx-typing i:nth-child(2){animation-delay:.15s}.ifx-typing i:nth-child(3){animation-delay:.3s}
  @keyframes ifxb{0%,80%,100%{opacity:.3;transform:translateY(0)}40%{opacity:1;transform:translateY(-3px)}}
  .ifx-form{display:flex;gap:8px;padding:12px;border-top:1px solid #edebe9;background:#fff}
  .ifx-form textarea{flex:1;resize:none;border:1px solid #c8c6c4;border-radius:8px;padding:9px 10px;font:14px/1.4 "Segoe UI",system-ui,sans-serif;max-height:110px;color:#1b1b1b;background:#fff}
  .ifx-form textarea:focus{outline:none;border-color:#0078d4;box-shadow:0 0 0 1px #0078d4}
  .ifx-send{border:0;border-radius:8px;background:#0078d4;color:#fff;width:42px;cursor:pointer;display:grid;place-items:center}
  .ifx-send:disabled{background:#c8c6c4;cursor:default}
  .ifx-foot{padding:0 12px 10px;background:#fff;font-size:11px;color:#8a8886;display:flex;justify-content:space-between;gap:8px}
  .ifx-foot button{background:none;border:0;color:#605e5c;font-size:11px;cursor:pointer;text-decoration:underline;padding:0}
  .vnt-nav{display:inline-flex;align-items:center;gap:9px;padding:10px 18px 10px 12px;margin-right:10px;border:0;border-radius:999px;background:linear-gradient(135deg,#0078d4,#5b3cc4);color:#fff;font:700 16px/1 "Segoe UI",system-ui,sans-serif;cursor:pointer;box-shadow:0 3.2px 7.2px rgba(0,0,0,.18);white-space:nowrap}
  .vnt-nav:hover{filter:brightness(1.08)}
  .vnt-nav:focus-visible,.vnt-bar button:focus-visible{outline:3px solid #9fd0ff;outline-offset:2px}
  .vnt-nav .vnt-spark{width:26px;height:26px;border-radius:50%;background:rgba(255,255,255,.18);display:grid;place-items:center}
  .vnt-nav small{font-weight:500;opacity:.85;font-size:13px}
  .hero-copy{min-width:0}
  .vnt-bar{margin:22px 0 4px;max-width:620px;min-width:0;width:100%}
  .vnt-bar form{min-width:0}
  .vnt-bar-title{display:flex;align-items:center;gap:10px;color:#fff;font:700 20px/1.2 "Segoe UI",system-ui,sans-serif;margin-bottom:10px}
  .vnt-bar-title span.vnt-badge{font:700 11px/1 "Segoe UI",system-ui,sans-serif;letter-spacing:.8px;background:linear-gradient(135deg,#0078d4,#5b3cc4);padding:5px 8px;border-radius:999px}
  .vnt-bar form{display:flex;gap:8px;background:#fff;border-radius:12px;padding:7px;box-shadow:0 6.4px 14.4px rgba(0,0,0,.25)}
  .vnt-bar input{flex:1;min-width:0;width:100%;border:0;outline:none;font:16px "Segoe UI",system-ui,sans-serif;padding:10px 10px;color:#1b1b1b;background:transparent}
  .vnt-bar button{border:0;border-radius:9px;background:linear-gradient(135deg,#0078d4,#5b3cc4);color:#fff;font:700 15px "Segoe UI",system-ui,sans-serif;padding:0 18px;cursor:pointer;white-space:nowrap}
  .vnt-bar .vnt-hints{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
  .vnt-bar .vnt-hints button{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.28);color:#fff;font:500 13px "Segoe UI",system-ui,sans-serif;padding:6px 11px;border-radius:999px}
  .vnt-bar .vnt-hints button:hover{background:rgba(255,255,255,.2)}
  @media (max-width:720px){.vnt-bar button[type=submit]{padding:0 12px}.vnt-bar input{font-size:15px}.vnt-nav small{display:none}.vnt-nav{padding:9px 14px 9px 10px;font-size:15px}.vnt-bar-title{font-size:18px}}
  @media (max-width:520px){.ifx-panel{right:0;bottom:0;width:100vw;max-width:100vw;height:100dvh;border-radius:0}.ifx-fab{right:16px;bottom:16px}.ifx-fab .ifx-lbl{display:none}.ifx-fab{padding:14px}}
  @media (prefers-reduced-motion:reduce){.ifx-typing i{animation:none}.ifx-fab{transition:none}}
  `;
  const st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

  const ICON_CHAT = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/></svg>';
  const ICON_BOT = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4M9 14h.01M15 14h.01"/></svg>';

  const fab = document.createElement("button");
  fab.className = "ifx-fab";
  fab.type = "button";
  fab.setAttribute("aria-label", "Abrir Veneti IA, asistente virtual");
  fab.innerHTML = ICON_CHAT + '<span class="ifx-lbl">Veneti IA</span><span class="ifx-dot" aria-hidden="true"></span>';

  const panel = document.createElement("section");
  panel.className = "ifx-panel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Veneti IA, asistente virtual de IntegralFlex");
  panel.innerHTML = `
    <div class="ifx-head"><div class="ifx-avatar">${ICON_BOT}</div><div><strong>Veneti IA</strong><span>Asistente de IntegralFlex Suites</span></div>
      <button class="ifx-x" type="button" aria-label="Cerrar Veneti IA"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div>
    <div class="ifx-body" aria-live="polite"></div>
    <form class="ifx-form"><label class="sr-only" for="ifxIn" style="position:absolute;left:-9999px">Tu pregunta</label>
      <textarea id="ifxIn" rows="1" maxlength="800" placeholder="Pregúntale a Veneti IA…"></textarea>
      <button class="ifx-send" type="submit" aria-label="Enviar"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/></svg></button></form>
    <div class="ifx-foot"><span>Veneti IA puede equivocarse. Los precios se confirman en la cotización.</span><button type="button" class="ifx-reset">Nueva conversación</button></div>`;
  document.body.append(fab, panel);
  // Si la página tiene el botón flotante de WhatsApp, el asistente se ubica sobre él
  const wa = document.querySelector(".whatsapp-float");
  if (wa && getComputedStyle(wa).display !== "none") fab.style.bottom = (wa.getBoundingClientRect().height + 32) + "px";

  const SPARK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M12 2l1.9 5.6L19.5 9.5l-5.6 1.9L12 17l-1.9-5.6L4.5 9.5l5.6-1.9z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/></svg>';
  const navActions = document.querySelector(".site-header .nav-actions");
  if (navActions) {
    const nb = document.createElement("button");
    nb.type = "button"; nb.className = "vnt-nav"; nb.setAttribute("data-assistant", "");
    nb.setAttribute("aria-label", "Pregúntale a Veneti IA");
    nb.innerHTML = '<span class="vnt-spark">' + SPARK + '</span>Veneti IA <small>· pregúntame</small>';
    navActions.prepend(nb);
  }
  const heroSlot = document.getElementById("veneti-hero");
  if (heroSlot) {
    heroSlot.className = "vnt-bar";
    heroSlot.innerHTML = '<div class="vnt-bar-title">' + SPARK.replace('width="16" height="16"', 'width="22" height="22"') + 'Pregúntale a Veneti IA <span class="vnt-badge">NUEVO</span></div>' +
      '<form><label for="vntIn" style="position:absolute;left:-9999px">Pregunta para Veneti IA</label><input id="vntIn" type="text" maxlength="800" placeholder="¿Qué aplicación necesita mi empresa?" autocomplete="off"><button type="submit">Preguntar</button></form>' +
      '<div class="vnt-hints">' + ["Tengo un restaurante", "Gestión de residuos", "Precios para 10 usuarios"].map((h) => '<button type="button" data-assistant="' + h + '">' + h + '</button>').join("") + '</div>';
    heroSlot.querySelector("form").addEventListener("submit", (e) => {
      e.preventDefault();
      const v = heroSlot.querySelector("input").value.trim();
      openPanel(); if (v) { ask(v); heroSlot.querySelector("input").value = ""; }
    });
  }

  const body = panel.querySelector(".ifx-body");
  const form = panel.querySelector(".ifx-form");
  const input = panel.querySelector("textarea");
  const send = panel.querySelector(".ifx-send");

  let history = [];
  try { history = JSON.parse(sessionStorage.getItem(STORE) || "[]"); } catch (e) { history = []; }
  const save = () => { try { sessionStorage.setItem(STORE, JSON.stringify(history.slice(-20))); } catch (e) {} };

  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  function md(text) {
    const lines = esc(text).split(/\n/);
    let html = "", inList = false;
    const inline = (s) => s
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
      .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>');
    for (const l of lines) {
      const m = l.match(/^\s*(?:[-•*]|\d+\.)\s+(.*)/);
      if (m) { if (!inList) { html += "<ul>"; inList = true; } html += "<li>" + inline(m[1]) + "</li>"; continue; }
      if (inList) { html += "</ul>"; inList = false; }
      if (l.trim()) html += "<p>" + inline(l) + "</p>";
    }
    if (inList) html += "</ul>";
    return html;
  }

  const FORM_TITLES = { prueba: "Solicitar prueba gratis", cotizacion: "Pedir cotización", contacto: "Que me contacten" };
  function leadForm(item) {
    const f = document.createElement("form");
    f.className = "ifx-lead";
    const prod = item.form.producto || "";
    f.innerHTML = '<strong>' + esc(FORM_TITLES[item.form.tipo] || FORM_TITLES.contacto) + (prod ? " · " + esc(prod) : "") + '</strong>' +
      '<input name="nombre" required maxlength="120" placeholder="Tu nombre" autocomplete="name" aria-label="Tu nombre">' +
      '<input name="empresa" maxlength="140" placeholder="Empresa" autocomplete="organization" aria-label="Empresa">' +
      '<input name="email" type="email" required maxlength="254" placeholder="Correo" autocomplete="email" aria-label="Correo">' +
      '<input name="telefono" maxlength="48" placeholder="Teléfono (opcional)" autocomplete="tel" aria-label="Teléfono">' +
      '<input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px">' +
      '<label><input type="checkbox" required><span>Acepto que IntegralFlex use estos datos para responder mi solicitud (<a href="/privacidad/" target="_blank" rel="noopener">privacidad</a>).</span></label>' +
      '<button type="submit">Enviar</button><small class="ifx-err" role="alert"></small>';
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = f.querySelector("button"); btn.disabled = true; btn.textContent = "Enviando…";
      const v = Object.fromEntries(new FormData(f));
      const asked = history.filter((m) => m.role === "user").slice(-3).map((m) => "- " + m.content).join("\n");
      const data = { nombre: v.nombre, empresa: v.empresa, email: v.email, telefono: v.telefono, producto: prod, tipo: item.form.tipo, website: v.website,
        mensaje: (item.form.tipo === "cotizacion" ? "Solicito cotización: " : "") + "Solicitud desde el chat de Veneti IA. Lo que consultó:\n" + asked.slice(0, 1500) };
      try { const ids = window.__ifxVisit && window.__ifxVisit.ids(); if (ids) { data.ifx_vid = ids.vid; data.ifx_sid = ids.sid; window.__ifxVisit.mark("formulario", data.tipo); } } catch (_) {}
      try {
        const res = await fetch("/.netlify/functions/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
        const out = await res.json().catch(() => ({}));
        if (!res.ok || !out.ok) throw new Error(out.error || "No se pudo enviar.");
        item.form.sent = true; save();
        const done = document.createElement("div");
        done.className = "ifx-done";
        done.textContent = "¡Listo, " + String(v.nombre).trim().split(/\s+/)[0] + "! Recibimos tu solicitud. El equipo te escribirá a " + v.email + (item.form.tipo === "prueba" ? " con el acceso a la prueba." : ".");
        f.replaceWith(done);
      } catch (err) {
        btn.disabled = false; btn.textContent = "Enviar";
        f.querySelector(".ifx-err").textContent = (err && err.message) || "No se pudo enviar. Escríbenos a contacto@integralflex.cl.";
      }
    });
    return f;
  }

  function bubble(role, text, sources, item) {
    const d = document.createElement("div");
    d.className = "ifx-msg " + (role === "user" ? "ifx-user" : "ifx-bot");
    if (role === "user") d.textContent = text; else d.innerHTML = md(text);
    if (sources && sources.length) {
      const s = document.createElement("div");
      s.className = "ifx-src";
      sources.forEach((x) => {
        const a = document.createElement("a");
        a.href = x.page; a.textContent = x.name; a.target = "_self";
        const b = document.createElement("a");
        b.href = x.manual; b.textContent = "Manual " + x.name; b.target = "_blank"; b.rel = "noopener";
        s.append(a, b);
      });
      d.appendChild(s);
    }
    if (item && item.form && !item.form.sent) d.appendChild(leadForm(item));
    body.appendChild(d);
    body.scrollTop = body.scrollHeight;
    return d;
  }

  function welcome() {
    body.innerHTML = "";
    bubble("assistant", "¡Hola! Soy **Veneti IA**, el asistente de IntegralFlex Suites. Puedo contarte qué hace cada aplicación, para qué rubro sirve, cómo se usa y cuánto cuesta. ¿En qué te ayudo?");
    const c = document.createElement("div");
    c.className = "ifx-chips";
    SUGGEST.forEach((q) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "ifx-chip"; b.textContent = q;
      b.onclick = () => ask(q);
      c.appendChild(b);
    });
    body.appendChild(c);
  }

  function render() {
    welcome();
    history.forEach((m) => bubble(m.role, m.content, m.sources, m));
  }

  let busy = false;
  async function ask(q) {
    q = (q || "").trim();
    if (!q || busy) return;
    busy = true; send.disabled = true;
    body.querySelector(".ifx-chips")?.remove();
    history.push({ role: "user", content: q });
    bubble("user", q);
    try { window.dispatchEvent(new CustomEvent("ifx-veneti", { detail: { q } })); } catch (_) {}
    input.value = ""; input.style.height = "";
    const t = document.createElement("div");
    t.className = "ifx-msg ifx-bot";
    t.innerHTML = '<span class="ifx-typing" aria-label="Escribiendo"><i></i><i></i><i></i></span>';
    body.appendChild(t); body.scrollTop = body.scrollHeight;
    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.map(({ role, content }) => ({ role, content })) }),
      });
      const data = await res.json().catch(() => ({}));
      t.remove();
      if (!res.ok || !data.answer) throw new Error(data.error || "No pude responder ahora. Escríbenos a contacto@integralflex.cl.");
      const item = { role: "assistant", content: data.answer, sources: data.sources || [], form: data.form && FORM_TITLES[data.form.tipo] ? { tipo: data.form.tipo, producto: String(data.form.producto || "").slice(0, 80) } : null };
      history.push(item);
      bubble("assistant", data.answer, data.sources, item);
    } catch (e) {
      t.remove();
      history.pop();
      bubble("assistant", e && e.name !== "TypeError" && e.message ? e.message : "No pude conectarme con el asistente. Revisa tu conexión o escríbenos a contacto@integralflex.cl.");
    }
    save();
    busy = false; send.disabled = false; input.focus();
  }

  const open = () => { panel.classList.add("open"); fab.style.display = "none"; if (!body.children.length) render(); setTimeout(() => input.focus(), 50); };
  const close = () => { panel.classList.remove("open"); fab.style.display = ""; fab.focus(); };
  openPanel = open;
  fab.onclick = open;
  panel.querySelector(".ifx-x").onclick = close;
  panel.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  panel.querySelector(".ifx-reset").onclick = () => { history = []; save(); render(); input.focus(); };
  form.addEventListener("submit", (e) => { e.preventDefault(); ask(input.value); });
  input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(input.value); } });
  input.addEventListener("input", () => { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 110) + "px"; });

  // Abrir desde cualquier enlace con data-assistant
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-assistant]");
    if (a) { e.preventDefault(); open(); const q = a.getAttribute("data-assistant"); if (q) ask(q); }
  });
})();
