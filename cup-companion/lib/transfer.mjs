import format from './cup-format.cjs';
const TTL=30*60*1000, MAX_BODY=70000;
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),n=>n.toString(16).padStart(2,'0')).join('');
function error(status,message){return Object.assign(new Error(message),{status});}
async function read(request){
 if(!(request.headers.get('content-type')||'').startsWith('application/json'))throw error(415,'Send JSON data.');
 if(Number(request.headers.get('content-length'))>MAX_BODY)throw error(413,'Maximum upload is 64 KB of cup JSON.');
 const reader=request.body?.getReader();if(!reader)throw error(400,'JSON is required.');let size=0,chunks=[];
 try{for(;;){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>MAX_BODY){await reader.cancel();throw error(413,'Maximum upload is 64 KB of cup JSON.');}chunks.push(value);}}finally{reader.releaseLock();}
 const bytes=new Uint8Array(size);let at=0;for(const part of chunks){bytes.set(part,at);at+=part.length;}try{return JSON.parse(new TextDecoder().decode(bytes));}catch{throw error(400,'This is not valid JSON.');}
}
export async function handle(request,db,{now=Date.now(),ip='unknown'}={}){
 const headers={'Content-Type':'application/json','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, POST, PATCH, DELETE, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Max-Age':'600'};
 const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers});
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
 try{
  // Expiry is enforced below even when cleanup has not yet run. Never log payloads or capabilities.
  await db.batch([db.prepare('DELETE FROM cup_transfers WHERE expires <= ?').bind(now),db.prepare('DELETE FROM cup_limits WHERE expires <= ?').bind(now),db.prepare('DELETE FROM cup_presence WHERE expires <= ?').bind(now)]);
  const parts=new URL(request.url).pathname.split('/').filter(Boolean).slice(2);
  async function limit(kind,max,windowMs){const bucket=Math.floor(now/windowMs),key=kind+':'+await hash(ip+':'+bucket);const row=await db.prepare('INSERT INTO cup_limits (key,count,expires) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count').bind(key,(bucket+1)*windowMs).first();if(row.count>max)throw error(429,'Too many requests. Please wait a minute and try again.');}
  await limit('requests',180,60000);
  if(parts.length===0&&request.method==='POST'){
   await limit('create',8,3600000);
   const input=await read(request),r=input?.request;
   if(!r||typeof r!=='object'||Array.isArray(r))throw error(400,'Cup instructions are required.');
   const clean={};for(const [key,max] of [['name',60],['maker',60],['notes',400]]){if(r[key]!=null&&typeof r[key]!=='string')throw error(400,'Invalid cup instructions.');clean[key]=(r[key]||'').slice(0,max);}
   for(const key of ['heightMm','rimDiameterMm','capacityMl']){const n=r[key];if(n!=null&&(typeof n!=='number'||!Number.isFinite(n)||n<=0||n>750))throw error(400,'Check the cup measurements.');clean[key]=n||null;}
   const id=token().slice(0,32),tabletToken=token(),phoneToken=token(),expiresAt=now+TTL;
   const result=await db.prepare("INSERT INTO cup_transfers (id,tablet_hash,phone_hash,expires,status,brief) SELECT ?,?,?,?,'waiting',? WHERE (SELECT count(*) FROM cup_transfers)<500").bind(id,await hash(tabletToken),await hash(phoneToken),expiresAt,JSON.stringify(format.brief(clean))).run();
   if(!result.meta.changes)throw error(503,'Transfers are busy. Please try again shortly.');
   await db.prepare('INSERT INTO cup_presence (id,tablet_seen,phone_seen,expires) VALUES (?,?,0,?)').bind(id,now,expiresAt).run();
   return reply({id,tabletToken,phoneToken,expiresAt,connectionCode:id.slice(0,6).toUpperCase()},201);
  }
  if(parts.length!==1||!/^[a-f0-9]{32}$/.test(parts[0]))throw error(404,'Transfer not found. Scan a new QR code.');
  const auth=request.headers.get('authorization')||'';if(!/^Bearer [a-f0-9]{64}$/.test(auth))throw error(401,'Scan the QR code on your tablet to connect.');
  const digest=await hash(auth.slice(7)),row=await db.prepare('SELECT * FROM cup_transfers WHERE id=? AND expires>? AND (tablet_hash=? OR phone_hash=?)').bind(parts[0],now,digest,digest).first();
  if(!row)throw error(410,'This transfer has expired or is unavailable. Create a new QR code on the tablet.');
  const tablet=digest===row.tablet_hash;
  if(request.method==='GET'&&['waiting','submitted'].includes(row.status)){const column=tablet?'tablet_seen':'phone_seen';await db.prepare('INSERT INTO cup_presence (id,'+column+',expires) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET '+column+'=excluded.'+column).bind(row.id,now,row.expires).run();}
  const presence=await db.prepare('SELECT tablet_seen,phone_seen FROM cup_presence WHERE id=?').bind(row.id).first(),peerLastSeen=(tablet?presence?.phone_seen:presence?.tablet_seen)||0;
  const state=()=>({connectionCode:row.id.slice(0,6).toUpperCase(),peerLastSeen:peerLastSeen||null,peerConnected:peerLastSeen>0&&now-peerLastSeen<15000,status:row.status,expiresAt:row.expires,...(row.status==='waiting'&&!tablet?{brief:JSON.parse(row.brief)}:{}),...(row.status==='submitted'&&tablet?{cup:JSON.parse(row.cup),submissionId:row.submission}:{})});
  if(request.method==='GET')return reply(state());
  if(request.method==='DELETE'&&tablet){await db.prepare("UPDATE cup_transfers SET status='cancelled',brief=NULL,cup=NULL WHERE id=? AND status IN ('waiting','submitted')").bind(row.id).run();return reply({status:'cancelled'});}
  if(request.method==='PATCH'&&tablet){const input=await read(request);if(row.status==='acknowledged'&&input.submissionId===row.submission)return reply({status:'acknowledged'});const result=await db.prepare("UPDATE cup_transfers SET status='acknowledged',brief=NULL,cup=NULL WHERE id=? AND status='submitted' AND submission=? AND expires>?").bind(row.id,input.submissionId,now).run();if(!result.meta.changes)throw error(409,'This transfer is no longer awaiting receipt.');return reply({status:'acknowledged'});}
  if(request.method==='POST'&&!tablet){
   const input=await read(request);if(!/^[a-f0-9-]{32,64}$/.test(input?.submissionId||''))throw error(400,'Invalid submission. Please reload and scan again.');
   if(['submitted','acknowledged'].includes(row.status)&&row.submission===input.submissionId)return reply({status:row.status});
   let cup;try{cup=format.parse(JSON.stringify(input.cup));}catch(e){throw error(400,e.message);}
   const result=await db.prepare("UPDATE cup_transfers SET status='submitted',cup=?,submission=?,brief=NULL WHERE id=? AND status='waiting' AND expires>?").bind(JSON.stringify(cup),input.submissionId,row.id,now).run();
   if(!result.meta.changes){const current=await db.prepare('SELECT status,submission FROM cup_transfers WHERE id=?').bind(row.id).first();if(current?.submission===input.submissionId&&['submitted','acknowledged'].includes(current.status))return reply({status:current.status});throw error(409,'A cup has already been sent, or this transfer was cancelled. Create a new QR code to send another.');}
   return reply({status:'submitted'});
  }
  throw error(403,'This action is not available for this transfer.');
 }catch(e){return reply({error:e.status?e.message:'The transfer service is temporarily unavailable. Try again shortly.'},e.status||503);}
}
