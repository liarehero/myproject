/* 깃허브(오프라인) 버전 전용: 기기 저장, 파일 받기, 선택형 AI 연결 */
{
const lib=n=>'lib/'+n;let key='';const K='gyojae-gongbang-key';
try{key=localStorage.getItem(K)||''}catch{}
/* ---- 기기 저장 (IndexedDB) ---- */
let dbp;const open=()=>dbp??=new Promise((ok,no)=>{const r=indexedDB.open('gyojae-gongbang',1);r.onupgradeneeded=()=>r.result.createObjectStore('docs');r.onsuccess=()=>ok(r.result);r.onerror=()=>{dbp=null;no(r.error)}});
const tx=async(m,fn)=>{const d=await open();return new Promise((ok,no)=>{const t=d.transaction('docs',m),q=fn(t.objectStore('docs'));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no(t.error)})};
let asked=false;const col={
  doc:id=>({set:v=>{if(!asked){asked=true;navigator.storage?.persist?.().catch(()=>{})}return tx('readwrite',s=>s.put(v,id))},delete:()=>tx('readwrite',s=>s.delete(id))}),
  onSnapshot(next,err){Promise.all([tx('readonly',s=>s.getAllKeys()),tx('readonly',s=>s.getAll())]).then(([k,v])=>next({metadata:{fromCache:false},docs:k.map((id,i)=>({id,data:()=>v[i]}))})).catch(err);return()=>{}}};
/* ---- 파일 받기 ---- */
const downloads={async save({filename,data}){const a=document.createElement('a'),u=URL.createObjectURL(data);a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}};
/* ---- AI: 사용자가 직접 넣은 API 키로만 ---- */
const b64=b=>new Promise((ok,no)=>{const r=new FileReader;r.onload=()=>ok(r.result.split(',')[1]);r.onerror=no;r.readAsDataURL(b)});
async function ask(input,o={}){
  if(!navigator.onLine)throw{code:'offline'};
  const messages=[];for(const m of typeof input==='string'?[{role:'user',content:input}]:input){const l=messages.at(-1);l?.role===m.role?l.content+='\n\n'+m.content:messages.push({...m})}
  if(o.images?.length){const l=messages.at(-1);l.content=[...await Promise.all(o.images.map(async b=>({type:'image',source:{type:'base64',media_type:b.type||'image/jpeg',data:await b64(b)}}))),{type:'text',text:l.content}]}
  let r;try{r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',signal:o.signal,headers:{'content-type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify({model:o.modelTier==='complex'?'claude-opus-5-6':'claude-sonnet-5-6',max_tokens:32000,stream:true,messages})})}catch(e){throw{code:o.signal?.aborted?'cancelled':'offline'}}
  if(!r.ok){const j=await r.json().catch(()=>({}));throw{code:r.status===401?'bad_key':r.status===429||r.status===529?'rate_limited':/credit/i.test(j.error?.message||'')?'no_credit':r.status===413?'prompt_too_large':'api',message:j.error?.message}}
  let text='',buf='',stop='';const rd=r.body.getReader(),dec=new TextDecoder;
  try{for(;;){const{done,value}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});const L=buf.split('\n');buf=L.pop();
    for(const l of L){if(!l.startsWith('data:'))continue;const e=JSON.parse(l.slice(5));if(e.type==='content_block_delta'&&e.delta.type==='text_delta'){text+=e.delta.text;if(!o.signal?.aborted)o.onText?.({text,delta:e.delta.text})}else if(e.type==='message_delta')stop=e.delta.stop_reason||stop;else if(e.type==='error')throw{code:e.error?.type==='overloaded_error'?'rate_limited':'api'}}}}
  catch(e){throw{code:o.signal?.aborted?'cancelled':e.code||'offline',text}}
  if(stop==='refusal')throw{code:'refused'};if(!text.trim())throw{code:'empty_completion'};
  if(!stop)throw{code:'offline',text};
  return{text,truncated:stop==='max_tokens'}}
ask.limits=async()=>({images:{maxCount:10}});
window.ST={
  test:/[?&]test\b/.test(location.search),
  lib:{zip:lib('jszip.min.js'),pdf:lib('pdf-lib.min.js'),fk:lib('fontkit.umd.min.js'),pjs:lib('pdf.min.js')},
  card:()=>key?`<p class="hint" style="margin-bottom:10px">내 API 키로 연결됨. 쓴 만큼 요금이 나가요. <button data-key="1" class="out" style="min-height:32px">연결 관리</button></p>`:`<div class="card">AI 없이도 편집, 기본 점검, 내보내기를 모두 쓸 수 있어요. 원고 쓰기나 문항 만들기를 맡기려면 Claude API 키가 필요해요.<div class="bt"><button data-key="1">API 키 연결</button></div></div>`,
  err:e=>({offline:'인터넷 연결이 없거나 끊겼어요. AI만 인터넷이 필요해요.',bad_key:'API 키가 맞지 않아요. 연결 관리에서 다시 넣어 주세요.',no_credit:'API 크레딧이 없어요. Claude Console에서 확인해 주세요.',api:'AI가 요청을 처리하지 못했어요. 잠시 뒤 다시 눌러 주세요.'})[e?.code],
  setup(dialog,toast,done){dialog(`<h2>AI 연결</h2><p style="margin-top:0">Claude Console에서 만든 API 키를 넣어요. 키는 Anthropic에 요청을 보낼 때만 쓰고 다른 곳으로 보내지 않아요.</p><div class="f"><label for="ky">API 키</label><input id="ky" type="password" autocomplete="off" placeholder="${key?'연결됨. 바꾸려면 새 키 입력':'sk-ant-…'}"></div><label class="ck"><input type="checkbox" id="km"> 이 기기에 기억하기</label><p class="hint">학교 공용 컴퓨터에서는 기억하기를 켜지 마세요. 끄면 창을 닫을 때 지워져요.</p><div class="row" style="margin-top:12px">${key?'<button class="out" data-k="off">연결 끊기</button>':''}<button class="out" data-k="x">취소</button><button class="pri" data-k="ok">연결</button></div>`,(k,g)=>{
    if(k==='off'){key='';try{localStorage.removeItem(K)}catch{}done(undefined);toast('연결을 끊고 키를 지웠어요.')}
    if(k==='ok'){const v=g.querySelector('#ky').value.trim();if(!/^sk-ant-/.test(v)){toast('sk-ant- 로 시작하는 키를 넣어 주세요.');return false}key=v;try{g.querySelector('#km').checked?localStorage.setItem(K,v):localStorage.removeItem(K)}catch{}done(ask);toast('연결했어요.')}})}
};
window.claude={use:async n=>({db:{collection:()=>col},user:{id:async()=>'local'},downloads,sample:key?ask:null})[n]??null};
if('serviceWorker'in navigator&&/^https?:/.test(location.protocol))addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
}
