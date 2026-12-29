/* 문서 모델 · 블록 렌더 · 쪽 나누기 */
const PW=794,PH=1123;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>'b'+Math.random().toString(36).slice(2,8);
const THEMES={
  ink:{n:'남색·주홍',m:'#1f2f6b',s:'#e5482d',t:'#eceff9'},
  sky:{n:'파랑·산호',m:'#1565b4',s:'#ff7043',t:'#e6f1fc'},
  teal:{n:'청록·귤',m:'#0d6672',s:'#ef9a00',t:'#e3f2f3'},
  plum:{n:'자두·살구',m:'#7a1f4b',s:'#ec8a3a',t:'#f9ebf1'},
  forest:{n:'솔잎·겨자',m:'#2a5a34',s:'#d49a00',t:'#ebf3ea'},
  mono:{n:'흑백 인쇄',m:'#262626',s:'#6b6b6b',t:'#f0f0f0'}
};
/* 표지 그림: 모두 path 로만 그려 PDF 로 그대로 옮긴다. m=주색 s=강조 t=옅은색 w=흰색 */
const ci=(x,y,r)=>`M${x-r} ${y}A${r} ${r} 0 1 0 ${x+r} ${y}A${r} ${r} 0 1 0 ${x-r} ${y}Z`;
const COVERS={
  sheets:{n:'겹친 종이',ink:'m',a:[['t','M0 0H794V1123H0Z'],['m','M0 610L794 430V1123H0Z'],['s','M250 520L620 436L700 800L330 884Z'],['w','M190 560L560 500L620 880L250 940Z'],['m','M236 612L520 566L524 590L240 636Z'],['t','M246 668L548 619L551 637L249 686Z'],['t','M252 706L554 657L557 675L255 724Z'],['t','M258 744L470 710L473 728L261 762Z'],['s','M262 800L340 787L352 862L274 875Z'],['t','M368 790L584 755L587 773L371 808Z'],['t','M374 828L540 801L543 819L377 846Z']]},
  tiles:{n:'도형 타일',ink:'m',a:[['w','M0 0H794V1123H0Z'],...[0,1,2,3].flatMap(i=>[0,1,2].map(j=>{const u=198.5,x=i*u,y=527.5+j*u,k=(i*2+j*3)%5;
    return k==0?['m',`M${x} ${y}H${x+u}V${y+u}Z`]:k==1?['s',`M${x} ${y}A${u} ${u} 0 0 1 ${x+u} ${y+u}H${x}Z`]:k==2?['t',`M${x} ${y}H${x+u}V${y+u}H${x}Z`]:k==3?['m',`M${x+u} ${y}A${u} ${u} 0 0 0 ${x} ${y+u}H${x+u}Z`]:['s',ci(x+u/2,y+u/2,u/2)]}))]},
  band:{n:'색 띠',ink:'w',a:[['m','M0 0H794V1123H0Z'],['s','M0 760H794V1123H0Z'],['t',ci(610,760,250)],['w',ci(610,760,170)],['m',ci(610,760,92)]]},
  plain:{n:'단정하게',ink:'m',a:[['w','M0 0H794V1123H0Z'],['m','M0 0H34V1123H0Z'],['s','M34 0H44V1123H34Z'],['t','M96 700H794V708H96Z']]}
};
const TYPES={unit:'단원 시작',h1:'큰 제목',h2:'소제목',body:'본문',table:'표',flow:'흐름도',img:'그림',side:'보조단 글',ox:'OX 문항',mc:'객관식',sa:'서답형',act:'활동',note:'교사용 메모',break:'쪽 나눔'};
const arr=(v,d=[])=>Array.isArray(v)?v.map(x=>typeof x==='object'&&x?String(x.text??x.q??''):String(x??'')):typeof v==='string'&&v?v.split('\n'):d;
const str=v=>v==null?'':String(v);
const num=(v,d,a,b)=>{v=parseInt(v);return isNaN(v)?d:Math.min(b,Math.max(a,v))};
function norm(b){
  if(!b||!TYPES[b.t])return null;const id=/^b[a-z0-9]{3,12}$/.test(b.id)?b.id:uid(),o={id,t:b.t};
  switch(b.t){
    case'unit':return{...o,no:str(b.no||'1'),part:str(b.part),title:str(b.title),goals:arr(b.goals)};
    case'h1':case'h2':case'note':return{...o,text:str(b.text)};
    case'body':return{...o,lines:arr(b.lines||b.text,[''])};
    case'table':{const head=arr(b.head),rows=(Array.isArray(b.rows)?b.rows:[]).map(r=>arr(r));const n=Math.max(1,head.length,...rows.map(r=>r.length));const f=r=>Array.from({length:n},(_,i)=>r[i]??'');return{...o,head:f(head),rows:rows.map(f),cap:str(b.cap)}}
    case'flow':return{...o,steps:arr(b.steps).slice(0,6),cap:str(b.cap)};
    case'img':return{...o,src:/^(data:image\/|blob:|\/_blob\/)/.test(b.src)?b.src:'',cap:str(b.cap),w:num(b.w,70,15,100)};
    case'side':return{...o,kind:str(b.kind||'참고'),title:str(b.title),text:str(b.text)};
    case'ox':return{...o,title:str(b.title||'OX 확인'),side:b.side!==false,items:(Array.isArray(b.items)?b.items:[]).map(i=>({q:str(i?.q),a:/^(x|false|거짓|틀)/i.test(str(i?.a))?'X':'O',ex:str(i?.ex)}))};
    case'mc':return{...o,q:str(b.q),ref:str(b.ref),choices:arr(b.choices).map(c=>c.replace(/^\s*(?:[①-⑤]|\(?[1-5]\)|[1-5][.])\s*/,'')),a:num(b.a,1,1,9),ex:str(b.ex)};
    case'sa':return{...o,q:str(b.q),ref:str(b.ref),lines:num(b.lines,3,0,20),a:str(b.a),ex:str(b.ex)};
    case'act':return{...o,title:str(b.title),steps:arr(b.steps),lines:num(b.lines,4,0,24)};
    default:return o}
}
function normDoc(d){d=d||{};return{id:str(d.id)||'d'+Date.now().toString(36)+uid().slice(1),title:str(d.title)||'새 교재',subtitle:str(d.subtitle),subject:str(d.subject),grade:str(d.grade),author:str(d.author),
  kind:d.kind==='sheet'?'sheet':'book',theme:THEMES[d.theme]?d.theme:'ink',cover:COVERS[d.cover]||d.cover==='none'?d.cover:'sheets',toc:!!d.toc,key:['teacher','both','none'].includes(d.key)?d.key:'teacher',
  size:[10,10.5,11,12].includes(+d.size)?+d.size:d.kind==='sheet'?11:10.5,sample:!!d.sample,blocks:(Array.isArray(d.blocks)?d.blocks:[]).map(norm).filter(Boolean),updated:+d.updated||0}}

/* 인라인: **굵게**, {{빈칸}} */
const fmt=(s,T)=>esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\{\{(.*?)\}\}/g,(_,a)=>{const n=[...a].length;return`<span class="blk" style="min-width:${Math.max(3.4,n*1.45).toFixed(1)}em">${T?a:'\u00a0'}</span>`}).replace(/\n/g,'<br>');
const plain=s=>str(s).replace(/\*\*(.+?)\*\*/g,'$1').replace(/\{\{(.*?)\}\}/g,'$1');
const CIR='①②③④⑤⑥⑦⑧⑨';
const ed=(p,s,T,cls='',pre='')=>`<span class="ed ${cls}" data-p="${p}"${pre?` data-pre="${pre}"`:''}>${fmt(s,T)||'<i class="ph">내용</i>'}</span>`;
const rule=n=>Array.from({length:n},()=>'<div class="ln"></div>').join('');
function lineParts(l){const m=/^(-{1,2})\s+/.exec(l);return m?[m[1].length,l.slice(m[0].length),m[0]]:[0,l,'']}

/* 블록 하나 → 쪽을 나눌 수 있는 조각들 {h:html, k:다음과 붙이기} */
function atoms(b,T,q){
  const A=(h,k)=>({h,k:!!k});
  switch(b.t){
    case'unit':return[A(`<div class="unit"><div class="uno">${ed('no',b.no,T)}</div><div class="utx"><div class="upt">${ed('part',b.part,T)}</div><div class="utt">${ed('title',b.title,T)}</div></div></div>`+(b.goals.length?`<div class="goals"><b>학습 목표</b>${b.goals.map((g,i)=>`<div class="gl">${ed('goals.'+i,g,T)}</div>`).join('')}</div>`:''),1)];
    case'h1':return[A(`<div class="h1"><span class="hk"></span>${ed('text',b.text,T)}</div>`,1)];
    case'h2':return[A(`<div class="h2">${ed('text',b.text,T)}</div>`,1)];
    case'body':return b.lines.map((l,i)=>{const[v,s,pre]=lineParts(l);return A(`<div class="li l${v}">${v?`<span class="bu">${v==1?'•':'–'}</span>`:''}${ed('lines.'+i,s,T,'',pre)}</div>`)});
    case'table':{const n=b.head.length,ws=b.head.map((h,i)=>Math.min(34,Math.max(7,...[h,...b.rows.map(r=>r[i])].map(x=>Math.min(34,plain(x).length*.75+4))))),sum=ws.reduce((a,c)=>a+c,0),cg='<colgroup>'+ws.map(w=>`<col style="width:${(w/sum*100).toFixed(2)}%">`).join('')+'</colgroup>';
      const r=[];if(b.cap)r.push(A(`<div class="cap tc">${ed('cap',b.cap,T)}</div>`,1));
      if(b.head.some(Boolean))r.push(A(`<table class="tb th">${cg}<tr>${b.head.map((c,i)=>`<td>${ed('head.'+i,c,T)}</td>`).join('')}</tr></table>`,1));
      b.rows.forEach((row,j)=>r.push(A(`<table class="tb${j==b.rows.length-1?' last':''}">${cg}<tr>${row.map((c,i)=>`<td${i?'':' class="c0"'}>${ed(`rows.${j}.${i}`,c,T)}</td>`).join('')}</tr></table>`,b.rows.length>2&&(j==0||j==b.rows.length-2))));return r}
    case'flow':return[A(`<div class="flow">${b.steps.map((s,i)=>(i?'<div class="ar"><svg viewBox="0 0 12 12" width="12" height="12"><path d="M2 1L10 6L2 11Z"/></svg></div>':'')+`<div class="st"><b>${i+1}</b>${ed('steps.'+i,s,T)}</div>`).join('')}</div>${b.cap?`<div class="cap">${ed('cap',b.cap,T)}</div>`:''}`)];
    case'img':return[A(`<div class="im">${b.src?`<img src="${esc(b.src)}" style="width:${b.w}%" alt="${esc(b.cap)}">`:'<div class="noimg">오른쪽 블록 탭에서 그림을 넣어 주세요</div>'}${b.cap?`<div class="cap">${ed('cap',b.cap,T)}</div>`:''}</div>`)];
    case'side':return[A(`<div class="sd"><div class="sk">${ed('kind',b.kind,T)}</div><div class="stt">${ed('title',b.title,T)}</div><div class="sx">${ed('text',b.text,T)}</div></div>`)];
    case'ox':{const row=(i,j)=>`<div class="oxi"><b class="n">${String(j+1).padStart(2,'0')}</b><div class="oq">${ed(`items.${j}.q`,i.q,T)}<span class="oa">( ${T?`<em>${i.a}</em>`:'O , X'} )</span></div></div>`;
      if(b.side&&q.book)return[A(`<div class="oxh">${ed('title',b.title,T)}</div>${b.items.map(row).join('')}`)];
      return[A(`<div class="oxh w">${ed('title',b.title,T)}</div>`,1),...b.items.map((i,j)=>A(row(i,j)))]}
    case'mc':{const L=Math.max(...b.choices.map(c=>plain(c).length),0),c=L<=9?'c5':L<=20?'c2':'';
      return[A(`<div class="q"><b class="n">${String(q.n).padStart(2,'0')}</b><div class="qb"><div class="qq">${ed('q',b.q,T)}</div>${b.ref?`<div class="ref">${ed('ref',b.ref,T)}</div>`:''}<div class="ch ${c}">${b.choices.map((x,i)=>`<div class="${T&&b.a==i+1?'ok':''}"><span class="cn">${CIR[i]||i+1}</span>${ed('choices.'+i,x,T)}</div>`).join('')}</div>${T&&b.ex?`<div class="ex"><b>해설</b> ${ed('ex',b.ex,T)}</div>`:''}</div></div>`)]}
    case'sa':return[A(`<div class="q"><b class="n">${String(q.n).padStart(2,'0')}</b><div class="qb"><div class="qq">${ed('q',b.q,T)}</div>${b.ref?`<div class="ref">${ed('ref',b.ref,T)}</div>`:''}${T?`<div class="ex"><b>예시 답안</b> ${ed('a',b.a,T)}</div>${b.ex?`<div class="ex"><b>채점 기준</b> ${ed('ex',b.ex,T)}</div>`:''}`:rule(b.lines)}</div></div>`)];
    case'act':return[A(`<div class="act"><div class="ah"><span>활동</span>${ed('title',b.title,T)}</div>${b.steps.map((s,i)=>`<div class="as"><b>${i+1}</b>${ed('steps.'+i,s,T)}</div>`).join('')}${rule(b.lines)}</div>`)];
    case'note':return T?[A(`<div class="note"><b>수업 메모</b> ${ed('text',b.text,T)}</div>`)]:[];
  }return[]
}
const isSide=(b,d)=>d.kind==='book'&&(b.t==='side'||(b.t==='ox'&&b.side));
function numbering(d){let n=0;const m={};for(const b of d.blocks){if(b.t==='unit')n=0;if(b.t==='mc'||b.t==='sa')m[b.id]=++n}return m}
function keyAtoms(d,N){const o=[];let un='';
  for(const b of d.blocks){
    if(b.t==='unit')o.push({h:`<div class="h2">${esc(b.no)} ${esc(plain(b.title))}</div>`,k:1});
    if(b.t==='ox'&&b.items.length)o.push({h:`<div class="ky"><b>${esc(b.title)}</b> <span>${b.items.map((i,j)=>`${j+1}. ${i.a}${i.ex?` (${fmt(i.ex)})`:''}`).join('&ensp; ')}</span></div>`});
    if(b.t==='mc')o.push({h:`<div class="ky"><b>${N[b.id]}. ${CIR[b.a-1]||b.a}</b> <span>${fmt(b.ex,1)}</span></div>`});
    if(b.t==='sa')o.push({h:`<div class="ky"><b>${N[b.id]}. 서답형</b> <span>${fmt(b.a,1)}${b.ex?`<br>채점 기준: ${fmt(b.ex,1)}`:''}</span></div>`});
    if(b.t==='body'||b.t==='table'){const s=(b.t==='body'?b.lines:b.rows.flat()).join('\n'),m=[...s.matchAll(/\{\{(.*?)\}\}/g)].map(x=>x[1]);if(m.length)o.push({h:`<div class="ky"><b>빈칸</b> <span>${m.map(esc).join(', ')}</span></div>`})}
  }
  return o.some(x=>!x.k)?[{h:'<div class="h1"><span class="hk"></span>정답과 해설</div>',k:1},...o]:[]}

/* 쪽 나누기. host 는 화면 밖 측정용 요소 */
function paginate(d,T,host){
  const book=d.kind==='book',H=PH-(book?78:86)-66,N=numbering(d),items=[];
  for(const b of d.blocks){if(b.t==='break'){items.push({brk:1,id:b.id});continue}
    const side=isSide(b,d);atoms(b,T,{n:N[b.id],book}).forEach((a,i)=>items.push({...a,id:b.id,t:b.t,i,side,unit:b.t==='unit'}))}
  if(d.key==='both'||(d.key==='teacher'&&T)){const k=keyAtoms(d,N);if(k.length){items.push({brk:1,soft:1});k.forEach((a,i)=>items.push({...a,id:'',t:'key',i}))}}
  const wrap=x=>`<div class="atom a-${x.t}${x.i?'':' first'}" data-b="${x.id}">${x.h}</div>`;
  const vis=items.filter(x=>x.h);
  host.className='page '+d.kind;host.style.cssText=`--fs:${d.size*4/3}px;height:auto`;
  host.innerHTML=`<div class="main" style="position:static;height:auto">${vis.filter(x=>!x.side).map(wrap).join('')}</div><div class="sidec" style="position:static;height:auto">${vis.filter(x=>x.side).map(wrap).join('')}</div>`;
  const ms=host.querySelectorAll('.main>.atom'),ss=host.querySelectorAll('.sidec>.atom');let mi=0,si=0;
  for(const x of vis)x.H=(x.side?ss[si++]:ms[mi++]).getBoundingClientRect().height;
  host.innerHTML='';
  const pages=[];let c,pend=[];const place=(x,y)=>{c.side+=`<div style="position:absolute;top:${y}px;left:0;right:0">${wrap(x)}</div>`;c.sy=y+x.H+14};
  const open=()=>{c={main:'',side:'',y:0,sy:0,ids:[]};pages.push(c);const p=pend;pend=[];for(const x of p)side(x)};
  const side=x=>{let y=Math.max(c.sy,Math.min(c.y,H-x.H));if(y+x.H>H)y=c.sy;if(y+x.H>H&&c.sy>0){pend.push(x);return}c.ids.push(x.id);place(x,y)};
  open();
  items.forEach((x,i)=>{
    if(x.brk){if(c.main||c.side)open();return}
    if(x.side)return side(x);
    if(x.unit&&(c.main))open();
    let need=x.H,j=i,k=x.k;while(k&&items[j+1]&&!items[j+1].brk){j++;if(items[j].side)continue;need+=items[j].H;k=items[j].k}
    if(c.y&&c.y+Math.min(need,H)>H)open();
    c.main+=wrap(x);c.ids.push(x.id);c.y+=x.H;
  });
  let g=0;while(pend.length&&g++<50)open();
  if(pages.length>1&&!pages.at(-1).main&&!pages.at(-1).side)pages.pop();
  /* 표지·차례 */
  const front=[];if(d.cover!=='none')front.push({cover:1,ids:[]});
  const ent=d.blocks.filter(b=>b.t==='unit'||b.t==='h1').map(b=>({b,u:b.t==='unit'}));
  if(d.toc&&ent.length)for(let i=0;i<ent.length;i+=28)front.push({toc:ent.slice(i,i+28),ids:[]});
  const all=[...front,...pages],pg={};all.forEach((p,i)=>p.ids.forEach(id=>{pg[id]??=i}));
  const TH=THEMES[d.theme],vars=`--m:${TH.m};--s:${TH.s};--t:${TH.t};--fs:${d.size*4/3}px`;
  let curU='';const uAt={};d.blocks.forEach(b=>{if(b.t==='unit'&&pg[b.id]!=null)uAt[pg[b.id]]=plain(b.title)});
  return{pg,pages:all.map((p,i)=>{
    if(uAt[i])curU=uAt[i];const R=(i+1)%2;
    if(p.cover){const C=COVERS[d.cover],col={m:'var(--m)',s:'var(--s)',t:'var(--t)',w:'#fff'};
      return{html:`<div class="page cover" style="${vars}"><svg viewBox="0 0 ${PW} ${PH}" width="${PW}" height="${PH}">${C.a.map(([k,q])=>`<path d="${q}" style="fill:${col[k]}"/>`).join('')}</svg><div class="cv" style="color:${col[C.ink]}"><div class="cg">${esc([d.grade,d.subject].filter(Boolean).join('  '))}</div><div class="ct">${esc(d.title)}</div><div class="cs">${esc(d.subtitle)}</div>${T?'<div class="cb">교사용</div>':''}</div><div class="ca" style="color:${d.cover==='band'?'#fff':d.cover==='sheets'?'#fff':d.cover==='tiles'?'transparent':'var(--m)'}">${esc(d.author)}</div></div>`,label:'표지'}}
    if(p.toc)return{html:`<div class="page tocp" style="${vars}"><div class="main"><div class="tt">차례</div>${p.toc.map(({b,u})=>`<div class="tr${u?' u':''}"><span>${u?`<b>${esc(b.no)}</b> `:''}${esc(plain(u?b.title:b.text))}</span><i></i><span>${(pg[b.id]??0)+1}</span></div>`).join('')}</div></div>`,label:'차례'};
    return{html:`<div class="page ${d.kind} ${R?'odd':'even'}" style="${vars}">${book?'<div class="sbg"></div>':''}<div class="hd">${i===front.length&&!book?`<div class="shd"><div><b>${esc(d.title)}</b><span>${esc([d.grade,d.subject].filter(Boolean).join(' '))}</span></div><div class="nm">학년 <u></u> 반 <u></u> 번호 <u></u> 이름 <u class="l"></u></div></div>`:`<span class="rh">${esc([d.subject,curU||d.title].filter(Boolean).join('  |  '))}</span>`}</div><div class="main">${p.main}</div>${book?`<div class="sidec">${p.side}</div>`:''}<div class="ft"><b>${i+1}</b>${T?'<span>교사용</span>':''}</div></div>`,label:String(i+1)}
  })}}

const SAMPLE={title:'전자상거래의 이해',subtitle:'개념 정리와 확인 문제',subject:'전자상거래실무',grade:'고2',author:'예시 교재',kind:'book',theme:'ink',cover:'sheets',toc:false,sample:true,blocks:[
{t:'unit',no:'01',part:'전자상거래의 기초',title:'전자상거래의 개념과 유형',goals:['전통적 상거래와 전자상거래의 차이를 설명할 수 있다.','거래 주체에 따라 전자상거래 유형을 구분할 수 있다.']},
{t:'h1',text:'전자상거래의 뜻과 특징'},
{t:'ox',title:'개념 확인 OX',items:[{q:'주문만 온라인으로 하고 상품을 택배로 받으면 전자상거래가 아니다.',a:'X',ex:'계약이 온라인에서 이루어지면 배송이 오프라인이어도 전자상거래'},{q:'전자상거래에서는 판매자가 고객의 구매 기록을 자료로 모으기 쉽다.',a:'O'},{q:'정부 기관이 온라인으로 물품을 조달하는 것은 B2C에 해당한다.',a:'X',ex:'기업과 정부 사이의 거래인 B2G'},{q:'중고 거래 앱에서 개인끼리 물건을 사고파는 것은 C2C이다.',a:'O'}]},
{t:'body',lines:['**전자상거래**란 재화나 용역의 거래 과정 전부 또는 일부를 {{전자문서}} 등 전자적 방식으로 처리하는 상거래를 말한다.','- 상품 탐색, 주문, 결제처럼 거래의 핵심 단계가 온라인에서 이루어진다.','- 실물 상품의 배송은 오프라인으로 이루어지지만, 음원·전자책 같은 디지털 상품은 전달까지 온라인으로 끝난다.']},
{t:'h2',text:'전통적 상거래와 비교하기'},
{t:'table',head:['구분','전통적 상거래','전자상거래'],rows:[['유통 경로','도매상·소매상을 거침','중간 단계가 줄어 {{직거래}}가 가능함'],['거래 시간','영업시간에 한정됨','24시간 거래할 수 있음'],['판매 장소','점포가 필요함','가상 공간의 쇼핑몰을 이용함'],['고객 정보','판매원이 직접 파악함','접속·구매 기록이 자료로 쌓임'],['마케팅','기업이 알리는 일방향 방식','고객 반응을 주고받는 {{쌍방향}} 방식']]},
{t:'side',kind:'참고',title:'디지털 상품과 배송',text:'음원, 전자책, 소프트웨어처럼 내려받는 상품은 배송비와 재고가 거의 없다. 대신 불법 복제를 막는 장치가 필요하다.'},
{t:'note',text:'도입에서 “오늘 아침 앱으로 산 것”을 2명에게 물어보고, 그 거래의 어느 단계가 온라인이었는지 표에 표시하게 한다.'},
{t:'h1',text:'거래 주체에 따른 유형'},
{t:'body',lines:['전자상거래는 **누가 누구에게** 파는지에 따라 나눈다. 앞 글자가 공급하는 쪽, 뒤 글자가 구매하는 쪽이다.','- B는 기업(Business), C는 소비자(Consumer), G는 정부(Government)를 뜻한다.']},
{t:'table',head:['유형','거래 관계','사례'],rows:[['{{B2C}}','기업 → 소비자','온라인 쇼핑몰에서 옷을 주문함'],['B2B','기업 → 기업','식당이 식자재 도매몰에서 재료를 삼'],['{{C2C}}','소비자 → 소비자','중고 거래 앱에서 자전거를 팖'],['B2G','기업 → 정부','학교가 조달 시스템으로 비품을 구입함']]},
{t:'side',kind:'용어',title:'플랫폼',text:'판매자와 구매자가 만나 거래하도록 이어 주는 온라인 장터. 직접 팔지 않고 중개하는 사업자를 통신판매중개자라고 한다.'},
{t:'h1',text:'온라인 주문은 이렇게 흘러간다'},
{t:'flow',steps:['상품 탐색','장바구니·주문','전자 결제','포장·배송','구매 확정'],cap:'소비자가 보는 주문 흐름'},
{t:'body',lines:['결제와 배송 사이에 시간 차이가 있어 구매자와 판매자 모두 위험을 안는다. 이를 줄이는 장치가 **{{에스크로}}**(결제대금예치)이다.','- 구매자가 낸 돈을 제3자가 맡아 두었다가, 상품이 도착한 뒤 판매자에게 보낸다.']},
{t:'act',title:'나의 최근 온라인 구매 분석하기',steps:['최근 온라인으로 산 물건 하나를 떠올려 거래 유형(B2C, C2C 등)을 적어 보자.','탐색부터 구매 확정까지 단계별로 불편했던 점을 한 가지씩 적어 보자.'],lines:5},
{t:'h1',text:'실력 확인 문제'},
{t:'mc',q:'다음 사례에 해당하는 전자상거래 유형으로 옳은 것은?',ref:'분식집을 운영하는 A씨는 매주 월요일 식자재 전문 온라인몰에서 떡과 어묵을 대량으로 주문한다. 이 온라인몰은 사업자 등록을 한 회원에게만 판매한다.',choices:['B2B','B2C','B2G','C2C','G2C'],a:1,ex:'식자재몰(기업)이 분식집(기업)에 판매하므로 B2B이다. 구매자가 개인처럼 보여도 사업 목적의 구매라는 점이 판단 기준이다.'},
{t:'mc',q:'에스크로에 대한 설명으로 가장 적절한 것은?',choices:['판매자가 상품을 먼저 보내고 대금은 한 달 뒤에 받는 방식이다.','제3자가 대금을 보관하다가 상품 수령이 확인되면 판매자에게 지급한다.','구매자의 카드 정보를 판매자가 직접 보관하여 결제를 빠르게 한다.','상품이 마음에 들지 않을 때 다른 상품으로만 바꾸어 주는 제도이다.','배송 회사가 상품 가격을 보증하고 파손되면 대신 배상하는 제도이다.'],a:2,ex:'에스크로의 핵심은 대금을 맡아 두는 제3자의 존재와, 상품 수령 확인 뒤 지급이라는 순서이다.'},
{t:'mc',q:'<보기>에서 전자상거래에 대한 설명으로 옳은 것만을 모두 고른 것은?',ref:'ㄱ. 전자책을 사서 내려받으면 상품 전달까지 온라인으로 끝난다.\nㄴ. 유통 단계가 줄어 판매자와 구매자가 직접 거래할 수 있다.\nㄷ. 실물 상품을 택배로 받는 거래는 전자상거래에서 제외된다.',choices:['ㄱ','ㄷ','ㄱ, ㄴ','ㄴ, ㄷ','ㄱ, ㄴ, ㄷ'],a:3,ex:'ㄷ은 틀렸다. 주문과 결제가 전자적으로 처리되면 배송이 오프라인이어도 전자상거래이다.'},
{t:'sa',q:'온라인 쇼핑몰에서 결제와 배송 사이의 시간 차이 때문에 구매자가 겪을 수 있는 위험을 한 가지 쓰고, 에스크로가 그 위험을 어떻게 줄이는지 서술하시오.',lines:4,a:'돈을 먼저 냈는데 상품을 받지 못할 위험이 있다. 에스크로는 제3자가 대금을 맡아 두었다가 상품이 도착한 뒤 판매자에게 보내므로, 상품이 오지 않으면 구매자가 돈을 돌려받을 수 있다.',ex:'위험 제시 2점, 대금 보관과 지급 시점을 모두 설명하면 3점'},
{t:'sa',q:'같은 상품을 파는 오프라인 매장과 비교하여, 온라인 쇼핑몰이 고객 관리에서 유리한 점을 ‘구매 기록’이라는 말을 넣어 서술하시오.',lines:3,a:'고객의 접속 및 구매 기록이 자료로 쌓이므로, 이를 분석해 고객마다 알맞은 상품을 추천하거나 할인 혜택을 줄 수 있다.',ex:'구매 기록이 쌓인다는 점 2점, 활용 방법(추천·맞춤 혜택 등) 2점'}
]};
