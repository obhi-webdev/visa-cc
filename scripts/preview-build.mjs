import fs from 'node:fs';
const p='client/dist/index.html';
const s=fs.readFileSync(p,'utf8');
if(!s.includes('</body>'))throw Error('Cannot locate built HTML body');
const notice='<aside role="note" style="position:sticky;bottom:0;z-index:10000;background:#fff3cd;color:#332701;padding:12px;text-align:center;font:600 14px/1.5 Arial,sans-serif;border-top:1px solid #c6a34d">Computer Corner — INTERNAL DEMO. Manually entered sample records only. Not an official visa portal or proof of approval.</aside>';
fs.writeFileSync(p,s.replace('</body>',notice+'</body>'));
