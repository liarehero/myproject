/* 두근두근 뽑기 레이스 — 레이스 규칙 (화면과 분리된 순수 계산)
   모든 참가자는 능력치가 똑같고, 난수만으로 순위가 갈린다. */
(function(root){
'use strict';
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function seed(){try{return crypto.getRandomValues(new Uint32Array(1))[0]}catch(e){return Math.random()*4294967296>>>0}}
const BASE=8.6, LENGTHS={short:340,normal:570,long:860};
// 갈래: 허들은 전 레인에 한 줄로, 나머지는 레인마다 무작위
const MIX=[['pad',.25],['bike',.19],['rocket',.10],['banana',.20],['mud',.16],['pillow',.10]];
function pick(r){let v=r();for(const[k,w]of MIX){if((v-=w)<0)return k}return'pad'}
function course(r,L,n){
  const objs=[];let x=24,row=0,lastHurdle=false;
  while(x<L-13){
    const nearEnd=x>L-34;
    const hurdle=nearEnd?!lastHurdle:(!lastHurdle&&r()<.45);
    for(let i=0;i<n;i++){
      if(hurdle)objs.push({x,lane:i,k:'hurdle',row});
      else if(r()<.56)objs.push({x:x+(r()-.5)*5,lane:i,k:pick(r),row});
    }
    lastHurdle=hurdle;row++;x+=15+r()*5;
  }
  return objs;
}
/* 상태: run jump trip fly bike slip mud sleep rocket sprint done */
const DUR={jump:.62,trip:1.25,fly:1.25,bike:3.4,slip:1.15,mud:1.3,sleep:1.9,rocket:1.7,sprint:1.9};
const MUL={run:1,jump:1.06,trip:.12,fly:1.85,bike:1.5,slip:.3,mud:.48,sleep:0,rocket:2.05,sprint:1.32,done:0};
class Race{
  constructor(n,opt={}){
    this.n=n;this.seed=opt.seed??seed();const r=this.r=rng(this.seed);
    this.L=LENGTHS[opt.len]||opt.L||LENGTHS.normal;this.t=0;
    this.objs=course(r,this.L,n);
    this.byLane=Array.from({length:n},()=>[]);for(const o of this.objs)this.byLane[o.lane].push(o);
    for(const a of this.byLane)a.sort((p,q)=>p.x-q.x);
    this.p=Array.from({length:n},(_,i)=>({i,x:0,v:0,form:0,st:'run',tm:0,next:0,fin:0,sprintAt:3+r()*9,stopX:0}));
    this.order=[];this.ev=[];this.leader=-1;this.leadT=0;this.leadChanges=0;
  }
  ranks(){ // 현재 순위: 들어온 순서 → 앞선 거리
    const a=this.p.filter(p=>!p.fin).sort((a,b)=>b.x-a.x).map(p=>p.i);return this.order.concat(a)}
  set(p,st,extra){p.st=st;p.tm=DUR[st]||0;this.ev.push({t:this.t,i:p.i,k:extra||st})}
  step(dt){
    this.t+=dt;const r=this.r,rk=this.ranks(),n=this.n,pos=[];rk.forEach((i,k)=>pos[i]=n>1?k/(n-1):.5);
    let sum=0,max=-1e9;for(const p of this.p){const x=Math.min(p.x,this.L);sum+=x;if(x>max)max=x}
    const mean=sum/n;
    for(const p of this.p){
      if(p.fin){ // 결승선 지나 천천히 멈춤
        const left=p.stopX-p.x;p.v=Math.max(0,Math.min(p.v,left*2.2));p.x+=p.v*dt;continue}
      p.form+=(-p.form/2.2)*dt+.17*Math.sqrt(dt)*(r()+r()+r()-1.5)*2;
      p.form=Math.max(-.24,Math.min(.24,p.form));
      if(p.tm>0){p.tm-=dt;if(p.tm<=0){p.tm=0;if(p.st!=='run')p.st='run'}}
      if(p.st==='run'&&this.t>p.sprintAt){this.set(p,'sprint');p.sprintAt=this.t+7+r()*12}
      const d=mean-p.x;let band=1+Math.max(-.2,Math.min(.24,d*.022));
      if(d>4)band+=Math.min(1.1,(d-4)*.13);else if(d<-4.5)band-=Math.min(.55,(-d-4.5)*.085); // 너무 벌어지지 않게
      const go=BASE*(1+p.form)*band*MUL[p.st]*Math.min(1,this.t/.9);
      p.v+=(go-p.v)*Math.min(1,dt*7);
      const x0=p.x;p.x+=p.v*dt;
      const lane=this.byLane[p.i];
      while(p.next<lane.length&&lane[p.next].x<=p.x+.55){const o=lane[p.next++];this.hit(p,o,pos[p.i])}
      if(p.x>=this.L){
        p.fin=this.t-dt+dt*(this.L-x0)/Math.max(1e-6,p.x-x0);p._new=1;
      }
    }
    const now=this.p.filter(p=>p._new).sort((a,b)=>a.fin-b.fin||a.x-b.x);
    for(const p of now){p._new=0;this.order.push(p.i);p.stopX=this.L+4.5+(p.i*7919%5)*1.1;p.st='done';p.tm=0;
      this.ev.push({t:this.t,i:p.i,k:'finish',rank:this.order.length})}
    if(!this.order.length){const l=this.ranks()[0];
      if(l!==this.leader){this.leadT+=dt;if(this.leadT>.25){if(this.leader>=0){this.leadChanges++;this.ev.push({t:this.t,i:l,k:'lead'})}this.leader=l;this.leadT=0}}else this.leadT=0}
  }
  hit(p,o,q){ // q: 0=선두, 1=꼴찌. 앞선 쪽이 조금 더 자주 걸리고, 뒤처진 쪽이 아이템을 조금 더 잘 잡는다
    const r=this.r;
    if(p.st==='fly'){o.miss=1;return}
    const riding=p.st==='bike'||p.st==='rocket';
    if(o.k==='hurdle'){
      if(p.st==='rocket'){o.hit=this.t;this.ev.push({t:this.t,i:p.i,k:'smash'});return}
      if(p.st==='bike'){if(r()<.55){o.hit=this.t;this.set(p,'trip','crash')}else{this.ev.push({t:this.t,i:p.i,k:'hop'});p.hop=this.t}return}
      if(r()<.5-.26*q){o.hit=this.t;this.set(p,'trip')}else this.set(p,'jump');return}
    if(riding){o.miss=1;return}
    const good=o.k==='pad'||o.k==='bike'||o.k==='rocket';
    if(good?r()<.5+.45*q:r()<.82-.38*q){o.got=this.t;this.set(p,o.k==='pad'?'fly':o.k==='banana'?'slip':o.k==='pillow'?'sleep':o.k)}
    else if(!good){this.set(p,'jump','dodge')}else o.miss=1;
  }
  get done(){return this.order.length===this.n}
}
/* 결과표: 목록 순서대로 칸을 만들고, 인원에 맞게 '나머지' 칸으로 채운다 */
function slots(n,types){
  let sum=0;for(const t of types)if(!t.rest)sum+=t.count;
  const out=[];types.forEach((t,i)=>{const c=t.rest?Math.max(0,n-sum):t.count;for(let k=0;k<c;k++)out.push(i)});
  return out.slice(0,n);
}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const m=i+1,lim=4294967296-4294967296%m;let v;do v=seed();while(v>=lim);const j=v%m;[a[i],a[j]]=[a[j],a[i]]}return a}
root.DR={Race,slots,shuffle,rng,seed,DUR,LENGTHS};
if(typeof module!=='undefined')module.exports=root.DR;
})(typeof window!=='undefined'?window:globalThis);
