// talks to the backend (Supabase)
const db=()=>window.client||(window.client=window.supabase.createClient('https://kkhaovpfrywkvogfefzn.supabase.co','sb_publishable_Ic78ZMUtZo3jZl3NcNjTGQ_GtkMMmTd'));
async function loadQuestions(){const{data,error}=await db().from('questions').select('q,answers').order('id');if(error||!data.length)throw error;return data.map(r=>[r.q,...r.answers.split('|')])}
// online room on Supabase Realtime (broadcast + heartbeat)
function connect(){return new Promise((ok,no)=>{if(!window.supabase)return no();
const id=Math.random().toString(36).slice(2,10),seen={},mine={};let cb=()=>{},last=0,up=false;
const ch=db().channel('haat-w-khod');
const peers=()=>[{peer:id,isMe:true,sameTab:true,kind:'viewer',presence:mine},...Object.entries(seen).map(([peer,v])=>({peer,isMe:false,kind:'viewer',presence:v.p}))];
const tell=()=>{if(up){last=Date.now();ch.send({type:'broadcast',event:'p',payload:{id,p:mine}})}};
const changed=()=>cb({peers:peers()});
ch.on('broadcast',{event:'p'},({payload})=>{const fresh=!seen[payload.id];seen[payload.id]={p:payload.p||{},t:Date.now()};changed();if(fresh||(payload.p.s&&Date.now()-last>1500))tell()})
.on('broadcast',{event:'bye'},({payload})=>{delete seen[payload.id];changed()})
.subscribe(st=>{if(st=='SUBSCRIBED'){up=true;tell();ok({peers,presence(x){Object.assign(mine,x);tell()},onPeers(f){cb=f;changed()}})}else if(st=='CHANNEL_ERROR'||st=='TIMED_OUT'){up=false;no()}});
setInterval(()=>{let gone=false;for(const k in seen)if(Date.now()-seen[k].t>12000){delete seen[k];gone=true}if(gone)changed();tell()},2000);
addEventListener('pagehide',()=>{if(up)ch.send({type:'broadcast',event:'bye',payload:{id}})})})}
