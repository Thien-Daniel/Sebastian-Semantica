// Real-browser performance audit: startup (mobile 4x CPU) + scroll/hover frame timing.
// Usage: node tools/perf-audit.mjs [label]   -> writes reports/perf-audit-<label>.json
import fs from 'node:fs/promises';
import path from 'node:path';
import {launchBrowser} from './browser-runtime.mjs';
import {startLocalServer} from './local-server.mjs';
import {projectRoot} from './public-build.mjs';

const label = process.argv[2] || 'current';
const app = await startLocalServer();
const browser = await launchBrowser({engine: 'chromium'});
const report = {label, url: app.url, runs: {}};

const observerScript = () => {
  window.__perf = {longTasks: [], lcp: 0, cls: 0, greeting: null, frames: []};
  try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__perf.longTasks.push({start: Math.round(e.startTime), dur: Math.round(e.duration)}))).observe({type: 'longtask', buffered: true}); } catch {}
  try { new PerformanceObserver(l => l.getEntries().forEach(e => { window.__perf.lcp = Math.round(e.startTime); })).observe({type: 'largest-contentful-paint', buffered: true}); } catch {}
  try { new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) window.__perf.cls += e.value; })).observe({type: 'layout-shift', buffered: true}); } catch {}
  const check = () => { const n = document.querySelector('#greetingContainer .char-in'); if (n && getComputedStyle(n).opacity === '1') window.__perf.greeting = Math.round(performance.now()); else requestAnimationFrame(check); };
  requestAnimationFrame(check);
};

const frameProbe = async (page, ms) => page.evaluate(ms => new Promise(res => {
  const t = []; let last = performance.now(); const end = last + ms;
  const f = now => { t.push(now - last); last = now; if (now < end) requestAnimationFrame(f); else res(t); };
  requestAnimationFrame(f);
}), ms);
const summarize = t => { const s = [...t].sort((a, b) => a - b); const p = q => +s[Math.min(s.length - 1, Math.floor(q * s.length))].toFixed(1); return {frames: t.length, p50: p(.5), p95: p(.95), max: +s[s.length - 1].toFixed(1), over33ms: t.filter(x => x > 33.4).length, over50ms: t.filter(x => x > 50).length}; };

async function run(name, {viewport, mobile, cpu, scrollSteps}) {
  const context = await browser.newContext({viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 3 : 1});
  const page = await context.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  let bytes = 0; page.on('response', async r => { try { const b = await r.body(); bytes += b.length; } catch {} });
  const cdp = await context.newCDPSession(page);
  await cdp.send('Performance.enable');
  if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', {rate: cpu});
  await page.addInitScript(observerScript);
  const t0 = Date.now();
  await page.goto(app.url, {waitUntil: 'load', timeout: 60000});
  const loadMs = Date.now() - t0;
  await page.waitForFunction(() => window.__perf.greeting !== null, {}, {timeout: 30000}).catch(() => {});
  await page.waitForFunction(() => window.__semanticaWorkspaceReady, {}, {timeout: 30000}).catch(() => {});
  const startup = await page.evaluate(() => ({
    greeting: window.__perf.greeting,
    fcp: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime || 0),
    dcl: Math.round(performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd),
    lcp: window.__perf.lcp, readyAt: Math.round(performance.now()),
    longTasks: window.__perf.longTasks.slice(), domNodes: document.getElementsByTagName('*').length,
  }));
  startup.loadMs = loadMs; startup.tbt = startup.longTasks.reduce((a, t) => a + Math.max(0, t.dur - 50), 0);
  startup.longTaskCount = startup.longTasks.length; startup.longestTask = Math.max(0, ...startup.longTasks.map(t => t.dur));
  delete startup.longTasks;
  // Intro idle frames
  const introFrames = summarize(await frameProbe(page, 2500));
  // Skip intro, then scroll through the page
  await page.evaluate(() => document.getElementById('intro-skip')?.click());
  await page.waitForFunction(() => !document.documentElement.classList.contains('intro-locked'), {}, {timeout: 10000}).catch(() => {});
  await page.waitForTimeout(800);
  const lt0 = await page.evaluate(() => window.__perf.longTasks.length);
  const scrollPromise = page.evaluate(async steps => {
    const max = document.documentElement.scrollHeight - innerHeight;
    for (let i = 1; i <= steps; i++) { scrollTo(0, max * i / steps); await new Promise(r => requestAnimationFrame(r)); }
  }, scrollSteps);
  const scrollFrames = summarize(await Promise.all([frameProbe(page, 4000), scrollPromise]).then(r => r[0]));
  const scrollLong = await page.evaluate(n => window.__perf.longTasks.slice(n), lt0);
  let hoverFrames = null;
  if (!mobile) {
    await page.evaluate(() => scrollTo(0, document.getElementById('options').offsetTop));
    await page.waitForTimeout(1500);
    const cards = await page.$$('.card, .proof-card, .gd-step, .toc-link, #quickNav a');
    const probe = frameProbe(page, 3000);
    for (const c of cards.slice(0, 30)) { try { await c.hover({timeout: 300, force: true}); } catch {} }
    hoverFrames = summarize(await probe);
  }
  const metrics = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.filter(m => ['JSHeapUsedSize', 'Nodes', 'LayoutCount', 'RecalcStyleCount', 'LayoutDuration', 'RecalcStyleDuration', 'ScriptDuration', 'TaskDuration'].includes(m.name)).map(m => [m.name, +m.value.toFixed(3)]));
  report.runs[name] = {startup, introFrames, scrollFrames, scrollLongTasks: {count: scrollLong.length, total: scrollLong.reduce((a, t) => a + t.dur, 0), longest: Math.max(0, ...scrollLong.map(t => t.dur))}, hoverFrames, metrics, transferredBytes: bytes, cls: await page.evaluate(() => +window.__perf.cls.toFixed(4)), errors};
  await context.close();
}

try {
  // Warm-up load: the first page in a fresh browser pays one-off system font/GPU initialisation, which is not site cost.
  { const c = await browser.newContext(); const p = await c.newPage(); await p.goto(app.url, {waitUntil: 'load'}).catch(() => {}); await p.waitForTimeout(1500); await c.close(); }
  await run('mobile-390-cpu4', {viewport: {width: 390, height: 844}, mobile: true, cpu: 4, scrollSteps: 120});
  await run('desktop-1440', {viewport: {width: 1440, height: 900}, mobile: false, cpu: 1, scrollSteps: 160});
} finally {
  await browser.close(); await app.close();
}
const out = path.join(projectRoot, 'reports', `perf-audit-${label}.json`);
await fs.writeFile(out, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
