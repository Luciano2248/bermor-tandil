import {createHmac,timingSafeEqual,randomUUID} from 'node:crypto';
import {readFile,writeFile,rename} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const seedPath=fileURLToPath(new URL('../data/catalog.json',import.meta.url));
const seed=JSON.parse((await readFile(seedPath,'utf8')).replace(/^\uFEFF/,''));
const keyBase='bermor:catalog:v1';
const env=process.env;
const redisUrl=()=>env.UPSTASH_REDIS_REST_URL||env.KV_REST_API_URL;
const redisToken=()=>env.UPSTASH_REDIS_REST_TOKEN||env.KV_REST_API_TOKEN;
const persistent=()=>Boolean((redisUrl()&&redisToken())||env.LOCAL_DATA_FILE);
async function redis(command){const r=await fetch(redisUrl(),{method:'POST',headers:{Authorization:'Bearer '+redisToken(),'Content-Type':'application/json'},body:JSON.stringify(command),cache:'no-store'});if(!r.ok)throw Error('No se pudo acceder al almacenamiento');const body=await r.json();if(body.error)throw Error('Error del almacenamiento');return body.result}
async function getCatalog(){
 if(env.LOCAL_DATA_FILE){try{return JSON.parse(await readFile(env.LOCAL_DATA_FILE,'utf8'))}catch(e){if(e.code!=='ENOENT')throw e;return seed}}
 if(!persistent())return seed;
 const value=await redis(['GET',keyBase]);return value?JSON.parse(value):seed;
}
async function saveCatalog(items){
 if(env.LOCAL_DATA_FILE){await writeFile(env.LOCAL_DATA_FILE,JSON.stringify(items,null,2));return}
 if(!persistent())throw Error('Almacenamiento no configurado');
 await redis(['SET',keyBase,JSON.stringify(items)]);
}
const json=(res,status,body)=>{res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store, max-age=0');res.end(JSON.stringify(body))};
const secret=()=>env.SESSION_SECRET||env.ADMIN_PASSWORD;
const sign=value=>createHmac('sha256',secret()||'not-configured').update(value).digest('hex');
const equals=(a,b)=>{try{const x=Buffer.from(String(a)),y=Buffer.from(String(b));return x.length===y.length&&timingSafeEqual(x,y)}catch{return false}};
const cookie=req=>String(req.headers.cookie||'').split(';').map(v=>v.trim()).find(v=>v.startsWith('bm_session='))?.slice(11)||'';
function logged(req){if(!env.ADMIN_PASSWORD)return false;const [expiry,sig]=cookie(req).split('.');return /^\d+$/.test(expiry||'')&&Number(expiry)>Date.now()&&equals(sig||'',sign(expiry));}
function setCookie(res,value,maxAge){res.setHeader('Set-Cookie',`bm_session=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${env.LOCAL_DATA_FILE?'':'; Secure'}`)}
async function body(req){if(req.body&&typeof req.body==='object')return req.body;if(typeof req.body==='string')return JSON.parse(req.body);let data='';for await(const chunk of req){data+=chunk;if(data.length>1000000)throw Error('Solicitud demasiado grande')}return JSON.parse(data||'{}')}
function trim(x,max){return String(x??'').trim().slice(0,max)}
function validUrl(value){if(!value)return '';try{const u=new URL(value);return u.protocol==='https:'?u.href:''}catch{return ''}}
function validImage(value){if(/^\/images\/[a-z0-9-]+\.(jpg|jpeg|png|webp)$/i.test(value))return value;return validUrl(value)}
function sanitize(item){return {id:trim(item.id,80),name:trim(item.name,100),category:trim(item.category,60),description:trim(item.description,400),price:trim(item.price,80),image:validImage(trim(item.image,500)),source:validUrl(trim(item.source,500)),enabled:item.enabled===true,status:['Consultar','Disponible'].includes(item.status)?item.status:'Consultar'}}
async function loginAllowed(req){
 if(!persistent()||env.LOCAL_DATA_FILE)return true;
 let ip=String(req.headers['x-forwarded-for']||'unknown').split(',')[0].trim();
 let k='bermor:login:'+createHmac('sha256',secret()).update(ip).digest('hex').slice(0,24);
 let n=await redis(['INCR',k]);if(n===1)await redis(['EXPIRE',k,600]);return n<=15;
}
export default async function handler(req,res){
 try{
  if(req.method==='GET')return json(res,200,{items:await getCatalog(),authenticated:logged(req),configured:persistent()&&Boolean(env.ADMIN_PASSWORD)});
  if(req.method!=='POST'){res.setHeader('Allow','GET, POST');return json(res,405,{error:'Método no permitido'})}
  if(req.headers.origin && req.headers.host && new URL(req.headers.origin).host!==req.headers.host)return json(res,403,{error:'Origen no permitido'});
  const input=await body(req);
  if(input.action==='logout'){setCookie(res,'',0);return json(res,200,{ok:true})}
  if(input.action==='login'){
   if(!env.ADMIN_PASSWORD)return json(res,503,{error:'Falta configurar la contraseña del administrador.'});
   if(!await loginAllowed(req))return json(res,429,{error:'Demasiados intentos. Probá nuevamente en 10 minutos.'});
   if(!equals(input.password||'',env.ADMIN_PASSWORD))return json(res,401,{error:'Contraseña incorrecta.'});
   const expiry=String(Date.now()+8*3600*1000);setCookie(res,expiry+'.'+sign(expiry),28800);return json(res,200,{ok:true,configured:persistent()});
  }
  if(!logged(req))return json(res,401,{error:'Iniciá sesión como administrador.'});
  if(!persistent())return json(res,503,{error:'Falta configurar el almacenamiento compartido.'});
  let items=await getCatalog();
  if(input.action==='update'){
   const item=sanitize(input.item||{});
   if(!item.name||!item.category||!item.description)return json(res,400,{error:'Completá nombre, categoría y descripción.'});
   if(item.id){const idx=items.findIndex(i=>i.id===item.id);if(idx<0)return json(res,404,{error:'Herramienta no encontrada.'});items=items.map((i,index)=>index===idx?item:i);}
   else{item.id=randomUUID();items=[...items,item]}
   await saveCatalog(items);return json(res,200,{ok:true,items});
  }
  if(input.action==='toggle'){
   const exists=items.find(i=>i.id===input.id);if(!exists)return json(res,404,{error:'Herramienta no encontrada.'});
   items=items.map(i=>i.id===input.id?{...i,enabled:input.enabled===true}:i);await saveCatalog(items);return json(res,200,{ok:true,items});
  }
  if(input.action==='delete'){
   if(!items.some(i=>i.id===input.id))return json(res,404,{error:'Herramienta no encontrada.'});
   items=items.filter(i=>i.id!==input.id);await saveCatalog(items);return json(res,200,{ok:true,items});
  }
  return json(res,400,{error:'Acción no reconocida.'});
 }catch(e){console.error('Catalog API:',e.message);return json(res,500,{error:'Ocurrió un error. Intentá nuevamente.'})}
}

