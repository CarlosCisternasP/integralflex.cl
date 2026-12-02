// Estado de las aplicaciones (en línea / a pedido) para el sitio y Veneti IA.
const { getStatus } = require("../lib/appstatus.js");

exports.handler = async () => {
  try {
    const data = await getStatus();
    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=60",
        "Netlify-CDN-Cache-Control": "public, durable, s-maxage=180, stale-while-revalidate=300",
      },
      body: JSON.stringify(data),
    };
  } catch (e) {
    console.error(e);
    return { statusCode: 500, body: JSON.stringify({ error: "No se pudo revisar el estado" }) };
  }
};
