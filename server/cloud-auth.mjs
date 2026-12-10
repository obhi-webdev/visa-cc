import {randomBytes,createHmac} from 'node:crypto';
import {MongoClient} from 'mongodb';
import {verifyPassword} from './auth.mjs';
const TTL=8*60*60*1000, REMEMBER=30*24*60*60*1000, WINDOW=15*60*1000;
export async function createCloudAuth(uri){
 const email=process.env.ADMIN_EMAIL?.toLowerCase(), hash=process.env.ADMIN_PASSWORD_HASH;
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email||'')||!/^[a-f0-9]{32}:[a-f0-9]{128}$/.test(hash||''))throw Error('Preview admin not configured');
 const client=new MongoClient(uri,{serverSelectionTimeoutMS:5000,maxPoolSize:5});
 try{
 await client.connect();
 const db=client.db('visa_tracker_react_local');
 const sessions=db.collection('preview_admin_sessions'), attempts=db.collection('preview_login_attempts');
 await Promise.all([sessions.createIndex({expires:1},{expireAfterSeconds:0}),attempts.createIndex({expires:1},{expireAfterSeconds:0})]);
 const cookie='tracker_admin', flags='Path=/; HttpOnly; SameSite=Strict; Secure';
 const digest=t=>createHmac('sha256',hash).update(email+'\0'+t).digest('hex');
 function key(req){const value=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(cookie+'='))?.slice(cookie.length+1);return /^[a-f0-9]{64}$/.test(value||'')?digest(value):null;}
 async function requireAdmin(req,res,next){const k=key(req);if(!k||!await sessions.findOne({_id:k,expires:{$gt:new Date()}}))return res.status(401).json({error:'Admin login required'});next();}
 function requireWrite(req,res,next){if(req.headers['x-tracker-action']!=='1'||!req.is('application/json'))return res.status(403).json({error:'Invalid request origin or content type'});next();}
 async function login(req,res){
  const bucket=Math.floor(Date.now()/WINDOW), id='admin:'+bucket;
  const change={$inc:{count:1},$setOnInsert:{expires:new Date((bucket+1)*WINDOW)}};
  let a;try{a=await attempts.findOneAndUpdate({_id:id},change,{upsert:true,returnDocument:'after'});}catch(e){if(e.code!==11000)throw e;a=await attempts.findOneAndUpdate({_id:id},change,{returnDocument:'after'});}
  if(!a||a.count>5)return res.status(429).json({error:'Too many login attempts. Try again in 15 minutes.'});
  if(typeof req.body?.email!=='string'||req.body.email.toLowerCase()!==email||!verifyPassword(req.body?.password,hash))return res.status(401).json({error:'Invalid email or password'});
  const old=key(req);if(old)await sessions.deleteOne({_id:old});
  const ttl=req.body?.remember===true?REMEMBER:TTL, token=randomBytes(32).toString('hex');
  await sessions.insertOne({_id:digest(token),expires:new Date(Date.now()+ttl)});
  res.setHeader('Set-Cookie',`${cookie}=${token}; ${flags}; Max-Age=${ttl/1000}`);
  res.json({email,role:'admin'});
 }
 async function logout(req,res){const k=key(req);if(k)await sessions.deleteOne({_id:k});res.setHeader('Set-Cookie',`${cookie}=; ${flags}; Max-Age=0`);res.json({ok:true});}
 return {requireAdmin,requireWrite,login,logout,me(req,res){res.json({email,role:'admin'});}};
 }catch(e){await client.close();throw e;}
}
