import fs from 'node:fs';
import path from 'node:path';
const assets=JSON.parse(fs.readFileSync(new URL('./frames.json',import.meta.url)));
const user=process.env.GITHUB_USER,token=process.env.GITHUB_TOKEN;
let seed=42;const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
let weeks=Array.from({length:53},()=>Array.from({length:7},()=>rand()<.27?0:1+Math.floor(rand()*12)));
const pattern=process.env.MOCK_PATTERN||'mixed';
if(pattern==='mixed') weeks=weeks.map((w,c)=>w.map((v,r)=> (c>=9&&c<=13)||(c>=32&&c<=35)||r===0&&c%3===0?0:v));
if(pattern==='sparse') weeks=weeks.map((w,c)=>w.map((v,r)=>c%4===0&&r===(c*3)%7?Math.max(1,v):0));
if(pattern==='dense') weeks=weeks.map((w,c)=>w.map((v,r)=>c>=21&&c<=25?0:Math.max(1,v)));
if(user&&token){const r=await fetch('https://api.github.com/graphql',{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({query:'query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{weeks{contributionDays{contributionCount weekday}}}}}}',variables:{login:user}})});const j=await r.json();if(!r.ok||j.errors||!j.data?.user)throw Error(JSON.stringify(j));weeks=j.data.user.contributionsCollection.contributionCalendar.weeks.map(w=>{const col=Array(7).fill(0);for(const d of w.contributionDays)col[d.weekday]=d.contributionCount;return col;});}
const active=weeks.flatMap((w,c)=>w.flatMap((v,r)=>v>0?[{c,r,v}]:[]));
const slots=new Map(active.map(({c,r},i)=>[`${c},${r}`,i]));
const n=weeks.length, step=.145, duration=active.length*step+2, start=.65, scale=.68, ox=12, oy=25, gx=410, gy=42, pitch=13, sz=10, W=gx+n*pitch+22,H=290;
const fmt=x=>Number(x.toFixed(5));
const time=(t)=>fmt(t/duration);
function visible(a,b){return `<animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;${time(a)};${time(a)};${time(b)};${time(b)};1" dur="${duration}s" repeatCount="indefinite" calcMode="discrete"/>`;}
// Discrete opacity intervals with unique keyTimes for reliable SMIL.
function show(a,b){return `<animate attributeName="opacity" values="0;1;0;0" keyTimes="0;${time(a)};${time(b)};1" dur="${duration}s" repeatCount="indefinite" calcMode="discrete"/>`;}
function make(light){const bg=light?'#ffffff':'#0d1117',fg=light?'#24292f':'#c9d1d9',empty=light?'#ebedf0':'#161b22',colors=light?[empty,'#9be9a8','#40c463','#30a14e','#216e39']:[empty,'#0e4429','#006d32','#26a641','#39d353'];let s=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><title>Gear Second — Jet Gatling</title><defs>`;
for(const [k,v] of Object.entries(assets)){let w=k==='left'?380:k==='mid'?90:k==='right'?104:574;s+=`<image id="${k}" width="${w}" height="362" xlink:href="${v}"/>`;}
s+=`<clipPath id="armExposure"><path d="M183 74 Q205 60 238 76 L340 88 L475 62 Q524 47 529 79 L530 108 L480 116 L338 123 L240 115 Q200 114 183 99Z"/></clipPath></defs><rect width="100%" height="100%" rx="10" fill="${bg}"/><g font-family="Arial,sans-serif" fill="${fg}"><text x="${gx}" y="24" font-size="13" font-weight="bold">GEAR SECOND · JET GATLING</text>`;
let total=0;for(let c=0;c<n;c++){for(let r=0;r<7;r++){let v=weeks[c][r],x=gx+c*pitch,y=gy+r*pitch;total+=v;s+=`<rect x="${x}" y="${y}" width="${sz}" height="${sz}" rx="2" fill="${colors[v?Math.min(4,Math.ceil(v/3)):0]}">${v?`<animate attributeName="fill" values="${colors[Math.min(4,Math.ceil(v/3))]};${empty};${empty}" keyTimes="0;${time(start+slots.get(`${c},${r}`)*step+.075)};1" calcMode="discrete" dur="${duration}s" repeatCount="indefinite"/>`:''}</rect>`;}}
s+=`<text x="${gx}" y="151" font-size="11">${total} contributions · ${active.length} occupied days · ${user?'GitHub activity':'mock calendar'}</text></g>`;
// Additional vapor layer behind the unchanged character and attack frames.
const vaporColor=light?'#8494a5':'#e4edf5';
const vaporPath='M-18 5 C-25 -3 -19 -12 -10 -13 C-14 -23 -4 -30 5 -25 C12 -34 26 -26 23 -16 C36 -12 32 1 23 5 C17 15 4 12 -2 9 C-8 16 -18 13 -18 5Z';
for(const [x,y,spread] of [[55,92,1],[103,86,.85],[177,103,.75],[216,158,.8],[71,218,.8],[161,236,.9]]){
 for(let i=0;i<4;i++){
 const d=2.4+i*.17, phase=-(i*d/4+(x%17)/19), drift=(i%2?1:-1)*(12+i*4);
 s+=`<g transform="translate(${x} ${y})"><g opacity="0"><animate attributeName="opacity" values="0;.13;.10;0" keyTimes="0;.18;.58;1" dur="${d}s" begin="${phase}s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0 0;${drift*.4} -24;${drift} -79" dur="${d}s" begin="${phase}s" repeatCount="indefinite"/><g><animateTransform attributeName="transform" type="scale" values="${spread*.55};${spread};${spread*1.6}" dur="${d}s" begin="${phase}s" repeatCount="indefinite"/><path d="${vaporPath}" fill="${vaporColor}" opacity=".7"/><path d="${vaporPath}" transform="translate(5 -5) scale(.8)" fill="${vaporColor}" opacity=".3"/></g></g></g>`;
 }
}
// Full-frame animation; the only deformation is the existing straight arm's middle strip.
const use=(id,x=0)=>`<use xlink:href="#${id}" x="${x}"/>`;
s+=`<g transform="translate(${ox} ${oy}) scale(${scale})"><g opacity="1">${use('f0')}<animate attributeName="opacity" values="1;0;0;1;1" keyTimes="0;${time(start)};${time(start+Math.max(.002,active.length*step)-.001)};${time(start+Math.max(.002,active.length*step))};1" calcMode="discrete" dur="${duration}s" repeatCount="indefinite"/></g>`;
// Motion exposures originate at the shoulder, never at the extended fist.
for(const {c,r} of active){let a=start+slots.get(`${c},${r}`)*step;
 const tx=(gx+c*pitch+sz/2-ox)/scale, ty=(gy+r*pitch+sz/2-oy)/scale;
 for(const [b,e,f,alpha,offset] of [[0,.045,.62,.24,12],[.105,.19,.78,.30,-14],[.19,.245,.38,.14,18]]){
 const dx=(tx-210)*f, dy=(ty-90)*f+offset;
 s+=`<g opacity="0"><g opacity="${alpha}" transform="translate(210 90) matrix(${dx/310} ${dy/310} 0 1 0 0) translate(-210 -90)"><g clip-path="url(#armExposure)">${use('f2')}</g></g>${show(a+b,a+e)}</g>`;
 }
}
for(const {c,r} of active){let a=start+slots.get(`${c},${r}`)*step, target=gx+c*pitch+sz/2, ty=gy+r*pitch+sz/2;
// Preserve the full illustrated pose; shear only the extended arm strip to aim at the selected day.
let end=(target-ox)/scale, dy=(ty-oy)/scale-87, length=end-380-57, slope=dy/(length+57);
for(const [f,b,e] of [[3,0,.025],[4,.025,.04],[3,.105,.125],[4,.125,.145]])s+=`<g opacity="0">${use('f'+f)}${show(a+b,a+e)}</g>`;
s+=`<g opacity="0">${use('left')}<g transform="translate(380 0)"><g transform="matrix(${length/90} ${slope*length/90} 0 1 0 0)">${use('mid')}</g></g><g transform="translate(${380+length} ${slope*length}) matrix(1 ${slope} 0 1 0 0)">${use('right')}</g>${show(a+.04,a+.105)}</g>`;}
s+='</g>';
// Contact-local effects only; attack choreography and hit timing are unchanged.
for(const {c,r,v} of active){let a=start+slots.get(`${c},${r}`)*step+.075,x=gx+c*pitch+5,y=gy+r*pitch+5;
const col=colors[Math.min(4,Math.ceil(v/3))], air=light?'#64748b':'#dce5ed';
const fade=(begin,end,alpha=1)=>`<animate attributeName="opacity" values="0;0;${alpha};0;0" keyTimes="0;${time(begin-.001)};${time(begin)};${time(end)};1" dur="${duration}s" repeatCount="indefinite"/>`;
// A compressed, cracked tile at contact, then separate angular shards.
s+=`<g transform="translate(${x} ${y})"><g opacity="0"><rect x="-5" y="-5" width="10" height="10" rx="1" fill="${col}"/><path d="M-4 -4 L-1 -1 L-3 2 L1 4 M-1 -1 L3 -3 M-1 -1 L4 1" fill="none" stroke="${bg}" stroke-width=".8"/>${show(a-.023,a+.014)}<animateTransform attributeName="transform" type="scale" values="1 1;1 1;.58 1.12;.58 1.12" keyTimes="0;${time(a-.023)};${time(a)};1" dur="${duration}s" repeatCount="indefinite"/></g></g>`;
const shards=[['M-5 -5 L-1 -5 L-2 -1 L-5 0Z',8,-7,-48],['M-1 -5 L5 -5 L3 -1 L-2 -1Z',15,-5,65],['M-5 0 L-2 -1 L1 2 L-3 5 L-5 5Z',7,9,-70],['M-2 -1 L3 -1 L5 2 L1 2Z',20,1,95],['M1 2 L5 2 L5 5 L-3 5Z',13,10,48]];
for(const [d,dx,dy,rot] of shards){const t=a+.014,e=t+.115;s+=`<g transform="translate(${x} ${y})"><g opacity="0">${fade(t,e)}<animateTransform attributeName="transform" type="translate" values="0 0;0 0;${dx} ${dy};${dx} ${dy}" keyTimes="0;${time(t)};${time(e)};1" dur="${duration}s" repeatCount="indefinite"/><g><path d="${d}" fill="${col}" stroke="${bg}" stroke-width=".35"/><animateTransform attributeName="transform" type="rotate" values="0;0;${rot};${rot}" keyTimes="0;${time(t)};${time(e)};1" dur="${duration}s" repeatCount="indefinite"/></g></g></g>`;}
// Thin expanding pressure arcs, not a star or a filled flash.
s+=`<g transform="translate(${x} ${y})"><g opacity="0" fill="none" stroke="${air}" stroke-width=".85" stroke-linecap="round"><path d="M2 -7 Q10 -4 9 0 Q10 4 2 7 M-2 -5 Q2 -8 5 -9 M-2 5 Q2 8 5 9"/>${fade(a,a+.065,.65)}<animateTransform attributeName="transform" type="scale" values=".55;.55;1.55;1.55" keyTimes="0;${time(a)};${time(a+.065)};1" dur="${duration}s" repeatCount="indefinite"/></g></g>`;
}
return s+'</svg>';}
// OUT_DIR (e.g. dist in CI) receives only the SVGs; the local preview page is skipped there.
const outDir=process.env.OUT_DIR?new URL(`file://${path.resolve(process.env.OUT_DIR)}/`):new URL('./',import.meta.url);
fs.mkdirSync(outDir,{recursive:true});
for(const light of [false,true])fs.writeFileSync(new URL(light?'jet-gatling-light.svg':'jet-gatling.svg',outDir),make(light));
if(!process.env.OUT_DIR){const svg=make(false);fs.writeFileSync(new URL('./preview.html',import.meta.url),`<!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Jet Gatling</title><style>body{background:#0d1117;color:#e6edf3;font:16px system-ui;margin:20px}main{max-width:1200px;margin:auto}svg{width:100%;height:auto;display:block}button{padding:10px 16px;margin:0 8px 12px 0;border:1px solid #555;border-radius:7px;background:#21262d;color:white}</style><main><h2>Jet Gatling — Contribution Destroyer</h2><button onclick="document.querySelector('svg').pauseAnimations()">Pause</button><button onclick="document.querySelector('svg').unpauseAnimations()">Play</button><button onclick="document.querySelector('svg').setCurrentTime(0);document.querySelector('svg').unpauseAnimations()">Replay</button>${svg}</main></html>`);}
