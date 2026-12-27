/* 애니멀 비치발리볼 — 경기 규칙과 공 궤적, 봇 (화면과 무관, 방장 기기에서만 돌아감) */
(function(root){
'use strict';
const GR=13,RAD=.34,RUN=6.8,NET=2.45,HS=3.3,HT=2.3,HR=1.0;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,k)=>a+(b-a)*k,hyp=Math.hypot;
const court=n=>n<=2?[8,5]:n<=4?[9.5,6.2]:n<=6?[11,7.4]:[12.5,8.6];
/* 대형: [앞뒤 0(네트)~1(끝), 좌우 -1~1] */
const FORM={1:[[.55,0]],2:[[.5,-.5],[.5,.5]],3:[[.24,0],[.7,-.52],[.7,.52]],4:[[.22,-.4],[.22,.42],[.72,-.5],[.72,.5]],5:[[.2,-.55],[.2,.55],[.5,0],[.8,-.55],[.8,.55]],
 6:[[.2,-.62],[.2,0],[.2,.62],[.72,-.62],[.8,0],[.72,.62]],7:[[.18,-.62],[.18,0],[.18,.62],[.5,-.35],[.5,.35],[.82,-.55],[.82,.55]],8:[[.18,-.62],[.18,0],[.18,.62],[.5,-.4],[.5,.4],[.82,-.66],[.86,0],[.82,.66]],9:[[.18,-.66],[.18,0],[.18,.66],[.5,-.66],[.5,0],[.5,.66],[.84,-.66],[.84,0],[.84,.66]]};
const LV={1:{rt:.46,err:1.5,perf:.08,miss:.13,blk:.14,run:.84},2:{rt:.36,err:1.15,perf:.22,miss:.08,blk:.27,run:.93},3:{rt:.26,err:.85,perf:.42,miss:.04,blk:.4,run:1}};
/* 공: 던져진 순간의 위치·속도·시각만으로 언제든 위치를 계산 */
const at=(b,t)=>{const u=t-b.t0;return{x:b.x+b.vx*u,y:b.y+b.vy*u-.5*GR*u*u,z:b.z+b.vz*u}};
const fallT=(b,h)=>{const d=b.vy*b.vy+2*GR*(b.y-h);return d<0?null:b.t0+(b.vy+Math.sqrt(d))/GR}; // 내려오면서 높이 h를 지나는 시각
const aim=(x,y,z,tx,ty,tz,T)=>({x,y,z,vx:(tx-x)/T,vy:(ty-y+.5*GR*T*T)/T,vz:(tz-z)/T});
const crossT=b=>{if(Math.abs(b.vx)<1e-6)return null;const u=-b.x/b.vx;return u>1e-4?b.t0+u:null};
const side=p=>p.team?1:-1;
function stepMove(p,mx,mz,dt,HL,HW,k=1){
  const l=hyp(mx,mz);if(l>1){mx/=l;mz/=l}const a=1-Math.exp(-dt*14);p.vx=mix(p.vx||0,mx*RUN*k,a);p.vz=mix(p.vz||0,mz*RUN*k,a);
  p.x+=p.vx*dt;p.z+=p.vz*dt;const s=p.team?1:-1;p.x=s*clamp(p.x*s,.62,HL+4.6);p.z=clamp(p.z,-HW-4,HW+4);
}
/* 지금 버튼을 누르면 무슨 동작이 될지 — 화면의 버튼 글자도 이걸 씀 */
function intent(S,p,t){
  if(S.ph==='serve')return S.srv===p.id?'serve':'jump';
  if(S.ph!=='rally'||!S.b)return'jump';
  const b=S.b,s=side(p),land=at(b,fallT(b,RAD)||b.t0),mine=S.lt===p.team,tc=S.lt===p.team?S.tc:0,x=at(b,t).x;
  const coming=land.x*s>-.3;
  if(mine&&(tc>=3||(S.n>1&&S.lp===p.id)))return'wait';
  if(!mine&&!coming)return p.x*s<3?'block':'wait';
  if(mine&&!coming&&x*s<0)return'wait';
  const ts=fallT(b,HS);let sp=null;
  if(ts&&ts>t-.25&&(tc===2||tc===0||S.n===1&&tc>=2)){const q=at(b,ts);if(q.x*s>.25&&q.x*s<(tc?5:2.6)&&hyp(q.x-p.x,q.z-p.z)<2.6+Math.max(0,ts-t)*RUN)sp=ts}
  if(sp)return'spike';
  return tc===0?'recv':tc===1?'set':'over';
}
class Sim{
  constructor(o){this.n=o.n;this.to=o.to||11;this.lv=o.lv||2;[this.HL,this.HW]=court(this.n);this.t=0;this.P=[];this.by=new Map();this.sc=[0,0];this.ev=[];this.ph='wait';this.b=null;this.bid=0;this.sv=[0,0];this.st=Math.random()<.5?0:1;this.rand=o.rand||Math.random;this.stat={r:0,h:0}}
  add(id,team,bot,o={}){const p=Object.assign({id,team,bot,x:0,z:0,vx:0,vz:0,mx:0,mz:0,act:null,q:null,hold:false,busy:0,slot:0,idle:0,s:{k:0,b:0,a:0,d:0}},o);this.P.push(p);this.by.set(id,p);return p}
  team(k){return this.P.filter(p=>p.team===k)}
  home(p){const f=FORM[this.n][p.slot%this.n]||[.5,0];return{x:side(p)*f[0]*this.HL,z:f[1]*this.HW*(p.team?-1:1)}}
  start(){for(const k of[0,1])this.team(k).forEach((p,i)=>{p.slot=i;const h=this.home(p);p.x=h.x;p.z=h.z});this.toServe()}
  emit(e){e.T=this.t;this.ev.push(e)}
  toServe(){
    this.ph='serve';this.b=null;this.lt=-1;this.lp=null;this.tc=0;this.pt=this.t;const tm=this.team(this.st);if(!tm.length)return;
    const p=tm.reduce((a,q)=>q.slot===this.sIdx()?q:a,tm[0]);this.srv=p.id;p.act=null;p.q=null;p.busy=0;p.x=side(p)*(this.HL+.9);p.z=this.home(p).z*.6;p.vx=p.vz=0;
    this.botServe=this.t+1.0+this.rand()*.8;this.emit({k:'serve',id:p.id});
  }
  sIdx(){return this.n-1} // 뒷줄 끝자리 선수가 서브
  rotate(k){for(const p of this.team(k))p.slot=(p.slot+1)%this.n}
  gauge(t=this.t){const u=((t-this.pt)/1.5)%2;return u<1?u:2-u}
  launch(q,who,k,ql,tgt){
    const b=Object.assign(q,{t0:this.t,id:++this.bid});b.land=fallT(b,RAD);b.net=null;const tn=crossT(b);
    if(tn&&tn<b.land){const y=at(b,tn).y;if(y<NET+RAD*.55)b.net=tn;b.cr=tn;b.cy=y;b.cz=at(b,tn).z}
    this.b=b;this.tgt=tgt==null?null:tgt;this.hot=k==='spike'&&ql===2;this.plan={};this.kind=k;
    if(who){if(who.team!==this.lt){this.lt=who.team;this.tc=0}this.tc++;this.lp=who.id;this.stat.h++;this.tr++}
    this.emit({k:'hit',a:k,id:who?who.id:null,q:ql,tc:this.tc,b:this.ball(),tg:this.tgt});
  }
  ball(){const b=this.b;return b&&[b.id,b.x,b.y,b.z,b.vx,b.vy,b.vz,b.t0]}
  /* 버튼 */
  press(p,o={}){if(this.ph==='serve'&&this.srv===p.id){if(!p.act&&this.t>this.pt+.25)this.serve(p,o.g!=null?clamp(o.g,0,1):this.gauge());return}
    if(this.t<p.busy)return;p.q={t:this.t-(o.lag||0),n:1}}
  release(p){p.hold=false}
  serve(p,g){const ql=g>=.55&&g<=.68?2:g>=.3&&g<=.8?1:0;p.act={k:'serve',t0:this.t,tc:this.t+.42,te:this.t+.85,x:p.x-side(p)*.5,z:p.z,x0:p.x,z0:p.z,g,q:ql,bid:0};p.busy=p.act.te;this.emit({k:'act',id:p.id,a:this.pack(p.act)})}
  pack(a){return[a.k,a.t0,a.tc,a.te,a.x0,a.z0,a.x,a.z]}
  commit(p,k,tc,x,z,ql,te){const a=p.act={k,t0:this.t,tc,te:tc+te,x0:p.x,z0:p.z,x,z,q:ql,bid:this.b.id,mx:p.mx,mz:p.mz};p.busy=a.te;p.q=null;p.vx=p.vz=0;this.emit({k:'act',id:p.id,a:this.pack(a)})}
  /* 눌러 둔 버튼을 실제 동작으로 */
  resolve(p){
    const t=this.t,s=side(p);if(t<p.busy||this.ph==='serve'&&this.srv===p.id)return;const early=t-p.q.t,held=p.hold&&early>.5;
    const drop=k=>{p.q=null;p.act={k,t0:t,tc:t+.28,te:t+.62,x0:p.x,z0:p.z,x:p.x,z:p.z,q:0,bid:-1};p.busy=t+.62;this.emit({k:'act',id:p.id,a:this.pack(p.act)})};
    if(this.ph!=='rally'||!this.b){drop('jump');return}
    const b=this.b,k=intent(this,p,t);
    if(k==='block'){const z=clamp(p.z+p.mz*.5,-this.HW,this.HW),oz=this.P.find(q=>q.team!==p.team&&q.act&&q.act.k==='spike'&&t<q.act.te),z1=oz?clamp(oz.act.z,z-1.1,z+1.1):z;p.q=null;p.act={k:'block',t0:t,tc:t+.26,te:t+.72,x0:p.x,z0:p.z,x:s*.72,z:z1,q:0,bid:-1};p.busy=p.act.te;this.emit({k:'act',id:p.id,a:this.pack(p.act)});return}
    if(k==='wait'){if(early>.45)p.q=null;return}
    const try1=(h,kind,R,D,te)=>{ // R: 제자리에서 닿는 거리, D: 몸을 날려 닿는 거리
      let tc=fallT(b,h);if(b.net&&tc>b.net)return false;if(tc==null)tc=b.t0+Math.max(0,b.vy/GR);const tc0=tc;if(tc<t+.05){const y=at(b,t+.06).y;if(kind==='spike'?y<2.1||tc0-p.q.t<.02:y<.42)return false;tc=t+.06}
      const lead=tc-t;if(lead>(kind==='spike'?.52:.42))return false;const q=at(b,tc);if(q.x*s<.12)return false;const d=hyp(q.x-p.x,q.z-p.z);
      if(d>D||d>R&&d>lead*13+.4)return false;
      const lp=tc0-p.q.t,late=lp<.07,dive=d>R;let ql=held?0:lp<=.33&&!late?2:lp<=.6?1:0;if(dive)ql=Math.min(ql,1);
      const ux=d>.01?(p.x-q.x)/d:-s,uz=d>.01?(p.z-q.z)/d:0,off=dive?1.0:kind==="spike"?.4:.55;let x=q.x+(dive?ux:s)*off,z=q.z+(dive?uz:0)*off;x=s*Math.max(.5,x*s);
      this.commit(p,dive&&kind!=='spike'?'dive':kind,tc,x,z,ql,dive&&kind!=='spike'?.7:te);p.act.as=kind;return true};
    if(k==='spike'){if(try1(HS,'spike',1.9,2.7,.42))return}
    else if(k==='set'||k==='over'){if(try1(HT,k,1.35,1.9,.28)||try1(HR,k,1.35,3.5,.3))return}
    else if(try1(HR,'recv',1.35,3.2,.3))return;
    if(k==='spike'&&(fallT(b,HS)||0)<t+.05&&at(b,t).y<2.2&&try1(HR,this.lt===p.team&&this.tc===2?'over':'recv',1.35,3.5,.3))return;
    if(p.hold){if(early>.5)p.q.t=Math.min(p.q.t,t-.6)}else if(early>.45)drop(b.land-t<.25&&at(b,b.land).x*s>0?'flop':'jump');
  }
  err(q,a,b2,c){const e=[c,b2,a][q];return(this.rand()+this.rand()-1)*e}
  contact(p){
    const a=p.act;a.done=1;const s=side(p),t=this.t,HL=this.HL,HW=this.HW,R=this.rand;
    if(a.k==='serve'){const g=a.g,x=p.x-s*.2,y=2.9,z=p.z;let tx=-s*HL*(.1+g*1.1),tz=clamp(p.mz*HW*.8+this.err(a.q,.8,1.6,2.4),-HW+.5,HW-.5),T=a.q===2?.98:1.3;let b=aim(x,y,z,tx,RAD,tz,T);
      if(g>=.12)for(let i=0;i<20;i++){const u=crossT(Object.assign(b,{t0:0}));if(!u||at(b,u).y>NET+RAD+.12)break;T+=.06;b=aim(x,y,z,tx,RAD,tz,T)}else b=aim(x,2.4,z,-s*2,RAD,tz,.75);
      this.ph='rally';this.tr=0;this.lt=-1;this.launch(b,p,'serve',a.q);return}
    if(this.ph!=='rally'||!this.b||a.bid!==this.b.id)return; // 다른 선수가 먼저 건드림
    const b=this.b,q=at(b,t),k=a.as||a.k,sp=hyp(b.vx,b.vz),hard=clamp((sp-9)/14,0,1),mates=this.team(p.team).filter(m=>m!==p);
    if(k==='spike'){
      let dx=a.mx*-s,dz=a.mz;dx=mix(dx,p.mx*-s,.5);dz=mix(dz,p.mz,.5);if(a.ax!=null){dx=a.ax;dz=a.az}
      const any=hyp(dx,dz)>.25,dep=any?clamp(.62+dx*.3,.28,.92):.55+R()*.33,wz=any?clamp(dz*1.05,-1,1)*.86:(R()*2-1)*.7;
      const slip=p.bot&&R()<LV[this.lv].miss,tx=-s*(HL*(slip?1.12:dep)+this.err(a.q,.5,.9,1.4)),tz=wz*HW+this.err(a.q,.5,.9,1.4);let T=[.86,.64,.47][a.q]*(1-.2*clamp((this.tr-6)/24,0,1))*mix(.88,1.08,clamp(hyp(tx-q.x,tz-q.z)/16,0,1)),nb;
      for(let i=0;i<24;i++){nb=aim(q.x,q.y,q.z,tx,RAD,tz,T);const u=crossT(Object.assign(nb,{t0:0}));if(!u||at(nb,u).y>NET+RAD+.06)break;T+=.04}
      this.launch(nb,p,'spike',a.q);return}
    if(k==='recv'||k==='set'&&!mates.length){
      const heat=clamp((this.tr-9)/26,0,1),hd=this.kind==='serve'?hard*.45:hard;if(k==='recv'&&R()<hd*([.42,.24,.05][a.q]+(a.k==='dive'?.2:0))+heat*.22*(this.kind==='spike'?1:0)){const an=R()*6.283,r=4.5+R()*4.5;this.launch(aim(q.x,q.y,q.z,s*Math.max(.8,q.x*s+Math.cos(an)*r),HR,q.z+Math.sin(an)*r,1.15+R()*.35),p,'shank',0);return}
      const E=(1+hard*.9)*(a.k==='dive'?1.35:1),x=s*(k==='set'?1.7:2.3)+this.err(a.q,.4,1.1,2.2)*E,z=clamp((k==='set'?q.z:q.z*.35)+this.err(a.q,.5,1.4,2.8)*E,-HW-2,HW+2),hh=k==='set'?HS:HT;
      const tx=s*Math.max(a.q?.75:-1,x*s),T=1.28+hyp(tx-q.x,z-q.z)*.03;if(a.k==='dive')p.s.d++;
      let tg=p.id;if(mates.length)tg=mates.reduce((m,o)=>hyp(o.x-tx,o.z-z)<hyp(m.x-tx,m.z-z)?o:m,mates[0]).id;
      this.launch(aim(q.x,q.y,q.z,tx,hh,z,T),p,k,a.q,tg);return}
    if(k==='set'){
      let best=null,bs=1e9;for(const m of mates){if(!m.bot&&m.idle>=7)continue;const tz=clamp(m.z,-HW+1,HW-1);let c=hyp(m.x-s*2.4,(m.z-tz)*1)+(m.bot?1.5:0)+R()*1.6-Math.min(2,Math.abs(m.z-q.z)*.2);if(Math.abs(p.mz)>.35)c-=(m.z-q.z)*Math.sign(p.mz)*1.5;if(c<bs){bs=c;best=m}}best=best||mates[0];
      const z=clamp(mix(best.z,q.z,.12),-HW+1,HW-1)+this.err(a.q,.25,.7,1.5),x=s*(1.75+Math.abs(this.err(a.q,.2,.5,1))),d=hyp(best.x-x,best.z-z);
      this.launch(aim(q.x,q.y,q.z,x,HS,z,clamp(1.12+d*.05+hyp(x-q.x,z-q.z)*.02,1.15,1.6)),p,'set',a.q,best.id);return}
    // 넘기기
    const tx=-s*HL*clamp(.66+a.mx*-s*.25,.3,.9)+this.err(a.q,.8,1.6,2.4),tz=clamp(a.mz*HW*.75+(R()-.5)*HW*.7,-HW+.6,HW-.6);let T=1.35,nb;for(let i=0;i<20;i++){nb=aim(q.x,q.y,q.z,tx,RAD,tz,T);const u=crossT(Object.assign(nb,{t0:0}));if(!u||at(nb,u).y>NET+RAD+.3)break;T+=.06}
    this.launch(nb,p,'over',a.q);
  }
  cross(){ // 네트를 넘는 순간: 걸림 또는 블로킹
    const b=this.b,tn=b.cr;b.cr=null;const q=at(b,tn);
    if(b.net){b.net=null;const nb={x:Math.sign(b.x||-1)*.3,y:Math.max(.5,q.y),z:q.z,vx:Math.sign(b.x||-1)*(.5+Math.abs(b.vx)*.07),vy:clamp(b.vy*.1,-1,1),vz:b.vz*.2};const lp=this.lp,lt=this.lt,tc=this.tc;this.launch(nb,null,'net',0);this.lp=lp;this.lt=lt;this.tc=tc;return}
    if(this.kind!=='spike')return;const def=1-this.lt,s=def?1:-1;
    for(const p of this.P)if(p.team===def&&p.act&&p.act.k==='block'){const a=p.act,u=(this.t-a.t0)/(a.te-a.t0);if(u<.12||u>.86||Math.abs(a.z-q.z)>1.0)continue;
      const good=1-Math.abs(a.z-q.z)*.55+(this.hot?-.18:0);this.lp=null;
      if(this.rand()<good*.72){const nb=aim(s*-.15,q.y,q.z,-s*(1.2+this.rand()*3.5),RAD,clamp(q.z+(this.rand()-.5)*4,-this.HW+.5,this.HW-.5),.62);p.s.bk=(p.s.bk||0)+1;this.launch(nb,p,'block',2);this.tc=0;this.lp=null;this.blk=p.id}
      else{const nb=aim(s*.2,q.y+.2,q.z,s*(3+this.rand()*4),HR,clamp(q.z+(this.rand()-.5)*5,-this.HW,this.HW),1.25);this.launch(nb,p,'touch',1);this.tc=0;this.lp=null}
      return}
  }
  point(k,why,who){this.sc[k]++;this.ph='point';this.pt=this.t;this.b=null;this.stat.r++;const p=who!=null&&this.by.get(who);let kind=why;
    if(p&&p.team===k){if(why==='spike')p.s.k++;else if(why==='block')p.s.b++;else if(why==='ace')p.s.a++}
    this.win=k;const m=Math.max(...this.sc),d=Math.abs(this.sc[0]-this.sc[1]);this.last=m>=this.to&&(d>=2||m>=this.to+4);this.emit({k:'point',w:k,why:kind,id:who!=null?who:null,sc:this.sc.slice(),last:this.last})}
  landed(){const b=this.b,q=at(b,b.land),inn=Math.abs(q.x)<=this.HL+.15&&Math.abs(q.z)<=this.HW+.15,l=this.lt,sd=q.x>0?1:0;this.emit({k:'land',x:q.x,z:q.z,in:inn});
    const w=inn?1-sd:1-l;let why='rally',who=this.lp;
    if(!inn){why='out'}else if(w===l){why=this.kind==='spike'?'spike':this.kind==='block'?'block':this.kind==='serve'?'ace':'drop';if(why==='block')who=this.blk}else{why=this.kind==='net'?'net':'miss';}
    // 상대 손을 맞고 떨어진 강스파이크도 스파이크 득점
    this.point(w,why,who)}
  human(p){return!p.bot&&p.idle<7}
  /* 봇: 누가 받을지 정하고, 맡은 봇은 공 밑으로 */
  think(dt){
    const t=this.t,b=this.b,L=LV[this.lv];
    for(const k of[0,1]){const tm=this.team(k),s=k?1:-1;let own=null,ct=null,cq=null,kind=null;
      if(this.ph==='rally'&&b&&!b.net){const land=at(b,b.land),mine=this.lt===k,tc=mine?this.tc:0;
        if(land.x*s>-.2&&!(mine&&tc>=3)){kind=tc===0?'recv':tc===1?'set':'spike';let h=kind==='recv'?HR:kind==='set'?HT:HS;ct=fallT(b,h);
          if(kind==='spike'){const q=ct&&at(b,ct);if(!q||q.x*s<.3||q.x*s>5||ct<t+.05){kind='over';ct=fallT(b,HT)||fallT(b,HR);if(ct<t+.05)ct=fallT(b,HR)}}
          if(ct==null||ct<t){const c2=fallT(b,HR);ct=c2&&c2>t?c2:Math.max(t+.02,b.land-.08)}cq=at(b,ct);
          let bs=1e9;const pl=this.plan;for(const p of tm){if(mine&&this.n>1&&this.lp===p.id)continue;if(!this.human(p)&&!p.bot&&p.idle<7)continue;const d=hyp(p.x-cq.x,p.z-cq.z);let c=Math.max(0,d-1.2)/RUN+(t<p.busy&&!(p.act&&p.act.bid===b.id)?1:0);if(this.human(p)){if(d<1.3+(ct-t)*RUN*1.05)c-=.45;if(d>4.5&&ct-t<.55)c+=1}if(p.id===this.tgt)c-=.35;if(pl.own===p.id)c-=.12;if(c<bs){bs=c;own=p}}
          pl['own']=own&&own.id;if(kind==='spike'&&ct-t>1.6)kind=kind}}
      for(const p of tm){if(this.human(p))continue;p.mx=p.mz=0;p.hold=false;if(t<p.busy)continue;let gx,gz,sp=L.run;
        if(this.ph==='serve'&&this.srv===p.id){if(t>this.botServe){const r=this.rand();p.mz=this.rand()*2-1;const g=r<L.miss*.5?.9+this.rand()*.1:r<L.miss*.5+L.perf?.56+this.rand()*.11:.34+this.rand()*.42;if(t>this.pt+.3)this.press(p,{g})}continue}
        const h=this.home(p);
        if(own===p){const pl=this.plan;if(pl.pid!==p.id){pl.pid=p.id;const pf=this.rand();pl.lead=pf<L.perf?.16+this.rand()*.12:.36+this.rand()*.12;pl.ex=(this.rand()<L.miss?(this.rand()-.5)*5:0)+(this.rand()-.5)*.7*L.err;pl.ez=(this.rand()-.5)*.9*L.err;pl.rt=b.t0+(this.kind==='spike'||this.kind==='block'||this.kind==='touch'?L.rt*(.6+this.rand()*.8):.12)}
          if(t<pl.rt)continue;const far=kind==='spike'?Math.min(1.7,Math.max(0,(ct-t-.42)*4)):.3;gx=cq.x+s*(.25+far)+pl.ex*(ct-t>.3?1:.5);gz=cq.z+pl.ez;
          const lead=kind==='spike'?Math.max(pl.lead,.24):pl.lead;if(ct-t<=lead&&!p.q&&pl.pr!==p.id){pl.pr=p.id;if(kind==='spike'||kind==='over'){const o=this.team(1-k);let bx=0,bz=0,bd=-1;for(let i=0;i<4;i++){const x=this.rand()*2-1,z=this.rand()*2-1;const wx=-s*this.HL*(.62+x*.3),wz=z*.86*this.HW;let m=1e9;for(const q of o)m=Math.min(m,hyp(q.x-wx,q.z-wz));if(m>bd){bd=m;bx=x;bz=z}}p.mx=bx*-s;p.mz=bz}this.press(p,{lag:Math.max(0,lead-(ct-t))})}
          if(p.q&&(kind==='spike'||kind==='over'))continue}
        else{const by=b?at(b,Math.min(b.land,t+.4)):{x:0,z:0},att=this.lt===k&&this.ph==='rally',f=FORM[this.n][p.slot%this.n][0];gx=h.x;gz=h.z;
          if(this.ph==='rally'){gz=h.z+(by.z-h.z)*(this.n<=3?.3:.16);if(att){if(f<.45||this.n<4)gx=s*(this.tc>=2?1.9:3.4);if(p.id===this.tgt)gx=s*3.6}
            else if(f<.35||this.n<=2&&p.slot===0){gx=s*(this.n<=2?this.HL*.45:1.5);
              const e=this.P.find(q=>q.team!==k&&q.act&&q.act.k==='spike'&&q.act.tc>t-.02);
              if(e&&Math.abs(e.act.z-p.z)<2.6&&Math.abs(p.x)<3.2){const pl=this.plan;pl.bk=pl.bk||{};if(pl.bk[p.id]==null)pl.bk[p.id]=this.rand()<L.blk?e.act.tc-.2+this.rand()*.14:0;gz=e.act.z;gx=s*.8;if(pl.bk[p.id]&&t>=pl.bk[p.id]){pl.bk[p.id]=0;p.mz=0;this.press(p);continue}}}}}
        const dx=gx-p.x,dz=gz-p.z,d=hyp(dx,dz);if(d>.12){const v=Math.min(1,d*1.8)*sp;p.mx=dx/d*v;p.mz=dz/d*v}}}
  }
  step(dt){
    this.t+=dt;const t=this.t;
    if(this.ph==='wait'||this.ph==='over')return;
    for(const p of this.P)if(!p.bot){if(this.ph==='rally')p.idle+=dt;if(p.moved){p.idle=0;p.moved=0}}
    if(this.ph==='point'){if(t-this.pt>(this.last?2.6:2.3)){if(this.last){this.ph='over';this.emit({k:'over',w:this.win});return}
        if(this.win!==this.st){this.st=this.win;this.rotate(this.st)}else if(this.sv.r!==this.st){}this.toServe();return}}
    this.think(dt);
    if(this.ph==='serve'){const s=this.by.get(this.srv);if(!s){this.toServe();return}if(!s.act&&t-this.pt>8)this.serve(s,.5)}
    for(const p of this.P){
      const srv=this.ph==='serve'&&this.srv===p.id;
      if(p.act){const a=p.act;if(t<a.te){const u=clamp((t-a.t0)/Math.max(.02,a.tc-a.t0),0,1),e=a.k==='dive'?u:u*(2-u);p.x=mix(a.x0,a.x,e);p.z=mix(a.z0,a.z,e);p.net=null;if(t>=a.tc&&!a.done)this.contact(p);continue}p.act=null;p.vx=p.vz=0}
      if(srv){p.z=clamp(p.z+p.mz*3.2*dt,-this.HW*.8,this.HW*.8);p.vx=p.vz=0;p.net=null;continue}
      if(this.ph==='point'&&t-this.pt>.9){const h=this.home(p),dx=h.x-p.x,dz=h.z-p.z,d=hyp(dx,dz);stepMove(p,d>.15?dx/d*Math.min(1,d*2):0,d>.15?dz/d*Math.min(1,d*2):0,dt,this.HL,this.HW,1.15);p.net=null;continue}
      if(p.net){const n=p.net,dx=n[0]-p.x,dz=n[1]-p.z,d=hyp(dx,dz),m=RUN*1.5*dt+.02;const ox=p.x,oz=p.z;if(d>m){p.x+=dx/d*m;p.z+=dz/d*m}else{p.x=n[0];p.z=n[1]}p.vx=(p.x-ox)/dt;p.vz=(p.z-oz)/dt;const s=side(p);p.x=s*clamp(p.x*s,.62,this.HL+4.6);p.z=clamp(p.z,-this.HW-4,this.HW+4)}
      else stepMove(p,p.mx,p.mz,dt,this.HL,this.HW);
      if(p.hold&&!p.q&&t>=p.busy&&this.ph==='rally')p.q={t:t-.7,n:0};
      if(p.q)this.resolve(p);
    }
    // 같은 편끼리 겹치지 않게
    for(let i=0;i<this.P.length;i++)for(let j=i+1;j<this.P.length;j++){const a=this.P[i],b=this.P[j];if(a.team!==b.team||t<a.busy||t<b.busy)continue;const dx=b.x-a.x,dz=b.z-a.z,d=hyp(dx,dz);if(d<.85&&d>.001){const k=(.85-d)*.5*Math.min(1,dt*12),fa=a.net?0:1,fb=b.net?0:1;a.x-=dx/d*k*fa;a.z-=dz/d*k*fa;b.x+=dx/d*k*fb;b.z+=dz/d*k*fb}}
    if(this.ph==='rally'&&this.b){if(this.b.cr&&t>=this.b.cr)this.cross();if(this.b&&t>=this.b.land)this.landed()}
  }
}
root.VB={Sim,at,fallT,court,stepMove,intent,FORM,GR,RAD,RUN,NET,HS,HT,HR,clamp,mix};
if(typeof module!=='undefined')module.exports=root.VB;
})(typeof window!=='undefined'?window:globalThis);
