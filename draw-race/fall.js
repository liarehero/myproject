/* 구슬 폭포 — 캡슐들이 여러 층의 코스를 함께 내려가 구역 칸에 들어가는 계산 (화면과 분리)
   y는 위쪽이 +. 층 사이 관문이 무리를 모아 주고, 칸은 정원이 차면 뚜껑이 닫혀 튕겨 낸다. */
(function(root){
'use strict';
const W=40,G=10,BASE=8.6,SH=24,TOP=7.4,FLOORS={short:2,normal:3,long:4};
class Fall{
  /* caps: [{ti:결과 번호, cap:정원}] 합계 = n */
  constructor(n,caps,opt={}){
    this.n=n;this.W=W;this.t=0;this.seed=opt.seed??DR.seed();const R=this.rnd=DR.rng(this.seed),m=this.m=FLOORS[opt.len]||3;this.H=BASE+SH*m+TOP;
    this.r=n<=10?1.25:n<=20?1.02:n<=30?.92:.82;const r=this.r;
    this.rows=n<=10?2:3;this.rowH=2*r+.5;this.binH=this.rows*this.rowH+.5;
    const c=caps.filter(b=>b.cap>0).map(b=>({...b}));for(let i=c.length-1;i>0;i--){const j=R()*(i+1)|0;[c[i],c[j]]=[c[j],c[i]]}
    const cols=c.map(b=>Math.max(1,Math.ceil(b.cap/this.rows))),min=Math.min(2*r+.5,W/c.length),tot=cols.reduce((a,b)=>a+b,0);
    const free=W-min*c.length;let x=0;
    this.bins=c.map((b,i)=>{const w=min+free*cols[i]/tot,o={ti:b.ti,cap:b.cap,x0:x,x1:x+w,cols:cols[i],n:0,full:0};x+=w;return o});
    this.mills=[];this.bumps=[];this.ports=[];this.pins=[];this.ramps=[];
    // 층 구성: 맨 위는 핀밭, 가운데는 미끄럼 레일·풍차, 맨 아래는 구역으로 흩어 주는 아케이드
    const mids=DR.rng(this.seed+9)()<.5?['ramps','mills']:['mills','ramps'];this.kinds=m===2?['ramps','arcade']:m===3?['pins','ramps','arcade']:['pins',...mids,'arcade'];
    this.kinds.forEach((k,i)=>this.floor(k,BASE+SH*(m-1-i),R));
    this.gates=[];for(let i=m-1;i>=1;i--)this.gates.push({y:BASE+SH*i,open:0,first:0,in:new Set});
    this.p=Array.from({length:n},(_,i)=>({i,x:0,y:0,vx:0,vy:0,a:0,st:'cloud',at:2.4+R()*2.2,ph:i/n*Math.PI*2,kick:0,port:0,cool:0,still:0,ghost:0}));
    for(const p of this.p)this.cloud(p,0);
    this.order=[];this.ev=[];this.lead=-1;this.leadT=0;this.quakeAt=BASE+SH*(m-1)-SH*(.45+R()*.2);
  }
  floor(kind,y0,R){
    const r=this.r,flip=R()<.5?1:-1,X=u=>W/2+flip*u*W/2,mid=y0+13.5,B=1.12;const M=[],U=[],P=[];
    const mill=(x,y,d,l=2.7)=>M.push({x,y,l,w:d*(1.5+R()*.7),a:R()*3,h:.16}),bump=(x,y)=>U.push({x,y,r:B,t:-9}),port=(x,y,ox)=>P.push({x,y,r:.95,ox,oy:y0+22.5});
    if(kind==='ramps'){ // 지그재그 미끄럼 레일
      for(let i=0;i<3;i++){const s=(i%2?-1:1)*flip,l=13.4,y=y0+19.4-i*5.7;this.ramps.push({x:s>0?l*Math.cos(.17):W-l*Math.cos(.17),y,l,a:-s*.17,h:.2,w:0,s})}
      return}
    if(kind==='pins'){bump(X(-.6),mid+3);bump(X(.15),mid);bump(X(.68),mid+2.4);bump(X(-.35),mid-4);port(X(.45),mid-5,X(-.4))}
    else if(kind==='mills'){mill(X(-.62),mid+3.6,1);mill(X(0),mid,-1,3.2);mill(X(.62),mid+3.6,1);mill(X(-.6),mid-4.2,-1);mill(X(.6),mid-4.2,-1);bump(X(.0),mid+6)}
    else{const lay=R()*3|0;
      if(lay===0){mill(X(-.5),mid+2,1);mill(X(.5),mid+2,-1);bump(X(0),mid+4);bump(X(-.78),mid-2.6);bump(X(.78),mid-2.6);bump(X(0),mid-3);port(X(.32),mid-6.2,X(.7));port(X(-.4),mid-6.6,X(-.1))}
      else if(lay===1){mill(X(0),mid+1,1,3.2);bump(X(-.42),mid+4);bump(X(.42),mid+4);mill(X(-.72),mid-1.5,-1);mill(X(.72),mid-1.5,-1);port(X(.36),mid-6,X(-.6));bump(X(-.3),mid-5)}
      else{bump(X(-.62),mid+4);bump(X(-.1),mid+2);bump(X(.45),mid+4.4);mill(X(.68),mid-1,-1);mill(X(-.66),mid-1.6,1);port(X(0),mid-6,X(.3));bump(X(.3),mid-4)}}
    const sx=Math.max(2.55*r+.55,2.25),dy=sx*.92,lo=kind==='arcade'?this.binH+2*r+1:y0+4.2+2*r;let k=0;
    for(let y=y0+21.2;y>=lo;y-=dy,k++){const m=Math.round(W/sx),s=W/m;for(let i=0;i<=m;i++){const x=(i+(k%2?.5:0))*s;if(Math.min(x,W-x)<2*r*1.15+.35)continue;
      const far=(o,d)=>Math.hypot(o.x-x,o.y-y)>d;if(M.every(o=>far(o,o.l+r+.7))&&U.every(o=>far(o,o.r+2*r+.35))&&P.every(o=>far(o,o.r+.55)))this.pins.push({x:x+(R()-.5)*.16,y,r:.2,t:-9})}}
    this.mills.push(...M);this.bumps.push(...U);this.ports.push(...P);
  }
  cloud(p,dt){ // 둥근 레일을 같은 간격으로 돎
    p.ph+=dt*1.1;const h=this.r+.25,a=W/2-this.r-1.2-h,per=4*a+2*Math.PI*h;let d=(p.ph/(2*Math.PI)%1)*per;p.dir=-1;
    if(d<2*a){p.x=W/2+a-d;p.y=h}else if((d-=2*a)<Math.PI*h){const t=d/h;p.x=W/2-a-Math.sin(t)*h;p.y=Math.cos(t)*h}else if((d-=Math.PI*h)<2*a){p.x=W/2-a+d;p.y=-h;p.dir=1}else{const t=(d-2*a)/h;p.x=W/2+a+Math.sin(t)*h;p.y=-Math.cos(t)*h;p.dir=1}
    p.y+=this.H-1.5-h-this.r+.1*Math.sin(p.ph*9+p.i);p.a=.22*Math.sin(p.ph*7+p.i*2)}
  push(k,p,o){this.ev.push({t:this.t,k,i:p?p.i:-1,...o})}
  open(){return this.bins.filter(b=>b.n<b.cap)}
  /* 앞선 순서: 도착한 순 → 아래쪽에 있는 순 */
  ranks(){return this.order.concat(this.p.filter(p=>p.st!=='in').sort((a,b)=>a.y-b.y).map(p=>p.i))}
  step(dt){this.t+=dt;const h=dt/2;this.sub(h);this.sub(h);
    const live=this.p.filter(p=>p.st==='fall');
    for(const g of this.gates){if(g.open||!g.first)continue;const rest=this.n-this.order.length;
      if((g.in.size>=rest*.9&&this.t-g.first>1.3)||this.t-g.first>6.5||(g.in.size>=rest&&this.t-g.first>.9)){g.open=this.t;this.push('gate',null,{n:g.in.size,y:g.y})}}
    if(this.quakeAt&&live.length>2){const mean=live.reduce((a,p)=>a+p.y,0)/live.length;if(mean<this.quakeAt){this.quakeAt=0;this.push('quake');for(const p of live){p.vy=5+this.rnd()*5;p.vx+=(this.rnd()-.5)*12}}}
    if(!this.order.length&&live.length===this.n){const l=live.reduce((a,p)=>p.y<a.y?p:a).i;if(l!==this.lead){this.leadT+=dt;if(this.leadT>.5){if(this.lead>=0)this.push('lead',this.p[l]);this.lead=l;this.leadT=0}}else this.leadT=0}
  }
  sub(dt){
    const R=this.rnd,r=this.r,bh=this.binH,live=[];for(const m of this.mills)m.a+=m.w*dt;
    let sum=0,c=0;for(const p of this.p)if(p.st==='fall'){sum+=p.y;c++}const mean=c?sum/c:0;
    for(const p of this.p){
      if(p.st==='cloud'){this.cloud(p,dt);if(this.t>=p.at){p.st='fall';p.vx=p.dir*4+(R()-.5)*3;p.vy=0;this.push('drop',p)}continue}
      if(p.st==='in'){const k=Math.min(1,dt*7);p.x+=(p.sx-p.x)*k;p.y+=(p.sy-p.y)*k;p.a*=1-k;p.vx=p.vy=0;continue}
      live.push(p);const gap=p.y-mean; // 뒤처지면 빨라지고 너무 앞서면 느려짐
      p.vy-=(G+(gap>2?Math.min(18,(gap-2)*2.2):0))*dt;const d=Math.exp(-(.22+(gap<-3&&p.vy<0?Math.min(4,(-gap-3)*.8):0))*dt);p.vx*=Math.exp(-.22*dt);p.vy*=d;const v=Math.hypot(p.vx,p.vy),mv=gap>5?19:15;if(v>mv){p.vx*=mv/v;p.vy*=mv/v}
      const y0=p.y;p.x+=p.vx*dt;p.y+=p.vy*dt;p.a+=(-p.vx/r*.55-p.a*1.6)*dt;p.cool-=dt;
      // 관문: 닫혀 있으면 위에 쌓여 기다림
      let wait=false;for(const g of this.gates){if(g.open||y0<g.y)continue;if(p.y<g.y+9)wait=true;if(p.y-r<g.y+.35){p.y=g.y+.35+r;if(p.vy<0)p.vy*=-.32;p.vx*=1-1.2*dt;if(!g.first){g.first=this.t;this.push('wait',p)}}if(p.y<g.y+5.5)g.in.add(p.i)}
      // 0.7초 동안 거의 제자리면 끼인 것: 세게 튕기고 잠깐 핀을 통과시킴
      if((p.still+=dt)>.7){if(!wait&&Math.hypot(p.x-(p.ax??-99),p.y-(p.ay??-99))<.7){p.vx=(R()-.5)*9;p.vy=3+R()*4;p.ghost=.45}p.ax=p.x;p.ay=p.y;p.still=0}
      p.ghost-=dt;const solid=p.ghost<=0;
      if(p.x<r){p.x=r;p.vx=Math.abs(p.vx)*.65+.3}if(p.x>W-r){p.x=W-r;p.vx=-Math.abs(p.vx)*.65-.3}if(p.y>this.H-r){p.y=this.H-r;p.vy=-Math.abs(p.vy)*.4}
      if(solid)for(const o of this.pins)if(Math.abs(o.y-p.y)<2&&this.round(p,o.x,o.y,o.r,.52)){if(this.t-o.t>.15&&v>2.5)this.push('pin',p);o.t=this.t;p.vx+=(R()-.5)*1.1}
      if(solid)for(const o of this.bumps)if(this.round(p,o.x,o.y,o.r,.6)){const nx=(p.x-o.x),ny=(p.y-o.y),l=Math.hypot(nx,ny)||1,s=7+R()*3;p.vx=nx/l*s+(R()-.5)*2;p.vy=ny/l*s+1;if(this.t-o.t>.12)this.push('bump',p,{x:o.x,y:o.y});o.t=this.t}
      for(const m of this.mills)if(Math.abs(m.y-p.y)<5)for(let q=0;q<2;q++)this.bar(p,m,m.a+q*Math.PI/2);
      for(const m of this.ramps)if(Math.abs(m.y-p.y)<5&&this.bar(p,m,m.a)>.5){const u=p.vx*m.s;if(u<9)p.vx+=m.s*5.5*dt}
      if(p.cool<0&&p.port<2)for(const o of this.ports)if(Math.hypot(p.x-o.x,p.y-o.y)<o.r*.8){this.push('portal',p,{x:o.x,y:o.y,ox:o.ox,oy:o.oy});p.x=o.ox;p.y=o.oy;p.vx=(R()-.5)*7;p.vy=1;p.port++;p.cool=1;break}
      if(p.y<bh+r){const b=this.bins.find(b=>p.x<b.x1)||this.bins[this.bins.length-1];
        if(b.n>=b.cap){if(p.vy<=.5||p.y<bh+r*.7)this.kick(p,b)}
        else{for(const x of[b.x0,b.x1])if(x>0&&x<W)this.round(p,x,bh,.14,.45);
          if(p.y<bh-.1){p.x=Math.max(b.x0+r*.5,Math.min(b.x1-r*.5,p.x));this.land(p,b)}}
      }
    }
    for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++){const a=live[i],b=live[j];if(a.st!=='fall'||b.st!=='fall'||a.ghost>0||b.ghost>0)continue;let dx=b.x-a.x,dy=b.y-a.y;if(Math.abs(dy)>=2*r||Math.abs(dx)>=2*r)continue;const d=Math.hypot(dx,dy);if(d>=2*r||!d)continue;dx/=d;dy/=d;const o=(2*r-d)/2;a.x-=dx*o;a.y-=dy*o;b.x+=dx*o;b.y+=dy*o;const rv=(b.vx-a.vx)*dx+(b.vy-a.vy)*dy;if(rv<0){const k=-rv*.75;a.vx-=dx*k;a.vy-=dy*k;b.vx+=dx*k;b.vy+=dy*k}}
  }
  round(p,x,y,R,e){const dx=p.x-x,dy=p.y-y,m=R+this.r,d=Math.hypot(dx,dy);if(d>=m)return false;const nx=d?dx/d:0,ny=d?dy/d:1;p.x=x+nx*m;p.y=y+ny*m;const v=p.vx*nx+p.vy*ny;if(v<0){p.vx-=(1+e)*v*nx;p.vy-=(1+e)*v*ny}return true}
  bar(p,m,a){const c=Math.cos(a),s=Math.sin(a),dx=p.x-m.x,dy=p.y-m.y,u=Math.max(-m.l,Math.min(m.l,dx*c+dy*s)),qx=m.x+c*u,qy=m.y+s*u,ex=p.x-qx,ey=p.y-qy,d=Math.hypot(ex,ey),R=this.r+m.h;if(d>=R)return 0;
    const nx=d?ex/d:0,ny=d?ey/d:1;p.x=qx+nx*R;p.y=qy+ny*R;const wx=-s*u*m.w,wy=c*u*m.w,v=(p.vx-wx)*nx+(p.vy-wy)*ny;if(v<0){const e=m.w?1.5:1.25;p.vx-=e*v*nx;p.vy-=e*v*ny;if(m.w&&v<-3&&this.t-(p.mt||-9)>.8){p.mt=this.t;this.push('mill',p)}}return ny}
  kick(p,b){const R=this.rnd;p.kick++;const op=this.open();let vy,vx;
    if(op.length&&R()<.3+.2*p.kick){const near=op.reduce((a,o)=>{const d=Math.abs((o.x0+o.x1)/2-p.x);return d<a.d?{d,o}:a},{d:1e9}).o;vy=6+R()*1.2;const tx=near.x0+(near.x1-near.x0)*(.25+.5*R());vx=(tx-p.x)/(2*vy/G)*1.12;vx=Math.max(-12,Math.min(12,vx))}
    else{vy=6+R()*4;vx=(R()-.5)*11}
    p.vx=vx;p.vy=vy;p.y=Math.max(p.y,this.binH+this.r);b.hit=this.t;this.push('kick',p,{ti:b.ti})}
  land(p,b){const s=b.n++;p.st='in';p.ti=b.ti;const row=s/b.cols|0,c=s%b.cols,cw=(b.x1-b.x0)/b.cols;p.sx=b.x0+cw*(c+.5);p.sy=.42+this.r+row*this.rowH;this.order.push(p.i);const left=b.cap-b.n;if(!left)b.full=this.t;p.lt=this.t;this.push('land',p,{ti:b.ti,left})}
  get done(){return this.order.length===this.n}
}
Fall.BASE=BASE;Fall.SH=SH;Fall.TOP=TOP;DR.Fall=Fall;if(typeof module!=='undefined')module.exports=Fall;
})(typeof window!=='undefined'?window:globalThis);
