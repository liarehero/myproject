/* 구슬 폭포 — 3D 핀볼판 화면. 캐릭터 모델·이름표·입자는 레이스 화면(Stage) 것을 같이 쓴다 */
(function(){
'use strict';
const T=THREE,V3=T.Vector3,M4=T.Matrix4,Q=T.Quaternion,EU=T.Euler,K=window.StageKit,{col,mat,merge,box,cyl,rr,clamp,mix}=K,FONT='"Black Han Sans","Pretendard Variable","Noto Sans KR",sans-serif';
const EMO={bump:'💢',portal:'🌀',kick:'😵',mill:'🌪️'};
class FallView{
  constructor(st){
    this.st=st;const s=this.s=new T.Scene();s.background=this.sky();this.cam=new T.PerspectiveCamera(24,1.6,1,300);this.time=0;this.shake=0;this.runners=[];
    s.add(new T.HemisphereLight(col('#ffffff'),col('#9fc3dd'),.82));const d=new T.DirectionalLight(col('#fff3dc'),.7);d.position.set(-12,22,30);s.add(d);
    this.g=new T.Group();s.add(this.g);this.tagG=new T.Group();s.add(this.tagG);
    const half=new T.SphereGeometry(1,22,10,0,Math.PI*2,Math.PI*.6,Math.PI*.4),dome=new T.SphereGeometry(1,22,12,0,Math.PI*2,0,Math.PI*.6),rim=new T.TorusGeometry(.95,.07,8,28).rotateX(Math.PI/2).translate(0,-.31,0);
    this.geo={half,dome,rim,sh:new T.CircleGeometry(1.02,22)};
    this.mt={jer:new T.MeshLambertMaterial({color:0xffffff}),rim:new T.MeshLambertMaterial({color:0xffffff}),dome:new T.MeshPhongMaterial({color:0xffffff,transparent:true,opacity:.2,shininess:120,specular:0xffffff,depthWrite:false}),sh:new T.MeshBasicMaterial({color:0x123a5c,transparent:true,opacity:.2,depthWrite:false}),lam:new T.MeshLambertMaterial({vertexColors:true})};
  }
  sky(){const c=document.createElement('canvas');c.width=16;c.height=256;const g=c.getContext('2d'),q=g.createLinearGradient(0,0,0,256);q.addColorStop(0,'#2f8fd0');q.addColorStop(1,'#1c7a55');g.fillStyle=q;g.fillRect(0,0,16,256);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t}
  mesh(geo,m,o={}){const x=new T.Mesh(geo,m);x.userData={own:1,map:o.map};this.g.add(x);return x}
  /* pl:[{id,name,a,c}], F: Fall 계산, types:[{e,n,col}] */
  setup(pl,F,types){
    const st=this.st;st.clear(this.g);this.F=F;this.n=pl.length;this.types=types;const W=F.W,H=F.H,bh=F.binH,r=F.r;let p=[];
    const B=(x,y,z,w,h,d,c,rz=0)=>p.push({geo:box,m:mat(x,y,z,w,h,d,0,0,rz),c}),C=(x,y,z,R,l,c)=>p.push({geo:cyl,m:mat(x,y,z,R,l,R,Math.PI/2),c});
    // 판과 테두리
    for(let i=0;i<9;i++)B(W/2,bh+(H-bh)*(i+.5)/9,-1.25,W,(H-bh)/9+.01,.3,'#'+new T.Color('#c9ecff').lerp(new T.Color('#86cdf5'),i/8).getHexString());
    B(-.35,H/2-1,-.3,.7,H+3.4,2.2,'#cf4a31');B(W+.35,H/2-1,-.3,.7,H+3.4,2.2,'#cf4a31');B(W/2,H+.45,-.3,W+1.4,.9,2.2,'#cf4a31');B(W/2,-2.6,-.3,W+1.4,.7,2.2,'#cf4a31');
    for(let i=0;i<=24;i++)C(W*i/24,H+.45,.85,.16,.12,i%2?'#ffd23f':'#ffffff');
    // 회오리 구름
    for(let i=0;i<16;i++){const a=i/16*6.283;p.push({geo:K.ball,m:mat(W/2+Math.cos(a)*(W/2-3),H-2.3+Math.sin(a)*1.1,-1.05,2.3,1.05,.12),c:'#f4fbff'})}
    // 핀
    for(const o of F.pins){C(o.x,o.y,-.45,o.r,1.3,'#14263a');C(o.x,o.y,.25,o.r*1.25,.16,'#ffd23f')}
    // 칸
    F.bins.forEach((b,i)=>{const t=types[b.ti],c=new T.Color(t.col),x=(b.x0+b.x1)/2,w=b.x1-b.x0;B(x,bh/2,-1.2,w,bh,.32,t.col);B(x,.02,-.3,w,.16,1.6,'#'+c.clone().multiplyScalar(.72).getHexString());if(i){B(b.x0,bh/2,-.35,.2,bh,1.5,'#ffffff');C(b.x0,bh,-.35,.16,1.5,'#ffffff')}});
    this.mesh(merge(p),this.mt.lam);
    // 풍차·범퍼·포탈
    this.mills=F.mills.map(m=>{const q=[];for(let k=0;k<2;k++)for(const s of[-1,1])q.push({geo:box,m:mat(Math.cos(k*Math.PI/2)*m.l/2*s,Math.sin(k*Math.PI/2)*m.l/2*s,-.35,m.l,m.h*2,1.3,0,0,k*Math.PI/2),c:s>0?'#e5383b':'#ffffff'});q.push({geo:cyl,m:mat(0,0,-.2,.42,1.5,.42,Math.PI/2),c:'#ffd23f'});const o=this.mesh(merge(q),this.mt.lam);o.position.set(m.x,m.y,0);return o});
    this.bumps=F.bumps.map(b=>{const o=this.mesh(merge([{geo:cyl,m:mat(0,0,-.4,b.r,1.3,b.r,Math.PI/2),c:'#ff5fa2'},{geo:cyl,m:mat(0,0,.28,b.r*.8,.12,b.r*.8,Math.PI/2),c:'#ffffff'},{geo:cyl,m:mat(0,0,.36,b.r*.5,.12,b.r*.5,Math.PI/2),c:'#ff5fa2'}]),this.mt.lam);o.position.set(b.x,b.y,0);return o});
    const ring=new T.TorusGeometry(1,.16,8,26);this.ports=[];
    for(const o of F.ports)for(const[x,y,c]of[[o.x,o.y,'#8e44ec'],[o.ox,o.oy,'#ff7a1a']]){const q=[{geo:ring,m:mat(0,0,0,o.r,o.r,1),c},{geo:cyl,m:mat(0,0,-.5,o.r,.1,o.r,Math.PI/2),c:'#2a1650'}];for(let k=0;k<3;k++)q.push({geo:box,m:mat(Math.cos(k*2.09)*o.r*.45,Math.sin(k*2.09)*o.r*.45,-.4,o.r*.8,.12,.05,0,0,k*2.09+.6),c});const m=this.mesh(merge(q),this.mt.lam);m.position.set(x,y,-.3);this.ports.push(m)}
    // 간판과 뚜껑
    this.signs=F.bins.map(b=>{const c=document.createElement('canvas'),w=b.x1-b.x0;c.width=Math.round(w*42);c.height=88;const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.generateMipmaps=false;t.minFilter=T.LinearFilter;const m=this.mesh(new T.PlaneGeometry(w-.06,2.1),new T.MeshBasicMaterial({map:t}),{map:1});m.position.set((b.x0+b.x1)/2,-1.12,.55);return{c,t,b,k:-1}});
    this.lids=F.bins.map(b=>{const w=b.x1-b.x0-.16,q=[],m=Math.max(2,Math.round(w/.7));for(let i=0;i<m;i++)q.push({geo:box,m:mat(-w/2+(i+.5)*w/m,0,0,w/m+.01,.34,1.35),c:i%2?'#14263a':'#ffd23f'});const o=this.mesh(merge(q),this.mt.lam);o.position.set((b.x0+b.x1)/2,F.binH-.1,-.35);o.visible=false;return o});
    this.drawSigns();
    // 캡슐: 아래는 자기 색, 위는 투명, 안에 자기 동물
    this.runners=pl.map((q,i)=>({p:q,i,x:0,y:0,a:0,pop:0,emT:0}));const N=Math.max(1,pl.length),im=(g,m)=>{const o=new T.InstancedMesh(g,m,N);o.count=pl.length;o.frustumCulled=false;this.g.add(o);return o};
    this.im={sh:im(this.geo.sh,this.mt.sh),half:im(this.geo.half,this.mt.jer),rim:im(this.geo.rim,this.mt.rim)};pl.forEach((q,i)=>this.im.half.setColorAt(i,col(q.c)));
    const by={};this.runners.forEach(q=>(by[q.p.a]=by[q.p.a]||[]).push(q));this.heads=[];
    for(const a in by){const rs=by[a],hd=st.sp[window.ANIMALS[a][0]][1];if(!hd.fit){const bb=new T.Box3();for(const q of hd.prims){q.g.computeBoundingBox();bb.union(q.g.boundingBox)}const sz=bb.getSize(new V3()),c=bb.getCenter(new V3());hd.fit={s:1.72/Math.max(sz.x,Math.min(sz.y,sz.x*1.15)),c,lo:bb.min.y}}
      this.heads.push({rs,fit:hd.fit,ims:hd.prims.map(q=>{const o=new T.InstancedMesh(q.g,q.j?this.mt.jer:this.mt.lam,rs.length);o.frustumCulled=false;if(q.j)rs.forEach((x,k)=>o.setColorAt(k,col(x.p.c)));this.g.add(o);return o})})}
    this.im.dome=im(this.geo.dome,this.mt.dome);this.im.dome.renderOrder=5;
    this.tagG.clear();for(const q of this.runners){q.tag=st.tag(q.p);q.tag.center.set(.5,.5);q.tag.renderOrder=10+q.i;q.em=new T.Sprite(new T.SpriteMaterial({depthTest:false,transparent:true}));q.em.visible=false;q.em.renderOrder=90+q.i;this.tagG.add(q.tag,q.em)}
    this.update(0,null);
  }
  drawSigns(){for(const s of this.signs){if(s.k===s.b.n)continue;s.k=s.b.n;const t=this.types[s.b.ti],g=s.c.getContext('2d'),w=s.c.width,full=s.b.n>=s.b.cap;g.fillStyle=full?'#14263a':'#ffffff';g.fillRect(0,0,w,88);g.fillStyle=t.col;g.fillRect(0,0,w,7);g.fillStyle=full?'#ffd23f':'#14263a';g.textAlign='center';g.textBaseline='middle';
      const put=(x,y,z)=>{g.font=`${z}px ${FONT}`;const m=g.measureText(x).width;if(m>w-10)g.font=`${z*(w-10)/m}px ${FONT}`;g.fillText(x,w/2,y)};put((t.e+' '+t.n).trim(),33,36);put(full?'마감':s.b.n+' / '+s.b.cap,68,25);s.t.needsUpdate=true}}
  say(i,ch,sec=1.2){const r=this.runners[i];if(!r)return;r.em.material.map=this.st.emoji(ch);r.em.material.needsUpdate=true;r.emT=r.em0=sec}
  event(e){const st=this.st,r=this.F.p[e.i];
    if(e.k==='quake'){this.shake=1.1;return}if(!r)return;
    if(e.k==='drop')this.runners[e.i].pop=.35;
    if(e.k==='bump'||e.k==='portal'||e.k==='mill')this.say(e.i,EMO[e.k],.8);
    if(e.k==='kick'){this.say(e.i,EMO.kick,.8);st.puff(r.x,this.F.binH+.4,.6,6,['#ffd23f','#14263a'],3,4,.13)}
    if(e.k==='bump')st.puff(r.x,r.y,.6,6,['#ff5fa2','#ffffff'],4,2,.13);
    if(e.k==='portal'){st.puff(e.x,e.y,.6,10,['#8e44ec','#ffffff'],3,3,.13);st.puff(e.ox,e.oy,.6,10,['#ff7a1a','#ffffff'],3,3,.13)}
    if(e.k==='land')st.puff(r.x,this.F.binH-.3,.7,e.left?8:22,[this.types[e.ti].col,'#ffffff','#ffd23f'],4,e.left?4:7,.15);
  }
  update(dt,F){
    this.time+=dt;const t=this.time,f=this.F,r=f.r,st=this.st;if(!F&&dt)for(const p of f.p)f.cloud(p,dt);
    this.camera(dt);const A=this._A||(this._A={m:new M4(),h:new M4(),q:new Q(),e:new EU(),v:new V3(),s:new V3(),c:new M4()});
    for(const q of this.runners){const p=f.p[q.i];q.x=p.x;q.y=p.y;q.a=p.a;if(q.pop>0)q.pop-=dt;const lt=p.st==='in'?f.t-p.lt:9,sq=lt<.5?1+.18*Math.sin(lt*22)*(1-lt*2):1,k=r*(1+(q.pop>0?.25*Math.sin(Math.min(1,q.pop/.35)*Math.PI):0));
      A.m.compose(A.v.set(p.x,p.y,0),A.q.setFromEuler(A.e.set(.2,0,clamp(p.a,-2.6,2.6))),A.s.set(k*(2-sq),k*sq,k));for(const n of['half','rim','dome'])this.im[n].setMatrixAt(q.i,A.m);
      this.im.sh.setMatrixAt(q.i,A.c.makeScale(k,k,1).setPosition(p.x+.3,p.y-.38,-1.03));q.m=(q.m||new M4()).copy(A.m)}
    for(const h of this.heads){h.rs.forEach((q,k)=>{const s=h.fit.s*.98;A.c.compose(A.v.set(-h.fit.c.x*s,-h.fit.lo*s-.62,-h.fit.c.z*s),A.q.setFromEuler(A.e.set(0,.16*Math.sin(t*2+q.i),0)),A.s.set(s,s,s));A.c.premultiply(q.m);for(const o of h.ims)o.setMatrixAt(k,A.c)});for(const o of h.ims)o.instanceMatrix.needsUpdate=true}
    for(const n in this.im)this.im[n].instanceMatrix.needsUpdate=true;
    f.mills.forEach((m,i)=>{if(!F)m.a+=m.w*dt;this.mills[i].rotation.z=m.a});f.bumps.forEach((b,i)=>{const u=clamp((f.t-b.t)*5,0,1),k=F?1+.22*Math.sin(u*Math.PI):1;this.bumps[i].scale.set(k,k,1)});this.ports.forEach((o,i)=>o.rotation.z=t*(i%2?-2:2));
    f.bins.forEach((b,i)=>{const o=this.lids[i];o.visible=b.n>=b.cap;if(o.visible){const u=clamp((f.t-b.full)*4,0,1),h=clamp((f.t-(b.hit||-9))*6,0,1);o.scale.x=u;o.position.y=f.binH-.1+.22*Math.sin(h*Math.PI)}});this.drawSigns();
    const H=st.h||600,tan=Math.tan(this.cam.fov*Math.PI/360),D=this.cam.position.z,w=2*D*tan/H,px=this.n<=10?25:this.n<=20?21:this.n<=30?18:16.5,hh=px*w;
    for(const q of this.runners){q.tag.scale.set(hh*q.tag.userData.ar,hh,1);q.tag.position.set(q.x,q.y-r*.98,1.2);if(q.emT>0){q.emT-=dt;q.em.visible=true;const s=r*1.15*Math.min(1,(q.em0-q.emT)*8+.3);q.em.scale.set(s,s,1);q.em.position.set(q.x+r*.8,q.y+r*.9,1.4)}else q.em.visible=false}
    st.stepFx(dt);
  }
  /* 판 전체가 늘 화면에 들어오게 고정 (지진 때만 흔들림) */
  camera(dt){const st=this.st,f=this.F;st.resize();const c=this.cam,as=(st.w||16)/(st.h||10);if(c.aspect!==as){c.aspect=as;c.updateProjectionMatrix()}
    const tan=Math.tan(c.fov*Math.PI/360),hh=(f.H+4.3)/2,D=Math.max(hh/tan,(f.W/2+1)/(tan*as))+1.2;this.shake=Math.max(0,this.shake-dt);const s=this.shake*.45;c.position.set(f.W/2+Math.sin(this.time*61)*s,f.H/2-1.05+Math.cos(this.time*53)*s,D);c.updateMatrixWorld()}
  render(){if(this.st.fx.parent!==this.s)this.s.add(this.st.fx);this.st.r.render(this.s,this.cam)}
  outside(){const v=new V3();let k=0;for(const q of this.runners){v.set(q.x,q.y,0).project(this.cam);if(Math.abs(v.x)>1||Math.abs(v.y)>1)k++}return k}
}
window.FallView=FallView;
})();
