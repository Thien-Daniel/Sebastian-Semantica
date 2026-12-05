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
  const image=new URL(imgFile,base).href,llms=new URL('llms.txt',base).href,logo=new URL('icon-512.png',base).href;
  const schema={'@context':'https://schema.org','@graph':[
    {'@type':'WebSite','@id':base+'#website',name:'Semantica',alternateName:['Semantice','Sema','Semantica 2','Semantica v2.0','语义学 v2.0','Semantica AI','AI dịch truyện Semantica','Trợ lý dịch thuật Semantica'],url:base,inLanguage:'vi-VN',publisher:{'@id':base+'#organization'}},
    {'@type':'Organization','@id':base+'#organization',name:'Semantica',alternateName:['Semantice','Sema','Semantica 2','语义学 v2.0'],url:base,logo:{'@type':'ImageObject',url:logo,width:512,height:512},image,sameAs:['https://github.com/Thien-Daniel/Sebastian-Semantica','https://ministudiovn.netlify.app/']},
    {'@type':'WebPage','@id':base+'#webpage',url:base,name:'Semantica 2 (Semantice · 语义学 v2.0) — AI Dịch Truyện, Văn Học & Kiểm Chứng Văn Phong',description:'Semantica 2 (Semantice / Sema · 语义学 v2.0): bộ trợ lý AI dịch truyện, tiểu thuyết, văn học & tài liệu chuyên ngành miễn phí trên Gemini và ChatGPT, cùng 4 công cụ kiểm chứng văn phong.',isPartOf:{'@id':base+'#website'},about:{'@id':base+'#webapp'},primaryImageOfPage:{'@type':'ImageObject',url:image,width:1200,height:630},inLanguage:'vi-VN'},
    {'@type':'WebApplication','@id':base+'#webapp',name:'Semantica',alternateName:['Semantice','Sema','Semantica 2','语义学 v2.0'],url:base,sameAs:['https://github.com/Thien-Daniel/Sebastian-Semantica'],image,applicationCategory:'UtilitiesApplication',operatingSystem:'Web',inLanguage:'vi-VN',keywords:'Semantica, Semantice, Sema, Semantica 2 dịch, AI dịch, AI dịch truyện, dịch tiểu thuyết, dịch văn học, dịch chuyên ngành, Gemini Gem, ChatGPT GPT',description:'Bộ trợ lý AI dịch truyện, tiểu thuyết, văn học và tài liệu chuyên ngành ưu tiên nguyên nghĩa, sắc thái và cách xưng hô trên Gemini và ChatGPT, kèm 4 công cụ kiểm chứng văn phong.',featureList:['Semantica Lite (Gemini Custom Gem AI dịch nhanh chương truyện dài, sát nguyên văn)','Semantica Translator (ChatGPT GPT dịch truyện, tiểu thuyết và văn học theo ngữ cảnh, xưng hô)','Semantica Heavy Thinking (ChatGPT GPT phân tích ẩn dụ, thơ cổ, thành ngữ, chơi chữ)','Semantica Appraisal (Thẩm định nội dung và trích dẫn nguồn)','Semantica Impersonal (Biên tập bản dịch AI diễn đạt tự nhiên hơn)','Semantipedia (Chuẩn hóa văn phong bách khoa toàn thư)','Semantica Retrieval (Truy xuất và xác minh văn phong)'],offers:{'@type':'Offer',price:'0',priceCurrency:'VND'},author:{'@type':'Person',name:'陈重善 (Sebastian)',url:'https://github.com/Thien-Daniel'},isPartOf:{'@id':base+'#website'}},
    {'@type':'FAQPage','@id':base+'#faq',mainEntity:[
      {'@type':'Question',name:'Semantica 2 (Semantice / Sema) dùng để AI dịch truyện và tiểu thuyết như thế nào?',acceptedAnswer:{'@type':'Answer',text:'Bạn chỉ cần mở Semantica Lite trên Google Gemini hoặc Translator / Heavy Thinking trên ChatGPT từ trang chủ semantice.netlify.app, dán câu lệnh thiết lập bối cảnh (cổ đại, tiên hiệp, hiện đại, light novel...) và cặp đại từ xưng hô nhân vật, sau đó gửi từng đoạn truyện dưới 3.000 chữ để AI dịch mượt mà, giữ trọn giọng kể mà không bị thô cứng như dịch máy thông thường.'}},
      {'@type':'Question',name:'Semantica, Semantice và Sema có phải cùng một công cụ dịch AI không?',acceptedAnswer:{'@type':'Answer',text:'Đúng vậy. Semantica (语义学 v2.0, thường gọi tắt là Sema hoặc Semantica 2) đặt trang điều hướng chính thức tại địa chỉ https://semantice.netlify.app/ (Semantice) và mã nguồn mở tại GitHub Sebastian-Semantica.'}},
      {'@type':'Question',name:'Nên chọn Lite (Gemini) hay Translator / Heavy Thinking (ChatGPT) khi dịch truyện dài kỳ?',acceptedAnswer:{'@type':'Answer',text:'Chọn Semantica Lite trên Gemini khi cần cửa sổ ngữ cảnh lớn, tốc độ nhanh và bám sát nguyên văn cho chương truyện dài. Chọn Translator trên ChatGPT khi ưu tiên lời văn tiểu thuyết uyển chuyển, cảm xúc và đúng xưng hô; chuyển sang Heavy Thinking khi gặp đoạn thơ cổ, chơi chữ, ẩn dụ hoặc thuật ngữ học thuật phức tạp.'}},
      {'@type':'Question',name:'Semantica 2 dịch có miễn phí không và hỗ trợ những ngôn ngữ nào?',acceptedAnswer:{'@type':'Answer',text:'Semantica hoàn toàn miễn phí và không thu phí trung gian. Các trợ lý hoạt động trực tiếp trên tài khoản Gemini hoặc ChatGPT cá nhân của bạn, hỗ trợ dịch đa chiều Trung – Việt, Anh – Việt, Nhật – Việt, Hàn – Việt và nhiều ngôn ngữ khác cho cả truyện chữ, tiểu thuyết lẫn tài liệu chuyên ngành, y khoa, kỹ thuật.'}},
      {'@type':'Question',name:'Bốn công cụ Kiểm chứng văn phong (Appraisal, Impersonal, Semantipedia, Retrieval) dùng khi nào?',acceptedAnswer:{'@type':'Answer',text:'Sau khi AI dịch hoặc soạn thảo xong, bạn có thể dùng Semantica Impersonal để chuốt lại câu văn tự nhiên hết mùi máy móc, Appraisal để thẩm định nguồn trích dẫn, Semantipedia để viết theo chuẩn bách khoa khách quan, và Retrieval để rà dấu vết văn phong AI.'}}
    ]}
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
export const sitemapXml=(base,lastmod=new Date().toISOString().slice(0,10))=>{
  const norm=normalizeBase(base),og=new URL('og-banner.png',norm).href,guide=new URL('ai-dich-truyen.html',norm).href;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"><url><loc>${escape(norm)}</loc><lastmod>${escape(lastmod)}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority><image:image><image:loc>${escape(og)}</image:loc><image:title>Semantica 2 (Semantice · 语义学 v2.0) — AI Dịch Truyện, Văn Học &amp; Kiểm Chứng Văn Phong</image:title><image:caption>Bộ trợ lý AI dịch truyện, tiểu thuyết, văn học &amp; tài liệu chuyên ngành miễn phí trên Gemini và ChatGPT cùng 4 công cụ kiểm chứng văn phong.</image:caption></image:image></url><url><loc>${escape(guide)}</loc><lastmod>${escape(lastmod)}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority><image:image><image:loc>${escape(og)}</image:loc><image:title>Hướng dẫn AI Dịch Truyện Mượt Bằng Gemini &amp; ChatGPT — Semantica 2</image:title><image:caption>Quy trình 4 bước và bộ prompt mẫu giúp AI dịch truyện chữ, tiểu thuyết, light novel sát nghĩa, giữ đúng xưng hô.</image:caption></image:image></url></urlset>\n`;
};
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

/ai-dich-truyen.html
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
  const paragraphs=['# Semantica 2 (Semantice / Sema · 语义学 v2.0)','Trang giới thiệu và điều hướng bộ trợ lý AI dịch truyện, tiểu thuyết, văn học, tài liệu chuyên ngành và kiểm chứng văn phong trên Gemini & ChatGPT. Demo là minh họa có sẵn; không gọi AI trực tiếp.'];
  for(const section of window.document.querySelectorAll('[data-section-label]')){
    paragraphs.push('## '+section.dataset.sectionLabel);
    for(const node of section.querySelectorAll('h2,h3,h4,p,.proof-card > b,.proof-desc,.opt-for,.use-steps li')){
      const text=node.textContent.replace(/\s+/g,' ').trim();if(text)paragraphs.push(text);
    }
    for(const link of section.querySelectorAll('a[href]'))if(/^https?:/.test(link.href))paragraphs.push(`[${link.getAttribute('aria-label')||link.textContent.trim()}](${link.href})`);
  }
  const faq=window.document.getElementById('sem-faq');
  if(faq){
    paragraphs.push('## Câu hỏi thường gặp (FAQ)');
    for(const det of faq.querySelectorAll('details')){
      const q=det.querySelector('summary')?.textContent.replace(/\s+/g,' ').trim();
      const a=det.querySelector('p')?.textContent.replace(/\s+/g,' ').trim();
      if(q&&a)paragraphs.push(`### ${q}\n${a}`);
    }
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
