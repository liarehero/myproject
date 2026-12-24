/* 두근두근 뽑기 레이스 — 3D 경기장과 중계 카메라 (three.js r147) */
(function(){
'use strict';
const T=THREE,V3=T.Vector3,M4=T.Matrix4,Q=T.Quaternion,EU=T.Euler;
const ANIMALS=[['cat','고양이','🐱'],['dog','강아지','🐶'],['rabbit','토끼','🐰'],['fox','여우','🦊'],['bear','곰','🐻'],['panda','판다','🐼'],['tiger','호랑이','🐯'],['frog','개구리','🐸'],['penguin','펭귄','🐧'],['koala','코알라','🐨']];
const PARTS=['','_head','_armL','_armR','_legL','_legR'];
const col=h=>new T.Color(h).convertSRGBToLinear();
const clamp=(v,a,b)=>v<a?a:v>b?b:v, mix=(a,b,k)=>a+(b-a)*k, ease=u=>u*u*(3-2*u);
const mat=(x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0)=>new M4().compose(new V3(x,y,z),new Q().setFromEuler(new EU(rx,ry,rz)),new V3(sx,sy,sz));

/* 여러 조각을 한 덩어리로 합치기 (색은 꼭짓점에) */
function merge(parts){
  const P=[],N=[],C=[];
  for(const{geo,m,c}of parts){
    const g=geo.index?geo.toNonIndexed():geo.clone();if(m)g.applyMatrix4(m);
    const p=g.attributes.position,n=g.attributes.normal,k=c.isColor?c:col(c);
    for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));C.push(k.r,k.g,k.b)}
  }
  const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(P,3));o.setAttribute('normal',new T.Float32BufferAttribute(N,3));o.setAttribute('color',new T.Float32BufferAttribute(C,3));return o;
}
const box=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(1,1,1,14),ball=new T.IcosahedronGeometry(1,1),cone=new T.ConeGeometry(1,1,10);
const B=(x,y,z,w,h,d,c,rx,ry,rz)=>({geo:box,m:mat(x,y,z,w,h,d,rx,ry,rz),c});
const Y=(x,y,z,r,h,c,rx,ry,rz)=>({geo:cyl,m:mat(x,y,z,r,h,r,rx,ry,rz),c});
const S=(x,y,z,a,b,d,c)=>({geo:ball,m:mat(x,y,z,a,b,d),c});
function tube(a,b,r,c){const A=new V3(...a),D=new V3(...b).sub(A),l=D.length(),q=new Q().setFromUnitVectors(new V3(0,1,0),D.clone().normalize());
  return{geo:cyl,m:new M4().compose(A.addScaledVector(D,.5),q,new V3(r,l,r)),c}}
/* 소품: 모두 +x 방향(달리는 쪽)을 앞으로 */
function props(){
  const G={},wheel=new T.TorusGeometry(.5,.085,8,22),hub=new T.TorusGeometry(.4,.025,4,16);
  G.hurdle=merge([B(0,.55,-.42,.1,1.1,.09,'#f4f6f8'),B(0,.55,.42,.1,1.1,.09,'#f4f6f8'),B(-.25,.04,-.42,.7,.08,.1,'#33475b'),B(-.25,.04,.42,.7,.08,.1,'#33475b'),
    B(0,1.05,0,.1,.24,.98,'#ffffff'),B(.004,1.05,-.32,.105,.245,.2,'#e5383b'),B(.004,1.05,.0,.105,.245,.2,'#e5383b'),B(.004,1.05,.32,.105,.245,.2,'#e5383b')]);
  G.pad=merge([Y(0,.1,0,.72,.2,'#27408b'),Y(0,.24,0,.62,.1,'#ffd23f'),Y(0,.3,0,.5,.04,'#ff7a1a'),B(.02,.335,-.12,.1,.03,.42,'#fff',0,.75,0),B(.02,.335,.12,.1,.03,.42,'#fff',0,-.75,0)]);
  const f='#10b5b5';
  G.bike=merge([{geo:wheel,m:mat(-.72,.56,0),c:'#1f2a37'},{geo:wheel,m:mat(.72,.56,0),c:'#1f2a37'},{geo:hub,m:mat(-.72,.56,0),c:'#dfe6ec'},{geo:hub,m:mat(.72,.56,0),c:'#dfe6ec'},
    tube([-.72,.56,0],[-.1,.5,0],.045,f),tube([-.1,.5,0],[-.28,1.12,0],.05,f),tube([-.72,.56,0],[-.25,1.05,0],.04,f),tube([-.25,1.02,0],[.5,1.08,0],.05,f),tube([-.1,.5,0],[.5,1.02,0],.05,f),tube([.72,.56,0],[.46,1.35,0],.045,f),
    B(-.3,1.17,0,.42,.1,.24,'#1f2a37'),tube([.42,1.38,-.36],[.42,1.38,.36],.045,'#1f2a37'),B(.66,1.12,0,.3,.24,.42,'#ffd23f'),S(.84,.98,0,.09,.09,.09,'#fff')]);
  G.pillow=merge([S(0,.24,0,.62,.24,.46,'#b59bff'),S(-.42,.3,.28,.12,.1,.12,'#8e6bff'),S(.42,.3,.28,.12,.1,.12,'#8e6bff'),S(-.42,.3,-.28,.12,.1,.12,'#8e6bff'),S(.42,.3,-.28,.12,.1,.12,'#8e6bff'),S(.05,.42,.0,.2,.09,.2,'#fff3a8')]);
  G.mud=merge([S(0,.02,0,1.05,.05,.46,'#6b4326'),S(.55,.03,.14,.5,.05,.3,'#7a4e2d'),S(-.6,.03,-.1,.5,.05,.3,'#5d3a20'),S(.1,.06,-.05,.3,.04,.16,'#8d5f39'),S(-.35,.07,.12,.1,.05,.09,'#8d5f39')]);
  return G;
}
const EMOJI={trip:'💥',crash:'💥',slip:'🍌',sleep:'💤',mud:'🟤',bike:'🚲',rocket:'🚀',fly:'🤸',sprint:'🔥'};

class Stage{
  constructor(canvas){
    this.cv=canvas;const r=this.r=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
    r.outputEncoding=T.sRGBEncoding;r.setClearColor(col('#8fd06a'));
    this.pr=Math.min(devicePixelRatio||1,1.5);r.setPixelRatio(this.pr);
    const s=this.s=new T.Scene();this.cam=new T.PerspectiveCamera(26,16/9,1,400);
    s.add(new T.HemisphereLight(col('#f3f9ff'),col('#8fae77'),.86));
    const sun=new T.DirectionalLight(col('#fff3dc'),.78);sun.position.set(14,30,22);s.add(sun);
    this.lam=new T.MeshLambertMaterial({vertexColors:true});this.jer=new T.MeshLambertMaterial({color:0xffffff});
    this.crM=new T.MeshLambertMaterial({vertexColors:true}); // 줄마다 다른 색을 쓰는 재질은 따로 둬야 함
    this.world=new T.Group();s.add(this.world);this.actors=new T.Group();s.add(this.actors);
    this.G=props();this.tags=new Map();this.emo=new Map();this.runners=[];this.time=0;
    this.fit={l:null};this.m=new M4();this.initFx();
  }
  load(){
    const L=new T.GLTFLoader(),get=u=>new Promise((ok,no)=>L.load(u,ok,undefined,no));
    return Promise.all([get('assets/animals_lite.glb'),get('assets/kart_items.glb')]).then(([a,k])=>{
      this.sp={};
      for(const[id]of ANIMALS){const o=this.sp[id]=[];
        for(const suf of PARTS){const nd=a.scene.getObjectByName((suf?id:'animal_'+id)+suf);
          const names=PARTS.slice(1).map(x=>id+x),pr=nd.isMesh?[nd]:nd.children.filter(c=>c.isMesh&&!names.includes(c.name));
          const list=pr.concat(nd.isMesh?nd.children.filter(c=>c.isMesh&&!names.includes(c.name)):[]);
          o.push({pos:suf?nd.position.clone():new V3(),prims:list.map(q=>({g:q.geometry,j:/Jersey/.test(q.material.name)}))})}}
      k.scene.updateMatrixWorld(true);
      const bake=(n,m)=>{const o=k.scene.getObjectByName(n),ps=[];o.updateMatrixWorld(true);const inv=o.matrixWorld.clone().invert();
        o.traverse(q=>{if(q.isMesh)ps.push({geo:q.geometry,m:m.clone().multiply(inv).multiply(q.matrixWorld),c:q.material.color.clone()})});return merge(ps)};
      this.G.rocket=bake('kart_rocket',mat(0,.62,0,.95,.95,.95,0,Math.PI/2,0));
      this.G.banana=bake('kart_banana',mat(0,.02,0,.95,1.05,.95));
    });
  }
  resize(){const w=this.cv.clientWidth,h=this.cv.clientHeight;if(!w||!h||(w===this.w&&h===this.h&&this._pr===this.pr))return;this.w=w;this.h=h;this._pr=this.pr;this.r.setPixelRatio(this.pr);this.r.setSize(w,h,false);this.cam.aspect=w/h;this.cam.updateProjectionMatrix()}
  clear(g){for(const c of g.children.slice()){g.remove(c);if(c.isInstancedMesh)c.dispose();if(c.userData.own){c.geometry.dispose();const m=c.material;if(m.map&&c.userData.map)m.map.dispose();if(c.userData.map)m.dispose()}}}
  gap(n){return n<=6?2.15:n<=12?1.75:n<=20?1.4:n<=30?1.2:1.06}
  /* players:[{id,name,a(동물번호),c(색)}], L, objs */
  setup(players,L,objs){
    const n=players.length,lanes=Math.max(n,5),gap=this.gap(lanes);this.n=n;this.xs=clamp(1+(lanes-10)*.024,1,1.5);this.L=(L||400)*this.xs;this.g=gap; // 인원이 많으면 앞뒤 간격도 넓혀 그림
    this.W=lanes*gap;this.laneN=lanes;
    this.z=i=>-this.W/2+(i+.5+(lanes-n)/2)*gap;
    this.scale=lanes>30?.9:lanes>20?.95:1;
    if(this.wk!==lanes+'_'+this.L){this.wk=lanes+'_'+this.L;this.clear(this.world);this.buildWorld()}
    this.clear(this.actors);this.buildRunners(players,objs&&objs.length);this.buildObjs(objs||[]);this.fit.l=null;this.update(0,null);
  }
  add(g,geo,m,own=true,map=false){const o=new T.Mesh(geo,m);o.userData={own,map};o.frustumCulled=true;g.add(o);return o}
  text(txt,w,h,o={}){const c=document.createElement('canvas');c.width=o.cw||512;c.height=Math.round(c.width*h/w);const g=c.getContext('2d');if(o.bg){g.fillStyle=o.bg;g.fillRect(0,0,c.width,c.height)}
    g.fillStyle=o.fg||'#fff';g.textAlign='center';g.textBaseline='middle';let fs=c.height*(o.k||.62);g.font=`400 ${fs}px "Black Han Sans","Pretendard","Noto Sans KR",sans-serif`;const tw=g.measureText(txt).width;if(tw>c.width*.9){fs*=c.width*.9/tw;g.font=g.font.replace(/[\d.]+px/,fs+'px')}g.fillText(txt,c.width/2,c.height*.53);
    const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;return new T.MeshBasicMaterial({map:t,transparent:!o.bg,depthWrite:!!o.bg})}
  buildWorld(){
    const W=this.W,L=this.L,g=this.world,x0=-34,x1=L+44,len=x1-x0,cx=(x0+x1)/2,zf=-W/2,zn=W/2;let p=[];
    const flat=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),F=(x,y,z,w,d,c)=>p.push({geo:flat,m:mat(x,y,z,w,1,d),c});
    // 잔디 줄무늬와 트랙
    for(let x=x0-40,i=0;x<x1+40;x+=12,i++)F(x+6,-.03,0,12,220,i%2?'#7cc65b':'#89d066');
    for(let x=x0,i=0;x<x1;x+=10,i++)F(x+5,0,0,10,W+1.6,i%2?'#cf5138':'#d65a40');
    F(cx,.004,zf-.8,len,.22,'#fff');F(cx,.004,zn+.8,len,.22,'#fff');
    for(let i=0;i<=this.laneN;i++)F(cx,.008,zf+i*this.g,len,.075,'#ffe9e0');
    F(0,.012,0,.45,W+1.6,'#ffffff');
    const q=Math.max(1,W/Math.round(W/.8));for(let a=0;a<4;a++)for(let k=0;k*.8<W+1.6-.01;k++)F(L+.4+a*.8,.012,zf-.8+.4+k*.8,.8,.8,(a+k)%2?'#14263a':'#ffffff');
    this.add(g,merge(p),this.lam);p=[];
    // 펜스·관중석·깃발 (먼 쪽)
    const fc=['#0f7a5a','#ffd23f','#2b6cff','#ff7a1a','#e5383b'];
    for(let x=x0,i=0;x<x1;x+=8,i++)p.push(B(x+4,.6,zf-3,7.9,1.2,.18,fc[i%5]));
    for(let r=0;r<4;r++)p.push(B(cx,.6+r*.95,zf-6.2-r*1.7,len,1.2+r*1.9-.0,1.7,r%2?'#e8edf2':'#d5dde6'));
    for(let x=x0;x<x1;x+=16){p.push(tube([x,0,zf-3.2],[x,6.6,zf-3.2],.09,'#ffffff'));for(let k=0;k<12;k++){const u=(k+.5)/12,yy=6.4-Math.sin(u*Math.PI)*1.5;p.push({geo:cone,m:mat(x+u*16,yy,zf-3.2,.42,.8,.06,Math.PI),c:fc[k%5]})}}
    for(let x=x0;x<x1;x+=1.5)p.push(S(x,.35,zn+3.6,1,.62+.12*Math.sin(x*2.3),.75,Math.sin(x*5)>0?'#3f9e52':'#4bb05e'));
    for(let x=x0+3,i=0;x<x1;x+=6.5,i++){const z=zf-16-(i*37%11),h=2.6+(i*13%5)*.35;p.push(Y(x,1.2,z,.28,2.4,'#8a5a35'),S(x,h+1.2,z,1.8,1.9,1.8,i%3?'#46a856':'#59b95f'),S(x+.7,h+2.3,z,1.2,1.2,1.2,'#6cc96c'))}
    // 출발·결승 기둥과 풍선
    for(const[x,c1,c2]of[[0,'#2b6cff','#ffffff'],[L+1.6,'#e5383b','#ffd23f']])for(const z of[zf-1.7,zn+1.9]){p.push(Y(x,z<0?2.8:.7,z,.17,z<0?5.6:1.4,'#fff'));const top=z<0?5.8:1.6;for(let k=0;k<7;k++){const a=k*.9;p.push(S(x+Math.cos(a)*.5,top+Math.sin(a*1.7)*.45,z+Math.sin(a)*.45,.38,.44,.38,k%2?c1:c2))}}
    this.add(g,merge(p),this.lam);
    const sg=(t,x,y,z,w,h,o)=>{const m=this.add(g,new T.PlaneGeometry(w,h),this.text(t,w,h,o),true,true);m.position.set(x,y,z);return m};
    sg('출발',0,3.9,zf-1.6,4.6,1.7,{bg:'#2b6cff'});sg('결승',L+1.6,3.9,zf-1.6,4.6,1.7,{bg:'#e5383b',fg:'#ffd23f'});
    for(let x=30,i=0;x<L-10;x+=48,i++)sg(i%2?'끝날 때까지 몰라요':'두근두근 뽑기 레이스',x,.62,zf-2.88,12,1.06,{bg:'#14263a',fg:'#ffd23f',cw:1024,k:.7});
    for(let q=100;q<L/this.xs;q+=100)for(const zz of[zn+2.05]){const m=sg(q+'m 남음',L-q*this.xs,.05,zz,5,1.5,{fg:'#ffffff'});m.rotation.x=-Math.PI/2}
    // 관중 (줄마다 통째로 들썩)
    this.crowd=[];const cg=merge([S(0,.42,0,.36,.46,.3,'#ffffff'),S(0,1.05,0,.3,.3,.3,'#ffd9b8')]),pal=['#ff5fa2','#ffd23f','#2b6cff','#17a65b','#ff7a1a','#8e44ec','#ffffff','#10b5b5'].map(col);
    const SEG=40; // 40m씩 나눠 카메라 근처 관중만 그림
    for(let r=0;r<4;r++)for(let b=0;b*SEG<len;b++){const cnt=Math.floor(SEG/1.15),im=new T.InstancedMesh(cg,this.crM,cnt);im.frustumCulled=false;im.userData={cx:x0+b*SEG+SEG/2,r};
      for(let q=0;q<cnt;q++){const i=q+b*cnt,h=(Math.sin(i*12.9898+r*78.2)*43758.5)%1,on=Math.abs(h)>.22?1:0;im.setMatrixAt(q,mat(x0+b*SEG+q*(SEG/cnt)+h*.3,1.2+r*1.9,zf-6.2-r*1.7,on,on,on));im.setColorAt(q,pal[Math.abs(i*7+r*3+Math.floor(h*9))%8])}
      g.add(im);this.crowd.push(im)}
  }
  buildRunners(pl,objs){const n0=pl.length;
    this.runners=pl.map((p,i)=>({p,i,x:!objs&&n0>10?-(i%4)*(3+n0*.06):0,y:0,z:this.z(i),ph:i*1.7,yaw:0,st:'idle',tm:0,v:0,k:0}));
    const by={};this.runners.forEach(r=>{const id=ANIMALS[r.p.a][0];(by[id]=by[id]||[]).push(r)});this.batches=[];
    for(const id in by){const rs=by[id];rs.forEach((r,k)=>r.slot=k);
      const parts=this.sp[id].map(pt=>({pos:pt.pos,ims:pt.prims.map(q=>{const im=new T.InstancedMesh(q.g,q.j?this.jer:this.lam,rs.length);im.frustumCulled=false;if(q.j)rs.forEach((r,k)=>im.setColorAt(k,col(r.p.c)));this.actors.add(im);return im})}));
      this.batches.push({id,rs,parts})}
    const n=Math.max(1,pl.length);
    if(!this.shG){this.shG=new T.CircleGeometry(.62,20).rotateX(-Math.PI/2);this.shM=new T.MeshBasicMaterial({color:0x2a1210,transparent:true,opacity:.3,depthWrite:false})}
    this.sh=new T.InstancedMesh(this.shG,this.shM,n);this.sh.frustumCulled=false;this.actors.add(this.sh);
    this.rideB=new T.InstancedMesh(this.G.bike,this.lam,n);this.rideR=new T.InstancedMesh(this.G.rocket,this.lam,n);this.sh.count=this.rideB.count=this.rideR.count=pl.length;for(const m of[this.rideB,this.rideR]){m.frustumCulled=false;this.actors.add(m)}
    if(this.tagG)this.s.remove(this.tagG);this.tagG=new T.Group();this.s.add(this.tagG);
    for(const r of this.runners){r.tag=this.tag(r.p);r.em=new T.Sprite(new T.SpriteMaterial({depthTest:false,transparent:true}));r.em.visible=false;r.tag.renderOrder=10+r.i;r.em.renderOrder=60+r.i;this.tagG.add(r.tag,r.em)}
    this.crown=new T.Sprite(new T.SpriteMaterial({map:this.emoji('👑'),depthTest:false,transparent:true}));this.crown.renderOrder=120;this.crown.visible=false;this.tagG.add(this.crown);
  }
  tag(p){const key=p.id+p.name+p.c;let s=this.tags.get(key);if(!s){
      const c=document.createElement('canvas'),g=c.getContext('2d'),f='700 46px Pretendard,"Noto Sans KR","Noto Sans CJK KR",sans-serif';g.font=f;const w=Math.ceil(g.measureText(p.name).width)+40;c.width=w;c.height=64;
      g.font=f;g.fillStyle='#fff';rr(g,0,0,w,64,20);g.fill();g.fillStyle=p.c;rr(g,4,4,w-8,56,16);g.fill();g.fillStyle='#14263ab0';rr(g,4,4,w-8,56,16);g.fill();g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(p.name,w/2,35);g.fillStyle=p.c;rr(g,4,52,w-8,8,4);g.fill();
      const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.generateMipmaps=false;t.minFilter=T.LinearFilter;s=new T.Sprite(new T.SpriteMaterial({map:t,depthTest:false,transparent:true}));s.userData.ar=w/64;s.center.set(.5,0);if(this.tags.size>200)this.tags.clear();this.tags.set(key,s)}return s}
  emoji(ch){let t=this.emo.get(ch);if(!t){const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d');g.font='72px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(ch,48,53);t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;this.emo.set(ch,t)}return t}
  say(i,ch,sec=1.3){const r=this.runners[i];if(!r)return;r.em.material.map=this.emoji(ch);r.em.material.needsUpdate=true;r.emT=sec;r.em0=sec}
  buildObjs(objs){
    this.objs={};for(const o of objs){(this.objs[o.k]=this.objs[o.k]||[]).push(o);o.sx=(o.x+(o.k==='hurdle'?1.7:.7))*this.xs;o.pz=this.z(o.lane)}
    this.oim={};for(const k in this.objs){const im=new T.InstancedMesh(this.G[k],this.lam,this.objs[k].length);im.frustumCulled=false;this.actors.add(im);this.oim[k]=im}
  }
  initFx(){const N=420,g=new T.IcosahedronGeometry(1,0);this.fxN=N;this.fx=new T.InstancedMesh(g,new T.MeshBasicMaterial(),N);this.fx.frustumCulled=false;this.s.add(this.fx);this.ps=Array.from({length:N},()=>({l:0}));this.fi=0;const z=mat(0,-99,0,0,0,0);for(let i=0;i<N;i++){this.fx.setMatrixAt(i,z);this.fx.setColorAt(i,col('#fff'))}}
  puff(x,y,z,n,cs,sp=3,up=3,size=.16,grav=9){for(let k=0;k<n;k++){const i=this.fi=(this.fi+1)%this.fxN,p=this.ps[i],a=Math.random()*6.28,s=Math.random()*sp;Object.assign(p,{x,y,z,vx:Math.cos(a)*s,vy:up*(.4+Math.random()*.8),vz:Math.sin(a)*s,l:.5+Math.random()*.6,s:size*(.6+Math.random()*.8),g:grav});p.L=p.l;this.fx.setColorAt(i,col(cs[k%cs.length]));this.fx.instanceColor.needsUpdate=true}}
  stepFx(dt){const tm=this.m,Z=this._z||(this._z=mat(0,-99,0,0,0,0));
    for(let i=0;i<this.fxN;i++){const p=this.ps[i];if(p.l<=0)continue;p.l-=dt;if(p.l<=0){this.fx.setMatrixAt(i,Z);continue}p.vy-=p.g*dt;p.x+=p.vx*dt;p.y=Math.max(.05,p.y+p.vy*dt);p.z+=p.vz*dt;const s=p.s*Math.min(1,p.l/p.L*1.6);this.fx.setMatrixAt(i,tm.makeScale(s,s,s).setPosition(p.x,p.y,p.z))}
    this.fx.instanceMatrix.needsUpdate=true;}
  event(e){const r=this.runners[e.i];if(!r)return;const x=r.x,z=r.z;
    if(EMOJI[e.k])this.say(e.i,EMOJI[e.k],e.k==='sleep'?1.9:1.2);
    if(e.k==='trip'||e.k==='crash')this.puff(x+.8,.4,z,9,['#f7e3c8','#ffffff','#ffd23f']);
    else if(e.k==='smash')this.puff(x+1,1,z,10,['#ffffff','#e5383b']);
    else if(e.k==='mud')this.puff(x+.4,.2,z,10,['#6b4326','#8d5f39'],3,4);
    else if(e.k==='fly')this.puff(x,.3,z,9,['#ffd23f','#ff7a1a']);
    else if(e.k==='bike'||e.k==='rocket'||e.k==='sprint')this.puff(x,.8,z,7,['#ffd23f','#ffffff','#10b5b5']);
    else if(e.k==='slip')this.puff(x,.3,z,6,['#ffe14d']);
    else if(e.k==='finish'&&e.rank<=3)this.puff(this.L+1,3.5,z,36,['#e5383b','#ffd23f','#2b6cff','#17a65b','#ff5fa2'],6,6,.14,6);
  }
  /* 자세 → 부위별 행렬 */
  pose(r,dt){
    const t=this.time,u=r.dur?clamp(1-r.tm/r.dur,0,1):0,v=r.v,o={y:0,lx:0,lz:0,yaw:0,aL:[0,-.2],aR:[0,.2],gL:0,gR:0,kL:0,kR:0,h:[0,0,0]};
    const run=(k,lean)=>{r.ph+=dt*(5+k*9.5);const s=Math.sin(r.ph),c=Math.cos(r.ph),am=.72*Math.min(1.1,.25+k);o.lx=lean;o.aL=[s*am*1.35-.2,-.2];o.aR=[-s*am*1.35-.2,.2];o.gL=-s*am-lean;o.gR=s*am-lean;o.kL=.19*Math.max(0,c);o.kR=.19*Math.max(0,-c);o.h=[-lean*.5,.07*s,.045*c];o.y=.1*Math.abs(c)-.05};
    const k=v/8.6;
    switch(r.st){
      case'jump':{const j=Math.sin(Math.PI*Math.pow(u,.75));o.y=1.45*j;o.lx=.3*j;o.gL=-1.35*j;o.gR=1.05*j;o.aL=[-2.2*j,-.5];o.aR=[-1.1*j,.6];break}
      case'trip':{const a=u<.16?ease(u/.16):u<.7?1:1-ease((u-.7)/.3);o.lx=1.5*a;o.y=-.55*a+(u<.16?.5*Math.sin(u/.16*Math.PI):0);o.aL=[-2.7*a,-.35];o.aR=[-2.5*a,.35];o.gL=.15*a+.25*Math.sin(t*16)*a;o.gR=-.05+.25*Math.sin(t*16+2)*a;o.h=[-.45*a,0,0];break}
      case'fly':{o.y=3.1*Math.sin(Math.PI*u);o.lx=Math.PI*2*ease(clamp((u-.12)/.7,0,1));o.aL=[-2.7,-.6];o.aR=[-2.7,.6];o.gL=-.9;o.gR=-.7;break}
      case'slip':{o.yaw=Math.PI*4*ease(u);o.lx=-.5*Math.sin(Math.PI*u);o.y=.25*Math.abs(Math.sin(u*9));o.aL=[-.6+Math.sin(t*22),-1.6];o.aR=[-.6-Math.sin(t*22),1.6];o.gL=-.8;o.gR=.35;break}
      case'mud':run(.55,.3);o.y-=.14;break;
      case'sleep':{const a=u<.14?ease(u/.14):u<.86?1:1-ease((u-.86)/.14);o.lx=-1.45*a;o.y=-.52*a+.03*Math.sin(t*4)*a;o.aL=[0,-.9*a];o.aR=[0,.9*a];o.gL=-.1*a;o.h=[.1*a,0,.18*Math.sin(t*2)*a];break}
      case'bike':{r.ph+=dt*12;const s=Math.sin(r.ph);o.y=.6;o.lx=.3;o.gL=-1+.55*s;o.gR=-1-.55*s;o.aL=[-1.35,-.05];o.aR=[-1.35,.05];o.h=[-.2,0,.04*s];if(r.hop){const h=clamp((t-r.hop)/.5,0,1);o.y+=1.2*Math.sin(Math.PI*h);if(h>=1)r.hop=0}break}
      case'rocket':{const a=Math.min(1,u*7,(1-u)*7);o.y=1.0*a+.08*Math.sin(t*20);o.lx=1.2*a;o.aL=[-1.7*a,-.2];o.aR=[-1.7*a,.2];o.gL=.25*Math.sin(t*18);o.gR=-o.gL;o.h=[-.75*a,0,0];break}
      case'sprint':run(1.45,.32);break;
      case'run':run(clamp(k,0,1.4),.11+.05*k);break;
      case'done':if(v>.8){run(k,.1);break}
        {const f=t*7+r.i,h=Math.abs(Math.sin(f));if((r.rank||9)<=3){o.y=.55*h;o.aL=[-.5,-2.4+.2*Math.sin(f)];o.aR=[-.5,2.4-.2*Math.sin(f)]}else{o.y=.12*h;o.aL=[0,-.3];o.aR=[-.3,2.3+.3*Math.sin(f)]}o.yaw=-Math.PI/2*.8*Math.min(1,r.turn=(r.turn||0)+dt*2.5);break}
      default:{const f=t*2.6+r.i*1.3;o.y=.03*Math.sin(f*1.5);o.yaw=-.75;const w=Math.sin(f*.35+r.i)>.45;o.aL=[.1*Math.sin(f),-.22];o.aR=w?[-.2,2.3+.35*Math.sin(t*9)]:[-.1*Math.sin(f),.22];o.h=[.03*Math.sin(f),.12*Math.sin(f*.6),0];if(r.pop>0){r.pop-=dt;o.y+=1.6*Math.abs(Math.sin(r.pop*5.2))*Math.min(1,r.pop)}}
      case'ready':if(r.st==='ready'){o.lx=.42;o.y=-.06+.02*Math.sin(t*5+r.i);o.aL=[-1.1,-.15];o.aR=[.8,.15];o.gL=-.75;o.gR=.35;o.h=[-.3,0,0]}
    }
    return o;
  }
  update(dt,race,order){
    this.time+=dt;const t=this.time;
    if(race)for(const r of this.runners){const p=race.p[r.i];r.x=p.x*this.xs;r.v=p.v;r.tm=p.tm;r.dur=DR.DUR[p.st];if(p.hop&&p.hop!==r._hop){r._hop=p.hop;r.hop=t}r.st=p.st;r.rank=p.fin?race.order.indexOf(p.i)+1:0}
    this.camera(dt);
    // 캐릭터
    const A=this._A||(this._A={r:new M4(),l:new M4(),p:new M4(),q:new Q(),e:new EU(),v:new V3(),s:new V3(),o:new V3(1,1,1),t:new M4()});
    const zero=this._0||(this._0=mat(0,-50,0,0,0,0)),sc=this.scale;
    for(const b of this.batches){for(const r of b.rs){
        const o=this.pose(r,dt);r.y=o.y;
        A.r.compose(A.v.set(r.x,Math.max(o.y,-.7)*sc,r.z),A.q.setFromEuler(A.e.set(0,Math.PI/2+o.yaw,0)),A.s.set(sc,sc,sc));
        A.l.compose(A.v.set(0,.95,0),A.q.setFromEuler(A.e.set(o.lx,0,o.lz)),A.o);A.t.makeTranslation(0,-.95,0);A.r.multiply(A.l).multiply(A.t);
        const rot=[null,o.h,[o.aL[0],0,o.aL[1]],[o.aR[0],0,o.aR[1]],[o.gL,0,0],[o.gR,0,0]];
        b.parts.forEach((pt,k)=>{let m=A.r;if(k){A.v.copy(pt.pos);if(k===4)A.v.y+=o.kL;if(k===5)A.v.y+=o.kR;const e=rot[k];A.p.compose(A.v,A.q.setFromEuler(A.e.set(e[0],e[1],e[2])),A.o);m=A.p.premultiply(A.r)}for(const im of pt.ims)im.setMatrixAt(r.slot,m)});
        const h=clamp(1-o.y*.18,.4,1)*sc;this.sh.setMatrixAt(r.i,A.t.makeScale(h*1.1,1,h*.8).setPosition(r.x,.02,r.z));
        this.rideB.setMatrixAt(r.i,r.st==='bike'?A.t.makeScale(sc,sc,sc).setPosition(r.x,Math.max(0,o.y-.6),r.z):zero);
        this.rideR.setMatrixAt(r.i,r.st==='rocket'?A.t.makeScale(sc,sc,sc).setPosition(r.x,Math.max(0,o.y-.45),r.z):zero);
        if(r.st==='rocket'&&Math.random()<dt*40)this.puff(r.x-1,.9,r.z,1,[Math.random()<.5?'#ff7a1a':'#ffd23f'],.6,.4,.2,0);
        else if((r.st==='sprint'||r.st==='run')&&r.v>7&&Math.random()<dt*(r.st==='sprint'?14:2.2))this.puff(r.x-.4,.12,r.z,1,['#efc9ab'],.5,.7,.13,1);
      }for(const pt of b.parts)for(const im of pt.ims)im.instanceMatrix.needsUpdate=true}
    for(const m of[this.sh,this.rideB,this.rideR])m.instanceMatrix.needsUpdate=true;
    // 장애물·아이템
    const rt=race?race.t:0;
    for(const k in this.objs){const im=this.oim[k];this.objs[k].forEach((o,i)=>{let m;
        if(k==='hurdle'){const f=o.hit!=null?clamp((rt-o.hit-.1)*5,0,1):0;m=mat(o.sx+f*.3,.03,o.pz,1,1,Math.min(1,this.g*.9),0,0,-f*1.5)}
        else if(k==='pad'){const f=o.got!=null?clamp((rt-o.got)*4,0,1):1;m=mat(o.sx,0,o.pz,1,1+.9*Math.sin(f*Math.PI)*(o.got!=null?1:0),1)}
        else if(k==='mud')m=mat(o.sx,.01,o.pz,1,1,Math.min(1.2,this.g*.95));
        else if(o.got!=null)m=zero;
        else if(k==='banana')m=mat(o.sx,.02,o.pz,1,1,1,0,o.lane*1.3,0);
        else if(k==='pillow')m=mat(o.sx,.02,o.pz);
        else m=mat(o.sx,.12+.12*Math.sin(t*3+i),o.pz,.95,.95,.95,0,k==='rocket'?0:.25*Math.sin(t*1.6+i),k==='rocket'?.35:0);
        im.setMatrixAt(i,m)});im.instanceMatrix.needsUpdate=true}
    // 이름표: 화면에서 늘 같은 크기
    const px=this.n<=12?32:this.n<=20?27:this.n<=30?23:21,H=this.h||600,tan=Math.tan(this.cam.fov*Math.PI/360),f=this._f;
    const lab=[];const lead=order&&order.length?order[0]:-1;this.crown.visible=false;
    for(const r of this.runners){const top=(r.y>0?r.y:r.y*.3)*sc+(r.p.a===2?3.35:2.75)*sc;A.v.set(r.x,top,r.z);const d=A.v.clone().sub(this.cam.position).dot(f),w=2*d*tan/H,hh=px*w;
      r.tag.scale.set(hh*r.tag.userData.ar,hh,1);
      {const q=A.v.clone().project(this.cam);lab.push({r,w,hh,top,X:q.x*this.w/2,Y:q.y*H/2,W:px*r.tag.userData.ar})}}
    // 이름표끼리 겹치면 위로 살짝 밀어 올림 (아래쪽 레인부터 자리를 잡음)
    lab.sort((a,b)=>a.Y-b.Y);const up=this.cam.up;
    lab.forEach((a,i)=>{let y=a.Y,go=true,g=0;while(go&&g++<12){go=false;for(let j=0;j<i;j++){const b=lab[j];if(Math.abs(a.X-b.X)<(a.W+b.W)/2+2&&y<b.y+px+1&&y+px+1>b.y){y=b.y+px+2;go=true}}}
      a.y=Math.min(y,H/2-px-2);const r=a.r,off=a.y-a.Y;r.lo=mix(r.lo||0,off,1-Math.exp(-dt*14));a.r=r});
    for(const{r,w,hh,top}of lab){A.v.set(r.x,top,r.z).addScaledVector(up,r.lo*w);const bx=A.v.x,by=A.v.y,bz=A.v.z;r.tag.position.copy(A.v);
      if(r.emT>0){r.emT-=dt;r.em.visible=true;const s=px*1.55*w*Math.min(1,(r.em0-r.emT)*7+.3);r.em.scale.set(s,s,1);r.em.position.set(bx,by,bz).addScaledVector(up,hh+s*.5)}else r.em.visible=false;
      if(r.i===lead){const s=px*1.35*w;this.crown.visible=!r.em.visible;this.crown.scale.set(s,s,1);this.crown.position.set(bx,by,bz).addScaledVector(up,hh+s*.42)}}
    // 입자
    this.stepFx(dt);
    for(const c of this.crowd){c.visible=Math.abs(c.userData.cx-this.mid)<85;c.position.y=Math.abs(Math.sin(t*(race?6:2.6)+c.userData.r*1.1))*(race?.28:.1)}
  }
  /* 중계 카메라: 모든 참가자(발끝~이름표)가 화면 안에 들어오는 가장 가까운 자리를 매 순간 계산 */
  camera(dt){
    this.resize();const n=this.laneN,k=clamp((n-6)/30,0,1),pitch=mix(.50,.74,k),yaw=mix(.56,.34,k);
    const off=new V3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)),f=this._f=off.clone().negate(),R=new V3(Math.cos(yaw),0,-Math.sin(yaw)),U=new V3().crossVectors(R,f);
    const W=this.w||1280,H=this.h||720,ty0=Math.tan(this.cam.fov*Math.PI/360),px=this.n<=12?32:27,mx=Math.min(W*.12,74),mt=px*2.7+10,mb=16;
    const tx=ty0*this.cam.aspect*(1-2*mx/W),cy=(mb-mt)/H,ty=ty0*(1-(mt+mb)/H); // 위쪽은 이름표 자리만큼 더 비움
    let a=1e9,b=-1e9;for(const r of this.runners){a=Math.min(a,r.x);b=Math.max(b,r.x)}if(a>b)a=b=0;
    const mid=this.mid=(a+b)/2,half=Math.max((b-a)/2,n<=6?6.5:8.5);
    let A=-1e9,Bx=-1e9,C=-1e9,D=-1e9;const v=new V3(),tyOff=cy*ty0;
    const eat=(x,y,z)=>{v.set(x-mid,y,z);const X=v.dot(R),Yy=v.dot(U),Z=v.dot(f);A=Math.max(A,X-tx*Z);Bx=Math.max(Bx,-X-tx*Z);C=Math.max(C,Yy-(tyOff+ty)*Z);D=Math.max(D,-Yy+(tyOff-ty)*Z)};
    const z0=this.runners.length?this.runners[0].z:0,z1=this.runners.length?this.runners[this.runners.length-1].z:0;
    for(const r of this.runners){eat(r.x,0,r.z);eat(r.x,2.9*this.scale+Math.max(0,r.y),r.z)}
    for(const s of[-1,1])for(const z of[z0,z1]){eat(mid+s*half,0,z);eat(mid+s*half,2.6,z)}
    // 필요하면 즉시 넓히고, 좁힐 때는 천천히 → 누구도 화면 밖으로 나가지 않음
    const F=this.fit,want={l:A,r:Bx,t:C,b:D};
    if(F.l==null)Object.assign(F,want);else for(const q in want)F[q]=want[q]>F[q]?want[q]:mix(F[q],want[q],1-Math.exp(-dt*.9));
    const depX=-(F.l+F.r)/(2*tx),depY=-(F.t+F.b)/(2*ty),Z=Math.min(depX,depY);
    // y: Yy-(o+t)Z<=cy-(o+t)cz , -Yy+(o-t)Z<=-cy+(o-t)cz
    const X=(F.l-F.r)/2,lo=F.t+(tyOff+ty)*Z,hi=-F.b+(tyOff-ty)*Z,Yc=(lo+hi)/2;
    const c=this.cam;c.position.set(mid,0,0).addScaledVector(R,X).addScaledVector(U,Yc).addScaledVector(f,Z);
    c.up.copy(U);c.lookAt(v.copy(c.position).add(f));c.updateMatrixWorld();
  }
  render(){if(this.fx.parent!==this.s)this.s.add(this.fx);this.r.render(this.s,this.cam)}
  /* 점검용: 화면 밖으로 나간 참가자 수 */
  outside(){const v=new V3();let k=0;for(const r of this.runners)for(const y of[0,2.6*this.scale]){v.set(r.x,y+Math.max(0,r.y),r.z).project(this.cam);if(Math.abs(v.x)>1||Math.abs(v.y)>1){k++;break}}return k}
  adapt(ms){this._ms=mix(this._ms||16,ms,.05);if(this._ms>27&&this.pr>.75&&(this._c=(this._c||0)+1)>45){this.pr=Math.max(.75,this.pr-.25);this._c=0}}
}
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
window.StageKit={col,mat,merge,box,cyl,ball,rr,clamp,mix};window.RaceStage=Stage;window.ANIMALS=ANIMALS;
})();
