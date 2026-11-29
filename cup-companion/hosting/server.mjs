import http from 'node:http';
import {isIP} from 'node:net';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {handle} from '../lib/transfer.mjs';
import {openDatabase} from './database.mjs';

const security={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; media-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",'Permissions-Policy':'camera=(), microphone=(), geolocation=()'};
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'GET, POST, PATCH, DELETE, OPTIONS'};
const allowed=new Set(['GET','POST','PATCH','DELETE','OPTIONS']);
export function clientIdentity(req,passenger,proxyMode=passenger?'passenger':'direct'){
 // Passenger's secure header cannot be supplied by an HTTP client. Never trust X-Forwarded-For.
 const address=proxyMode==='apache'?req.headers['x-atelier-client-ip']:proxyMode==='passenger'?req.headers['!~passenger-client-address']:req.socket.remoteAddress;
 return typeof address==='string'&&isIP(address)?address:null;
}
export function createServer({databasePath=fileURLToPath(new URL('../state/transfers.sqlite',import.meta.url)),publicPath=new URL('../public/',import.meta.url),passenger=!!globalThis.PhusionPassenger,proxyMode=passenger?'passenger':'direct'}={}){
 const db=openDatabase(databasePath);
 const assets=new Map([['/',['index.html','text/html; charset=utf-8']],['/app.js',['app.js','text/javascript; charset=utf-8']],['/app.css',['app.css','text/css; charset=utf-8']],['/favicon.svg',['favicon.svg','image/svg+xml']]].map(([url,[file,type]])=>[url,{type,body:readFileSync(new URL(file,publicPath))}]));
 const server=http.createServer(async(req,res)=>{
  const send=(code,body,type='application/json',extra={})=>{if(res.destroyed||res.writableEnded)return;res.writeHead(code,{...security,'Content-Type':type,...extra});res.end(req.method==='HEAD'?undefined:body);};
  const fail=(code,message)=>send(code,JSON.stringify({error:message}),'application/json',cors);
  // Inspect the raw path before URL normalization. No source or database file is ever served.
  const path=(req.url||'').split('?')[0],api=/^\/api\/transfer(?:\/[a-f0-9]{32})?$/.test(path);
  const identity=clientIdentity(req,passenger,proxyMode);
  if(path==='/health'&&['GET','HEAD'].includes(req.method)){send(identity?200:503,JSON.stringify({ok:!!identity,service:'atelier-cup-companion',clientIdentity:identity?(proxyMode==='apache'?'apache-overwritten':proxyMode==='passenger'?'passenger-secure':'direct'):'unavailable'}));return;}
  if(!api){const asset=assets.get(path);if(asset&&['GET','HEAD'].includes(req.method)){
   send(200,asset.body,asset.type,{'Content-Length':asset.body.length});
  }else send(404,'Not found.','text/plain');req.resume();return;}
  if(!allowed.has(req.method)){fail(405,'Method not allowed.');req.resume();return;}
  if(!identity){fail(503,'The transfer service is not ready. Please try again shortly.');req.resume();return;}
  let timer;try{
   if(Number(req.headers['content-length'])>70000){fail(413,'Maximum upload is 64 KB of cup JSON.');req.resume();return;}
   const bytes=await new Promise((resolve,reject)=>{
    let size=0,chunks=[];timer=setTimeout(()=>{reject(Object.assign(Error(),{status:408}));req.resume();},12000);
    req.on('data',chunk=>{size+=chunk.length;if(size>70000){chunks=[];reject(Object.assign(Error(),{status:413}));}else chunks.push(chunk);});
    req.on('end',()=>resolve(Buffer.concat(chunks)));req.on('error',()=>reject(Object.assign(Error(),{status:400})));req.on('aborted',()=>reject(Object.assign(Error(),{status:400})));
   });
   clearTimeout(timer);
   const headers=new Headers();for(const key of ['content-type','authorization'])if(typeof req.headers[key]==='string')headers.set(key,req.headers[key]);
   const request=new Request('https://companion.invalid'+path,{method:req.method,headers,...(bytes.length&&!['GET','HEAD'].includes(req.method)?{body:bytes}:{})});
   const response=await handle(request,db,{ip:identity});
   send(response.status,Buffer.from(await response.arrayBuffer()),response.headers.get('content-type'),Object.fromEntries(response.headers));
  }catch(error){fail(error.status||503,error.status===413?'Maximum upload is 64 KB of cup JSON.':error.status===408?'The request took too long. Please try again.':'The transfer service is temporarily unavailable.');}finally{clearTimeout(timer);}
 });
 server.requestTimeout=15000;server.headersTimeout=15000;server.keepAliveTimeout=5000;
 server.on('close',()=>db.close());return server;
}
