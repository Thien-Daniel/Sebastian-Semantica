import assert from 'node:assert/strict';
import {parseRobots,allowedFor} from '../tools/robots-rules.mjs';
import {normalizeBase,publicHtml,robotsText,sitemapXml} from '../tools/public-build.mjs';

const check=(text,agent,path='/')=>allowedFor(parseRobots(text),agent,'https://example.org'+path).allowed;
assert.equal(check('User-agent: *\nDisallow: /\n\nUser-agent: OAI-SearchBot\nAllow: /public/','OAI-SearchBot','/other/'),true,'Specific groups do not inherit wildcard disallow');
assert.equal(check('User-agent: *\nAllow: /\nUser-agent: GPTBot\nDisallow: /','GPTBot'),false);
assert.equal(check('User-agent: Googlebot\nDisallow: /private\nUser-agent: Googlebot\nAllow: /private/open','Googlebot','/private/open'),true,'Merge same-token groups');
assert.equal(check('User-agent: *\nDisallow: /private\nAllow: /private','Googlebot','/private'),true,'Allow wins equally specific matches');
assert.equal(check('User-agent: *\nDisallow: /*.pdf$','Googlebot','/a.pdf'),false);
assert.equal(check('User-agent: *\nDisallow: /*.pdf$','Googlebot','/a.pdf?view=1'),true);
assert.equal(check('User-agent: *\nDisallow: /caf%C3%A9','Googlebot','/café'),false);
assert.equal(check('User-agent: *\nDisallow: /%7Ename','Googlebot','/~name'),false);
assert.equal(check('User-agent: *\nDisallow: /a%2fb','Googlebot','/a/b'),true,'Do not decode reserved slash');
assert.equal(check('User-agent: *\nDisallow:','Googlebot'),true);
for(const mode of ['allow','deny']){
  const robots=robotsText('https://example.org/',mode);
  for(const bot of ['Googlebot','OAI-SearchBot','PerplexityBot'])assert.equal(check(robots,bot),true);
  for(const bot of ['GPTBot','ClaudeBot','Google-Extended'])assert.equal(check(robots,bot),mode==='allow');
}
assert.equal(normalizeBase('https://example.org/semantica'),'https://example.org/semantica/');
for(const url of ['file:///tmp/','https://name:password@example.org/','https://example.org/?q=x','https://example.org/#x'])assert.throws(()=>normalizeBase(url));
const source='<html><head><title>Semantica</title><meta property="og:image" content="banner.png"><meta name="twitter:image" content="banner.png"></head><body>Source stays intact</body></html>',built=publicHtml(source,'https://example.org/semantica/');
assert.match(built,/rel="canonical" href="https:\/\/example.org\/semantica\/"/);assert.match(built,/content="https:\/\/example.org\/semantica\/banner.png"/);assert.match(built,/application\/ld\+json/);assert.match(built,/Source stays intact/);assert.ok(!source.includes('canonical'));assert.match(sitemapXml('https://example.org/'),/<loc>https:\/\/example.org\/<\/loc>/);
console.log('PASS: bot groups, longest rules, encoding, search/training independence, metadata generation and URL guards.');
