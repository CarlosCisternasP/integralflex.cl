import { createPublicKey, randomUUID, verify } from "node:crypto";
import { ID_PATTERN, isLiveRequest, openChatStore, openStore, openVisitStore } from "./erp-queue.mjs";

const BUILD_PUBLIC_KEY = "MCowBQYDK2VwAyEALiC0oPGPYihNfXOcP/QbaIQl1tZfWlfo8THi3eivR2w="; // Public Ed25519 PEM/SPKI can be set here or via Functions env.
const PREFIX = "IFX-ERP-INTAKE-V1";
const HEADERS = {"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
const response = (statusCode, payload) => ({statusCode,headers:HEADERS,body:JSON.stringify(payload)});
const error = (statusCode) => response(statusCode,{error:statusCode===401?"No autorizado":"Solicitud no disponible"});
const header = (event,name) => Object.entries(event.headers||{}).find(([k])=>k.toLowerCase()===name)?.[1];

function readKey(raw) {
  const value = (raw || "").trim().replace(/\\n/g, "\n");
  if (!value) return null;
  try {
    const key = value.startsWith("-----BEGIN PUBLIC KEY-----") ? createPublicKey(value)
      : createPublicKey({key:Buffer.from(value,"base64"),format:"der",type:"spki"});
    return key.asymmetricKeyType === "ed25519" ? key : null;
  } catch { return null; }
}

function signedBody(event, key, now) {
  const timestamp = header(event,"x-ifx-timestamp"), signature = header(event,"x-ifx-signature");
  if (!key || typeof timestamp!=="string" || !/^\d{10}$/.test(timestamp) ||
      Math.abs(Math.floor(now/1000)-Number(timestamp))>90 ||
      typeof signature!=="string" || !/^[0-9A-Za-z_-]{86}$/.test(signature) ||
      typeof event.body!=="string" || event.body.length>8192 || event.isBase64Encoded) return null;
  const bytes = Buffer.from(event.body,"utf8");
  if (bytes.length>8192) return null;
  const prefix = Buffer.from(PREFIX+"\n"+timestamp+"\n");
  try {
    return verify(null,Buffer.concat([prefix,bytes]),key,Buffer.from(signature,"base64url")) ? event.body : null;
  } catch { return null; }
}

export const makeHandler = ({storeFactory=()=>openStore(), visitStoreFactory=()=>openVisitStore(), chatStoreFactory=()=>openChatStore(), publicKey=()=>process.env.IFX_ERP_INTAKE_PUBKEY||BUILD_PUBLIC_KEY, now=Date.now}={}) => async (event) => {
  if (event.httpMethod!=="POST") return error(405);
  if (!isLiveRequest(event)) return error(404);
  const body = signedBody(event,readKey(publicKey()),now());
  if (body===null) return error(401);
  let query;
  try { query=JSON.parse(body); } catch { return error(400); }
  if (!query || Array.isArray(query) || typeof query!=="object") return error(400);
  if (query.op==="ack" && (!Array.isArray(query.ids)||!query.ids.length||query.ids.length>20||
      !query.ids.every(id=>typeof id==="string"&&ID_PATTERN.test(id)))) return error(400);
  if (query.op==="ack_visits" && (!Array.isArray(query.ids)||!query.ids.length||query.ids.length>100||
      !query.ids.every(id=>typeof id==="string"&&ID_PATTERN.test(id)))) return error(400);
  if (query.op==="ack_chat" && (!Array.isArray(query.ids)||!query.ids.length||query.ids.length>100||
      !query.ids.every(id=>typeof id==="string"&&ID_PATTERN.test(id)))) return error(400);
  if (!["pull","ack","probe","pull_visits","ack_visits","pull_chat","ack_chat"].includes(query.op)) return error(400);

  try {
    if (query.op==="pull_visits" || query.op==="ack_visits") {
      const visits=visitStoreFactory(event);
      if (query.op==="ack_visits") {
        await Promise.all([...new Set(query.ids)].map(id=>visits.delete("visit/"+id)));
        return response(200,{ok:true});
      }
      const keys=[];
      for await (const page of visits.list({prefix:"visit/",paginate:true})) {
        for (const row of page.blobs) if (ID_PATTERN.test(row.key.slice(6))) keys.push(row.key);
        if (keys.length>=100) break;
      }
      const values=await Promise.all(keys.slice(0,100).map(k=>visits.get(k,{type:"json",consistency:"strong"})));
      return response(200,{items:values.filter(Boolean)});
    }
    if (query.op==="pull_chat" || query.op==="ack_chat") {
      const chat=chatStoreFactory(event);
      if (query.op==="ack_chat") {
        await Promise.all([...new Set(query.ids)].map(id=>chat.delete("chat/"+id)));
        return response(200,{ok:true});
      }
      const keys=[];
      for await (const page of chat.list({prefix:"chat/",paginate:true})) {
        for (const row of page.blobs) if (ID_PATTERN.test(row.key.slice(5))) keys.push(row.key);
        if (keys.length>=100) break;
      }
      const values=await Promise.all(keys.slice(0,100).map(k=>chat.get(k,{type:"json",consistency:"strong"})));
      return response(200,{items:values.filter(Boolean)});
    }
    const store=storeFactory(event);
    if (query.op==="pull") {
      const keys=[];
      for await (const page of store.list({prefix:"lead/",paginate:true})) {
        for (const row of page.blobs) if (ID_PATTERN.test(row.key.slice(5))) keys.push(row.key);
        if (keys.length>=20) break;
      }
      const values=await Promise.all(keys.slice(0,20).map(k=>store.get(k,{type:"json", consistency:"strong"})));
      return response(200,{items:values.filter(Boolean)});
    }
    if (query.op==="ack") {
      await Promise.all([...new Set(query.ids)].map(id=>store.delete("lead/"+id)));
      return response(200,{ok:true});
    }
    const key="probe/"+randomUUID();
    await store.setJSON(key,{fixture:true},{onlyIfNew:true});
    try {
      const value=await store.get(key,{type:"json",consistency:"strong"});
      if (value?.fixture!==true) throw Error("probe");
    } finally { await store.delete(key); }
    return response(200,{ok:true});
  } catch {
    console.error("[erp-intake] Error temporal del almacén de solicitudes");
    return error(503);
  }
};

export const handler=makeHandler();
