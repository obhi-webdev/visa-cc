import {randomBytes, scryptSync, timingSafeEqual, createHmac} from 'node:crypto';
import {readFileSync, writeFileSync, renameSync, mkdirSync, unlinkSync} from 'node:fs';
import path from 'node:path';
const TTL=8*60*60*1000, REMEMBER=30*24*60*60*1000, WINDOW=15*60*1000;
export function makeHash(password){const salt=randomBytes(16);return `${salt.toString('hex')}:${scryptSync(password,salt,64).toString('hex')}`;}
export function verifyPassword(password,hash){if(typeof password!=='string'||password.length>256||!/^[a-f0-9]{32}:[a-f0-9]{128}$/.test(hash||''))return false;const [salt,key]=hash.split(':');return timingSafeEqual(scryptSync(password,Buffer.from(salt,'hex'),64),Buffer.from(key,'hex'));}
export function createAuth({email,hash,secure=false,now=Date.now,sessionFile}={}){
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email||'')||!/^[a-f0-9]{32}:[a-f0-9]{128}$/.test(hash||''))throw Error('Admin not configured. Run bash setup-admin.sh first.');
 email=email.toLowerCase();const digest=t=>createHmac('sha256',hash).update(email+'\0'+t).digest('hex');let sessions=new Map();let attempts=0,windowStart=now();
 const cookie='tracker_admin';const flags=`Path=/; HttpOnly; SameSite=Strict${secure?'; Secure':''}`;
 if(sessionFile){try{const list=JSON.parse(readFileSync(sessionFile,'utf8'));if(!Array.isArray(list))throw Error('Invalid session storage');for(const [k,s] of list){if(/^[a-f0-9]{64}$/.test(k)&&s?.remember===true&&Number.isSafeInteger(s.expires)&&s.expires>now())sessions.set(k,s);}}catch(e){if(e.code!=='ENOENT')throw Error('Unable to read admin session storage');}}
 function persist(next){if(!sessionFile)return;mkdirSync(path.dirname(sessionFile),{recursive:true,mode:0o700});const tmp=sessionFile+'.'+randomBytes(8).toString('hex')+'.tmp';try{writeFileSync(tmp,JSON.stringify([...next].filter(([,s])=>s.remember&&s.expires>now())),{mode:0o600,flag:'wx'});renameSync(tmp,sessionFile);}finally{try{unlinkSync(tmp)}catch(e){if(e.code!=='ENOENT')throw e;}}}
 function commit(next){persist(next);sessions=next;}
 function key(req){const value=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(cookie+'='))?.slice(cookie.length+1);return /^[a-f0-9]{64}$/.test(value||'')?digest(value):null;}
 function session(req){const k=key(req),s=sessions.get(k);if(!s||s.expires<=now())return null;return s;}
 function requireAdmin(req,res,next){if(!session(req))return res.status(401).json({error:'Admin login required'});next();}
 function requireWrite(req,res,next){if(req.headers['x-tracker-action']!=='1'||!req.is('application/json'))return res.status(403).json({error:'Invalid request origin or content type'});next();}
 function login(req,res){if(now()-windowStart>=WINDOW){attempts=0;windowStart=now();}if(attempts>=5)return res.status(429).json({error:'Too many login attempts. Try again in 15 minutes.'});const password=req.body?.password;const valid=verifyPassword(password,hash);if(typeof req.body?.email!=='string'||req.body.email.toLowerCase()!==email||!valid){attempts++;return res.status(401).json({error:'Invalid email or password'});}attempts=0;const next=new Map([...sessions].filter(([,s])=>s.expires>now()));const old=key(req);if(old)next.delete(old);while(next.size>=20)next.delete(next.keys().next().value);const remember=req.body?.remember===true;const ttl=remember?REMEMBER:TTL;const token=randomBytes(32).toString('hex');next.set(digest(token),{expires:now()+ttl,remember});try{commit(next)}catch{return res.status(503).json({error:'Unable to save session. Try again.'});}res.setHeader('Set-Cookie',`${cookie}=${token}; ${flags}; Max-Age=${ttl/1000}`);res.json({email,role:'admin'});}
 function logout(req,res){const next=new Map(sessions);const k=key(req);if(k)next.delete(k);try{commit(next)}catch{return res.status(503).json({error:'Unable to revoke session. Try again.'});}res.setHeader('Set-Cookie',`${cookie}=; ${flags}; Max-Age=0`);res.json({ok:true});}
 return {requireAdmin,requireWrite,login,logout,me(req,res){res.json({email,role:'admin'});}};
}
