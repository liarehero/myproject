/* 애니멀 비치발리볼 — 3D 화면 (three.js r147). 배경은 블렌더로 만들어 빛을 구운 모델 */
(function(){
'use strict';
const T=THREE,V3=T.Vector3,M4=T.Matrix4,Q=T.Quaternion,EU=T.Euler,{at,fallT,clamp,mix,NET,RAD}=VB;
const ANIMALS=[['cat','고양이'],['dog','강아지'],['rabbit','토끼'],['fox','여우'],['bear','곰'],['panda','판다'],['tiger','호랑이'],['frog','개구리'],['penguin','펭귄'],['koala','코알라']];
const PARTS=['','_head','_armL','_armR','_legL','_legR'],TEAM=['#ff4a57','#2a7bff'],SC=.82,SUN=new V3(.80,.40,-.52).normalize();
const col=h=>new T.Color(h).convertSRGBToLinear(),ease=u=>u*u*(3-2*u),out=u=>1-(1-u)*(1-u);
const mat=(x,y,z,a=1,b=1,c=1,rx=0,ry=0,rz=0)=>new M4().compose(new V3(x,y,z),new Q().setFromEuler(new EU(rx,ry,rz)),new V3(a,b,c));
function cv(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;return t}
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}

class Stage{
  constructor(canvas,low){
    this.cv=canvas;const r=this.r=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});this.low=low;
    r.outputEncoding=T.sRGBEncoding;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.12;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.setClearColor(col('#5560bd'));
    this.pr=low?Math.min(devicePixelRatio||1,1.75):Math.min(devicePixelRatio||1,1.5);
    const s=this.s=new T.Scene();this.cam=new T.PerspectiveCamera(44,16/9,.8,900);this.tagS=new T.Scene();
    s.add(new T.HemisphereLight(col('#ffc4c0'),col('#e2a86e'),.62));
    const sun=this.sun=new T.DirectionalLight(col('#ffd3a0'),2.0);sun.position.copy(SUN).multiplyScalar(45);sun.castShadow=true;sun.shadow.mapSize.set(low?1024:2048,low?1024:2048);sun.shadow.bias=-.0008;sun.shadow.normalBias=.03;sun.shadow.radius=3;
    {const q=sun.shadow.camera;q.left=-19;q.right=19;q.top=14;q.bottom=-14;q.near=5;q.far=90;q.updateProjectionMatrix()}s.add(sun,sun.target);
    {const k=new T.DirectionalLight(col('#9d8cff'),.5);k.position.set(-20,12,16);s.add(k)}
    this.body=new T.MeshStandardMaterial({vertexColors:true,roughness:.62,envMapIntensity:.7});this.jer=new T.MeshStandardMaterial({color:0xffffff,roughness:.5,envMapIntensity:.7});
    this.post=new Post(r);this.actors=new T.Group();s.add(this.actors);this.court=new T.Group();s.add(this.court);this.time=0;this.shake=0;this.m=new M4();this.pops=[];this.vis=new Map();
    this.buildBall();this.initFx();
  }
  load(prog){
    const L=new T.GLTFLoader(),get=u=>new Promise((ok,no)=>L.load(u,ok,undefined,no)),tex=u=>new Promise((ok,no)=>new T.TextureLoader().load(u,ok,undefined,no));let n=0;const list=[get('assets/animals_lite.glb'),get('assets/beach.glb'),tex('assets/props.webp'),tex('assets/court.webp'),tex('assets/outer.webp'),tex('assets/sky.webp')].map(p=>p.then(v=>{prog&&prog(++n/6);return v}));
    return Promise.all(list).then(([a,b,tp,tc,to,ts])=>{
      this.sp=ANIMALS.map(([id])=>PARTS.map(suf=>{const nd=a.scene.getObjectByName((suf?id:'animal_'+id)+suf),names=PARTS.slice(1).map(x=>id+x),kids=nd.children.filter(c=>c.isMesh&&!names.includes(c.name));
        return{pos:suf?nd.position.clone():new V3(),prims:(nd.isMesh?[nd]:[]).concat(kids).map(q=>({g:q.geometry,j:/Jersey/.test(q.material.name)}))}}));
      for(const t of[tp,tc,to]){t.encoding=T.sRGBEncoding;t.flipY=false;t.anisotropy=8}ts.encoding=T.sRGBEncoding;
      const BM=(o)=>new T.MeshBasicMaterial(Object.assign({toneMapped:false},o)),mm={props:BM({map:tp,side:T.DoubleSide}),court:BM({map:tc}),outer:BM({map:to}),plants:BM({vertexColors:true,side:T.DoubleSide})};
      const w=b.scene;w.updateMatrixWorld(true);w.traverse(o=>{if(o.isMesh){const k=Object.keys(mm).find(k=>o.name.startsWith(k))||'props';o.material=mm[k];if(k==='plants'){const c=o.geometry.attributes.color,F=['#ff5f8f','#ffc53a','#ff7a5c'],q=new T.Color(),p=o.geometry.attributes.position;for(let i=0;i<c.count;i++)if(c.getX(i)+c.getY(i)+c.getZ(i)<.02){q.copy(col(F[Math.abs(Math.round(p.getX(i)*.5)+Math.round(p.getZ(i)*.5))%3]));const m=c.normalized?1:c.array instanceof Uint16Array?65535:c.array instanceof Uint8Array?255:1;c.setXYZ(i,q.r*m,q.g*m,q.b*m)}}o.matrixAutoUpdate=false}});this.s.add(w);this.world=w;
      // 하늘과 바다 파노라마 (카메라를 따라다니는 띠)
      ts.wrapS=T.RepeatWrapping;const R=600,N=64,K=14,P=[],U=[],I=[],e0=-.10*Math.PI,e1=.34*Math.PI; // 렌더한 세로 범위: 40%~84%
      for(let j=0;j<=K;j++){const f=j/K,e=mix(e0,e1,f);for(let i=0;i<=N;i++){const a=i/N*Math.PI*2;P.push(Math.cos(a)*Math.cos(e)*R,Math.sin(e)*R,Math.sin(a)*Math.cos(e)*R);U.push(i/N+.5,f)}}
      for(let j=0;j<K;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i;I.push(a,a+1,a+N+1,a+1,a+N+2,a+N+1)}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);
      this.sky=new T.Mesh(g,BM({map:ts,side:T.DoubleSide,depthWrite:false,depthTest:false}));this.sky.renderOrder=-10;this.sky.frustumCulled=false;this.s.add(this.sky);
      const top=new T.Mesh(new T.SphereGeometry(620,24,12,0,7,0,.9),BM({color:col('#2c3d90'),side:T.BackSide,depthWrite:false,depthTest:false}));top.renderOrder=-11;const bot=new T.Mesh(new T.SphereGeometry(620,24,8,0,7,2,1.2),BM({color:col('#4f4a78'),side:T.BackSide,depthWrite:false,depthTest:false}));bot.renderOrder=-11;this.sky.add(top,bot);
      const es=new T.Scene(),sk=this.sky.clone();es.add(sk);es.add(new T.Mesh(new T.CircleGeometry(300,20).rotateX(-Math.PI/2).translate(0,-30,0),BM({color:col('#dba468')})));const pm=new T.PMREMGenerator(this.r);this.s.environment=pm.fromScene(es,.02,1,900).texture;pm.dispose();
      const sh=new T.Mesh(new T.PlaneGeometry(43.9,33.9).rotateX(-Math.PI/2),new T.ShadowMaterial({color:0x3a1530,opacity:.42}));sh.position.y=.012;sh.receiveShadow=true;this.s.add(sh);
      const c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d'),k=q.createRadialGradient(32,32,0,32,32,32);k.addColorStop(0,'rgba(255,255,255,1)');k.addColorStop(.35,'rgba(255,255,255,.45)');k.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=k;q.fillRect(0,0,64,64);this.glT=new T.CanvasTexture(c);this.trM.map=this.glT;this.trM.needsUpdate=true;
    });
  }
  resize(w,h){if(!w||!h||(w===this.w&&h===this.h&&this._pr===this.pr))return;this.w=w;this.h=h;this._pr=this.pr;this.r.setPixelRatio(this.pr);this.r.setSize(w,h,false);this.cam.aspect=w/h;this.cam.updateProjectionMatrix()}
  /* 네트와 코트 선 */
  buildCourt(HL,HW){
    if(this.built===HL)return;this.built=HL;this.HL=HL;this.HW=HW;for(const c of this.court.children.slice()){this.court.remove(c);c.geometry&&c.geometry.dispose()}
    const g=this.court,box=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(1,1,1,16),add=(ge,m,M,sh=true)=>{const o=new T.Mesh(ge,m);o.applyMatrix4(M);o.castShadow=sh;o.receiveShadow=true;g.add(o);return o},S=(c,r=.55)=>new T.MeshStandardMaterial({color:col(c),roughness:r,envMapIntensity:.6});
    const ln=S('#2f62e8',.7),wh=S('#ffffff',.6),W=.13;
    for(const x of[-HL,HL])add(box,ln,mat(x,.022,0,W,.03,HW*2+W),false);for(const z of[-HW,HW])add(box,ln,mat(0,.022,z,HL*2+W,.03,W),false);
    for(const s of[-1,1]){const z=s*(HW+.75);add(cyl,wh,mat(0,1.35,z,.09,2.75,.09));add(cyl,S(TEAM[s<0?0:1],.45),mat(0,.98,z,.2,1.9,.2));add(cyl,S('#ffc53a'),mat(0,.05,z,.42,.1,.42));add(new T.SphereGeometry(.13,14,10),S('#ffc53a',.35),mat(0,2.78,z));for(let i=0;i<6;i++)add(cyl,S(i%2?'#ffffff':'#ff3b4b'),mat(0,NET-.85+i*.3,s*HW,.03,.3,.03))}
    const nt=cv(1024,64,(c,w,h)=>{c.clearRect(0,0,w,h);c.strokeStyle='rgba(22,20,40,.82)';c.lineWidth=3;for(let x=0;x<=w;x+=16){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke()}for(let y=0;y<=h;y+=16){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke()}});nt.wrapS=T.RepeatWrapping;nt.repeat.set(HW*2/16,1);
    this.netN=28;const ng=this.netG=new T.PlaneGeometry(HW*2+1.4,1.0,this.netN,4).rotateY(Math.PI/2),net=new T.Mesh(ng,new T.MeshStandardMaterial({map:nt,transparent:true,side:T.DoubleSide,roughness:.9,alphaTest:.08}));net.position.y=NET-.5;net.castShadow=false;g.add(net);this.net0=ng.attributes.position.array.slice();this.wob=0;
    const tp=cv(1024,64,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);c.fillStyle='#ff4a57';c.font='900 40px "Pretendard Variable",Pretendard,sans-serif';c.textBaseline='middle';c.textAlign='center';c.fillText('ANIMAL BEACH VOLLEY',256,34);c.fillStyle='#2a7bff';c.fillText('ANIMAL BEACH VOLLEY',768,34)});tp.wrapS=T.RepeatWrapping;tp.repeat.set(HW/5,1);
    const tm=new T.MeshStandardMaterial({map:tp,roughness:.7,side:T.DoubleSide});for(const s of[-1,1]){const p=new T.Mesh(new T.PlaneGeometry(HW*2+1.4,.2).rotateY(s*Math.PI/2),tm);p.position.set(s*.035,NET-.02,0);p.castShadow=true;g.add(p)}add(box,wh,mat(0,NET-1.0,0,.05,.09,HW*2+1.4));
  }
  buildBall(){
    const t=cv(1024,512,(c,w,h)=>{const id=c.createImageData(w,h),d=id.data,C=[[255,205,46],[33,92,226],[250,250,246]];for(let y=0;y<h;y++)for(let x=0;x<w;x++){const th=y/h*Math.PI,ph=x/w*Math.PI*2,X=Math.sin(th)*Math.cos(ph),Y=Math.cos(th),Z=Math.sin(th)*Math.sin(ph),a=[Math.abs(X),Math.abs(Y),Math.abs(Z)],m=a[0]>a[1]&&a[0]>a[2]?0:a[1]>a[2]?1:2,v=[X,Y,Z],u=v[(m+1)%3]/a[m],q=v[(m+2)%3]/a[m];const b=(u+1)*1.5,k=Math.min(2,b|0),e=Math.min(Math.abs(b-Math.round(b))/1.5,1-Math.abs(u),1-Math.abs(q));let s=C[k===1?2:(m+k/2+(v[m]>0?1:0))%2|0];const f=e<.028?.42:1,i=(y*w+x)*4;d[i]=s[0]*f;d[i+1]=s[1]*f;d[i+2]=s[2]*f;d[i+3]=255}c.putImageData(id,0,0)});
    this.ball=new T.Mesh(new T.SphereGeometry(RAD,32,22),new T.MeshStandardMaterial({map:t,roughness:.42,envMapIntensity:.9,emissive:col('#ffffff'),emissiveMap:t,emissiveIntensity:.12}));this.ball.castShadow=true;this.ball.visible=false;this.s.add(this.ball);
    this.trN=22;this.trM=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,side:T.DoubleSide});this.tr=new T.InstancedMesh(new T.PlaneGeometry(1,1),this.trM,this.trN);this.tr.frustumCulled=false;for(let i=0;i<this.trN;i++)this.tr.setColorAt(i,col('#fff'));this.s.add(this.tr);
    const ring=(a,b)=>new T.RingGeometry(a,b,40).rotateX(-Math.PI/2),B=(c,o)=>new T.MeshBasicMaterial({color:col(c),transparent:true,opacity:o,depthWrite:false,toneMapped:false});
    this.mk=new T.Group();this.mkA=new T.Mesh(ring(.86,1),B('#fff',.95));this.mkB=new T.Mesh(ring(.42,.5),B('#fff',.95));this.mkC=new T.Mesh(new T.CircleGeometry(.5,32).rotateX(-Math.PI/2),B('#fff',.22));this.mk.add(this.mkA,this.mkB,this.mkC);this.mk.position.y=.05;this.mk.visible=false;this.s.add(this.mk);
    this.bs=new T.Mesh(new T.CircleGeometry(.34,24).rotateX(-Math.PI/2),B('#2a1030',.4));this.bs.position.y=.035;this.s.add(this.bs);
    this.me=new T.Mesh(ring(.62,.76),B('#ffd23f',.95));this.me.position.y=.045;this.me.visible=false;this.s.add(this.me);
    this.arr=new T.Mesh(new T.ConeGeometry(.2,.34,4).rotateX(Math.PI),new T.MeshBasicMaterial({color:col('#ffd23f'),toneMapped:false}));this.arr.visible=false;this.s.add(this.arr);
    this.waves=[0,1,2,3].map(()=>{const m=new T.Mesh(ring(.8,1),B('#ffffff',0));m.visible=false;this.s.add(m);return{m,l:0}});
  }
  /* 선수 명단이 바뀌면 호출: [{id,a,team,name,bot}] */
  setPlayers(list,myId){
    this.meId=myId;const key=JSON.stringify(list.map(p=>[p.id,p.a,p.team,p.name,p.bot]))+myId;if(key===this.key)return;this.key=key;
    for(const c of this.actors.children.slice()){this.actors.remove(c);if(c.isInstancedMesh)c.dispose()}if(this.tagG)this.tagS.remove(this.tagG);this.tagG=new T.Group();this.tagS.add(this.tagG);
    const old=this.vis;this.vis=new Map();const by={};this.R=list.map((p,i)=>{const o=old.get(p.id)||{x:0,z:0,ph:i*1.7,yaw:p.team?-1.57:1.57,v:0,cr:0};o.p=p;o.i=i;this.vis.set(p.id,o);(by[p.a]=by[p.a]||[]).push(o);
      if(p.id===myId||!p.bot){o.tag=this.tag(p.name,p.id===myId?'#ffd23f':'#fff',TEAM[p.team]);this.tagG.add(o.tag)}else o.tag=null;return o});
    this.B=Object.entries(by).map(([a,rs])=>{rs.forEach((r,k)=>r.slot=k);return{rs,parts:this.sp[a].map(pt=>({pos:pt.pos,ims:pt.prims.map(q=>{const im=new T.InstancedMesh(q.g,q.j?this.jer:this.body,rs.length);im.frustumCulled=false;im.castShadow=im.receiveShadow=true;if(q.j)rs.forEach((r,k)=>im.setColorAt(k,col(TEAM[r.p.team])));this.actors.add(im);return im})}))}});
  }
  tag(n,fg,bg){const f='800 40px "Pretendard Variable",Pretendard,"Noto Sans KR",sans-serif';let w=0;const t=cv(8,8,g=>{g.font=f;w=Math.ceil(g.measureText(n).width)+34});t.dispose();const t2=cv(w,56,g=>{g.fillStyle=bg;g.globalAlpha=.86;rr(g,1,2,w-2,52,26);g.fill();g.globalAlpha=1;g.font=f;g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.fillText(n,w/2,30)});t2.generateMipmaps=false;t2.minFilter=T.LinearFilter;
    const s=new T.Sprite(new T.SpriteMaterial({map:t2,depthTest:false,transparent:true,toneMapped:false}));s.userData.ar=w/56;s.center.set(.5,0);return s}
  /* 떠오르는 글자 (퍼펙트, 블로킹 …) */
  pop(txt,x,y,z,c='#ffd23f',k=1){for(const p of this.pops)p.l=Math.max(p.l,.85);const t=cv(512,128,(g,w,h)=>{g.font='400 84px "Black Han Sans","Pretendard Variable",sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=18;g.strokeStyle='#241238';g.strokeText(txt,w/2,h/2+4);g.fillStyle=c;g.fillText(txt,w/2,h/2+4)});
    const s=new T.Sprite(new T.SpriteMaterial({map:t,depthTest:false,transparent:true,toneMapped:false}));s.position.set(x,y,z);s.renderOrder=99;this.tagS.add(s);this.pops.push({s,l:0,k})}
  initFx(){const N=this.fxN=360;this.fx=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial(),N);this.fx.frustumCulled=false;this.s.add(this.fx);this.ps=Array.from({length:N},()=>({l:0}));this.fi=0;this.z0=mat(0,-99,0,0,0,0);for(let i=0;i<N;i++){this.fx.setMatrixAt(i,this.z0);this.fx.setColorAt(i,col('#fff'))}
    this.cc={}}
  puff(x,y,z,n,cs,sp=3,up=3,size=.12,gv=10,life=1){if(this.low)n=Math.ceil(n*.7);for(let k=0;k<n;k++){const i=this.fi=(this.fi+1)%this.fxN,p=this.ps[i],a=Math.random()*6.28,s=Math.sqrt(Math.random())*sp;p.x=x;p.y=y;p.z=z;p.vx=Math.cos(a)*s;p.vy=up*(.35+Math.random()*.85);p.vz=Math.sin(a)*s;p.L=p.l=(.4+Math.random()*.5)*life;p.s=size*(.5+Math.random()*.9);p.g=gv;const h=cs[k%cs.length];this.fx.setColorAt(i,this.cc[h]||(this.cc[h]=col(h)))}this.fx.instanceColor.needsUpdate=true}
  wave(x,y,z,r,c,o=.8,sec=.45){const w=this.waves.reduce((a,b)=>b.l<a.l?b:a);w.l=w.L=sec;w.r=r;w.o=o;w.m.material.color.copy(col(c));w.m.position.set(x,y,z);w.m.visible=true}
  sand(x,z,k){this.puff(x,.08,z,14*k|0,['#f1cf9b','#e2b87e','#fff0cf','#c99a63'],2.2*k,4.2*Math.sqrt(k),.1*Math.sqrt(k),11);this.wave(x,.06,z,1.6*k,'#fff3d6',.6)}
  event(e,b,name){
    if(e.k==='hit'&&b){const p={x:b.x,y:b.y,z:b.z};
      if(e.a==='spike'){const hot=e.q===2;this.puff(p.x,p.y,p.z,hot?22:9,hot?['#ffd23f','#ff7a1a','#ffffff']:['#ffffff','#ffe9b0'],hot?6:3.4,2,hot?.13:.09,5,.7);if(hot){this.shake=.32;this.pop('불꽃 스파이크!',p.x,p.y+.9,p.z,'#ffb01f',.95)}}
      else if(e.a==='block'){this.shake=.25;this.puff(p.x,p.y,p.z,18,['#ffffff','#7fd4ff','#ffd23f'],5,3,.12,6,.7);this.pop('블로킹!',p.x,p.y+.7,p.z,'#7fe0ff',.95);this.wob=.5}
      else if(e.a==='net'){this.wob=.7;this.wobZ=p.z}
      else{this.puff(p.x,p.y-.2,p.z,5,['#ffffff'],1.6,1.4,.06,4,.6);if(e.q===2&&e.a!=='touch'&&e.id===this.meId)this.pop('퍼펙트',p.x,p.y+.8,p.z,'#fff2a8',.72);else if(e.a==='shank')this.pop('앗!',p.x,p.y+.8,p.z,'#ffffff',.8);else if(e.a==='touch')this.pop('유효 블록',p.x,p.y+.8,p.z,'#c8ecff',.72)}}
    else if(e.k==='land'){this.sand(e.x,e.z,this.hot?1.7:1);if(this.hot)this.shake=.4}
    else if(e.k==='act'&&e.a&&e.a[0]==='dive')this.dv={x:e.a[6],z:e.a[7],t:e.a[2]};
  }
  pose(r,t,v,dt){ // 부위별 회전값
    const o={y:0,lx:0,lz:0,aL:[0,-.22],aR:[0,.22],gL:0,gR:0,kL:0,kR:0,h:[0,0,0]},a=r.act,run=(k,lean)=>{r.ph+=dt*(5+k*9);const s=Math.sin(r.ph),c=Math.cos(r.ph),am=.72*Math.min(1.1,.25+k);o.lx=lean;o.aL=[s*am*1.2-.3,-.25];o.aR=[-s*am*1.2-.3,.25];o.gL=-s*am-lean;o.gR=s*am-lean;o.kL=.19*Math.max(0,c);o.kR=.19*Math.max(0,-c);o.h=[-lean*.5,.05*s,.045*c];o.y=.1*Math.abs(c)-.05};
    if(a&&t<a[3]&&t>=a[1]-.02){const[k,t0,tc,te]=a,u=clamp((t-t0)/Math.max(.05,tc-t0),0,1),w=clamp((t-tc)/Math.max(.05,te-tc),0,1),bk=1-ease(w);
      const jump=(H)=>{const T0=Math.max(.16,tc-t0),k1=t<tc?out(clamp((t-(tc-Math.min(T0,.34)))/Math.min(T0,.34),0,1)):Math.max(0,1-w*w*1.25);return H*k1};
      switch(k){
        case'spike':{o.y=jump(1.42);const s=t<tc?u:1;o.lx=t<tc?-.28*s:.42*Math.sin(Math.min(1,w*1.6)*Math.PI*.5)*bk;o.aL=[-2.5*(t<tc?ease(s):bk*.5),-.35];const sw=clamp((t-tc+.09)/.17,0,1);o.aR=[t<tc-.09?.0-3.5*ease(clamp(u*1.4,0,1)):mix(-3.5,-.5,ease(sw)),.3];o.gL=.7*(t<tc?s:bk);o.gR=(t<tc?1.1*s:-.4*bk);o.h=[-.25*s*bk,0,0];break}
        case'block':{const f=clamp((t-t0)/(te-t0),0,1);o.y=1.25*Math.sin(Math.PI*Math.pow(f,.85));o.lx=.1;o.aL=[-2.95,-.2];o.aR=[-2.95,.2];o.gL=.2;o.gR=.12;o.h=[-.2,0,0];break}
        case'set':case'over':{const q=t<tc?ease(u):bk;o.y=(t<tc?-.12*Math.sin(u*Math.PI):.18*Math.sin(w*Math.PI));o.aL=[-2.45*q-(t>tc?.45*bk:0),-.18];o.aR=[-2.45*q-(t>tc?.45*bk:0),.18];o.lx=-.1*q;o.h=[-.38*q,0,0];o.gL=-.25*q;o.gR=.25*q;break}
        case'recv':{const q=t<tc?ease(u):bk;o.y=-.2*q+(t>tc?.22*Math.sin(w*Math.PI):0);o.lx=.34*q;o.aL=[-1.25*q-(t>tc?.5*Math.sin(w*Math.PI):0),.34*q];o.aR=[-1.25*q-(t>tc?.5*Math.sin(w*Math.PI):0),-.34*q];o.gL=-.65*q;o.gR=.3*q;o.h=[-.45*q,0,0];break}
        case'dive':case'flop':{const q=k==='flop'?ease(clamp(u*1.3,0,1)):ease(clamp(u*1.15,0,1)),up=w>.6?1-ease((w-.6)/.4):1;o.lx=1.42*q*up;o.y=(t<tc&&k==='dive'?.42*Math.sin(u*Math.PI):0)-.5*q*up;o.aL=[-2.75*q*up,-.12];o.aR=[-2.75*q*up,.12];o.gL=.25*q*up;o.gR=-.05*q*up;o.h=[-.7*q*up,0,0];break}
        case'serve':{o.y=t<tc?0:0;if(a[8]===2||t>tc-.3)o.y=.55*Math.max(0,Math.sin(clamp((t-tc+.28)/.5,0,1)*Math.PI));o.aL=[-2.3*(t<tc?ease(clamp(u*2.2,0,1)):bk*.3),-.15];const sw=clamp((t-tc+.08)/.16,0,1);o.aR=[t<tc-.08?-3.3*ease(u):mix(-3.3,-.6,sw)*(.4+.6*bk),.25];o.lx=t<tc?-.16*u:.24*bk;o.gL=-.35*bk;o.gR=.4*bk;o.h=[-.28*(1-w),0,0];break}
        default:{o.y=.75*Math.sin(clamp((t-t0)/(te-t0),0,1)*Math.PI);o.aL=[-1.6,-.6];o.aR=[-1.6,.6];o.gL=-.4;o.gR=.4}
      }return o}
    if(r.joy>0){const f=this.time*8+r.i,h=Math.abs(Math.sin(f));o.y=.62*h;o.aL=[-.5,-2.5+.25*Math.sin(f)];o.aR=[-.5,2.5-.25*Math.sin(f)];o.gL=-.3*h;o.gR=.3*h;o.h=[-.2,.2*Math.sin(f*.5),0];return o}
    if(r.joy<0){o.lx=.16;o.h=[.42,.14*Math.sin(this.time*3+r.i),0];o.aL=[.05,-.12];o.aR=[.05,.12];o.y=-.04;return o}
    if(v>.7){run(clamp(v/7,0,1.15),.14+.1*clamp(v/7,0,1));return o}
    const f=this.time*2.6+r.i*1.3;if(this.ready){o.lx=.24;o.y=-.13+.035*Math.sin(f*2.4);o.aL=[-.75,-.18];o.aR=[-.75,.18];o.gL=-.42;o.gR=.12;o.h=[-.22,0,0]}else{o.y=.03*Math.sin(f*1.5);o.aL=[.1*Math.sin(f),-.22];o.aR=[-.1*Math.sin(f),.22];o.h=[.03*Math.sin(f),.12*Math.sin(f*.6),0]}
    return o;
  }
  /* W: {t,ph,b,srv,pl:Map(id→{x,z,act}),me,view:'play'|'watch',my(팀),tgt,turn,win} */
  update(dt,W){
    this.time+=dt;const t=W.t,b=W.b,A=this._A||(this._A={r:new M4(),l:new M4(),p:new M4(),t:new M4(),q:new Q(),e:new EU(),v:new V3(),s:new V3(),o:new V3(1,1,1)});this.ready=W.ph==='rally'||W.ph==='serve';
    const bp=this.ballPos(W,dt);
    for(const r of this.R||[]){const p=W.pl.get(r.p.id);if(!p)continue;const ox=r.x,oz=r.z;r.x=p.x;r.z=p.z;r.act=p.act;const v=Math.min(9,Math.hypot(r.x-ox,r.z-oz)/Math.max(dt,.004));r.v=mix(r.v,v,1-Math.exp(-dt*12));r.joy=W.ph==='point'&&t-W.pt>.35&&t-W.pt<1.5||W.ph==='over'?(r.p.team===W.win?1:-1):0;if(W.ph==='point'&&r.v>1.2)r.joy=0;
      const busy=p.act&&t<p.act[3];let ty=r.yaw;const s=r.p.team?1:-1;if(r.joy)ty=W.view==='play'?(W.my===1?1.57:-1.57):0;else if(busy){const a=p.act;if(a[0]==='dive'||a[0]==='flop'){if(Math.hypot(a[6]-a[4],a[7]-a[5])>.3)ty=Math.atan2(a[6]-a[4],a[7]-a[5])}else if(a[0]==='spike'||a[0]==='block'||a[0]==='serve')ty=s>0?-1.57:1.57;else if(bp)ty=Math.atan2(bp.x-r.x,bp.z-r.z)}else if(r.v>3.2)ty=Math.atan2(r.x-ox,r.z-oz);else if(bp)ty=Math.atan2(bp.x-r.x+(-s)*2,bp.z-r.z);
      let d=ty-r.yaw;while(d>Math.PI)d-=6.2832;while(d<-Math.PI)d+=6.2832;r.yaw+=d*(1-Math.exp(-dt*(busy?22:11)));
      if(r.v>4&&Math.random()<dt*5)this.puff(r.x,.05,r.z,1,['#f3d6a8'],.6,1.1,.08,4,.7)}
    if(this.dv&&t>=this.dv.t){this.sand(this.dv.x,this.dv.z,.8);this.dv=null}
    for(const B of this.B||[]){for(const r of B.rs){const o=this.pose(r,t,r.v,dt);r.y=o.y;
        A.r.compose(A.v.set(r.x,Math.max(o.y,-.62)*SC,r.z),A.q.setFromEuler(A.e.set(0,r.yaw,0)),A.s.set(SC,SC,SC));A.l.compose(A.v.set(0,.95,0),A.q.setFromEuler(A.e.set(o.lx,0,o.lz)),A.o);A.t.makeTranslation(0,-.95,0);A.r.multiply(A.l).multiply(A.t);
        const rot=[null,o.h,[o.aL[0],0,o.aL[1]],[o.aR[0],0,o.aR[1]],[o.gL,0,0],[o.gR,0,0]];
        B.parts.forEach((pt,k)=>{let m=A.r;if(k){A.v.copy(pt.pos);if(k===4)A.v.y+=o.kL;if(k===5)A.v.y+=o.kR;const e=rot[k];A.p.compose(A.v,A.q.setFromEuler(A.e.set(e[0],e[1],e[2])),A.o);m=A.p.premultiply(A.r)}for(const im of pt.ims)im.setMatrixAt(r.slot,m)})}
      for(const pt of B.parts)for(const im of pt.ims)im.instanceMatrix.needsUpdate=true}
    this.camera(dt,W,bp);this.marks(dt,W,bp);this.stepFx(dt);
  }
  ballPos(W,dt){
    const B=this.ball,t=W.t,b=W.b;let p=null,sp=0;this.hot=!!W.hot;
    if(b){const te=Math.min(t,b.land||(b.land=fallT(b,RAD)));p=at(b,Math.max(b.t0,te));sp=Math.hypot(b.vx,b.vz);if(t>=b.land)p.y=RAD;this.lb={b,p,t:te};this.fr=null}
    else if(W.ph==='serve'){const s=W.pl.get(W.srv),r=this.vis.get(W.srv);if(s&&r){const a=s.act,k=r.p.team?-1:1;if(a&&a[0]==='serve'&&t<a[3]){const u=clamp((t-a[1])/(a[2]-a[1]),0,1);p={x:s.x+k*.35,y:u<1?1.25+(2.9-1.25)*u+4*1.15*u*(1-u):2.9,z:s.z};sp=2}else p={x:s.x+k*.5,y:1.05,z:s.z+.0}}this.lb=null}
    else if(W.ph==='point'&&this.lb){const q=this.lb.b;let f=this.fr;if(!f){const u=q.land-q.t0;f=this.fr={x:q.x+q.vx*u,z:q.z+q.vz*u,y:RAD,vx:q.vx*.22,vz:q.vz*.22,vy:Math.min(4.2,Math.abs(q.vy-13*u)*.3)}}f.vy-=13*dt;f.y+=f.vy*dt;if(f.y<RAD){f.y=RAD;f.vy=f.vy<-1.2?-f.vy*.42:0;f.vx*=.6;f.vz*=.6}f.x+=f.vx*dt;f.z+=f.vz*dt;p={x:f.x,y:f.y,z:f.z};sp=Math.hypot(f.vx,f.vz)}
    B.visible=!!p;this.bs.visible=!!p;if(p){B.position.set(p.x,p.y,p.z);const k=sp*dt/RAD*.55;if(k>.0005&&this._pb){A1.set(p.z-this._pb.z,0,-(p.x-this._pb.x));if(A1.lengthSq()>1e-8)B.rotateOnWorldAxis(A1.normalize(),Math.min(k,.9))}this._pb=p;const h=clamp(1-p.y*.09,.4,1);this.bs.position.x=p.x;this.bs.position.z=p.z;this.bs.scale.setScalar(1.5-h*.5);this.bs.material.opacity=.42*h}
    // 꼬리
    const n=this.trN,m=this.m,hot=W.hot,fast=b&&(sp>13||hot);this.tr.visible=!!(b&&t<b.land);if(this.tr.visible){const q=this.cam.quaternion;for(let i=0;i<n;i++){const u=t-(i+1)*(hot?.011:.013);if(u<b.t0||!fast&&i>9){this.tr.setMatrixAt(i,this.z0);continue}const c=at(b,u),f=1-i/n,z=RAD*(hot?3.4:2.0)*(fast?f:f*.8);A2.setScalar(z);A1.set(c.x,c.y,c.z);this.tr.setMatrixAt(i,m.compose(A1,q,A2));const g=(fast?.42:.10)*f*f;this.tr.setColorAt(i,hot?C1.setRGB(g*2.6,g*1.05*f,g*.22*f):C1.setRGB(g,g*.95,g*.85))}this.tr.instanceMatrix.needsUpdate=true;this.tr.instanceColor.needsUpdate=true}
    return p}
  camera(dt,W,bp){
    const c=this.cam,HL=this.HL||12,HW=this.HW||8,D=this.cd||(this.cd={p:new V3(-20,9,0),l:new V3(),f:44,k:0});let P=A1,L=A2,f=44;
    const as=c.aspect,me=W.me!=null&&W.view==='play'?this.vis.get(W.me):null;
    if(me){const s=W.my?1:-1,F=this.fitCam(HL,HW,as),ex=Math.max(0,me.x*s-HL-.3),ez=Math.sign(me.z)*Math.max(0,Math.abs(me.z)-HW),z=ez*.9+(me.z-ez)*.07+(bp?clamp(bp.z,-HW,HW)*.03:0);
      P.set(s*(F.x+ex*.8),F.y+ex*.3,z);L.set(s*(F.x+ex*.8-10*Math.cos(F.p)),F.y+ex*.3-10*Math.sin(F.p),z);f=F.f}
    else if(W.view==='orbit'){const a=this.time*.07;P.set(Math.cos(a)*18,7.5+Math.sin(a*.7)*1.5,Math.sin(a)*13.2);L.set(0,1.6,0);f=46}
    else{const x=bp?bp.x:0;P.set(x*.34,9.6+HW*.1,14.9);L.set(x*.46,1.0,-1.2);f=clamp(51*1.78/Math.max(1.2,as),36,64)*mix(.8,1,clamp((HL-8)/4.5,0,1))}
    const k=D.v!==W.view+W.my?1:1-Math.exp(-dt*(me?5.5:3.2));D.v=W.view+W.my;D.p.lerp(P,k);D.l.lerp(L,k);D.f=mix(D.f,f,k);c.position.copy(D.p);if(this.shake>0){this.shake=Math.max(0,this.shake-dt*1.1);const q=this.shake*.5;c.position.x+=(Math.random()-.5)*q;c.position.y+=(Math.random()-.5)*q;c.position.z+=(Math.random()-.5)*q}
    {const o=W.view==='orbit',k=(o?1:0)+(as<1?2:0)+this.w*4;if(k!==D.o){D.o=k;if(o)c.setViewOffset(this.w,this.h,as<1?0:-this.w*.2,as<1?this.h*.22:0,this.w,this.h);else c.clearViewOffset()}}
    if(Math.abs(c.fov-D.f)>.01){c.fov=D.f;c.updateProjectionMatrix()}c.lookAt(D.l);c.updateMatrixWorld();if(this.sky)this.sky.position.copy(c.position)}
  /* 우리 코트 네 모서리(서브 자리 포함)와 상대 코트 끝 선수까지 다 들어오는 가장 가까운 자리 */
  fitCam(HL,HW,as){const k=HL+'_'+as.toFixed(2);if(this.fk===k)return this.fv;this.fk=k;const f=46,t=Math.tan(f*Math.PI/360);let v;
    for(let b=2.5;b<20;b+=.2){const x=HL+b,y=4.2+b*.7,nx=HL+.6,p=Math.atan2(y,x-nx)-Math.atan(t*.93),c=Math.cos(p),n=Math.sin(p),q=(X,Y)=>{const dx=x-X,dy=Y-y;return[dx*c-dy*n,dx*n+dy*c]}; // [깊이, 화면 위쪽]
      v={x,y,p,f};const[d]=q(nx,0),[fd,fu]=q(-HL,2.3);if((HW+1.1)/(d*t*as)<.97&&fu/(fd*t)<.73)break}
    return this.fv=v}
  marks(dt,W,bp){
    const t=W.t,b=W.b,me=W.me!=null?this.vis.get(W.me):null,mk=this.mk;
    // 떨어질 자리
    if(b&&t<b.land&&W.ph==='rally'){const q=at(b,b.land),left=b.land-t,k=clamp(left/1.4,0,1),c=W.turn?'#ffd23f':'#ffffff';mk.visible=true;mk.position.x=q.x;mk.position.z=q.z;const s=.75+k*1.5;this.mkA.scale.set(s,1,s);for(const m of[this.mkA,this.mkB,this.mkC])m.material.color.copy(this.cc[c]||(this.cc[c]=col(c)));this.mkC.material.opacity=W.turn?.34:.16}else mk.visible=false;
    if(me){this.me.visible=true;this.me.position.x=me.x;this.me.position.z=me.z;const s=W.turn?1.12+.12*Math.sin(this.time*12):1;this.me.scale.set(s,1,s);this.arr.visible=!!W.turn&&!(me.act&&t<me.act[3]);this.arr.position.set(me.x,(me.y>0?me.y:0)*SC+(me.p.a===2?3.2:2.75)+.12*Math.sin(this.time*9),me.z);this.arr.rotation.y=this.time*3}else this.me.visible=this.arr.visible=false;
    // 이름표: 작게, 화면에서 늘 같은 크기
    const H=this.h||600,px=clamp(H*.031,12,20),tan=Math.tan(this.cam.fov*Math.PI/360);this.cam.getWorldDirection(A3);
    for(const r of this.R||[]){if(!r.tag)continue;A1.set(r.x,(r.y>0?r.y:0)*SC+(r.p.a===2?2.86:2.36),r.z);const d=A2.copy(A1).sub(this.cam.position).dot(A3);r.tag.visible=d>1&&!(r===me&&W.turn);const h=px*2*d*tan/H;r.tag.scale.set(h*r.tag.userData.ar,h,1);r.tag.position.copy(A1)}
    for(let i=this.pops.length-1;i>=0;i--){const p=this.pops[i];p.l+=dt;if(p.l>.95){this.tagS.remove(p.s);p.s.material.map.dispose();p.s.material.dispose();this.pops.splice(i,1);continue}const d=A2.copy(p.s.position).sub(this.cam.position).dot(A3),h=H*.085*p.k*2*d*tan/H*(p.l<.12?.4+p.l*6:1.12-Math.min(.12,(p.l-.12)*.8));p.s.scale.set(h*4,h,1);p.s.position.y+=dt*.8;p.s.material.opacity=clamp((.95-p.l)*4,0,1)}
    for(const w of this.waves)if(w.l>0){w.l-=dt;const u=1-w.l/w.L;if(w.l<=0){w.m.visible=false;continue}const s=w.r*(.2+out(u));w.m.scale.set(s,1,s);w.m.material.opacity=w.o*(1-u)}
    if(this.wob>0&&this.netG){this.wob=Math.max(0,this.wob-dt*.9);const a=this.netG.attributes.position,o=this.net0;for(let i=0;i<a.count;i++){const z=o[i*3+2],y=o[i*3+1];a.array[i*3]=Math.sin(this.time*22+z*1.4)*this.wob*.3*(.5-y)*Math.exp(-Math.abs(z-(this.wobZ||0))*.5)}a.needsUpdate=true}
  }
  stepFx(dt){const m=this.m;for(let i=0;i<this.fxN;i++){const p=this.ps[i];if(p.l<=0)continue;p.l-=dt;if(p.l<=0){this.fx.setMatrixAt(i,this.z0);continue}p.vy-=p.g*dt;p.x+=p.vx*dt;p.y=Math.max(.04,p.y+p.vy*dt);p.z+=p.vz*dt;const s=p.s*Math.min(1,p.l/p.L*1.6);this.fx.setMatrixAt(i,m.makeScale(s,s,s).setPosition(p.x,p.y,p.z))}this.fx.instanceMatrix.needsUpdate=true}
  confetti(team){for(let i=0;i<5;i++)this.puff((Math.random()-.5)*this.HL*1.4,5+Math.random()*2,(Math.random()-.5)*this.HW,16,[TEAM[team],'#ffd23f','#ffffff','#ff8ac0','#5ce0c0'],4,4,.11,3,2.6)}
  render(){this.post.render(this.s,this.cam,this.tagS)}
  /* 느리면 한 단계씩 화질을 낮춤. 낮춰도 안 빨라지면(절전 모드의 30프레임 제한 등) 되돌림 */
  adapt(ms){if(ms>200)return;this._ms=mix(this._ms||16,ms,.05);if(this.lock)return;this._c=(this._c||0)+1;if(this._c<90)return;this._c=0;
    if(this._was){if(this._ms>this._was*.93){this.miss=(this.miss||0)+1;if(this.miss>=3){this.lock=1;for(const u of this.undo.splice(-3))u();return}}else this.miss=0}
    if(this._ms<20.5){this._was=0;return}this._was=this._ms;const U=this.undo||(this.undo=[]),pr=this.pr;
    if(pr>1.25)this.pr=1.25;else if(this.post.on){this.post.on=false;U.push(()=>this.post.on=true);return}else if(pr>1)this.pr=1;else if(!this._sh&&this.sun.shadow.mapSize.x>1024){this._sh=1;this.sun.shadow.mapSize.set(1024,1024);if(this.sun.shadow.map){this.sun.shadow.map.dispose();this.sun.shadow.map=null}U.push(()=>{});return}else if(pr>.75)this.pr=pr-.125;else{this.lock=1;return}U.push(()=>this.pr=pr)}
}
const A1=new V3(),A2=new V3(),A3=new V3(),C1=new T.Color();
/* 후처리: 빛 번짐 + 색 대비 + 가장자리. 글자는 그 위에 또렷하게 */
class Post{
  constructor(r){this.r=r;this.on=r.capabilities.isWebGL2;this.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);this.sc=new T.Scene();this.q=new T.Mesh(new T.PlaneGeometry(2,2));this.q.frustumCulled=false;this.sc.add(this.q);
    const V='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',M=(f,un)=>new T.ShaderMaterial({vertexShader:V,fragmentShader:'varying vec2 u;'+f,uniforms:un,depthTest:false,depthWrite:false,toneMapped:false}),t=()=>({value:null});
    this.bright=M('uniform sampler2D a;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.)*p;c+=min(texture2D(a,u+o).rgb,vec3(5.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.93,1.5,l),1.);}',{a:t(),p:{value:new T.Vector2()}});
    this.blur=M('uniform sampler2D a;uniform vec2 d;void main(){vec3 c=texture2D(a,u).rgb*.227;c+=(texture2D(a,u+d*1.385).rgb+texture2D(a,u-d*1.385).rgb)*.3162;c+=(texture2D(a,u+d*3.231).rgb+texture2D(a,u-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}',{a:t(),d:{value:new T.Vector2()}});
    this.mixM=M('uniform sampler2D a,b,c;void main(){vec3 x=texture2D(a,u).rgb+texture2D(b,u).rgb*.4+texture2D(c,u).rgb*.45;vec2 q=u-.5;x*=1.-dot(q,q)*.34;x=clamp(x,0.,1.);x=mix(x*12.92,1.055*pow(x,vec3(1./2.4))-.055,step(.0031308,x));float l=dot(x,vec3(.3,.59,.11));x=mix(vec3(l),x,1.1);x=mix(x,x*x*(3.-2.*x),.2);gl_FragColor=vec4(clamp(x,0.,1.),1.);}',{a:t(),b:t(),c:t()});
  }
  size(w,h){if(this.w===w&&this.h===h)return;this.w=w;this.h=h;for(const k of['A','B1','B2','C1','C2'])this[k]&&this[k].dispose();const o={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false},n=d=>new T.WebGLRenderTarget(Math.max(2,w/d|0),Math.max(2,h/d|0),o);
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
window.VStage=Stage;window.ANIMALS=ANIMALS;window.TEAMC=TEAM;
})();
