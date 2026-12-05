import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),assets=new Set(['index.html','ai-dich-truyen.html','banner.png','og-banner.png','favicon.ico','favicon.svg','favicon-48x48.png','icon-192.png','icon-512.png','apple-touch-icon.png','site.webmanifest','dmca-validation.html','googled6366f4e056b0370.html','vendor/README.md']);
function add(value){
  if(!value||/^(?:https?:|data:|blob:|mailto:|#|\/\/)/i.test(value))return;
  const decoded=decodeURIComponent(value);if(decoded.startsWith('#'))return;
  const relative=decoded.split(/[?#]/)[0].replace(/^\.\//,'');
  if(!relative)return;
  const resolved=path.resolve(root,relative),back=path.relative(root,resolved);
  if(back.startsWith('..')||path.isAbsolute(back))throw Error('Asset outside workspace: '+value);
  assets.add(back.split(path.sep).join('/'));
}
for(const name of fs.readdirSync(path.join(root,'vendor/intro-fonts-licenses')))add('vendor/intro-fonts-licenses/'+name);
const markup=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
for(const match of markup.matchAll(/\s(?:src|href)\s*=\s*["']([^"']+)["']/gi))add(match[1]);
for(const match of html.matchAll(/<script\b[^>]*\ssrc\s*=\s*["']([^"']+)["']/gi))add(match[1]);
for(const match of html.matchAll(/setAttribute\(\s*['"]src['"]\s*,\s*['"]([^'"]+)['"]/g))add(match[1]);
for(const tag of markup.matchAll(/<meta\b[^>]*>/gi))if(/(?:property\s*=\s*["']og:image(?::(?:url|secure_url))?["']|name\s*=\s*["']twitter:image(?::src)?["'])/i.test(tag[0]))add(tag[0].match(/content\s*=\s*["']([^"']+)["']/i)?.[1]);
for(const match of markup.matchAll(/url\(\s*['"]?([^)'"\s]+)['"]?\s*\)/gi))add(match[1]);
const ids=new Set(),duplicates=[];
for(const match of markup.matchAll(/\sid\s*=\s*["']([^"']+)["']/g)){if(ids.has(match[1]))duplicates.push(match[1]);ids.add(match[1]);}
if(duplicates.length)throw Error('Duplicate HTML IDs: '+duplicates.join(', '));
let inlineScripts=0;
for(const match of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)){if(/\bsrc\s*=/.test(match[1]))continue;if(/\btype\s*=\s*["']application\/ld\+json["']/i.test(match[1])){JSON.parse(match[2]);continue;}new Function(match[2]);inlineScripts++;}
const files=[...assets].sort().map(relative=>{const target=path.join(root,relative);if(!fs.existsSync(target)||!fs.statSync(target).isFile())throw Error('Missing asset: '+relative);const data=fs.readFileSync(target);return{path:relative,bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')};});
const report={pass:true,method:'Static local asset references, unique HTML IDs and inline JavaScript syntax',inlineScripts,staticIds:ids.size,runtimeBytes:files.reduce((sum,f)=>sum+f.bytes,0),files};
fs.mkdirSync(path.join(root,'reports'),{recursive:true});fs.writeFileSync(path.join(root,'reports/file-audit.json'),JSON.stringify(report,null,2)+'\n');
console.log(`PASS: ${files.length} required files, ${ids.size} unique IDs, ${inlineScripts} inline scripts; ${report.runtimeBytes} bytes.`);
