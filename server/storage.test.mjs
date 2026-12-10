import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileStore} from './storage.mjs';
import {defaults,validate} from './model.mjs';
test('data validation',()=>{const record={id:'1',requestId:'DEMO-1',visaId:'DEMO-V',name:'Sample',status:'submitted'};assert.deepEqual(validate({...defaults,records:[record]}).records,[record]);assert.throws(()=>validate({...defaults,records:[record,record]}));assert.throws(()=>validate({...defaults,records:[{...record,status:'invalid'}]}));});
test('file storage saves, rejects concurrent revision and reloads',async()=>{const dir=await mkdtemp(path.join(tmpdir(),'tracker-'));try{const file=path.join(dir,'data.json');const store=await fileStore(file);const data={...defaults,company:'Demo company'};assert.equal((await store.get()).revision,0);assert.deepEqual(await Promise.all([store.save(0,data),store.save(0,data)]),[1,null]);const reopened=await fileStore(file);assert.equal((await reopened.get()).data.company,'Demo company');assert.equal(await reopened.save(1,{...data,company:''}),2);}finally{await rm(dir,{recursive:true,force:true});}});
