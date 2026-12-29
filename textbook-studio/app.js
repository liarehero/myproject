{
const $=i=>document.getElementById(i),app=document.querySelector('.app');
let D,T=false,sel='',zoom=0,spread=true,undo=[],redo=[],Z=1,lay,tabL='toc',tabR='ai',role='chat',editing=null,busy=null,find='';
let sample=null,limits=null,dl=null,db=null,assets=null,col=null,docs={},dbReady=false,mats=[],chat=[],found=[],issues=null,note='';
const opt={topic:'',len:'보통 (4~6쪽)',blank:true,quiz:true,note:true,cont:false,ox:5,mc:5,sa:3,lv:'중상 (적용·분석 위주)',ask:'',scope:'all'};
let store;try{store=localStorage;store.getItem('x')}catch{store={getItem(){},setItem(){}}}

/* ---- 알림 ---- */
let tt;function toast(m,act,fn){const t=$('toast');t.textContent=m;if(act){const b=document.createElement('button');b.textContent=act;b.onclick=()=>{t.hidden=true;fn()};t.append(b)}t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,act?9000:4500)}
function dialog(html,on){const g=$('dlg');g.innerHTML=html;g.onclick=e=>{const k=e.target.closest('[data-k]')?.dataset.k;if(k){const v=on?.(k,g);if(v!==false)g.close()}};g.showModal()}

/* ---- 상태 바꾸기 ---- */
const snap=()=>JSON.stringify(D);
function mutate(fn,quiet){undo.push(snap());if(undo.length>80)undo.shift();redo=[];fn();D.sample=false;touch();draw(quiet)}
function touch(){D.updated=Date.now();save()}
function step(a,b){if(!a.length||busy)return;b.push(snap());const id=D.id;D=normDoc(JSON.parse(a.pop()));D.id=id;touch();draw()}
const at=id=>D.blocks.findIndex(b=>b.id===id),cur=()=>D.blocks[at(sel)];

/* ---- 저장: 문서 하나당 한 행, 한 번에 하나씩 ---- */
let sT,writing=false,again=false;
function status(s){$('sv').textContent=s}
function save(){if(D.sample){status('예시 교재');return}status('저장 중');clearTimeout(sT);sT=setTimeout(flush,1100)}
async function flush(){if(D.sample)return;if(writing){again=true;return}
  if(!dbReady){try{store.setItem('gyojae-draft',snap());status('이 브라우저에 저장됨')}catch{status('저장 안 됨')}return}
  writing=true;const d=D,body=snap();try{await col.doc(d.id).set({title:d.title,updated:d.updated,body});docs[d.id]={title:d.title,updated:d.updated,body};if(D.id===d.id)status(snap()===body?'저장됨':'저장 중')}
  catch(e){status('저장 안 됨');toast('저장하지 못했어요. 작업본 파일로 내려받아 두세요.','다시 저장',flush)}
  writing=false;if(tabL==='docs')left();if(again||snap()!==body&&D.id===d.id){again=false;flush()}}

/* ---- 그리기 ---- */
function draw(quiet){
  if(editing)return;lay=paginate(D,T,$('ms'));$('ti').value=D.title;if(D.sample)status('예시 교재');
  const st=$('desk').scrollTop;pages();$('desk').scrollTop=st;left();if(!quiet)right();
  $('bU').disabled=!undo.length;$('bR').disabled=!redo.length;$('edS').setAttribute('aria-pressed',!T);$('edT').setAttribute('aria-pressed',T);
  const c=k=>D.blocks.filter(b=>b.t===k).length,ox=D.blocks.reduce((a,b)=>a+(b.t==='ox'?b.items.length:0),0);
  $('st').textContent=`${lay.pages.length}쪽  ·  A4  ·  ${T?'교사용':'학생용'}  ·  객관식 ${c('mc')}, 서답형 ${c('sa')}, OX ${ox}  ·  글을 두 번 눌러 바로 고칠 수 있어요`;
}
function pages(){
  const w=$('desk').clientWidth-34,two=spread&&w>620;Z=zoom||Math.min(1.15,two?(w-6)/(PW*2):Math.min(w/PW,.95));$('zf').textContent=Math.round(Z*100)+'%';$('vw').textContent=spread?'펼침면':'한 쪽씩';
  const ph=lay.pages.map((p,i)=>`<div class="pw" data-i="${i}" style="width:${PW*Z}px;height:${PH*Z}px">${p.html}</div>`);
  if(two)ph[0]=`<div class="solo">${ph[0]}</div>`;
  const g=$('pgs');g.className=two?'':'one';g.style.width=two?PW*Z*2+5+'px':'';g.innerHTML=ph.join('');for(const p of g.querySelectorAll('.pw>.page'))p.style.transform=`scale(${Z})`;mark()}
function mark(){for(const a of $('pgs').querySelectorAll('.atom'))a.classList.toggle('on',!!sel&&a.dataset.b===sel);bar()}
function bar(){const a=sel&&$('pgs').querySelector(`.atom[data-b="${sel}"]`),t=$('tb');if(!a||editing){if(!editing)t.hidden=true;return}
  t.innerHTML='<button data-a="up" aria-label="위로">↑</button><button data-a="dn" aria-label="아래로">↓</button><button data-a="dup">복제</button><button data-a="ai">AI 수정</button><button data-a="del">삭제</button>';t.hidden=false;const d=$('desk'),r=a.getBoundingClientRect(),o=d.getBoundingClientRect();
  let y=r.top-o.top+d.scrollTop-48;t.style.top=Math.max(4,y)+'px';t.style.left=Math.max(6,Math.min(r.left-o.left+d.scrollLeft,d.scrollLeft+d.clientWidth-t.offsetWidth-10))+'px'}
function go(id){sel=id;mark();const a=$('pgs').querySelector(`.atom[data-b="${id}"]`);a?.scrollIntoView({block:'center'});if(innerWidth<=760)mob('C')}
function select(id){sel=sel===id&&!id?'':id;mark();if(tabR==='blk'||(tabR==='ai'&&role==='chat'))right();left()}

/* ---- 왼쪽 ---- */
function tabs(el,list,on,fn){el.innerHTML=list.map(([k,n])=>`<button role="tab" data-t="${k}" aria-selected="${k===on}">${n}</button>`).join('');el.onclick=e=>{const k=e.target.closest('[data-t]')?.dataset.t;if(k)fn(k)}}
function left(){
  tabs($('tL'),[['toc','목차'],['pg','페이지'],['docs','내 교재']],tabL,k=>{tabL=k;left()});const B=$('bdL');
  if(tabL==='toc'){if(!$('fq'))B.innerHTML='<input id="fq" placeholder="원고에서 찾기" aria-label="원고에서 찾기"><div class="ol" id="ol" style="margin-top:10px"></div>';$('fq').oninput=e=>{find=e.target.value;ol()};if($('fq')!==document.activeElement)$('fq').value=find;ol()}
  else if(tabL==='pg'){B.innerHTML='<div class="thb">'+lay.pages.map((p,i)=>`<button data-i="${i}"><span class="tw">${p.html}</span>${esc(p.label)}</button>`).join('')+'</div>';B.firstChild.onclick=e=>{const i=e.target.closest('button')?.dataset.i;if(i!=null){if(innerWidth<=760)mob('C');$('pgs').querySelector(`.pw[data-i="${i}"]`).scrollIntoView({block:'start'})}}}
  else{const L=Object.entries(docs).sort((a,b)=>b[1].updated-a[1].updated);
    B.innerHTML=`<button class="pri" id="nw" style="width:100%">새로 만들기</button><button class="out" id="op" style="width:100%;margin:8px 0 12px">작업본 열기</button>`+(L.length?'':`<p class="hint">${dbReady?'저장한 교재가 아직 없어요. 예시를 고치거나 새로 만들면 여기에 쌓여요.':'여기서는 목록 저장을 쓸 수 없어요. 작업본 파일로 보관해 주세요.'}</p>`)+L.map(([id,x])=>`<div class="dl${id===D.id?' on':''}"><button data-o="${esc(id)}">${esc(x.title)}<small>${new Date(+x.updated).toLocaleDateString('ko-KR')}</small></button><button data-d="${esc(id)}" aria-label="삭제" class="ic">×</button></div>`).join('');
    $('nw').onclick=newDoc;$('op').onclick=openFile;
    B.onclick=e=>{const b=e.target.closest('button');if(b?.dataset.o){flushNow();load(JSON.parse(docs[b.dataset.o].body))}if(b?.dataset.d){const id=b.dataset.d;dialog(`<h2>교재 삭제</h2><p>‘${esc(docs[id].title)}’을 지울까요? 되돌릴 수 없어요.</p><div class="row"><button class="out" data-k="n">취소</button><button class="pri" data-k="y">삭제</button></div>`,async k=>{if(k!=='y')return;try{if(id===D.id)clearTimeout(sT);await col.doc(id).delete();delete docs[id];if(id===D.id)load(SAMPLE);left()}catch{toast('삭제하지 못했어요.')}})}}}
}
function flushNow(){clearTimeout(sT);if(!D.sample&&dbReady&&docs[D.id]?.body!==snap()){const d=D,body=snap();docs[d.id]={title:d.title,updated:d.updated,body};col.doc(d.id).set(docs[d.id]).catch(()=>toast('이전 교재를 저장하지 못했어요.'))}}
function ol(){const o=$('ol');if(!o)return;const f=find.trim();
  const L=f?D.blocks.filter(b=>b.t!=='img'&&plain(JSON.stringify(Object.values(b).slice(2))).includes(f)).map(b=>[b,`${TYPES[b.t]}: ${plain(b.text||b.title||b.q||b.lines?.find(x=>plain(x).includes(f))||b.cap||f).slice(0,40)}`]):D.blocks.filter(b=>['unit','h1'].includes(b.t)).map(b=>[b,plain(b.t==='unit'?`${b.no} ${b.title}`:b.text)]);
  o.innerHTML=L.map(([b,s])=>`<button data-g="${b.id}" class="${b.t==='unit'?'u':'h'}${b.id===sel?' on':''}"><span>${esc(s)}</span><i>${(lay.pg[b.id]??0)+1}</i></button>`).join('')||`<p class="hint">${f?'찾는 말이 없어요.':'큰 제목을 넣으면 목차가 생겨요.'}</p>`;
  o.onclick=e=>{const g=e.target.closest('[data-g]')?.dataset.g;if(g){go(g);ol()}}}
function load(d){if(busy)return toast('AI 작업이 끝난 뒤에 열어 주세요.');D=normDoc(d);sel='';undo=[];redo=[];chat=[];found=[];issues=null;status(D.sample?'예시 교재':'저장됨');draw();$('desk').scrollTop=0}
function newDoc(){if(busy)return toast('AI 작업이 끝난 뒤에 만들어 주세요.');dialog(`<h2>새로 만들기</h2><div class="f"><label for="n1">이름</label><input id="n1" placeholder="예: 고객 분석과 RFM"></div><div class="f row"><div><label class="lb" for="n2">과목</label><input id="n2" value="${esc(D.subject)}"></div><div><label class="lb" for="n3">대상</label><input id="n3" value="${esc(D.grade)}"></div></div>
<div class="f row"><button class="out" data-k="book" style="height:auto;padding:12px;white-space:normal"><b>단원별 교재</b><small class="hint">표지, 보조단, 단원 구성</small></button><button class="out" data-k="sheet" style="height:auto;padding:12px;white-space:normal"><b>수업 학습지</b><small class="hint">이름 칸, 넓은 본문, 표지 없음</small></button></div><div class="row"><button class="out" data-k="list">저장한 교재 열기</button><button class="out" data-k="x">취소</button></div>`,(k,g)=>{if(k==='x')return;if(k==='list'){tabL='docs';left();if(innerWidth<=760)mob('L');else if(innerWidth<=1080)app.classList.add('sl');else app.classList.remove('nl');return}flushNow();const t=g.querySelector('#n1').value.trim(),s=k==='sheet';load({title:t||(s?'새 학습지':'새 교재'),subject:g.querySelector('#n2').value,grade:g.querySelector('#n3').value,author:D.sample?'':D.author,kind:k,theme:D.theme,cover:s?'none':'sheets',blocks:[{t:'unit',no:'01',part:'',title:t||'단원 제목',goals:['학습 목표를 적어 주세요.']},{t:'h1',text:'첫 번째 개념'},{t:'body',lines:['두 번 눌러 내용을 쓰거나, 교재팀의 ‘원고’에서 자료를 넣어 초안을 받아 보세요.']}]});undo=[];touch();tabR='ai';role='draft';right();if(innerWidth<=760)mob('R');})}
function openFile(){pick('.json',async([f])=>{try{const d=JSON.parse(await f.text());if(!Array.isArray(d.blocks))throw 0;flushNow();d.id='';d.sample=false;load(d);touch()}catch{toast('교재 공방 작업본(.json)이 아니에요.')}})}
function pick(ac,fn,multi){const i=document.createElement('input');i.type='file';i.accept=ac;i.multiple=!!multi;i.onchange=()=>i.files.length&&fn([...i.files]);i.click()}

/* ---- 오른쪽 ---- */
const FORM={unit:[['no','번호'],['part','대단원'],['title','단원 제목'],['goals','학습 목표','list']],h1:[['text','제목']],h2:[['text','소제목']],body:[['lines','내용','list','- 로 시작하면 항목, -- 는 한 단계 아래. {{낱말}}은 빈칸, **낱말**은 굵게']],table:[['cap','표 제목'],['head','제목 행','cells'],['rows','내용','grid','한 줄이 한 행, 칸은 | 로 나눠요. 엑셀에서 복사해 붙여도 돼요.']],flow:[['steps','단계','list','한 줄에 하나, 6개까지'],['cap','설명']],img:[['src','그림','img'],['w','너비(%)','num'],['cap','설명']],side:[['kind','꼬리표'],['title','제목'],['text','내용','area']],ox:[['title','제목'],['side','보조단에 넣기','bool'],['items','문항','ox','문장 | O 또는 X | 풀이']],mc:[['q','발문','area'],['ref','보기·자료','area'],['choices','선지','list','한 줄에 하나'],['a','정답 번호','num'],['ex','해설','area']],sa:[['q','발문','area'],['ref','보기·자료','area'],['lines','답란 줄 수','num'],['a','예시 답안','area'],['ex','채점 기준','area']],act:[['title','제목'],['steps','안내','list'],['lines','답란 줄 수','num']],note:[['text','메모','area','교사용에만 보여요.']],break:[]};
const toF={list:v=>v.join('\n'),cells:v=>v.join(' | '),grid:v=>v.map(r=>r.join(' | ').replace(/\n/g,'\\n')).join('\n'),ox:v=>v.map(i=>`${i.q} | ${i.a}${i.ex?' | '+i.ex:''}`).join('\n')};
const cells=l=>(l.includes('\t')?l.split('\t'):l.split('|')).map(x=>x.trim().replace(/\\n/g,'\n'));
const frF={list:v=>v.split('\n'),cells,grid:v=>v.split('\n').filter(x=>x.trim()).map(cells),ox:v=>v.split('\n').filter(x=>x.trim()).map(l=>{const[q,a,ex]=cells(l);return{q,a:a||'O',ex}}),num:v=>+v,bool:v=>v};
function right(){
  tabs($('tR'),[['ai','AI 교재팀'],['blk','블록'],['des','디자인']],tabR,k=>{tabR=k;right()});const B=$('bdR');
  if(tabR==='ai')return aiPanel(B);
  if(tabR==='des')return design(B);
  const b=cur();if(!b){B.innerHTML='<div class="bd"><p class="hint">지면에서 고칠 부분을 누르면 여기에 세부 항목이 나와요.</p></div>';return}
  B.innerHTML=`<div class="bd"><p class="lb" style="font-size:17px">${TYPES[b.t]}</p>${FORM[b.t].map(([k,n,ty,h])=>{const v=b[k],i='f_'+k;let c;
    if(ty==='bool')return`<label class="ck f"><input type="checkbox" id="${i}" data-f="${k}" data-y="bool"${v?' checked':''}>${n}</label>`;
    if(ty==='img')return`<div class="f"><button class="out" id="im" style="width:100%">${b.src?'그림 바꾸기':'그림 고르기'}</button></div>`;
    if(ty==='num')c=`<input type="number" id="${i}" data-f="${k}" data-y="num" value="${v}">`;
    else if(ty)c=`<textarea id="${i}" data-f="${k}" data-y="${ty}" rows="${Math.min(14,Math.max(3,(toF[ty]?toF[ty](v):v).split('\n').length+1+(ty==='area'?1:0)))}">${esc(toF[ty]?toF[ty](v):v)}</textarea>`;
    else c=`<input id="${i}" data-f="${k}" value="${esc(v)}">`;
    return`<div class="f"><label for="${i}">${n}</label>${c}${h?`<small>${h}</small>`:''}</div>`}).join('')}${b.t==='break'?'<p class="hint">이 뒤는 새 쪽에서 시작해요.</p>':''}</div>`;
  let open=false;B.oninput=e=>{const f=e.target.dataset.f;if(!f)return;const y=e.target.dataset.y,v=y==='bool'?e.target.checked:frF[y]?frF[y](e.target.value):e.target.value,ap=()=>{const i=at(b.id);if(i>=0)D.blocks[i]=norm({...D.blocks[i],[f]:v})};if(open){ap();D.sample=false;touch();draw(true)}else{open=true;mutate(ap,true)}};
  const im=$('im');if(im)im.onclick=()=>pick('image/*',([f])=>putImg(b.id,f));
}
async function putImg(id,f){if(!assets&&window.claude?.use&&!window.ST)return toast('아직 그림을 올릴 수 없어요. 잠시 뒤에 다시 하거나 Claude 로그인을 확인해 주세요.');try{const u=URL.createObjectURL(f),m=await imgBytes(u);URL.revokeObjectURL(u);const bl=new Blob([m.bytes],{type:'image/jpeg'});let src;
    if(assets){status('그림 올리는 중');const r=await assets.upload(bl);src='/_blob/'+r.id}else src=await new Promise(r=>{const x=new FileReader;x.onload=()=>r(x.result);x.readAsDataURL(bl)});
    mutate(()=>{const i=at(id);if(i>=0)D.blocks[i].src=src});setTimeout(()=>draw(true),700)}catch(e){toast('그림을 넣지 못했어요. JPG나 PNG인지 확인해 주세요.')}}
function design(B){
  const cv=(k,c)=>`<svg viewBox="0 0 ${PW} ${PH}">${c.a.map(([m,p])=>`<path d="${p}" fill="${{m:THEMES[D.theme].m,s:THEMES[D.theme].s,t:THEMES[D.theme].t,w:'#fff'}[m]}"/>`).join('')}</svg>`;
  B.innerHTML=`<div class="bd"><p class="lb">색 테마</p><div class="sw f">${Object.entries(THEMES).map(([k,t])=>`<button data-s="theme" data-v="${k}" aria-pressed="${D.theme===k}"><span class="c"><i style="background:${t.m};flex:2"></i><i style="background:${t.s}"></i><i style="background:${t.t}"></i></span>${t.n}</button>`).join('')}</div>
  <p class="lb">표지</p><div class="sw f">${Object.entries(COVERS).map(([k,c])=>`<button data-s="cover" data-v="${k}" aria-pressed="${D.cover===k}">${cv(k,c)}${c.n}</button>`).join('')}<button data-s="cover" data-v="none" aria-pressed="${D.cover==='none'}">표지 없음</button></div>
  ${[['subtitle','부제'],['subject','과목'],['grade','대상'],['author','만든 이']].map(([k,n])=>`<div class="f"><label for="d_${k}">${n}</label><input id="d_${k}" data-f="${k}" value="${esc(D[k])}"></div>`).join('')}
  <div class="f"><label for="d_kind">지면 구성</label><select id="d_kind" data-f="kind"><option value="book"${D.kind==='book'?' selected':''}>단원별 교재 (보조단 있음)</option><option value="sheet"${D.kind==='sheet'?' selected':''}>학습지 (넓은 본문)</option></select></div>
  <div class="f"><label for="d_size">본문 글자 크기</label><select id="d_size" data-f="size">${[10,10.5,11,12].map(s=>`<option${D.size===s?' selected':''} value="${s}">${s}pt</option>`).join('')}</select></div>
  <div class="f"><label for="d_key">정답과 해설 쪽</label><select id="d_key" data-f="key">${[['teacher','교사용에만 붙이기'],['both','학생용에도 붙이기'],['none','붙이지 않기']].map(([v,n])=>`<option value="${v}"${D.key===v?' selected':''}>${n}</option>`).join('')}</select></div>
  <label class="ck"><input type="checkbox" id="d_toc" data-f="toc"${D.toc?' checked':''}>차례 넣기</label></div>`;
  B.onclick=e=>{const s=e.target.closest('[data-s]');if(s)mutate(()=>D[s.dataset.s]=s.dataset.v)};
  B.oninput=null;B.onchange=e=>{const f=e.target.dataset.f;if(f&&tabR==='des')mutate(()=>D[f]=f==='toc'?e.target.checked:f==='size'?+e.target.value:e.target.value,true)};
}

/* ---- AI 교재팀 ---- */
const SUG=()=>cur()?['선택한 부분을 고1도 알게 더 쉽게 풀어 줘','선택한 부분의 핵심어를 빈칸으로 바꿔 줘','선택한 부분에 실생활 사례를 더해 줘']:['전체에서 어려운 용어를 골라 보조단에 풀이를 넣어 줘','모둠 활동을 하나 추가해 줘','50분 수업에 맞게 분량이 괜찮은지 봐 줘'];
const prog=t=>`<div class="prog" role="status"><i></i><span id="pt">${esc(t)}</span><button data-x="stop" class="out">멈춤</button></div>`;
const matsUI=()=>`<div class="f"><span class="lb">수업 자료</span><label class="drop" id="drop"><input type="file" id="mf" multiple hidden accept=".pdf,.hwpx,.docx,.pptx,.txt,.md,.csv,image/*"><b>파일 고르기</b> 또는 끌어다 놓기<br>PDF, 한글(HWPX), 워드, PPT, 그림</label>${mats.map((m,i)=>`<div class="mt"><span>${esc(m.name)}</span><button data-mx="${i}" aria-label="자료 빼기">×</button></div>`).join('')}</div>`;
function aiPanel(B){
  const keep=B.querySelector('.bd')?.scrollTop;B.oninput=B.onchange=B.onclick=null;const off=window.ST?ST.card():!sample?`<p class="hint" style="margin-bottom:10px">${sample===null?'AI를 연결하는 중이에요. Claude에 로그인한 상태에서만 쓸 수 있어요.':'이 화면에서는 AI를 쓸 수 없어요. Claude에서 열어 주세요.'}</p>`:'';
  let h='';const dis=busy||!sample?' disabled':'';
  if(role==='chat')h=`<div class="bd">${off}<div id="chat">${chat.map((m,i)=>`<div class="msg${m.r==='me'?' me':''}">${esc(m.t)}${m.n?`<button class="un" data-un="${i}">${m.n}곳 고침, 되돌리기</button>`:''}</div>`).join('')}</div>${busy==='chat'?prog('생각하는 중'):''}${chat.length?'':`<p style="margin:4px 0 12px">교재를 어떻게 고칠지 말로 시켜 보세요. 바로 지면에 반영하고, 되돌릴 수도 있어요.</p>`}${busy?'':`<div class="sug" style="margin-top:12px">${SUG().map(s=>`<button data-sg${dis}>${s}</button>`).join('')}</div>`}</div><div class="ask">${cur()?`<small class="hint" style="margin:0 0 6px">선택: ${TYPES[cur().t]}</small>`:''}<div class="row"><textarea id="q" rows="2" placeholder="총괄에게 말하기" aria-label="총괄에게 말하기"></textarea><button class="pri" id="sd"${dis}>보내기</button></div></div>`;
  if(role==='draft')h=`<div class="bd">${off}${matsUI()}<div class="f"><label for="o_topic">무엇을 만들까요?</label><textarea id="o_topic" data-o="topic" rows="3" placeholder="예: RFM 분석으로 VIP 고객 고르기. 표 읽는 법을 자세히">${esc(opt.topic)}</textarea></div>
  <div class="f"><label for="o_len">분량</label><select id="o_len" data-o="len">${['짧게 (1~2쪽)','보통 (4~6쪽)','길게 (8쪽 안팎)'].map(x=>`<option${opt.len===x?' selected':''}>${x}</option>`).join('')}</select></div>
  ${[['blank','핵심어를 빈칸으로'],['quiz','끝에 확인 문제 넣기'],['note','교사용 수업 메모 넣기'],['cont','지금 교재 뒤에 이어 쓰기']].map(([k,n])=>`<label class="ck"><input type="checkbox" id="o_${k}" data-o="${k}"${opt[k]?' checked':''}>${n}</label>`).join('')}
  ${busy==='draft'?prog(note||'자료를 읽고 구성하는 중'):`<button class="pri" data-x="draft" style="width:100%;margin-top:12px"${dis}>원고 쓰기</button><small class="hint">${opt.cont?'지금 교재 뒤에 붙여요.':D.sample?'예시 내용을 비우고 새로 써요.':'지금 내용을 새 원고로 바꿔요. 되돌리기로 돌아올 수 있어요.'}</small>`}</div>`;
  if(role==='quiz')h=`<div class="bd">${off}<div class="f row">${[['ox','OX'],['mc','객관식'],['sa','서답형']].map(([k,n])=>`<div><label class="lb" for="o_${k}">${n}</label><input type="number" min="0" max="20" id="o_${k}" data-o="${k}" value="${opt[k]}"></div>`).join('')}</div>
  <div class="f"><label for="o_lv">난이도</label><select id="o_lv" data-o="lv">${['중 (개념 이해)','중상 (적용·분석 위주)','상 (자료 해석·추론)','섞어서'].map(x=>`<option${opt.lv===x?' selected':''}>${x}</option>`).join('')}</select></div>
  <div class="f"><label for="o_scope">범위</label><select id="o_scope" data-o="scope"><option value="all">교재 전체</option>${units().map(u=>`<option value="${u.id}"${opt.scope===u.id?' selected':''}>${esc(u.no+' '+plain(u.title))}</option>`).join('')}</select></div>
  <div class="f"><label for="o_ask">추가 요청</label><input id="o_ask" data-o="ask" value="${esc(opt.ask)}" placeholder="예: 쇼핑몰 자료를 주고 푸는 문항"></div>
  ${busy==='quiz'?prog(note||'문항을 만들고 직접 풀어 보는 중'):`<button class="pri" data-x="quiz" style="width:100%"${dis}>문항 만들기</button>`}
  ${found.length?`<p class="lb" style="margin-top:16px">만든 문항 ${found.length}개</p>${busy?'':'<button class="out" data-x="all" style="width:100%;margin-bottom:8px">모두 교재 끝에 넣기</button>'}`+found.map((b,i)=>`<div class="card"><b>${TYPES[b.t]}</b> ${b.t==='ox'?`<ol>${b.items.map(x=>`<li>${esc(plain(x.q))} <span class="ok">${x.a}</span></li>`).join('')}</ol>`:`${esc(plain(b.q))}${b.ref?`<div class="hint" style="white-space:pre-wrap">${esc(plain(b.ref))}</div>`:''}${b.t==='mc'?`<ol>${b.choices.map((c,j)=>`<li class="${j+1===b.a?'ok':''}">${esc(plain(c))}</li>`).join('')}</ol>`:''}<div class="hint">${esc(plain(b.t==='sa'?b.a:b.ex))}</div>`}<div class="bt"><button data-add="${i}">넣기</button><button data-rm="${i}">버리기</button></div></div>`).join(''):''}</div>`;
  if(role==='review')h=`<div class="bd">${off}<p style="margin:0 0 10px">빠진 정답, 겹친 선지, 정답 쏠림은 바로 찾고, 내용 오류와 맞춤법은 AI가 문항을 직접 풀어 보며 확인해요.</p><div class="row"><button class="out" data-x="auto">기본 점검</button><button class="pri" data-x="review"${dis}>AI 검수까지</button></div>${busy==='review'?prog('교재를 처음부터 읽는 중'):''}<div style="margin-top:12px">${issues?issues.length?issues.map((s,i)=>`<div class="card"><span class="lv${s.level==='꼭 고침'?' r':''}">${esc(s.level)}</span><div>${esc(s.msg)}</div><div class="bt">${s.id?`<button data-go="${s.id}">위치 보기</button>`:''}${s.fix?`<button data-fx="${i}">고친 안 적용</button>`:''}<button data-ig="${i}">넘기기</button></div></div>`).join(''):`<p>${busy?'기본 점검에서는 문제가 없어요.':'찾은 문제가 없어요. 인쇄 전에 한 번은 직접 읽어 보세요.'}</p>`:''}</div></div>`;
  B.innerHTML=`<div class="roles" role="group" aria-label="담당">${[['chat','총괄'],['draft','원고'],['quiz','문항'],['review','검수']].map(([k,n])=>`<button data-r="${k}" aria-pressed="${role===k}">${n}</button>`).join('')}</div>`+h;
  const bd=B.querySelector('.bd');bd.scrollTop=role==='chat'&&chat.length?1e6:keep||0;
  B.onclick=e=>{const t=e.target.closest('button');if(!t)return;const s=t.dataset;
    if(s.r){role=s.r;right()}if(s.sg!=null)ask(t.textContent);if(t.id==='sd')ask($('q').value);if(s.mx){mats.splice(+s.mx,1);right()}
    if(s.key)return ST.setup(dialog,toast,v=>{sample=v;right()});
    if(s.x==='stop')ctl?.abort();if(s.x==='draft')draft();if(s.x==='quiz')quiz();if(s.x==='auto'){issues=autoCheck(D);right()}if(s.x==='review')review();
    if(s.x==='all'){const f=found;found=[];addQ(f)}if(s.add){addQ(found.splice(+s.add,1))}if(s.rm){found.splice(+s.rm,1);right()}
    if(s.un){step(undo,redo);chat[+s.un].n=0;right()}if(s.go){go(s.go)}if(s.ig){issues.splice(+s.ig,1);right()}
    if(s.fx){const x=issues.splice(+s.fx,1)[0];mutate(()=>{const i=at(x.id);if(i>=0){const src=D.blocks[i].src;D.blocks[i]=norm({...x.fix,id:x.id,...(src?{src}:{})})}});go(x.id)}};
  B.oninput=e=>{const o=e.target.dataset.o;if(o)opt[o]=e.target.type==='checkbox'?e.target.checked:e.target.type==='number'?Math.min(20,Math.max(0,+e.target.value||0)):e.target.value};B.onchange=e=>{if(e.target.id==='mf')addMat([...e.target.files]);if(e.target.id==='o_cont')right()};
  const q=$('q');if(q)q.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(sample&&!busy)ask(q.value)}};
  const dr=$('drop');if(dr){dr.ondragover=e=>{e.preventDefault();dr.classList.add('ov')};dr.ondragleave=()=>dr.classList.remove('ov');dr.ondrop=e=>{e.preventDefault();addMat([...e.dataTransfer.files])}}
}
const units=()=>D.blocks.filter(b=>b.t==='unit');
async function addMat(fs){for(const f of fs){toast(`${f.name} 읽는 중`);try{const m=await readMaterial(f);mats.push(m);toast(m.warn||`${f.name}을 넣었어요.`)}catch(e){toast(e.message&&/[가-힣]/.test(e.message)?e.message:`${f.name}을 읽지 못했어요.`)}}right()}
function addQ(list){let t='';mutate(()=>{for(const b of list){t=b.id;D.blocks.push(b)}});go(t)}
let ctl;const say=t=>{note=t;const p=$('pt');if(p)p.textContent=t};
async function run(k,input,o,then){if(busy||!sample)return;busy=k;note='';ctl=new AbortController;right();let ok=true;
  try{const r=await sample(input,{signal:ctl.signal,cache:false,...o});await then?.(r);if(r.truncated)toast('분량이 길어 중간에 끝났어요. 나머지는 이어서 요청해 주세요.')}catch(e){ok=false;await then?.({text:e?.text||'',failed:1});if(e?.code!=='cancelled')toast(errMsg(e))}busy=null;note='';draw();return ok}
const imgs=()=>{const b=mats.filter(m=>m.blob).map(m=>m.blob);return b.length&&limits?.images?{images:b.slice(0,limits.images.maxCount)}:{}};
async function draft(){
  if(!mats.length&&!opt.topic.trim())return toast('수업 자료를 넣거나 무엇을 만들지 적어 주세요.');
  const cont=opt.cont&&!D.sample,input=PROMPT.draft(D,{...opt,cont},mats),before=snap();let n=0;
  const put=o=>{const b=norm({...o,id:''});if(!b||b.t==='img')return;if(!n++){undo.push(before);redo=[];if(D.sample){D=normDoc({...D,id:'',title:b.title||'새 교재',subtitle:'',author:'',sample:false,blocks:[]})}else if(!cont)D.blocks=[]}D.blocks.push(b);touch();draw(true);say(`${n}개 블록을 썼어요: ${TYPES[b.t]}`)};
  const rd=lineReader(put);await run('draft',input,{...imgs(),onText:({text})=>rd(text)},r=>rd(r.text,true));if(n){toast(`원고를 ${n}개 블록으로 넣었어요. 내용은 꼭 확인해 주세요.`)}else if(!ctl.signal.aborted)toast('원고를 받지 못했어요. 다시 한 번 눌러 주세요.')}
async function quiz(){
  if(!(opt.ox+opt.mc+opt.sa))return toast('문항 수를 정해 주세요.');let ids=null;if(opt.scope!=='all'){const i=at(opt.scope);if(i>=0){ids=[];for(let j=i;j<D.blocks.length&&(j===i||D.blocks[j].t!=='unit');j++)ids.push(D.blocks[j].id)}}
  found=[];const rd=lineReader(o=>{const b=norm({...o,id:''});if(b&&['ox','mc','sa'].includes(b.t)){found.push(b);note=`${found.length}개째 만드는 중`;if(role==='quiz'&&tabR==='ai')right()}});
  await run('quiz',PROMPT.quiz(D,opt,ids,mats),{onText:({text})=>rd(text)},r=>rd(r.text,true))}
async function review(){issues=autoCheck(D);const base=issues.slice();await run('review',PROMPT.review(D),{modelTier:'complex'},r=>{if(r.failed)return;let a;try{a=JSON.parse(r.text.slice(r.text.indexOf('['),r.text.lastIndexOf(']')+1))}catch{toast(ERR.invalid_json);return}
  issues=base.concat((Array.isArray(a)?a:[]).filter(x=>x?.msg).map(x=>({id:at(x.id)>=0?x.id:'',level:['꼭 고침','확인 필요','다듬기'].includes(x.level)?x.level:'확인 필요',msg:str(x.msg),fix:at(x.id)>=0&&norm(x.fix)?x.fix:null})))})}
async function ask(q){q=q.trim();if(!q||busy||!sample)return;tabR='ai';role='chat';chat.push({r:'me',t:q});const hist=chat.slice(-9).map(m=>({role:m.r==='me'?'user':'assistant',content:m.t||'(고침)'}));while(hist[0].role!=='user')hist.shift();
  const m={r:'ai',t:'',n:0};let shown=false;const cut=t=>t.split('###OPS')[0].trim(),show=t=>{m.t=cut(t);if(!shown&&m.t){shown=true;chat.push(m);right()}const L=$('chat')?.lastElementChild;if(shown&&L)L.textContent=m.t;if(t.includes('###OPS'))say('지면에 옮기는 중')};
  await run('chat',[{role:'user',content:PROMPT.chat(D,sel)},...hist],{onText:({text})=>show(text)},r=>{show(r.text);const ops=[],p=r.text.split('###OPS')[1];if(p&&!r.failed)lineReader(o=>ops.push(o))(p,true);
    if(ops.length){const s=snap(),last={};let n=0;for(const o of ops){const i=at(o.id);if(o.op==='delete'&&i>=0){D.blocks.splice(i,1);n++}if(o.op==='replace'&&i>=0){const b=norm({...o.block,id:o.id});if(b){if(b.t==='img')b.src=D.blocks[i].src||'';D.blocks[i]=b;n++}}if(o.op==='insert'){const b=norm({...o.block,id:''}),k=str(o.after),j=at(last[k]||k);if(b){D.blocks.splice(k||last[k]?j<0?D.blocks.length:j+1:0,0,b);last[k]=b.id;n++}}}
      if(n){undo.push(s);redo=[];m.n=n;D.sample=false;touch();if(!shown){m.t='고쳤어요.';chat.push(m)}}}
    else if(!m.t&&!r.failed){m.t='답을 받지 못했어요. 다시 말해 주세요.';chat.push(m)}})}

/* ---- 지면에서 바로 고치기 ---- */
const getP=(o,p)=>p.split('.').reduce((a,k)=>a?.[k],o);function setP(o,p,v){const k=p.split('.'),l=k.pop();k.reduce((a,x)=>a[x],o)[l]=v}
function edit(el){const id=el.closest('.atom').dataset.b,b=D.blocks[at(id)];if(!b||busy)return;const p=el.dataset.p,pre=el.dataset.pre||'',raw=str(getP(b,p)).slice(pre.length);editing={el,id,p,pre,raw};el.textContent=raw;el.contentEditable='plaintext-only';if(el.contentEditable!=='plaintext-only')el.contentEditable='true';el.focus();const r=document.createRange();r.selectNodeContents(el);r.collapse(false);getSelection().removeAllRanges();getSelection().addRange(r);
  const t=$('tb');t.innerHTML='<button data-w="{{|}}">빈칸으로</button><button data-w="**|**">굵게</button><button data-a="done">완료</button>';t.hidden=false;const q=el.getBoundingClientRect(),d=$('desk'),o=d.getBoundingClientRect();t.style.top=Math.max(4,q.top-o.top+d.scrollTop-48)+'px';t.style.left=Math.max(6,Math.min(q.left-o.left+d.scrollLeft,d.clientWidth-t.offsetWidth-10))+'px';
  el.onblur=()=>commit();el.onkeydown=e=>{if(e.key==='Escape'){editing.cancel=1;el.blur()}if(e.key==='Enter'&&!e.isComposing&&!e.shiftKey){e.preventDefault();const li=p.startsWith('lines.')&&b.t==='body';if(li)editing.next=+p.split('.')[1]+1;el.blur()}}}
function commit(){const E=editing;if(!E)return;editing=null;const v=E.el.innerText.replace(/\u00a0/g,' ').replace(/\n$/,''),i=at(E.id);
  if(i>=0&&E.p.startsWith('lines.')&&!E.raw&&(E.cancel||!v.trim())&&D.blocks[i].lines.length>1){D.blocks[i].lines.splice(+E.p.split('.')[1],1);touch();return draw()}
  if(E.cancel||i<0||(v===E.raw&&E.next==null))return draw();
  mutate(()=>{const b=D.blocks[i];if(b.t==='body'){const j=+E.p.split('.')[1];if(!v.trim()&&b.lines.length>1){b.lines.splice(j,1);E.next=null}else b.lines[j]=E.pre+v;if(E.next!=null)b.lines.splice(E.next,0,E.pre)}else{setP(b,E.p,v);D.blocks[i]=norm(b)}});
  if(E.next!=null){const n=$('pgs').querySelector(`.atom[data-b="${E.id}"] [data-p="lines.${E.next}"]`);if(n)edit(n)}}
$('pgs').addEventListener('click',e=>{if(editing)return;const a=e.target.closest('.atom');const id=a?.dataset.b||'';if(id!==sel){sel=id;mark();if(id&&tabR!=='des'&&!(tabR==='ai')){right()}else if(tabR==='ai'&&role==='chat'&&!$('q')?.value)right();ol()}});
$('pgs').addEventListener('dblclick',e=>{const el=e.target.closest('.ed')||e.target.closest('.atom')?.querySelector('.ed');if(el&&!editing){sel=el.closest('.atom').dataset.b;edit(el)}});
let tap=0,te;$('pgs').addEventListener('touchend',e=>{const n=Date.now();if(n-tap<330&&te===e.target.closest('.atom')){const el=e.target.closest('.ed');if(el&&!editing){e.preventDefault();sel=te.dataset.b;edit(el)}}tap=n;te=e.target.closest('.atom')});
$('tb').onmousedown=e=>e.preventDefault();
$('tb').onclick=e=>{const s=e.target.closest('button')?.dataset;if(!s)return;
  if(s.w){const[a,b]=s.w.split('|'),t=getSelection().toString();if(!t)return toast('바꿀 낱말을 먼저 끌어서 선택해 주세요.');document.execCommand('insertText',false,a+t+b);return}
  if(s.a==='done')return editing?.el.blur();const i=at(sel);if(i<0)return;
  if(s.a==='ai'){tabR='ai';role='chat';right();if(innerWidth<=760)mob('R');$('q')?.focus();return}
  if(s.a==='up'&&i)mutate(()=>D.blocks.splice(i-1,0,...D.blocks.splice(i,1)));if(s.a==='dn'&&i<D.blocks.length-1)mutate(()=>D.blocks.splice(i+1,0,...D.blocks.splice(i,1)));
  if(s.a==='dup')mutate(()=>{const c=norm({...JSON.parse(JSON.stringify(D.blocks[i])),id:''});D.blocks.splice(i+1,0,c);sel=c.id});
  if(s.a==='del'){mutate(()=>{D.blocks.splice(i,1);sel=''});toast('블록을 지웠어요.','되돌리기',()=>step(undo,redo))}};

/* ---- 블록 넣기 ---- */
const NEW={unit:()=>({no:String(units().length+1).padStart(2,'0'),part:'',title:'단원 제목',goals:['학습 목표']}),h1:()=>({text:'개념 제목'}),h2:()=>({text:'소제목'}),body:()=>({lines:['내용을 써 주세요.']}),table:()=>({head:['구분','내용','예'],rows:[['','',''],['','','']]}),flow:()=>({steps:['첫 단계','다음 단계','마지막 단계']}),img:()=>({}),side:()=>({kind:'참고',title:'제목',text:'내용'}),ox:()=>({title:'OX 확인',items:[{q:'문장을 써 주세요.',a:'O'}]}),mc:()=>({q:'다음 중 옳은 것은?',choices:['선지 1','선지 2','선지 3','선지 4','선지 5'],a:1}),sa:()=>({q:'설명하시오.',lines:3}),act:()=>({title:'활동 제목',steps:['활동 안내'],lines:4}),note:()=>({text:'교사용에만 보이는 메모'}),break:()=>({})};
$('mI').innerHTML=Object.entries(TYPES).map(([k,n])=>`<button data-n="${k}">${n}</button>`).join('');
$('mI').onclick=e=>{const k=e.target.dataset.n;if(!k)return;$('mI').hidden=true;const b=norm({t:k,...NEW[k]()});mutate(()=>{const i=at(sel);D.blocks.splice(i<0?D.blocks.length:i+1,0,b);sel=b.id;tabR='blk'});go(b.id);if(k==='note'&&!T)toast('메모는 교사용에서만 보여요.')};

/* ---- 내보내기 ---- */
$('mE').innerHTML='<button data-e="ps">학생용 PDF</button><button data-e="pt">교사용 PDF</button><hr><button data-e="hw">한글 파일(HWPX)<small>학생용과 교사용을 zip 하나로 받아요. 압축을 풀어 한글에서 여세요.</small></button><hr><button data-e="js">작업본 저장<small>나중에 ‘작업본 열기’로 이어서 고칠 수 있어요.</small></button>';
if(window.ST)$('mE').innerHTML=$('mE').innerHTML.replace(/<button data-e="hw">[\s\S]*?<\/button>/,'<button data-e="hs">학생용 한글(HWPX)</button><button data-e="ht">교사용 한글(HWPX)</button>');
$('mE').onclick=async e=>{const k=e.target.closest('[data-e]')?.dataset.e;if(!k)return;$('mE').hidden=true;if(busy)return toast('AI 작업이 끝난 뒤에 내보내 주세요.');
  const name=D.title.replace(/[^\p{L}\p{N} ._-]/gu,' ').replace(/\s+/g,' ').trim()||'교재',b=$('bE');b.disabled=true;warn.clear();
  try{let fn,data;
    if(k[0]==='p'){const t=k==='pt';fn=`${name} ${t?'교사용':'학생용'}.pdf`;data=await makePDF(D,t,s=>b.textContent=s)}
    if(k==='hs'||k==='ht'){b.textContent='한글 파일 만드는 중';fn=`${name} ${k==='ht'?'교사용':'학생용'}.hwpx`;data=await makeHWPX(D,k==='ht')}
    if(k==='hw'){b.textContent='한글 파일 만드는 중';const s=await makeHWPX(D,false),t=await makeHWPX(D,true),z=new JSZip;z.file(`${name} 학생용.hwpx`,s);z.file(`${name} 교사용.hwpx`,t);fn=`${name} 한글.zip`;data=await z.generateAsync({type:'uint8array'})}
    if(k==='js'){fn=`${name} 작업본.json`;data=JSON.stringify({...D,sample:false},null,1)}
    const blob=new Blob([data]);if(dl)await dl.save({filename:fn,data:blob});else if(!window.claude){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=fn;a.click()}else throw Error('여기서는 파일을 받을 수 없어요. Claude에 로그인해 열어 주세요.');
    toast([...warn][0]||`${fn}을 만들었어요.`)}
  catch(x){if(x?.code!=='declined')toast(x?.code==='host_unavailable'?'이 앱에서는 파일을 저장할 수 없어요. 컴퓨터 브라우저에서 열어 주세요.':/[가-힣]/.test(x?.message)?x.message:'파일을 만들지 못했어요. 다시 해 보세요.');console.error(x)}
  b.disabled=false;b.textContent='내보내기'};

/* ---- 단추 ---- */
for(const[b,m]of[['bE','mE'],['bI','mI']])$(b).onclick=e=>{e.stopPropagation();const h=$(m).hidden;$('mE').hidden=$('mI').hidden=true;$(m).hidden=!h};
addEventListener('click',e=>{if(!e.target.closest('.menu'))$('mE').hidden=$('mI').hidden=true});
$('edS').onclick=()=>{T=false;draw()};$('edT').onclick=()=>{T=true;draw()};$('bU').onclick=()=>step(undo,redo);$('bR').onclick=()=>step(redo,undo);
$('ti').onchange=e=>mutate(()=>D.title=e.target.value.trim()||'새 교재');
$('vw').onclick=()=>{spread=!spread;zoom=0;pages()};$('zi').onclick=()=>{zoom=Math.min(2,Z+.1);pages()};$('zo').onclick=()=>{zoom=Math.max(.25,Z-.1);pages()};$('zf').onclick=()=>{zoom=0;pages()};
$('nwH').onclick=$('nwM').onclick=newDoc;
$('bL').onclick=()=>{app.classList.toggle(innerWidth>1080?'nl':'sl');pages()};
function mob(k){app.dataset.m=k;for(const b of document.querySelectorAll('.mob button'))b.setAttribute('aria-pressed',b.dataset.m===k);if(k==='C')pages()}
document.querySelector('.mob').onclick=e=>{const m=e.target.dataset.m;if(m)mob(m)};
addEventListener('keydown',e=>{const f=/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||editing;if((e.ctrlKey||e.metaKey)&&!f){if(e.key==='z'){e.preventDefault();e.shiftKey?step(redo,undo):step(undo,redo)}if(e.key==='y'){e.preventDefault();step(redo,undo)}}if(!f&&e.key==='Delete'&&sel)$('tb').querySelector('[data-a=del]')?.click();if(e.key==='Escape'&&!f){sel='';mark()}});
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(!editing&&$('desk').clientWidth)pages()},150)});

/* ---- 시작 ---- */
function start(h){
  if(h?.d){D=normDoc(h.d);T=!!h.T;sel=h.sel||'';chat=h.chat||[];Object.assign(opt,h.opt||{});tabR=h.tabR||'ai';role=h.role||'chat'}
  else{let l=null;try{l=JSON.parse(store.getItem('gyojae-draft'))}catch{}D=normDoc(!window.claude&&l||SAMPLE)}
  draw();document.fonts?.load('700 16px Pretendard','가').then(()=>document.fonts.load('400 16px Pretendard','가')).then(()=>document.fonts.ready).then(()=>draw()).catch(()=>{});
  if(!window.claude?.use){sample=undefined;right();return}
  const C=window.claude;
  C.hot?.snapshot?.(()=>({d:JSON.parse(snap()),T,sel,chat,opt,tabR,role}));
  C.use('sample').then(async s=>{sample=s||undefined;limits=await s?.limits?.().catch(()=>null);if(!busy&&tabR==='ai')right()});
  C.use('downloads').then(x=>dl=x);C.use('assets').then(x=>assets=x);
  Promise.all([C.use('db'),C.use('user')]).then(async([b,u])=>{const id=b&&u&&await u.id();if(!id)return;col=b.collection('data/users/'+id);let n=0;
    let un;un=col.onSnapshot(s=>{if(s.metadata?.fromCache&&!n)return;for(const x of s.docs){const v=x.data();if(v?.body)docs[x.id]={title:str(v.title),updated:+v.updated||0,body:v.body}}
      if(!n++){dbReady=true;un?.();if(D.sample&&!undo.length&&!busy&&!editing){const L=Object.values(docs).sort((a,b)=>b.updated-a.updated)[0];if(L)load(JSON.parse(L.body))}else if(!D.sample)save()}left()},()=>{status('저장 안 됨')})}).catch(()=>{});
}
const hot=window.claude?.hot;hot?.ready?hot.ready(start):start(hot?.data);
if(!window.claude||window.ST?.test)window.__t={get D(){return D},set s(v){sample=v;right()},makePDF,makeHWPX};
}
