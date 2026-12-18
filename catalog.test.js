import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import handler from './api/catalog.js';
test('catalog persistence and admin access',async()=>{
 const dir=await mkdtemp(path.join(os.tmpdir(),'bermor-test-'));
 process.env.LOCAL_DATA_FILE=path.join(dir,'catalog.json');
 process.env.ADMIN_PASSWORD='test-long-password';
 const call=async(method,body,cookie='')=>{let headers={};let result;let res={setHeader(k,v){headers[k]=v},end(v){result=JSON.parse(v)}};await handler({method,headers:{cookie},body},res);return {status:res.statusCode,data:result,headers}};
 try{
 let seed=await call('GET');assert.equal(seed.data.items.length,30);assert.equal(seed.data.authenticated,false);
 let id=seed.data.items[0].id;
 assert.equal((await call('POST',{action:'toggle',id,enabled:false})).status,401);
 assert.equal((await call('POST',{action:'login',password:'wrong'})).status,401);
 let login=await call('POST',{action:'login',password:'test-long-password'});assert.equal(login.status,200);
 let cookie=login.headers['Set-Cookie'].split(';')[0];assert.equal((await call('GET',null,cookie)).data.authenticated,true);
 let toggle=await call('POST',{action:'toggle',id,enabled:false},cookie);assert.equal(toggle.status,200);
 assert.equal((await call('GET')).data.items.find(i=>i.id===id).enabled,false);
 assert.equal((await call('POST',{action:'toggle',id,enabled:true},cookie)).status,200);
 let add=await call('POST',{action:'update',item:{name:'Prueba',category:'Test',description:'Prueba',enabled:true}},cookie);assert.equal(add.data.items.length,31);
 let added=add.data.items.find(i=>i.name==='Prueba');assert.ok(added.id);
 let remove=await call('POST',{action:'delete',id:added.id},cookie);assert.equal(remove.data.items.length,30);
 assert.equal((await call('POST',{action:'logout'},cookie)).status,200);
 }finally{await rm(dir,{recursive:true,force:true})}
});
