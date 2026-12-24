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
    r.outputEncoding=T.sRGBEncoding;r.setClearColor(col('#0b1130'));
    this.pr=Math.min(devicePixelRatio||1,1.5);r.setPixelRatio(this.pr);
    const s=this.s=new T.Scene();this.cam=new T.PerspectiveCamera(26,16/9,1,400);
    s.add(new T.HemisphereLight(col('#a9c2ff'),col('#2a1d55'),.34));
    const sun=new T.DirectionalLight(col('#fff0d8'),1.12);sun.position.set(14,30,22);s.add(sun);
    s.environment=this.env=studio(r);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.1;
    sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.04;sun.shadow.radius=3;s.add(sun.target);this.sun=sun;{const k=new T.DirectionalLight(col('#6f8dff'),.75);k.position.set(-20,16,-30);s.add(k)}s.fog=new T.Fog(col('#0b1130'),70,150);
    this.lam=new T.MeshStandardMaterial({vertexColors:true,roughness:.58,envMapIntensity:.3});this.jer=new T.MeshStandardMaterial({color:0xffffff,roughness:.45,envMapIntensity:.35});
    this.crM=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,envMapIntensity:.25}); // 줄마다 다른 색을 쓰는 재질은 따로 둬야 함
    this.world=new T.Group();s.add(this.world);this.actors=new T.Group();s.add(this.actors);
    this.post=new Post(r);this.tagS=new T.Scene();this.G=props();this.tags=new Map();this.emo=new Map();this.runners=[];this.time=0;
    this.fit={l:null};this.m=new M4();this.initFx();
  }
  load(){
    const L=new T.GLTFLoader(),get=u=>new Promise((ok,no)=>L.load(u,ok,undefined,no));
    return Promise.all([get('assets/animals_lite.glb'),get('assets/kart_items.glb'),get('assets/raceparts.glb')]).then(([a,k,rp])=>{
      this.sp={};
      for(const[id]of ANIMALS){const o=this.sp[id]=[];
        for(const suf of PARTS){const nd=a.scene.getObjectByName((suf?id:'animal_'+id)+suf);
          const names=PARTS.slice(1).map(x=>id+x),pr=nd.isMesh?[nd]:nd.children.filter(c=>c.isMesh&&!names.includes(c.name));
          const list=pr.concat(nd.isMesh?nd.children.filter(c=>c.isMesh&&!names.includes(c.name)):[]);
          o.push({pos:suf?nd.position.clone():new V3(),prims:list.map(q=>({g:q.geometry,j:/Jersey/.test(q.material.name)}))})}}
      rp.scene.updateMatrixWorld(true);for(const n of['hurdle','pad','bike','pillow']){const ps=[];rp.scene.getObjectByName(n).traverse(q=>{if(q.isMesh)ps.push({geo:q.geometry,m:q.matrixWorld,c:q.material.color.clone()})});this.G[n]=merge(ps)}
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
  /* 야간 경기장 */
  buildWorld(){
    const W=this.W,L=this.L,g=this.world,x0=-40,x1=L+50,len=x1-x0,cx=(x0+x1)/2,zf=-W/2,zn=W/2;let p=[],e=[];
    const flat=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),F=(x,y,z,w,d,c,a=p)=>a.push({geo:flat,m:mat(x,y,z,w,1,d),c}),hot=(h,k)=>col(h).multiplyScalar(k);
    if(!this.trM){this.trM=new T.MeshStandardMaterial({vertexColors:true,roughness:.34,metalness:.05,envMapIntensity:.55});this.emM=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:true});
      const c=document.createElement('canvas');c.width=c.height=128;const q=c.getContext('2d'),k=q.createRadialGradient(64,64,0,64,64,64);k.addColorStop(0,'rgba(255,255,255,1)');k.addColorStop(.5,'rgba(255,255,255,.35)');k.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=k;q.fillRect(0,0,128,128);this.glT=new T.CanvasTexture(c)}
    // 바닥
    for(let x=x0-60,i=0;x<x1+60;x+=12,i++)F(x+6,-.05,0,12,240,i%2?'#12304a':'#143753');
    this.add(g,merge(p),this.lam).receiveShadow=true;p=[];
    for(let x=x0,i=0;x<x1;x+=10,i++)F(x+5,0,0,10,W+1.8,i%2?'#33237a':'#3a298a');
    F(0,.012,0,.5,W+1.6,'#ffffff');for(let a=0;a<4;a++)for(let k=0;k*.8<W+1.6-.01;k++)F(L+.4+a*.8,.014,zf-.8+.4+k*.8,.8,.8,(a+k)%2?'#10142e':'#ffffff');
    this.add(g,merge(p),this.trM).receiveShadow=true;p=[];
    for(let i=0;i<=this.laneN;i++)F(cx,.01,zf+i*this.g,len,.055,'#b9a8ff');
    // 빛나는 트랙 테두리와 화살표 무늬
    for(const z of[zf-.95,zn+.95])e.push({geo:box,m:mat(cx,.07,z,len,.14,.16),c:hot('#39d5ff',1.7)});
    for(let x=12;x<L-6;x+=24)for(let k=0;k<3;k++)for(const s of[-1,1])F(x+k*1.1,.013,s*W*.12,.34,W*.27,'#5a3fbd');
    this.add(g,merge(p),this.trM).receiveShadow=true;p=[];
    // 전광판 울타리
    const fc=['#ff3d7f','#ff9a1f','#23d3b5','#3f8cff','#a259ff'];
    for(let x=x0,i=0;x<x1;x+=8,i++){p.push(B(x+4,.75,zf-3,7.9,1.5,.3,'#161c40'));e.push(B(x+4,.75,zf-2.83,7.5,1.05,.04,hot(fc[i%5],.62)));e.push(B(x+4,1.44,zf-2.82,7.7,.09,.05,hot(fc[i%5],2)))}
    // 관중석
    for(let r=0;r<5;r++)p.push(B(cx,.6+r*.95,zf-6.2-r*1.7,len,1.2+r*1.9,1.7,r%2?'#262c5e':'#2c3369'));
    for(let r=0;r<5;r++)e.push(B(cx,1.22+r*1.9,zf-5.36-r*1.7,len,.05,.05,hot('#5a6bff',.9)));
    // 조명탑
    for(let x=x0+12;x<x1;x+=34){p.push(tube([x,0,zf-16],[x,17,zf-16],.28,'#3a427c'));p.push(B(x,17.5,zf-15.8,6,2.6,.5,'#262c5e',.35));for(let a=0;a<4;a++)for(let b=0;b<2;b++)e.push({geo:ball,m:mat(x-2.1+a*1.4,16.9+b*1.15,zf-15.4,.45,.45,.25),c:hot('#fff3d6',3.2)})}
    // 전구 줄
    for(let x=x0;x<x1;x+=16){p.push(tube([x,0,zf-3.6],[x,6.8,zf-3.6],.09,'#8f9ad8'));for(let k=0;k<11;k++){const u=k/11;e.push({geo:ball,m:mat(x+u*16,6.7-Math.sin(u*Math.PI)*1.6,zf-3.6,.17,.2,.17),c:hot(k%2?'#ffd27a':'#ff8fb8',2.1)})}}
    // 앞쪽 난간
    p.push(B(cx,.75,zn+3.4,len,.1,.12,'#aab4ec'));for(let x=x0;x<x1;x+=3){p.push(B(x,.38,zn+3.4,.1,.75,.1,'#7c87c9'))}e.push(B(cx,.1,zn+3.4,len,.1,.1,hot('#ff3d7f',1.6)));
    // 출발·결승 문
    for(const[x,c]of[[0,'#39d5ff'],[L+1.6,'#ffc531']]){for(const z of[zf-1.9,zn+1.9]){const h=z<0?7.4:1.5;p.push(B(x,h/2,z,.7,h,.7,'#202650'));e.push(B(x+.37,h/2,z,.05,h*.9,.16,hot(c,2)));e.push(B(x,h/2,z+.37,.16,h*.9,.05,hot(c,2)))}}
    {const o=this.add(g,merge(p),this.lam);o.castShadow=o.receiveShadow=true}this.add(g,merge(e),this.emM);
    // 바닥에 떨어지는 조명 웅덩이
    {const n=Math.ceil(len/22),im=new T.InstancedMesh(flat,new T.MeshBasicMaterial({map:this.glT,color:col('#8fa6ff'),transparent:true,opacity:.07,blending:T.AdditiveBlending,depthWrite:false}),n);im.frustumCulled=false;for(let i=0;i<n;i++)im.setMatrixAt(i,mat(x0+i*22+6,.03,(i%2?1:-1)*W*.14,30,1,W*.95+6));g.add(im)}
    const sg=(t,x,y,z,w,h,o)=>{const m=this.add(g,new T.PlaneGeometry(w,h),this.text(t,w,h,o),true,true);m.material.toneMapped=false;if(o.hot)m.material.color.setScalar(o.hot);m.position.set(x,y,z);return m};
    sg('출발',.0,5.6,zf-1.5,5,1.9,{bg:'#10142e',fg:'#7fe6ff',hot:1.35});sg('결승',L+1.6,5.6,zf-1.5,5,1.9,{bg:'#10142e',fg:'#ffd23f',hot:1.35});
    for(let x=30,i=0;x<L-10;x+=48,i++)sg(i%2?'끝날 때까지 몰라요':'두근두근 뽑기 레이스',x,.76,zf-2.74,13,1.22,{bg:'#0c1030',fg:'#ffe27a',cw:1024,k:.72,hot:1.2});
    for(let q=100;q<L/this.xs;q+=100){const m=sg(q+'m 남음',L-q*this.xs,.06,zn+2.1,5,1.5,{fg:'#b9c6ff'});m.rotation.x=-Math.PI/2}
    // 관중
    this.crowd=[];const cg=merge([S(0,.42,0,.36,.46,.3,'#ffffff'),S(0,1.05,0,.3,.3,.3,'#ffd9b8')]),pal=['#ff5fa2','#ffc531','#4f8dff','#27c98f','#ff8a3a','#a259ff','#e9ecff','#2fd0d6'].map(col),SEG=40;
    for(let r=0;r<5;r++)for(let b=0;b*SEG<len;b++){const cnt=Math.floor(SEG/1.05),im=new T.InstancedMesh(cg,this.crM,cnt);im.frustumCulled=false;im.userData={cx:x0+b*SEG+SEG/2,r};
      for(let q=0;q<cnt;q++){const i=q+b*cnt,h=(Math.sin(i*12.9898+r*78.2)*43758.5)%1,on=Math.abs(h)>.12?1:0;im.setMatrixAt(q,mat(x0+b*SEG+q*(SEG/cnt)+h*.3,1.2+r*1.9,zf-6.2-r*1.7,on,on,on));im.setColorAt(q,pal[Math.abs(i*7+r*3+Math.floor(h*9))%8])}
      g.add(im);this.crowd.push(im)}
    // 관중석 휴대폰 불빛
    const N=Math.floor(len/2.2);this.fl=new T.InstancedMesh(ball,new T.MeshBasicMaterial({color:col('#ffffff').multiplyScalar(2.6),toneMapped:false}),N);this.fl.frustumCulled=false;this.flP=Array.from({length:N},(_,i)=>{const r=i*7%5;return[x0+i*2.2,2.6+r*1.9,zf-5.7-r*1.7,Math.sin(i*91.7)*50]});g.add(this.fl);
  }
  buildRunners(pl,objs){const n0=pl.length;
    this.runners=pl.map((p,i)=>({p,i,x:!objs&&n0>10?-(i%4)*(3+n0*.06):0,y:0,z:this.z(i),ph:i*1.7,yaw:0,st:'idle',tm:0,v:0,k:0}));
    const by={};this.runners.forEach(r=>{const id=ANIMALS[r.p.a][0];(by[id]=by[id]||[]).push(r)});this.batches=[];
    for(const id in by){const rs=by[id];rs.forEach((r,k)=>r.slot=k);
      const parts=this.sp[id].map(pt=>({pos:pt.pos,ims:pt.prims.map(q=>{const im=new T.InstancedMesh(q.g,q.j?this.jer:this.lam,rs.length);im.frustumCulled=false;im.castShadow=im.receiveShadow=true;if(q.j)rs.forEach((r,k)=>im.setColorAt(k,col(r.p.c)));this.actors.add(im);return im})}));
      this.batches.push({id,rs,parts})}
    const n=Math.max(1,pl.length);
    if(!this.shG){this.shG=new T.CircleGeometry(.62,20).rotateX(-Math.PI/2);this.shM=new T.MeshBasicMaterial({color:0x2a1210,transparent:true,opacity:.3,depthWrite:false})}
    this.sh=new T.InstancedMesh(this.shG,this.shM,n);this.sh.frustumCulled=false;this.actors.add(this.sh);
    this.rideB=new T.InstancedMesh(this.G.bike,this.lam,n);this.rideR=new T.InstancedMesh(this.G.rocket,this.lam,n);this.sh.count=this.rideB.count=this.rideR.count=pl.length;for(const m of[this.rideB,this.rideR]){m.frustumCulled=false;m.castShadow=true;this.actors.add(m)}
    this.sh.visible=false;
    if(this.tagG)this.tagS.remove(this.tagG);this.tagG=new T.Group();this.tagS.add(this.tagG);
    for(const r of this.runners){r.tag=this.tag(r.p);r.em=new T.Sprite(new T.SpriteMaterial({depthTest:false,transparent:true,toneMapped:false}));r.em.visible=false;r.tag.renderOrder=10+r.i;r.em.renderOrder=60+r.i;this.tagG.add(r.tag,r.em)}
    this.crown=new T.Sprite(new T.SpriteMaterial({map:this.emoji('👑'),depthTest:false,transparent:true,toneMapped:false}));this.crown.renderOrder=120;this.crown.visible=false;this.tagG.add(this.crown);
  }
  tag(p){const key=p.id+p.name+p.c;let s=this.tags.get(key);if(!s){
      const c=document.createElement('canvas'),g=c.getContext('2d'),f='700 46px Pretendard,"Noto Sans KR","Noto Sans CJK KR",sans-serif';g.font=f;const w=Math.ceil(g.measureText(p.name).width)+64;c.width=w;c.height=64;
      g.font=f;g.fillStyle='rgba(12,20,32,.86)';rr(g,0,2,w,60,30);g.fill();g.fillStyle=p.c;g.beginPath();g.arc(25,32,11,0,7);g.fill();g.fillStyle='#fff';g.textAlign='left';g.textBaseline='middle';g.fillText(p.name,43,34);
      const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.generateMipmaps=false;t.minFilter=T.LinearFilter;s=new T.Sprite(new T.SpriteMaterial({map:t,depthTest:false,transparent:true,toneMapped:false}));s.userData.ar=w/64;s.center.set(.5,0);if(this.tags.size>200)this.tags.clear();this.tags.set(key,s)}return s}
  emoji(ch){let t=this.emo.get(ch);if(!t){const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d');g.font='72px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(ch,48,53);t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;this.emo.set(ch,t)}return t}
  say(i,ch,sec=1.3){const r=this.runners[i];if(!r)return;r.em.material.map=this.emoji(ch);r.em.material.needsUpdate=true;r.emT=sec;r.em0=sec}
  buildObjs(objs){
    this.objs={};for(const o of objs){(this.objs[o.k]=this.objs[o.k]||[]).push(o);o.sx=(o.x+(o.k==='hurdle'?1.7:.7))*this.xs;o.pz=this.z(o.lane)}
    this.oim={};for(const k in this.objs){const im=new T.InstancedMesh(this.G[k],this.lam,this.objs[k].length);im.frustumCulled=false;im.castShadow=k!=='mud';im.receiveShadow=true;this.actors.add(im);this.oim[k]=im}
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
    this.flP.forEach((q,i)=>{const k=Math.pow(Math.max(0,Math.sin(t*1.7+q[3])),24)*.17;A.t.makeScale(k,k,k).setPosition(q[0],q[1],q[2]);this.fl.setMatrixAt(i,A.t)});this.fl.instanceMatrix.needsUpdate=true;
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
    {const u=this.sun,q=u.shadow.camera,e=Math.max(half+8,this.W/2+7),mx=Math.round(mid*2)/2;u.position.set(mx+12,34,18);u.target.position.set(mx,0,0);u.target.updateMatrixWorld();if(Math.abs((q.right||0)-e)>2){q.left=q.bottom=-e;q.right=q.top=e;q.near=1;q.far=90;q.updateProjectionMatrix()}}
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
  render(){if(this.fx.parent!==this.s)this.s.add(this.fx);this.post.render(this.s,this.cam,this.tagS)}
  /* 점검용: 화면 밖으로 나간 참가자 수 */
  outside(){const v=new V3();let k=0;for(const r of this.runners)for(const y of[0,2.6*this.scale]){v.set(r.x,y+Math.max(0,r.y),r.z).project(this.cam);if(Math.abs(v.x)>1||Math.abs(v.y)>1){k++;break}}return k}
  adapt(ms){this._ms=mix(this._ms||16,ms,.05);if(this._ms>27&&this.pr>.75&&(this._c=(this._c||0)+1)>45){if(this.pr>1)this.pr=1;else if(this.post.on)this.post.on=false;else if(this.sun.castShadow&&!this._sh){this._sh=1;this.r.shadowMap.type=T.PCFShadowMap;this.sun.shadow.mapSize.set(1024,1024);if(this.sun.shadow.map){this.sun.shadow.map.dispose();this.sun.shadow.map=null}this.s.traverse(o=>{if(o.material)o.material.needsUpdate=true})}else this.pr=Math.max(.75,this.pr-.25);this._c=0}}
}
/* 후처리: 밝은 빛 번짐 + 색 대비 + 가장자리 어둡게. 이름표는 그 위에 또렷하게 그림 */
class Post{
  constructor(r){this.r=r;this.on=r.capabilities.isWebGL2;this.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);this.sc=new T.Scene();this.q=new T.Mesh(new T.PlaneGeometry(2,2));this.q.frustumCulled=false;this.sc.add(this.q);
    const V='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',M=(f,un)=>new T.ShaderMaterial({vertexShader:V,fragmentShader:'varying vec2 u;'+f,uniforms:un,depthTest:false,depthWrite:false,toneMapped:false}),t=()=>({value:null});
    this.bright=M('uniform sampler2D a;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.)*p;c+=min(texture2D(a,u+o).rgb,vec3(6.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.88,1.7,l),1.);}',{a:t(),p:{value:new T.Vector2()}});
    this.blur=M('uniform sampler2D a;uniform vec2 d;void main(){vec3 c=texture2D(a,u).rgb*.227;c+=(texture2D(a,u+d*1.385).rgb+texture2D(a,u-d*1.385).rgb)*.3162;c+=(texture2D(a,u+d*3.231).rgb+texture2D(a,u-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}',{a:t(),d:{value:new T.Vector2()}});
    this.mixM=M('uniform sampler2D a,b,c;uniform float k;void main(){vec3 x=texture2D(a,u).rgb+(texture2D(b,u).rgb*.45+texture2D(c,u).rgb*.5)*k;vec2 q=u-.5;x*=1.-dot(q,q)*.62;x=clamp(x,0.,1.);x=mix(x*12.92,1.055*pow(x,vec3(1./2.4))-.055,step(.0031308,x));float l=dot(x,vec3(.3,.59,.11));x=mix(vec3(l),x,1.14);x=mix(x,x*x*(3.-2.*x),.22);gl_FragColor=vec4(clamp(x,0.,1.),1.);}',{a:t(),b:t(),c:t(),k:{value:1}});
  }
  size(w,h){if(this.w===w&&this.h===h)return;this.w=w;this.h=h;for(const k of['A','B1','B2','C1','C2'])this[k]&&this[k].dispose();const o={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false},n=(d)=>new T.WebGLRenderTarget(Math.max(2,w/d|0),Math.max(2,h/d|0),o);
    this.A=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,samples:4});this.B1=n(4);this.B2=n(4);this.C1=n(12);this.C2=n(12)}
  pass(m,to){this.q.material=m;this.r.setRenderTarget(to);this.r.render(this.sc,this.cam)}
  render(sc,cam,tags){const r=this.r;if(!this.on){r.setRenderTarget(null);r.render(sc,cam);r.autoClear=false;r.clearDepth();r.render(tags,cam);r.autoClear=true;return}
    const v=r.getDrawingBufferSize(this.v||(this.v=new T.Vector2()));this.size(v.x,v.y);r.setRenderTarget(this.A);r.render(sc,cam);
    const sm=r.shadowMap.autoUpdate;r.shadowMap.autoUpdate=false;const b=this.bright.uniforms,l=this.blur.uniforms;b.a.value=this.A.texture;b.p.value.set(1/v.x,1/v.y);this.pass(this.bright,this.B1);
    const bl=(x,y,w,h,n)=>{for(let i=1;i<=n;i++){l.a.value=x.texture;l.d.value.set(i/w,0);this.pass(this.blur,y);l.a.value=y.texture;l.d.value.set(0,i/h);this.pass(this.blur,x)}};
    bl(this.B1,this.B2,this.B1.width,this.B1.height,2);l.a.value=this.B1.texture;l.d.value.set(0,0);this.pass(this.blur,this.C1);bl(this.C1,this.C2,this.C1.width,this.C1.height,2);
    const m=this.mixM.uniforms;m.a.value=this.A.texture;m.b.value=this.B1.texture;m.c.value=this.C1.texture;this.pass(this.mixM,null);
    r.autoClear=false;r.clearDepth();r.render(tags,cam);r.autoClear=true;r.shadowMap.autoUpdate=sm}
}
/* 반사용 작은 스튜디오: 밝은 천장등과 옆 조명 */
function studio(r){const s=new T.Scene(),b=new T.BoxGeometry(1,1,1),add=(c,k,x,y,z,w,h,d)=>{const m=new T.Mesh(b,new T.MeshBasicMaterial({color:new T.Color(c).convertSRGBToLinear().multiplyScalar(k),side:T.DoubleSide}));m.position.set(x,y,z);m.scale.set(w,h,d);s.add(m)};
  add('#8fa3b8',.55,0,0,0,30,30,30);add('#fff4dd',7,0,13,3,12,.3,7);add('#ffffff',4,-13,4,5,.3,8,6);add('#ffd9a8',3,13,2,4,.3,7,5);add('#4f7f5a',.5,0,-13,0,28,.3,28);
  const p=new T.PMREMGenerator(r),t=p.fromScene(s,.03).texture;p.dispose();return t}
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
window.StageKit={col,mat,merge,box,cyl,ball,rr,clamp,mix};window.RaceStage=Stage;window.ANIMALS=ANIMALS;
})();
