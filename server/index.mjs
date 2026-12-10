import express from 'express';
import {uploadLogo} from './branding.mjs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createAuth} from './auth.mjs';
import {validate} from './model.mjs';
import {fileStore,mongoStore} from './storage.mjs';
const root=path.dirname(fileURLToPath(import.meta.url));
const dist=path.resolve(root,'../client/dist');
const auth=createAuth({email:process.env.ADMIN_EMAIL,hash:process.env.ADMIN_PASSWORD_HASH,secure:process.env.COOKIE_SECURE==='true',sessionFile:process.env.TRACKER_DATA_FILE?path.resolve(process.env.TRACKER_DATA_FILE+'.admin-sessions.json'):path.join(root,'data','admin-sessions.json')});
const file=process.env.TRACKER_DATA_FILE;
const store=file?await fileStore(file):await mongoStore(process.env.MONGODB_URI||'mongodb://127.0.0.1:27017');
const app=express();
app.disable('x-powered-by');
app.use((req,res,next)=>{res.set('X-Content-Type-Options','nosniff');if(req.path.startsWith('/api/'))res.set('Cache-Control','no-store');next();});
app.use(express.json({limit:'8mb'}));
app.get('/api/health',async(req,res)=>{await store.get();res.json({ok:true,mode:'internal-local',storage:file?'json':'mongodb'});});
app.post('/api/auth/login',auth.requireWrite,auth.login);
app.get('/api/auth/me',auth.requireAdmin,auth.me);
app.post('/api/auth/logout',auth.requireWrite,auth.logout);
// Public endpoint: read-only projection; never return raw candidate names or full identifiers.
function maskIdentifier(value){const s=String(value||'').trim();return s ? '••••'+(s.length>3?s.slice(-3):'') : '';}
app.get('/api/public/summary',async(req,res)=>{const {data}=await store.get();res.json({headerLogoUrl:data.headerLogoUrl||'',footerLogoUrl:data.footerLogoUrl||'',company:data.company,registration:maskIdentifier(data.registration),tin:maskIdentifier(data.tin),submittedId:maskIdentifier(data.submittedId),basis:data.basis,date:data.date,submittedBy:data.submittedBy?'Private':'',total:data.records.length,records:data.records.map((r,i)=>({requestId:maskIdentifier(r.requestId),visaId:maskIdentifier(r.visaId),name:'Candidate '+String(i+1).padStart(2,'0'),status:r.status}))});});
app.get('/api/public/branding',async(req,res)=>{const {data}=await store.get();res.json({headerLogoUrl:data.headerLogoUrl||'',footerLogoUrl:data.footerLogoUrl||''});});
app.post('/api/admin/branding/upload',auth.requireAdmin,auth.requireWrite,async(req,res)=>{try{res.json(await uploadLogo(req.body));}catch(e){res.status([400,415,502,503].includes(e.status)?e.status:500).json({error:[400,415,502,503].includes(e.status)?e.message:'Logo upload failed'});}});
app.get('/api/tracker',auth.requireAdmin,async(req,res)=>res.json(await store.get()));
app.put('/api/tracker',auth.requireAdmin,auth.requireWrite,async(req,res)=>{
 if(!req.is('application/json'))return res.status(415).json({error:'JSON required'});
 const input=req.body;
 if(!input||!Number.isSafeInteger(input.revision)||input.revision<0)return res.status(400).json({error:'Invalid revision'});
 let data;try{data=validate(input.data);}catch(e){return res.status(400).json({error:e.message});}
 const revision=await store.save(input.revision,data);
 if(revision===null)return res.status(409).json({error:'Server data changed. Reload before saving.'});
 res.json({revision});
});
app.all('/api/tracker',(req,res)=>res.status(405).json({error:'Method not allowed'}));
app.use('/api',(req,res)=>res.status(404).json({error:'Not found'}));
app.use(express.static(dist));
app.get(/.*/,(req,res)=>res.sendFile(path.join(dist,'index.html'),err=>{if(err&&!res.headersSent)res.status(404).json({error:'Frontend not built. Use npm run dev or npm run build.'});}));
app.use((err,req,res,next)=>{if(res.headersSent)return next(err);const status=err.status===413?413:err.status===400?400:500;console.error('Request error:',err.message);res.status(status).json({error:status===500?'Server storage failed':status===413?'Request too large':'Invalid JSON'});});
const PORT=Number(process.env.PORT||4100);
const server=app.listen(PORT,'127.0.0.1');
server.once('listening',()=>console.log(`Internal tracker API: http://127.0.0.1:${server.address().port}`));
server.once('error',async error=>{console.error('Server listen failed:',error.code||error.message);try{await store.close();}finally{process.exit(1);}});
let stopping=false;function stop(){if(stopping)return;stopping=true;server.close(async()=>{await store.close();process.exit(0);});}
process.on('SIGINT',stop);process.on('SIGTERM',stop);
