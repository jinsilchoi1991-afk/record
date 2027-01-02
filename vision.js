/* 비전보드(원씽 도미노)·복기 탭 목표 줄·이번 달 탭 날짜별 복기와 월간 복기(2027-01-02).
   이 파일은 공개 저장소로 나가므로 목표 내용은 한 글자도 적지 않는다. 전부 day_fields 에 있다:
   vision  (그 해 1월 1일)   {why, g:{f,y10,y5,y3}, y1:{b,s}, d:{b,s}, mid:[{d,t,r}], care:{f,h}}   b 블로그, s 소문내기
   plan.m  (그 달 1일)       {one(블로그 원씽), sone(소문내기 원씽), b:[결과,행동], s:[…], g·sg:[…](기버마인드), v·sv:[…](영향력)}
   plan.w  (그 주 일요일)    {b, s, bc, sc, why}   bc·sc 지난주 목표를 그대로/올림/내림
   plan.m 의 x              [{n:"이름", g:이번 달 목표 개수, l:"b"|"s"|"bs"(공통)}]   그날 한 개수를 세는 목표. 안 적은 달은 앞 달 것을 잇는다
   goal.n  (그날)            {"이름": 그날 한 개수}
   goal.ok (그날)            {b:"O"|"X", s:"O"|"X"}   글 수로 셀 수 없는 하루 목표만 직접 누른다
   mrev    (그 달 1일)       {n:{숫자별 해석}, ok:{b,s,g,v}, good, bad, feel, care, y1, sm:{n:{…}, good, bad, feel}(소문내기, 2027년 1월부터)}
   mrev.card(그 달 1일)      {b:{p,w,h}, s:{…}}   다음 달 목표 그림. 저장소 mn-files 경로만 적는다(글 저장이 덮지 않게 mrev 와 따로) */
const VS={v:null,m:{},w:{},r:{},days:{},net:null,ready:false}, VS_K={v:"vision",m:"plan.m",w:"plan.w",r:"mrev"};
const vsGet=(o,p)=>p.split(".").reduce((a,k)=>a==null?a:a[k],o), vsNum=n=>Math.round(n).toLocaleString("ko-KR"), vsWon=n=>(n<0?"−":"")+vsNum(Math.abs(n))+"원";
const vsPut=(o,p,v)=>{ const ks=p.split("."), z=ks.pop(); let a=o; ks.forEach((k,i)=>{ if(a[k]==null||typeof a[k]!=="object") a[k]=/^\d+$/.test(ks[i+1]??z)?[]:{}; a=a[k]; }); a[z]=v; return o; };
const vsClone=o=>JSON.parse(JSON.stringify(o||{})), vsSun=d=>shift(d,-new Date(d+"T00:00:00").getDay()), vsMon=(m,n)=>{ const [y,k]=m.split("-").map(Number), d=new Date(y,k-1+n,1); return `${d.getFullYear()}-${pad(d.getMonth()+1)}`; };
const vsMd=d=>{ const [,m,k]=d.split("-"); return `${+m}월 ${+k}일`; }, vsToday=()=>iso(new Date());
/* o = "v" | "m:2027-01" | "w:2027-01-03" | "r:2027-01" */
const vsObj=o=>{ const [t,k]=[o[0],o.slice(2)]; return t==="v"?(VS.v=VS.v||{}):(VS[t][k]=VS[t][k]||{}); };
const vsRow=o=>({day:o==="v"?vsToday().slice(0,4)+"-01-01":o[0]==="w"?o.slice(2):o.slice(2)+"-01",key:VS_K[o[0]]});
/* 고친 칸만 저장한다: 저장할 때 지금 기록을 먼저 읽어 그 칸만 바꾼다(다른 기기에서 고친 칸을 덮지 않게). 저장은 한 번에 하나씩 */
const vsDirty={}; let vsChain=Promise.resolve();
function vsSet(o,p,v,wait){
  /* 하루 목표를 고치면 지난달까지 쓰던 목표를 남겨 둔다(지난달 달력 색과 지킨 날 수가 바뀌지 않게) */
  const dl=o==="v"&&/^d\.([bs])$/.exec(p); if(dl){ const pm=vsMon(vsToday().slice(0,7),-1), h=vsObj("v").dh||{}, was=vsGet(vsObj("v"),p); if(was&&!Object.keys(h).some(k=>k>=pm&&h[k]&&h[k][dl[1]]!=null)) vsSet("v",`dh.${pm}.${dl[1]}`,was,wait); }
  vsPut(vsObj(o),p,v); (vsDirty[o]=vsDirty[o]||{})[p]=v;
  queue("vs:"+o,()=>{ const run=vsChain.then(async()=>{ const q={...vsDirty[o]}, {day:d,key}=vsRow(o), {data,error}=await sb.from("day_fields").select("value").eq("day",d).eq("key",key); if(error) return {error};
      const val=vsClone(data&&data[0]?data[0].value:vsObj(o)); Object.entries(q).forEach(([a,b])=>vsPut(val,a,b));
      const r=await sb.from("day_fields").upsert({user_id:uid,day:d,key,value:val,updated_at:new Date().toISOString()},{onConflict:"user_id,day,key"});
      if(!r.error) Object.entries(q).forEach(([a,b])=>{ if(vsDirty[o][a]===b) delete vsDirty[o][a]; }); return r; }); vsChain=run.catch(()=>{}); return run; },wait); }
function vsOk(d,lane,v){ const cur={...((VS.days[d]||{})["goal.ok"]||{})}; cur[lane]=cur[lane]===v?"":v; (VS.days[d]=VS.days[d]||{})["goal.ok"]=cur;
  queue("vsok:"+d,()=>sb.from("day_fields").upsert({user_id:uid,day:d,key:"goal.ok",value:cur,updated_at:new Date().toISOString()},{onConflict:"user_id,day,key"}),0); }

/* 개수로 세는 이번 달 목표(2027-01-02, 도메인·나눔글). 그날 한 개수를 − + 로 적으면 원씽 카드에 합계와 퍼센트가 나온다. l:"bs"(공통)는 소문내기 카드에만 보인다(두 카드 높이를 맞추려고, 사용자 결정). 상단에 붙는 작은 줄에는 안 나온다 */
const vsXD={};   // 아직 저장 중인 날
const vsX=mo=>{ for(let m=mo,i=0;i<2;m=vsMon(m,-1),i++){ const x=(VS.m[m]||{}).x; if(Array.isArray(x)) return x; } return []; };
const vsXn=(n,d)=>+(((VS.days[d]||{})["goal.n"]||{})[n])||0, vsXsum=(n,days)=>days.reduce((a,d)=>a+vsXn(n,d),0);
function vsXadd(d,n,k){ const v={...((VS.days[d]||{})["goal.n"]||{}),[n]:Math.max(0,vsXn(n,d)+k)}; (VS.days[d]=VS.days[d]||{})["goal.n"]=v; vsXD[d]=v;
  queue("vsxn:"+d,async()=>{ const r=await sb.from("day_fields").upsert({user_id:uid,day:d,key:"goal.n",value:v,updated_at:new Date().toISOString()},{onConflict:"user_id,day,key"}); if(!r.error&&vsXD[d]===v) delete vsXD[d]; return r; },0); }
/* 목표 개수 고치기: 이 달 것만 바뀐다 */
function vsXgoal(mo,i,g){ vsSet("m:"+mo,"x",vsX(mo).map((x,j)=>j===i?{...x,g}:{...x}),0); }

/* ── 불러오기 ── ref 는 보고 있는 날. 그 주와 그 달의 글 수, 목표, 지킴 표시를 읽는다 */
async function vsLoad(ref){ const mon0=ref.slice(0,7)+"-01", sun=vsSun(ref), from=sun<mon0?sun:mon0, pm=vsMon(ref.slice(0,7),-1)+"-01", pw=shift(sun,-56)<pm?shift(sun,-56):pm, to=shift(sun,7);
  const [a,b,c]=await Promise.all([sb.from("day_fields").select("day,value").eq("key","vision").order("day",{ascending:false}).limit(1),
    sb.from("day_fields").select("day,key,value").in("key",["plan.m","plan.w"]).gte("day",pw<mon0?pw:mon0).lte("day",to),
    sb.from("day_fields").select("day,key,value").in("key",["posts","goal.ok","goal.n"]).gte("day",shift(from,-7)).lte("day",to)]);
  const e=a.error||b.error||c.error; if(e) throw e;
  VS.v=vsKeep("v",((a.data||[])[0]||{}).value||{});
  const W={}; (b.data||[]).forEach(r=>{ if(r.key==="plan.m") VS.m[r.day.slice(0,7)]=vsKeep("m:"+r.day.slice(0,7),r.value||{}); else if(r.key==="plan.w") W[r.day]=vsKeep("w:"+r.day,r.value||{}); });
  /* 이번 주 목표를 아직 안 적었으면 가장 최근에 적은 주의 목표를 이어서 보인다 */
  Object.assign(VS.w,W); [shift(sun,-7),sun].forEach(w=>{ if(W[w]) return; const l=Object.keys(W).filter(k=>k<w).sort().pop(), p=l?W[l]:{}; VS.w[w]=vsKeep("w:"+w,{b:p.b||"",s:p.s||""}); });
  for(let d=shift(from,-7);d<=to;d=shift(d,1)) delete VS.days[d];
  (c.data||[]).forEach(r=>{ (VS.days[r.day]=VS.days[r.day]||{})[r.key]=r.value; }); Object.entries(vsXD).forEach(([d,v])=>{ (VS.days[d]=VS.days[d]||{})["goal.n"]=v; });
  VS.net=await vsNet(); VS.ready=true; }
/* 아직 저장 중인 칸은 읽어 온 값 위에 다시 얹는다 */
const vsKeep=(o,v)=>{ v=vsClone(v); Object.entries(vsDirty[o]||{}).forEach(([p,x])=>vsPut(v,p,x)); return v; };
async function vsNet(){ let src={}; try{ await loadSmi(); await loadAdi(); const [net,smn,adb,smv]=await Promise.all(["net_daily","net_smn","net_adp","smn"].map(getSnap)); src={net:net||{},smn:smn||{},adb:adb||{},smv}; }catch(e){ console.error(e); return ()=>null; }
  return d=>{ const q=dayNet(d,src); return q?{all:q.net,s:q.smn||0,b:q.net-(q.smn||0),has:q.smn!=null}:null; }; }
const vsPosts=d=>Object.values((d===day&&D["posts"])||(VS.days[d]||{}).posts||{}).reduce((a,v)=>a+(+v||0),0);
const vsSpan=(a,b)=>{ const l=[]; for(let d=a;d<=b;d=shift(d,1)) l.push(d); return l; };

/* 목표 글에서 셀 수 있는 숫자를 찾는다: '외부유입 30개'는 쓴 글 수, '순수익 150만원'은 순수익. 기간 목표에 적은 '하루 몇 개'는 세지 않는다 */
const vsAdN=t=>{ const m=/광고\D*?([\d,]+)\s*(?:개|건)/.exec(t)||/([\d,]+)\s*(?:개\s*)?광고/.exec(t); return m?+m[1].replace(/,/g,""):0; };
function vsMeter(text,lane,days,daily){ for(const t of String(text||"").split(/,\s|\n|\s\/\s/)){ if(!daily&&/하루|매일/.test(t)) continue; let m;
    if(lane==="b"&&(m=/(?:외부\s*유입|외유)\D*?([\d,]+)\s*(?:개|건|외)/.exec(t))){ const goal=+m[1].replace(/,/g,""); if(goal) return {goal,have:days.reduce((a,d)=>a+vsPosts(d),0),f:n=>vsNum(n)+"개",posts:true}; }
    /* 소문내기 '광고 30개' 같은 기간 목표는 지킴을 누른 날로 센다(하루 광고 1개면 하루에 1개씩). 하루 목표 자체는 사용자가 직접 누른다(2027-01-02) */
    if(lane==="s"&&!daily&&!/1일/.test(t)&&(m=vsAdN(t))){ const K=days.filter(d=>((VS.days[d]||{})["goal.ok"]||{}).s==="O"&&vsAdN(vsDay("s",d))); return {goal:m,have:K.reduce((a,d)=>a+vsAdN(vsDay("s",d)),0),f:n=>vsNum(n)+"개"}; }
    if(/순수익|순이익/.test(t)&&(m=/([\d,.]+)\s*(만|원)/.exec(t))){ const goal=(+m[1].replace(/,/g,""))*(m[2]==="만"?1e4:1); let have=0, n=0; days.forEach(d=>{ const q=VS.net&&VS.net(d); if(q&&(lane==="b"||q.has)){ have+=q[lane]; n++; } });
      if(goal) return {goal,have,f:vsWon,none:!n}; } } return null; }
/* 블로그와 소문내기를 각각 누른다. 아직 안 눌렀어도 글 수로 목표를 채운 날은 지킴이 켜져 보인다(누른 값이 먼저) */
const vsPill=(d,lane)=>{ const v=((VS.days[d]||{})["goal.ok"]||{})[lane]||(vsKept(lane,[d])?"O":""); return `<span class="vpill" role="group" aria-label="${lane==="b"?"블로그":"소문내기"} 목표">${[["O","지킴"],["X","못 지킴"]].map(([k,t])=>`<button type="button" data-ok="${d}|${lane}|${k}" class="${v===k?"on":""}" aria-pressed="${v===k}">${t}</button>`).join("")}</span>`; };
/* 하루 목표는 달마다 다를 수 있다(2027-01-02, 1월부터 20개). vision.dh = {"2026-12":{b:"외부유입 30개"}} 는 그 달까지 쓰던 목표이고, 그 뒤는 지금 목표(vision.d) */
const vsDay=(lane,d)=>{ const v=VS.v||{}, h=v.dh||{}, k=Object.keys(h).filter(k=>k>=d.slice(0,7)&&h[k]&&h[k][lane]!=null).sort()[0]; return (k?h[k][lane]:vsGet(v,"d."+lane))||""; };
async function vsEnsure(){ if(VS.v) return; const v=await sb.from("day_fields").select("day,value").eq("key","vision").order("day",{ascending:false}).limit(1); if(v.error) throw v.error; if(!VS.v) VS.v=vsKeep("v",((v.data||[])[0]||{}).value||{}); }
/* 글 몇 개가 하루 목표인지. 하루 목표 칸에 '외부유입 N개'가 없으면 null(그때는 채널별 목표 합계를 쓴다) */
const vsPostGoal=d=>{ const m=VS.v&&vsMeter(vsDay("b",d),"b",[d],true); return m&&m.posts?m.goal:null; };
const vsKept=(lane,days)=>days.filter(d=>{ const goal=vsDay(lane,d); const o=((VS.days[d]||{})["goal.ok"]||{})[lane]; if(o) return o==="O"; const m=vsMeter(goal,lane,[d],true); return m&&!m.none&&m.have>=m.goal; }).length;
const LANE={b:"블로그",s:"소문내기"}, VS_ONE={b:"one",s:"sone"};
/* 지난 기간의 결과 한 줄 */
function vsProg(text,lane,days,daily){ const m=vsMeter(text,lane,days,daily); if(m) return `<div class="vbar"><i class="${lane}" style="width:${Math.max(0,Math.min(100,m.have/m.goal*100)).toFixed(0)}%"></i></div><em>${m.none?"아직 기록 없음":`${m.f(m.have)} / ${m.f(m.goal)}${m.have>=m.goal?" · 달성":""}`}</em>`;
  const dg=days.length&&vsDay(lane,days[days.length-1]); return text&&!daily&&dg?`<em>하루 목표 지킨 날 ${vsKept(lane,days)}일</em>`:""; }

/* ── 비전·목표 탭 ── */
const VS_R=[["최종","g.f"],["10년","g.y10"],["5년","g.y5"],["3년","g.y3"],["1년","y1"],["이번 달","m"],["이번 주","w"],["오늘","d"]];
const VS_H=[78,98,122,148,180,214,252,292], VS_C=["#a9c4f7","#8fb2f4","#6f9bef","#4575d6","#2f65cf","#2750a8","#223d7c","#1f2633"];
const vsArea=(o,p,ph,cls="",lab="")=>`<textarea rows="1" class="vt ${cls}" data-o="${o}" data-p="${p}" placeholder="${ph}" aria-label="${esc(lab||ph)}">${esc(vsGet(vsObj(o),p)||"")}</textarea>`;
const vsHead=t=>{ const s=String(t||"").split(/,\s|\.\s|\n/)[0].trim(); return s; };
function vsVals(){ const t=vsToday(), m=VS.m[t.slice(0,7)]||{}, w=VS.w[vsSun(t)]||{}, v=VS.v||{};
  return {"g.f":vsGet(v,"g.f"),"g.y10":vsGet(v,"g.y10"),"g.y5":vsGet(v,"g.y5"),"g.y3":vsGet(v,"g.y3"),y1:v.y1||{},m:{b:(m.b||[])[0],s:(m.s||[])[0]},w,d:v.d||{}}; }
function vsDom(){ const el=$("#vsDom"); if(!el) return; const V=vsVals(), t=vsToday(), spans={d:[t],w:vsSpan(vsSun(t),t),m:vsSpan(t.slice(0,7)+"-01",t)};
  el.innerHTML=[...VS_R].reverse().map(([n,k],i)=>{ const x=V[k], txt=typeof x==="object"&&x?x.b||x.s:x;
    /* 적은 목표를 다 지켰으면 도미노가 기운다(오늘·이번 주·이번 달만) */
    const fall=spans[k]&&["b","s"].some(l=>x[l])&&["b","s"].every(l=>{ if(!x[l]) return true; if(k==="d") return vsKept(l,[t])>0; const mt=vsMeter(x[l],l,spans[k]); return !!mt&&!mt.none&&mt.have>=mt.goal; });
    return `<button type="button" data-row="${k}" class="${i<3?"lt":""} ${fall?"fall":""}" style="--h:${VS_H[i]}px;--c:${VS_C[i]};--w:${1+i*.09}" aria-label="${n} 목표로 가기"><span>${n}</span><b>${esc(vsHead(txt))||"적을 칸"}</b></button>`; }).join(""); }
async function vsRender(){ const box=$("#vision"); if(!VS.ready) box.innerHTML='<div class="card"><p class="hint">불러오는 중…</p></div>';
  try{ await vsLoad(vsToday()); }catch(e){ console.error(e); box.innerHTML='<div class="card"><p class="hint">비전보드를 불러오지 못했습니다. 새로 고침해 주세요.</p></div>'; return; }
  const t=vsToday(), mo=t.slice(0,7), wk=vsSun(t), two=(o,pb,ps,prog)=>["b","s"].map(l=>`<div class="vf"><small><i class="${l}"></i>${LANE[l]}</small>${vsArea(o,l==="b"?pb:ps,"눌러서 적기","",LANE[l]+" 목표")}<div class="vp" data-pg="${prog||""}" data-l="${l}"></div></div>`).join("");
  const row=([n,k])=>`<div class="vr ${k.startsWith("g.")?"one":""}" data-row="${k}"><b>${n}${k==="w"?`<small>${vsMd(wk)}부터</small>`:k==="m"?`<small>${+mo.slice(5)}월</small>`:""}</b>${k.startsWith("g.")?`<div class="vf">${vsArea("v",k,"눌러서 적기","",n+" 목표")}</div>`:k==="y1"?two("v","y1.b","y1.s"):k==="m"?two("m:"+mo,"b.0","s.0","m"):k==="w"?two("w:"+wk,"b","s","w"):two("v","d.b","d.s","d")}</div>`;
  const mid=[0,1,2].map(i=>`<div class="vs-mid">${vsArea("v",`mid.${i}.d`,"언제","sm")}${vsArea("v",`mid.${i}.t`,"목표","bd")}${vsArea("v",`mid.${i}.r`,"이루면 나에게 줄 보상","sm")}</div>`).join("");
  box.innerHTML=`<div class="card"><p class="hint">나는 왜 이 일을 하는가</p>${vsArea("v","why","한 줄로 적기","why")}
    <div class="vs-dom" id="vsDom"></div><p class="hint" style="margin:8px 0 0">도미노를 누르면 아래 그 줄로 갑니다. 적은 목표를 지키면 오늘, 이번 주, 이번 달 도미노가 기웁니다.</p>
    <div class="vs-rows">${VS_R.map(r=>row(r)+(r[1]==="m"?`<div class="vr" data-row="m1"><b>원씽<small>${+mo.slice(5)}월에 딱 하나</small></b>${two("m:"+mo,"one","sone")}</div>`:"")).join("")}</div><p class="hint" style="margin:10px 0 0">'외부유입 30개', '순수익 150만원'처럼 적으면 진행 정도를 자동으로 셉니다.</p></div>
    <div class="card"><h2>${t.slice(0,4)}년 중간 지점</h2><div class="vs-mids">${mid}</div></div>
    <div class="card"><h2>중심잡기</h2><p class="hint">부업에 몰입해도 놓치지 않을 것. 숫자로 재지 않고 월간 복기 때 한 번 돌아봅니다.</p><div class="grid2" style="margin-top:8px"><div class="vf"><small>가족</small>${vsArea("v","care.f","눌러서 적기","","가족")}</div><div class="vf"><small>건강</small>${vsArea("v","care.h","눌러서 적기","","건강")}</div></div></div><div id="vsOld"></div>`;
  vsDom(); vsPg(); vsOld();
  if(VS.go){ const [k,l]=VS.go.split("|"), e=$$(`.vr[data-row="${k}"] textarea`)[l==="s"?1:0]; if(e){ e.focus({preventScroll:true}); e.scrollIntoView({block:"center"}); } } VS.go=""; }
/* 전에 복기 탭 맨 아래에 적어 둔 목표 글은 지우지 않고 여기서 보여 준다 */
function vsOld(){ const el=$("#vsOld"); if(!el) return; const l=[["연간 목표","goal.year"],["이번 달 목표","goal.month"]].filter(([,k])=>String(S[k]||"").trim());
  el.innerHTML=l.length?`<details class="card"><summary>전에 복기 탭에 적어 둔 목표</summary>${l.map(([n,k])=>`<p class="vt-t">${n}</p><div class="vs-pre">${esc(String(S[k]).trim())}</div>`).join("")}</details>`:""; }
function vsPg(){ const t=vsToday(), V=vsVals(), sp={d:[t],w:vsSpan(vsSun(t),t),m:vsSpan(t.slice(0,7)+"-01",t)};
  $$("#vision .vp").forEach(e=>{ const k=e.dataset.pg, l=e.dataset.l; if(!k){ e.innerHTML=""; return; } const x=V[k][l], p=vsProg(x,l,sp[k],k==="d"), act=k==="m"&&((VS.m[t.slice(0,7)]||{})[l]||[])[1];
    e.innerHTML=p+(k==="d"&&x?vsPill(t,l):"")+(act?`<em>매일 할 것: ${esc(act)}</em>`:""); }); }

/* ── 복기 탭 맨 위: 복기하는 날(화면 날짜의 전날)이 목표까지 어디쯤인지 ── */
let vsBarDay="";
async function vsBar(){ const el=$("#vsBar"); if($("#review").hidden) return; const d0=day; if(vsBarDay!==d0&&!el.innerHTML) el.innerHTML='<div class="card"><p class="hint">목표를 불러오는 중…</p></div>';
  try{ await vsLoad(shift(d0,-1)); }catch(e){ console.error(e); el.innerHTML='<div class="card"><p class="hint">목표를 불러오지 못했습니다.</p></div>'; return; }
  if(day!==d0) return; vsBarDay=d0; vsBarDraw(); vsWeekDraw(); }
/* 맨 위 카드 두 장: 왼쪽 블로그 원씽, 오른쪽 소문내기 원씽(2027-01-02 사용자 요청, 이번 주 목표 카드는 뺌). 원씽은 카드에서 바로 적는다. 아래로 내리면 상단 메뉴 밑에 한 줄로 붙어 있다 */
function vsCards(){ const d=shift(day,-1), mo=d.slice(0,7), end=shift(vsMon(mo,1)+"-01",-1), m=VS.m[mo]||{}, n=Math.round((new Date(end+"T00:00:00")-new Date(d+"T00:00:00"))/864e5), days=vsSpan(mo+"-01",d);
  return ["b","s"].map(l=>({l,mo,k:+mo.slice(5),left:n?`${n}일 남음`:"마지막 날",one:String(m[VS_ONE[l]]||"").trim(),goal:String((m[l]||[])[0]||"").trim(),days})); }
/* 이 달 들어 복기하는 날까지 지킨 날과 빠진 날. 소문내기는 직접 누르는 것이라, 복기하는 날을 아직 안 눌렀으면 빠진 날로 세지 않는다 */
const vsKM=(l,days)=>{ const k=vsKept(l,days), d=days[days.length-1], wait=l==="s"&&d&&!((VS.days[d]||{})["goal.ok"]||{}).s?1:0; return `지킨 날 ${k}일 · 빠진 날 ${days.length-k-wait}일`; };
const vsPct=q=>Math.max(0,Math.round(q.have/q.goal*100));
function vsBarDraw(){ const d=shift(day,-1), mo=d.slice(0,7), X=vsX(mo);
  const xd=vsSpan(mo+"-01",d), xs=l=>X.filter(x=>(x.l==="bs"?"s":x.l)===l&&x.g>0).map(x=>{ const h=vsXsum(x.n,xd), p=Math.round(h/x.g*100); return `<div class="vcx"><b>${esc(x.n)}</b><div class="vcb"><i style="width:${Math.min(100,p)}%"></i></div><span>${h} / ${x.g}개 · ${p}%${h>=x.g?" 달성":""}</span></div>`; }).join("");
  const sub=c=>{ const q=vsMeter(c.goal,c.l,c.days); return `<div class="vcl">${q?`<strong>${c.k}월 목표 진행현황 (${q.f(q.have)}/${q.f(q.goal)})</strong>`:c.goal?`<small>${c.k}월 목표</small><strong>${esc(c.goal)}</strong>`:""}${q?`<div class="vcb"><i style="width:${Math.min(100,vsPct(q))}%"></i></div><em>${q.none?"아직 기록 없음":`${vsPct(q)}%${q.have>=q.goal?" 달성":""}`}</em>`:""}${vsDay(c.l,d)?`<em>${vsKM(c.l,c.days)}</em>`:""}${xs(c.l)}</div>`; };
  const dl=l=>{ const a=vsDay(l,d); if(!a) return ""; const q=vsMeter(a,l,[d],true); return `<span class="vdl"><i class="${l}"></i>${LANE[l]} <b>${esc(a)}</b> ${q?`<span>${q.none?"기록 없음":q.f(q.have)}</span>`:""}${vsPill(d,l)}</span>`; }, row=dl("b")+dl("s");
  $("#vsBar").innerHTML=`<div class="vcs">${vsCards().map(c=>`<div class="vc ${c.l}"><div class="vch"><b>${c.k}월 ${LANE[c.l]} 원씽</b><span>${c.left}</span></div>${vsArea("m:"+c.mo,VS_ONE[c.l],"딱 하나만 적기","vcone",`${LANE[c.l]} ${c.k}월 원씽`)}${sub(c)}</div>`).join("")}</div><div class="vday"><span>${vsMd(d)} 하루 목표</span>${row||'<button type="button" class="vgo" data-vgo="d|b">목표 적기</button>'}<button type="button" class="vgo" data-vgo>도미노 전체 보기</button></div>${X.length?`<div class="vday vdx"><span>${vsMd(d)}에 한 것</span>${X.map((x,i)=>{ const n=vsXn(x.n,d), a=esc(`${d}|${x.n}`); return `<span class="vdl">${[...x.l].map(l=>`<i class="${l}"></i>`).join("")}<span>${x.l.length>1?"공통":LANE[x.l]}</span> <b>${esc(x.n)}</b><span class="vstep"><button type="button" data-xn="${a}|-1" aria-label="${esc(x.n)} 하나 빼기"${n?"":" disabled"}>−</button><b aria-live="polite">${n}</b><button type="button" data-xn="${a}|1" aria-label="${esc(x.n)} 하나 더하기">+</button></span><label class="vxg">${+mo.slice(5)}월 목표 <input type="text" inputmode="numeric" data-xg="${mo}|${i}" value="${x.g}">개</label></span>`; }).join("")}</div>`:""}`;
  vsPinDraw(); }
/* 작은 줄에는 퍼센트만(2027-01-02 사용자 요청): 이번 달 목표의 진행. 셀 수 없는 목표면 지킨 날 ÷ 그달 날수 */
const vsPinPct=c=>{ const q=vsMeter(c.goal,c.l,c.days); if(q&&!q.none) return vsPct(q)+"%"; const [y,m]=c.mo.split("-").map(Number); return vsDay(c.l,c.mo+"-01")?Math.round(vsKept(c.l,c.days)/new Date(y,m,0).getDate()*100)+"%":""; };
function vsPinDraw(){ $("#vsPin").innerHTML=vsCards().map(c=>`<button type="button" class="${c.l}" aria-label="${LANE[c.l]} 원씽 카드로 가기"><b>${LANE[c.l]}</b><span><span class="${c.one?"":"no"}"><i>${c.one?esc(c.one):"원씽 없음"}</i>${vsPinPct(c)?` <em>${vsPinPct(c)}</em>`:""}</span></span></button>`).join(""); vsPinUp(); }
function vsPinUp(){ const e=$("#vsPin"), on=!$("#review").hidden&&!!e.innerHTML&&$("#vsBar").getBoundingClientRect().bottom<$("header").offsetHeight; if(e.hidden===on){ e.hidden=!on; document.body.classList.toggle("vspin",on); } }
document.addEventListener("DOMContentLoaded",()=>{ addEventListener("scroll",vsPinUp,{passive:true}); addEventListener("resize",vsPinUp); });   // 화면이 다 열리기 전에는 $ 가 아직 없다

/* 일요일 화면에만: 어제로 끝난 지난주 목표를 이번 주에도 그대로 둘지 */
const VS_CH=["그대로","올림","내림"];
function vsWeekDraw(){ const el=$("#vsWeek"); if(new Date(day+"T00:00:00").getDay()!==0){ el.innerHTML=""; return; }
  const lw=shift(day,-7), L=VS.w[lw]||{}; vsCarryWeek(lw); const W=VS.w[day]||{}, ds=vsSpan(lw,shift(day,-1));
  el.innerHTML=`<div class="card"><h2>지난주 목표, 이번 주에도 그대로?</h2>${["b","s"].map(l=>`<div class="vwk"><div><b><i class="${l}"></i>${LANE[l]}</b> ${esc(L[l]||"")||'<span class="hint">지난주에 적은 목표가 없습니다</span>'}<div class="vp">${vsProg(L[l],l,ds)}</div></div>
    <span class="vpill">${VS_CH.map(c=>`<button type="button" data-wc="${l}|${c}" class="${W[l+"c"]===c?"on":""}" aria-pressed="${W[l+"c"]===c}">${c}</button>`).join("")}</span>${vsArea("w:"+day,l,"이번 주 목표","",LANE[l]+" 이번 주 목표")}</div>`).join("")}${vsArea("w:"+day,"why","바꾼다면 이유 한 줄")}</div>`; }
const vsCarryWeek=lw=>{ if(!VS.w[day]){ const p=VS.w[lw]||{}; VS.w[day]=vsKeep("w:"+day,{b:p.b||"",s:p.s||""}); } };
/* 일요일 화면은 지난주(어제까지)를 복기하므로 이번 주 목표는 따로 읽는다 */

/* ── 이번 달 탭: 날짜별 복기 글 ── 복기는 다음 날 적으므로 X일 복기는 X+1일 기록에 있다 */
const MV={mon:"",rec:{},sel:"",tab:"good"}, MV_B=[["exec","오늘의 실행"],["good","잘한 점"],["bad","아쉬운 점"],["next","내일 해볼 것"],["tip","공유할 꿀팁"]], MV_S=[["exec","오늘의 실행"],["money","광고 숫자"],["good","잘한 점"],["bad","아쉬운 점"],["next","내일 해볼 것"],["learn","배운 점"],["apply","앞으로 적용할 점"]];
const mvTxt=(x,w,k)=>{ const a=MV.rec[x]||{}, r=MV.rec[shift(x,1)]||{}; let t=String(r[w+"."+k]||"").trim(); if(k!=="exec") return t;
  const c=a.carry||{}, ox=r[w+".ox"]||{}, seen=new Set(), l=lines(a[w+".next"]).filter(raw=>{ const s=raw.replace(/^[-•]\s*/,""); if(!s||seen.has(s)) return false; seen.add(s); return true; }).map(raw=>{ const s=raw.replace(/^[-•]\s*/,""), v=c[raw]?"O":ox[s]==="X"?"X":""; return s+(v?` (${v})`:""); });
  return t||l.some(s=>/ \([OX]\)$/.test(s))?[...l,...t.split("\n").filter(s=>s.trim()&&!seen.has(s.trim().replace(/^[-•]\s*/,"")))].join("\n"):""; };
const mvPics=(x,w,k)=>(((MV.rec[shift(x,1)]||{})["rv.pics"]||{})[w+"."+k]||[]);
const mvHasL=(x,w)=>{ const r=MV.rec[shift(x,1)], p=w==="b"?"review.":"sm."; return !!r&&((w==="b"?MV_B:MV_S).some(([k])=>String(r[p+k]||"").trim())||Object.entries(r["rv.pics"]||{}).some(([k,l])=>k.startsWith(p)&&l&&l.length)); };
const mvHas=x=>{ const r=MV.rec[shift(x,1)]; return !!r&&[...MV_B.map(([k])=>"review."+k),...MV_S.map(([k])=>"sm."+k)].some(k=>String(r[k]||"").trim())||!!r&&Object.values(r["rv.pics"]||{}).some(l=>l&&l.length); };
async function mvLoad(mon){ const nx=vsMon(mon,1), a=await sb.from("day_fields").select("day,key,value").gte("day",mon+"-01").lte("day",nx+"-01").in("key",["carry","review.ox","sm.ox","rv.pics","goal.ok","posts",...MV_B.map(([k])=>"review."+k),...MV_S.map(([k])=>"sm."+k)]);
  if(a.error) throw a.error; const b=await sb.from("day_fields").select("day,key,value").in("key",["plan.m","mrev","mrev.card"]).gte("day",mon+"-01").lte("day",nx+"-01"); if(b.error) throw b.error;
  const rec={}; (a.data||[]).forEach(r=>{ (rec[r.day]=rec[r.day]||{})[r.key]=r.value; if(r.key==="posts"||r.key==="goal.ok") (VS.days[r.day]=VS.days[r.day]||{})[r.key]=r.value; });
  [mon,nx].forEach(m=>{ VS.m[m]=vsKeep("m:"+m,((b.data||[]).find(r=>r.key==="plan.m"&&r.day===m+"-01")||{}).value); }); VS.r[mon]=vsKeep("r:"+mon,((b.data||[]).find(r=>r.key==="mrev"&&r.day===mon+"-01")||{}).value);
  rec._card=((b.data||[]).find(r=>r.key==="mrev.card"&&r.day===mon+"-01")||{}).value||{};
  await vsEnsure();
  return rec; }
/* loadMonth 가 달력을 그린 뒤 부른다. x = {days, net, smn 합계} */
async function mvRender(mon0,x){ const box=$("#mvBox"); if(MV.mon!==mon0){ MV.sel=""; box.innerHTML='<div class="card"><p class="hint">복기를 불러오는 중…</p></div>'; $("#mvDay").innerHTML=""; }
  MV.x=x; let rec; try{ VS.net=await vsNet(); rec=await mvLoad(mon0); }catch(e){ console.error(e); box.innerHTML='<div class="card"><p class="hint">복기를 불러오지 못했습니다.</p></div>'; return; }
  if(mon!==mon0) return; const same=MV.mon===mon0&&$("#mvRev"); MV.mon=mon0; MV.rec=rec;
  $$("#cal .d[data-d]").forEach(e=>{ e.classList.toggle("rv",mvHas(e.dataset.d)); e.setAttribute("role","button"); e.tabIndex=0; e.onclick=()=>mvDay(e.dataset.d); e.onkeydown=k=>{ if(k.key==="Enter"||k.key===" "){ k.preventDefault(); mvDay(e.dataset.d); } }; });
  if(MV.sel) mvDay(MV.sel,true);
  if(same&&$("#mvRev").contains(document.activeElement)){ mvAll(); mvFigs(true); return; }   // 월간 복기를 적는 중이면 그 칸은 다시 그리지 않는다
  box.innerHTML=`<div class="card"><div class="hd"><h2>한 달 모아보기</h2><div class="acts"><span class="vpill" id="mvTab">${[["good","잘한 점"],["bad","아쉬운 점"],["tip","배운 점"]].map(([k,t])=>`<button type="button" data-mt="${k}">${t}</button>`).join("")}</span></div></div><div id="mvAll"></div></div><div id="mvRev"></div>`; MV.shots=null; mvAll(); mvRev(); }
function mvDay(x,keep){ if(MV.sel===x&&!keep){ MV.sel=""; $("#mvDay").innerHTML=""; $$("#cal .d").forEach(e=>e.classList.remove("sel")); return; }
  MV.sel=x; $$("#cal .d").forEach(e=>e.classList.toggle("sel",e.dataset.d===x));
  const q=(MV.x.days||[]).find(a=>a.iso===x)||{}, part=(w,l)=>l.map(([k,t])=>{ const v=mvTxt(x,w,k), p=mvPics(x,w,k); return v||p.length?`<p class="vt-t">${t}</p>${v?`<div class="vs-pre">${esc(v)}</div>`:""}${p.map(i=>`<img class="mvimg" data-pic="${esc(i.p)}" alt="복기 사진" width="${Math.min(360,i.w)}">`).join("")}`:""; }).join("");
  const b=part("review",MV_B), s=part("sm",MV_S), m=((MV.rec[x]||{})["goal.ok"]||{}), ok=["b","s"].filter(l=>m[l]).map(l=>`${LANE[l]} 목표 ${m[l]==="O"?"지킴":"못 지킴"}`).join(" · ");
  $("#mvDay").innerHTML=`<div class="mvday"><div class="hd"><h3>${vsMd(x)}${q.net!=null?` · 순수익 ${q.net<0?"−":"+"}${vsNum(Math.abs(q.net))}원`:""} · 글 ${q.posts||0}개 · 부업 ${q.side||0}시간</h3><div class="acts"><button type="button" class="btn" id="mvPlan">이날 계획 보기</button><button type="button" class="btn" id="mvEdit">이날 복기 고치기</button></div></div>${ok?`<p class="hint">${ok}</p>`:""}
    ${b||s?`<div class="${b&&s?"mv2":""}">${b?`<div>${s?'<p class="mvl b">블로그</p>':""}${b}</div>`:""}${s?`<div><p class="mvl s">소문내기</p>${s}</div>`:""}</div>`:'<p class="hint">이날은 적은 복기가 없습니다.</p>'}</div>`;
  $("#mvEdit").onclick=()=>{ day=shift(x,1); view("review"); loadAll(); window.scrollTo(0,0); }; $("#mvPlan").onclick=()=>{ day=x; view("plan"); loadAll(); window.scrollTo(0,0); };
  $$("#mvDay .mvimg").forEach(i=>rvpGet(i.dataset.pic).then(()=>{ i.src=rvpU[i.dataset.pic]; i.onclick=()=>window.open(i.src,"_blank"); },()=>i.remove()));
  if(!keep) $("#mvDay").scrollIntoView({block:"nearest",behavior:"smooth"}); }
function mvAll(){ const k=MV.tab; $$("#mvTab button").forEach(b=>{ b.classList.toggle("on",b.dataset.mt===k); b.setAttribute("aria-pressed",b.dataset.mt===k); });
  const li=f=>(MV.x.days||[]).map(d=>{ const v=f(d.iso); return v?`<div class="mvr"><b>${+MV.mon.slice(5)}/${d.d}</b><div class="vs-pre">${esc(v)}</div></div>`:""; }).join("");
  const b=li(x=>mvTxt(x,"review",k)), s=li(x=>k==="tip"?[mvTxt(x,"sm","learn"),mvTxt(x,"sm","apply")].filter(Boolean).join("\n"):mvTxt(x,"sm",k));
  $("#mvAll").innerHTML=b||s?`<div class="${b&&s?"mv2":""}">${b?`<div data-lane="b"><p class="mvl b">블로그</p>${b}</div>`:""}${s?`<div data-lane="s"><p class="mvl s">소문내기</p>${s}</div>`:""}</div>`:'<p class="hint">이 달에 적은 글이 없습니다.</p>'; }

/* ── 월간 복기 ── 숫자는 자동, 해석과 글만 직접 */
const MV_L={b:[["b","실력"],["g","기버마인드"],["v","영향력"]],s:[["s","실력"],["sg","기버마인드"],["sv","영향력"]]};   // 카드마다 같은 세 칸. 글자는 plan.m 의 그 이름 칸(소문내기는 s·sg·sv)
/* 블로그 숫자 — 소문내기 몫은 뺀다(2027-01-02 사용자 지시: 월간 복기는 둘을 완전히 나눈다) */
function mvNums(){ const D0=MV.x.days||[], n=D0.filter(d=>d.net!=null).map(d=>({...d,b:d.net-(d.smn||0)})), sum=(l,f)=>l.reduce((a,d)=>a+(f(d)||0),0), sg=v=>(v<0?"−":"+")+vsNum(Math.abs(v))+"원", out=[], t=vsToday(), prev=vsMon(MV.mon,-1);
  if(n.length){ const tot=sum(n,d=>d.b), hi=n.reduce((a,d)=>d.b>a.b?d:a), lo=n.reduce((a,d)=>d.b<a.b?d:a); let pv=0, pn=0;
    vsSpan(prev+"-01",shift(MV.mon+"-01",-1)).forEach(d=>{ const q=VS.net&&VS.net(d); if(q){ pv+=q.b; pn++; } });
    out.push(["b","블로그 순수익",sg(tot),pn?`${+prev.slice(5)}월 ${sg(pv)}`:""],["hi","가장 좋은 날",`${hi.d}일 ${sg(hi.b)}`,""],["lo","가장 나쁜 날",`${lo.d}일 ${sg(lo.b)}`,""]); }
  const fp=D0.find(d=>d.posts||d.side), from=fp&&fp.d>1?`${fp.d}일부터 기록`:""; out.push(["posts","쓴 글",sum(D0,d=>d.posts)+"개",from],["side","부업 시간",sum(D0,d=>d.side)+"시간",from],["rev","복기 쓴 날",D0.filter(d=>mvHasL(d.iso,"b")).length+"일",""]);
  const g=vsDay("b",MV.mon+"-01"); if(g){ const ds=D0.map(d=>d.iso).filter(d=>d<t&&(vsPosts(d)||((MV.rec[d]||{})["goal.ok"]||{}).b)); const m=vsMeter(g,"b",[],true); if(m||ds.length) out.push(["day","하루 목표 지킨 날",vsKept("b",ds)+"일",`하루 목표 ${g} 기준`]); } return out; }
const mvPlanTxt=a=>[a&&a[0],a&&a[1]].filter(x=>String(x||"").trim()).join(" ← ");
function mvPill(id,opts,cur){ return `<span class="vpill">${opts.map(c=>`<button type="button" data-mr="${id}|${c}" class="${cur===c?"on":""}" aria-pressed="${cur===c}">${c}</button>`).join("")}</span>`; }
/* 월간 복기 그림 네 장: 블로그(일별·월별) + 소문내기(일별·월별). 서로 섞지 않는다. 블로그는 2026년 3월부터 보고 있는 달까지 */
const MV_C=[["광고 랜딩 – 광고비","#2a78d6"],["푸쉬 수익","#1baf7a"],["오가닉","#eda100"]], MV_CS=[["텐핑 매출","#223168"],["광고비","#b4bcc9"]], MV_S0="2027-01", MV_S1="2026-12";   // 소문내기 월간 복기는 2027년 1월부터(사용자 지시). 시작한 달인 12월은 숫자 한 줄, 잘한 것·부족한 것·느낀 점, 1월 계획만(그래프와 목표 점검은 없음)
async function mvShots(mo){ const src=await netSrc(), flow=(await getSnap("net_flow"))||{}; await fontReady(); const t=vsToday(), end=shift(vsMon(mo,1)+"-01",-1), sg=n=>(n<0?"–":"+")+vsNum(Math.abs(n))+"원", sum=(l,f)=>l.reduce((a,q)=>a+f(q),0);
  const one=d=>{ const q=dayNet(d,src), f=flow[d]; if(!q&&!f) return null; const n=q?q.net-(q.smn||0):f[0]+f[1]+f[2], a=f?f[0]:0, p=f?f[1]:0; return {net:n,v:[a,p,n-a-p],d}; };
  const sm=d=>{ if(d>=t) return null; const r=smRev(src.smv,d), c=smCost(src.smv,d); return r==null&&!c?null:{net:(r||0)-c,v:[r||0,-c],d,miss:c>0&&r==null}; };
  const md=vsSpan(mo+"-01",end), months=(a,f)=>{ const l=[]; for(let m=a;m<=mo;m=vsMon(m,1)){ const q=vsSpan(m+"-01",shift(vsMon(m,1)+"-01",-1)).map(f).filter(Boolean); l.push({m,q:q.length?{net:sum(q,x=>x.net),v:q[0].v.map((_,i)=>sum(q,x=>x.v[i])),n:q.length}:null}); } return l; };
  const lab=m=>m.endsWith("-01")?`${m.slice(2,4)}.1월`:`${+m.slice(5)}월`, k=+mo.slice(5), yr=`${mo.slice(0,4)}년 `, pm=l=>`흑자 ${l.filter(q=>q.net>0).length}일 · 적자 ${l.filter(q=>q.net<0).length}일`, hi=l=>{ const h=l.reduce((a,q)=>q.net>a.net?q:a); return ` · 최고 ${+h.d.slice(8)}일 ${sg(h.net)}`; };
  const out={mon:mo,b:[],s:[],miss:0,card:{},cardNo:{}}, nk=+vsMon(mo,1).slice(5);
  await Promise.all(["b","s"].map(async w=>{ const q=((MV.rec||{})._card||{})[w]; if(!q) return; try{ const m=await createImageBitmap(await rvpGet(q.p)), c=rvpCv(m,1080,Math.round(1080*m.height/m.width)); c._name=`${mo}_${LANE[w]}_${nk}월목표`; out.card[w]=c; }catch(e){ console.warn(e); out.cardNo[w]=true; } }));
  const big=(w,won,sub)=>{ const c=cardMonth({smn:w==="s",title:`${k}월 ${LANE[w]} 순수익`,won,sub}); c._name=`${mo}_${LANE[w]}_순수익금액`; return c; };   // 글 맨 위 = 월부닷컴 대표 사진
  const cb=md.map(one), lb=cb.filter(Boolean); if(!lb.length) return out; const tot=sum(lb,q=>q.net);
  const A=cardFlow({title:`${k}월 블로그 순수익`,date:`${yr}${k}월`,label:`${k}월 블로그 순수익`,net:tot,sub:"애드센스 + 애드포스트 – 광고비",sub2:pm(lb)+hi(lb),parts:MV_C,cols:cb,x:md.map(d=>+d.slice(8)+"일"),daily:true}); A._name=`${mo}_블로그_일별순수익`;
  const first=Object.keys(flow).sort()[0], L=months(first&&first.slice(0,7)<mo?first.slice(0,7):mo,one), all=sum(L,x=>x.q?x.q.net:0), M0=L[0].m, top=L.filter(x=>x.q).reduce((a,x)=>x.q.net>a.q.net?x:a,L.find(x=>x.q));
  const B=cardFlow({title:"월별 블로그 순수익",date:`${M0.slice(0,4)}년 ${+M0.slice(5)}월 ~ ${mo.slice(0,4)}년 ${k}월`,label:`${+M0.slice(5)}월부터 누적 순수익`,net:all,sub:`${L.length}개월 · 월 평균 ${sg(all/L.length)}`,sub2:`최고 ${lab(top.m)} ${sg(top.q.net)}`,parts:MV_C,cols:L.map(x=>x.q),x:L.map(x=>lab(x.m)),goal:1000000,goalText:"월 100만원"}); B._name=`${mo}_블로그_월별순수익`; out.b=[big("b",tot,"애드센스 + 애드포스트 – 광고비"),A,B];
  if(mo<MV_S1) return out;
  const cs=md.map(sm), ls=cs.filter(Boolean); if(!ls.length) return out; out.miss=ls.filter(q=>q.miss).length; const un=out.miss?` · 매출 미입력 ${out.miss}일`:"", sn=sum(ls,q=>q.net); out.s=[big("s",sn,`텐핑 매출 ${vsNum(sum(ls,q=>q.v[0]))}원 · 광고비 ${vsNum(-sum(ls,q=>q.v[1]))}원`)]; if(mo<MV_S0) return out;
  const C=cardFlow({smn:true,title:`${k}월 소문내기 순수익`,date:`${yr}${k}월`,label:`${k}월 소문내기 순수익`,net:sn,sub:`텐핑 매출 ${vsNum(sum(ls,q=>q.v[0]))}원 · 광고비 ${vsNum(-sum(ls,q=>q.v[1]))}원`,sub2:pm(ls)+hi(ls)+un,parts:MV_CS,cols:cs,x:md.map(d=>+d.slice(8)+"일"),daily:true}); C._name=`${mo}_소문내기_일별순수익`;
  const s0=[...Object.keys((src.smv||{}).days||{}),...Object.keys(SMI)].sort()[0].slice(0,7), N=months(s0<mo?s0:mo,sm), al=sum(N,x=>x.q?x.q.net:0);
  const E=cardFlow({smn:true,title:"월별 소문내기 순수익",date:`${s0.slice(0,4)}년 ${+s0.slice(5)}월 ~ ${mo.slice(0,4)}년 ${k}월`,label:`${s0.slice(0,4)}년 ${+s0.slice(5)}월부터 누적`,net:al,sub:`텐핑 매출 ${vsNum(sum(N,x=>x.q?x.q.v[0]:0))}원 · 광고비 ${vsNum(-sum(N,x=>x.q?x.q.v[1]:0))}원`,sub2:N[0].q&&N[0].q.n<10?`${lab(s0)}은 ${N[0].q.n}일치`:"",parts:MV_CS,cols:N.map(x=>x.q),x:N.map(x=>lab(x.m))}); E._name=`${mo}_소문내기_월별순수익`; out.s.push(C,E); return out; }
async function mvFigs(force){ const mo=MV.mon, put=()=>["b","s"].forEach(w=>{ const h=$("#mvFig_"+w); if(!h) return; const l=[...MV.shots[w],MV.shots.card[w]].filter(Boolean); if(!l.length){ h.innerHTML='<p class="hint">이 달 순수익 자료가 아직 없습니다.</p>'; return; } h.innerHTML=""; l.forEach(c=>{ const d=document.createElement("div"); h.append(d); netFig(d,c,[["그림",c]],c._name.replace(/_/g," ")); }); });
  if(!force&&MV.shots&&MV.shots.mon===mo){ put(); return; } MV.shots=null;
  try{ const s=await mvShots(mo); if(MV.mon!==mo) return; MV.shots=s; put(); }catch(e){ console.error(e); ["b","s"].forEach(w=>{ const h=$("#mvFig_"+w); if(h) h.innerHTML='<p class="hint">순수익 그림을 그리지 못했습니다. 새로고침해 주세요.</p>'; }); } }
const mvDaysS=m=>vsSpan(m+"-01",shift(vsMon(m,1)+"-01",-1)).filter(d=>d<vsToday()&&(smRev(SNAP.smn||{},d)!=null||smCost(SNAP.smn||{},d))).length;
/* 소문내기 월간 숫자(자동) */
function mvNumsS(){ const sh=vsToday(), v=SNAP.smn||{}, mo=MV.mon, sg=n=>(n<0?"−":"+")+vsNum(Math.abs(n))+"원", get=m=>vsSpan(m+"-01",shift(vsMon(m,1)+"-01",-1)).filter(d=>d<sh).map(d=>({d,r:smRev(v,d),c:smCost(v,d)})).filter(x=>x.r!=null||x.c).map(x=>({...x,n:(x.r||0)-x.c})), l=get(mo), pv=get(vsMon(mo,-1)), S=(a,k)=>a.reduce((t,x)=>t+(x[k]||0),0); if(!l.length) return [];
  const r=S(l,"r"), c=S(l,"c"), miss=l.filter(x=>x.c&&x.r==null).length, hi=l.reduce((a,x)=>x.n>a.n?x:a), lo=l.reduce((a,x)=>x.n<a.n?x:a), P=(v.perf||[]).filter(p=>p[0].startsWith(mo)&&p[0]<sh), ck=P.reduce((a,p)=>a+(p[8]||0),0), G={};
  P.forEach(p=>{ (G[p[1]]=G[p[1]]||{r:0,c:0}).c+=p[3]||0; }); l.forEach(x=>Object.entries((SMI[x.d]||{}).rev||{}).forEach(([m,n])=>{ if(typeof n==="number") (G[m]=G[m]||{r:0,c:0}).r+=n; }));
  const g=vsDay("s",MV.mon+"-01"), ds=g?(MV.x.days||[]).map(d=>d.iso).filter(d=>d<sh&&((MV.rec[d]||{})["goal.ok"]||{}).s):[];   // 소문내기 하루 목표는 직접 누른 지킴·못 지킴만 센다
  const best=Object.entries(G).map(([m,x])=>[m,x.r-x.c]).sort((a,b)=>b[1]-a[1]);
  return [["net","소문내기 순수익",sg(r-c),pv.length?`${+vsMon(mo,-1).slice(5)}월 ${sg(S(pv,"n"))}, ${pv.length}일치`:""],["rev","텐핑 매출",vsNum(r)+"원",miss?`미입력 ${miss}일`:""],["cost","광고비",vsNum(c)+"원",[c&&r?`광고비 대비 매출 ${Math.round(r/c*100)}%`:"",ck?`클릭 ${vsNum(ck)}번, 클릭당 ${vsNum(c/ck)}원`:""].filter(Boolean).join(" · ")],["hi","가장 좋은 날",`${+hi.d.slice(8)}일 ${sg(hi.n)}`,""],["lo","가장 나쁜 날",`${+lo.d.slice(8)}일 ${sg(lo.n)}`,""],...(best.length?[["mer",best.length>1?"가장 잘된 머천트":"머천트",best[0][0],sg(best[0][1])]]:[]),["rv","복기 쓴 날",(MV.x.days||[]).filter(d=>mvHasL(d.iso,"s")).length+"일",""],...(ds.length?[["day","하루 목표 지킨 날",vsKept("s",ds)+"일",`하루 목표 ${g} 기준`]]:[])]; }
/* 월부닷컴에 올리는 순서: 게시판 → 제목 → 본문(2027-01-02). 게시판은 매일 복기와 같은 곳 */
const mvTitle=w=>`[월부이브] ${LANE[w]} ${+MV.mon.slice(5)}월 복기 ${+vsMon(MV.mon,1).slice(5)}월 계획`, mvMsgId=w=>w==="s"?"#mvMsgS":"#mvMsg";
const mvBoard=w=>{ const u=WEOLBU[w==="s"?1:0][1]; return useProf()?"recordopen://open?p="+encodeURIComponent(WEOLBU_PROF)+"&u="+encodeURIComponent(u):u; };
function mvRev(){ const mo=MV.mon, nx=vsMon(mo,1), o="r:"+mo, no="m:"+nx, r=vsObj(o), P=VS.m[mo]||{}, k=+mo.slice(5), nk=+nx.slice(5), ds=(MV.x.days||[]).map(d=>d.iso).filter(d=>d<=vsToday()), sp=mo>=MV_S1, full=mo>=MV_S0;
  const plan=L=>L.filter(([l])=>mvPlanTxt(P[l])).map(([l,n])=>[l,n,mvPlanTxt(P[l]),l==="b"||l==="s"?vsProg((P[l]||[])[0],l,ds):""]), rows=l=>l.length?l.map(([l,n,t,p])=>`<div class="mvc"><div><b>${n}</b> ${esc(t)}<div class="vp">${p}</div></div>${mvPill("ok."+l,["O","△","X"],vsGet(r,"ok."+l))}</div>`).join(""):`<p class="hint">${k}월 목표로 적어 둔 것이 없습니다.</p>`;
  const nums=(l,pre)=>l.map(([id,n,v,s])=>`<div class="mvn"><span>${n}${s?`<small>${esc(s)}</small>`:""}</span><b>${esc(v)}</b>${vsArea(o,pre+id,"→ 해석 한 줄","",n+" 해석")}</div>`).join(""), next=L=>L.map(([l,n])=>`<div class="mva"><b>${n}</b>${vsArea(no,l+".0","결과: 무엇이 되어 있을까")}<span aria-hidden="true">←</span>${vsArea(no,l+".1","행동: 매일 할 것")}</div>`).join("");
  const head=(t,w,id)=>`<div class="hd"><h2>${t}</h2><div class="acts"><a class="btn" data-mopen="${w}" ${useProf()?"":'target="_blank"'} rel="noopener" href="${esc(mvBoard(w))}">게시판 열기</a><button type="button" class="btn" data-mtitle="${w}">제목 복사</button><button type="button" class="btn pri" data-mcopy="${w}">본문 복사</button></div></div><div class="rvtt"><span>${esc(mvTitle(w))}</span></div><p class="hint" id="${id}" aria-live="polite"></p><div class="mvfigs" id="mvFig_${w}"><p class="hint">순수익 그림을 그리는 중…</p></div>`, LB=MV_L.b, LS=MV_L.s;
  const y1=(l,p)=>{ const g=vsGet(VS.v,"y1."+l), c=vsGet(r,p); return `<div class="mvc" style="border:0"><div>${g?`<div><b>${LANE[l]}</b> ${esc(g)}</div>`:'<span class="hint">아직 적은 1년 목표가 없습니다.</span>'}</div>${mvPill(p,VS_CH,c)}</div>${!g||c&&c!=="그대로"?`<div class="vf"><small><i class="${l}"></i>${LANE[l]} 1년 목표 ${g?"고치기":"적기"}</small>${vsArea("v","y1."+l,"눌러서 적기")}</div>`:""}`; };
  const one=mvNumsS()[0], onx=p=>String(P[p]||"").trim()?[[p,"원씽",P[p],""]]:[], onp=p=>`<div class="mva"><b>원씽</b>${vsArea(no,p,"이것 하나는 반드시","full",(p==="one"?"블로그 ":"소문내기 ")+nk+"월 원씽")}</div>`;
  const own=(a,b,c)=>`<div class="grid2"><div><h3>${a}잘한 것</h3>${vsArea(o,"sm.good","잘한 것 → 다음 달에도 하려면","tall")}</div><div><h3>${b}부족한 것</h3>${vsArea(o,"sm.bad","부족한 것 → 어떻게 바꿀지","tall")}</div></div><h3>${c}느낀 점</h3>${vsArea(o,"sm.feel","이번 달을 돌아보며","tall")}`;
  $("#mvRev").innerHTML=`<div class="card">${head(`${k}월 월간 복기${sp?" · 블로그":""}`,"b","mvMsg")}
    <h3>1. 숫자</h3>${nums(mvNums(),"n.")}
    <h3>2. 이번 달 목표, 지켰나</h3>${rows([...onx("one"),...plan(LB)])}
    <div class="grid2"><div><h3>3. 잘한 것</h3>${vsArea(o,"good","잘한 것 → 다음 달에도 하려면","tall")}</div><div><h3>4. 부족한 것</h3>${vsArea(o,"bad","부족한 것 → 어떻게 바꿀지","tall")}</div></div>
    <h3>5. 느낀 점</h3>${vsArea(o,"feel","이번 달을 돌아보며","tall")}<h3>중심잡기</h3><p class="hint">${["care.f","care.h"].map(p=>vsGet(VS.v,p)).filter(Boolean).map(esc).join(" · ")||"가족과 건강을 한 번 돌아봅니다"}</p>${vsArea(o,"care","가족과 건강은 어땠나")}
    <h3>6. 1년 목표, 조정할까</h3>${y1("b","y1")}
    <h3>7. ${nk}월 계획</h3><p class="hint">여기에 적으면 ${nk}월 도미노와 복기 탭에 나옵니다.</p>${onp("one")}${next(LB)}</div>${sp&&!full?`
    <div class="card">${head(`${k}월 월간 복기 · 소문내기`,"s","mvMsgS")}${one?nums([["s",one[1],one[2],`${mvDaysS(mo)}일 기록`]],"n."):""}${own("","","")}<h3>${nk}월 계획</h3>${onp("sone")}${next(LS)}</div>`:""}${full?`
    <div class="card">${head(`${k}월 월간 복기 · 소문내기`,"s","mvMsgS")}
    <h3>1. 숫자</h3>${nums(mvNumsS(),"sm.n.")||'<p class="hint">이 달 소문내기 기록이 아직 없습니다.</p>'}
    <h3>2. 이번 달 목표, 지켰나</h3>${rows([...onx("sone"),...plan(LS)])}
    ${own("3. ","4. ","5. ")}
    <h3>6. 1년 목표, 조정할까</h3>${y1("s","sm.y1")}
    <h3>7. ${nk}월 계획</h3>${onp("sone")}${next(LS)}</div>`:""}`;
  $$("#mvRev [data-mcopy]").forEach(b=>b.onclick=()=>mvCopy(b.dataset.mcopy));
  $$("#mvRev [data-mtitle]").forEach(b=>b.onclick=async()=>{ const w=b.dataset.mtitle; try{ await navigator.clipboard.writeText(mvTitle(w)); say(mvMsgId(w),"제목을 복사했습니다.",4000); }catch(e){ say(mvMsgId(w),"복사하지 못했습니다. 제목을 직접 골라 복사해 주세요."); } });
  mvFigs(); }
/* 금액 그림(대표 사진)·일별·월별 그림과 글을 한 번에, 목표 카드는 다음 달 계획 자리에. 블로그와 소문내기는 따로 */
const cvLost=c=>{ const x=c.getContext("2d"); return !!(x.isContextLost&&x.isContextLost()); };   // 메모리가 모자라면 브라우저가 그림 내용을 비운다 → 검은 사진이 복사되지 않게 다시 그린다
async function mvCopy(w){ if(MV.shots&&[...MV.shots.b,...MV.shots.s,...Object.values(MV.shots.card)].some(cvLost)) await mvFigs(true);
  const mo=MV.mon, r=VS.r[mo]||{}, P=VS.m[mo]||{}, N=VS.m[vsMon(mo,1)]||{}, k=+mo.slice(5), nk=+vsMon(mo,1).slice(5), T=s=>String(s||"").trim(), S=w==="s", sm=r.sm||{};
  const nums=(l,pre)=>l.map(([id,n,v,s])=>`${n} ${v}${s?` (${s})`:""}${T(vsGet(r,pre+id))?`\n→ ${T(vsGet(r,pre+id)).replace(/^→\s*/,"")}`:""}`).join("\n");
  const pl=(X,ok)=>[...(T(X[VS_ONE[w]])?[`원씽: ${T(X[VS_ONE[w]])}${ok&&vsGet(r,"ok."+VS_ONE[w])?` (${r.ok[VS_ONE[w]]})`:""}`]:[]),...MV_L[w].filter(([l])=>mvPlanTxt(X[l])).map(([l,n])=>`${n}: ${mvPlanTxt(X[l])}${ok&&vsGet(r,"ok."+l)?` (${r.ok[l]})`:""}`)].join("\n");
  const yg=T(vsGet(VS.v,"y1."+w)), yc=S?sm.y1:r.y1, y=yc&&yg?`${yg}\n→ ${yc}`:"";
  const parts=S?[[`${k}월 소문내기 숫자`,mo<MV_S0?nums(mvNumsS().slice(0,1).map(x=>["s",x[1],x[2],`${mvDaysS(mo)}일 기록`]),"n."):nums(mvNumsS(),"sm.n.")],[`${k}월 목표 점검`,pl(P,true)],["잘한 것",T(sm.good)],["부족한 것",T(sm.bad)],["느낀 점",T(sm.feel)],["1년 목표",y],[`${nk}월 계획`,pl(N)]]
    :[[`${k}월 블로그 숫자`,nums(mvNums(),"n.")],[`${k}월 목표 점검`,pl(P,true)],["잘한 것",T(r.good)],["부족한 것",T(r.bad)],["느낀 점",T(r.feel)],["가족과 건강",T(r.care)],["1년 목표",y],[`${nk}월 계획`,pl(N)]];
  const ready=MV.shots&&MV.shots.mon===mo, pics=ready?MV.shots[w]:[], card=ready&&MV.shots.card[w], rp={pic:[],left:false};
  if(card&&!MOBILE){ const q=parts[parts.length-1]; rp.pic.push({u:card.toDataURL("image/jpeg",.92),w:630}); q[1]=RVM+"0"+(q[1]?"\n"+q[1]:""); }   // 목표 카드는 다음 달 계획 제목 바로 아래
  const note=[!pics.length?"순수익 그림은 아직 준비되지 않아 뺐습니다.":S&&MV.shots.miss?`텐핑 매출을 안 적은 날이 ${MV.shots.miss}일 있어 순수익이 실제보다 낮습니다.`:"",ready&&MV.shots.cardNo[w]?`${nk}월 목표 그림은 불러오지 못해 뺐습니다.`:""].filter(Boolean).join(" ");
  copyRich(parts.filter(([,v])=>v),mvMsgId(w),pics.map(c=>c.toDataURL("image/jpeg",.92)),note,rp); }

/* ── 누르고 적는 일은 여기서 한꺼번에 받는다 ── */
let vsT; document.addEventListener("input",e=>{ const t=e.target.closest&&e.target.closest("textarea[data-o]"); if(!t) return; vsSet(t.dataset.o,t.dataset.p,t.value);
  clearTimeout(vsT); vsT=setTimeout(()=>{ if(t.closest("#vision")){ vsDom(); vsPg(); } if(t.closest("#vsBar")) vsPinDraw(); },250); });
document.addEventListener("change",e=>{ const t=e.target; if(!t.dataset||!t.dataset.xg) return; const [mo,i]=t.dataset.xg.split("|"), g=Number(t.value.replace(/[,\s개]/g,"")); if(t.value.trim()!==""&&Number.isInteger(g)&&g>=0) vsXgoal(mo,+i,g); vsBarDraw(); });
document.addEventListener("click",e=>{ const q=s=>e.target.closest&&e.target.closest(s); let b;
  if(b=q("#vsDom [data-row]")){ const r=$(`.vr[data-row="${b.dataset.row}"]`); $$(".vr,#vsDom button").forEach(x=>x.classList.toggle("on",x.dataset.row===b.dataset.row)); r.scrollIntoView({block:"center",behavior:"smooth"}); }
  else if(b=q("[data-ok]")){ const [d,l,v]=b.dataset.ok.split("|"); vsOk(d,l,v); if(q("#vision")){ vsDom(); vsPg(); } else vsBarDraw(); }
  else if(b=q("[data-xn]")){ const k=b.dataset.xn, [d,n,v]=k.split("|"); vsXadd(d,n,+v); vsBarDraw(); const e=$$("#vsBar [data-xn]").find(x=>x.dataset.xn===k); if(e) e.focus({preventScroll:true}); }
  else if(q("#vsPin")) window.scrollTo({top:0,behavior:"smooth"});
  else if(b=q("[data-vgo]")){ const to=b.dataset.vgo; window.scrollTo(0,0); VS.go=to; view("goal"); }
  else if(b=q("[data-wc]")){ const [l,c]=b.dataset.wc.split("|"), o="w:"+day, L=VS.w[shift(day,-7)]||{}; vsSet(o,l+"c",c,0); if(c==="그대로") vsSet(o,l,L[l]||"",0); vsWeekDraw(); if(c!=="그대로"){ const t=$(`#vsWeek textarea[data-p="${l}"]`); t.focus(); t.setSelectionRange(t.value.length,t.value.length); } }
  else if(b=q("[data-mt]")){ MV.tab=b.dataset.mt; mvAll(); }
  else if(b=q("[data-mr]")){ const [p,c]=b.dataset.mr.split("|"), o="r:"+MV.mon; vsSet(o,p,vsGet(vsObj(o),p)===c?"":c,0); const y=window.scrollY; mvRev(); window.scrollTo(0,y); } });
