import http from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
process.env.LOCAL_DATA_FILE||=path.join(path.dirname(fileURLToPath(import.meta.url)),'.local-catalog.json');
process.env.ADMIN_PASSWORD||='local-demo-only';
const {default:catalog}=await import('./api/catalog.js');
const root=path.dirname(fileURLToPath(import.meta.url));const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.css':'text/css;charset=utf-8','.json':'application/json','.jpg':'image/jpeg','.svg':'image/svg+xml'};
const server=http.createServer(async(req,res)=>{let url=new URL(req.url,'http://localhost');if(url.pathname==='/api/catalog')return catalog(req,res);let route=url.pathname==='/'?'/index.html':url.pathname==='/admin'?'/admin.html':url.pathname;let resolved=path.resolve(root,'.'+route);if(!resolved.startsWith(root+path.sep)||resolved.includes('.local-catalog')||!mime[path.extname(resolved)]){res.writeHead(404);return res.end('Not found')}try{let data=await readFile(resolved);res.setHeader('Content-Type',mime[path.extname(resolved)]);res.end(data)}catch{res.writeHead(404);res.end('Not found')}});server.listen(Number(process.env.PORT||3000),'0.0.0.0',()=>console.log('BerMor en http://localhost:'+(process.env.PORT||3000)));
