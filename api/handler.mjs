const routes=new Set(['/api/health','/api/auth/login','/api/auth/me','/api/auth/logout','/api/public/summary','/api/public/branding','/api/admin/branding/upload','/api/tracker']);
let pending;
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(process.env.VERCEL_ENV!=='preview'||process.env.INTERNAL_PREVIEW_ENABLED!=='true')return res.status(503).json({error:'This internal demo is enabled only in a protected preview.'});
 const url=new URL(req.url,'http://localhost');
 const target=routes.has(url.pathname)?url.pathname:url.searchParams.get('trackerRoute')||req.query?.trackerRoute;
 if(!routes.has(target))return res.status(404).json({error:'Not found'});
 req.url=target;
 try{
  if(!pending)pending=import('../server/cloud-app.mjs').then(m=>m.default).catch(e=>{pending=undefined;throw e;});
  const app=await pending;return app(req,res);
 }catch(e){console.error('Preview initialization failed');return res.status(503).json({error:'Preview backend unavailable. Check configuration.'});}
}
