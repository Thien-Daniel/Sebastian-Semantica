import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {publicResources} from './public-build.mjs';

const workspace=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.txt':'text/plain; charset=utf-8','.md':'text/markdown; charset=utf-8','.xml':'application/xml; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.webmanifest':'application/manifest+json; charset=utf-8'};
export async function startLocalServer({root=workspace,port=0,prepared=false,training='allow'}={}){
  root=path.resolve(root);
  const audit=JSON.parse(await fs.readFile(path.join(workspace,'reports/file-audit.json'),'utf8'));
  const allowed=new Set([...audit.files.map(file=>file.path),'robots.txt','sitemap.xml','llms.txt','llms-full.md','404.html']);
  const requests=[];let generated=new Map();
  const server=http.createServer(async(req,res)=>{
    let status=404,body=Buffer.from('<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="robots" content="noindex"><title>404 · Semantica</title><h1>Không tìm thấy trang</h1><a href="/">Về Semantica</a></html>'),type=types['.html'];
    try{
      const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname),relative=pathname==='/'?'index.html':pathname.slice(1);
      if(generated.has(relative)){body=Buffer.from(generated.get(relative));status=200;type=types[path.extname(relative)]||'application/octet-stream';}
      else if(allowed.has(relative)){body=await fs.readFile(path.join(root,relative));status=200;type=types[path.extname(relative)]||'application/octet-stream';}
    }catch{}
    requests.push({method:req.method,url:req.url,userAgent:req.headers['user-agent']||'',status});
    res.writeHead(status,{'Content-Type':type,'Content-Length':body.length,'Cache-Control':'no-store'});
    res.end(req.method==='HEAD'?undefined:body);
  });
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',resolve);});
  const url=`http://127.0.0.1:${server.address().port}/`;
  if(prepared)generated=await publicResources(url,{training});
  return {url,requests,close:()=>new Promise(resolve=>server.close(resolve))};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const app=await startLocalServer({root:process.env.SEMANTICA_ROOT||workspace,port:Number(process.env.PORT||4173)});
  console.log(`Semantica preview: ${app.url}`);
}
