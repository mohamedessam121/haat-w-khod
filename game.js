let Q=[];
const $=id=>document.getElementById(id);
const norm=t=>t.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[^\p{L}\p{N}]/gu,'').replace(/^(al|el|ال)(?=...)/,'');
function dist(a,b){let r=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const n=[i];for(let j=1;j<=b.length;j++)n[j]=Math.min(n[j-1]+1,r[j]+1,r[j-1]+(a[i-1]!==b[j-1]));r=n}return r[b.length]}
const kits=['#d9363e','#fff','#ffc533','#111','#7b4bd1','#35b6e8','#ff7ab6','#ff7a1a'];
const skins=["#f0c29a","#c98b5e","#7a4a2b"],hair=["M3 0h4v1h1v2H2V1h1z","M2 0h6v4H7V2H3v2H2z","M3 1h4v1H3z"],num=(v,m)=>Math.abs(v|0)%m;
const sprite=(k,f=0)=>`<svg viewBox="0 0 10 14"><path fill="#222" d="${hair[f/3|0]}"/><path fill="${skins[f%3]}" d="M3 2h4v3H3zM0 7h1v3H0zM9 7h1v3H9z"/><path fill="#111" d="M4 3h1v1H4zM6 3h1v1H6z"/><path fill="${k}" d="M2 5h6v1h2v2H8v2H2V8H0V6h2z"/><path fill="#1b2a5a" d="M2 10h6v2H6v-1H4v1H2z"/><path fill="${skins[f%3]}" d="M3 12h1v1H3zM6 12h1v1H6z"/><path fill="#fff" d="M2 13h2v1H2zM6 13h2v1H6z"/></svg>`;
const spot=(i,len)=>{const a=i/len*2*Math.PI-Math.PI/2;return[50+38*Math.cos(a),50+34*Math.sin(a)]};

let room,me,H=null,S=null,joined=false,seen=0,end=0,count=0,done={},order=[];
const str=v=>typeof v=='string'?v.slice(0,30):'';
function check(text,list){const x=norm(text);let best,score=99,len=1;for(const e of list)for(const a of e.split(';')){const y=norm(a),d=dist(x,y);if(d<score){score=d;best=e;len=y.length}}
const name=best.split(';')[0];if(score<=(len>7?2:len>3?1:0))return{ok:name};
const skip=['real','united','city','milan','madrid'];
const sur=list.filter(e=>e.split(';')[0].split(' ').slice(1).some(w=>{const y=norm(w);return y.length>2&&!skip.includes(y)&&dist(x,y)<=(y.length>5?1:0)}));
if(sur.length==1)return{ok:sur[0].split(';')[0]};
const part=x.length>2&&(sur[0]||list.find(e=>e.split(/[; ]/).some(w=>dist(x,norm(w))<=(x.length>5?1:0))));
const near=part?part.split(';')[0]:score<=Math.ceil(len*.45)?name:null;
return{hint:near?'Close! Hint: '+near.split(' ').map(w=>w[0]+' _'.repeat(w.length-1)).join('   '):'Not on the list, try again'}}
const others=()=>room.peers().filter(p=>!p.isMe&&p.kind=='viewer');
const people=()=>{const here=others().filter(p=>str(p.presence.n));order=order.filter(id=>here.some(p=>p.peer==id));for(const p of here)if(!order.includes(p.peer))order.push(p.peer);return[{id:me,n:H.n,k:H.k,f:H.f},...order.slice(0,5).map(id=>({id,n:str(here.find(p=>p.peer==id).presence.n),k:here.find(p=>p.peer==id).presence.k,f:here.find(p=>p.peer==id).presence.f}))]};
function send(){room.presence({s:S});render(S)}
const alive=()=>S.pl.filter(p=>p.h).length;
function pass(){do S.turn=(S.turn+1)%S.pl.length;while(!S.pl[S.turn].h)}
// a question stays until someone misses, and never comes back while the host's page is open
const asked=new Set();
function nextQ(){let ids=[...Q.keys()].filter(i=>!asked.has(i));if(!ids.length){asked.clear();ids=[...Q.keys()]}const enough=ids.filter(i=>Q[i].length-1>=alive());if(enough.length)ids=enough;S.q=ids[Math.random()*ids.length|0];asked.add(S.q);S.used=[]}
function advance(missed){pass();if(missed||Q[S.q].slice(1).every(e=>S.used.includes(e.split(';')[0])))nextQ();begin()}
function miss(p){p.h=Math.max(p.h-1,0);S.rej=null;if(alive()<2){if(!p.h)pass();S.st='end';return send()}advance(true)}
function begin(){S.seq++;S.end=Date.now()+15000;send()}
function guess(text){if(S.rej)return;const list=Q[S.q].slice(1),r=check(text,list),p=S.pl[S.turn];
if(!r.ok&&!r.hint.startsWith('Close')){S.rej={t:text.slice(0,30)};S.note='⏸ Host is checking '+p.n+': '+S.rej.t;return send()}
if(!r.ok||S.used.includes(r.ok)){S.note=p.n+': '+(r.ok?r.ok+' was already said':r.hint);return send()}
S.rej=null;S.used.push(r.ok);S.note='✅ '+p.n+': '+r.ok;advance()}
function host(){if(!H||!S)return;
if(S.st=='lobby'){S.pl=people();return send()}
if(S.st!='play')return;
const ids=others().map(p=>p.peer);let gone=false;S.pl.forEach(p=>{if(p.id!=me&&p.h&&!ids.includes(p.id)){p.h=0;gone=true}});
const cur=S.pl[S.turn];
if(S.rej&&cur.h){if(gone)send();return}
if(!cur.h||Date.now()>=S.end){if(cur.h)S.note=cur.n+' ran out of time';return miss(cur)}
const g=others().find(p=>p.peer==cur.id)?.presence.g;
if(g&&g.s===S.seq&&done[cur.id]!==g.i){done[cur.id]=g.i;return guess(str(g.t))}
if(gone)send()}
function figure(p,i){const d=document.createElement('div');d.className='p';d.innerHTML=sprite(kits[num(p.k,8)],num(p.f,9));d.append(str(p.n)+(p.id==me?' (you)':''));return d}
function render(s){const playing=s&&s.st!='lobby'&&s.pl.some(p=>p.id==me);$('game').hidden=!playing;$('setup').hidden=!!playing;
if(!playing){const pl=s?s.pl:[];$('lobby').replaceChildren(...pl.map(figure));
$('status').textContent=!s?'Be the host, or wait for your host to open the room.':s.st!='lobby'?'A match is on. Wait for the next one.':pl.length+'/6 in the room'+(H?'':pl.some(p=>p.id==me)?'. Waiting for the host.':'. Type your name and join.');
$('host').hidden=!ready||!!s||joined;$('join').hidden=!s||!!H||joined;$('name').hidden=$('pick').hidden=!!H||joined;
$('start').hidden=!H;$('start').disabled=pl.length<2;return}
document.querySelectorAll('#pitch .p').forEach(e=>e.remove());
s.pl.forEach((p,i)=>{const d=figure(p,i),[x,y]=spot(i,s.pl.length);d.style.cssText=`left:${x}%;top:${y}%`;d.prepend('❤️'.repeat(Math.max(0,Math.min(3,p.h|0)))||'Out');if(i==s.turn)d.classList.add('on');if(!p.h)d.classList.add('out');$('pitch').append(d)});
const[x,y]=spot(s.turn,s.pl.length),cur=s.pl[s.turn],mine=cur.id==me&&s.st=='play';
$('ball').style.left=50+(x-50)*.6+'%';$('ball').style.top=50+(y-50)*.6+'%';
$('msg').textContent=s.st=='end'?'🏆 '+str(cur.n)+' كسب!':Q[s.q]?.[0]||'';
$('note').textContent=String(s.note).slice(0,90);$('used').textContent=s.used.join(', ');$('ok').hidden=$('no').hidden=!(H&&s.rej&&s.st=='play');if(!$('ok').hidden){$('ok').textContent='Accept “'+str(s.rej.t)+'”';$('no').textContent='Wrong: lose a heart'}$('again').hidden=!(H&&s.st=='end');
const box=$('ans'),out=!s.pl.some(p=>p.id==me&&p.h);
if(s.q!==lastQ){lastQ=s.q;box.value=''}
if(s.seq!==seen){seen=s.seq;end=Date.now()+15000;if(wasMine)box.value='';wasMine=mine;if(mine)box.focus()}
box.disabled=s.st!='play'||out;$('shoot').disabled=!mine||!!s.rej;box.placeholder=mine?'Your turn: confirm your answer':'Type now, confirm on your turn';
if(s.st!='play')lastQ=-1}
setInterval(()=>{host();const v=H?S:current;if(v&&v.st=='play'&&!v.rej){const t=Math.max((H?v.end:end)-Date.now(),0);$('fill').style.width=t/150+'%';$('time').textContent=Math.ceil(t/1000)}},200);
let current=null,ready=false,lastQ=-1,wasMine=false;
function shoot(){const t=$('ans').value.trim();if(!t||$('shoot').disabled)return;if(H)guess(t);else room.presence({g:{s:seen,i:++count,t:t.slice(0,30)}});$('ans').select()}
$('shoot').onclick=shoot;$('ans').onkeydown=e=>{if(e.key=='Enter')shoot()};
const myName=()=>$('name').value.trim()||($('name').focus(),'');
$('host').onclick=()=>{const n=myName();if(!n)return;H={n,k:K,f:F};S={st:'lobby',pl:people(),turn:0,q:0,used:[],seq:0,note:''};send()};
$('join').onclick=()=>{const n=myName();if(!n)return;joined=true;room.presence({n,k:K,f:F});render(current)};
$('start').onclick=()=>{S.pl=people().map(p=>({...p,h:3}));if(S.pl.length<2)return;S.st='play';S.rej=null;S.turn=0;S.note='';nextQ();begin()};
// the host reviews answers that are not on the list; the timer is paused
$('ok').onclick=()=>{if(!S.rej||S.st!='play')return;S.used.push(S.rej.t);S.note='✅ Host accepted '+S.rej.t;S.rej=null;advance()};
$('no').onclick=()=>{if(!S.rej||S.st!='play')return;S.note='❌ '+S.rej.t+' is wrong';miss(S.pl[S.turn])};
$('again').onclick=()=>{S.st='lobby';host()};
const offline=()=>{$('status').textContent='Could not connect. Check your internet and reload.';$('host').hidden=$('join').hidden=$('name').hidden=true};
$('host').hidden=$('join').hidden=true;
(async()=>{try{Q=await loadQuestions();room=await connect()}catch{return offline()}
room.onPeers(({peers})=>{me=peers.find(p=>p.sameTab)?.peer;if(H)return host();const h=peers.find(p=>!p.isMe&&p.presence.s&&Array.isArray(p.presence.s.pl));current=h?h.presence.s:null;render(current)});setTimeout(()=>{ready=true;render(current)},2500)})();
let K=0,F=0;
function picker(){const mk=(box,n,html,sel,set)=>$(box).replaceChildren(...[...Array(n).keys()].map(i=>{const b=document.createElement('button');html(b,i);b.setAttribute('aria-label',box+' '+(i+1));b.setAttribute('aria-pressed',i==sel);b.onclick=()=>{set(i);picker()};return b}));
let h=$('hero');if(!h){h=document.createElement('div');h.id='hero';$('pick').prepend(h)}h.innerHTML=sprite(kits[K],F)+'<b>Your player</b>';h.style.setProperty('--kit',kits[K]);
mk('shirt',8,(b,i)=>b.style.background=kits[i],K,i=>K=i);mk('look',9,(b,i)=>b.innerHTML=sprite(kits[K],i),F,i=>F=i)}
picker();
// pixel-art pitch drawn once on a small canvas and scaled up
(()=>{const c=document.createElement('canvas');if(!c.getContext)return;c.id='field';c.width=192;c.height=108;const x=c.getContext('2d'),r=(col,a,b,w,h)=>{x.fillStyle=col;x.fillRect(a,b,w,h)};
for(let i=0;i<192;i+=2)for(let j=0;j<108;j+=2){const s=(i/24|0)%2,n=Math.random();r((s?['#2f9e4f','#35ab57','#2a9248']:['#268743','#2b914a','#227b3c'])[n<.7?0:n<.85?1:2],i,j,2,2)}
const w='#e9f7e9',box=(a,b,c2,d)=>{r(w,a,b,c2,1);r(w,a,b+d-1,c2,1);r(w,a,b,1,d);r(w,a+c2-1,b,1,d)};
box(6,6,180,96);r(w,96,6,1,96);box(6,26,28,56);box(158,26,28,56);box(6,40,11,28);box(175,40,11,28);
for(let t=0;t<360;t+=2)r(w,Math.round(96+17*Math.cos(t*Math.PI/180)),Math.round(54+17*Math.sin(t*Math.PI/180)),1,1);r(w,95,53,3,3);
document.body.prepend(c)})();
