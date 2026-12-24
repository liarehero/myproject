/* 두근두근 뽑기 레이스 — 큰 화면(방장)과 폰(참가자) */
(function(){
'use strict';
const $=s=>document.querySelector(s),show=(s,v)=>{$(s).hidden=!v};
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const store={get(k,d,s=localStorage){try{return JSON.parse(s.getItem('drawrace_'+k))??d}catch(e){return d}},set(k,v,s=localStorage){try{s.setItem('drawrace_'+k,JSON.stringify(v))}catch(e){}}};
let ss=null;try{ss=sessionStorage}catch(e){}
const qs=new URLSearchParams(location.search);
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,2800)}
const SPECIES=['고양이','강아지','토끼','여우','곰','판다','호랑이','개구리','펭귄','코알라'];
const COLORS=['#e5383b','#2b6cff','#f2a900','#17a65b','#8e44ec','#ff7a1a','#ff5fa2','#0fa3a3','#27408b','#7cae14'],CN=['빨강','파랑','노랑','초록','보라','주황','분홍','청록','남색','연두'];
const por=(a,c)=>`background-position:${a/9*100}% ${c/9*100}%`; // squad.webp: 가로 동물, 세로 유니폼 색
const MAX=40,NS='geumsan-drawrace26/';
const cleanName=s=>String(s||'').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g,'').replace(/\s+/g,' ').trim().slice(0,8);

/* ---------- 통신: 공개 MQTT 중계 여러 곳을 함께 사용 (한 곳이 막혀도 접속) ---------- */
const BROKERS=window.DR_BROKERS||[{url:'wss://public.cloud.shiftr.io',user:'public',pass:'public'},{url:'wss://broker.emqx.io:8084/mqtt'},{url:'wss://broker.hivemq.com:8884/mqtt'},{url:'wss://test.mosquitto.org:8081/mqtt'}];
function link(sub,onMsg,onNet){
  const cs=[];if(!window.mqtt){onNet(0);return{send(){},on:()=>0,resub(){},end(){}}}
  let topic=sub;const cnt=()=>cs.filter(c=>c.connected).length;
  for(const b of BROKERS){try{
    const c=mqtt.connect(b.url,{username:b.user,password:b.pass,clientId:'dr'+Math.random().toString(36).slice(2,12),clean:true,keepalive:25,reconnectPeriod:3000,connectTimeout:8000,queueQoSZero:false});
    c.on('connect',()=>{c.subscribe(topic);onNet(cnt(),true)});c.on('close',()=>onNet(cnt()));c.on('error',()=>{});
    c.on('message',(tp,buf)=>{if(tp!==topic)return;let m;try{m=JSON.parse(new TextDecoder().decode(buf))}catch(e){return}if(m&&typeof m==='object')onMsg(m)});cs.push(c)}catch(e){}}
  return{send(t,m){const s=JSON.stringify(m);for(const c of cs)if(c.connected)c.publish(t,s)},on:cnt,resub(t){for(const c of cs)if(c.connected){c.unsubscribe(topic);c.subscribe(t)}topic=t},end(){cs.forEach(c=>c.end(true))}};
}

/* ---------- 소리 ---------- */
const Snd={on:true,ctx:null,init(){try{this.ctx=this.ctx||new(window.AudioContext||webkitAudioContext)();this.ctx.resume();if(!this.out){this.out=this.ctx.createGain();this.out.gain.value=.5;this.out.connect(this.ctx.destination)}}catch(e){}},
  tone(f,d=.12,ty='triangle',v=.3,to,at=0){const c=this.ctx;if(!this.on||!c||!this.out)return;const t=c.currentTime+at,o=c.createOscillator(),g=c.createGain();o.type=ty;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(this.out);o.start(t);o.stop(t+d+.02)},
  noise(d=.3,v=.2,f=900,at=0){const c=this.ctx;if(!this.on||!c||!this.out)return;const n=c.sampleRate*d|0,b=c.createBuffer(1,n,c.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/n);const s=c.createBufferSource(),q=c.createBiquadFilter(),g=c.createGain();s.buffer=b;q.type='bandpass';q.frequency.value=f;q.Q.value=.6;g.gain.value=v;s.connect(q).connect(g).connect(this.out);s.start(c.currentTime+at)},
  ev(k){const s=this;({trip(){s.tone(220,.22,'square',.12,70)},crash(){s.tone(180,.3,'sawtooth',.14,50);s.noise(.25,.3,500)},slip(){s.tone(900,.35,'sine',.16,180)},fly(){s.tone(260,.35,'sine',.22,1100)},bike(){s.tone(1300,.09,'sine',.2);s.tone(1300,.14,'sine',.2,0,.13)},rocket(){s.noise(.9,.5,700);s.tone(120,.8,'sawtooth',.08,500)},sleep(){s.tone(300,.5,'sine',.14,160)},mud(){s.tone(140,.2,'sine',.25,60)},lead(){s.tone(660,.08,'triangle',.14);s.tone(990,.12,'triangle',.14,0,.08)}}[k]||(()=>{}))()},
  beat(i,hot){const m=[0,0,7,0,3,0,5,7][i%8],b=hot?123.5:98;this.tone(b*2**(m/12),.14,'triangle',.2);if(i%2===0)this.tone(130,.09,'sine',.3,45);else this.noise(.05,.12,5000);if(i%4===0)this.tone(b*4*2**([0,3,7,5][(i/4|0)%4]/12),.18,'square',.045)},
  cheer(){this.noise(1.8,.5,1300);this.noise(1.6,.35,2100,.15)},fan(){[523,659,784,1047].forEach((f,i)=>this.tone(f,i===3?.5:.13,'square',.1,0,i*.12))},open(i){this.tone(520+((i*3)%12)*45,.1,'triangle',.25,1200)}};

/* ================= 큰 화면 ================= */
const PRE={
  '청소구역':[['🧹','교실 쓸기',4],['🧽','교실 닦기',4],['🚪','복도',3],['🗑️','분리수거',2],['🖍️','칠판·교탁',1],['😎','청소 면제',0,1]],
  '당첨과 꽝':[['🎉','당첨',3],['💨','꽝',0,1]],
  '상품과 벌칙':[['🍫','간식',2],['🎫','자리 선택권',1],['🏃','심부름',1],['🎤','노래 한 곡',1],['💨','꽝',0,1]]};
const TCOL=['#ffc531','#ff7d5c','#3ccf95','#5aa5ff','#ff86bd','#a88cff','#a6dc4c','#4fd6df','#ff9f3f','#d9bf94'];
const mk=a=>a.map(([e,n,c,r])=>({e,n,c,r:!!r}));
const H={ph:'lobby',code:'',sid:Math.random().toString(36).slice(2,8),q:0,pl:new Map(),ban:new Set(),list:[],race:null,res:null,opened:new Set(),
  types:store.get('types',null)||mk(PRE['청소구역']),mode:store.get('mode','box'),len:store.get('len','normal'),sets:store.get('sets',{}),game:store.get('game','race'),setG:store.get('setG',{})};
const GAME={'청소구역':'fall'}; // 기본 목록을 고르면 어울리는 종목으로 바꿈
const isFall=()=>H.game==='fall';
let ST=null,FV=null,net=null;const view=()=>H.vfall?FV:ST;

function loadScript(u){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>no(new Error(u));document.head.append(s)})}
async function openHost(){
  show('#home',false);show('#host',true);Snd.init();
  const old=ss&&store.get('room',null,ss);
  H.code=old?old.code:String(1000+DR.seed()%9000);
  if(old)for(const p of old.pl)H.pl.set(p.id,{...p,seen:0});
  drawSetup();drawQR();startNet(!!old);
  try{
    const t='https://cdn.jsdelivr.net/npm/three@0.147.0/';await loadScript(t+'build/three.min.js');await loadScript(t+'examples/js/loaders/GLTFLoader.js');await loadScript('scene.js?v=6');await loadScript('fallview.js?v=6');
    try{await Promise.race([Promise.all([document.fonts.load('40px "Black Han Sans"','두근출발결승'),document.fonts.load('700 40px "Pretendard Variable"','가')]),new Promise(r=>setTimeout(r,2500))])}catch(e){}
    const st=new RaceStage($('#cv'));await st.load();const fv=new FallView(st);await fv.load();FV=fv;ST=st;show('#load',false);lobbyScene();loop();refresh();
  }catch(e){console.error(e);let gl=null;try{gl=document.createElement('canvas').getContext('webgl')}catch(_){}$('#load').textContent=gl?'경기장을 불러오지 못했어요. 인터넷을 확인하고 새로고침해 주세요.':'이 브라우저는 3D 화면이 꺼져 있어요. 크롬 설정에서 그래픽 가속을 켜거나 다른 PC에서 열어 주세요.';$('#btnStart').textContent='경기장을 열 수 없어요'}
}
function startNet(keep){
  let clash=false,asked=false;
  const up=()=>NS+H.code+'/up';
  // 같은 코드로 이미 열린 방이 있으면 다른 코드로 바꿈
  net=link(up(),m=>{
    if(m.t==='host'){if(m.s!==H.sid&&!keep&&!H.pl.size&&!clash){if(m.q==='?'){net.send(up(),{t:'host',s:H.sid,q:'!'});return}clash=true;H.code=String(1000+DR.seed()%9000);net.resub(up());drawQR();clash=false}else if(m.s!==H.sid&&m.q==='?')net.send(up(),{t:'host',s:H.sid,q:'!'});return}
    if(m.t==='join')join(m);else if(m.t==='cheer')cheer(m);else if(m.t==='bye'){const p=H.pl.get(m.id);if(p)p.seen=1}
  },(n)=>{$('#net').textContent=n?'접속 준비 완료. 최대 '+MAX+'명까지 들어올 수 있어요.':'접속 서버에 연결하는 중. 연결이 안 되면 이름을 직접 넣어도 돼요.';
    if(n&&!asked){asked=true;net.send(up(),{t:'host',s:H.sid,q:'?'})}if(n)sendFull()});
  setInterval(()=>{sendFull();markOff()},2500);
}
function drawQR(){const u=location.origin+location.pathname+'?r='+H.code;$('#code').textContent=H.code;$('#joinUrl').textContent=(location.host+location.pathname).replace(/index\.html$/,'');
  try{const q=qrcode(0,'M');q.addData(u);q.make();$('#qr').innerHTML=q.createSvgTag({cellSize:4,margin:0,scalable:true})}catch(e){$('#qr').textContent=u}}
function save(){if(ss)store.set('room',{code:H.code,pl:[...H.pl.values()].map(({id,name,a,c,man,bot})=>({id,name,a,c,man,bot}))},ss)}
function assign(){ // 동물×색 조합이 겹치지 않게, 적게 나온 동물부터 무작위
  const used=new Set,ca=Array(10).fill(0),cc=Array(10).fill(0);for(const p of H.pl.values()){used.add(p.a*10+p.c);ca[p.a]++;cc[p.c]++}
  let best=[],s=1e9;for(let a=0;a<10;a++)for(let c=0;c<10;c++){if(used.has(a*10+c))continue;const v=ca[a]*3+cc[c];if(v<s){s=v;best=[]}if(v===s)best.push([a,c])}return best[DR.seed()%best.length]}
function addPlayer(id,name,man){
  if(H.pl.size>=MAX)return null;let nm=name,k=2;const ns=new Set([...H.pl.values()].map(p=>p.name));while(ns.has(nm))nm=name.slice(0,7)+k++;
  const[a,c]=assign(),p={id,name:nm,a,c,man,seen:Date.now()};H.pl.set(id,p);Snd.tone(500+H.pl.size*18,.12,'triangle',.2,900);return p}
/* 연습 선수: 학생 없이 미리 돌려보기. 고른 숫자에 맞춰 넣고 뺌 */
const BOTS='번개토끼,느긋한곰,용감한콩,졸린감자,춤추는귤,바람돌이,꼬마도넛,행운네잎,반짝단추,씩씩만두,수줍은별,구름빵,달리는무,웃는호두,통통튀김,새침한파,까만콩이,딸기폭탄,얼음과자,왕밤톨이,슈퍼당근,빙글도토리,초코송이,하품고래,꿀단지,물방울이,젤리왕자,콧노래,별사탕,팔랑나비,두부한모,호떡장수,민들레씨,찐빵대장,잠꾸러기,오뚝이,군고구마,솜사탕이,모래시계,종이배'.split(',');
function setBots(n){const bots=[...H.pl.values()].filter(p=>p.bot),real=H.pl.size-bots.length;n=Math.min(n,MAX-real);
  if(n<bots.length)DR.shuffle(bots).slice(n).forEach(p=>H.pl.delete(p.id));
  else{const used=new Set([...H.pl.values()].map(p=>p.name));for(const nm of DR.shuffle(BOTS.filter(b=>!used.has(b))).slice(0,n-bots.length)){const p=addPlayer('b'+Math.random().toString(36).slice(2,10),nm,1);if(p)p.bot=1}}
  save();changed();sendFull();return n}
function join(m){
  const id=String(m.id||'').slice(0,12),name=cleanName(m.name);if(!/^[a-z0-9]{6,12}$/.test(id)||!name||H.ban.has(id)&&!m.again)return;if(m.again)H.ban.delete(id);
  const p=H.pl.get(id);if(p){const was=p.seen;p.seen=Date.now();if(m.hi)sendFull();if(Date.now()-was>14000)drawPlayers();return}
  if(H.pl.size>=MAX){const b=[...H.pl.values()].find(p=>p.bot);if(b)H.pl.delete(b.id)} // 자리가 차면 연습 선수가 비켜 줌
  if(addPlayer(id,name)){save();changed(id)}sendFull()}
function changed(id){drawPlayers();if(H.ph==='lobby')lobbyScene(id)}
function markOff(){let c=false;for(const p of H.pl.values()){const off=!p.man&&Date.now()-p.seen>14000;if(off!==!!p.off){p.off=off;c=true}}if(c)drawPlayers()}
function cheer(m){const i=H.list.findIndex(p=>p.id===m.id),p=H.pl.get(m.id);if(!p||!ST)return;const now=Date.now();if(now-(p.ch||0)<1200)return;p.ch=now;if(i>=0&&view().runners[i])view().say(i,['📣','💪','❤️','⚡'][DR.seed()%4],1);if(H.ph==='lobby'&&view().runners[i])view().runners[i].pop=isFall()?.35:.9}
function sendFull(){if(!net)return;const m={s:H.sid,q:++H.q,f:1,ph:H.ph,k:[...H.ban],max:H.pl.size>=MAX&&![...H.pl.values()].some(p=>p.bot)?1:0,n:[...H.pl.values()].map(p=>[p.id,p.name,p.a,p.c])};
  if(H.ph!=='lobby'){m.l=H.list.map(p=>p.id);m.c=H.list.map(p=>p.c)}
  if(H.ph==='race'||H.ph==='count')Object.assign(m,tick());
  if(H.ph==='result'){m.g=H.vfall?'fall':'race';m.o=H.race.order;m.rs=[...H.opened].map(i=>[i,H.res[i].e,H.res[i].n,H.res[i].col])}
  net.send(NS+H.code+'/down',m)}
function tick(){const R=H.race;if(R&&H.vfall)return{g:'fall',a:R.p.map(p=>p.st==='cloud'?0:p.st==='fall'?1:2),o:R.order,fn:R.order.length,rs:R.order.map(i=>{const t=H.types[R.p[i].ti];return[i,t.e,t.n||'결과',TCOL[R.p[i].ti%TCOL.length]]})};return R?{x:R.p.map(p=>Math.round(Math.min(1,p.x/R.L)*1000)),o:R.ranks(),fn:R.order.length}:{}}

function drawPlayers(){const n=H.pl.size;$('#pn').textContent=n;show('#empty',!n&&H.ph==='lobby'&&!!ST);
  $('#plist').innerHTML=[...H.pl.values()].map(p=>`<button data-id="${esc(p.id)}" class="${p.off?'off':''}${p.bot?' bot':''}" style="--c:${COLORS[p.c]}" title="눌러서 빼기">${esc(p.name)}</button>`).join('');show('#botOff',[...H.pl.values()].some(p=>p.bot));refresh()}
function refresh(){
  const n=H.pl.size,fixed=H.types.reduce((s,t)=>s+(t.r?0:t.c),0),rest=H.types.find(t=>t.r),s=$('#sum');s.className='';
  if(fixed>n&&n){s.className='warn';s.textContent=`정해 둔 결과가 ${fixed}개라 참가자보다 ${fixed-n}개 많아요. 목록 아래쪽부터 빠져요.`}
  else s.textContent=n?`${n}명 중 ${fixed}명은 정해 둔 결과, ${n-fixed}명은 '${rest.n||'나머지'}'`:`정해 둔 결과 ${fixed}개, 남는 사람은 모두 '${rest.n||'나머지'}'`;
  const b=$('#btnStart');b.disabled=n<2||!ST;b.textContent=!ST?'경기장 여는 중':n<2?'2명부터 출발할 수 있어요':'출발!'}
function drawTypes(){
  $('#presets').innerHTML=Object.keys(PRE).map(k=>`<button data-p="${k}">${k}</button>`).join('')+Object.keys(H.sets).map(k=>`<button class="mine" data-m="${esc(k)}" title="오른쪽 클릭하면 지울 수 있어요">${esc(k)}</button>`).join('')+'<button class="save">이 목록 저장</button>';
  $('#types').innerHTML=H.types.map((t,i)=>`<div class="type" data-i="${i}"><input class="em" value="${esc(t.e)}" maxlength="8" aria-label="그림"><input class="nm" value="${esc(t.n)}" maxlength="14" placeholder="결과 이름" aria-label="결과 이름"><div class="cnt">${t.r?'<span class="rest">나머지 모두</span>':`<button data-d="-1" aria-label="줄이기">−</button><b>${t.c}</b><button data-d="1" aria-label="늘리기">+</button>`}</div><div class="mv"><button data-v="-1" aria-label="위로" ${i?'':'disabled'}>▲</button><button data-v="1" aria-label="아래로" ${i<H.types.length-1?'':'disabled'}>▼</button><button data-x aria-label="삭제" ${t.r?'disabled title="나머지 칸은 하나 있어야 해요"':''}>✕</button></div></div>`).join('');refresh()}
let tyT;function saveTypes(){store.set('types',H.types);refresh();clearTimeout(tyT);if(isFall()&&H.ph==='lobby')tyT=setTimeout(()=>H.ph==='lobby'&&lobbyScene(),350)}
function setGame(g){H.game=g;store.set('game',g);drawGame();if(H.ph==='lobby')lobbyScene()}
function drawGame(){const f=isFall();document.querySelector(`[name=game][value=${H.game}]`).checked=true;show('#mode',!f);const s=document.querySelectorAll('#len small'),v=f?['45초','1분','1분 10초']:['40초','1분 10초','1분 40초'];s.forEach((e,i)=>e.textContent=v[i])}
function drawSetup(){drawGame();drawPlayers();drawTypes();document.querySelector(`[name=mode][value=${H.mode}]`).checked=true;document.querySelector(`[name=len][value=${H.len}]`).checked=true}

const cast=()=>H.list.map(p=>({id:p.id,name:p.name,a:p.a,c:COLORS[p.c]}));
const caps=n=>{const c=H.types.map((_,ti)=>({ti,cap:0}));for(const ti of DR.slots(n,H.types.map(t=>({count:t.c,rest:t.r}))))c[ti].cap++;return c};
const tinfo=()=>H.types.map((t,i)=>({e:t.e,n:t.n||'결과',col:TCOL[i%TCOL.length]}));
function lobbyScene(newId){if(!ST)return;H.list=[...H.pl.values()];H.vfall=isFall();const n=H.list.length;
  if(H.vfall){let c=caps(n);if(!n)c=H.types.map((t,ti)=>({ti,cap:t.r?1:t.c}));FV.setup(cast(),new DR.Fall(n,c,{len:H.len,seed:H.types.length*977+5}),tinfo())}
  else ST.setup(cast(),DR.LENGTHS[H.len],[]);
  if(newId){const r=view().runners.find(r=>r.p.id===newId);if(r){r.pop=H.vfall?.35:1.6;view().say(r.i,'👋',1.5)}}}

/* ----- 경기 ----- */
let last=0,acc=0,slow=0,cd=0,uiT=0,netT=0,beatT=0,beatI=0,endT=0,talkT=0,talkP=0;
function start(){
  if(H.pl.size<2||!ST||H.ph!=='lobby'&&H.ph!=='result')return;Snd.init();clearTimeout(revT);
  H.list=DR.shuffle([...H.pl.values()]);const n=H.list.length,sl0=DR.slots(n,H.types.map(t=>({count:t.c,rest:t.r}))),sl=H.mode==='box'?DR.shuffle(sl0):sl0;
  H.slots=sl;H.res=null;H.opened=new Set;H.vfall=isFall();
  if(H.vfall){H.race=new DR.Fall(n,caps(n),{len:H.len});FV.setup(cast(),H.race,tinfo())}
  else{H.race=new DR.Race(n,{len:H.len});ST.setup(cast(),H.race.L,H.race.objs);ST.runners.forEach(r=>r.st='ready')}
  H.ph='count';cd=3.2;acc=0;slow=0;endT=0;beatI=0;talkP=0;
  show('#result',false);show('#lobbyBar',false);show('#raceBar',true);show('#setup',false);show('#board',true);show('#empty',false);$('#host').classList.add('live');
  show('#rows',true);show('#zones',false);$('#board h3').textContent='실시간 순위';$('.track em').textContent=H.vfall?'도착':'결승';H.zk=-1;H.sp=1;
  $('#dots').innerHTML=H.list.map(p=>`<b style="background:${COLORS[p.c]}"></b>`).join('');$('#trackFill').style.width='0';
  $('#rows').innerHTML=H.list.map(p=>`<li style="--c:${COLORS[p.c]}"><span class="k"></span><span class="por" style="${por(p.a,p.c)}"></span><span class="nm">${esc(p.name)}</span><span class="d"></span></li>`).join('');
  board();say(H.vfall?'캡슐들이 회오리 구름에 올라탔습니다!':'선수들 출발선에 섰습니다!',9,0);sendFull()}
function loop(now=performance.now()){
  requestAnimationFrame(loop);const raw=now-last;last=now;if(raw>1000){view().update(.016,H.ph==='race'||H.ph==='result'?H.race:null);return}
  const dt=Math.min(.1,raw/1000);frame(dt);ST.adapt(raw)}
function frame(dt){
  const R=H.race;let sdt=dt;
  if(H.ph==='count'){const b=Math.ceil(cd);cd-=dt;const c=$('#count'),k=Math.ceil(cd);if(k!==b||c.hidden){c.hidden=false;c.textContent=k>0?Math.min(3,k):H.vfall?'투하!':'출발!';c.className='';void c.offsetWidth;c.className='go'+(k>0?'':' word');Snd.tone(k>0?440:880,k>0?.18:.5,'square',.14)}
    if(cd<=0){H.ph='race';setTimeout(()=>c.hidden=true,750);Snd.cheer();say(H.vfall?'전원 투하! 어디로 떨어질까요?':'일제히 출발!',1.4);sendFull()}}
  if(H.ph==='race'&&H.vfall){
    const left=R.n-R.order.length,f=R.p.find(p=>p.st==='fall'),op=R.open(),want=left<=2&&op.length>1&&f&&f.y<R.binH+3.2&&slow<3?1:0;if(want)slow+=dt;H.sp+=((want?.45:1)-H.sp)*Math.min(1,dt*6);sdt=dt*H.sp;
    acc+=sdt;while(acc>=1/60){R.step(1/60);acc-=1/60}
    for(const e of R.ev.splice(0)){FV.event(e);fallTalk(e)}
    const hot=left<=R.n*.3;beatT-=dt;if(beatT<=0){beatT=Math.max(0,beatT+(want?.34:hot?.165:.21));Snd.beat(beatI++,hot)}
    if(R.done){endT+=dt;if(endT>2.4)finish()}
  }else if(H.ph==='race'){
    const lead=Math.max(...R.p.map(p=>p.fin?-1:p.x));
    // 결승선 앞에서는 느린 화면
    const want=(R.order.length<3&&lead>R.L-7&&slow<4.5)?1:0;if(want)slow+=dt;H.sp=(H.sp??1)+((want?.36:1)-(H.sp??1))*Math.min(1,dt*6);sdt=dt*H.sp;
    acc+=sdt;while(acc>=1/60){R.step(1/60);acc-=1/60}
    for(const e of R.ev.splice(0)){ST.event(e);comment(e)}
    const hot=lead>R.L*.72;beatT-=dt;if(beatT<=0){beatT+=want?.34:hot?.155:.2;if(beatT<0)beatT=0;Snd.beat(beatI++,hot)}
    if(R.done){endT+=dt;if(endT>2.2)finish()}
  }
  if((uiT-=dt)<0&&(H.ph==='race'||H.ph==='count')){uiT=.16;board()}
  if((netT-=dt)<0&&H.ph==='race'){netT=.55;net.send(NS+H.code+'/down',{s:H.sid,q:++H.q,ph:H.ph,...tick(),e:H.pev||[]});H.pev=[]}
  talkT-=dt;
  if(H.vfall)FV.setMode(H.ph==='lobby'?'lobby':H.ph==='count'?'count':'race');view().update(sdt,H.vfall&&H.ph==='count'?null:H.ph==='race'||H.ph==='result'?R:null,H.ph==='race'&&!H.vfall?R.ranks():null);view().render()}
/* 구슬 폭포: 구역별 명단과 중계 */
function zones(){const R=H.race;if(H.zk===R.order.length)return;H.zk=R.order.length;
  $('#zones').innerHTML=R.bins.slice().sort((a,b)=>a.ti-b.ti).map(b=>{const t=H.types[b.ti],who=R.order.filter(i=>R.p[i].ti===b.ti);return`<section class="${b.n>=b.cap?'full':''}" style="--t:${TCOL[b.ti%TCOL.length]}"><h4>${esc(t.e)} ${esc(t.n||'결과')}<span>${b.n>=b.cap?'마감':b.n+' / '+b.cap}</span></h4><div class="bar"><i style="width:${b.n/b.cap*100}%"></i></div><p>${who.map(chip).join('')}</p></section>`}).join('')}
function fallTalk(e){const R=H.race,p=H.list[e.i],n=p?'<mark>'+esc(p.name)+'</mark>':'';if(p&&e.k!=='pin'&&e.k!=='drop')(H.pev=H.pev||[]).push([e.i,'f_'+e.k]);
  if(e.k==='pin'){const now=performance.now();if(now-(H.pinT||0)>45){H.pinT=now;Snd.tone(900+Math.random()*900,.05,'sine',.07)}return}
  if(e.k==='bump')Snd.tone(420,.12,'square',.08,900);if(e.k==='kick')Snd.tone(300,.16,'square',.08,120);if(e.k==='portal'){Snd.tone(300,.4,'sine',.18,1500);say(`${n}, 포탈로 다시 위로!`,1.5,2)}
  if(e.k==='gate'){Snd.fan();Snd.noise(.6,.5,400);say('관문이 열립니다!',1.7,4);return}if(e.k==='wait'){say(`${n} 관문에 1등으로 도착!`,1.7,4);Snd.ev('lead');return}if(e.k==='lead'){Snd.ev('lead');say(`${n} 선두로!`,1.3,2);return}
  if(e.k==='quake'){Snd.noise(1.1,.8,160);say('지진이다! 전부 튀어 오릅니다!',1.8,4)}
  if(e.k==='kick'){const t=H.types[e.ti];say(`${n}, ${esc(t.n)} 마감! 튕겨 나간다!`,1.3,2)}
  if(e.k==='land'){const t=H.types[e.ti],nm=esc(t.n||'결과');Snd.open(R.order.length);const op=R.open();
    if(R.order.length===R.n){Snd.cheer();say(`마지막 ${n}, ${nm} 도착! 배정 끝!`,5,6)}else if(!e.left){Snd.fan();say(`${n}까지 ${nm} 마감!`,1.8,4)}else if(e.left===1)say(`${n} ${nm}! 이제 한 자리 남았다!`,1.6,3);else say(`${n}, ${nm} 도착!`,1.2,1)}}
function board(){if(H.vfall){const R=H.race,z=R.order.length>0,d=$('#dots').children,o=R.ranks();show('#rows',!z);show('#zones',z);$('#board h3').textContent=z?'구역 현황':'실시간 순위';
    const pr=p=>p.st==='in'?1:p.st==='cloud'?0:Math.max(0,Math.min(1,1-(p.y-R.binH)/(R.H-R.binH-3)));R.p.forEach((p,i)=>{d[i].style.left=pr(p)*100+'%';d[i].className=o[0]===i&&!z?'first':''});$('#trackFill').style.width=Math.max(...R.p.map(pr))*100+'%';
    if(z)return zones();const li=$('#rows').children,n=R.n,rh=Math.min($('#rows').clientHeight/n,56),y0=R.p[o[0]].y;$('#rows').style.setProperty('--fs',Math.max(11,Math.min(22,rh*.52))+'px');
    o.forEach((i,k)=>{const e=li[i],p=R.p[i];e.style.height=rh-2+'px';e.style.transform=`translateY(${k*rh}px)`;e.className=k?'':'top';e.children[0].textContent=k+1;e.children[3].textContent=k&&p.st==='fall'?'-'+(p.y-y0).toFixed(1)+'m':''});return}
  const R=H.race,o=R.ranks(),n=o.length,li=$('#rows').children,h=$('#rows').clientHeight/n,rh=Math.min(h,56),mx=Math.max(...R.p.map(p=>Math.min(p.x,R.L)));
  $('#rows').style.setProperty('--fs',Math.max(11,Math.min(22,rh*.52))+'px');
  o.forEach((i,k)=>{const e=li[i],p=R.p[i];e.style.height=rh-2+'px';e.style.transform=`translateY(${k*rh}px)`;e.className=(k?'':'top')+(p.fin?' fin':'');e.children[0].textContent=k+1;e.children[3].textContent=p.fin?'골인':k?'-'+(mx-p.x).toFixed(1)+'m':''});
  const d=$('#dots').children;R.p.forEach((p,i)=>{d[i].style.left=Math.min(100,Math.max(0,p.x/R.L*100))+'%';d[i].className=o[0]===i?'first':''});$('#trackFill').style.width=Math.min(100,mx/R.L*100)+'%'}
const jo=(w,a,b)=>{const c=w.charCodeAt(w.length-1);return c>=0xAC00&&c<=0xD7A3?((c-0xAC00)%28?a:b):b};
const LINES={trip:n=>`${n}, 허들에 걸렸다!`,crash:n=>`${n}, 자전거가 허들에 쾅!`,slip:n=>`${n}, 바나나에 미끌!`,sleep:n=>`${n}, 경기 중에 낮잠을?!`,mud:n=>`${n}, 진흙에 푹 빠졌다!`,bike:n=>`${n}, 자전거 탑승!`,rocket:n=>`${n}, 로켓 발사! 어디까지 가나!`,fly:n=>`${n}, 점프대로 훌쩍!`,sprint:n=>`${n}, 갑자기 폭풍 질주!`,smash:n=>`${n}, 로켓으로 허들 격파!`,dodge:n=>`${n}, 함정을 폴짝!`,lead:n=>`${n} 선두로!`};
const PRI={lead:3,rocket:2,sleep:2,crash:2,smash:2,trip:1,fly:1,bike:1,slip:1,sprint:1,mud:1};
function comment(e){const R=H.race,p=H.list[e.i],n='<mark>'+esc(p.name)+'</mark>';if(e.k!=='jump'&&e.k!=='hop')(H.pev=H.pev||[]).push([e.i,e.k]);
  if(e.k==='finish'){if(e.rank===1){Snd.cheer();Snd.fan();say(`${n} 1등으로 골인!`,2.2,5)}else if(e.rank<=3)say(`${e.rank}등은 ${n}!`,1.5,5);else if(e.rank===R.n)say('전원 골인! 이제 결과를 열어 볼까요?',5,6);return}
  const top=R.ranks().slice(0,Math.max(3,Math.ceil(R.n*.3))).includes(e.i);if(top||Math.random()<.35)Snd.ev(e.k);
  if(PRI[e.k]&&(top||PRI[e.k]>1))say(LINES[e.k](n),1.5,PRI[e.k])}
function say(h,sec,pr=1){if(talkT>0&&pr<=talkP&&!(pr>=5))return;$('#talk').innerHTML=h;talkT=sec;talkP=pr}

/* ----- 결과 ----- */
let revT;
function finish(){
  H.ph='result';const R=H.race;H.res=[];R.order.forEach((i,k)=>{const ti=H.vfall?R.p[i].ti:H.slots[k],t=H.types[ti];H.res[i]={e:t.e,n:t.n||'결과',col:TCOL[ti%TCOL.length],ti,rank:k+1}});
  const n=R.n,cols=n<=4?2:n<=9?3:n<=16?4:n<=30?5:6;$('#cards').style.setProperty('--cols',cols);
  $('#cards').innerHTML=R.order.map((i,k)=>{const p=H.list[i];return`<button class="rc" data-i="${i}"><span class="por" style="${por(p.a,p.c)}"></span><span class="who"><small>${k+1}${H.vfall?'번째':'등'}</small>${esc(p.name)}</span><span class="what">🎁 두근두근</span></button>`}).join('');
  $('#resT').textContent='결과 공개';show('#table',false);show('#cards',true);show('#btnOpenAll',true);for(const b of['#btnTable','#btnCopy','#btnAgain','#btnLobby'])show(b,false);
  show('#result',true);if(H.vfall){R.order.forEach(i=>open(i,true));$('#resT').textContent='구역 배정 끝!';$('#btnTable').click();return}sendFull();const gap=Math.max(420,Math.min(1300,17000/n));nextMark();revT=setTimeout(function f(){const i=nextIdx();if(i==null)return;open(i);revT=setTimeout(f,H.race.n-H.opened.size<=3?Math.max(gap,1300):gap)},1500)}
const nextIdx=()=>{const o=H.race.order;for(let k=o.length-1;k>=0;k--)if(!H.opened.has(o[k]))return o[k];return null};
function nextMark(){document.querySelectorAll('.rc.next').forEach(e=>e.classList.remove('next'));const i=nextIdx();if(i!=null){const e=document.querySelector(`.rc[data-i="${i}"]`);e.classList.add('next');if($('#cards').scrollHeight>$('#cards').clientHeight+4)e.scrollIntoView({block:'nearest'})}}
function open(i,quiet){if(H.opened.has(i))return;H.opened.add(i);const r=H.res[i],e=document.querySelector(`.rc[data-i="${i}"]`);e.style.setProperty('--t',r.col);e.style.setProperty('--tf','#14263a');e.classList.add('open');e.lastElementChild.textContent=(r.e+' '+r.n).trim();if(!quiet){Snd.open(H.opened.size);nextMark();sendFull()}
  if(H.opened.size===H.race.n){clearTimeout(revT);nextMark();$('#resT').textContent='결과 발표 끝!';Snd.fan();show('#btnOpenAll',false);for(const b of['#btnTable','#btnCopy','#btnAgain','#btnLobby'])show(b,true);$('#btnTable').textContent='결과표';sendFull()}}
const chip=i=>{const p=H.list[i];return`<span class="chip"><i class="por" style="${por(p.a,p.c)}"></i>${esc(p.name)}</span>`};
function groups(){return H.types.map((t,ti)=>({t,who:H.race.order.filter(i=>H.res[i].ti===ti).map(i=>H.list[i].name),ids:H.race.order.filter(i=>H.res[i].ti===ti),col:TCOL[ti%TCOL.length]})).filter(g=>g.who.length)}
function lobby(){clearTimeout(revT);H.ph='lobby';H.race=null;show('#result',false);show('#raceBar',false);show('#lobbyBar',true);show('#board',false);show('#setup',true);$('#host').classList.remove('live');drawPlayers();lobbyScene();sendFull()}

function bindHost(){
  $('#plist').onclick=e=>{const b=e.target.closest('button');if(!b)return;const p=H.pl.get(b.dataset.id);H.pl.delete(p.id);if(!p.man)H.ban.add(p.id);save();changed();sendFull();toast(p.name+jo(p.name,'을','를')+' 뺐어요')};
  $('#bots').onclick=e=>{const b=e.target.closest('button');if(!b)return;const n=b.dataset.b==='r'?5+DR.seed()%36:+b.dataset.b,k=setBots(n);toast(n?`연습 선수 ${k}명이 준비됐어요`:'연습 선수를 모두 뺐어요')};
  $('#types').addEventListener('input',e=>{const t=H.types[e.target.closest('.type').dataset.i];if(e.target.className==='em')t.e=e.target.value;else t.n=e.target.value;saveTypes()});
  $('#types').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.closest('.type').dataset.i,T=H.types;if(b.dataset.d)T[i].c=Math.max(0,Math.min(MAX,T[i].c+ +b.dataset.d));else if(b.dataset.v){const j=i+ +b.dataset.v;[T[i],T[j]]=[T[j],T[i]]}else T.splice(i,1);saveTypes();drawTypes()};
  $('#btnType').onclick=()=>{if(H.types.length>=20)return toast('결과는 20종류까지 넣을 수 있어요');const r=H.types.findIndex(t=>t.r);H.types.splice(r,0,{e:'⭐',n:'',c:1,r:false});saveTypes();drawTypes();document.querySelectorAll('.type .nm')[r].focus()};
  $('#presets').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.p){H.types=mk(PRE[b.dataset.p]);setGame(GAME[b.dataset.p]||'race')}else if(b.dataset.m){H.types=JSON.parse(JSON.stringify(H.sets[b.dataset.m]));setGame(H.setG[b.dataset.m]||H.game)}else{const n=cleanName(prompt('저장할 이름 (예: 3월 청소)')||'');if(!n)return;H.sets[n]=H.types;H.setG[n]=H.game;store.set('sets',H.sets);store.set('setG',H.setG);H.types=JSON.parse(JSON.stringify(H.types));toast('저장했어요. 다음에도 이 컴퓨터에서 쓸 수 있어요')}saveTypes();drawTypes()};
  $('#presets').oncontextmenu=e=>{const m=e.target.dataset.m;if(!m)return;e.preventDefault();if(confirm(`'${m}' 목록을 지울까요?`)){delete H.sets[m];store.set('sets',H.sets);drawTypes()}};
  $('#game').onchange=e=>setGame(e.target.value);
  $('#mode').onchange=e=>{H.mode=e.target.value;store.set('mode',H.mode)};$('#len').onchange=e=>{H.len=e.target.value;store.set('len',H.len)};
  $('#btnHide').onclick=e=>{const v=!$('#cfg').hidden;show('#cfg',!v);e.target.textContent=v?'다시 보기':'학생에게 숨기기'};
  $('#btnAdd').onclick=()=>{$('#dlg').returnValue='';$('#dlg').showModal()};
  $('#dlg').onclose=()=>{if($('#dlg').returnValue!=='ok')return;const a=$('#names').value.split(/[\n,]+/).map(cleanName).filter(Boolean);let k=0;for(const n of a)if(addPlayer('m'+Math.random().toString(36).slice(2,10),n,1))k++;$('#names').value='';if(k<a.length)toast(`최대 ${MAX}명이라 ${a.length-k}명은 넣지 못했어요`);save();changed();sendFull()};
  $('#btnStart').onclick=start;$('#btnAgain').onclick=start;$('#btnLobby').onclick=lobby;$('#btnOpenAll').onclick=()=>{clearTimeout(revT);H.race.order.slice().reverse().forEach(i=>open(i,true));sendFull()};
  $('#cards').onclick=e=>{const b=e.target.closest('.rc');if(b)open(+b.dataset.i)};
  $('#btnTable').onclick=e=>{const v=$('#table').hidden;$('#table').innerHTML=groups().map(g=>`<section style="--t:${g.col}"><h4>${esc(g.t.e)} ${esc(g.t.n||'결과')}<span>${g.who.length}명</span></h4><p>${g.ids.map(chip).join('')}</p></section>`).join('');show('#table',v);show('#cards',!v);e.target.textContent=v?'카드로 보기':'결과표'};
  $('#btnCopy').onclick=async()=>{const s=groups().map(g=>`${g.t.e} ${g.t.n}: ${g.who.join(', ')}`).join('\n');try{await navigator.clipboard.writeText(s);toast('결과를 복사했어요')}catch(e){prompt('아래 내용을 복사하세요',s)}};
  $('#btnSound').onclick=e=>{Snd.on=!Snd.on;Snd.init();e.target.textContent=Snd.on?'소리 켜짐':'소리 꺼짐'};
  $('#btnFull').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{})};
}

/* ================= 폰 ================= */
function openPhone(code){
  show('#home',false);show('#phone',true);$('#pcode').textContent=code;
  let id=store.get('id',null);if(qs.get('new')||!id){id=(Math.random().toString(36)+'00000000').slice(2,10);if(!qs.get('new'))store.set('id',id)}
  const saved=store.get('name','');$('#nameIn').value=saved;
  let lk,name='',joined=false,sid='',q=0,seen=0,wasNet=0,L=[],C=[],me=null,ph='',iv,again=0,gotRes=false;
  const st=t=>$('#pstat').textContent=t;
  const hello=hi=>lk&&lk.send(NS+code+'/up',{t:'join',id,name,hi,again});
  function apply(m){
    if(m.s!==sid){sid=m.s;q=0}if(m.q<=q)return;q=m.q;seen=Date.now();
    if(m.f){
      if(m.k&&m.k.includes(id)&&!again){clearInterval(iv);show('#me',false);show('#joinForm',true);$('#perr').textContent='대기 명단에서 빠졌어요. 다시 들어오려면 출전하기를 눌러 주세요.';joined=false;name='';return}
      const r=m.n.find(a=>a[0]===id);
      if(r){again=0;if(!joined){joined=true;show('#joinForm',false);show('#me',true);try{navigator.vibrate?.(60)}catch(e){}}
        me=r;const card=$('#card');card.style.setProperty('--c',COLORS[r[3]]);$('#ppor').style.cssText=por(r[2],r[3]);$('#pname').textContent=r[1];$('#panimal').textContent=`${CN[r[3]]} ${SPECIES[r[2]]} 선수`}
      else{if(m.max&&name)st('방이 가득 찼어요 (최대 '+MAX+'명)');return}
      if(m.l){L=m.l;C=m.c}
    }
    if(!joined)return;
    if(m.ph!==ph){ph=m.ph;if(ph==='lobby'||ph==='count')gotRes=false;$('#pdots').innerHTML='';$('#pev').textContent=''}
    const i=L.indexOf(id),inR=i>=0&&ph!=='lobby',fall=m.g==='fall',early=fall&&ph==='race'&&(m.rs||[]).some(a=>a[0]===i);if(m.g)$('#phone').classList.toggle('fall',fall);
    show('#prace',inR&&(ph==='race'||ph==='count')&&!early);show('#pres',inR&&(ph==='result'||early));show('#card',!(inR&&ph==='result'&&gotRes&&innerHeight<620));show('#btnCheer',ph!=='result');show('#cheerNote',ph!=='result');
    if(ph==='lobby')st('출전 완료! 큰 화면에서 내 선수를 찾아보세요.');
    else if(!inR)st('지금 경기가 진행 중이에요. 다음 판에 출전해요!');
    else if(ph==='count')st('곧 출발해요. 큰 화면을 보세요!');
    else if(ph==='race'&&!early&&!(m.f&&gotRes))st('큰 화면에서 달리는 중!');
    if(inR&&fall&&m.a&&!early){st('큰 화면에서 떨어지는 중!');$('#prank').textContent='';$('#ptotal').textContent=ph==='count'?'곧 구름이 열려요':m.a[i]?'어디로 떨어질까?':'회오리 구름에서 대기 중'}
    if(inR&&m.x&&m.o){const k=m.o.indexOf(i)+1,done=k<=m.fn;$('#prank').textContent=ph==='count'?'-':k;$('#ptotal').textContent=done?'등으로 골인!':`등 / ${m.o.length}명`;
      const d=$('#pdots');if(d.children.length!==m.x.length)d.innerHTML=m.x.map((_,j)=>`<b class="${j===i?'mine':''}" style="background:${COLORS[C[j]]};transition:left .55s linear"></b>`).join('');m.x.forEach((v,j)=>d.children[j].style.left=v/10+'%');$('#pfill').style.width=m.x[i]/10+'%'}
    if(inR&&m.e)for(const[j,k]of m.e)if(j===i){const s={trip:'허들에 걸렸다!',crash:'자전거로 허들에 쾅!',slip:'바나나에 미끌!',sleep:'잠들어 버렸다…',mud:'진흙에 빠졌다!',bike:'자전거 탑승!',rocket:'로켓 발사!',fly:'점프대로 훌쩍!',sprint:'폭풍 질주!',smash:'허들 격파!',dodge:'함정을 폴짝!',lead:'내가 선두!',finish:'결승선 통과!',f_bump:'범퍼에 팡!',f_portal:'포탈로 다시 위로!',f_kick:'마감이라 튕겨 나갔다!',f_mill:'풍차에 휘말렸다!'}[k];if(s){$('#pev').textContent=s;try{navigator.vibrate?.(k==='finish'?[80,60,160]:70)}catch(e){}}}
    if(inR&&(ph==='result'||early)){const r=(m.rs||[]).find(a=>a[0]===i),b=$('#pres'),k=m.o?m.o.indexOf(i)+1:0;
      if(r&&!gotRes){gotRes=true;b.className='open';b.style.background=r[3];b.style.color='#14263a';b.innerHTML=`<span>${esc(r[1])}</span><b>${esc(r[2])}</b><small>${k}${fall?'번째로 도착했어요':'등으로 들어왔어요'}</small>`;st(fall?'도착! 내 구역이 정해졌어요':'내 결과가 나왔어요');try{navigator.vibrate?.([60,50,60,50,200])}catch(e){}}
      else if(!r&&!gotRes){b.className='';b.style.background='';b.style.color='';b.innerHTML=`<span>🎁</span><b>두근두근</b><small>${k}등! 큰 화면에서 상자가 열릴 때까지 기다려요</small>`;st('이제 결과를 열어요')}}
  }
  $('#joinForm').onsubmit=e=>{e.preventDefault();name=cleanName($('#nameIn').value);if(!name){$('#perr').textContent='이름을 적어 주세요.';return}
    store.set('name',name);again=1;$('#perr').textContent='들어가는 중…';$('#nameIn').blur();
    if(!lk)lk=link(NS+code+'/down',apply,(n,up)=>{wasNet=n;if(up&&name)hello(1)});else hello(1);
    const t0=Date.now();clearInterval(iv);iv=setInterval(()=>{hello(joined?0:1);if(!joined){if(Date.now()-t0>9000)$('#perr').textContent=wasNet?'방 '+code+'을 찾지 못했어요. 큰 화면이 켜져 있는지, 코드가 맞는지 확인해 주세요.':'접속이 안 돼요. 와이파이를 끄고 데이터로 바꿔 보세요.'}else if(Date.now()-seen>12000)st('큰 화면과 연결이 끊겼어요. 다시 잇는 중…')},joined?5000:3000)};
  let cT=0;$('#btnCheer').onclick=()=>{if(Date.now()-cT<1200)return;cT=Date.now();lk.send(NS+code+'/up',{t:'cheer',id});try{navigator.vibrate?.(25)}catch(e){}};
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&name)hello(1)});
}

/* ================= 시작 ================= */
bindHost();
$('#btnHost').onclick=openHost;
$('#codeForm').onsubmit=e=>{e.preventDefault();const c=$('#codeIn').value.replace(/\D/g,'');if(c.length!==4)return toast('방 코드 4자리를 적어 주세요');openPhone(c)};
const rc=(qs.get('r')||'').replace(/\D/g,'').slice(0,4);if(rc.length===4)openPhone(rc);
window.__dr={H,view,get ST(){return ST},start,frame,open};
})();
