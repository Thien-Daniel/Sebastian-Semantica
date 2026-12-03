// Evaluates rules for the explicitly tested product tokens; network/IP verification is separate.
export function parseRobots(text){
  const groups=[],sitemaps=[];let group=null,hasRules=false;
  for(const raw of text.replace(/^\uFEFF/,'').split(/\r?\n/)){
    const line=raw.split('#')[0],colon=line.indexOf(':');if(colon<0)continue;
    const field=line.slice(0,colon).trim().toLowerCase(),value=line.slice(colon+1).trim();
    if(field==='sitemap'){sitemaps.push(value);continue;}
    if(field==='user-agent'){
      if(!group||hasRules){group={agents:[],rules:[]};groups.push(group);hasRules=false;}
      group.agents.push(value.toLowerCase());
    }else if(group&&['allow','disallow'].includes(field)){
      hasRules=true;if(value)group.rules.push({allow:field==='allow',pattern:value});
    }
  }
  return {groups,sitemaps};
}
function normalized(value){return value.replace(/%[A-Fa-f\d]{2}|[^\x00-\x7F]/gu,part=>{if(part[0]!=='%')return encodeURIComponent(part);const ch=String.fromCharCode(parseInt(part.slice(1),16));return /[A-Za-z0-9\-._~]/.test(ch)?ch:part.toUpperCase();});}
export function allowedFor(parsed,agent,url){
  agent=agent.toLowerCase();const specific=parsed.groups.filter(g=>g.agents.includes(agent));
  const groups=specific.length?specific:parsed.groups.filter(g=>g.agents.includes('*'));
  const u=new URL(url),target=normalized(u.pathname+u.search);let match=null;
  for(const group of groups)for(const rule of group.rules){
    const pattern=normalized(rule.pattern),ends=pattern.endsWith('$'),body=ends?pattern.slice(0,-1):pattern;
    const expression='^'+body.split('*').map(part=>part.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('.*')+(ends?'$':'');
    if(new RegExp(expression).test(target)){
      const length=Buffer.byteLength(body.replaceAll('*',''));
      if(!match||length>match.length||(length===match.length&&rule.allow))match={...rule,length};
    }
  }
  return {allowed:match?match.allow:true,matchedRule:match?.pattern||null,group:specific.length?'specific':'wildcard/default'};
}
