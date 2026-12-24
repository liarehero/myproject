/* 구슬 폭포 — 캡슐이 핀볼판을 떨어져 구역 칸에 들어가는 계산 (화면과 분리)
   y는 위쪽이 +. 칸마다 정원이 있고, 다 차면 뚜껑이 닫혀 튕겨 낸다. */
(function(root){
'use strict';
const W=40,H=26,G=10,PLAN={short:8,normal:17,long:32};
class Fall{
  /* caps: [{ti:결과 번호, cap:정원}] 합계 = n */
  constructor(n,caps,opt={}){
    this.n=n;this.W=W;this.H=H;this.t=0;this.seed=opt.seed??DR.seed();const R=this.rnd=DR.rng(this.seed);
    this.r=n<=10?1.3:n<=20?1.08:n<=30?.93:.82;const r=this.r;
    this.rows=n<=10?2:3;this.rowH=2*r+.5;this.binH=this.rows*this.rowH+.5;
    // 칸: 정원에 맞춰 너비를 나누고 순서는 매번 섞음
    const c=caps.filter(b=>b.cap>0).map(b=>({...b}));for(let i=c.length-1;i>0;i--){const j=R()*(i+1)|0;[c[i],c[j]]=[c[j],c[i]]}
    const cols=c.map(b=>Math.max(1,Math.ceil(b.cap/this.rows))),min=Math.min(2*r+.5,W/c.length),tot=cols.reduce((a,b)=>a+b,0);
    const free=W-min*c.length;let x=0;
    this.bins=c.map((b,i)=>{const w=free>0?min+free*cols[i]/tot:W/c.length,o={ti:b.ti,cap:b.cap,x0:x,x1:x+w,cols:cols[i],n:0,full:0};x+=w;return o});
    this.build(R);
    const span=PLAN[opt.len]||PLAN.normal;let at=2.6;const gaps=[];for(let i=0;i<n;i++)gaps.push(R()<.22?.12:.4+R());const s=gaps.reduce((a,b)=>a+b,0);
    this.p=gaps.map((g,i)=>{at+=g/s*span;return{i,x:0,y:0,vx:0,vy:0,a:0,st:'cloud',at,ph:i/n*Math.PI*2,kick:0,port:0,cool:0,still:0,bin:-1}});
    for(const p of this.p)this.cloud(p,0);
    this.order=[];this.ev=[];this.quakes=opt.len==='long'?[.3,.65]:[.45];this.mill=0;this.ann={};
  }
  build(R){
    const r=this.r,top=H-6.6-r*.6,bot=this.binH+2*r+.9,mid=(top+bot)/2,flip=R()<.5?1:-1,X=u=>W/2+flip*u*W/2,lay=R()*3|0;
    const B=1+.12*(r>.8?1:0);this.mills=[];this.bumps=[];this.ports=[];
    const mill=(x,y,d)=>this.mills.push({x,y,l:2.7,w:d*(1.5+R()*.7),a:R()*3,h:.16}),bump=(x,y)=>this.bumps.push({x,y,r:B,t:-9}),port=(x,y,ox)=>this.ports.push({x,y,r:.95,ox,oy:H-4.6-r});
    if(lay===0){mill(X(-.5),mid,1);mill(X(.5),mid,-1);bump(X(0),mid+.9);bump(X(-.78),mid-.4);bump(X(.78),mid-.4);port(X(.02),bot+.2,X(.7))}
    else if(lay===1){mill(X(0),mid,1);bump(X(-.38),mid-.6);bump(X(.38),mid+.9);bump(X(.78),mid-.9);mill(X(-.76),mid+.7,-1);port(X(.55),bot+.1,X(-.6))}
    else{bump(X(-.62),mid+.8);bump(X(-.2),mid-.7);bump(X(.24),mid+1);mill(X(.62),mid,-1);port(X(-.85),bot+.4,X(.2));port(X(.25),bot,X(-.75))}
    const sx=Math.max(2.55*r+.55,2.25),dy=sx*.92;this.pins=[];let k=0;
    for(let y=top;y>=bot-.01;y-=dy,k++){const m=Math.round(W/sx),s=W/m;for(let i=0;i<=m;i++){const x=(i+(k%2?.5:0))*s;if(Math.min(x,W-x)<2*r*1.15+.35)continue; // 벽과의 틈에 끼지 않게
      const far=(o,d)=>Math.hypot(o.x-x,o.y-y)>d;if(this.mills.every(o=>far(o,o.l+r+.7))&&this.bumps.every(o=>far(o,o.r+2*r+.35))&&this.ports.every(o=>far(o,o.r+.55)))this.pins.push({x:x+(R()-.5)*.16,y,r:.2,t:-9})}}
  }
  cloud(p,dt){ // 둥근 트랙을 같은 간격으로 돎
    p.ph+=dt*.9;const h=this.r+.25,a=W/2-this.r-1.2-h,per=4*a+2*Math.PI*h;let d=(p.ph/(2*Math.PI)%1)*per;p.dir=-1;
    if(d<2*a){p.x=W/2+a-d;p.y=h}else if((d-=2*a)<Math.PI*h){const t=d/h;p.x=W/2-a-Math.sin(t)*h;p.y=Math.cos(t)*h}else if((d-=Math.PI*h)<2*a){p.x=W/2-a+d;p.y=-h;p.dir=1}else{const t=(d-2*a)/h;p.x=W/2+a+Math.sin(t)*h;p.y=-Math.cos(t)*h;p.dir=1}
    p.y+=H-1.5-h-this.r+.1*Math.sin(p.ph*9+p.i);p.a=.22*Math.sin(p.ph*7+p.i*2)}
  push(k,p,o){this.ev.push({t:this.t,k,i:p?p.i:-1,...o})}
  open(){return this.bins.filter(b=>b.n<b.cap)}
  step(dt){this.t+=dt;this.mill+=dt;const h=dt/2;this.sub(h);this.sub(h);
    if(this.quakes.length&&this.order.length>=this.quakes[0]*this.n){const f=this.p.filter(p=>p.st==='fall');if(f.length>=Math.min(3,this.n*.15)){this.quakes.shift();this.quakeT=this.t;this.push('quake');for(const p of f){p.vy=5+this.rnd()*5;p.vx+=(this.rnd()-.5)*12}}}
  }
  sub(dt){
    const R=this.rnd,r=this.r,bh=this.binH,live=[];for(const m of this.mills)m.a+=m.w*dt;
    for(const p of this.p){
      if(p.st==='cloud'){this.cloud(p,dt);if(this.t>=p.at){p.st='fall';p.t0=this.t;p.vx=p.dir*4+(R()-.5)*3;p.vy=0;this.push('drop',p)}continue}
      if(p.st==='in'){const k=Math.min(1,dt*7);p.x+=(p.sx-p.x)*k;p.y+=(p.sy-p.y)*k;p.a*=1-k;p.vx=p.vy=0;continue}
      live.push(p);p.vy-=G*dt;const d=Math.exp(-.22*dt);p.vx*=d;p.vy*=d;const v=Math.hypot(p.vx,p.vy);if(v>15){p.vx*=15/v;p.vy*=15/v}
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.a+=(-p.vx/r*.55-p.a*1.6)*dt;p.cool-=dt;
      // 0.7초 동안 거의 제자리면 끼인 것: 세게 튕기고 잠깐 핀을 통과시킴
      if((p.still+=dt)>.7){if(Math.hypot(p.x-(p.ax??-99),p.y-(p.ay??-99))<.7){p.vx=(R()-.5)*9;p.vy=3+R()*4;p.ghost=.45}p.ax=p.x;p.ay=p.y;p.still=0}
      p.ghost=(p.ghost||0)-dt;const solid=p.ghost<=0;
      if(p.x<r){p.x=r;p.vx=Math.abs(p.vx)*.65+.3}if(p.x>W-r){p.x=W-r;p.vx=-Math.abs(p.vx)*.65-.3}if(p.y>H-r){p.y=H-r;p.vy=-Math.abs(p.vy)*.4}
      if(solid)for(const o of this.pins)if(this.round(p,o.x,o.y,o.r,.52)){if(this.t-o.t>.15&&v>2.5)this.push('pin',p);o.t=this.t;p.vx+=(R()-.5)*1.1}
      if(solid)for(const o of this.bumps)if(this.round(p,o.x,o.y,o.r,.6)){const nx=(p.x-o.x),ny=(p.y-o.y),l=Math.hypot(nx,ny)||1,s=7+R()*3;p.vx=nx/l*s+(R()-.5)*2;p.vy=ny/l*s+1;if(this.t-o.t>.12)this.push('bump',p,{x:o.x,y:o.y});o.t=this.t}
      for(const m of this.mills)for(let q=0;q<2;q++)this.bar(p,m,m.a+q*Math.PI/2);
      if(p.cool<0&&p.port<2)for(const o of this.ports)if(Math.hypot(p.x-o.x,p.y-o.y)<o.r*.8){this.push('portal',p,{x:o.x,y:o.y,ox:o.ox,oy:o.oy});p.x=o.ox;p.y=o.oy;p.vx=(R()-.5)*7;p.vy=3;p.port++;p.cool=1;break}
      // 구역 칸
      if(p.y<bh+r){const b=this.bins.find(b=>p.x<b.x1)||this.bins[this.bins.length-1];
        if(b.n>=b.cap){if(p.vy<=.5||p.y<bh+r*.7)this.kick(p,b)}
        else{ // 칸 사이 기둥
          for(const x of[b.x0,b.x1])if(x>0&&x<W)this.round(p,x,bh,.14,.45);
          if(p.y<bh-.1){p.x=Math.max(b.x0+r*.5,Math.min(b.x1-r*.5,p.x));this.land(p,b)}}
      }
    }
    for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++){const a=live[i],b=live[j];if(a.st!=='fall'||b.st!=='fall'||a.ghost>0||b.ghost>0)continue;let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d>=2*r||!d)continue;dx/=d;dy/=d;const o=(2*r-d)/2;a.x-=dx*o;a.y-=dy*o;b.x+=dx*o;b.y+=dy*o;const rv=(b.vx-a.vx)*dx+(b.vy-a.vy)*dy;if(rv<0){const k=-rv*.8;a.vx-=dx*k;a.vy-=dy*k;b.vx+=dx*k;b.vy+=dy*k}}
  }
  round(p,x,y,R,e){const dx=p.x-x,dy=p.y-y,m=R+this.r,d=Math.hypot(dx,dy);if(d>=m)return false;const nx=d?dx/d:0,ny=d?dy/d:1;p.x=x+nx*m;p.y=y+ny*m;const v=p.vx*nx+p.vy*ny;if(v<0){p.vx-=(1+e)*v*nx;p.vy-=(1+e)*v*ny}return true}
  bar(p,m,a){const c=Math.cos(a),s=Math.sin(a),dx=p.x-m.x,dy=p.y-m.y,u=Math.max(-m.l,Math.min(m.l,dx*c+dy*s)),qx=m.x+c*u,qy=m.y+s*u,ex=p.x-qx,ey=p.y-qy,d=Math.hypot(ex,ey),R=this.r+m.h;if(d>=R)return;
    const nx=d?ex/d:0,ny=d?ey/d:1;p.x=qx+nx*R;p.y=qy+ny*R;const wx=-s*u*m.w,wy=c*u*m.w,v=(p.vx-wx)*nx+(p.vy-wy)*ny;if(v<0){p.vx-=1.5*v*nx;p.vy-=1.5*v*ny;if(v<-3&&this.t-(p.mt||-9)>.8){p.mt=this.t;this.push('mill',p)}}}
  kick(p,b){const R=this.rnd;p.kick++;const op=this.open();let vy,vx;
    // 닫힌 칸에서는 튕겨 나감. 여러 번 튕기면 점점 빈칸 쪽으로 향함
    if(op.length&&R()<.25+.17*p.kick){const near=op.reduce((a,o)=>{const d=Math.abs((o.x0+o.x1)/2-p.x);return d<a.d?{d,o}:a},{d:1e9}).o;vy=6+R()*1.2;const tx=near.x0+(near.x1-near.x0)*(.25+.5*R());vx=(tx-p.x)/(2*vy/G)*1.12;vx=Math.max(-11,Math.min(11,vx))}
    else{vy=6.5+R()*5;vx=(R()-.5)*11}
    p.vx=vx;p.vy=vy;p.y=Math.max(p.y,this.binH+this.r);b.hit=this.t;this.push('kick',p,{ti:b.ti})}
  land(p,b){const s=b.n++;p.st='in';p.bin=this.bins.indexOf(b);p.ti=b.ti;const row=s/b.cols|0,c=s%b.cols,cw=(b.x1-b.x0)/b.cols;p.sx=b.x0+cw*(c+.5);p.sy=.42+this.r+row*this.rowH;this.order.push(p.i);const left=b.cap-b.n;if(!left)b.full=this.t;p.lt=this.t;this.push('land',p,{ti:b.ti,left})}
  get done(){return this.order.length===this.n}
}
DR.Fall=Fall;if(typeof module!=='undefined')module.exports=Fall;
})(typeof window!=='undefined'?window:globalThis);
