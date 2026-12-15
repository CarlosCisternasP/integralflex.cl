// Netlify v2 Request API: automatically supplies the uncached Blobs context.
import { handler } from "../lib/erp-endpoint.mjs";

export default async function intake(request) {
  const event={httpMethod:request.method,rawUrl:request.url,headers:Object.fromEntries(request.headers)};
  if (request.method==="POST" && request.body) {
    const reader=request.body.getReader();
    const chunks=[];
    let size=0;
    try {
      while (true) {
        const {done,value}=await reader.read();
        if (done) break;
        size+=value.byteLength;
        if (size>8192) {
          await reader.cancel();
          return new Response('{"error":"Solicitud no disponible"}',{status:413,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
        }
        chunks.push(Buffer.from(value));
      }
      event.body=new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(Buffer.concat(chunks,size));
    } catch { return new Response('{"error":"Solicitud no disponible"}',{status:400,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}}); }
  }
  const result=await handler(event);
  return new Response(result.body,{status:result.statusCode,headers:result.headers});
}
