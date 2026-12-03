import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
export async function launchBrowser({engine='chromium'}={}){
  let playwright;
  try{playwright=require('playwright');}catch(error){
    if(!process.env.SEMANTICA_PLAYWRIGHT_MODULE)throw new Error('Cần cài Playwright: npm install --save-dev playwright; npx playwright install chromium. '+error.message);
    playwright=require(process.env.SEMANTICA_PLAYWRIGHT_MODULE);
  }
  if(engine==='webkit')return playwright.webkit.launch({headless:true});
  for(const channel of [process.env.SEMANTICA_BROWSER_CHANNEL||'chrome','msedge',undefined]){
    try{return await playwright.chromium.launch({headless:true,...(channel?{channel}:{})});}catch(error){if(!channel)throw error;}
  }
}
