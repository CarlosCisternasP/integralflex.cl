// Función serverless de Netlify: recibe el formulario de contacto y envía el correo vía Resend.
// La API key vive aquí (lado servidor), nunca se expone al navegador.
// RESEND_API_KEY se define en Netlify (Project configuration > Environment variables), nunca en el código.
// Opcional: RESEND_AUDIENCE_ID para registrar como contacto a quienes piden una versión de prueba.

const RESEND_API_KEY = process.env.RESEND_API_KEY; // se define solo en Netlify (variable secreta)
const TO_EMAIL = "contacto@integralflex.cl";
const FROM_EMAIL = "IntegralFlex Web <contacto@integralflex.cl>"; // requiere dominio verificado en Resend

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Método no permitido" }) };
  }

  if (!RESEND_API_KEY) {
    console.error("Falta RESEND_API_KEY en las variables de entorno de Netlify");
    return { statusCode: 503, body: JSON.stringify({ error: "El formulario no está disponible en este momento. Escríbenos a contacto@integralflex.cl" }) };
  }

  let data;
  try {
    data = JSON.parse(event.body || "{}");
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: "JSON inválido" }) };
  }

  const { nombre, empresa, email, telefono, producto, mensaje, website, tipo } = data;
  const esPrueba = tipo === "prueba";

  // Honeypot anti-spam: campo oculto que los humanos dejan vacío
  if (website) return { statusCode: 200, body: JSON.stringify({ ok: true }) };

  if (!nombre || !email || !mensaje) {
    return { statusCode: 400, body: JSON.stringify({ error: "Nombre, email y mensaje son obligatorios" }) };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { statusCode: 400, body: JSON.stringify({ error: "Email inválido" }) };
  }

  const esc = (s) => String(s || "").replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[c]));

  const html = `
    <h2>${esPrueba ? "Solicitud de versión de prueba" : "Nuevo contacto"} desde integralflex.cl</h2>
    ${esPrueba ? `<p style="font-family:sans-serif;font-size:14px;background:#fff4ce;padding:10px;border-radius:6px"><strong>Acción:</strong> crear el contacto y habilitar una versión de prueba de <strong>${esc(producto)}</strong> (la aplicación está hoy apagada en el servidor: encenderla antes de entregar el acceso).</p>` : ""}
    <table cellpadding="6" style="border-collapse:collapse;font-family:sans-serif;font-size:14px">
      <tr><td><strong>Nombre</strong></td><td>${esc(nombre)}</td></tr>
      <tr><td><strong>Empresa</strong></td><td>${esc(empresa) || "-"}</td></tr>
      <tr><td><strong>Email</strong></td><td>${esc(email)}</td></tr>
      <tr><td><strong>Teléfono</strong></td><td>${esc(telefono) || "-"}</td></tr>
      <tr><td><strong>Producto de interés</strong></td><td>${esc(producto) || "-"}</td></tr>
    </table>
    <p style="font-family:sans-serif;font-size:14px"><strong>Mensaje:</strong><br>${esc(mensaje).replace(/\n/g, "<br>")}</p>
  `;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: [TO_EMAIL],
        reply_to: email,
        subject: `${esPrueba ? "[Solicitud de prueba] " : "[Web] "}${producto ? producto + " - " : ""}${nombre}${empresa ? " (" + empresa + ")" : ""}`,
        html,
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      console.error("Resend error:", res.status, err);
      return { statusCode: 502, body: JSON.stringify({ error: "No se pudo enviar el correo. Intenta nuevamente." }) };
    }

    try {
      const { enqueueContact } = await import("../lib/erp-queue.mjs");
      await enqueueContact(event, data);
    } catch {
      // No romper la recepción por correo ni registrar datos de la solicitud.
      console.error("[contact] No se pudo guardar la solicitud para el ERP");
    }

    // Solicitudes de prueba: confirmación al interesado y alta en la audiencia de Resend (si está configurada)
    if (esPrueba) {
      const confirm = `
        <div style="font-family:Segoe UI,Arial,sans-serif;font-size:15px;color:#1b1b1b;max-width:560px">
          <p>Hola ${esc(nombre)},</p>
          <p>Recibimos tu solicitud para probar <strong>${esc(producto)}</strong>.</p>
          <p>Nuestro equipo creará tu contacto y habilitará una <strong>versión de prueba</strong> para tu empresa. Te escribiremos a este correo con el enlace y los datos de acceso, normalmente dentro de un día hábil.</p>
          <p>La prueba es gratuita por 14 días, sin tarjeta de crédito ni permanencia.</p>
          <p>Saludos,<br>Equipo IntegralFlex Suites<br><a href="https://integralflex.cl">integralflex.cl</a></p>
        </div>`;
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: FROM_EMAIL, to: [email], reply_to: TO_EMAIL, subject: `Recibimos tu solicitud de prueba de ${producto || "IntegralFlex"}`, html: confirm }),
      }).catch((e) => console.error("Confirmación:", e));
      if (process.env.RESEND_AUDIENCE_ID) {
        const [first, ...rest] = String(nombre).trim().split(/\s+/);
        await fetch(`https://api.resend.com/audiences/${process.env.RESEND_AUDIENCE_ID}/contacts`, {
          method: "POST",
          headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
          body: JSON.stringify({ email, first_name: first || "", last_name: rest.join(" "), unsubscribed: false }),
        }).catch((e) => console.error("Audiencia:", e));
      }
    }

    return { statusCode: 200, body: JSON.stringify({ ok: true }) };
  } catch (e) {
    console.error(e);
    return { statusCode: 500, body: JSON.stringify({ error: "Error interno al enviar el correo" }) };
  }
};
