import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
import path from 'node:path';
import {defaults,validate} from './model.mjs';

export async function fileStore(file){
 let current;
 try {current=JSON.parse(await readFile(file,'utf8')); current.data=validate(current.data); if(!Number.isSafeInteger(current.revision)||current.revision<0)throw Error('Invalid stored revision');}
 catch(e){if(e.code!=='ENOENT')throw e;current={revision:0,data:structuredClone(defaults)};}
 let queue=Promise.resolve();
 return {get:async()=>current, save(revision,data){const task=queue.then(async()=>{
 if(revision!==current.revision)return null;
 const next={revision:revision+1,data};
 await mkdir(path.dirname(file),{recursive:true,mode:0o700});
 await writeFile(file+'.tmp',JSON.stringify(next,null,2),{mode:0o600});
 await rename(file+'.tmp',file);current=next;return next.revision;
 });queue=task.catch(()=>{});return task;}, close:async()=>{}};
}
export async function mongoStore(uri){
 const {MongoClient}=await import('mongodb');
 const client=new MongoClient(uri,{serverSelectionTimeoutMS:5000});
 try{
 await client.connect();
 const collection=client.db('visa_tracker_react_local').collection('tracker');
 await collection.updateOne({_id:'workspace'},{$setOnInsert:{revision:0,data:defaults}},{upsert:true});
 return {async get(){const doc=await collection.findOne({_id:'workspace'});if(!doc)throw Error('Workspace missing');return {revision:doc.revision,data:validate(doc.data)};},
 async save(revision,data){const result=await collection.updateOne({_id:'workspace',revision},{$set:{data},$inc:{revision:1}});return result.matchedCount===1?revision+1:null;},close:()=>client.close()};
 }catch(e){await client.close();throw e;}
}
