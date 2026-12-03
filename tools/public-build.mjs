import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {Window} from 'happy-dom';

export const projectRoot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export function normalizeBase(value){
  const url=new URL(value);
  if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.search||url.hash)throw Error('URL phải là địa chỉ HTTP(S) của website, không kèm tài khoản/query/fragment.');
  if(!url.pathname.endsWith('/'))url.pathname+='/';return url.href;
}
const escape=value=>value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
export function publicHtml(source,base){
  base=normalizeBase(base);
  const ogMatch=source.match(/<meta\s+property="og:image"\s+content="([^"]*)"/i);
  const rawImg=ogMatch?.[1]||'og-banner.png';
  const imgFile=rawImg.split('/').pop()||'og-banner.png';
  const image=new URL(imgFile,base).href,llms=new URL('llms.txt',base).href;
  const schema={'@context':'https://schema.org','@graph':[
    {'@type':'WebSite','@id':base+'#website',name:'Semantica',alternateName:['Semantica v2.0','语义学 v2.0','Semantica AI','Trợ lý dịch thuật Semantica'],url:base,inLanguage:'vi-VN'},
    {'@type':'WebPage','@id':base+'#webpage',url:base,name:'Semantica (语义学 v2.0) — Trợ lý dịch thuật AI & Kiểm chứng văn phong',description:'Semantica (语义学 v2.0): trợ lý dịch thuật AI văn học & chuyên ngành trên Gemini và ChatGPT, cùng 4 công cụ kiểm chứng văn phong.',isPartOf:{'@id':base+'#website'},about:{'@id':base+'#webapp'},primaryImageOfPage:{'@type':'ImageObject',url:image,width:1200,height:630},inLanguage:'vi-VN'},
    {'@type':'WebApplication','@id':base+'#webapp',name:'Semantica',alternateName:'语义学 v2.0',url:base,image,applicationCategory:'UtilitiesApplication',operatingSystem:'Web',inLanguage:'vi-VN',description:'Bộ trợ lý dịch thuật AI ưu tiên nguyên nghĩa, sắc thái và cách xưng hô trên Gemini và ChatGPT, kèm 4 công cụ kiểm chứng văn phong.',featureList:['Semantica Lite (Gemini Custom Gem dịch nhanh, sát nguyên văn)','Semantica Translator (ChatGPT GPT dịch theo ngữ cảnh và giọng văn)','Semantica Heavy Thinking (ChatGPT GPT phân tích ẩn dụ, thành ngữ, chơi chữ)','Semantica Appraisal (Thẩm định nội dung và trích dẫn nguồn)','Semantica Impersonal (Biên tập diễn đạt tự nhiên)','Semantipedia (Chuẩn hóa văn phong bách khoa toàn thư)','Semantica Retrieval (Truy xuất và xác minh văn phong)'],offers:{'@type':'Offer',price:'0',priceCurrency:'VND'},author:{'@type':'Person',name:'陈重善 (Sebastian)'},isPartOf:{'@id':base+'#website'}}
  ]};
  let out=source.replace(/(<meta\s+(?:property="og:image(?::secure_url)?"|name="twitter:image")\s+content=")([^"]*)("[^>]*>)/g,(_,a,cur,b)=>{
    const file=(cur||'').split('/').pop()||imgFile;
    return a+escape(new URL(file,base).href)+b;
  }).replace(/(<link\s+rel="alternate"\s+type="text\/plain"\s+href=")[^"]*("[^>]*>)/g,(_,a,b)=>a+escape(llms)+b);
  const injected=[];
  if(/<link\s+rel="canonical"\s+href="[^"]*"/i.test(out))out=out.replace(/(<link\s+rel="canonical"\s+href=")[^"]*(")/i,(_,a,b)=>a+escape(base)+b);
  else injected.push(`    <link rel="canonical" href="${escape(base)}">`);
  if(/<meta\s+property="og:url"\s+content="[^"]*"/i.test(out))out=out.replace(/(<meta\s+property="og:url"\s+content=")[^"]*(")/i,(_,a,b)=>a+escape(base)+b);
  else injected.push(`    <meta property="og:url" content="${escape(base)}">`);
  const jsonLd=`<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script>`;
  if(/<script\s+type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/i.test(out))out=out.replace(/<script\s+type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/i,jsonLd);
  else injected.push(`    ${jsonLd}`);
  return injected.length?out.replace('</head>',injected.join('\n')+'\n</head>'):out;
}
export function robotsText(base,training='allow'){
  let text='User-agent: *\nAllow: /\n';
  if(training==='deny')for(const bot of ['GPTBot','ClaudeBot','Google-Extended'])text+=`\nUser-agent: ${bot}\nDisallow: /\n`;
  return text+`\nSitemap: ${new URL('sitemap.xml',base).href}\n`;
}
export const sitemapXml=(base,lastmod=new Date().toISOString().slice(0,10))=>`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${escape(normalizeBase(base))}</loc><lastmod>${escape(lastmod)}</lastmod></url></urlset>\n`;
export const netlifyHeaders=()=>`/*
  X-Frame-Options: SAMEORIGIN
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin

/
  Cache-Control: public, max-age=0, must-revalidate
  X-Robots-Tag: index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1

/index.html
  Cache-Control: public, max-age=0, must-revalidate
  X-Robots-Tag: index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1

/404.html
  X-Robots-Tag: noindex, nofollow

/googled6366f4e056b0370.html
  X-Robots-Tag: noindex, nofollow

/dmca-validation.html
  X-Robots-Tag: noindex, nofollow

/robots.txt
  Content-Type: text/plain; charset=utf-8
  Cache-Control: public, max-age=3600, must-revalidate

/sitemap.xml
  Content-Type: application/xml; charset=utf-8
  Cache-Control: public, max-age=3600, must-revalidate

/llms.txt
  Content-Type: text/plain; charset=utf-8
  Cache-Control: public, max-age=3600, must-revalidate

/llms-full.md
  Content-Type: text/markdown; charset=utf-8
  Cache-Control: public, max-age=3600, must-revalidate

/site.webmanifest
  Content-Type: application/manifest+json; charset=utf-8
  Cache-Control: public, max-age=86400

/vendor/*
  Cache-Control: public, max-age=31536000, immutable

/*.webp
  Cache-Control: public, max-age=604800
`;
export function readerMarkdown(source,base){
  const window=new Window({settings:{enableCSSFileLoading:false,enableJavaScriptEvaluation:false,enableImageFileLoading:false}});window.document.write(source.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<link\b[^>]*>/gi,''));
  const paragraphs=['# Semantica · 语义学 v2.0','Trang giới thiệu trợ lý dịch thuật và kiểm chứng văn phong. Demo là minh họa có sẵn; không gọi AI trực tiếp.'];
  for(const section of window.document.querySelectorAll('[data-section-label]')){
    paragraphs.push('## '+section.dataset.sectionLabel);
    for(const node of section.querySelectorAll('h2,h3,h4,p,.proof-card > b,.proof-desc,.opt-for,.use-steps li')){
      const text=node.textContent.replace(/\s+/g,' ').trim();if(text)paragraphs.push(text);
    }
    for(const link of section.querySelectorAll('a[href]'))if(/^https?:/.test(link.href))paragraphs.push(`[${link.getAttribute('aria-label')||link.textContent.trim()}](${link.href})`);
  }
  paragraphs.push(`[Trang chính](${normalizeBase(base)})`);window.close();return paragraphs.join('\n\n')+'\n';
}
export async function publicResources(base,{training='allow'}={}){
  base=normalizeBase(base);const source=await fs.readFile(path.join(projectRoot,'index.html'),'utf8');
  return new Map([
    ['index.html',publicHtml(source,base)],['robots.txt',robotsText(base,training)],['sitemap.xml',sitemapXml(base)],
    ['llms.txt',(await fs.readFile(path.join(projectRoot,'llms.txt'),'utf8')).replaceAll('./index.html',base).replaceAll('https://semantice.netlify.app/',base)],
    ['llms-full.md',readerMarkdown(source,base)],
    ['404.html',`<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>404 · Không tìm thấy trang — Semantica</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#050505;color:#f8fafc;font-family:system-ui,-apple-system,sans-serif;text-align:center;padding:24px}main{max-width:460px}h1{font-size:2rem;margin:0 0 12px}p{color:#94a3b8;line-height:1.6;margin:0 0 24px}a{display:inline-block;padding:12px 24px;border-radius:999px;background:#38bdf8;color:#050505;font-weight:700;text-decoration:none}</style></head><body><main><h1>404 · Không tìm thấy trang</h1><p>Đường dẫn bạn mở không tồn tại hoặc đã được chuyển về trang chính của Semantica.</p><a href="${escape(base)}">Về trang chính Semantica →</a></main></body></html>`],
    ['_headers',netlifyHeaders()]
  ]);
}
export async function buildPublic(base,{training='allow'}={}){
  base=normalizeBase(base);if(new URL(base).protocol!=='https:')throw Error('Bản public cần URL HTTPS thật.');
  if(['localhost','127.0.0.1','::1'].includes(new URL(base).hostname))throw Error('Không dùng địa chỉ local làm canonical public.');
  if(!['allow','deny'].includes(training))throw Error('training phải là allow hoặc deny.');
  const output=path.join(projectRoot,'dist');await fs.rm(output,{recursive:true,force:true});await fs.mkdir(output,{recursive:true});
  const audit=JSON.parse(await fs.readFile(path.join(projectRoot,'reports/file-audit.json'),'utf8'));
  for(const {path:relative} of audit.files){const target=path.join(output,relative);await fs.mkdir(path.dirname(target),{recursive:true});await fs.copyFile(path.join(projectRoot,relative),target);}
  const generated=await publicResources(base,{training});for(const [relative,text] of generated)await fs.writeFile(path.join(output,relative),text);
  await fs.writeFile(path.join(projectRoot,'reports/public-build-manifest.json'),JSON.stringify({baseUrl:base,trainingBots:training,files:[...new Set([...audit.files.map(f=>f.path),...generated.keys()])]},null,2)+'\n');
  return output;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const args=process.argv.slice(2),base=args[args.indexOf('--url')+1],training=args.includes('--training')?args[args.indexOf('--training')+1]:'allow';
  if(!args.includes('--url')||!base)throw Error('Chưa có tên miền: dùng npm run prepare:public -- --url https://ten-mien-cua-ban/');
  console.log('Prepared static website:',await buildPublic(base,{training}));
}
