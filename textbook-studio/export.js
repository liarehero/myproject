/* PDF · HWPX 내보내기 */
const LIB=window.ST?.lib||{zip:'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js',pdf:'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js',fk:'https://unpkg.com/@pdf-lib/fontkit@1.1.1/dist/fontkit.umd.min.js',pjs:'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'};
const loaded={};
const lib=k=>loaded[k]??=new Promise((ok,no)=>{const s=document.createElement('script');s.src=LIB[k];s.onload=ok;s.onerror=()=>{delete loaded[k];s.remove();no(Error('필요한 도구를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'))};document.head.append(s)});
const imgBytes=async src=>{const im=new Image();im.src=src;await im.decode();const k=Math.min(1,1800/im.naturalWidth),c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.9));return{bytes:new Uint8Array(await b.arrayBuffer()),w:c.width,h:c.height}};

/* 화면에 조판된 쪽을 그대로 읽어 글자·선·면을 벡터로 옮긴다 */
let fontBuf;
async function makePDF(d,T,onStep=()=>{}){
  onStep('글꼴 준비 중');await lib('pdf');await lib('fk');
  fontBuf??=Promise.all(['Regular','Bold'].map(async w=>{const r=await fetch(`fonts/GyojaeSans-${w}.ttf`);if(!r.ok)throw Error('글꼴 파일을 불러오지 못했어요.');return r.arrayBuffer()})).catch(e=>{fontBuf=null;throw e});
  const bufs=await fontBuf,{PDFDocument,rgb}=PDFLib,pdf=await PDFDocument.create();pdf.registerFontkit(fontkit);
  const F=[],M=[];for(const b of bufs){F.push(await pdf.embedFont(b,{subset:false}));const f=fontkit.create(new Uint8Array(b));M.push({f,a:f.ascent/f.unitsPerEm,d:-f.descent/f.unitsPerEm})}
  pdf.setTitle(d.title);if(d.author)pdf.setAuthor(d.author);
  const host=document.createElement('div');host.className='offs';document.body.append(host);
  const {pages}=paginate(d,T,host),S=.75,ims={};
  const col=s=>{const m=/rgba?\(([^)]+)\)/.exec(s);if(!m)return null;const[r,g,b,a=1]=m[1].split(/[ ,/]+/).map(Number);return a<.02?null:rgb(r/255,g/255,b/255)};
  try{for(let i=0;i<pages.length;i++){
    onStep(`${i+1} / ${pages.length}쪽 만드는 중`);if(i%3==0)await new Promise(r=>setTimeout(r));
    host.innerHTML=pages[i].html;const pe=host.firstElementChild,O=pe.getBoundingClientRect(),pg=pdf.addPage([PW*S,PH*S]);
    for(const im of pe.querySelectorAll('img'))await im.decode().catch(()=>{});
    const X=x=>(x-O.left)*S,Y=y=>(PH-(y-O.top))*S;
    const box=(el,cs)=>{for(const r of el.getClientRects()){if(!r.width||!r.height)continue;
      const bg=col(cs.backgroundColor),rd=Math.min(parseFloat(cs.borderTopLeftRadius)||0,r.width/2,r.height/2),bw=parseFloat(cs.borderTopWidth),lw=parseFloat(cs.borderLeftWidth);
      const path=k=>{const w=r.width,h=r.height;return`M${k} 0H${w-k}Q${w} 0 ${w} ${k}V${h-k}Q${w} ${h} ${w-k} ${h}H${k}Q0 ${h} 0 ${h-k}V${k}Q0 0 ${k} 0Z`};
      if(rd>1&&bw&&lw){pg.drawSvgPath(path(rd),{x:X(r.left),y:Y(r.top),scale:S,color:bg||undefined,borderColor:col(cs.borderTopColor)||undefined,borderWidth:bw,borderDashArray:cs.borderTopStyle==='dashed'?[4,3]:undefined});continue}
      if(bg)rd>1?pg.drawSvgPath(path(rd),{x:X(r.left),y:Y(r.top),scale:S,color:bg}):pg.drawRectangle({x:X(r.left),y:Y(r.bottom),width:r.width*S,height:r.height*S,color:bg});
      for(const[k,a,b,c,e]of[['Top',r.left,r.top,r.right,r.top],['Bottom',r.left,r.bottom,r.right,r.bottom],['Left',r.left,r.top,r.left,r.bottom],['Right',r.right,r.top,r.right,r.bottom]]){
        const w=parseFloat(cs[`border${k}Width`]),st=cs[`border${k}Style`],cc=col(cs[`border${k}Color`]);if(!w||st==='none'||!cc)continue;
        const o=k==='Top'||k==='Left'?w/2:-w/2,dx=k==='Left'||k==='Right'?o:0,dy=dx?0:o;
        pg.drawLine({start:{x:X(a+dx),y:Y(b+dy)},end:{x:X(c+dx),y:Y(e+dy)},thickness:w*S,color:cc,dashArray:st==='dashed'?[3,2]:st==='dotted'?[1,2]:undefined})}
    }};
    const text=(n,cs)=>{const c=col(cs.color);if(!c)return;const fs=parseFloat(cs.fontSize),w=+cs.fontWeight>=600?1:0,R=document.createRange(),s=n.data;let run='',x0=0,top=0,last=null,bot=0;
      const flush=()=>{if(run.trim())pg.drawText(run,{x:X(x0),y:Y((top+bot)/2+(M[w].a-M[w].d)/2*fs),size:fs*S,font:F[w],color:c});run=''};
      let p=0;for(const ch of s){const q=p;p+=ch.length;R.setStart(n,q);R.setEnd(n,p);const r=R.getClientRects()[0];
        if(!r||!r.width||/\s/.test(ch)){flush();continue}
        const has=M[w].f.hasGlyphForCodePoint(ch.codePointAt(0));
        if(!has){flush();const k=4,cv=document.createElement('canvas');cv.width=Math.ceil(r.width*k)+8;cv.height=Math.ceil(r.height*k);const g=cv.getContext('2d');g.font=`${cs.fontWeight} ${fs*k}px ${cs.fontFamily}`;g.fillStyle=cs.color;g.textBaseline='alphabetic';g.fillText(ch,2,(r.height/2+(M[w].a-M[w].d)/2*fs)*k);late.push([cv,r]);continue}
        if(run&&Math.abs(r.top-top)>2)flush();if(!run){x0=r.left;top=r.top;bot=r.bottom}run+=ch}
      flush()};
    const late=[];
    const walk=async el=>{const cs=getComputedStyle(el);if(cs.display==='none'||cs.visibility==='hidden')return;
      if(el.tagName==='svg'){const r=el.getBoundingClientRect(),k=r.width/el.viewBox.baseVal.width;for(const q of el.querySelectorAll('path')){const c=col(getComputedStyle(q).fill);if(c)pg.drawSvgPath(q.getAttribute('d'),{x:X(r.left),y:Y(r.top),scale:S*k,color:c})}return}
      if(el.tagName==='IMG'){const r=el.getBoundingClientRect();try{const m=ims[el.src]??=await pdf.embedJpg((await imgBytes(el.src)).bytes);pg.drawImage(m,{x:X(r.left),y:Y(r.bottom),width:r.width*S,height:r.height*S})}catch{warn.add('불러오지 못한 그림이 있어요')}return}
      box(el,cs);for(const n of el.childNodes)n.nodeType===3?text(n,cs):n.nodeType===1&&await walk(n)};
    await walk(pe);
    for(const[cv,r]of late){const u=cv.toDataURL('image/png');const m=await pdf.embedPng(u);pg.drawImage(m,{x:X(r.left)-.4,y:Y(r.bottom),width:cv.width/4*S,height:r.height*S})}
  }}finally{host.remove()}
  onStep('파일로 묶는 중');return pdf.save();
}
const warn=new Set;

/* ---------- 한글(HWPX) ---------- */
const xe=s=>str(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
async function makeHWPX(d,T){
  await lib('zip');const zip=await JSZip.loadAsync(HWPX_BASE,{base64:true});
  let head=await zip.file('Contents/header.xml').async('string'),sec=await zip.file('Contents/section0.xml').async('string'),hpf=await zip.file('Contents/content.hpf').async('string');
  const TH=THEMES[d.theme],CP=[],PP=[],BF=[],bins=[],c0=+/charProperties itemCnt="(\d+)"/.exec(head)[1],p0=+/paraProperties itemCnt="(\d+)"/.exec(head)[1],b0=+/borderFills itemCnt="(\d+)"/.exec(head)[1];
  const ref=(L,base,k)=>{let i=L.indexOf(k);if(i<0)i=L.push(k)-1;return base+i};
  const sev=(t,v)=>`<hh:${t} ${['hangul','latin','hanja','japanese','other','symbol','user'].map(k=>`${k}="${v}"`).join(' ')}/>`;
  const cp=(sz=d.size,c='#1a1a1a',bold=0,ul=0)=>ref(CP,c0,JSON.stringify([sz,c,bold,ul]));
  const pp=(al='JUSTIFY',left=0,ind=0,prev=0,next=0,keep=0,ls=165)=>ref(PP,p0,JSON.stringify([al,left,ind,prev,next,keep,ls]));
  const bf=(l,r,t,b,fill)=>ref(BF,b0+1,JSON.stringify([l,r,t,b,fill||'']));
  let id=1000;const nid=()=>++id,W0=59528-2*5100;
  /* 인라인 → run */
  const runs=(s,sz,c,bold)=>{let o='';for(const m of str(s).matchAll(/\*\*(.+?)\*\*|\{\{(.*?)\}\}|((?:(?!\*\*.+?\*\*|\{\{.*?\}\})[\s\S])+)/g)){
      if(m[1]!=null){o+=runs(m[1],sz,c,1);continue}
      const t=m[2]!=null?(T?` ${m[2]} `:'\u00a0'.repeat(Math.max(10,[...m[2]].length*4))):m[3];
      o+=`<hp:run charPrIDRef="${m[2]!=null?cp(sz,T?'#d42a1c':'#1a1a1a',T,1):cp(sz,c,bold)}"><hp:t>${xe(t).replace(/\n/g,'<hp:lineBreak/>')}</hp:t></hp:run>`}
    return o||`<hp:run charPrIDRef="${cp(sz,c,bold)}"><hp:t/></hp:run>`};
  const P=(inner,ppr,brk)=>`<hp:p id="${nid()}" paraPrIDRef="${ppr}" styleIDRef="0" pageBreak="${brk?1:0}" columnBreak="0" merged="0">${inner}</hp:p>`;
  const para=(s,o={})=>P(runs(s,o.sz,o.c,o.b),pp(o.al,o.l,o.i,o.pv,o.nx,o.k,o.ls),o.brk);
  /* 표: rows=[[{x:문단들,b:테두리}]] */
  const tbl=(rows,ws,hdr,sp=400,brk)=>{const W=ws.reduce((a,b)=>a+b,0),h=1700;return P(`<hp:run charPrIDRef="${cp()}"><hp:tbl id="${nid()}" zOrder="0" numberingType="TABLE" textWrap="TOP_AND_BOTTOM" textFlow="BOTH_SIDES" lock="0" dropcapstyle="None" pageBreak="CELL" repeatHeader="${hdr?1:0}" rowCnt="${rows.length}" colCnt="${ws.length}" cellSpacing="0" borderFillIDRef="${b0}" noAdjust="0"><hp:sz width="${W}" widthRelTo="ABSOLUTE" height="${h*rows.length}" heightRelTo="ABSOLUTE" protect="0"/><hp:pos treatAsChar="0" affectLSpacing="0" flowWithText="1" allowOverlap="0" holdAnchorAndSO="0" vertRelTo="PARA" horzRelTo="COLUMN" vertAlign="TOP" horzAlign="LEFT" vertOffset="0" horzOffset="0"/><hp:outMargin left="0" right="0" top="283" bottom="283"/><hp:inMargin left="566" right="566" top="283" bottom="283"/>${rows.map((r,y)=>`<hp:tr>${r.map((c,x)=>`<hp:tc name="" header="${hdr&&!y?1:0}" hasMargin="0" protect="0" editable="0" dirty="0" borderFillIDRef="${c.b}"><hp:subList id="" textDirection="HORIZONTAL" lineWrap="BREAK" vertAlign="CENTER" linkListIDRef="0" linkListNextIDRef="0" textWidth="0" textHeight="0" hasTextRef="0" hasNumRef="0">${c.x}</hp:subList><hp:cellAddr colAddr="${x}" rowAddr="${y}"/><hp:cellSpan colSpan="1" rowSpan="1"/><hp:cellSz width="${ws[x]}" height="${h}"/><hp:cellMargin left="566" right="566" top="283" bottom="283"/></hp:tc>`).join('')}</hp:tr>`).join('')}</hp:tbl></hp:run>`,pp('LEFT',0,0,0,sp),brk)};
  const no='',ln='#9aa0a8',B={box:bf(ln,ln,ln,ln),side:bf(TH.m,TH.m,TH.m,TH.m,TH.t),head:bf(ln,ln,TH.m,TH.m,TH.t),row:bf(ln,ln,ln,ln),wl:bf(no,no,no,ln),un:bf(no,no,no,TH.m),uno:bf(no,no,no,TH.m,TH.m),goal:bf(no,no,no,no,TH.t)};
  const one=(x,b,sp,brk)=>tbl([[{x,b}]],[W0],0,sp,brk),write=n=>n?tbl(Array.from({length:n},()=>[{x:para('',{sz:d.size+2}),b:B.wl}]),[W0],0):'';
  const N=numbering(d),out=[];let brk=0;const z=d.size,push=(f)=>{out.push(f(brk));brk=0};
  const answer=(l,s)=>para(`**[${l}]** ${s}`,{c:'#d42a1c',sz:z-1,l:900,pv:100,nx:200});
  if(d.cover!=='none'){out.push(para([d.grade,d.subject].filter(Boolean).join('  '),{sz:14,c:TH.s,b:1,al:'LEFT',pv:12000,nx:600}),para(d.title,{sz:32,c:TH.m,b:1,al:'LEFT',nx:600,ls:130}),para(d.subtitle+(T?'  [교사용]':''),{sz:15,al:'LEFT',nx:24000}),para(d.author,{sz:12,al:'LEFT'}));brk=1}
  else out.push(para(d.title+(T?'  [교사용]':''),{sz:18,c:TH.m,b:1,al:'CENTER',nx:300}),para('학년        반        번호        이름                    ',{sz:10,al:'RIGHT',nx:500}));
  let first=1;
  for(const b of d.blocks){switch(b.t){
    case'break':brk=1;break;
    case'unit':if(!first)brk=1;push(k=>tbl([[{x:para(b.no,{sz:24,c:'#ffffff',b:1,al:'CENTER'}),b:B.uno},{x:(b.part?para(b.part,{sz:10,c:TH.s,b:1,al:'LEFT'}):'')+para(b.title,{sz:19,c:TH.m,b:1,al:'LEFT'}),b:B.un}]],[6200,W0-6200],0,300,k));if(b.goals.length)out.push(one(para('학습 목표',{sz:z,b:1,c:TH.m})+b.goals.map(g=>para('• '+g,{l:700,i:-700})).join(''),B.goal));break;
    case'h1':push(k=>para('■ '+b.text,{sz:z+3.5,c:TH.m,b:1,al:'LEFT',pv:900,nx:350,k:1,brk:k}));break;
    case'h2':push(k=>para(b.text,{sz:z+1.5,b:1,al:'LEFT',pv:500,nx:200,k:1,brk:k}));break;
    case'body':b.lines.forEach(l=>push(k=>{const[v,s]=lineParts(l);return para((v?v==1?'• ':'– ':'')+s,{l:v*900,i:v?-700:0,nx:120,brk:k})}));break;
    case'note':if(T)push(k=>para('**[수업 메모]** '+b.text,{sz:z-1,c:'#d42a1c',nx:250,brk:k}));break;
    case'side':push(k=>one(para(`${b.kind}  ${b.title}`,{b:1,c:TH.m,al:'LEFT'})+str(b.text).split('\n').map(t=>para(t,{sz:z-.5})).join(''),B.side,400,k));break;
    case'table':{if(b.cap)push(k=>para(b.cap,{sz:z-1,al:'LEFT',k:1,brk:k}));const n=b.head.length,ws=b.head.map((h,i)=>Math.min(34,Math.max(7,...[h,...b.rows.map(r=>r[i])].map(x=>plain(x).length*.75+4)))),s=ws.reduce((a,c)=>a+c,0),w=ws.map(x=>Math.round(W0*x/s)),has=b.head.some(Boolean);
      const rs=[...(has?[b.head.map(c=>({x:para(c,{b:1,c:TH.m,al:'CENTER',sz:z-.5}),b:B.head}))]:[]),...b.rows.map(r=>r.map((c,i)=>({x:str(c).split('\n').map(t=>para(t,{al:i?'LEFT':'CENTER',sz:z-.5,ls:150})).join(''),b:B.row})))];if(rs.length)push(k=>tbl(rs,w,has,400,k));break}
    case'flow':{const n=b.steps.length;if(!n)break;const a=2000,w=Math.floor((W0-a*(n-1))/n),e=bf(no,no,no,no);push(k=>tbl([b.steps.flatMap((s,i)=>[...(i?[{x:para('▶',{c:TH.s,al:'CENTER'}),b:e}]:[]),{x:para(`${i+1}. ${s}`,{al:'CENTER',sz:z-.5}),b:B.side}])],b.steps.flatMap((_,i)=>i?[a,w]:[w]),0,200,k));if(b.cap)out.push(para(b.cap,{sz:z-1.5,al:'CENTER',nx:300}));break}
    case'img':{if(!b.src)break;try{const m=await imgBytes(b.src),nm='BIN'+String(bins.length+1).padStart(4,'0');bins.push([nm,m.bytes]);const w=Math.round(W0*b.w/100),h=Math.round(w*m.h/m.w),i=nid(),I='e1="1" e2="0" e3="0" e4="0" e5="1" e6="0"';
      push(k=>P(`<hp:run charPrIDRef="${cp()}"><hp:pic id="${i}" zOrder="1" numberingType="PICTURE" textWrap="SQUARE" textFlow="BOTH_SIDES" lock="0" dropcapstyle="None" href="" groupLevel="0" instid="${i}" reverse="0"><hp:offset x="0" y="0"/><hp:orgSz width="${w}" height="${h}"/><hp:curSz width="${w}" height="${h}"/><hp:flip horizontal="0" vertical="0"/><hp:rotationInfo angle="0" centerX="${w>>1}" centerY="${h>>1}" rotateimage="1"/><hp:renderingInfo><hc:transMatrix ${I}/><hc:scaMatrix ${I}/><hc:rotMatrix ${I}/></hp:renderingInfo><hp:imgRect><hc:pt0 x="0" y="0"/><hc:pt1 x="${w}" y="0"/><hc:pt2 x="${w}" y="${h}"/><hc:pt3 x="0" y="${h}"/></hp:imgRect><hp:imgClip left="0" right="${w}" top="0" bottom="${h}"/><hp:inMargin left="0" right="0" top="0" bottom="0"/><hp:imgDim dimwidth="${w}" dimheight="${h}"/><hc:img binaryItemIDRef="${nm}" bright="0" contrast="0" effect="REAL_PIC" alpha="0"/><hp:effects/><hp:sz width="${w}" widthRelTo="ABSOLUTE" height="${h}" heightRelTo="ABSOLUTE" protect="0"/><hp:pos treatAsChar="1" affectLSpacing="0" flowWithText="1" allowOverlap="0" holdAnchorAndSO="0" vertRelTo="PARA" horzRelTo="COLUMN" vertAlign="TOP" horzAlign="LEFT" vertOffset="0" horzOffset="0"/><hp:outMargin left="0" right="0" top="0" bottom="0"/><hp:shapeComment/></hp:pic></hp:run>`,pp('CENTER',0,0,200,200),k));if(b.cap)out.push(para(b.cap,{sz:z-1.5,al:'CENTER',nx:300}))}catch{warn.add('불러오지 못한 그림이 있어요')}break}
    case'ox':push(k=>one(para(b.title,{b:1,c:TH.m,al:'LEFT'})+b.items.map((i,j)=>para(`${j+1}. ${i.q}  ( ${T?'{{'+i.a+'}}':'O , X'} )`,{l:900,i:-900,nx:80})).join(''),B.side,400,k));break;
    case'mc':push(k=>para(`**${N[b.id]}.** ${b.q}`,{l:1100,i:-1100,pv:600,nx:200,k:1,brk:k}));if(b.ref)out.push(one(b.ref.split('\n').map(t=>para(t,{})).join(''),B.box,200));b.choices.forEach((c,i)=>out.push(para(`${CIR[i]} ${c}`,{l:2200,i:-1100,nx:60,...(T&&b.a==i+1?{c:'#d42a1c',b:1}:{})})));if(T&&b.ex)out.push(answer('해설',b.ex));break;
    case'sa':push(k=>para(`**${N[b.id]}.** ${b.q}`,{l:1100,i:-1100,pv:600,nx:200,k:1,brk:k}));if(b.ref)out.push(one(b.ref.split('\n').map(t=>para(t,{})).join(''),B.box,200));if(T){out.push(answer('예시 답안',b.a));if(b.ex)out.push(answer('채점 기준',b.ex))}else out.push(write(b.lines));break;
    case'act':push(k=>one(para('활동  '+b.title,{b:1,c:TH.m,sz:z+1,al:'LEFT',nx:150})+b.steps.map((s,i)=>para(`(${i+1}) ${s}`,{l:1300,i:-1300,nx:80})).join(''),B.box,100,k));out.push(write(b.lines));break;
  }first=0}
  if(d.key==='both'||(d.key==='teacher'&&T)){const k=[];for(const b of d.blocks){if(b.t==='unit')k.push(para(`${b.no} ${b.title}`,{b:1,pv:300,nx:100}));if(b.t==='ox')k.push(para(`**${b.title}** ${b.items.map((i,j)=>`${j+1}. ${i.a}${i.ex?` (${i.ex})`:''}`).join('   ')}`,{sz:z-1,nx:100}));if(b.t==='mc')k.push(para(`**${N[b.id]}. ${CIR[b.a-1]}** ${b.ex}`,{sz:z-1,nx:100}));if(b.t==='sa')k.push(para(`**${N[b.id]}. 서답형** ${b.a}${b.ex?` / 채점 기준: ${b.ex}`:''}`,{sz:z-1,nx:100}));
      const m=[...((b.t==='body'?b.lines:b.t==='table'?b.rows.flat():[]).join('\n')).matchAll(/\{\{(.*?)\}\}/g)].map(x=>x[1]);if(m.length)k.push(para(`**빈칸** ${m.join(', ')}`,{sz:z-1,nx:100}))}
    if(k.length)out.push(para('정답과 해설',{sz:16,b:1,c:TH.m,brk:1,nx:400}),...k)}
  /* 조립 */
  const cpx=CP.map((k,i)=>{const[sz,c,b,u]=JSON.parse(k);return`<hh:charPr id="${c0+i}" height="${Math.round(sz*100)}" textColor="${c}" shadeColor="none" useFontSpace="0" useKerning="0" symMark="NONE" borderFillIDRef="2">${sev('fontRef',0)+sev('ratio',100)+sev('spacing',0)+sev('relSz',100)+sev('offset',0)}${b?'<hh:bold/>':''}<hh:underline type="${u?'BOTTOM':'NONE'}" shape="SOLID" color="#000000"/><hh:strikeout shape="NONE" color="#000000"/><hh:outline type="NONE"/><hh:shadow type="NONE" color="#C0C0C0" offsetX="10" offsetY="10"/></hh:charPr>`});
  const mg=([,l,i,p,n,,ls],k)=>`<hh:margin><hc:intent value="${i*k}" unit="HWPUNIT"/><hc:left value="${l*k}" unit="HWPUNIT"/><hc:right value="0" unit="HWPUNIT"/><hc:prev value="${p*k}" unit="HWPUNIT"/><hc:next value="${n*k}" unit="HWPUNIT"/></hh:margin><hh:lineSpacing type="PERCENT" value="${ls}" unit="HWPUNIT"/>`;
  const ppx=PP.map((k,i)=>{const v=JSON.parse(k);return`<hh:paraPr id="${p0+i}" tabPrIDRef="0" condense="0" fontLineHeight="0" snapToGrid="1" suppressLineNumbers="0" checked="0" textDir="LTR"><hh:align horizontal="${v[0]}" vertical="BASELINE"/><hh:heading type="NONE" idRef="0" level="0"/><hh:breakSetting breakLatinWord="KEEP_WORD" breakNonLatinWord="KEEP_WORD" widowOrphan="0" keepWithNext="${v[5]}" keepLines="0" pageBreakBefore="0" lineWrap="BREAK"/><hh:autoSpacing eAsianEng="0" eAsianNum="0"/><hp:switch><hp:case hp:required-namespace="http://www.hancom.co.kr/hwpml/2016/HwpUnitChar">${mg(v,1)}</hp:case><hp:default>${mg(v,2)}</hp:default></hp:switch><hh:border borderFillIDRef="2" offsetLeft="0" offsetRight="0" offsetTop="0" offsetBottom="0" connect="0" ignoreMargin="0"/></hh:paraPr>`});
  const bfx=BF.map((k,i)=>{const v=JSON.parse(k),e=(t,c)=>`<hh:${t}Border type="${c?'SOLID':'NONE'}" width="0.12 mm" color="${c||'#000000'}"/>`;return`<hh:borderFill id="${b0+1+i}" threeD="0" shadow="0" centerLine="NONE" breakCellSeparateLine="0"><hh:slash type="NONE" Crooked="0" isCounter="0"/><hh:backSlash type="NONE" Crooked="0" isCounter="0"/>${e('left',v[0])+e('right',v[1])+e('top',v[2])+e('bottom',v[3])}<hh:diagonal type="SOLID" width="0.1 mm" color="#000000"/>${v[4]?`<hc:fillBrush><hc:winBrush faceColor="${v[4]}" hatchColor="#999999" alpha="0"/></hc:fillBrush>`:''}</hh:borderFill>`});
  const add=(tag,xs)=>{head=head.replace(new RegExp(`(<hh:${tag} itemCnt=")(\\d+)`),(_,a,n)=>a+(+n+xs.length)).replace(`</hh:${tag}>`,xs.join('')+`</hh:${tag}>`)};
  add('charProperties',cpx);add('paraProperties',ppx);add('borderFills',bfx);
  sec=sec.replace(/left="8504" right="8504"/,'left="5100" right="5100"').replace(/<hp:run charPrIDRef="0"><hp:t\/><\/hp:run><hp:linesegarray>[\s\S]*?<\/hp:linesegarray>/,'<hp:run charPrIDRef="0"><hp:ctrl><hp:pageNum pos="BOTTOM_CENTER" formatType="DIGIT" sideChar="-"/></hp:ctrl><hp:t/></hp:run>').replace('</hs:sec>',()=>out.join('')+'</hs:sec>');
  hpf=hpf.replace(/synthetic-fixture-author/g,xe(d.author||'교재 공방')).replace('<opf:title/>',()=>`<opf:title>${xe(d.title)}</opf:title>`).replace(/2025-09-17T04:3\d:\d\dZ/g,new Date().toISOString().slice(0,19)+'Z').replace(/2025년 9월 17일[^<]*/,new Date().toLocaleString('ko-KR')).replace('</opf:manifest>',bins.map(([n])=>`<opf:item id="${n}" href="BinData/${n}.jpg" media-type="image/jpeg" isEmbeded="1"/>`).join('')+'</opf:manifest>');
  const o=new JSZip;o.file('mimetype','application/hwp+zip',{compression:'STORE'});
  for(const f of Object.values(zip.files))if(!f.dir&&!/^(mimetype|Preview\/PrvImage)/.test(f.name))o.file(f.name,await f.async('uint8array'));
  o.file('Contents/header.xml',head);o.file('Contents/section0.xml',sec);o.file('Contents/content.hpf',hpf);o.file('Preview/PrvText.txt',d.title);
  bins.forEach(([n,b])=>o.file(`BinData/${n}.jpg`,b));
  return o.generateAsync({type:'uint8array',compression:'DEFLATE',mimeType:'application/hwp+zip'});
}
