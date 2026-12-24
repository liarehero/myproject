/* 구슬 폭포 — 3D 핀볼 머신 화면. 캐릭터 모델·이름표·입자는 레이스 화면(Stage) 것을 같이 쓴다 */
(function(){
'use strict';
const T=THREE,V3=T.Vector3,M4=T.Matrix4,Q=T.Quaternion,EU=T.Euler,K=window.StageKit,{col,mat,merge,rr,clamp}=K,FONT='800 {}px "Pretendard Variable",Pretendard,"Noto Sans KR",sans-serif';
const ZB=-1.6,CY=12.05,HH=18.45,D0=HH/Math.tan(13.5*Math.PI/180)+2,BULB=[[41.8,25.05],[40.93,26.99],[38.95,27.65],[36.75,27.65],[34.59,27.65],[32.44,27.65],[30.29,27.65],[8.61,27.65],[6.46,27.65],[4.3,27.65],[2.1,27.65],[-0.05,27.51],[-1.58,26.09],[-1.8,23.95],[-1.8,21.79],[-1.8,19.64],[-1.8,17.49],[-1.8,15.28],[-1.8,13.13],[-1.8,10.97],[-1.8,8.82],[-1.8,6.62],[-1.8,4.46],[-1.8,2.31],[-1.8,0.15],[-1.8,-2.05],[-0.93,-3.94],[1.05,-4.6],[3.25,-4.6],[5.41,-4.6],[7.56,-4.6],[9.71,-4.6],[11.91,-4.6],[14.07,-4.6],[16.22,-4.6],[18.37,-4.6],[20.58,-4.6],[22.73,-4.6],[24.88,-4.6],[27.03,-4.6],[29.24,-4.6],[31.39,-4.6],[33.54,-4.6],[35.7,-4.6],[37.9,-4.6],[40.05,-4.46],[41.58,-3.04],[41.8,-0.9],[41.8,1.26],[41.8,3.41],[41.8,5.56],[41.8,7.77],[41.8,9.92],[41.8,12.08],[41.8,14.23],[41.8,16.43],[41.8,18.59],[41.8,20.74],[41.8,22.9]];
const EMO={bump:'💥',portal:'🌀',kick:'😵',mill:'💫'},PI=Math.PI;
const cylZ=new T.CylinderGeometry(1,1,1,28).rotateX(PI/2),ballG=new T.SphereGeometry(1,18,14);
function rbox(w,h,d,r){r=Math.min(r,w/2-.01,h/2-.01);const s=new T.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.absarc(x+w-r,y+r,r,-PI/2,0);s.lineTo(x+w,y+h-r);s.absarc(x+w-r,y+h-r,r,0,PI/2);s.lineTo(x+r,y+h);s.absarc(x+r,y+h-r,r,PI/2,PI);s.lineTo(x,y+r);s.absarc(x+r,y+r,r,PI,PI*1.5);
  const b=Math.min(.08,d*.2,r*.5),g=new T.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelOffset:-b,bevelSegments:3,curveSegments:8});g.translate(0,0,-d/2+b);return g}
class FallView{
  constructor(st){
    this.st=st;const s=this.s=new T.Scene();s.environment=st.env;s.background=col('#070a20');this.cam=new T.PerspectiveCamera(27,1.6,1,300);this.time=0;this.shake=0;this.runners=[];
    s.add(new T.HemisphereLight(col('#cfe0ff'),col('#3a2a64'),.22));
    const d=this.key=new T.DirectionalLight(col('#fff0d6'),1.15);d.castShadow=true;d.shadow.mapSize.set(2048,2048);d.shadow.radius=4;d.shadow.bias=-.0005;d.shadow.normalBias=.04;s.add(d,d.target);{const k=new T.DirectionalLight(col('#7a8cff'),.5);k.position.set(30,-4,16);s.add(k)}
    this.g=new T.Group();s.add(this.g);this.tagS=new T.Scene();this.tagG=new T.Group();this.tagS.add(this.tagG);
    const S=(o)=>new T.MeshStandardMaterial(o);
    this.mt={lac:S({vertexColors:true,roughness:.3,metalness:0,envMapIntensity:.4}),brass:S({color:col('#f0b64a'),roughness:.2,metalness:1,envMapIntensity:1.5}),chrome:S({color:col('#e9eef5'),roughness:.14,metalness:1,envMapIntensity:1.35}),
      fur:S({vertexColors:true,roughness:.68,envMapIntensity:.35}),jer:S({color:0xffffff,roughness:.45,envMapIntensity:.4}),cup:S({color:0xffffff,roughness:.2,envMapIntensity:.5}),
      dome:new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
        vertexShader:'varying vec3 n,e;varying vec2 l;void main(){mat4 w=modelMatrix*instanceMatrix;vec4 p=w*vec4(position,1.);n=normalize(mat3(w)*normal);e=normalize(cameraPosition-p.xyz);gl_Position=projectionMatrix*viewMatrix*p;}',
        fragmentShader:'varying vec3 n,e;void main(){vec3 N=normalize(n),V=normalize(e);float f=pow(1.-max(dot(N,V),0.),2.6);vec3 h=normalize(vec3(-.42,.62,.95));float s=smoothstep(.955,.985,dot(N,h));float s2=smoothstep(.985,.995,dot(N,normalize(vec3(.5,.2,.9))))*.5;float b=smoothstep(.6,1.,dot(N,normalize(vec3(.55,-.1,.35))))*.14;vec3 c=vec3(.75,.88,1.)*f*.85+vec3(1.)*(s*.85+s2)+vec3(.6,.75,1.)*b;gl_FragColor=vec4(c,clamp(f*.35+s*.5,0.,1.));}'}),shut:S({vertexColors:true,roughness:.3,envMapIntensity:.8})};
    this.geo={cup:new T.SphereGeometry(1,26,10,0,PI*2,PI*.62,PI*.38),dome:new T.SphereGeometry(1,26,16,0,PI*2,0,PI*.62),rim:new T.TorusGeometry(.932,.065,10,34).rotateX(PI/2).translate(0,-.37,0),seat:new T.TorusGeometry(1,.05,8,30)};
    this.glowT=this.glow();
    // 블렌더로 렌더링한 머신·오락실 그림을, 그때 찍은 카메라 자리에서 그대로 비춤
    const rc=new T.PerspectiveCamera(27,2,1,500);rc.position.set(20,CY+D0*.075,D0);rc.lookAt(20,CY,0);rc.updateMatrixWorld();
    this.bgM=new T.ShaderMaterial({uniforms:{t:{value:null},m:{value:new M4().multiplyMatrices(rc.projectionMatrix,rc.matrixWorldInverse)}},toneMapped:false,vertexShader:'uniform mat4 m;varying vec4 q;void main(){vec4 w=modelMatrix*vec4(position,1.);q=m*w;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader:'uniform sampler2D t;varying vec4 q;void main(){vec2 u=q.xy/q.w*.5+.5;vec3 c=texture2D(t,clamp(u,.002,.998)).rgb;float e=smoothstep(.0,.05,max(max(-u.x,u.x-1.),max(-u.y,u.y-1.)));c=mix(c*1.02,vec3(.004,.006,.03),e);c+=max(vec3(0.),c-vec3(.86))*1.1;gl_FragColor=vec4(c,1.);\n#include <encodings_fragment>\n}'});
    const st0=this.stat=new T.Group();s.add(st0);const wall=new T.Mesh(new T.PlaneGeometry(260,160),this.bgM);wall.position.set(20,12,-14);const bd=new T.Mesh(new T.PlaneGeometry(41,29.6),this.bgM);bd.position.set(20,11.6,ZB);
    const sh=new T.Shape(),ho=new T.Path();sh.moveTo(-3.3,-6.2);sh.lineTo(43.3,-6.2);sh.lineTo(43.3,29.2);sh.lineTo(30,31);sh.lineTo(10,31);sh.lineTo(-3.3,29.2);ho.moveTo(-.28,-3.08);ho.lineTo(40.28,-3.08);ho.lineTo(40.28,26.13);ho.lineTo(-.28,26.13);sh.holes.push(ho);const fr=new T.Mesh(new T.ShapeGeometry(sh),this.bgM);fr.position.z=1.1;
    const shd=new T.Mesh(new T.PlaneGeometry(41,29.6),new T.ShadowMaterial({opacity:.5,color:0x02041a}));shd.position.set(20,11.6,ZB+.02);shd.receiveShadow=true;st0.add(wall,bd,fr,shd);
  }
  load(){const L=new T.GLTFLoader();return Promise.all([new Promise((ok,no)=>L.load('assets/fallparts.glb',ok,undefined,no)),new Promise((ok,no)=>new T.TextureLoader().load('assets/cabinet.webp',ok,undefined,no))]).then(([g,t])=>{t.encoding=T.sRGBEncoding;t.anisotropy=8;this.bgM.uniforms.t.value=t;this.part=n=>g.scene.getObjectByName(n);
    g.scene.traverse(o=>{if(o.isMesh){o.material.envMapIntensity=o.material.metalness>.5?1.25:.5;o.castShadow=o.receiveShadow=true}})})}
  prims(n){const o=this.part(n);return o.isMesh?[o]:o.children.filter(c=>c.isMesh)}
  inst(n,count,f){for(const q of this.prims(n)){const im=new T.InstancedMesh(q.geometry,q.material,count);im.frustumCulled=false;im.castShadow=im.receiveShadow=true;f(im);this.g.add(im)}}
  tex(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;return t}
  glow(){return this.tex(128,128,g=>{const q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.25,'rgba(255,255,255,.42)');q.addColorStop(.6,'rgba(255,255,255,.09)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,128,128)})}
  mesh(geo,m,o={}){const x=new T.Mesh(geo,m);x.userData={own:1,map:o.map};x.castShadow=o.cast!==false;x.receiveShadow=true;this.g.add(x);return x}
  light(x,y,z,s,c,k=1){const m=new T.Sprite(new T.SpriteMaterial({map:this.glowT,color:col(c),blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:k}));m.scale.set(s,s,1);m.position.set(x,y,z);this.g.add(m);return m}
  /* pl:[{id,name,a,c}], F: Fall 계산, types:[{e,n,col}] */
  setup(pl,F,types){
    const st=this.st;st.clear(this.g);this.F=F;this.n=pl.length;this.types=types;const W=F.W,H=F.H,bh=F.binH,r=F.r,base=-3;
    // 판
    const zb=ZB;let p=[];const RB=(x,y,z,w,h,d,rad,c)=>p.push({geo:rbox(w,h,d,rad),m:mat(x,y,z),c});
    // 칸막이와 칸 바닥
    F.bins.forEach((b,i)=>{const t=types[b.ti],x=(b.x0+b.x1)/2,w=b.x1-b.x0;p.push({geo:rbox(w,.36,2*r+.5,.12),m:mat(x,.16,-.1),c:t.col});if(i)RB(b.x0,bh/2,-.05,.26,bh,2*r+.3,.12,'#f7f1e6')});
    this.mesh(merge(p),this.mt.lac);p=[];
    // 칸 안쪽 빛: 아래에서 위로 옅어지는 구역 색
    for(const b of F.bins){const t=types[b.ti],w=b.x1-b.x0,c=new T.Color(t.col),k=`${c.r*255|0},${c.g*255|0},${c.b*255|0}`,tx=this.tex(8,128,g=>{const q=g.createLinearGradient(0,128,0,0);q.addColorStop(0,`rgba(${k},.95)`);q.addColorStop(.55,`rgba(${k},.55)`);q.addColorStop(1,`rgba(${k},.12)`);g.fillStyle=q;g.fillRect(0,0,8,128)}),m=this.mesh(new T.PlaneGeometry(w,bh+.5),new T.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,toneMapped:false}),{map:1,cast:false});m.position.set((b.x0+b.x1)/2,(bh+.5)/2,zb+.03);m.receiveShadow=false}
    // 빈자리 표시: 정원만큼 고리가 보이고 캡슐이 들어가 채움
    {const tot=F.bins.reduce((a,b)=>a+b.cap,0),im=this.seats=new T.InstancedMesh(this.geo.seat,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.6}),tot);im.userData={};im.frustumCulled=false;let k=0;for(const b of F.bins){const cw=(b.x1-b.x0)/b.cols;for(let s=0;s<b.cap;s++)im.setMatrixAt(k++,mat(b.x0+cw*(s%b.cols+.5),.42+r+(s/b.cols|0)*F.rowH,zb+.1,r*.72,r*.72,1))}this.g.add(im)}
    // 핀
    if(F.pins.length)this.inst('pinhead',F.pins.length,im=>F.pins.forEach((o,i)=>im.setMatrixAt(i,mat(o.x,o.y,0))));
    // 위쪽 회전 레일
    {const h=r+.25,a=W/2-r-1.2-h,cy=H-1.5-h-r,path=(o)=>{const c=new T.CurvePath(),R=h+o,arc=(x,s)=>{const pts=[];for(let i=0;i<=12;i++){const t=s+PI*i/12;pts.push(new V3(x+Math.cos(t)*R,cy+Math.sin(t)*R,0))}return pts},P=[...arc(W/2+a,-PI/2),...arc(W/2-a,PI/2)];return new T.CatmullRomCurve3(P,true,'catmullrom',.02)};
      {const s=new T.Shape(),R=h+r*.96;s.moveTo(W/2-a,cy-R);s.lineTo(W/2+a,cy-R);s.absarc(W/2+a,cy,R,-PI/2,PI/2);s.lineTo(W/2-a,cy+R);s.absarc(W/2-a,cy,R,PI/2,PI*1.5);const m=this.mesh(new T.ShapeGeometry(s,24),new T.MeshBasicMaterial({color:col('#0d1030'),transparent:true,opacity:.55}),{cast:false});m.position.z=zb+.04;m.receiveShadow=false}
      for(const o of[r*.62])if(h+o>.1){const m=this.mesh(new T.TubeGeometry(path(o*1.55),220,.1,8,true),this.mt.brass);m.position.z=zb+.5}}
    // 풍차
    this.mills=F.mills.map(m=>{const g=new T.Group();g.position.set(m.x,m.y,0);const o=this.part('mill').clone();o.scale.setScalar(m.l/2.86);o.scale.z=.8;g.add(o);this.g.add(g);return g});
    // 범퍼
    const BC=['#ff4f87','#ff8a2b','#23c4b8'];
    this.bumps=F.bumps.map((b,i)=>{const g=new T.Group(),c=BC[i%3],o=this.part('bumper').clone();g.position.set(b.x,b.y,0);o.scale.set(b.r,b.r,1);o.traverse(q=>{if(q.isMesh&&q.material.name==='tint'){q.material=this.tint(c)}else if(q.isMesh&&q.material.name==='glow')q.material=this.gl2||(this.gl2=new T.MeshBasicMaterial({color:new T.Color(1.5,1.35,1),toneMapped:false}))});g.add(o);this.g.add(g);g.gl=this.light(b.x,b.y,zb+.3,b.r*5.6,c,.6);return g});
    // 포탈
    this.ports=[];for(const o of F.ports)for(const[x,y,c]of[[o.x,o.y,'#9b5cff'],[o.ox,o.oy,'#35c9ff']]){const m=this.mesh(new T.PlaneGeometry(o.r*2.05,o.r*2.05),new T.MeshBasicMaterial({map:this.swirl(c),transparent:true,depthWrite:false,toneMapped:false}),{map:1,cast:false});m.position.set(x,y,zb+.06);const q=this.part('portal').clone();q.position.set(x,y,0);q.scale.set(o.r*.98,o.r*.98,1);this.g.add(q);this.light(x,y,zb+.3,o.r*5.4,c,.7);this.ports.push(m)}
    // 틀 전구
    this.bulbs=BULB.map(([x,y])=>this.light(x,y,1.75,2.3,'#ffb84a',.5));
    // 간판
    this.signs=F.bins.map(b=>{const c=document.createElement('canvas'),w=b.x1-b.x0;c.width=Math.round(w*56);c.height=150;const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.generateMipmaps=false;t.minFilter=T.LinearFilter;const m=this.mesh(new T.PlaneGeometry(w-.1,2.68),new T.MeshBasicMaterial({map:t,transparent:true,toneMapped:false}),{map:1,cast:false});m.position.set((b.x0+b.x1)/2,-1.42,r+.25);return{c,t,b,k:-1}});
    // 셔터
    this.lids=F.bins.map(b=>{const w=b.x1-b.x0-.2,q=[{geo:rbox(w,.5,2*r+.35,.2),m:mat(0,0,0),c:'#2a2f45'}],m=Math.max(2,Math.round(w/1.1));for(let i=0;i<m;i++)q.push({geo:rbox(w/m*.5,.2,.06,.05),m:mat(-w/2+(i+.5)*w/m,0,r+.2),c:'#ffc531'});const o=this.mesh(merge(q),this.mt.shut);o.position.set((b.x0+b.x1)/2,F.binH-.16,0);o.visible=false;return o});
    this.drawSigns();
    // 캡슐
    this.runners=pl.map((q,i)=>({p:q,i,x:0,y:0,pop:0,emT:0}));const N=Math.max(1,pl.length),im=(g,m,cast)=>{const o=new T.InstancedMesh(g,m,N);o.count=pl.length;o.frustumCulled=false;o.castShadow=cast;o.receiveShadow=cast;this.g.add(o);return o};
    this.im={cup:im(this.prims('cup')[0].geometry,this.mt.cup,true),rim:im(this.prims('rim')[0].geometry,this.mt.chrome,true)};pl.forEach((q,i)=>this.im.cup.setColorAt(i,col(q.c)));
    const by={};this.runners.forEach(q=>(by[q.p.a]=by[q.p.a]||[]).push(q));this.heads=[];
    for(const a in by){const rs=by[a],hd=st.sp[window.ANIMALS[a][0]][1];if(!hd.fit){const bb=new T.Box3();for(const q of hd.prims){q.g.computeBoundingBox();bb.union(q.g.boundingBox)}const sz=bb.getSize(new V3()),c=bb.getCenter(new V3());hd.fit={s:1.72/Math.max(sz.x,Math.min(sz.y,sz.x*1.12)),c,lo:bb.min.y}}
      this.heads.push({rs,fit:hd.fit,ims:hd.prims.map(q=>{const o=new T.InstancedMesh(q.g,q.j?this.mt.jer:this.mt.fur,rs.length);o.frustumCulled=false;o.castShadow=o.receiveShadow=true;if(q.j)rs.forEach((x,k)=>o.setColorAt(k,col(x.p.c)));this.g.add(o);return o})})}
    this.im.dome=im(this.geo.dome,this.mt.dome,false);this.im.dome.renderOrder=5;
    this.tagG.clear();for(const q of this.runners){q.tag=st.tag(q.p);q.tag.center.set(.5,.5);q.tag.renderOrder=10+q.i;q.tag.material.toneMapped=false;q.em=new T.Sprite(new T.SpriteMaterial({depthTest:false,transparent:true,toneMapped:false}));q.em.visible=false;q.em.renderOrder=90+q.i;this.tagG.add(q.tag,q.em)}
    {const L=this.key,q=L.shadow.camera,e=W/2+3;L.position.set(W/2-13,H/2+20,34);L.target.position.set(W/2,H/2-1,0);L.target.updateMatrixWorld();q.left=-e;q.right=e;q.top=H/2+6;q.bottom=-H/2-6;q.near=5;q.far=80;q.updateProjectionMatrix()}
    this.update(0,null);
  }
  tint(c){this._t=this._t||{};return this._t[c]||(this._t[c]=new T.MeshPhysicalMaterial({color:col(c),roughness:.25,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:.6,emissive:col(c),emissiveIntensity:.22}))}
  star(R){const s=new T.Shape();for(let i=0;i<10;i++){const a=PI/2+i*PI/5,k=i%2?R*.48:R;s[i?'lineTo':'moveTo'](Math.cos(a)*k,Math.sin(a)*k)}return new T.ShapeGeometry(s)}
  swirl(c){this._sw=this._sw||{};return this.tex(256,256,g=>{const q=g.createRadialGradient(128,128,8,128,128,128);q.addColorStop(0,'#ffffff');q.addColorStop(.16,c);q.addColorStop(.75,'#150a33');q.addColorStop(1,'#0b0620');g.fillStyle=q;g.beginPath();g.arc(128,128,126,0,7);g.fill();g.lineCap='round';for(let k=0;k<4;k++){g.strokeStyle=k%2?c:'rgba(255,255,255,.75)';g.beginPath();for(let i=0;i<=40;i++){const a=k*PI/2+i*.09,R=14+i*2.6;g.lineTo(128+Math.cos(a)*R,128+Math.sin(a)*R)}g.lineWidth=k%2?13:5;g.stroke()}})}
  drawSigns(){for(const s of this.signs){if(s.k===s.b.n)continue;s.k=s.b.n;const t=this.types[s.b.ti],g=s.c.getContext('2d'),w=s.c.width,h=150,full=s.b.n>=s.b.cap;g.clearRect(0,0,w,h);g.fillStyle=full?'#171c33':t.col;rr(g,2,2,w-4,h-4,20);g.fill();if(full){g.strokeStyle=t.col;g.lineWidth=6;rr(g,6,6,w-12,h-12,17);g.stroke()}
      g.fillStyle=full?t.col:'#171c33';g.textAlign='center';g.textBaseline='middle';const put=(x,y,z)=>{g.font=FONT.replace('{}',z);const m=g.measureText(x).width;if(m>w-22)g.font=FONT.replace('{}',z*(w-22)/m);g.fillText(x,w/2,y)};put((t.e+' '+t.n).trim(),53,46);put(full?'마감':s.b.n+' / '+s.b.cap,108,40);s.t.needsUpdate=true}}
  say(i,ch,sec=1.2){const r=this.runners[i];if(!r)return;r.em.material.map=this.st.emoji(ch);r.em.material.needsUpdate=true;r.emT=r.em0=sec}
  event(e){const st=this.st,r=this.F.p[e.i];
    if(e.k==='quake'){this.shake=1.1;return}if(!r)return;
    if(e.k==='drop')this.runners[e.i].pop=.35;
    if(e.k==='bump'||e.k==='portal'||e.k==='mill')this.say(e.i,EMO[e.k],.8);
    if(e.k==='kick'){this.say(e.i,EMO.kick,.8);st.puff(r.x,this.F.binH+.4,1,6,['#ffc531','#ffffff'],3,4,.13)}
    if(e.k==='bump')st.puff(r.x,r.y,1,7,['#ffd1e2','#ffffff','#ffc531'],4,2,.12);
    if(e.k==='portal'){st.puff(e.x,e.y,.8,10,['#9b5cff','#ffffff'],3,3,.13);st.puff(e.ox,e.oy,.8,10,['#35c9ff','#ffffff'],3,3,.13)}
    if(e.k==='land')st.puff(r.x,this.F.binH-.3,1.2,e.left?8:26,[this.types[e.ti].col,'#ffffff','#ffc531'],4,e.left?4:7,.16);
  }
  update(dt,F){
    this.time+=dt;const t=this.time,f=this.F,r=f.r,st=this.st;if(!F&&dt)for(const p of f.p)f.cloud(p,dt);
    this.camera(dt);const A=this._A||(this._A={m:new M4(),q:new Q(),e:new EU(),v:new V3(),s:new V3(),c:new M4()});
    for(const q of this.runners){const p=f.p[q.i];q.x=p.x;q.y=p.y;if(q.pop>0)q.pop-=dt;const lt=p.st==='in'?f.t-p.lt:9,sq=lt<.5?1+.18*Math.sin(lt*22)*(1-lt*2):1,k=r*(1+(q.pop>0?.22*Math.sin(Math.min(1,q.pop/.35)*PI):0));
      A.m.compose(A.v.set(p.x,p.y,0),A.q.setFromEuler(A.e.set(.12,0,clamp(p.a,-2.6,2.6))),A.s.set(k*(2-sq),k*sq,k));for(const n of['cup','rim','dome'])this.im[n].setMatrixAt(q.i,A.m);q.m=(q.m||new M4()).copy(A.m)}
    for(const h of this.heads){h.rs.forEach((q,k)=>{const s=h.fit.s;A.c.compose(A.v.set(-h.fit.c.x*s,-h.fit.lo*s-.7,-h.fit.c.z*s),A.q.setFromEuler(A.e.set(0,.18*Math.sin(t*1.8+q.i),0)),A.s.set(s,s,s));A.c.premultiply(q.m);for(const o of h.ims)o.setMatrixAt(k,A.c)});for(const o of h.ims)o.instanceMatrix.needsUpdate=true}
    for(const n in this.im)this.im[n].instanceMatrix.needsUpdate=true;
    f.mills.forEach((m,i)=>{if(!F)m.a+=m.w*dt;this.mills[i].rotation.z=m.a});
    f.bumps.forEach((b,i)=>{const u=F?clamp((f.t-b.t)*4,0,1):1,z=Math.sin(u*PI),o=this.bumps[i];o.scale.set(1+.2*z,1+.2*z,1);o.gl.material.opacity=.5+.5*(1-u);const g=b.r*(5.6+3*(1-u));o.gl.scale.set(g,g,1)});this.ports.forEach((o,i)=>o.rotation.z=t*(i%2?2.4:-2.4));
    this.bulbs.forEach((b,i)=>b.material.opacity=.34+.5*Math.pow(Math.max(0,Math.sin(t*(F?5:2.2)-i*.9)),2));
    f.bins.forEach((b,i)=>{const o=this.lids[i];o.visible=b.n>=b.cap;if(o.visible){const u=clamp((f.t-b.full)*4,0,1),h=clamp((f.t-(b.hit||-9))*6,0,1);o.scale.x=Math.max(.01,1-Math.pow(1-u,3));o.position.y=f.binH-.16+.3*Math.sin(h*PI)}});this.drawSigns();
    const H=st.h||600,tan=Math.tan(this.cam.fov*PI/360),w=2*this.dist*tan/H,px=this.n<=10?27:this.n<=20?22:this.n<=30?17.5:16,hh=px*w;
    for(const q of this.runners){q.tag.scale.set(hh*q.tag.userData.ar,hh,1);q.tag.position.set(q.x,q.y-r*1.02,r+.3);if(q.emT>0){q.emT-=dt;q.em.visible=true;const s=r*1.2*Math.min(1,(q.em0-q.emT)*8+.3);q.em.scale.set(s,s,1);q.em.position.set(q.x+r*.8,q.y+r*.9,r+.5)}else q.em.visible=false}
    st.stepFx(dt);
  }
  /* 판 전체가 늘 화면에 들어오게 고정. 살짝 위에서 내려다봐 깊이를 줌 (지진 때만 흔들림) */
  camera(dt){const st=this.st,f=this.F;st.resize();const c=this.cam,as=(st.w||16)/(st.h||10);if(c.aspect!==as){c.aspect=as;c.updateProjectionMatrix()}
    const tan=Math.tan(c.fov*PI/360),D=this.dist=Math.max(HH/tan,25.2/(tan*as))+2;this.shake=Math.max(0,this.shake-dt);const s=this.shake*.4;c.position.set(20+Math.sin(this.time*61)*s,CY+D*.075+Math.cos(this.time*53)*s,D);c.lookAt(20+Math.sin(this.time*61)*s,CY+Math.cos(this.time*53)*s,0);c.updateMatrixWorld()}
  render(){if(this.st.fx.parent!==this.s)this.s.add(this.st.fx);this.st.post.render(this.s,this.cam,this.tagS)}
  outside(){const v=new V3();let k=0;for(const q of this.runners){v.set(q.x,q.y,0).project(this.cam);if(Math.abs(v.x)>1||Math.abs(v.y)>1)k++}return k}
}
window.FallView=FallView;
})();
