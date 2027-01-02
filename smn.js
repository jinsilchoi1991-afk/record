/* 소문내기(텐핑 제휴마케팅) — 복기 탭의 텐핑 매출 칸 + 데이터 > 소문내기 화면 (2027-01-01).
   매출은 day_fields(key=smn.in, day=매출이 난 날)에 {"rev":{"머천트":원},"ev":[{"t":"시:분:초","m":"머천트","won":원,"title":"…"}]} 로 둔다.
   광고비·클릭은 스냅샷 smn(scripts/smn.py)에서 읽는다. 텐핑 화면 사진은 이 브라우저 안에서만 글자로 읽고 저장하지 않는다. */
let SMI={}, SMI_OK=false, SMI_MINE={}, smPick=null, smExtra=[];
const smWon=n=>(n<0?"−":"")+Math.abs(Math.round(n)).toLocaleString("ko-KR")+"원", smSign=n=>(n<0?"−":"+")+Math.abs(Math.round(n)).toLocaleString("ko-KR")+"원";
const smMd=d=>`${+d.slice(5,7)}/${+d.slice(8)}`, smNorm=s=>String(s||"").replace(/[^0-9A-Za-z가-힣]/g,"");
const smNum=s=>{ const t=String(s??"").replace(/[,\s원₩]/g,"").replace(/−/g,"-"); return t===""?null:/^-?\d+$/.test(t)?+t:NaN; };
async function loadSmi(){ const {data,error}=await sb.from("day_fields").select("day,value").eq("key","smn.in"); if(error) throw error;
  SMI=Object.fromEntries((data||[]).map(r=>[r.day,r.value||{}])); SMI_OK=true;
  for(const [d,m] of Object.entries(SMI_MINE)) if(Date.now()-m.at<30000) SMI[d]=m.v; }   // 방금 적어 아직 저장 중일 수 있는 값은 화면 것을 쓴다
/* 그날 매출: 화면에 적은 날은 그 합계, 적은 적 없는 날은 시트 값, 둘 다 없으면 null(미입력) */
function smRev(v,d){ const i=SMI[d]; if(i){ const a=Object.values(i.rev||{}).filter(x=>typeof x==="number"); return a.length?a.reduce((x,y)=>x+y,0):null; } const c=((v&&v.days)||{})[d]; return c?c[2]:null; }
const smCost=(v,d)=>{ const c=((v&&v.days)||{})[d]||[0,0]; return (c[0]||0)+(c[1]||0); };
function smSave(d,val){ SMI[d]=val; SMI_MINE[d]={v:val,at:Date.now()}; if(shift(day,-1)===d) Y["smn.in"]=val; if(day===d) D["smn.in"]=val;
  queue("d:"+d+":smn.in",()=>sb.from("day_fields").upsert({user_id:uid,day:d,key:"smn.in",value:val,updated_at:new Date().toISOString()},{onConflict:"user_id,day,key"}),0); }
/* 알고 있는 머천트: 광고 캠페인 이름 + 지금까지 적은 이름 */
const smNames=v=>[...new Set([...((v&&v.perf)||[]).map(p=>p[1]),...Object.values(SMI).flatMap(i=>Object.keys(i.rev||{}))])];

/* DB 가 없던 날 = 매출 0원. 비워 둔 날(미입력)과 구분된다. 캡처에서 읽은 건도 함께 지운다 */
function smNoDb(d,v){ const m=[...new Set([...((v&&v.perf)||[]).filter(p=>p[0]===d).map(p=>p[1]),...Object.keys((SMI[d]||{}).rev||{})])], {ev,...o}=SMI[d]||{};
  smSave(d,{...o,rev:Object.fromEntries((m.length?m:[smNames(v)[0]||"소문내기"]).map(x=>[x,0]))}); renderSmnIn(true); }

/* ── 복기 탭: 전날 텐핑 매출 칸 ── */
async function renderSmnIn(force){
  const host=$("#smIn"), d=shift(day,-1); if(!host) return;
  if(host.dataset.d!==d){ host.dataset.d=d; smExtra=[]; host.innerHTML=""; }
  let v=null; try{ v=await getSnap("smn"); if(!SMI_OK) await loadSmi(); }catch(e){ console.error(e); host.innerHTML='<p class="hint" style="margin:0">텐핑 매출 칸을 불러오지 못했습니다. 새로고침해 주세요.</p>'; return; }
  if(shift(day,-1)!==d) return;
  drawSmCard(d); if(force) renderShots();
  if(!force&&host.contains(document.activeElement)&&/INPUT/.test(document.activeElement.tagName)) return;
  const cur=SMI[d]||{}, rev=cur.rev||{}, from=shift(d,-14), perf=((v&&v.perf)||[]), names=[...new Set([...perf.filter(p=>p[0]<=d&&p[0]>=from).map(p=>p[1]),...Object.keys(rev),...smExtra])];
  const spent=m=>{ const a=perf.filter(p=>p[0]===d&&p[1]===m); return a.length?a.reduce((x,p)=>x+(p[3]||0),0):null; };
  const has=perf.some(p=>p[0]===d), cost=smCost(v,d), r=smRev(v,d);
  if(!names.length) names.push(smNames(v)[0]||"소문내기");   // 적을 칸이 늘 하나는 있게
  host.innerHTML=`<h2 style="margin:0">${smMd(d)} 텐핑 매출 <span class="hint">금액을 바로 적거나, 아래에서 캡처를 붙여넣으세요</span></h2>
   ${names.map((m,i)=>`<div class="smi-row"><span class="n">${esc(m)}</span><label class="smi-won"><input type="text" inputmode="numeric" data-i="${i}" aria-label="${esc(m)} 텐핑 매출" placeholder="금액 적기" value="${rev[m]==null?"":rev[m].toLocaleString("ko-KR")}">원</label><span class="hint">광고비 ${spent(m)==null?(has?"0원":"아직 안 들어옴"):smWon(spent(m))}</span></div>`).join("")}
   <div class="smi-foot"><label class="smi-no"><input type="checkbox" id="smiNone"${r===0?" checked":""}>DB 없음 (매출 0원)</label><button class="btn" id="smiAdd">머천트 추가</button><span>${r==null?"매출 미입력":"매출 "+smWon(r)}${has||cost?` · 광고비 ${smWon(cost)}`:""}${r!=null&&(has||cost)?` · 순수익 <b class="${r-cost<0?"neg":"pos"}">${smSign(r-cost)}</b>`:""}</span></div>
   <div class="smi-paste"><button class="btn" id="smiClip">캡처 붙여넣기</button><label class="btn">사진 고르기<input type="file" id="smiFile" accept="image/*" multiple hidden></label><span class="hint">텐핑 캐시 관리의 '실시간' 목록을 캡처한 뒤 이 화면에서 Ctrl+V 해도 됩니다</span><span class="hint" id="smiMsg" aria-live="polite"></span></div>
   <div class="shq" data-q="ten"></div>
   <div id="smiPick"></div>`;
  $("#smiNone").onchange=e=>{ if(!e.target.checked){ smSave(d,{...(SMI[d]||{}),rev:{}}); renderSmnIn(true); return; }
    if(r&&!confirm(`적어 둔 매출 ${smWon(r)}을 0원으로 바꿀까요?`)){ e.target.checked=false; return; } smNoDb(d,v); };
  host.querySelectorAll("[data-i]").forEach(e=>e.onchange=()=>{ const n=smNum(e.value), m=names[+e.dataset.i];
    if(Number.isNaN(n)){ $("#smiMsg").textContent="숫자만 적어 주세요."; e.focus(); return; }
    const o=SMI[d]||{}, nr={...(o.rev||{})}; if(n==null) delete nr[m]; else nr[m]=n; smSave(d,{...o,rev:nr}); renderSmnIn(true); });
  $("#smiAdd").onclick=()=>{ const m=(prompt("머천트 이름을 적어 주세요. 메타 캠페인 이름과 같게 적으면 광고비와 이어집니다.")||"").trim(); if(!m) return; if(!names.includes(m)) smExtra.push(m); renderSmnIn(true); };
  $("#smiFile").onchange=e=>{ const l=[...e.target.files]; e.target.value=""; if(l.length) shotTake(l,"ten"); };
  $("#smiClip").onclick=async()=>{ try{ for(const it of await navigator.clipboard.read()){ const t=it.types.find(x=>/^image\//.test(x)); if(t) return shotTake([await it.getType(t)],"ten"); } $("#smiMsg").textContent="복사해 둔 사진이 없습니다. 텐핑 화면을 먼저 캡처해 주세요."; }
    catch(e){ $("#smiMsg").textContent="브라우저가 막았습니다. 이 화면 빈 곳을 한 번 누르고 Ctrl+V 를 눌러 주세요."; } };
  if(smPick) drawSmPick(v);
  drawShq();
}

/* 그날 순수익 {net: 블로그+소문내기, smn: 소문내기 몫}. 아침에 만든 값에, 화면에 방금 적은 텐핑 매출과 애드포스트를 더한다. 이번 달 달력과 순수익 그림이 같이 쓴다 */
function dayNet(d,{net,smn,smv,adb}){ if(net[d]==null) return null; const o=smn[d]||{net:0,in:0}, add=SMI[d]?(smRev(smv,d)||0)-(+o.in||0):0;
  return {net:net[d]+add+adpLate(d,adb),smn:smn[d]||add?(+o.net||0)+add:null}; }
/* 아침 자료를 만든 뒤 화면에 적은 애드포스트(차이만) */
const adpLate=(d,adb)=>Object.entries(ADI[d]||{}).reduce((a,[k,w])=>a+(w||0)-(((adb[k]||{})[d])||0),0);
/* 순수익 그림 두 장이 같이 쓰는 자료. blog = 오늘 요약의 블로그 순수익(shot 기준일 하루치) */
async function netSrc(){ if(!SMI_OK) await loadSmi(); if(!ADI_OK) await loadAdi();
  const [net,smn,adb,smv,t,s]=await Promise.all(["net_daily","net_smn","net_adp","smn","today","shot"].map(getSnap)); return {net:net||{},smn:smn||{},adb:adb||{},smv,blog:blogNet(t),bday:s&&s.day}; }
/* 그날 부업 총수익 all = 블로그 b + 소문내기 s. 광고비를 썼는데 매출을 안 적은 날은 아직 모르는 값이라 null */
function dayAll(d,src){ const q=dayNet(d,src), r=smRev(src.smv,d), c=smCost(src.smv,d), b=d===src.bday&&src.blog?src.blog.won+adpLate(d,src.adb):q?q.net-(q.smn||0):null, s=c>0&&r==null?null:(r||0)-c; return {b,s,all:b==null||s==null?null:b+s}; }
/* 소문내기 사진 2장: ① 텐핑 매출 대표 이미지 ② 순수익 막대와 광고 숫자. 매출을 적기 전에는 만들지 않는다(광고비만 빠진 숫자가 게시판에 올라가지 않게) */
let SMSHOTS=[], SMSHOTDAY="", SMWHY="순수익 그림은 아직 준비되지 않아 뺐습니다.";
const smShots=()=>SMSHOTDAY===shift(day,-1)?SMSHOTS:[];
/* 카드에 넣는 광고 숫자: 클릭·클릭당 비용은 메타 자료, DB 는 '오늘의 광고 숫자' 칸에 적은 "DB 3건", 안 적었으면 텐핑 캡처에서 읽은 건수 */
function smAd(v,d){ const a=((v&&v.perf)||[]).filter(p=>p[0]===d), sum=k=>a.reduce((t,p)=>t+(p[k]||0),0), click=a.length?sum(8):null, ev=(SMI[d]||{}).ev||[], m=/(?:DB|디비)\s*:?\s*(\d[\d,]*)\s*건/i.exec(D["sm.money"]||"");
  return {click,cpc:click?sum(3)/click:null,db:m?+m[1].replace(/,/g,""):ev.length||null}; }
let smAdT=0; document.addEventListener("input",e=>{ if(e.target.dataset&&e.target.dataset.k==="sm.money"){ clearTimeout(smAdT); smAdT=setTimeout(()=>{ if(SMI_OK) drawSmCard(shift(day,-1)); },500); } });
async function drawSmCard(d){
  const host=$("#netSmn"); if(!host) return;
  try{
    const src=await netSrc(), v=src.smv; await fontReady();
    if(shift(day,-1)!==d) return;
    const sale=smRev(v,d); SMSHOTS=[]; SMSHOTDAY=d;
    if(sale==null){ SMWHY=`${smMd(d)} 텐핑 매출이 비어 있어 순수익 그림은 뺐습니다.`; host.innerHTML=`<p class="no">${smMd(d)} 텐핑 매출을 아래 칸에 넣으면<br>소문내기 순수익 그림이 여기에 나옵니다.<br><button class="btn" id="smZero">DB가 없었어요 (매출 0원)</button></p>`;
      $("#smZero").onclick=()=>smNoDb(d,v); return; }
    const prev=smRev(v,shift(d,-1)), date=mdKo(d);
    const a=cardSale({date,won:sale,diff:prev==null?null:sale-prev}), b=cardSmn({date,net:sale-smCost(v,d),sale,cost:smCost(v,d),day:dayAll(d,src),ad:smAd(v,d)});
    a._name="텐핑매출_"+d; b._name="소문내기순수익_"+d; SMSHOTS=[a,b];
    netFig(host,b,[["대표 이미지",a],["순수익",b]],`소문내기 순수익 ${date} ${smSign(sale-smCost(v,d))}`);
  }catch(e){ console.error(e); host.innerHTML='<p class="no">소문내기 순수익을 그리지 못했습니다. 새로고침해 주세요.</p>'; } }

/* ── 텐핑 화면 사진 → 건별(언제·어느 머천트·얼마) ── */
let smWorker=null;
const smOcr=()=>smWorker||(smWorker=(async()=>{ if(!window.Tesseract) await new Promise((ok,no)=>{ const s=document.createElement("script"); s.src="https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js"; s.onload=ok; s.onerror=no; document.head.appendChild(s); });
  return Tesseract.createWorker(["kor","eng"]); })().catch(e=>{ smWorker=null; throw e; }));
async function smRead(blob){
  const im=await createImageBitmap(blob), cut=(x0,y0,x1,y1,k)=>{ const c=document.createElement("canvas"); x0=Math.max(0,x0); y0=Math.max(0,y0); const w=Math.min(im.width,x1)-x0, h=Math.min(im.height,y1)-y0; c.width=Math.max(1,w*k); c.height=Math.max(1,h*k); const g=c.getContext("2d"); g.fillStyle="#fff"; g.fillRect(0,0,c.width,c.height); g.imageSmoothingQuality="high"; g.drawImage(im,x0,y0,w,h,0,0,c.width,c.height); return c; };
  const W=await smOcr(), DT=/(20\d\d)\s*[.\-\/]\s*(\d{1,2})\s*[.\-\/]\s*(\d{1,2})\.?\s+(\d{1,2})\s*[:.;]\s*(\d{2})(?:\s*[:.;]\s*(\d{2}))?/, AM=/([-−]?)\s*(\d[\d,.]*)\s*원/;
  await W.setParameters({tessedit_pageseg_mode:"11",tessedit_char_whitelist:""});
  /* 글자가 작은 PC 캡처는 키워야, 이미 큰 휴대폰 캡처는 그대로 둬야 잘 읽힌다. 두 크기로 읽고, 첫 번째에서 빠진 자리만 두 번째 것으로 채운다 */
  const scan=async z=>(await W.recognize(cut(0,0,im.width,im.height,z))).data.lines.map(l=>({t:l.text.trim(),x0:l.bbox.x0/z,y0:l.bbox.y0/z,x1:l.bbox.x1/z,y1:l.bbox.y1/z}));
  const zs=im.width<1400?[1,2]:[2,1.5], L=await scan(zs[0]), hit=(a,b)=>a.y0<b.y1&&a.y1>b.y0;
  for(const l of await scan(zs[1])) for(const r of [DT,AM]) if(r.test(l.t)&&!L.some(x=>r.test(x.t)&&hit(x,l)&&x.x0<l.x1&&x.x1>l.x0)){ L.push(l); break; }
  await W.setParameters({tessedit_pageseg_mode:"7"});
  const amt=s=>{ const m=AM.exec(s); return m?(m[1]?-1:1)*+m[2].replace(/[,.]/g,""):null; }, out=[];
  for(const q of L.filter(l=>DT.test(l.t))){
    const h=q.y1-q.y0, m=DT.exec(q.t), p2=x=>String(x).padStart(2,"0"), date=`${m[1]}-${p2(m[2])}-${p2(m[3])}`, t=`${p2(m[4])}:${m[5]}${m[6]?":"+m[6]:""}`;
    const near=L.filter(l=>l!==q&&AM.test(l.t)&&l.y1>q.y0-5*h&&l.y0<q.y1+1.5*h).sort((a,b)=>b.x1-a.x1)[0];
    if(!near||+m[2]>12||+m[3]>31){ out.push({date,t,won:null,title:"",sure:false}); continue; }
    const won=amt(near.t), pd=(near.y1-near.y0)*.5, again=amt((await W.recognize(cut(near.x0-pd,near.y0-pd,near.x1+pd,near.y1+pd,3))).data.text);
    const right=near.x0>q.x1?near.x0-h:im.width, title=(await W.recognize(cut(q.x0-h*.5,q.y0-h*4.4,right,q.y0-h*.7,2.5))).data.text.replace(/\s+/g," ").trim();
    out.push({date,t,won,title,sure:won!=null&&won===again}); }
  return out;
}
/* 제목 → 머천트: 아는 이름이 들어 있으면 그것, 전에 같은 제목을 넣은 적 있으면 그때 이름, 없으면 따옴표 안 글자 */
function smGuess(title,v){ const n=smNorm(title), k=smNames(v).filter(x=>smNorm(x).length>1&&n.includes(smNorm(x))).sort((a,b)=>b.length-a.length)[0]; if(k) return k;
  for(const i of Object.values(SMI)) for(const e of i.ev||[]) if(n&&smNorm(e.title)===n) return e.m;
  const m=/['"‘’“”]([^'"‘’“”]{2,20})['"‘’“”]/.exec(title); return m?m[1].trim():""; }
const smOld=r=>((SMI[r.date]||{}).ev||[]).find(e=>e.t===r.t&&e.m===r.m);
function drawSmPick(v){
  const box=$("#smiPick"); if(!box||!smPick) return; const st=r=>{ if(r.won==null) return ["금액을 못 읽음","bad"]; if(!r.m) return ["머천트 이름을 적어 주세요","bad"]; const o=smOld(r); return o?(o.won===r.won?["이미 넣은 건","mut"]:[`금액 바뀜 (전 ${smWon(o.won)})`,"new"]):r.sure?["새 건","new"]:["새 건 · 금액 확인","bad"]; };
  box.innerHTML=`<div class="smi-pick"><b>읽은 내용</b><datalist id="smiNames">${smNames(v).map(n=>`<option value="${esc(n)}">`).join("")}</datalist>
   ${smPick.map((r,i)=>{ const s=st(r); return `<div class="smi-ev" title="${esc(r.title)}"><span class="d">${smMd(r.date)} ${esc(r.t.slice(0,5))}</span><input type="text" class="m" list="smiNames" data-m="${i}" aria-label="머천트" value="${esc(r.m)}" placeholder="머천트"><span class="v"><input type="text" inputmode="numeric" data-w="${i}" aria-label="금액" value="${r.won==null?"":r.won.toLocaleString("ko-KR")}">원</span><em class="${s[1]}">${esc(s[0])}</em></div>`; }).join("")}
   <div class="smi-foot"><button class="btn pri" id="smiOk">넣기</button><button class="btn" id="smiNo">취소</button><span class="hint">사진은 읽고 나면 지웁니다.</span></div></div>`;
  box.querySelectorAll("[data-m]").forEach(e=>e.onchange=()=>{ smPick[+e.dataset.m].m=e.value.trim(); drawSmPick(v); });
  box.querySelectorAll("[data-w]").forEach(e=>e.onchange=()=>{ const n=smNum(e.value), r=smPick[+e.dataset.w]; r.won=Number.isNaN(n)?null:n; r.sure=r.won!=null; drawSmPick(v); });
  $("#smiNo").onclick=()=>{ smPick=null; box.innerHTML=""; shEnd("ten","넣지 않음"); };
  $("#smiOk").onclick=()=>{ if(smPick.some(r=>r.won==null||!r.m)){ $("#smiMsg").textContent="빨간 글씨인 줄을 먼저 채워 주세요."; return; }
    const by={}, over=[]; let add=0, upd=0, same=0;
    smPick.forEach(r=>{ const o=smOld(r); if(o&&o.won===r.won){ same++; return; } const l=by[r.date]=by[r.date]||[], dup=l.find(e=>e.t===r.t&&e.m===r.m); if(dup) return; o?upd++:add++; l.push({t:r.t,m:r.m,won:r.won,title:r.title.slice(0,80)}); });
    Object.entries(by).forEach(([d,l])=>{ const o=SMI[d]||{}, ev=[...(o.ev||[]).filter(e=>!l.some(n=>n.t===e.t&&n.m===e.m)),...l].sort((a,b)=>a.t<b.t?-1:1), rev={...(o.rev||{})};
      new Set(l.map(e=>e.m)).forEach(m=>{ const was=rev[m], hand=was!=null&&!(o.ev||[]).some(e=>e.m===m); rev[m]=ev.filter(e=>e.m===m).reduce((a,e)=>a+e.won,0); if(hand&&was!==rev[m]) over.push(`${smMd(d)} ${m} 직접 적은 ${smWon(was)} → ${smWon(rev[m])}`); }); smSave(d,{...o,ev,rev}); });
    const ds=Object.keys(by).sort(); smPick=null; shEnd("ten",ds.length?ds.map(smMd).join(", ")+" 넣음":"이미 있음"); renderSmnIn(true).then(()=>{ $("#smiMsg").textContent=ds.length?`${ds.map(smMd).join(", ")} 매출에 넣었습니다(새 건 ${add}${upd?`, 고친 건 ${upd}`:""}${same?`, 이미 있던 건 ${same}`:""}).${over.length?" 바뀐 값: "+over.join(", "):""}`:"모두 이미 넣은 건이라 바꾸지 않았습니다."; }); };
}

/* ── 복기 탭: 애드포스트 수익(2027-01-01) — 직접 적거나 캡처를 한꺼번에 붙인다 ──
   day_fields(key=adpost.in, day=수익 난 날)에 {"issue":원,…}. 캡처에 보이는 날짜를 모두 넣는다. 05:30 갱신 때 scripts/smn.py 가 시트로 옮긴다.
   어느 블로그인지: ① 주소창의 블로그 아이디 ② 지난 며칠 금액이 이미 아는 금액과 같은 블로그 ③ 그래도 모르면 고르게 한다 */
const ADB=[["zhihan","네블1","zhihanmom"],["issue","네블2","hotstarissue"],["parkgolf","네블3","parkgolf365guide"],["bokji24","네블4","bokji24guide"],["star","네블5","dkdtodn"]], adName=k=>ADB.find(b=>b[0]===k)[1];
let ADI={}, ADI_OK=false, adPend=[];
async function loadAdi(){ const {data,error}=await sb.from("day_fields").select("day,value").eq("key","adpost.in"); if(error) throw error;
  ADI=Object.fromEntries((data||[]).map(r=>[r.day,r.value||{}])); ADI_OK=true; }
/* 그날 그 블로그 금액: 화면에 적은 값(지웠으면 null) → 시트 값 → 없음 */
const adVal=(v,d,k)=>{ const i=ADI[d]; if(i&&k in i) return i[k]; const s=((v&&v.adp)||{})[k]||{}; return d in s?s[d]:null; };
function adSave(d,o){ const val={...(ADI[d]||{}),...o}; ADI[d]=val; queue("d:"+d+":adpost.in",()=>sb.from("day_fields").upsert({user_id:uid,day:d,key:"adpost.in",value:val,updated_at:new Date().toISOString()},{onConflict:"user_id,day,key"}),0); }
async function renderAdIn(note){
  const host=$("#adIn"), d=shift(day,-1); if(!host) return;
  if(host.dataset.d!==d){ host.dataset.d=d; host.innerHTML=""; }
  let v=null; try{ v=await getSnap("smn"); if(!ADI_OK) await loadAdi(); }catch(e){ console.error(e); host.innerHTML='<p class="hint" style="margin:0">애드포스트 칸을 불러오지 못했습니다. 새로고침해 주세요.</p>'; return; }
  if(shift(day,-1)!==d||(note==null&&document.activeElement&&document.activeElement.dataset.b&&host.contains(document.activeElement))) return;
  const vals=ADB.map(b=>adVal(v,d,b[0])), has=vals.filter(x=>x!=null), keep=note!=null?note:($("#adMsg")?$("#adMsg").textContent:"");
  host.innerHTML=`<h2 style="margin:0">${smMd(d)} 애드포스트 수익 <span class="hint">주소창까지 보이게 캡처해 붙여넣기 · 기다리지 말고 이어서 붙여넣으세요</span></h2>
   <div class="smi-paste"><button class="btn" id="adClip">캡처 붙여넣기</button><label class="btn">사진 고르기<input type="file" id="adFile" accept="image/*" multiple hidden></label><span class="hint" id="adMsg" aria-live="polite">${esc(keep)}</span></div>
   <div class="shq" data-q="ad"></div>
   <div id="adPick"></div>
   <div class="adg">${ADB.map((b,i)=>`<label><span>${b[1]}</span><span class="v"><input type="text" inputmode="numeric" data-b="${b[0]}" placeholder="미입력" value="${vals[i]==null?"":vals[i].toLocaleString("ko-KR")}">원</span></label>`).join("")}</div>
   <div class="smi-foot"><span>${has.length?`합계 <b>${smWon(has.reduce((a,x)=>a+x,0))}</b>`:"미입력"}</span></div>`; if(SMI_OK){ drawSmCard(d); renderShots(); }
  host.querySelectorAll("[data-b]").forEach(e=>e.onchange=()=>{ const n=smNum(e.value); if(Number.isNaN(n)){ $("#adMsg").textContent="숫자만 적어 주세요."; e.focus(); return; } adSave(d,{[e.dataset.b]:n}); renderAdIn(""); });
  $("#adFile").onchange=e=>{ const l=[...e.target.files]; e.target.value=""; if(l.length) shotTake(l,"ad"); };
  $("#adClip").onclick=async()=>{ try{ const fs=[]; for(const it of await navigator.clipboard.read()){ const t=it.types.find(x=>/^image\//.test(x)); if(t) fs.push(await it.getType(t)); }
      fs.length?shotTake(fs,"ad"):$("#adMsg").textContent="복사해 둔 사진이 없습니다. 먼저 캡처해 주세요."; }
    catch(e){ host.focus(); $("#adMsg").textContent="브라우저가 막았습니다. 지금 Ctrl+V 를 눌러 주세요."; } };
  drawAdPend(v); drawShq();
}
/* 흐린 글자 비교: 아이디가 글 속에 몇 글자 차이로 들어 있는지 */
function adDist(id,s){ let p=Array(s.length+1).fill(0); for(let i=1;i<=id.length;i++){ const q=[i]; for(let j=1;j<=s.length;j++) q[j]=Math.min(q[j-1]+1,p[j]+1,p[j-1]+(id[i-1]===s[j-1]?0:1)); p=q; } return Math.min(...p); }
const adFold=s=>s.toLowerCase().replace(/[^a-z0-9]/g,"").replace(/[l1|]/g,"i").replace(/0/g,"o");
function adByUrl(texts){ const l=texts.filter(x=>/[a-z]{4}/i.test(x)), url=l.filter(x=>/naver|\.com|\//i.test(x));
  for(const set of [url,l]){ const r=ADB.map(b=>[b[0],Math.min(99,...set.map(x=>adDist(adFold(b[2]),adFold(x))))]).sort((a,b)=>a[1]-b[1]); if(r[0][1]<=(ADB.find(b=>b[0]===r[0][0])[2].length>8?2:1)&&r[1][1]>r[0][1]) return r[0][0]; }
  return ""; }
/* 지난 금액 맞추기: 0원은 어느 블로그나 흔해서 세지 않는다. 값이 뒤에 조금 바뀌는 날이 있어 다른 날 하나까지는 봐준다 */
function adByPast(rows,v){ const r=ADB.map(b=>{ let eq=0,ne=0; rows.forEach(x=>{ const o=adVal(v,x.date,b[0]); if(o==null||x.won==null) return; if(o===x.won){ if(o>=10) eq++; } else ne++; }); return [b[0],eq,ne]; }).filter(x=>x[1]&&x[2]<=(x[1]>1?1:0)).sort((a,b)=>b[1]-a[1]);
  return r.length&&(r.length<2||r[0][1]>r[1][1])?r[0][0]:""; }
async function adRead(blob){
  const im=await createImageBitmap(blob), W=await smOcr(), Z=Math.max(1,Math.min(3,1400/im.width*1.5)), last=shift(iso(new Date()),-1);
  const scan=async(z,y1=im.height)=>{ const c=document.createElement("canvas"); c.width=im.width*z; c.height=y1*z; const g=c.getContext("2d"); g.fillStyle="#fff"; g.fillRect(0,0,c.width,c.height); g.imageSmoothingQuality="high"; g.drawImage(im,0,0,im.width,y1,0,0,c.width,c.height);
    await W.setParameters({tessedit_pageseg_mode:"11",tessedit_char_whitelist:""}); return (await W.recognize(c)).data.lines.map(l=>({t:l.text.trim(),x0:l.bbox.x0/z,y0:l.bbox.y0/z,x1:l.bbox.x1/z,y1:l.bbox.y1/z})); };
  const DAY=/(?:(20\d\d)\s*[.\-]\s*)?(\d{1,2})\s*[.\-\s]\s*(\d{2})\s*\.?\s*(\(|$)/, MON=/[₩￦\\#¥Ww]\s*[\dOo\/][\dOo,.]*|\d[\d,]*\s*원/, over=(a,b)=>Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0)>.4*Math.min(a.y1-a.y0,b.y1-b.y0), text=[], rows=[];
  /* "12." 와 "28. (월)" 처럼 끊긴 조각을 한 줄로 잇는다 */
  const glue=L=>{ const o=[]; for(const l of [...L].sort((a,b)=>a.x0-b.x0)){ const h=l.y1-l.y0, m=o.find(x=>over(x,l)&&l.x0-x.x1<h*1.3&&l.x0>=x.x1-h*.5&&!/[₩￦\\#¥]/.test(l.t)); if(m){ m.t+=" "+l.t; m.x1=Math.max(m.x1,l.x1); m.y0=Math.min(m.y0,l.y0); m.y1=Math.max(m.y1,l.y1); } else o.push({...l}); } return o.sort((a,b)=>a.y0-b.y0); };
  const cell=async(x0,y0,x1,y1,raw)=>{   // 금액 칸: 맨 앞 원 기호가 숫자로 잘못 읽히므로 글자 덩어리로 떼어 내고 숫자만 읽는다
    x0=Math.max(0,Math.floor(x0)); y0=Math.max(0,Math.floor(y0)); const w=Math.ceil(Math.min(im.width,x1)-x0), h=Math.ceil(Math.min(im.height,y1)-y0); if(w<8||h<6) return null;
    const k0=Math.max(1,Math.min(4,60/h)), c=document.createElement("canvas"); c.width=w*k0; c.height=h*k0; const g=c.getContext("2d",{willReadFrequently:true}); g.fillStyle="#fff"; g.fillRect(0,0,c.width,c.height); g.imageSmoothingQuality="high"; g.drawImage(im,x0,y0,w,h,0,0,c.width,c.height);
    const px=g.getImageData(0,0,c.width,c.height).data, dark=(x,y,th)=>{ const i=(y*c.width+x)*4; return px[i]+px[i+1]+px[i+2]<th; };
    const runs=th=>{ const R=[]; for(let x=0;x<c.width;x++){ let on=0; for(let y=0;y<c.height;y++) if(dark(x,y,th)) on++; if(!on||on>c.height*.95) continue; const r=R[R.length-1]; r&&r[1]>=x-1?r[1]=x:R.push([x,x]); } return R; }, wd=r=>r[1]-r[0]+1;
    /* 글자 높이를 기준으로 본다: 숫자 폭은 높이의 0.7배 안팎, 원 기호는 1.2배 안팎. 둘이 붙어 보이면 더 진한 점만 남겨 떼어 본다 */
    let R=[], H=0, sym=false; for(const th of [560,480,390,300,220]){ R=runs(th); if(!R.length) continue; let a=c.height,b=0; const l=R[R.length-1]; for(let y=0;y<c.height;y++) for(let x=l[0];x<=l[1];x++) if(dark(x,y,th)){ a=Math.min(a,y); b=Math.max(b,y); } H=b-a+1; sym=R.length>1&&wd(R[0])>=H*.85&&wd(R[0])<=H*1.42; if(sym&&R.slice(1).every(r=>wd(r)<H*.95)) break; }
    if(!R.length) return null; const D0=sym?R.slice(1):R, fit=sym&&D0.every(r=>wd(r)<H*.95), a=D0[0][0], b=D0[D0.length-1][1]+1;
    await W.setParameters({tessedit_pageseg_mode:"7",tessedit_char_whitelist:"0123456789,"}); const got=[];
    for(const px2 of [110,76]){ const k=px2/c.height, o=document.createElement("canvas"); o.width=(b-a)*k+40; o.height=c.height*k; const q=o.getContext("2d"); q.fillStyle="#fff"; q.fillRect(0,0,o.width,o.height); q.imageSmoothingQuality="high"; q.drawImage(c,a,0,b-a,c.height,20,0,(b-a)*k,o.height); got.push((await W.recognize(o)).data.text.replace(/[^\d]/g,"")); }
    const ok=s=>s&&String(+s)===s&&D0.length===s.length+Math.floor((s.length-1)/3), r0=/^[₩￦\\#¥Ww]\s*[\dOo,.]+$/.test((raw||"").trim())?raw.replace(/[Oo]/g,"0").replace(/[^\d]/g,""):"", same=[...got,r0].filter(x=>x===(ok(got[0])?got[0]:got[1])).length, s=ok(got[0])?got[0]:ok(got[1])?got[1]:r0||got[0]||got[1]; return s?{won:+s,sure:fit&&ok(s)&&(same>1||(s==="0"&&[...got,r0].every(x=>!x||x==="0")))}:null; };
  const pass=async z=>{ const L=glue(await scan(z)); text.push(...L.map(l=>l.t)); let head=null; for(const l of L){ const m=DAY.exec(l.t)||/(20\d\d)\s*\.\s*(\d{1,2})\s*\.\s*(\d{2})/.exec(l.t); if(m&&m[1]) { head=[+m[1],+m[2]]; break; } }
    for(const l of L){ const m=DAY.exec(l.t); if(!m||+m[2]<1||+m[2]>12||+m[3]<1||+m[3]>31||rows.some(r=>over(r,l))) continue;
      const am=L.filter(x=>x!==l&&x.x0>=l.x1-2&&over(x,l)&&MON.test(x.t)).sort((a,b)=>a.x0-b.x0)[0]; if(m[4]!=="("&&!am) continue;   // 요일이 없으면 같은 줄에 금액이 있을 때만 날짜 줄로 본다
      const y=m[1]?+m[1]:head?(+m[2]>head[1]+1?head[0]-1:head[0]):(`${last.slice(0,4)}-${pad(+m[2])}-${m[3]}`<=last?+last.slice(0,4):+last.slice(0,4)-1), date=`${y}-${pad(+m[2])}-${m[3]}`, h=l.y1-l.y0, near=am||{x0:l.x1+h*2,x1:im.width-h*.6}; if(date>last) continue;
      const c=await cell(near.x0-h*.9,l.y0-h*.3,near.x1+h*.5,l.y1+h*.3,am&&am.t); if(c&&(l.y1+h*.3<im.height)) rows.push({y0:l.y0,y1:l.y1,date,...c}); } };
  await pass(Z>1.2?Z:1); const ds=rows.map(r=>r.date).sort(); if(rows.length<2||ds.some((d,i)=>i&&shift(ds[i-1],1)!==d)) await pass(Z>1.2?1.5:2);
  let who=adByUrl(text); if(!who&&im.width>im.height*.9) who=adByUrl((await scan(3,Math.round(im.height*.2))).map(l=>l.t));
  const seen=new Set(); return {who,ad:/애드포스트|예상\s*수익|리워드|수익 기여/.test(text.join(" ")),rows:rows.sort((a,b)=>a.date<b.date?1:-1).filter(r=>!seen.has(r.date)&&seen.add(r.date)).map(({date,won,sure})=>({date,won,sure}))};
}
/* 읽은 줄을 넣고 바뀐 날짜 수를 돌려준다 */
function adPut(k,rows,v){ let n=0; rows.forEach(r=>{ if(r.won==null||adVal(v,r.date,k)===r.won) return; adSave(r.date,{[k]:r.won}); n++; }); return n; }
const adSpan=rows=>rows.length>1?`${smMd(rows[rows.length-1].date)}~${smMd(rows[0].date)}`:smMd(rows[0].date);
function drawAdPend(v){
  const box=$("#adPick"); if(!box) return; if(!adPend.length){ box.innerHTML=""; return; }
  box.innerHTML=adPend.map((p,i)=>`<div class="smi-pick"><div class="smi-ev"><b>${p.who?`${adName(p.who)} 흐린 금액을 확인해 주세요`:"어느 블로그인지 골라 주세요"}</b><select data-w="${i}" aria-label="블로그"><option value="">고르기</option>${ADB.map(b=>`<option value="${b[0]}"${p.who===b[0]?" selected":""}>${b[1]}</option>`).join("")}</select></div>
   <div class="adg">${p.rows.map((r,j)=>`<label${r.sure?"":' class="q"'}><span>${smMd(r.date)}</span><span class="v"><input type="text" inputmode="numeric" data-r="${i}.${j}" value="${r.won==null?"":r.won.toLocaleString("ko-KR")}">원</span></label>`).join("")}</div>
   <div class="smi-foot"><button class="btn pri" data-ok="${i}">넣기</button><button class="btn" data-no="${i}">취소</button><span class="hint">${p.rows.some(r=>!r.sure)?"빨간 날짜는 숫자가 흐려 확인이 필요합니다. ":""}사진은 읽고 나면 지웁니다.</span></div></div>`).join("");
  box.querySelectorAll("[data-w]").forEach(e=>e.onchange=()=>{ adPend[+e.dataset.w].who=e.value; });
  box.querySelectorAll("[data-r]").forEach(e=>e.onchange=()=>{ const [i,j]=e.dataset.r.split("."), n=smNum(e.value); if(Number.isNaN(n)){ $("#adMsg").textContent="숫자만 적어 주세요."; return; } Object.assign(adPend[i].rows[j],{won:n,sure:true}); });
  box.querySelectorAll("[data-no]").forEach(b=>b.onclick=()=>{ shEnd(adPend.splice(+b.dataset.no,1)[0].id,"넣지 않음"); renderAdIn(""); });
  box.querySelectorAll("[data-ok]").forEach(b=>b.onclick=()=>{ const p=adPend[+b.dataset.ok]; if(!p.who){ $("#adMsg").textContent="어느 블로그인지 먼저 골라 주세요."; return; } const n=adPut(p.who,p.rows,v); adPend.splice(+b.dataset.ok,1); shEnd(p.id,`${adName(p.who)} ${adSpan(p.rows)}`);
    adPend.forEach(q=>{ if(!q.who) q.who=adByPast(q.rows,v); }); renderAdIn(`${adName(p.who)} ${adSpan(p.rows)} ${n?n+"일치를 넣었습니다.":"이미 넣은 금액과 같습니다."}`); });
}
/* 붙여넣은 사진은 바로 작은 그림으로 보여 주고, 읽기는 뒤에서 한 장씩 한다(2027-01-01). 붙여넣기가 멈추고 2.5초 뒤부터 읽는다.
   읽기 전에 화면을 닫아도 남게 이 브라우저 안(IndexedDB)에만 잠시 두고, 다 읽고 넣으면 지운다. 텐핑인지 애드포스트인지는 내용으로 가른다(어느 칸에 붙여도 됨) */
let SHQ=[], shLast="ten", shAt=0, shRun=false;
const shWait=ms=>new Promise(r=>setTimeout(r,ms)), shOpen=()=>new Promise((ok,no)=>{ const r=indexedDB.open("record-shots",1); r.onupgradeneeded=()=>r.result.createObjectStore("q",{keyPath:"id"}); r.onsuccess=()=>ok(r.result); r.onerror=()=>no(r.error); });
async function shDb(m,x){ try{ const db=await shOpen(); return await new Promise((ok,no)=>{ const q=db.transaction("q",m==="getAll"?"readonly":"readwrite").objectStore("q")[m](...(x===undefined?[]:[x])); q.onsuccess=()=>{ ok(q.result); db.close(); }; q.onerror=()=>{ no(q.error); db.close(); }; }); }catch(e){ console.warn("사진 임시 보관",e); return null; } }
function shToast(t){ let e=$("#shToast"); if(!e){ e=document.createElement("div"); e.id="shToast"; e.setAttribute("role","status"); document.body.append(e); } e.textContent=t; e.className="on"; clearTimeout(e._t); e._t=setTimeout(()=>e.className="",2600); }
function shotTake(files,first){
  first=first||shLast; shLast=first; shAt=Date.now(); let n=0;
  for(const f of files){ if(SHQ.some(q=>q.st!=="miss"&&q.blob.size===f.size&&q.blob.type===f.type)) continue; n++;
    const q={id:Date.now()+"-"+Math.random().toString(36).slice(2,8),first,blob:f,url:URL.createObjectURL(f),st:"wait",msg:""}; SHQ.push(q); shDb("put",{id:q.id,first,blob:f}); }
  shToast(n?`사진 ${n}장 받았습니다(모두 ${SHQ.length}장). 바로 다음 사진을 붙여넣으세요.`:"같은 사진이 이미 올라가 있습니다."); drawShq(); shWork(); }
function drawShq(){ $$(".shq").forEach(b=>{ const l=SHQ.filter(q=>q.first===b.dataset.q), left=l.filter(q=>q.st==="wait"||q.st==="read").length, ask=l.filter(q=>q.st==="ask").length, T={wait:"올라감 · 읽기 전",read:"읽는 중",ask:"확인 필요",miss:"못 읽음"};
  b.innerHTML=l.length?`<div class="h"><b>사진 ${l.length}장 올라감</b> <span class="hint">${left?`${left}장 남음 · 읽는 동안 계속 붙여넣어도 됩니다`:ask?"아래에서 확인해 주세요":"모두 읽었습니다"}</span>${l.some(q=>q.st==="done"||q.st==="miss")?'<button class="btn" type="button" data-clr>끝난 사진 치우기</button>':""}</div><div class="l">${l.map((q,i)=>`<figure class="${q.st}"><a href="${q.url}" target="_blank" title="크게 보기"><img src="${q.url}" alt="${i+1}번째 사진"></a><button type="button" data-del="${q.id}" aria-label="${i+1}번째 사진 빼기">×</button><figcaption>${q.st==="done"?"✓ "+esc(q.msg):T[q.st]}</figcaption></figure>`).join("")}</div>`:"";
  b.onclick=e=>{ const d=e.target.closest("[data-del]"), gone=d?SHQ.filter(q=>q.id===d.dataset.del):e.target.closest("[data-clr]")?l.filter(q=>q.st==="done"||q.st==="miss"):[]; if(!gone.length) return;
    gone.forEach(q=>{ q.gone=true; URL.revokeObjectURL(q.url); shDb("delete",q.id); const i=adPend.findIndex(p=>p.id===q.id); if(i>=0) adPend.splice(i,1); }); SHQ=SHQ.filter(q=>!q.gone); getSnap("smn").then(drawAdPend); drawShq(); }; }); }
/* 확인을 마친 사진: id 하나, 또는 "ten" 이면 확인을 기다리던 텐핑 사진 전부 */
function shEnd(id,msg){ SHQ.forEach(q=>{ if(q.id===id||(id==="ten"&&q.ten&&q.st==="ask")){ q.st="done"; q.msg=msg; shDb("delete",q.id); } }); drawShq(); }
async function shIdle(){ while(/INPUT|SELECT/.test((document.activeElement||{}).tagName)&&document.activeElement.closest("#adIn,#smIn")) await shWait(400); }   // 금액을 적는 중이면 칸을 다시 그리지 않고 기다린다
async function shWork(){
  if(shRun) return; shRun=true;
  try{ let q; while(q=SHQ.find(x=>x.st==="wait")){
    while(Date.now()-shAt<2500) await shWait(300);
    if(q.gone) continue; q.st="read"; drawShq();
    try{ const v=await getSnap("smn"); if(!SMI_OK) await loadSmi(); if(!ADI_OK) await loadAdi();
      let a=null, t=[]; if(q.first!=="ad") t=await smRead(q.blob); if(!t.length){ a=await adRead(q.blob); if(!a.rows.length&&q.first==="ad") t=await smRead(q.blob); }
      if(q.gone) continue; await shIdle(); if(q.gone) continue;
      if(t.length){ q.ten=true; q.st="ask"; const same=(x,y)=>x.date===y.date&&x.t===y.t&&x.title===y.title; smPick=[...(smPick||[]),...t.filter(r=>!(smPick||[]).some(y=>same(r,y))).map(r=>({...r,m:smGuess(r.title,v)}))]; await renderSmnIn(true); }
      else if(a&&a.rows.length){ const who=a.who||adByPast(a.rows,v), ok=who?a.rows.filter(r=>r.sure):[], no=who?a.rows.filter(r=>!r.sure&&adVal(v,r.date,who)!==r.won):a.rows;   // 어느 블로그인지 모르면 통째로 확인받는다
        const n=ok.length?adPut(who,ok,v):0; if(no.length){ adPend.push({who,rows:no,id:q.id}); q.st="ask"; } else{ q.st="done"; q.msg=`${adName(who)} ${adSpan(a.rows)}${n?"":" 이미 있음"}`; shDb("delete",q.id); }
        adPend.forEach(p=>{ if(!p.who) p.who=adByPast(p.rows,v); }); await renderAdIn(""); }
      else{ q.st="miss"; shDb("delete",q.id); const m=$(q.first==="ad"?"#adMsg":"#smiMsg"); if(m) m.textContent="날짜와 금액을 찾지 못한 사진이 있습니다. 날짜별 금액 목록이 보이게 다시 캡처해 주세요."; }
    }catch(e){ console.error(e); q.st="miss"; const m=$(q.first==="ad"?"#adMsg":"#smiMsg"); if(m) m.textContent="읽지 못한 사진이 있습니다. 금액을 직접 적거나, 새로고침하면 다시 읽습니다."; }
    drawShq(); } }finally{ shRun=false; } }
/* 지난번에 다 못 읽은 사진을 이어서 읽는다 */
async function shLoad(){ const l=(await shDb("getAll"))||[]; l.filter(x=>!SHQ.some(q=>q.id===x.id)).sort((a,b)=>a.id<b.id?-1:1).forEach(x=>SHQ.push({...x,url:URL.createObjectURL(x.blob),st:"wait",msg:""})); if(l.length){ drawShq(); shWork(); } }

/* ── 데이터 > 순수익: 블로그+소문내기 그래프 바로 아래에 소문내기만(2027-01-02 사용자 지시). 텐핑 매출은 복기 탭에 적는 대로 반영, 어제까지 ── */
function smNetBlocks(v){ const now=iso(new Date()), days=[...new Set([...Object.keys(v.days||{}),...Object.keys(SMI).filter(d=>smRev(v,d)!=null)])].filter(d=>d<now).sort(); if(!days.length) return [];
  const last=shift(now,-1), rows=days.map(d=>({d,r:smRev(v,d),c:smCost(v,d)})), at=Object.fromEntries(rows.map(x=>[x.d,x])), M={}; rows.forEach(x=>{ const m=M[x.d.slice(0,7)]=M[x.d.slice(0,7)]||{r:0,c:0,n:0,miss:0}; m.r+=x.r||0; m.c+=x.c; m.n++; if(x.c>0&&x.r==null) m.miss++; });
  const ms=Object.keys(M).sort(), d30=[...Array(30)].map((_,i)=>shift(last,i-29)), miss=rows.filter(x=>x.c>0&&x.r==null).length;
  const chart=(title,x,l,line)=>({t:"chart",title,spec:{data:[
    {type:"bar",name:"텐핑 매출",x,y:l.map(q=>q?q.r||0:0),marker:{color:"#e87ba4"},hovertemplate:"%{x} 매출 %{y:,.0f}원<extra></extra>"},
    {type:"bar",name:"광고비",x,y:l.map(q=>q?-q.c:0),marker:{color:"#b4bcc9"},hovertemplate:"%{x} 광고비 %{y:,.0f}원<extra></extra>"},
    {type:"scatter",name:"소문내기 순수익",mode:line?"lines+markers":"markers",x,y:l.map(q=>q?(q.r||0)-q.c:null),line:{color:"#0b0b0b",width:2},marker:{color:"#0b0b0b",size:line?5:9},hovertemplate:"%{x} 순수익 %{y:+,.0f}원<extra></extra>"},...(line?[]:[{type:"scatter",mode:"text",showlegend:false,hoverinfo:"skip",cliponaxis:false,x,y:l.map(q=>q.r||0),text:l.map(q=>smSign((q.r||0)-q.c)),textposition:"top center",textfont:{size:12,color:"#0b0b0b"}}])],
    layout:{height:line?300:280,barmode:"relative",bargap:line?.3:.6,xaxis:{type:"category",nticks:10,...(line?{}:{range:[-.5,Math.max(4.5,ms.length-.5)]})},yaxis:{tickformat:",.0f",ticksuffix:"원",...(line?{}:{range:[Math.min(0,...l.map(q=>-q.c))*1.08-1,Math.max(0,...l.map(q=>q.r||0))+Math.max(1000,...l.map(q=>(q.r||0)+q.c))*.15]})},shapes:[{type:"line",xref:"paper",x0:0,x1:1,y0:0,y1:0,line:{color:"#c3c2b7",width:1}}]}}});
  return [{t:"h",v:"소문내기 순수익 — 텐핑 매출에서 광고비 뺀 값"},...(miss?[{t:"alert",k:"info",v:`텐핑 매출을 적지 않은 날이 ${miss}일 있습니다. 그날은 광고비만 빠져 실제보다 낮게 보입니다.`}]:[]),
    chart("일별 소문내기 순수익 (원) · 최근 30일",d30.map(smMd),d30.map(d=>at[d]),true),chart("월별 소문내기 순수익 (원)",ms,ms.map(m=>M[m]),false),
    {t:"table",head:["월","기록한 날","텐핑 매출","광고비","소문내기 순수익"],rows:ms.map(m=>{ const x=M[m], n=x.r-x.c; return {c:[m,x.n+"일"+(x.miss?` (매출 미입력 ${x.miss}일)`:""),smWon(x.r),smWon(x.c),[smSign(n),n<0?"critical":"good"]]}; })}]; }
/* ── 데이터 > 소문내기 ── */
async function drawSmn(v,host){
  try{ await loadSmi(); }catch(e){ console.error(e); }
  const now=iso(new Date()), days=[...new Set([...Object.keys(v.days||{}),...Object.keys(SMI).filter(d=>smRev(v,d)!=null)])].sort(), done=days.filter(d=>d<now), out=[];
  if(!days.length){ draw([{t:"note",v:"아직 기록이 없습니다."}],host); return; }
  const last=shift(now,-1), stale=v.metaAt&&(Date.now()-new Date(v.metaAt.replace(" ","T")))/36e5>50;
  if(stale) out.push({t:"alert",k:"warning",v:`메타 광고비가 ${esc(v.metaAt)} 뒤로 들어오지 않았습니다. 메타 연결 기한(2027년 3월 2일)이 지났는지 확인해 주세요.`});
  const miss=done.filter(d=>smCost(v,d)>0&&smRev(v,d)==null);
  if(miss.length) out.push({t:"alert",k:"info",v:`텐핑 매출을 적지 않은 날이 ${miss.length}일 있습니다(${miss.slice(-5).map(smMd).join(", ")}${miss.length>5?" 등":""}). 광고비만 빠져서 순수익이 실제보다 낮게 보입니다. 다음 날 날짜의 복기 탭에서 적으면 바로 반영됩니다.`});
  const sum=l=>l.reduce((a,d)=>{ const r=smRev(v,d); a.r+=r||0; a.c+=smCost(v,d); if(r!=null) a.n++; return a; },{r:0,c:0,n:0});
  const card=(label,l,sub)=>{ const s=sum(l), e=!l.length||!(s.n||s.c); return {label,value:e?"–":smSign(s.r-s.c),sub:e?"기록 없음":`매출 ${s.n?smWon(s.r):"미입력"} · 광고비 ${smWon(s.c)}${s.n&&s.c?` · 광고비 대비 매출 ${Math.round(s.r/s.c*100)}%`:""}${sub||""}`,tone:e?"":s.r-s.c<0?"critical":"good"}; };
  const mo=last.slice(0,7), since=n=>done.filter(d=>d>shift(last,-n));
  out.push({t:"cards",items:[card(`어제 (${smMd(last)}) 순수익`,done.filter(d=>d===last)),card("최근 7일 순수익",since(7)),card(`${+mo.slice(5)}월 순수익`,done.filter(d=>d.startsWith(mo))),card("누적 순수익",done)]});
  const pane=l=>{ const set=new Set(l), M={}; const g=m=>M[m]=M[m]||{d:new Set(),c:0,k:0,r:null};
    (v.perf||[]).filter(p=>set.has(p[0])).forEach(p=>{ const x=g(p[1]); if(p[3]) x.d.add(p[0]); x.c+=p[3]||0; x.k+=p[8]||0; });
    l.forEach(d=>{ const i=SMI[d]; if(i) Object.entries(i.rev||{}).forEach(([m,n])=>{ const x=g(m); x.r=(x.r||0)+n; }); else if(smRev(v,d)!=null){ const x=g("머천트 구분 없음"); x.r=(x.r||0)+smRev(v,d); }
      const dg=((v.days||{})[d]||[])[1]; if(dg) g("당근 광고비").c+=dg; });
    const rows=Object.entries(M).sort((a,b)=>((b[1].r||0)-b[1].c)-((a[1].r||0)-a[1].c)).map(([m,x])=>{ const n=(x.r||0)-x.c; return {c:[esc(m),[smSign(n),n<0?"critical":"good"],x.r==null?["미입력","mut"]:smWon(x.r),smWon(x.c),x.c&&x.r!=null?Math.round(x.r/x.c*100)+"%":"–",x.k&&x.r!=null?smWon(x.r/x.k):"–",x.k?smWon(x.c/x.k):"–",x.k?x.k.toLocaleString():"–",x.d.size||"–"]}; });
    return [rows.length?{t:"table",head:["머천트","순수익","텐핑 매출","광고비","광고비 대비 매출","클릭당 매출","클릭당 비용","링크 클릭","광고한 날"],rows}:{t:"note",v:"이 기간에는 기록이 없습니다."}]; };
  out.push({t:"h",v:"머천트별 성적"},{t:"switch",key:"smn_m",label:"기간",options:["최근 7일","최근 30일","전체"],def:2,panes:[pane(since(7)),pane(since(30)),pane(done)]},{t:"note",v:"클릭당 매출이 클릭당 비용보다 크면 남는 광고입니다. 오늘 숫자는 아직 덜 쌓여 여기와 위 카드에 넣지 않았습니다."});
  const c14=[...Array(14)].map((_,i)=>shift(last,i-13)), nx=c14.map(smMd);
  out.push({t:"h",v:"날짜별 매출과 광고비"},{t:"chart",spec:{data:[
    {type:"bar",name:"텐핑 매출",x:nx,y:c14.map(d=>smRev(v,d)||0),marker:{color:"#2a78d6"},hovertemplate:"%{x} 매출 %{y:,.0f}원<extra></extra>"},{type:"bar",name:"광고비",x:nx,y:c14.map(d=>smCost(v,d)),marker:{color:"#eb6834"},hovertemplate:"%{x} 광고비 %{y:,.0f}원<extra></extra>"}],
    layout:{height:260,barmode:"group",bargap:.4,xaxis:{type:"category"},yaxis:{tickformat:",.0f",ticksuffix:"원",rangemode:"tozero"}}}});
  out.push({t:"table",head:["날짜","텐핑 매출","광고비","순수익"],rows:[...days].reverse().slice(0,60).map(d=>{ const r=smRev(v,d), c=smCost(v,d), n=(r||0)-c, t=d>=now; return {c:[smMd(d)+(t?" (진행 중)":""),r==null?["미입력","mut"]:smWon(r),smWon(c),t||r==null?["–","mut"]:[smSign(n),n<0?"critical":"good"]]}; })});
  const evs=Object.entries(SMI).flatMap(([d,i])=>(i.ev||[]).map(e=>({d,...e}))).sort((a,b)=>a.d+a.t<b.d+b.t?1:-1);
  if(evs.length) out.push({t:"h",v:"텐핑 매출 내역"},{t:"table",head:["언제","머천트","금액"],rows:evs.slice(0,100).map(e=>({c:[`${smMd(e.d)} ${esc(e.t.slice(0,5))}`,esc(e.m),smWon(e.won)]}))},{t:"note",v:"복기 탭에 붙여넣은 텐핑 화면에서 읽은 건입니다. 금액만 직접 적은 날은 위 날짜별 표에만 있습니다."});
  const f=(x,s="",k=0)=>x==null?"–":x.toLocaleString("ko-KR",{minimumFractionDigits:k,maximumFractionDigits:k})+s;
  if((v.perf||[]).length) out.push({t:"h",v:"메타 광고 성과"},{t:"table",head:["날짜","캠페인","지출","CPC(링크 클릭당 비용)","CTR(링크 클릭률)","CPM(1,000회 노출당 비용)","빈도","결과(링크 클릭)"],rows:v.perf.slice(0,60).map(p=>({c:[smMd(p[0]),esc(p[2]),f(p[3],"원"),f(p[4],"원"),f(p[5],"%",2),f(p[6],"원"),f(p[7],"",2),f(p[8])]}))},{t:"note",v:"메타 광고 관리자와 같은 칸입니다. 최근 7일 값은 메타가 조금씩 고쳐서 매일 다시 받습니다."});
  if(!host.isConnected) return; host.innerHTML=""; draw(out,host);
}
