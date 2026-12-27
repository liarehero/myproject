/* 애니멀 비치발리볼 — 화면, 조작, 방 운영 */
(function(){
'use strict';
const $=s=>document.querySelector(s),{Sim,at,fallT,clamp,mix,stepMove,intent,court}=VB,B=document.body;
const Qy=new URLSearchParams(location.search),TOUCH='ontouchstart'in window||navigator.maxTouchPoints>0;if(TOUCH)B.classList.add('touch');
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem('avb_'+k));return v==null?d:v}catch(e){return d}},set(k,v){try{localStorage.setItem('avb_'+k,JSON.stringify(v))}catch(e){}}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),clean=s=>String(s||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,6);
const FY=.1,face=(a,t)=>`<i class="f" style="background-position:${(a*1.75+.375)/16.5*100}% ${(t*1.75+FY)/2.5*100}%"></i>`,show=(s,on)=>{$(s).hidden=!on};
let tt;const toast=(t,ms=2600)=>{const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),ms)};
const BOTS=['몽실','뽀송','첨벙','콩콩','퐁당','찰랑','모래','솜사탕','말랑','토실','바삭','꼬물','방울','조개','파도','반짝','초롱','아롱'];

/* ---------- 소리 (파일 없이 바로 만들어 냄) ---------- */
const Snd={on:store.get('snd',true),ctx:null,
  init(){try{if(!this.ctx){this.ctx=new(window.AudioContext||webkitAudioContext)();this.out=this.ctx.createGain();this.out.gain.value=this.on?.55:0;this.out.connect(this.ctx.destination);this.sea()}this.ctx.resume()}catch(e){}},
  set(v){this.on=v;store.set('snd',v);if(this.out)this.out.gain.value=v?.55:0},
  buf(n){const c=this.ctx,b=c.createBuffer(1,c.sampleRate*n|0,c.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;return b},
  sea(){const c=this.ctx,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),l=c.createOscillator(),lg=c.createGain();s.buffer=this.buf(4);s.loop=true;f.type='lowpass';f.frequency.value=520;g.gain.value=.05;l.frequency.value=.13;lg.gain.value=.032;l.connect(lg).connect(g.gain);s.connect(f).connect(g).connect(this.out);s.start();l.start()},
  tone(f,d=.12,ty='triangle',v=.3,to,at=0){const c=this.ctx;if(!c||!this.on)return;const t=c.currentTime+at,o=c.createOscillator(),g=c.createGain();o.type=ty;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(this.out);o.start(t);o.stop(t+d+.02)},
  noise(d,v,f,q=.7,at=0){const c=this.ctx;if(!c||!this.on)return;const t=c.currentTime+at,s=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();s.buffer=this._b||(this._b=this.buf(1));b.type='bandpass';b.frequency.value=f;b.Q.value=q;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(b).connect(g).connect(this.out);s.start(t,Math.random()*.4,d+.05)},
  hit(k,q){if(k==='spike'){this.noise(.16,q===2?1.3:.9,q===2?900:1300);this.tone(q===2?210:260,.2,'sine',.8,60);if(q===2){this.tone(90,.4,'sawtooth',.22,40);this.noise(.5,.4,500,.4,.02)}}else if(k==='block'){this.noise(.13,1.1,700);this.tone(170,.2,'square',.22,70)}else if(k==='net')this.noise(.3,.4,2400,1.5);else{const f=k==='set'?430:k==='serve'?270:330;this.tone(f,.11,'sine',.5,f*.55);this.noise(.06,.4,1500);if(q===2)this.tone(1240,.18,'triangle',.12,1660)}},
  whistle(n=1){for(let i=0;i<n;i++){this.tone(2350,.2,'square',.06,2420,i*.26);this.tone(2480,.2,'square',.05,2400,i*.26)}},
  land(h){this.noise(h?.4:.25,h?1:.6,h?300:420,.5);this.tone(h?95:120,.18,'sine',.5,45)},
  point(w){(w?[523,659,784,1047]:[392,349,294]).forEach((f,i)=>this.tone(f,.2,'triangle',.22,0,.25+i*.1))},win(w){(w?[523,523,659,784,659,784,1047]:[440,392,349,330]).forEach((f,i)=>this.tone(f,.28,'triangle',.24,0,i*.15))}};

/* ---------- 상태 ---------- */
const G={mode:'home',host:false,online:false,view:'orbit',my:0,me:null,mid:0,n:store.get('n',TOUCH?4:6),to:store.get('to',11),lv:store.get('lv',1),play:TOUCH?1:0,seats:[]};
const W={t:0,ph:'wait',b:null,srv:null,pl:new Map(),me:null,view:'orbit',my:0,tgt:null,turn:false,win:0,hot:false,pt:0,sc:[0,0],lt:-1,lp:null,tc:0,n:1};
const H={net:null,mem:new Map(),byTok:new Map(),sim:null,next:1,acc:0,ls:0,lr:0};let C=null,ST=null,raf=0;
const INP={mx:0,mz:0,hold:false,k:{}},L={x:0,z:0,vx:0,vz:0};
const meta=id=>G.seats.find(s=>s[0]===id);

/* 화면: 폰을 세로로 들면 경기 화면만 눕혀서 보여 줌 */
const V={w:innerWidth,h:innerHeight,rot:false};
function layout(){const w=innerWidth,h=innerHeight,r=TOUCH&&B.classList.contains('playing')&&h>w;V.rot=r;V.w=r?h:w;V.h=r?w:h;B.style.setProperty('--w',V.w+'px');B.style.setProperty('--h',V.h+'px');B.classList.toggle('rot',r);B.style.width=r?h+'px':'';B.style.height=r?w+'px':'';B.style.transform=r?`translateX(${w}px) rotate(90deg)`:'';if(ST)ST.resize(V.w,V.h)}
addEventListener('resize',layout);addEventListener('orientationchange',()=>{setTimeout(layout,120);setTimeout(layout,500)});
const tX=t=>V.rot?t.clientY:t.clientX,tY=t=>V.rot?innerWidth-t.clientX:t.clientY;
let wl=null;const awake=async()=>{try{if(navigator.wakeLock&&!document.hidden)wl=await navigator.wakeLock.request('screen')}catch(e){}};
const full=()=>{const d=document.documentElement;try{const p=(d.requestFullscreen||d.webkitRequestFullscreen||(()=>{})).call(d);p&&p.catch&&p.catch(()=>{})}catch(e){}};

/* ---------- 첫 화면 ---------- */
let an=store.get('a',Math.random()*10|0);
$('#nm').value=store.get('nm','');
$('#pick').innerHTML=ANIMALS.map(([,n],i)=>`<button type="button" role="radio" aria-checked="${i===an}" aria-label="${n}" data-i="${i}">${face(i,i%2)}</button>`).join('');
$('#pick').onclick=e=>{const b=e.target.closest('button');if(!b)return;an=+b.dataset.i;store.set('a',an);for(const q of $('#pick').children)q.setAttribute('aria-checked',q===b)};
$('#me').onsubmit=e=>{e.preventDefault();$('#nm').blur()};
const myName=()=>{const n=clean($('#nm').value)||ANIMALS[an][1];store.set('nm',clean($('#nm').value));return n};
const inv=/^\d{4}$/.test(Qy.get('room')||'')?Qy.get('room'):null;if(inv){show('#invite',true);$('#btnInv').textContent=inv+' 방 들어가기';show('#acts',false)}
$('#btnInv').onclick=()=>join(inv);
$('#codeF').onsubmit=e=>{e.preventDefault();const c=$('#code').value.trim();if(!/^\d{4}$/.test(c)){toast('숫자 4자리를 적어 주세요');return}join(c)};
$('#btnSolo').onclick=()=>openRoom(false);$('#btnHost').onclick=()=>openRoom(true);
function screen(n){G.mode=n;for(const s of['home','lobby'])show('#'+s,s===n);show('#hud',n==='play');show('#over',false);show('#menu',false);show('#help',false);B.classList.toggle('playing',n==='play');if(n!=='play'){G.view=W.view='orbit';W.me=null;relJoy()}layout()}

/* ---------- 방장 ---------- */
function openRoom(online){
  Snd.init();G.host=true;G.online=online;H.mem.clear();H.byTok.clear();H.next=1;const me={id:0,name:myName(),a:an,team:0,me:true};H.mem.set(0,me);G.mid=0;
  $('#lobby').className='ui'+(online?'':' solo');screen('lobby');show('#btnGo',true);show('#wait',false);$('#codeB').textContent='----';$('#qr').innerHTML='';$('#netS').textContent='방을 만드는 중';
  if(online){H.net=new VNet.Host({ready(code){$('#codeB').textContent=code;const u=location.origin+location.pathname+'?room='+code;if(window.qrcode){const q=qrcode(0,'M');q.addData(u);q.make();$('#qr').innerHTML=q.createSvgTag({scalable:true,margin:0})}this.state()},
      state(){const n=H.net,ok=n&&(n.rtc||n.relayOn);$('#netS').textContent=ok?'친구들은 QR을 찍거나 코드를 적으면 들어와요':'접속 서버에 연결하는 중'},msg:hostMsg,close(ch){if(ch.mid!=null&&H.byTok.get(ch.tok)===ch)leave(ch.mid)}})}
  lobby();
}
const players=()=>[...H.mem.values()].filter(m=>m.id!==0||!G.online||G.play);
function less(){const c=[0,0];for(const m of players())c[m.team]++;return c[0]<=c[1]?0:1}
function hostMsg(ch,d){
  if(!d||typeof d!=='object')return;
  if(d.t==='j'){const tok=String(d.tok||'').slice(0,16);if(!tok)return;const old=H.byTok.get(tok);let m=old&&H.mem.get(old.mid);
    if(m){if(old!==ch){old.on=false;old.mid=null}}
    else{if(players().length>=18){ch.send({t:'full'});return}m={id:H.next++,name:clean(d.n)||'친구',a:clamp(d.a|0,0,9),team:less()};H.mem.set(m.id,m);toast(m.name+' 들어왔어요',1600);
      if(H.sim&&G.mode==='play')seat(m)}
    ch.mid=m.id;ch.tok=tok;ch.on=true;H.byTok.set(tok,ch);ch.send({t:'w',id:m.id});lobby();ch.send(roster());return}
  if(d.t==='bye'){if(ch.mid!=null){const id=ch.mid;ch.on=false;ch.mid=null;leave(id)}return}
  const m=ch.mid!=null&&H.mem.get(ch.mid);if(!m){if(d.t!=='ka')ch.send({t:'rj'});return}
  if(d.t==='team'&&G.mode==='lobby'){m.team=1-m.team;lobby()}
  const p=H.sim&&m.seat!=null&&H.sim.by.get(m.seat);if(!p)return;const num=v=>Number.isFinite(v)?v:0;
  if(d.t==='u'&&Array.isArray(d.p)){const x=num(d.p[0])/100,z=num(d.p[1])/100,mx=clamp(num(d.p[2])/100,-1,1),mz=clamp(num(d.p[3])/100,-1,1),mv=!!(mx||mz||d.p[4]);if(mv)p.moved=1;if(p.idle<7||mv){p.mx=mx;p.mz=mz;p.hold=!!d.p[4];if(mv||p.nm)p.net=[x,z];p.nm=mv}}
  else if(d.t==='b'){p.moved=1;p.idle=0;p.mx=clamp(num(d.x),-1,1);p.mz=clamp(num(d.z),-1,1);H.sim.press(p,{g:Number.isFinite(d.g)?d.g:undefined,lag:clamp(H.sim.t-num(d.T),0,.28)})}
}
function leave(id){const m=H.mem.get(id);if(!m)return;H.mem.delete(id);if(m.seat!=null&&H.sim){const p=H.sim.by.get(m.seat);if(p){p.bot=true;p.net=null;p.hold=false}const s=meta(m.seat);if(s){s[1]=BOTS[m.seat%18];s[4]=1;s[5]=null}}toast(m.name+' 나갔어요',1600);lobby();pushSeats()}
/* 경기 중 들어오면 봇 한 명과 교대 */
function seat(m){const s=G.seats.filter(s=>s[4]&&s[3]===m.team)[0]||G.seats.find(s=>s[4]);if(!s)return;m.team=s[3];m.seat=s[0];s[1]=m.name;s[2]=m.a;s[4]=0;s[5]=m.id;const p=H.sim.by.get(s[0]);p.bot=false;p.idle=0;p.mx=p.mz=0;p.q=null;pushSeats()}
function roster(){return{t:'r',m:G.mode,n:G.n,to:G.to,l:players().map(m=>[m.id,m.name,m.a,m.team]),s:G.mode==='play'?G.seats:null,sc:W.sc,ov:W.ph==='over'?G.ov:null}}
function pushSeats(){applySeats();if(H.net)H.net.cast(roster())}
function need(){const c=[0,0];for(const m of players())c[m.team]++;return Math.max(1,c[0],c[1])}
function lobby(){
  if(G.host){const k=need();if(k>9){const big=players().filter(m=>players().filter(q=>q.team===m.team).length>9);for(const m of big.slice(9))m.team=1-m.team}G.n=clamp(Math.max(G.n,need()),1,9);if(H.net)H.net.cast(roster());G.list=players().map(m=>[m.id,m.name,m.a,m.team])}
  $('#nV').textContent=G.n+' 대 '+G.n;for(const[id,v]of[['#toS',G.to],['#lvS',G.lv],['#roS',G.play]])for(const b of $(id).children)b.setAttribute('aria-pressed',+b.dataset.v===v);
  for(const t of[0,1]){const l=(G.list||[]).filter(m=>m[3]===t);let h=l.map(m=>`<li class="${m[0]===G.mid?'me':''}">${face(m[2],t)}<span>${esc(m[1])}</span></li>`).join('');if(l.length<G.n)h+=`<li class="bot">${face((t*5+1)%10,t)}<span>${l.length?'나머지 ':''}봇 ${G.n-l.length}명</span></li>`;$('#l'+t).innerHTML=h}
  show('#btnSwap',!G.host||!G.online||!!G.play);
}
$('#nDn').onclick=()=>{const k=need();if(G.n<=k&&k>1)toast('들어온 인원보다 적게는 안 돼요');G.n=Math.max(k,G.n-1);store.set('n',G.n);lobby()};$('#nUp').onclick=()=>{G.n=Math.min(9,G.n+1);store.set('n',G.n);lobby()};
for(const[id,k]of[['#toS','to'],['#lvS','lv'],['#roS','play']])$(id).onclick=e=>{const b=e.target.closest('button');if(!b)return;G[k]=+b.dataset.v;if(k!=='play')store.set(k,G[k]);else if(G.play)H.mem.get(0).team=(H.mem.get(0).team=-1,less());lobby()};
$('#btnSwap').onclick=()=>{if(G.host){const m=H.mem.get(0);m.team=1-m.team;lobby()}else C&&C.send({t:'team'})};
$('#btnOut').onclick=()=>quit();$('#btnGo').onclick=()=>{Snd.init();startGame()};
function quit(){if(G.host){if(H.net){H.net.cast({t:'end'});location.href=location.pathname;return}H.sim=null;G.host=false}else if(C){C.close();C=null}G.list=[];$('#lobby').className='ui';screen('home')}
function startGame(){
  const s=H.sim=new Sim({n:G.n,to:G.to,lv:G.lv});G.seats=[];const used=[new Set(),new Set()];
  for(const t of[0,1]){const ms=players().filter(m=>m.team===t);for(let i=0;i<G.n;i++){const id=t*20+i,m=ms[i];let a;if(m){a=m.a;m.seat=id}else{a=(i*3+t*5+1)%10;for(let k=0;k<10&&used[t].has(a);k++)a=(a+1)%10}used[t].add(a);const nm=m?m.name:BOTS[(t*9+i)%18];G.seats.push([id,nm,a,t,m?0:1,m?m.id:null]);s.add(id,t,!m)}}
  // 사람은 앞줄부터가 아니라 골고루
  H.acc=0;W.sc=[0,0];W.ph='wait';W.b=null;G.ov=null;enter();s.start();pump();if(H.net)H.net.cast(roster());
}
function enter(){W.pl.clear();const q=court(G.n);screen('play');ST.buildCourt(q[0],q[1]);ST.HL=q[0];ST.HW=q[1];W.n=G.n;applySeats();W.view=G.view=G.me!=null?'play':'watch';ST.cd=null;first=true;awake();if(TOUCH)full();$('#act').hidden=G.me==null;$('#joyHint').hidden=$('#joy').hidden=G.me==null;$('#sb').classList.toggle('sw',G.my===1&&G.me!=null);score();if(G.me!=null&&!store.get('seen',0)){store.set('seen',1);tip('왼쪽을 끌어 동그라미로 가고, 오른쪽 버튼을 눌러요',6000)}}
let first=true,tipT=0;const tip=(t,ms)=>{show('#tip',!!t);$('#tip').textContent=t||'';tipT=performance.now()+(ms||0)};
function applySeats(){const mine=G.seats.find(s=>s[5]===G.mid&&s[5]!=null);const was=G.me;G.me=mine?mine[0]:null;if(mine)G.my=mine[3];W.me=G.me;W.my=G.my;if(G.mode==='play'){ST.setPlayers(G.seats.map(s=>({id:s[0],name:s[1],a:s[2],team:s[3],bot:!!s[4]})),G.me);if(was!==G.me&&G.me!=null){W.view='play';$('#act').hidden=$('#joyHint').hidden=$('#joy').hidden=false;const p=W.pl.get(G.me);if(p){L.x=p.x;L.z=p.z}}}}

/* ---------- 참가자 ---------- */
const tok=(()=>{let t;try{t=sessionStorage.getItem('avb_tok');if(!t){t=Math.random().toString(36).slice(2,12);sessionStorage.setItem('avb_tok',t)}}catch(e){t=Math.random().toString(36).slice(2,12)}return t})();
const K={off:null,buf:new Map(),lt:0};
function join(code){Snd.init();if(TOUCH)full();G.host=false;G.online=true;const nm=myName();$('#lobby').className='ui guest';screen('lobby');$('#codeB').textContent=code;$('#qr').innerHTML='';$('#netS').textContent='방에 들어가는 중';show('#btnGo',false);show('#wait',true);G.list=[];lobby();
  if(C)C.close();K.off=null;C=new VNet.Client(code,{join:()=>({t:'j',tok,n:nm,a:an}),state:t=>{$('#netS').textContent=t;if(G.mode==='play')toast(t,1500)},msg:cliMsg})}
function cliMsg(d){
  if(d.t==='w'){G.mid=d.id;$('#netS').textContent='들어왔어요';return}
  if(d.t==='full'){$('#netS').textContent='방이 가득 찼어요 (최대 18명)';return}if(d.t==='rj'){C.send({t:'j',tok,n:myName(),a:an});return}
  if(d.t==='end'){toast('방이 닫혔어요');C.close();C=null;screen('home');return}
  if(d.t==='r'){G.n=d.n;G.to=d.to;G.list=d.l;if(d.sc)W.sc=d.sc;if(d.s){G.seats=d.s;if(G.mode!=='play'){W.ph='wait';W.b=null;K.buf.clear();applySeats();enter()}else applySeats();score();if(d.ov&&$('#over').hidden)over(d.ov)}else if(G.mode==='play'){screen('lobby');lobby()}else lobby();return}
  if(d.T!=null){const o=d.T-performance.now()/1000;if(K.off==null||Math.abs(o-K.off)>1.5){K.off=o;K.buf.clear()}else K.off=o>K.off?mix(K.off,o,.5):K.off-.00012}
  if(d.t==='e')for(const e of d.l)apply(e);
  else if(d.t==='s'){for(let i=0;i<d.p.length;i+=3){const id=d.p[i];let b=K.buf.get(id);if(!b)K.buf.set(id,b=[]);b.push([d.T,d.p[i+1]/100,d.p[i+2]/100]);if(b.length>14)b.shift()}
    if(d.T>K.lt+.05){W.ph=d.ph;W.pt=d.pt;W.srv=d.srv;if(d.b){if(!W.b||W.b.id!==d.b[0])W.b=mkB(d.b)}else W.b=null;[W.lt,W.lp,W.tc,W.tgt]=d.st;if(d.sc[0]!==W.sc[0]||d.sc[1]!==W.sc[1]){W.sc=d.sc;score()}}}
}
const mkB=a=>{const b={id:a[0],x:a[1],y:a[2],z:a[3],vx:a[4],vy:a[5],vz:a[6],t0:a[7]};b.land=fallT(b,VB.RAD);return b};

/* ---------- 경기 사건을 화면에 (방장·참가자 공통) ---------- */
const WHY={spike:'스파이크 득점',block:'블로킹 득점',ace:'서브 에이스',out:'아웃',net:'네트에 걸림',miss:'리시브 실패',drop:'빈 곳에 뚝'};
function apply(e){
  if(e.T!=null)K.lt=e.T;const nm=e.id!=null&&meta(e.id)?meta(e.id)[1]:'';
  if(e.k==='hit'){W.b=mkB(e.b);W.ph='rally';W.hot=e.a==='spike'&&e.q===2;W.tc=e.tc;W.tgt=e.tg;if(e.id!=null){const m=meta(e.id);W.lt=m?m[3]:W.lt;W.lp=e.a==='block'||e.a==='touch'?null:e.id;if(e.a==='block'||e.a==='touch')W.tc=0}Snd.hit(e.a,e.q);ST.event(e,W.b);score();if(e.id===G.me&&navigator.vibrate)try{navigator.vibrate(e.q===2?35:14)}catch(x){}}
  else if(e.k==='act'){let p=W.pl.get(e.id);if(!p)W.pl.set(e.id,p={x:e.a[4],z:e.a[5]});p.act=e.a;p.fx=p.x;p.fz=p.z;ST.event(e)}
  else if(e.k==='land'){ST.event(e);Snd.land(W.hot);ST.hot=W.hot}
  else if(e.k==='serve'){W.ph='serve';W.srv=e.id;W.pt=e.T;W.b=null;W.hot=false;W.tc=0;W.lt=-1;score();Snd.whistle();if(e.id===G.me){msg('내 서브!','버튼을 눌러 때려요');}else if(first)msg('경기 시작',nm+' 서브');first=false}
  else if(e.k==='point'){W.ph='point';W.pt=e.T;W.win=e.w;W.sc=e.sc;W.b=null;W.hot=false;score(e.w);const w=G.me==null?null:e.w===G.my,t=G.me==null?(e.w?'블루 득점':'레드 득점'):w?'우리 득점!':'아깝다';msg(t,(e.id!=null&&meta(e.id)&&(e.why==='spike'||e.why==='block'||e.why==='ace')?nm+' ':'')+(WHY[e.why]||''),e.w);if(e.last)Snd.whistle(3);Snd.point(w!==false);ST.confetti(e.w)}
  else if(e.k==='over'){W.ph='over';W.win=e.w;G.ov=e;over(e)}
}
function msg(a,b,t){const e=$('#msg');e.innerHTML=esc(a)+(b?`<small>${esc(b)}</small>`:'');e.style.color=t==null?'#ffcb2e':t?'#8fc0ff':'#ff9aa1';e.classList.remove('on');void e.offsetWidth;e.classList.add('on')}
function score(w){const f=G.me!=null&&G.my===1?1:0,q=[$('#sA'),$('#sB')];q[0].textContent=W.sc[f];q[1].textContent=W.sc[1-f];if(w!=null){const x=q[w===f?0:1];x.classList.remove('bump');void x.offsetWidth;x.classList.add('bump')}const m=Math.max(...W.sc);$('#sT').textContent=m===G.to-1&&W.sc[0]!==W.sc[1]?'매치포인트':G.to+'점';[$('#pA'),$('#pB')].forEach((e,i)=>{const on=W.ph==='rally'&&W.lt===(i?1-f:f);let h='';for(let k=0;k<3;k++)h+=`<u class="${on&&k<W.tc?'on':''}"></u>`;e.innerHTML=h})}
function over(e){const w=G.me==null?null:e.w===G.my;$('#oT').textContent=w==null?(e.w?'블루 팀 승리':'레드 팀 승리'):w?'이겼다!':'졌지만 잘 싸웠다';const f=G.me!=null&&G.my===1?1:0;$('#oS').textContent=W.sc[f]+' : '+W.sc[1-f];
  $('#oL').innerHTML=(e.mvp||[]).map(([id,k,b,a,d])=>{const s=meta(id);if(!s)return'';return`<li>${face(s[2],s[3])}${esc(s[1])}<span>${[k&&'스파이크 '+k,b&&'블로킹 '+b,a&&'에이스 '+a,d&&'몸 날리기 '+d].filter(Boolean).join(' · ')}</span></li>`}).join('');
  show('#oAg',G.host);show('#oLb',G.host);show('#oW',!G.host);show('#menu',false);show('#over',true);Snd.win(w!==false);for(let i=0;i<4;i++)setTimeout(()=>ST&&ST.confetti(e.w),i*500)}
$('#oAg').onclick=()=>startGame();$('#oLb').onclick=()=>toLobby();
function toLobby(){H.sim=null;W.ph='wait';for(const m of H.mem.values())m.seat=null;screen('lobby');lobby()}

/* ---------- 조작 ---------- */
let joyT=null;const joy=$('#joy');function relJoy(){joyT=null;B.classList.remove('joying');joy.style.display='none';INP.jx=INP.jy=0}
function press(){if(G.me==null||G.mode!=='play')return;INP.hold=true;Snd.init();const dir=wdir(),t=now();if(G.host){const p=H.sim.by.get(G.me);p.moved=1;p.idle=0;p.mx=dir[0];p.mz=dir[1];H.sim.press(p)}else C&&C.send({t:'b',T:+t.toFixed(3),x:+dir[0].toFixed(2),z:+dir[1].toFixed(2),g:W.ph==='serve'&&W.srv===G.me?+gauge(t).toFixed(3):undefined})}
const wdir=()=>{let jx=INP.jx||0,jy=INP.jy||0;const k=INP.k;if(k.ArrowRight||k.KeyD)jx=1;if(k.ArrowLeft||k.KeyA)jx=-1;if(k.ArrowUp||k.KeyW)jy=-1;if(k.ArrowDown||k.KeyS)jy=1;const l=Math.hypot(jx,jy);if(l<.16)return[0,0];if(l>1){jx/=l;jy/=l}const s=G.my?1:-1;return[jy*s,-jx*s]};
const gauge=t=>{const u=(Math.max(0,t-W.pt)/1.5)%2;return u<1?u:2-u};
const playing=()=>G.mode==='play'&&$('#menu').hidden&&$('#over').hidden&&$('#help').hidden;
addEventListener('touchstart',e=>{if(!playing())return;if(e.target.closest('#btnMenu'))return;if(e.cancelable)e.preventDefault();if(G.me==null)return;
  for(const t of e.changedTouches){const x=tX(t),y=tY(t);if(x<V.w*.5){if(!joyT){joyT={id:t.identifier,x,y};B.classList.add('joying');joy.style.display='block';joy.style.left=x-62+'px';joy.style.top=y-62+'px';joy.firstElementChild.style.transform=''}}else{INP.bt=t.identifier;$('#act').classList.add('dn');press()}}},{passive:false});
addEventListener('touchmove',e=>{if(!playing())return;if(e.cancelable)e.preventDefault();for(const t of e.changedTouches)if(joyT&&t.identifier===joyT.id){let dx=tX(t)-joyT.x,dy=tY(t)-joyT.y;const d=Math.hypot(dx,dy),m=44;if(d>m*1.9){joyT.x+=dx*(1-m*1.9/d);joyT.y+=dy*(1-m*1.9/d);joy.style.left=joyT.x-62+'px';joy.style.top=joyT.y-62+'px'}if(d>m){dx*=m/d;dy*=m/d}joy.firstElementChild.style.transform=`translate(${dx}px,${dy}px)`;INP.jx=dx/m;INP.jy=dy/m}},{passive:false});
const tend=e=>{for(const t of e.changedTouches){if(joyT&&t.identifier===joyT.id)relJoy();if(t.identifier===INP.bt){INP.bt=null;INP.hold=false;$('#act').classList.remove('dn')}}};addEventListener('touchend',tend);addEventListener('touchcancel',tend);
$('#act').onmousedown=()=>{if(!TOUCH||!INP.bt)press()};addEventListener('mouseup',()=>{INP.hold=false});
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;INP.k[e.code]=1;if(!playing())return;if(/^Arrow|Space/.test(e.code))e.preventDefault();if(!e.repeat&&(e.code==='Space'||e.code==='Enter'||e.code==='KeyJ'))press();if(e.code==='Escape')menu(true)});
addEventListener('keyup',e=>{delete INP.k[e.code];if(/Space|Enter|KeyJ/.test(e.code))INP.hold=false});addEventListener('blur',()=>{INP.k={};INP.hold=false});
for(const v of['gesturestart','dblclick','contextmenu'])document.addEventListener(v,e=>e.preventDefault(),{passive:false});
function menu(on){show('#menu',on);if(on){relJoy();INP.hold=false;$('#mSnd').textContent=Snd.on?'소리 끄기':'소리 켜기';$('#mEnd').textContent=G.host?'경기 끝내기':'방에서 나가기'}}
$('#btnMenu').onclick=()=>menu($('#menu').hidden);$('#mBack').onclick=()=>menu(false);$('#mSnd').onclick=()=>{Snd.init();Snd.set(!Snd.on);menu(true)};$('#mFull').onclick=()=>{document.fullscreenElement?document.exitFullscreen():full();menu(false)};$('#mHelp').onclick=()=>{menu(false);show('#help',true)};$('#hOk').onclick=()=>show('#help',false);$('#mEnd').onclick=()=>{menu(false);G.host?toLobby():quit()};

/* ---------- 매 프레임 ---------- */
const now=()=>G.host?(H.sim?H.sim.t:0):performance.now()/1000+(K.off||0);
function pump(){const s=H.sim;if(!s||!s.ev.length)return;const l=s.ev.splice(0);for(const e of l)if(e.k==='over')e.mvp=s.P.map(p=>[p.id,p.s.k,p.s.b,p.s.a,p.s.d]).sort((a,b)=>(b[1]*2+b[2]*2+b[3]*2+b[4]*.4)-(a[1]*2+a[2]*2+a[3]*2+a[4]*.4)).slice(0,3);
  if(H.net)H.net.cast({t:'e',T:+s.t.toFixed(3),l:l.map(slim)});for(const e of l)apply(e)}
const r3=v=>typeof v==='number'?Math.round(v*1000)/1000:v,slim=e=>{const o={};for(const k in e)o[k]=Array.isArray(e[k])&&k!=='mvp'?e[k].map(r3):r3(e[k]);return o};
function hostStep(dt){const s=H.sim;if(!s)return;const p=G.me!=null&&s.by.get(G.me);if(p){const d=wdir();if(d[0]||d[1]||INP.hold)p.moved=1;if(p.idle<7||p.moved){p.mx=d[0];p.mz=d[1];p.hold=INP.hold}}
  H.acc=Math.min(H.acc+dt,1.2);while(H.acc>=1/60){H.acc-=1/60;s.step(1/60)}pump();
  const n=performance.now();if(H.net){H.net.sweep();if(n-H.ls>50&&G.mode==='play'&&H.sim){H.ls=n;const a=[];for(const q of s.P)a.push(q.id,Math.round(q.x*100),Math.round(q.z*100));H.net.cast({t:'s',T:+s.t.toFixed(3),ph:s.ph,pt:r3(s.pt),srv:s.srv,b:s.b?s.ball().map(r3):0,st:[s.lt,s.lp,s.tc,s.tgt],sc:s.sc,p:a},true)}if(n-H.lr>3000){H.lr=n;H.net.cast(roster())}}
  for(const q of s.P){let w=W.pl.get(q.id);if(!w)W.pl.set(q.id,w={});w.x=q.x;w.z=q.z;if(w.act&&s.t>=w.act[3])w.act=null}
  if(W.pl.size>s.P.length)for(const id of W.pl.keys())if(!s.by.has(id))W.pl.delete(id)}
function cliStep(dt){const t=now(),rt=t-.11;
  for(const[id,b]of K.buf){let p=W.pl.get(id);if(!p)W.pl.set(id,p={x:b[0][1],z:b[0][2]});let x,z;const a=p.act;if(a&&t>=a[3]){p.act=null}
    if(p.act){const u=clamp((t-a[1])/Math.max(.02,a[2]-a[1]),0,1),e=a[0]==='dive'?u:u*(2-u);x=mix(a[4],a[6],e);z=mix(a[5],a[7],e)}
    else{let i=b.length-1;while(i>0&&b[i-1][0]>rt)i--;const q=b[Math.max(0,i-1)],r=b[i],u=r[0]>q[0]?clamp((rt-q[0])/(r[0]-q[0]),0,1.4):1;x=mix(q[1],r[1],u);z=mix(q[2],r[2],u)}
    if(id===G.me&&!p.act&&W.ph!=='over'&&!(W.ph==='serve'&&W.srv===id)&&!(W.ph==='point'&&t-W.pt>.8)){const d=wdir();if(p.wasA){L.x=p.x;L.z=p.z;L.vx=L.vz=0;p.wasA=0}stepMove(Object.assign(L,{team:G.my}),d[0],d[1],dt,ST.HL,ST.HW);if(!d[0]&&!d[1]){const k=1-Math.exp(-dt*2.5);if(Math.hypot(x-L.x,z-L.z)>.25){L.x=mix(L.x,x,k);L.z=mix(L.z,z,k)}}else if(Math.hypot(x-L.x,z-L.z)>4){L.x=x;L.z=z}p.x=L.x;p.z=L.z;continue}
    if(id===G.me)p.wasA=1;const D=Math.hypot(x-p.x,z-p.z),k=D>5?1:1-Math.exp(-dt*(p.act?26:20));p.x=mix(p.x,x,k);p.z=mix(p.z,z,k)}
  const n=performance.now(),d=wdir(),ch=d[0]||d[1]||INP.hold||K.sent;if(G.me!=null&&n-(K.up||0)>(C&&C.path==='rtc'?45:80)&&(ch||n-(K.up||0)>400)){K.up=n;K.sent=d[0]||d[1]||INP.hold;C&&C.send({t:'u',p:[Math.round(L.x*100),Math.round(L.z*100),Math.round(d[0]*100),Math.round(d[1]*100),INP.hold?1:0]})}}
/* 버튼 글자와 내 차례 표시 */
const LAB={serve:'서브',recv:'받기',set:'올리기',spike:'때리기',over:'넘기기',block:'막기',jump:'점프',wait:'준비'};
function assist(t){
  const me=G.me!=null&&W.pl.get(G.me);W.turn=false;if(!me)return;const p={id:G.me,team:G.my,x:me.x,z:me.z},k=intent(W,p,t),b=W.b;let nowq=false;
  if(b&&(k==='recv'||k==='set'||k==='spike'||k==='over')){const h=k==='recv'?VB.HR:k==='spike'?VB.HS:VB.HT;let ct=fallT(b,h);if(!ct||ct<t+.03)ct=fallT(b,VB.HR)||b.land;const q=at(b,ct),dm=Math.hypot(q.x-p.x,q.z-p.z);let best=true;for(const s of G.seats)if(s[3]===G.my&&s[0]!==G.me&&!(W.lt===G.my&&W.lp===s[0]&&W.n>1)){const o=W.pl.get(s[0]);if(o&&Math.hypot(q.x-o.x,q.z-o.z)<dm-(s[4]?2.2:0)){best=false;break}}
    W.turn=W.tgt===G.me&&W.lt===G.my||best;const ld=ct-t;nowq=dm<(k==='spike'?2.4:2.9)&&ld>.05&&ld<=.34}
  else if(k==='block'){const e=G.seats.find(s=>{const o=s[3]!==G.my&&W.pl.get(s[0]);return o&&o.act&&o.act[0]==='spike'&&t<o.act[2]&&o.act[2]-t<.3&&Math.abs(o.act[7]-p.z)<1.6});nowq=!!e}
  else if(k==='serve'){const g=gauge(t);nowq=g>=.55&&g<=.68;W.turn=true}
  const a=$('#act'),s=LAB[k]+(W.turn?1:0)+(nowq?1:0);if(s!==a._s){a._s=s;$('#actT').textContent=LAB[k];a.classList.toggle('turn',W.turn);a.classList.toggle('now',nowq)}
  const sv=k==='serve'&&!me.act;show('#gauge',sv);if(sv)$('#tip').hidden=true;if(sv)$('#gN').style.left=gauge(t)*100+'%';
}
let lt0=0;function frame(ts){raf=requestAnimationFrame(frame);const ms=ts-lt0;lt0=ts;tick(clamp(ms/1000,0,.1),ms)}
function tick(dt,ms){
  if(G.mode==='play'){if(G.host)hostStep(document.hidden?0:Math.min(dt,.1));else cliStep(dt);W.t=now();if(G.host&&H.sim&&W.ph==='serve')W.pt=H.sim.pt;assist(W.t);if(!$('#tip').hidden&&performance.now()>tipT)show('#tip',false)}
  else{demo(dt)}
  ST.update(dt,W);ST.render();if(ms)ST.adapt(ms);
}
/* 첫 화면과 대기실 뒤에서 봇들이 시범 경기 */
let D=null;function demo(dt){if(!D||D.ph==='over'){D=new Sim({n:3,to:9,lv:3});const l=[];for(const t of[0,1])for(let i=0;i<3;i++){D.add(t*20+i,t,true);l.push({id:t*20+i,name:'',a:(i*3+t*5+an)%10,team:t,bot:true})}D.start();D.l=l;D.k=null}
  if(ST.key!==D.k){ST.setPlayers(D.l,null);D.k=ST.key;W.pl.clear();ST.buildCourt(...court(3))}
  D.acc=(D.acc||0)+dt;while(D.acc>=1/60){D.acc-=1/60;D.step(1/60)}for(const e of D.ev.splice(0)){if(e.k==='hit'){W.hot=e.a==='spike'&&e.q===2;W.b=mkB(e.b);if(e.a!=='spike')ST.event({k:'hit',a:e.a,q:1},W.b)}else if(e.k==='act'){const p=W.pl.get(e.id)||{};p.act=e.a;W.pl.set(e.id,p)}else if(e.k==='land')ST.event(e);else if(e.k==='point'){W.b=null;W.win=e.w}}
  for(const p of D.P){const w=W.pl.get(p.id)||{};w.x=p.x;w.z=p.z;W.pl.set(p.id,w)}W.t=D.t;W.ph=D.ph;W.pt=D.pt;W.srv=D.srv;W.b=D.b?W.b:null;W.turn=false}
// 방장 화면이 잠깐 가려져도 경기는 계속
setInterval(()=>{if(document.hidden&&G.host&&H.sim&&H.net){const n=performance.now();hostStep(clamp((n-(H.bg||n))/1000,0,1.2));H.bg=n}else H.bg=performance.now()},200);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){lt0=performance.now();if(G.mode==='play')awake();if(Snd.ctx)Snd.ctx.resume()}});

(async()=>{try{if(document.fonts)Promise.race([document.fonts.load('40px "Black Han Sans"','불꽃'),new Promise(r=>setTimeout(r,2500))]).catch(()=>{});ST=Qy.has('nogl')?new Proxy({},{get:(o,k)=>k in o?o[k]:k==='then'?undefined:()=>Promise.resolve(),set:(o,k,v)=>(o[k]=v,true)}):new VStage($('#cv'),TOUCH);await ST.load(k=>$('#loadBar').style.width=k*100+'%')}catch(e){console.error(e);$('#load b').textContent='화면을 불러오지 못했어요. 새로고침해 주세요';return}
  layout();window.VBG={G,W,H,INP,L,tick,press,startGame,openRoom,get ST(){return ST},get C(){return C},K,stop(){cancelAnimationFrame(raf);raf=-1}};show('#home',true);$('#load').classList.add('go');if(!Qy.has('still'))raf=requestAnimationFrame(frame)})();
})();
