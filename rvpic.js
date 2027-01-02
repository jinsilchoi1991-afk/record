/* 복기 글 칸(2027-01-02): 노트처럼 글 사이 커서 자리에 사진이 바로 들어간다(캡처 붙여넣기, 폰은 '사진 넣기').
   원래 글상자(textarea)는 숨겨 두고 글자 값만 맡긴다 — 저장·체크 목록·옮기기·복사는 전처럼 그 값을 읽는다. 보이는 칸(.rved)은 글자 + 사진을 그린다.
   사진은 본인만 열리는 저장소 mn-files 에, 자리는 그날 기록 rv.pics = {"review.good":[{p:경로,w,h,at:앞에 있는 글 줄 수}]} 에 적는다 */
const RVP="rv.pics", RVP_B="mn-files", RVM="\u0001", rvpC={}, rvpU={};   // rvpC 받은 사진, rvpU 바로 그릴 수 있는 주소, RVM 복사할 때 사진 자리 표시
let rvpUp=[], rvpDead=[], rvpChain=Promise.resolve();                     // 올리는 중인 사진, 지울 파일, 저장은 한 번에 하나씩
const rvEd=k=>$(`.rved[data-ed="${k}"]`), rvTa=k=>$(`#review textarea[data-k="${k}"]`), rvpOf=k=>((D[RVP]||{})[k]||[]);
const rvpKey=t=>{ const e=t&&t.closest&&t.closest(".rved"); return e?e.dataset.ed:""; };
function rvpGet(p){ return rvpC[p]||(rvpC[p]=(async()=>{ const {data,error}=await sb.storage.from(RVP_B).download(p); if(error) throw error; rvpU[p]=URL.createObjectURL(data); return data; })().catch(e=>{ delete rvpC[p]; throw e; })); }
const rvpCv=(b,w,h)=>{ const c=document.createElement("canvas"); c.width=w; c.height=h; const x=c.getContext("2d"); x.fillStyle="#fff"; x.fillRect(0,0,w,h); x.drawImage(b,0,0,w,h); return c; };
/* 글자가 읽힐 만큼만 남기고 줄여 저장한다(가로 1400, 세로 3000 까지) */
async function rvpSmall(f){ const b=await createImageBitmap(f), k=Math.min(1,1400/b.width,3000/b.height), w=Math.round(b.width*k), h=Math.round(b.height*k);
  const out=await new Promise(r=>rvpCv(b,w,h).toBlob(r,"image/webp",.86)); if(!out) throw new Error("사진을 바꾸지 못했습니다"); return {blob:out,w,h,ext:out.type==="image/webp"?"webp":"png"}; }
/* 다른 기기에서 다른 칸에 넣은 사진을 덮지 않게, 저장할 때마다 지금 기록을 먼저 읽고 그 칸만 고친다 */
function rvpEdit(d,k,fn){ const p=rvpChain.then(async()=>{ const {data,error}=await sb.from("day_fields").select("key,value").eq("day",d).eq("key",RVP); if(error) return {error};
    const v={...((data&&data[0]&&data[0].value)||{})}; v[k]=fn(v[k]||[]); return sb.from("day_fields").upsert({user_id:uid,day:d,key:RVP,value:v,updated_at:new Date().toISOString()},{onConflict:"user_id,day,key"}); });
  rvpChain=p.catch(()=>{}); return p; }
function rvpSave(k,l,wait){ D[RVP]={...(D[RVP]||{}),[k]:l}; const d=day;
  queue("p:"+d+":"+k,async()=>{ const r=await rvpEdit(d,k,()=>l); if(!r.error&&rvpDead.length) await sb.storage.from(RVP_B).remove(rvpDead.splice(0)); return r; },wait); }

/* 보이는 칸 → 글자 값과 사진 자리. 사진 앞뒤는 저절로 줄이 나뉘므로 사진 바로 앞 줄바꿈 하나는 세지 않는다. part 면 커서까지의 글자만 */
function rvpRead(root,part){ const L=[], figs=[]; let seg="";
  const flush=()=>{ if(seg!=="") L.push(...seg.replace(/\n$/,"").split("\n")); seg=""; };
  (function walk(n){ n.childNodes.forEach(c=>{ if(c.nodeType===3) seg+=c.data.replace(/\u00a0/g," "); else if(c.nodeName==="BR") seg+="\n";
    else if(c.nodeName==="FIGURE"){ flush(); figs.push({f:c,at:L.length}); } else if(c.nodeType===1){ if(seg&&!/\n$/.test(seg)) seg+="\n"; walk(c); } }); })(root);
  if(part) return L.length?L.join("\n")+"\n"+seg:seg;
  if(!(figs.length&&seg==="\n")) flush(); return {v:L.join("\n"),figs}; }
function rvpFig(x){ const f=document.createElement("figure"); f.contentEditable="false"; f.dataset.id=x.id||x.p; if(x.p){ f.dataset.p=x.p; f.dataset.w=x.w; f.dataset.h=x.h; } f.className=x.st||"";
  f.innerHTML=`<img alt="복기 사진" draggable="false" title="누르면 크게"><button type="button" aria-label="이 사진 빼기">×</button><figcaption></figcaption>`; const m=f.firstElementChild;
  const size=(w,h)=>{ f.style.width=`min(100%,${Math.round(Math.min(w,360*w/h))}px)`; m.style.aspectRatio=`${w}/${h}`; };
  if(x.w) size(x.w,x.h); else m.onload=()=>size(m.naturalWidth,m.naturalHeight);
  if(x.url) m.src=x.url; else if(rvpU[x.p]) m.src=rvpU[x.p]; else rvpGet(x.p).then(()=>{ m.src=rvpU[x.p]; },()=>{ f.classList.add("bad"); rvpCap(f,"사진을 불러오지 못했습니다"); });
  if(x.st) rvpCap(f,x.st==="bad"?"올리지 못했습니다. 빼고 다시 넣어 주세요":"올리는 중"); return f; }
const rvpCap=(f,t)=>{ f.lastElementChild.textContent=t; };
const rvpAll=k=>[...rvpOf(k).map(x=>({...x,id:x.p})),...rvpUp.filter(q=>q.k===k&&q.d===day)].map((x,i)=>[x,i]).sort((a,b)=>(a[0].at??1e9)-(b[0].at??1e9)||a[1]-b[1]).map(x=>x[0]);
const rvpEmpty=(e,v,n)=>e.classList.toggle("empty",!v&&!n);
/* 글자 값과 사진 목록대로 칸을 다시 그린다. 이미 그대로면 건드리지 않는다(적는 중에 커서가 튀지 않게) */
function rvpShow(k){ const e=rvEd(k), t=rvTa(k), l=rvpAll(k), now=rvpRead(e); e.dataset.ph=t.placeholder||""; rvpEmpty(e,t.value,l.length);
  if(now.v===t.value&&now.figs.map(x=>x.f.dataset.id+x.f.className).join()===l.map(x=>x.id+(x.st||"")).join()) return;
  const L=t.value===""?[]:t.value.split("\n"), put=a=>{ if(a.length) e.append(a.join("\n")+(a[a.length-1]===""?"\n":"")); }; let i=0; e.textContent="";
  l.forEach(x=>{ const at=Math.max(i,Math.min(x.at??L.length,L.length)); put(L.slice(i,at)); e.append(rvpFig(x)); i=at; });
  if(i<L.length) put(L.slice(i)); else if(l.length) e.append("\n"); }
function rvpDraw(){ if(!$(".rved")) rvpInit(); $$(".rved").forEach(e=>rvpShow(e.dataset.ed)); }
/* 칸에서 고친 것을 글자 값과 사진 목록에 옮겨 저장한다 */
function rvpSync(k,wait){ const e=rvEd(k), t=rvTa(k), {v,figs}=rvpRead(e); if(!v&&!figs.length&&e.firstChild&&!e._ime) e.textContent=""; rvpEmpty(e,v,figs.length);
  if(v!==t.value){ t.value=v; t.dispatchEvent(new Event("input",{bubbles:true})); }
  rvpUp.filter(q=>q.k===k&&q.d===day).forEach(q=>{ const x=figs.find(x=>x.f.dataset.id===q.id); if(x) q.at=x.at; else{ q.gone=true; rvpUp=rvpUp.filter(y=>y!==q); } });
  const l=figs.filter(x=>x.f.dataset.p).map(({f,at})=>({p:f.dataset.p,w:+f.dataset.w,h:+f.dataset.h,at})); if(JSON.stringify(l)!==JSON.stringify(rvpOf(k).map(({p,w,h,at})=>({p,w,h,at})))) rvpSave(k,l,wait); }
function rvpTake(files,k){ const e=rvEd(k), s=getSelection(), on=document.activeElement===e, d=day; let r=s.rangeCount&&e.contains(s.anchorNode)?s.getRangeAt(0):e._r&&e.contains(e._r.startContainer)?e._r:null;
  if(!r){ r=document.createRange(); r.selectNodeContents(e); r.collapse(false); }
  const inFig=(r.startContainer.nodeType===1?r.startContainer:r.startContainer.parentElement).closest("figure"); if(inFig){ r=document.createRange(); r.setStartAfter(inFig); } else r.deleteContents();
  let f=null; for(const file of files){ const q={id:Math.random().toString(36).slice(2,10),k,d,url:URL.createObjectURL(file),st:"up"}; rvpUp.push(q); f=rvpFig(q); r.insertNode(f); r.setStartAfter(f); r.collapse(true); rvpSend(q,file); }
  e.querySelectorAll("figure").forEach(x=>{ while(x.nextSibling&&x.nextSibling.nodeType===3&&!x.nextSibling.data) x.nextSibling.remove(); });
  let n=f.nextSibling, p=f.previousSibling; while(p&&p.nodeName==="FIGURE") p=p.previousSibling;
  if(!n) e.append(n=document.createTextNode("\n")); else if(n.nodeType===3&&n.data.length>1&&n.data[0]==="\n"&&p&&p.nodeType===3&&p.data&&!/\n$/.test(p.data)) n.deleteData(0,1);   // 줄 끝에 넣으면 남는 빈 줄 하나를 없앤다
  const c=document.createRange(); n.nodeType===3?c.setStart(n,0):c.setStartAfter(f); e._r=c; if(on||!MOBILE){ e.focus({preventScroll:true}); s.removeAllRanges(); s.addRange(c); }
  rvpSync(k); f.scrollIntoView({block:"nearest"}); }
async function rvpSend(q,file){ pending++; mark();
  try{ const s=await rvpSmall(file), p=`${uid}/rv_${q.d}_${Date.now()}_${q.id}.${s.ext}`, {error}=await sb.storage.from(RVP_B).upload(p,s.blob,{upsert:false,contentType:s.blob.type,cacheControl:"31536000"}); if(error) throw error;
    rvpC[p]=Promise.resolve(s.blob); rvpU[p]=q.url; rvpUp=rvpUp.filter(x=>x!==q); const f=$(`.rved figure[data-id="${q.id}"]`);
    if(f&&day===q.d){ Object.assign(f.dataset,{id:p,p,w:s.w,h:s.h}); f.className=""; rvpCap(f,""); rvpSync(q.k,0); }
    else if(q.gone) await sb.storage.from(RVP_B).remove([p]);
    else{ const x={p,w:s.w,h:s.h,at:q.at}, r=await rvpEdit(q.d,q.k,l=>[...l,x]); if(r.error) throw r.error; if(day===q.d&&!rvpOf(q.k).some(y=>y.p===p)){ D[RVP]={...(D[RVP]||{}),[q.k]:[...rvpOf(q.k),x]}; rvpShow(q.k); } }   // 올리는 동안 다른 날로 넘어간 사진
    pending--; mark();
  }catch(e){ pending--; fail(e); q.st="bad"; const f=$(`.rved figure[data-id="${q.id}"]`); if(f){ f.className="bad"; rvpCap(f,"올리지 못했습니다. 빼고 다시 넣어 주세요"); } } }
/* 줄 옮기기로 글 줄이 빠지면 그 아래 사진 자리도 당긴다 */
function rvpCut(k,i,n){ const l=rvpOf(k), to=x=>x.at>i?{...x,at:Math.max(i,x.at-n)}:x; if(l.length) rvpSave(k,l.map(to)); rvpUp.filter(q=>q.k===k&&q.d===day).forEach(q=>{ q.at=to(q).at; }); }
function rvpInit(){ $$("#review textarea[data-k]").forEach(t=>{ const k=t.dataset.k, e=document.createElement("div"), lab=document.createElement("label"), h=t.parentElement.querySelector(".rvl,h2");
    e.className="rved"; e.dataset.ed=k; try{ e.contentEditable="plaintext-only"; }catch(x){ e.contentEditable="true"; } e.setAttribute("role","textbox"); e.setAttribute("aria-multiline","true"); e.setAttribute("aria-label",h.firstChild.textContent.trim()); e.style.minHeight=t.style.minHeight; t.hidden=true; t.after(e);
    e.oninput=()=>rvpSync(k); e.onfocus=()=>{ rvLast=t; }; e.addEventListener("compositionstart",()=>{ e._ime=1; }); e.addEventListener("compositionend",()=>{ e._ime=0; });
    e.onclick=x=>{ const f=x.target.closest("figure"); if(!f) return; if(x.target.nodeName==="IMG"){ window.open(x.target.src,"_blank"); return; } if(x.target.nodeName!=="BUTTON") return;
      if(f.dataset.p){ if(!confirm("이 사진을 뺄까요? 되돌릴 수 없습니다.")) return; rvpDead.push(f.dataset.p); } f.remove(); rvpSync(k,0); };
    lab.className="rvph"; lab.title="캡처를 글 칸에 바로 붙여넣어도 됩니다"; lab.innerHTML='사진 넣기<input type="file" accept="image/*" multiple hidden>'; const i=lab.firstElementChild; i.onchange=()=>{ const l=[...i.files]; i.value=""; if(l.length) rvpTake(l,k); }; h.append(lab); });
  document.addEventListener("selectionchange",()=>{ const s=getSelection(); if(!s.rangeCount) return; const r=s.getRangeAt(0), a=r.startContainer, e=(a.nodeType===1?a:a.parentElement||document.body).closest(".rved"); if(!e||!e.contains(r.endContainer)) return;
    e._r=r.cloneRange(); const len=(n,o)=>{ const q=document.createRange(); q.setStart(e,0); q.setEnd(n,o); return rvpRead(q.cloneContents(),true).length; }; rvTa(e.dataset.ed).setSelectionRange(len(a,r.startOffset),len(r.endContainer,r.endOffset)); }); }
/* 복사용: 글자 값에 사진 자리 표시 줄(RVM+번호)을 끼워 준다. 못 받은 사진은 빼고 몇 장인지 알린다. 폰은 글만 */
async function rvpCopy(keys){ const pic=[], txt={}; let miss=rvpUp.filter(q=>q.d===day&&keys.includes(q.k)).length;
  for(const k of keys){ const v=String(D[k]||""), L=v===""?[]:v.split("\n"), add=MOBILE?[]:await Promise.all(rvpOf(k).map(async x=>{ try{
      const b=await Promise.race([rvpGet(x.p),new Promise((_,no)=>setTimeout(()=>no(new Error("늦음")),2000))]), m=await createImageBitmap(b); return {at:x.at??L.length,u:rvpCv(m,m.width,m.height).toDataURL("image/jpeg",.9),w:Math.min(630,m.width)}; }catch(e){ console.warn(e); miss++; return null; } }));
    add.filter(Boolean).reverse().forEach(x=>{ L.splice(Math.min(x.at,L.length),0,RVM+(pic.push(x)-1)); }); txt[k]=L.join("\n"); }
  return {t:k=>txt[k]||"",pic,note:miss&&!MOBILE?`복기 칸 사진 ${miss}장은 아직 준비되지 않아 뺐습니다.`:"",left:MOBILE&&keys.some(k=>rvpOf(k).length)}; }
