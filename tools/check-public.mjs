import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {Window} from 'happy-dom';
import {startLocalServer} from './local-server.mjs';
import {launchBrowser} from './browser-runtime.mjs';
import {normalizeBase,projectRoot} from './public-build.mjs';
import {parseRobots,allowedFor} from './robots-rules.mjs';

const run=promisify(execFile),args=process.argv.slice(2),local=args.includes('--local');
const value=(name,fallback)=>args.includes(name)?args[args.indexOf(name)+1]:fallback;
if(!local&&!value('--url',process.env.TARGET_URL))throw Error('Dùng --local hoặc --url https://website-cua-ban/');
const folder=path.resolve(projectRoot,value('--out','reports/public-check'));
await fs.mkdir(folder,{recursive:true});
const references={robots:'https://www.rfc-editor.org/rfc/rfc9309.html',google:'https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics',openai:'https://developers.openai.com/api/docs/bots',aria:'https://playwright.dev/docs/aria-snapshots',llms:'https://github.com/AnswerDotAI/llms-txt',jina:'https://github.com/jina-ai/reader',crawl4ai:'https://github.com/unclecode/crawl4ai'};
const checks=[],log=[],core=['Lite','Translator','Heavy Thinking','Semantica Appraisal','Semantica Impersonal','Semantipedia','Semantica Retrieval'];
const sha=text=>createHash('sha256').update(text).digest('hex');
const save=(file,text)=>fs.writeFile(path.join(folder,file),typeof text==='string'?text:JSON.stringify(text,null,2)+'\n');
function record(name,status,detail,evidence,reference='google'){
  checks.push({name,status,detail,evidence,reference:references[reference]||reference});
  const line=`${status} ${name}: ${detail} [${evidence}] (${references[reference]||reference})`;log.push(line);console.log(line);
}
function htmlDoc(html){const w=new Window({settings:{enableJavaScriptEvaluation:false,enableCSSFileLoading:false,enableImageFileLoading:false}});w.document.write(html.replace(/<script\b([^>]*)>[\s\S]*?<\/script>/gi,(all,attributes)=>attributes.includes('application/ld+json')?all:''));return w;}
function facts(doc){return {title:doc.title,description:doc.querySelector('meta[name=description]')?.content||'',robots:doc.querySelector('meta[name=robots]')?.content||'',canonical:[...doc.querySelectorAll('link[rel=canonical]')].map(link=>link.getAttribute('href')),og:[...doc.querySelectorAll('meta[property^="og:"]')].map(meta=>({property:meta.getAttribute('property'),content:meta.content})),jsonLd:[...doc.querySelectorAll('script[type="application/ld+json"]')].map(script=>JSON.parse(script.textContent))};}
const hasCore=text=>core.every(name=>text.normalize('NFC').includes(name));
let app,browser,base,report;
try{
  if(local)app=await startLocalServer({prepared:true,training:value('--training','allow')});
  base=normalizeBase(app?.url||value('--url',process.env.TARGET_URL));
  async function capture(file,url,{method='GET',agent='Semantica-Readiness-Check/1.0'}={}){
    const response=await fetch(url,{method,headers:{'User-Agent':agent},signal:AbortSignal.timeout(25000)}),text=method==='HEAD'?'':await response.text();
    await save(file,text);await save(file+'.headers.json',{requested:url,url:response.url,status:response.status,headers:Object.fromEntries(response.headers)});
    return {response,text};
  }
  try{const result=await run(process.platform==='win32'?'curl.exe':'curl',['-sS','-I','--max-time','20',new URL('/robots.txt',base).href],{timeout:25000,maxBuffer:1000000});await save('robots-curl-head.txt',result.stdout);log.push('$ curl -sS -I '+new URL('/robots.txt',base).href+'\n'+result.stdout);}catch(error){await save('robots-curl-head.txt',String(error));record('CURL_HEAD','WARN','Không chạy được curl; vẫn kiểm tra HEAD/GET bằng HTTP client.','robots-curl-head.txt','robots');}
  const robots=await capture('robots.txt',new URL('/robots.txt',base)),parsed=parseRobots(robots.text);
  record('ROBOTS_HTTP',robots.response.status===200&&/text\/plain/i.test(robots.response.headers.get('content-type')||'')?'PASS':'FAIL',`HTTP ${robots.response.status}; ${robots.response.headers.get('content-type')}`,'robots.txt.headers.json','robots');
  const bots=[['Googlebot Smartphone','Googlebot','Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'],['Googlebot Desktop','Googlebot','Mozilla/5.0 AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'],...['OAI-SearchBot','GPTBot','ClaudeBot','PerplexityBot','ChatGPT-User'].map(name=>[name,name,name+'/1.0'])];
  const policies=bots.map(([name,token])=>({name,token,...allowedFor(parsed,token,base)}));policies.push({name:'Google-Extended',token:'Google-Extended',robotsOnly:true,...allowedFor(parsed,'Google-Extended',base)});
  await save('bot-policy.json',{policies,note:'These are HTTP user-agent and rules probes, not verified crawler IPs. ChatGPT-User is user-triggered; Google-Extended is a control token.'});
  const searchAllowed=policies.filter(p=>['Googlebot','OAI-SearchBot','PerplexityBot'].includes(p.token)).every(p=>p.allowed);
  record('SEARCH_BOT_RULES',searchAllowed?'PASS':'FAIL',`Quy tắc cho bot tìm kiếm; training=${value('--training','allow')}. Không chứng minh truy cập từ IP bot thật.`,'bot-policy.json','robots');
  const source=await capture('raw-html.html',base,{agent:bots[0][2]}),w=htmlDoc(source.text),doc=w.document,raw=facts(doc);
  doc.querySelectorAll('script,style,noscript').forEach(el=>el.remove());const rawText=doc.querySelector('#main-content')?.textContent||'';
  await save('raw-facts.json',{...raw,corePresent:core.map(name=>({name,present:rawText.includes(name)}))});
  record('RAW_CORE_HTML',source.response.status===200&&hasCore(rawText)?'PASS':'FAIL',`HTTP ${source.response.status}; ${core.filter(n=>rawText.includes(n)).length}/${core.length} công cụ có sẵn trong HTML, không lấy tên từ script.`,'raw-html.html');
  record('RAW_METADATA',raw.title&&raw.description&&raw.canonical.length===1&&raw.jsonLd.length&&raw.og.some(meta=>meta.property==='og:image'&&/^https?:/.test(meta.content))?'PASS':'FAIL','Title, description, canonical duy nhất, OG image tuyệt đối và JSON-LD parse được.','raw-facts.json');
  record('NO_NOINDEX',!/noindex|none/i.test(raw.robots)&&!/noindex/i.test(source.response.headers.get('x-robots-tag')||'')?'PASS':'FAIL','Kiểm tra meta robots và X-Robots-Tag thực tế.','raw-html.html.headers.json');
  const badLinks=[...doc.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')).filter(href=>!href||href==='#'||/^javascript:|^#\//i.test(href));
  const fragments=[...doc.querySelectorAll('a[href^="#"]')].map(a=>a.getAttribute('href')).filter(href=>href.length>1&&!doc.getElementById(decodeURIComponent(href.slice(1))));
  await save('links.json',{badLinks,missingFragments:fragments,note:'Valid #section anchors and interactive tab buttons are not treated as broken page navigation.'});record('CRAWLABLE_LINKS',badLinks.length||fragments.length?'FAIL':'PASS',`${badLinks.length} placeholder links; ${fragments.length} fragment đích không tồn tại.`,'links.json');w.close();
  for(const [name,token,agent] of bots){const result=await capture('raw-'+token.toLowerCase()+(name.includes('Desktop')?'-desktop':'')+'.html',base,{agent});record('HTTP_'+name.replaceAll(' ','_'),result.response.status===200&&sha(result.text)===sha(source.text)?'PASS':'FAIL',`HTTP ${result.response.status}; HTML ${sha(result.text)===sha(source.text)?'giống':'khác'} bản chuẩn. Đây chỉ là UA giả lập.`, 'raw-'+token.toLowerCase()+(name.includes('Desktop')?'-desktop':'')+'.html',token.includes('GPT')||token.includes('OAI')?'openai':'google');}
  const assets=JSON.parse(await fs.readFile(path.join(projectRoot,'reports/file-audit.json'),'utf8')).files.map(file=>file.path).filter(file=>!['index.html','vendor/README.md'].includes(file));const assetEvidence=[];
  for(const relative of assets){const url=new URL(relative,base),response=await fetch(url,{method:'HEAD',signal:AbortSignal.timeout(15000)});assetEvidence.push({url:url.href,status:response.status,googleAllowed:allowedFor(parsed,'Googlebot',url).allowed});}
  await save('assets.json',assetEvidence);record('RENDER_ASSETS',assetEvidence.every(a=>a.status===200&&a.googleAllowed)?'PASS':'FAIL',`${assetEvidence.length} tài nguyên local kiểm tra HEAD và robots cho Googlebot.`,'assets.json','robots');
  const sitemap=parsed.sitemaps[0];
  if(!sitemap)record('SITEMAP','FAIL','robots.txt chưa khai báo sitemap.','robots.txt','robots');
  else{
    const site=await capture('sitemap.xml',sitemap),xmlWindow=new Window(),xml=new xmlWindow.DOMParser().parseFromString(site.text,'application/xml'),urls=[...xml.querySelectorAll('loc')].map(el=>el.textContent),results=[];
    for(const url of urls){const item=await fetch(url,{method:'GET',signal:AbortSignal.timeout(25000)});results.push({url,status:item.status,canonical:url===raw.canonical[0]});await item.body?.cancel();}
    await save('sitemap-results.json',results);record('SITEMAP',site.response.status===200&&!xml.querySelector('parsererror')&&results.length>0&&results.every(r=>r.status===200&&r.canonical)?'PASS':'FAIL',`HTTP ${site.response.status}; ${results.length} URL; đối chiếu canonical.`,'sitemap-results.json','robots');xmlWindow.close();
  }
  const notFound=await capture('not-found.html',new URL('trang-khong-ton-tai-404-test',base));record('REAL_404',notFound.response.status===404?'PASS':'FAIL',`Đường dẫn không tồn tại trả HTTP ${notFound.response.status}.`,'not-found.html.headers.json');
  const reader=await capture('llms.txt',new URL('llms.txt',base));record('LLMS_TXT',reader.response.status===200&&reader.text.includes('Semantipedia')?'PASS':'FAIL',`HTTP ${reader.response.status}; đây là đề xuất cung cấp ngữ cảnh, không bảo đảm bot sẽ dùng.`,'llms.txt','llms');
  browser=await launchBrowser();const browserVersion=browser.version();
  for(const variant of [{id:'google-smartphone',js:true,width:390,height:844,agent:bots[0][2]},{id:'google-desktop',js:true,width:1440,height:960,agent:bots[1][2]},{id:'no-js',js:false,width:390,height:844,agent:'Semantica-No-JS-Reader/1.0'}]){
    const context=await browser.newContext({viewport:{width:variant.width,height:variant.height},javaScriptEnabled:variant.js,userAgent:variant.agent}),page=await context.newPage(),errors=[],responses=[];
    page.on('pageerror',error=>errors.push(error.message));page.on('response',response=>responses.push({url:response.url(),status:response.status()}));
    let loadNote=null;await page.goto(base,{waitUntil:'networkidle',timeout:30000}).catch(error=>{loadNote=error.message;});
    const aria=await page.locator('body').ariaSnapshot(),rendered=await page.content(),meta=await page.evaluate(()=>({robots:document.querySelector('meta[name=robots]')?.content||'',canonical:[...document.querySelectorAll('link[rel=canonical]')].map(link=>link.href)}));
    await save(variant.id+'.aria.yaml',aria);await save(variant.id+'.rendered.html',rendered);await save(variant.id+'.browser.json',{browserVersion,errors,responses,loadNote,metadata:meta});await page.screenshot({path:path.join(folder,variant.id+'.png')});
    record('ARIA_'+variant.id,hasCore(aria)?'PASS':'FAIL',`${core.filter(name=>aria.includes(name)).length}/${core.length} công cụ đọc được trước thao tác bỏ intro; Chrome ${browserVersion}.`,variant.id+'.aria.yaml','aria');
    record('METADATA_STABLE_'+variant.id,JSON.stringify(meta.canonical)===JSON.stringify(raw.canonical)&&meta.robots===raw.robots?'PASS':'FAIL','Canonical và robots giống HTTP HTML ban đầu.',variant.id+'.browser.json');
    record('JAVASCRIPT_'+variant.id,errors.length?'FAIL':'PASS',`${errors.length} lỗi thực thi; ${loadNote?'có ghi chú tải mạng':'networkidle đạt'}.`,variant.id+'.browser.json');await context.close();
  }
  if(args.includes('--external-readers')&&!local){const jina=await capture('jina-reader.md','https://r.jina.ai/'+base);record('JINA_READER',jina.response.status===200&&hasCore(jina.text)?'PASS':'FAIL',`HTTP ${jina.response.status}; đối chiếu tên công cụ.`, 'jina-reader.md','jina');}
  else record('JINA_READER','SKIP',local?'Chưa có URL public; dịch vụ bên ngoài không thể đọc loopback.':'Chạy thêm --external-readers để kiểm tra Jina thực tế.','audit.log','jina');
  if(args.includes('--crawl4ai')){
    try{const result=await run(process.env.PYTHON||'python',[path.join(projectRoot,'tools/crawl4ai-probe.py'),base,path.join(folder,'crawl4ai.md')],{timeout:90000,maxBuffer:2000000});await save('crawl4ai.log',result.stdout);const text=await fs.readFile(path.join(folder,'crawl4ai.md'),'utf8');record('CRAWL4AI',hasCore(text)?'PASS':'FAIL',result.stdout.trim(),'crawl4ai.log','crawl4ai');}
    catch(error){await save('crawl4ai.log',String(error.stderr||error));record('CRAWL4AI','SKIP','Crawl4AI chưa sẵn sàng; xem log cài đặt/runtime. Không coi là PASS.','crawl4ai.log','crawl4ai');}
  }else record('CRAWL4AI','SKIP','Dùng --crawl4ai sau khi cài Python Crawl4AI và browser của nó.','audit.log','crawl4ai');
  record('PUBLIC_INDEXING','NOT_VERIFIED',local?'Chưa có tên miền public. Không xác nhận Google/AI đã crawl hoặc index.':'HTTP/ARIA không chứng minh đã được index; cần Search Console và log crawler thật.','audit.log');
  report={mode:local?'local-prepared-preview':'public-http-probe',baseUrl:base,sourceSha256:sha(await fs.readFile(path.join(projectRoot,'index.html'))),browserVersion,checks,pass:checks.every(check=>check.status!=='FAIL'),publicIndexingVerified:false,realCrawlerIpsVerified:false,references};
}catch(error){record('AUDIT_EXECUTION','FAIL',String(error.stack||error),'audit.log');report={mode:local?'local-prepared-preview':'public-http-probe',baseUrl:base,checks,pass:false,publicIndexingVerified:false};}
finally{
  if(browser)await browser.close();if(app){await save('local-http-requests.json',app.requests);await app.close();}
  await save('audit.log',log.join('\n')+'\n');await save('summary.json',report);console.log(`Evidence: ${folder}`);if(!report.pass)process.exitCode=1;
}
