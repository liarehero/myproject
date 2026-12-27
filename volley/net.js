/* 접속: 직접 연결(WebRTC)을 먼저 쓰고, 막히면 공개 중계 서버로. 중계 서버는 두 곳을 준비해 둠 */
(function(){
'use strict';
const PREFIX='anivolley26-',NS='anivolley26r/',Qy=new URLSearchParams(location.search);
const RELAYS=window.VB_RELAYS||[{url:'wss://public.cloud.shiftr.io',username:'public',password:'public'},{url:'wss://broker.emqx.io:8084/mqtt'}];
const IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1,FORCE=Qy.has('relay');
const PO={debug:0,config:{iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']},{urls:'stun:stun.cloudflare.com:3478'},{urls:['turn:openrelay.metered.ca:80','turn:openrelay.metered.ca:443','turn:openrelay.metered.ca:443?transport=tcp'],username:'openrelayproject',credential:'openrelayproject'},{urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478'],username:'peerjs',credential:'peerjsp'}]}};
const rid=n=>Math.random().toString(36).slice(2,2+n);
const relay=(r,id,on)=>{if(!window.mqtt)return null;try{const c=mqtt.connect(r.url,{username:r.username,password:r.password,clientId:id,clean:true,keepalive:20,reconnectPeriod:2500,connectTimeout:8000});c.on('connect',()=>on(c));c.on('error',()=>{});return c}catch(e){return null}};

/* 방장: onMsg(ch,data), onClose(ch) */
class Host{
  constructor(cb){this.cb=cb;this.ch=new Map();this.rl=[];this.n=0;this.open()}
  open(){const code=this.code=String(1000+Math.floor(Math.random()*9000));let up=false;const ready=()=>{if(up)return;up=true;this.ready=true;this.relays(code);this.cb.ready(code)};
    let peer=null;if(window.Peer)try{peer=new Peer(PREFIX+code,PO)}catch(e){}
    if(peer){this.peer=peer;peer.on('open',()=>{this.rtc=true;ready();this.cb.state()});peer.on('error',e=>{if(e.type==='unavailable-id'&&!up){peer.destroy();this.open();return}ready()});peer.on('disconnected',()=>{setTimeout(()=>{try{if(!peer.destroyed)peer.reconnect()}catch(e){}},1500)});
      peer.on('connection',cn=>{const key='p'+rid(8);cn.on('data',d=>{let c=this.ch.get(key);if(!c){c={key,rtc:true,send:o=>{if(cn.open)try{cn.send(o)}catch(e){}},close:()=>cn.close()};this.ch.set(key,c)}c.last=Date.now();this.cb.msg(c,d)});cn.on('close',()=>{const c=this.ch.get(key);if(c){this.ch.delete(key);this.cb.close(c)}});cn.on('error',()=>{})})}
    setTimeout(ready,peer?6000:0)}
  relays(code){const base=NS+code+'/';RELAYS.forEach((r,i)=>{const c=relay(r,'h'+code+rid(6),c=>{c.subscribe(base+'u/+',{qos:0});this.cb.state()});if(!c)return;this.rl.push(c);c.on('close',()=>this.cb.state());
      c.on('message',(tp,buf)=>{let d;try{d=JSON.parse(buf.toString())}catch(e){return}const id=tp.slice(base.length+2);if(!/^c[a-z0-9]{4,14}$/.test(id))return;const key='r'+i+id;let q=this.ch.get(key);if(!q){if(this.ch.size>60)return;q={key,rl:c,send:o=>{if(c.connected)c.publish(base+'d/'+id,JSON.stringify(o),{qos:0})},close(){}};this.ch.set(key,q)}q.last=Date.now();this.cb.msg(q,d)})});this.base=base}
  get relayOn(){return this.rl.some(c=>c.connected)}
  /* 모두에게. 중계는 한 번만 보내면 여러 명이 같이 받음 */
  cast(o,snap){const rs=new Set();for(const c of this.ch.values()){if(!c.on)continue;if(c.rl)rs.add(c.rl);else c.send(o)}if(snap&&(this.n=(this.n+1)%2))return;if(rs.size){const s=JSON.stringify(o);for(const c of rs)if(c.connected)c.publish(this.base+'b',s,{qos:0})}}
  sweep(){const n=Date.now();for(const[k,c]of this.ch)if(n-c.last>(c.rl?9000:15000)){this.ch.delete(k);c.close();this.cb.close(c)}}
}
/* 참가자: cb.join() → 인사말, cb.msg(d), cb.state(글) */
class Client{
  constructor(code,cb){this.code=code;this.cb=cb;this.gen=0;this.cid='c'+rid(9);this.last=Date.now();this.connect();this.tm=setInterval(()=>{const n=Date.now();if(this.path&&n-this.last>6000||!this.path&&n-this.t0>15000)this.re();else if(this.path&&n-(this.sent||0)>2500)this.send({t:'ka'})},1000)}
  connect(){const g=++this.gen,re=g>1;this.path=null;this.t0=Date.now();this.pend=[];
    if(window.Peer&&!FORCE)try{const p=this.peer=new Peer(PO);p.on('open',()=>{if(g!==this.gen)return;const c=p.connect(PREFIX+this.code,{reliable:true,serialization:'json'});c.on('open',()=>{if(g===this.gen)c.send(this.cb.join())});c.on('data',d=>{if(g===this.gen)this.recv('rtc',c,d)});c.on('close',()=>{if(g===this.gen&&this.path==='rtc')this.re()})});p.on('error',e=>{if(e.type==='peer-unavailable'&&!this.path)this.cb.state('방을 찾는 중이에요. 코드를 확인해 주세요')})}catch(e){}
    RELAYS.forEach((r,i)=>setTimeout(()=>{if(g!==this.gen||this.path)return;const base=NS+this.code+'/',id=this.cid;const c=relay(r,id+g+i,c=>{if(g!==this.gen||this.path&&this.path!==c)return;c.subscribe([base+'d/'+id,base+'b'],{qos:0},()=>c.publish(base+'u/'+id,JSON.stringify(this.cb.join())))});if(!c)return;this.pend.push(c);c.on('message',(tp,buf)=>{if(g!==this.gen)return;let d;try{d=JSON.parse(buf.toString())}catch(e){return}this.recv(c,c,d)})},(IOS||FORCE||re||!window.Peer?0:4500)+i*3500))}
  recv(path,c,d){if(!d||typeof d!=='object')return;if(d.t==='w'&&!this.path){this.path=path;this.c=c;for(const q of this.pend)if(q!==path)try{q.end(true)}catch(e){}if(path!=='rtc'&&this.peer)try{this.peer.destroy()}catch(e){}}if(path!==this.path)return;this.last=Date.now();this.cb.msg(d)}
  send(o){if(!this.path)return;this.sent=Date.now();if(this.path==='rtc'){if(this.c.open)try{this.c.send(o)}catch(e){}}else if(this.c.connected)this.c.publish(NS+this.code+'/u/'+this.cid,JSON.stringify(o),{qos:0})}
  drop(){for(const q of this.pend||[])try{q.end(true)}catch(e){}try{this.peer&&this.peer.destroy()}catch(e){}this.peer=null}
  re(){if(Date.now()-this.t0<3500)return;this.gen++;this.drop();this.cb.state('다시 연결하는 중');this.connect()}
  close(){this.send({t:'bye'});clearInterval(this.tm);this.gen++;setTimeout(()=>this.drop(),200)}
}
window.VNet={Host,Client,IOS};
})();
