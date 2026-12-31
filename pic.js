/* 그림 고치기: 썸네일(1:1), 워프 썸네일(1400x800), 버튼(폭 1080)을 글자만 넣어 그린다.
   틀은 모두 여기서 canvas 로 직접 그린다. 사진은 이 화면 안에서만 쓰고 어디에도 올리지 않는다.
   PicMaker.open({title, file, words:{l1,l2,cta,kw}, saved, fav, onPick(칸, 기록), onFav(목록)})
   into 를 주면 덮는 창 대신 그 자리에 탭처럼 붙고, kinds 로 보여 줄 종류를 고른다 */
const PicMaker=(()=>{
"use strict";
/* ── 글꼴과 색 ── */
const FONTS=[
  {id:"기본",css:'"Noto Sans KR","Malgun Gothic",sans-serif',g:"Noto+Sans+KR:wght@500;700;900",ws:[500,700,900]},
  {id:"프리텐다드",css:'"Pretendard Variable",Pretendard,"Malgun Gothic",sans-serif',ws:[500,700,900]},
  {id:"검은고딕",css:'"Black Han Sans","Malgun Gothic",sans-serif',g:"Black+Han+Sans",one:1,ws:[400]},
  {id:"도현",css:'"Do Hyeon","Malgun Gothic",sans-serif',g:"Do+Hyeon",one:1,ws:[400]},
  {id:"주아",css:'"Jua","Malgun Gothic",sans-serif',g:"Jua",one:1,ws:[400]},
  {id:"굵은 명조",css:'"Noto Serif KR",Batang,serif',g:"Noto+Serif+KR:wght@700;900",ws:[700,900]}];
/* m 첫째 색, s 둘째 색, k 어두운 색, y 어두운 바탕 위 글자, l 연한 바탕. 어느 틀에 넣어도 읽히게 m·s·k 는 진하게, y·l 은 밝게 둔다 */
const PALS=[
  {id:"원래 색"},
  {id:"빨강 파랑",m:"#D9101A",s:"#1B2FD6",k:"#111111",y:"#FFF200",l:"#FFF0F0"},
  {id:"초록 남색",m:"#0B7A3C",s:"#12307A",k:"#0D2B1C",y:"#FFEE58",l:"#E7F6EC"},
  {id:"분홍 보라",m:"#C81E63",s:"#5A35D6",k:"#24124F",y:"#FFE35C",l:"#F7EEFF"},
  {id:"주황 남색",m:"#C94400",s:"#12307A",k:"#1B2233",y:"#FFE04A",l:"#FFF1E2"},
  {id:"하늘 남색",m:"#0A66C2",s:"#0B2A6F",k:"#0B1B3A",y:"#FFF27A",l:"#E6F4FF"},
  {id:"검정 빨강",m:"#C2141C",s:"#222222",k:"#111111",y:"#FFD500",l:"#FFF6D1"}];

/* ── 그리는 도구. E = 지금 그리는 그림 {x,W,H,w 글자,z 크기,f 글꼴,pal 색,ph 사진} ── */
let E;
const c=(orig,role)=>E.pal.m?E.pal[role]:orig;
const has=k=>!!E.w[k];
const light=h=>{ const n=parseInt(h.slice(1).replace(/^(.)(.)(.)$/,"$1$1$2$2$3$3"),16); return (n>>16)*.299+(n>>8&255)*.587+(n&255)*.114>150; };
const edge=fill=>light(fill)?"#111111":"#FFFFFF";
const setFont=(size,w)=>{ E.x.font=`${E.f.one?400:w||900} ${size}px ${E.f.css}`; };
function rr(X,Y,W,H,r,col){ const x=E.x; x.beginPath(); x.roundRect(X,Y,W,H,r); if(col){ x.fillStyle=col; x.fill(); } }
const rect=(X,Y,W,H,col)=>{ E.x.fillStyle=col; E.x.fillRect(X,Y,W,H); };
const pill=(cx,cy,w,h,col,r)=>rr(cx-w/2,cy-h/2,w,h,r??h/2,col);
/* 바탕: 사진이 있으면 사진을 채우고 그 위에 틀의 바탕색을 옅게 덮는다 */
function bg(col,X=0,Y=0,W=E.W,H=E.H){
  rect(X,Y,W,H,col); if(!E.ph) return;
  const {img,k,pos}=E.ph, x=E.x, s=Math.max(W/img.width,H/img.height), w=img.width*s, h=img.height*s;
  x.save(); x.beginPath(); x.rect(X,Y,W,H); x.clip(); x.drawImage(img,X-(w-W)*pos,Y-(h-H)*pos,w,h); x.globalAlpha=1-k; rect(X,Y,W,H,col); x.restore();
}
/* 폭 맞춤: 넘치면 글자 폭을 누르고, 너무 눌리면 크기를 줄인다. keep 은 폭을 누르지 않고 크기만 줄인다 */
function fit(k,size,mw,o){ const z=E.z[k]||1; size*=z; mw*=Math.min(1,z); setFont(size,o.w); let w=E.x.measureText(E.w[k]).width||1, sx=1;
  if(o.keep){ if(w>mw){ size*=mw/w; w=mw; } return {size,sx,w}; }
  sx=Math.min(1.18,mw/w); w*=sx; if(sx<.55){ size*=sx/.55; sx=.55; }
  return {size,sx,w}; }
/* 한 줄. o: keep, w 굵기, al:"left", ul 밑줄, on 바탕 위 글자(사진이 있으면 테두리를 두른다), st 늘 두르는 테두리 색. 그린 폭을 돌려준다 */
function text(k,cx,cy,size,mw,fill,o={}){ if(!has(k)) return 0;
  const x=E.x, f=fit(k,size,mw,o); setFont(f.size,o.w); const m=x.measureText("한"), dy=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
  x.save(); x.translate(cx,cy+dy); x.scale(f.sx,1); x.textAlign=o.al||"center"; x.textBaseline="alphabetic"; x.lineJoin="round";
  if(o.st||o.on&&E.ph){ x.strokeStyle=o.st||edge(fill); x.lineWidth=f.size*.15; x.strokeText(E.w[k],0,0); }
  x.fillStyle=fill; x.fillText(E.w[k],0,0); x.restore();
  if(o.ul) rect(o.al==="left"?cx:cx-f.w/2,cy+f.size*.55,f.w,Math.max(4,f.size*.06),fill);
  return f.w; }
function chev(cx,cy,s,col,on){ const x=E.x; x.lineCap="round"; x.lineJoin="round";
  const go=(st,w)=>{ x.strokeStyle=st; x.lineWidth=w; x.beginPath(); x.moveTo(cx-s*.22,cy-s*.42); x.lineTo(cx+s*.22,cy); x.lineTo(cx-s*.22,cy+s*.42); x.stroke(); };
  if(on&&E.ph) go(edge(col),s*.24+14); go(col,s*.24); }
function tri(cx,cy,s,col,d){ const x=E.x; x.fillStyle=col; x.beginPath();
  if(d==="r"){ x.moveTo(cx-s/2,cy-s/2); x.lineTo(cx+s/2,cy); x.lineTo(cx-s/2,cy+s/2); } else if(d==="l"){ x.moveTo(cx+s/2,cy-s/2); x.lineTo(cx-s/2,cy); x.lineTo(cx+s/2,cy+s/2); }
  else { x.moveTo(cx-s/2,cy-s/2); x.lineTo(cx+s/2,cy-s/2); x.lineTo(cx,cy+s/2); } x.fill(); }
function check(cx,cy,r,col){ const x=E.x; x.fillStyle=col; x.beginPath(); x.arc(cx,cy,r,0,7); x.fill(); x.strokeStyle="#fff"; x.lineWidth=r*.26; x.lineCap="round"; x.lineJoin="round";
  x.beginPath(); x.moveTo(cx-r*.42,cy+r*.04); x.lineTo(cx-r*.1,cy+r*.36); x.lineTo(cx+r*.46,cy-r*.32); x.stroke(); }
const grad=(a,b)=>{ const g=E.x.createLinearGradient(0,0,E.W,0); g.addColorStop(0,a); g.addColorStop(1,b); return g; };
/* 글자와 꺾쇠를 한 덩어리로 가운데에 놓는다 */
function more(k,cx,cy,size,mw,fill,o={}){ if(!has(k)) return; const f=fit(k,size,mw,o), cs=f.size*.55, gap=f.size*.38, t=f.w+gap+cs*.5;
  text(k,cx-t/2+f.w/2,cy,size,mw,fill,o); chev(cx+t/2-cs*.25,cy,cs,fill,o.on); }
const go=(cx,cy,w,h,col,fill)=>{ if(!has("cta")) return; pill(cx,cy,w,h,col); more("cta",cx,cy,h*.62,w*.68,fill); };

/* 한 줄 안에서 강조할 낱말만 다른 색으로. *낱말* 로 감싼 곳, 없으면 첫 낱말이 강조된다. 폭은 누르지 않고 크기만 줄인다 */
function rich(k,cx,cy,size,mw,fill,hot){ if(!has(k)) return; const x=E.x, t=E.w[k], mark=/\*[^*]+\*/.test(t);
  const seg=mark?t.split("*").map((v,i)=>[v,i%2?hot:fill]):t.replace(/\*/g,"").split(/(?<=^\S+)(?=\s)/).map((v,i)=>[v,i?fill:hot]), all=seg.map(v=>v[0]).join(""), z=E.z[k]||1;
  size*=z; mw*=Math.min(1,z); setFont(size); const w0=x.measureText(all).width||1; if(w0>mw){ size*=mw/w0; setFont(size); }
  const m=x.measureText("한"), y=cy+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2; let X=cx-x.measureText(all).width/2; x.textAlign="left"; x.textBaseline="alphabetic"; x.lineJoin="round";
  for(const [v,col] of seg){ if(E.ph){ x.strokeStyle=edge(col); x.lineWidth=size*.15; x.strokeText(v,X,y); } x.fillStyle=col; x.fillText(v,X,y); X+=x.measureText(v).width; } }
/* 알약 안에 글자 + 동그라미 화살표. 글자가 길면 알약이 먼저 900 까지 넓어진다 */
function goDisc(k,cx,cy,w,h,col,ink){ if(!has(k)) return; const x=E.x, r=h*.33, gap=h*.2; setFont(h*.68*(E.z[k]||1)); w=Math.min(900,Math.max(w,x.measureText(E.w[k]).width+h*.9+r*2+gap)); const f=fit(k,h*.68,w-h*.9-r*2-gap,{keep:1}), L=cx-(f.w+gap+r*2)/2, C=L+f.w+gap+r;
  pill(cx,cy,w,h,col); text(k,L+f.w/2,cy,h*.68,w-h*.9-r*2-gap,ink,{keep:1}); x.fillStyle=ink; x.beginPath(); x.arc(C,cy,r,0,7); x.fill();
  x.strokeStyle="#fff"; x.lineWidth=r*.17; x.lineCap="round"; x.lineJoin="round"; x.beginPath(); x.moveTo(C-r*.52,cy); x.lineTo(C+r*.52,cy); x.moveTo(C+r*.16,cy-r*.36); x.lineTo(C+r*.52,cy); x.lineTo(C+r*.16,cy+r*.36); x.stroke(); }

/* ── 버튼 틀 30개 (폭 1080). B15 부터는 아래에 이어서 넣는다. d 작은 안내 글, e 버튼 글자. one = 작은 안내 글이 없는 틀 ── */
const Yb=(yd,ye,mid)=>has("d")&&has("e")?[yd,ye]:[mid,mid];
const sides=(cy,w,s,col)=>{ if(!w) return; tri(E.W/2-w/2-s,cy,s*.8,col,"r"); tri(E.W/2+w/2+s,cy,s*.8,col,"l"); };
const BTN=[
["B1","지금 쓰는 초록 버튼",250,()=>{ const W=E.W, col=c("#14855F","m"), [a,b]=Yb(76,150,118); rr(20,30,W-40,200,44,col); rr(20,30,W-40,200,44,"rgba(0,0,0,.28)"); rr(20,18,W-40,200,44,col);
  text("d",70,a,42,W-290,"#fff",{al:"left",w:500,keep:1}); text("e",70,b,74,W-290,"#fff",{al:"left",keep:1}); pill(W-110,118,110,110,"#fff"); chev(W-106,118,52,col); }],
["B2","보라에서 분홍",250,()=>{ const W=E.W, [a,b]=Yb(76,152,125); rr(30,16,W-60,218,34,grad(c("#6B4BE8","s"),c("#E8477F","m"))); text("d",W/2,a,42,W-240,"#fff",{w:500,keep:1}); text("e",W/2,b,78,W-160,"#fff",{keep:1}); }],
["B3","빨간 점선",220,()=>{ const {x,W,H}=E; rr(14,14,W-28,H-28,28,c("#FFF3F3","l")); x.strokeStyle=c("#E53935","m"); x.lineWidth=7; x.setLineDash([24,14]); x.stroke(); x.setLineDash([]);
  const w=text("e",W/2+44,H/2,76,W-260,c("#C62020","m"),{keep:1}); if(w) check(W/2+44-w/2-62,H/2,38,c("#1DA851","s")); },1],
["B4","노란 상자, 양쪽 세모",240,()=>{ const {x,W,H}=E, [a,b]=Yb(190,92,H/2), s=c("#1F49C8","s"); rect(0,0,W,H,c("#FFF9C4","l")); x.strokeStyle=c("#E8D86A","y"); x.lineWidth=6; x.strokeRect(3,3,W-6,H-6);
  sides(b,text("e",W/2,b,74,W-260,s,{ul:1,keep:1}),50,s); text("d",W/2,a,38,W-160,c("#D21F1F","m"),{w:700,keep:1}); }],
["B5","초록에서 파랑 알약",210,()=>{ const {W,H}=E; rr(20,14,W-40,H-28,91,grad(c("#0AA653","m"),c("#0A86C8","s"))); more("e",W/2,H/2,78,W-300,"#fff",{keep:1}); },1],
["B6","안내와 밑줄 링크",240,()=>{ const {W}=E, [a,b]=Yb(60,155,115), s=c("#1F6FE5","m"), w=text("d",W/2,a,46,W-260,c("#444444","k"),{w:700,keep:1}); if(w&&has("e")){ tri(W/2-w/2-46,a,34,s); tri(W/2+w/2+46,a,34,s); }
  text("e",W/2,b,80,W-120,c("#2F5DB5","s"),{ul:1,w:700,keep:1}); }],
["B7","검정, 노란 안내",240,()=>{ const {W,H}=E, [a,b]=Yb(74,150,H/2); rr(20,12,W-40,H-24,26,c("#1E2226","k")); text("d",W/2,a,42,W-200,c("#FFD84A","y"),{w:700,keep:1}); text("e",W/2,b,78,W-160,"#fff",{keep:1}); }],
["B8","형광 밑줄 글자",190,()=>{ const {W,H}=E; if(!has("e")) return; const f=fit("e",90,W-140,{keep:1}); rect(W/2-f.w/2-24,H/2+f.size*.04,f.w+48,f.size*.6,c("#FFE98A","y")); text("e",W/2,H/2,90,W-140,c("#12307A","s"),{keep:1}); },1],
["B9","주황 테두리 알약",210,()=>{ const {x,W,H}=E; rr(14,14,W-28,H-28,90,c("#FFE8CC","l")); x.strokeStyle=c("#F2A22C","m"); x.lineWidth=7; x.stroke(); text("e",W/2,H/2,80,W-200,c("#6B3A00","k"),{keep:1}); },1],
["B10","빨간 단추",240,()=>{ const {W,H}=E, col=c("#E3104A","m"), [a,b]=Yb(72,146,112); rr(20,26,W-40,H-40,30,col); rr(20,26,W-40,H-40,30,"rgba(0,0,0,.3)"); rr(20,12,W-40,H-40,30,col); text("d",W/2,a,42,W-200,"#fff",{w:500,keep:1}); text("e",W/2,b,78,W-160,"#fff",{keep:1}); }],
["B11","표 한 칸, 진한 노랑",170,()=>{ const {W,H}=E; rect(0,0,W,H,c("#FFEF34","y")); sides(H/2-4,text("e",W/2,H/2-4,68,W-300,c("#111111","k"),{ul:1,keep:1}),52,c("#E3000F","m")); },1],
["B12","파란 안내 띠와 링크",300,()=>{ const {W,H}=E; rect(0,0,W,H,c("#FFF8B2","l")); const d=has("d"); if(d&&has("e")) rect(0,0,W,110,c("#1138F0","s")); text("d",W/2,has("e")?56:H/2,48,W-200,has("e")?c("#FFF200","y"):c("#1746A2","s"),{w:700,keep:1}); if(d&&!has("e")) return; text("e",W/2,d?200:H/2,74,W-160,c("#1746A2","m"),{ul:1,keep:1}); }],
["B13","흰 바탕 파란 테두리",230,()=>{ const {x,W}=E, one=!(has("d")&&has("e")), s=c("#1746A2","s"); rr(24,one?46:74,W-48,138,30,c("#EDF3FF","l")); x.strokeStyle=c("#1F5FD6","s"); x.lineWidth=7; x.stroke(); text("d",W/2,one?115:36,one?60:40,W-120,s,{w:700,keep:1}); text("e",W/2,one?115:143,72,W-160,s,{keep:1}); }],
["B14","검색창 모양",190,()=>{ const {x,W}=E, g=c("#14A44D","m"); rr(16,20,W-32,150,75,"#fff"); x.strokeStyle=g; x.lineWidth=10; x.stroke(); text("e",90,95,64,W-330,c("#111111","k"),{al:"left",w:700,keep:1}); pill(W-95,95,118,118,g); x.strokeStyle="#fff"; x.lineWidth=11; x.beginPath(); x.arc(W-101,88,23,0,7); x.moveTo(W-84,106); x.lineTo(W-66,124); x.stroke(); },1]];

/* ── 누르게 만드는 표시: 손가락, 마우스 화살표, 빛줄, 굵은 화살표 ── */
const HAND=new Path2D("M38 12a9 9 0 0 1 18 0V46a8 8 0 0 1 16 2V52a8 8 0 0 1 16 3V59a7 7 0 0 1 14 4V88C102 108 90 120 70 120C54 120 46 112 38 100L15 73C9 64 19 55 27 61L38 71Z");
const HLINE=new Path2D("M56 46V66M72 52V68M88 58V70");
/* 손가락 끝이 (X,Y) 에 온다. deg 0 = 위, 90 = 오른쪽. flip 이면 좌우를 뒤집는다 */
function hand(X,Y,size,deg,flip,fill="#fff",line="#111111"){ const x=E.x; x.save(); x.translate(X,Y); if(flip) x.scale(-1,1); x.rotate(deg*Math.PI/180); x.scale(size/120,size/120); x.translate(-47,-3);
  x.lineJoin="round"; x.lineCap="round"; x.strokeStyle="#fff"; x.lineWidth=17; x.stroke(HAND); x.strokeStyle=line; x.lineWidth=9; x.stroke(HAND); x.fillStyle=fill; x.fill(HAND); x.lineWidth=4.5; x.stroke(HLINE); x.restore(); }
function cursor(X,Y,size){ const x=E.x; x.save(); x.translate(X,Y); x.scale(size/100,size/100); x.beginPath(); [[0,0],[0,84],[20,66],[34,98],[50,91],[36,60],[62,58]].forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p)); x.closePath(); x.lineJoin="round"; x.strokeStyle="#111111"; x.lineWidth=14; x.stroke(); x.fillStyle="#fff"; x.fill(); x.restore(); }
function rays(X,Y,r1,r2,degs,col,w){ const x=E.x; x.strokeStyle=col; x.lineWidth=w; x.lineCap="round"; x.beginPath(); for(const d of degs){ const a=d*Math.PI/180; x.moveTo(X+Math.cos(a)*r1,Y+Math.sin(a)*r1); x.lineTo(X+Math.cos(a)*r2,Y+Math.sin(a)*r2); } x.stroke(); }
function arrow(X,Y,s,col){ const x=E.x; x.fillStyle=col; x.beginPath(); [[-.5,-.17],[0,-.17],[0,-.46],[.52,0],[0,.46],[0,.17],[-.5,.17]].forEach((p,i)=>i?x.lineTo(X+p[0]*s,Y+p[1]*s):x.moveTo(X+p[0]*s,Y+p[1]*s)); x.closePath(); x.lineJoin="round"; x.strokeStyle=col; x.lineWidth=s*.08; x.stroke(); x.fill(); }
const thick=(X,Y,W,H,r,col)=>{ rr(X,Y+14,W,H,r,col); rr(X,Y+14,W,H,r,"rgba(0,0,0,.35)"); rr(X,Y,W,H,r,col); const g=E.x.createLinearGradient(0,Y,0,Y+H); g.addColorStop(0,"rgba(255,255,255,.2)"); g.addColorStop(.55,"rgba(255,255,255,0)"); rr(X,Y,W,H,r); E.x.fillStyle=g; E.x.fill(); };   // 눌릴 것 같은 두께
const line=(X,Y,W,H,r,fill,col,w,dash)=>{ const x=E.x; rr(X,Y,W,H,r,fill); x.strokeStyle=col; x.lineWidth=w; x.setLineDash(dash||[]); x.stroke(); x.setLineDash([]); };
/* 앞에 표시가 붙는 글자. 표시 폭 iw 까지 한 덩어리로 가운데에 놓고, 글자 왼쪽 끝을 at 에 알려 준다 */
function lead(k,cx,cy,size,mw,fill,iw,at,o={}){ if(!has(k)) return; o={keep:1,...o}; const f=fit(k,size,mw-iw,o); text(k,cx+iw/2,cy,size,mw-iw,fill,o); at(cx+iw/2-f.w/2,cx+iw/2+f.w/2); }
const r_=()=>c("#E5121B","m"), b_=()=>c("#1B2FD6","s"), k_=()=>c("#111111","k"), y_=()=>c("#FFEF34","y");
BTN.push(
["B15","빨간 단추를 누르는 손",270,()=>{ const W=E.W, [a,b]=Yb(76,152,120); thick(20,16,W-40,204,50,r_()); text("d",W/2-74,a,44,W-368,y_(),{w:700,keep:1}); text("e",W/2-74,b,82,W-368,"#fff",{keep:1}); if(has("d")||has("e")){ rays(925,112,30,58,[-170,-130,-90,-50],y_(),9); hand(925,112,150,-18); } }],
["B16","양쪽 손가락, 노랑",190,()=>{ const {W,H}=E; rect(0,0,W,H,y_()); const w=text("e",W/2,H/2,80,W-390,k_(),{ul:1,keep:1}); if(w){ hand(W/2-w/2-22,H/2-8,130,90); hand(W/2+w/2+22,H/2-8,130,90,1); } },1],
["B17","아래로 세모 셋, 파란 단추",340,()=>{ const W=E.W, d=has("d"), r=r_(), y=d?122:80; text("d",W/2,48,54,W-120,k_(),{w:700,keep:1}); if(!has("e")) return; for(const i of [-1,0,1]) tri(W/2+i*84,y,d?50:62,r); thick(20,164,W-40,150,40,b_()); more("e",W/2,239,82,W-260,"#fff",{keep:1}); }],
["B18","화살표 모양 단추",220,()=>{ const {x,W}=E, [a,b]=Yb(74,146,110); x.beginPath(); [[24,20],[W-150,20],[W-24,110],[W-150,200],[24,200]].forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p)); x.closePath(); x.lineJoin="round"; x.lineWidth=20; x.strokeStyle=x.fillStyle=r_(); x.stroke(); x.fill();
  text("d",W/2-60,a,44,W-320,y_(),{w:700,keep:1}); text("e",W/2-60,b,82,W-320,"#fff",{keep:1}); chev(W-150,110,74,y_()); chev(W-98,110,74,y_()); }],
["B19","꺾쇠가 달려가는 빨간 테두리",200,()=>{ const {x,W,H}=E, r=r_(); line(12,12,W-24,H-24,26,c("#FFF3F3","l"),r,9); if(!has("e")) return; const f=fit("e",80,W-330,{keep:1}), L=W/2-(f.w+150)/2; text("e",L+f.w/2,H/2,80,W-330,r,{keep:1}); [.35,.65,1].forEach((o,i)=>{ x.globalAlpha=o; chev(L+f.w+50+i*42,H/2,62,b_()); }); x.globalAlpha=1; },1],
["B20","말풍선이 가리키는 단추",330,()=>{ const {x,W}=E, d=has("d"), y=d?152:85; if(has("e")){ thick(20,y,W-40,150,75,r_()); more("e",W/2,y+75,82,W-260,"#fff",{keep:1}); }
  if(d){ const f=fit("d",50,W-200,{w:700,keep:1}), w=f.w+90; x.fillStyle=y_(); x.beginPath(); x.moveTo(W/2-34,100); x.lineTo(W/2+34,100); x.lineTo(W/2,146); x.fill(); rr(W/2-w/2,8,w,98,49,y_()); text("d",W/2,57,50,W-200,k_(),{w:700,keep:1}); } }],
["B21","노란 입체 단추와 손가락",240,()=>{ const {x,W}=E, [a,b]=Yb(176,90,110), k=k_(); rr(30,30,W-44,196,30,k); line(16,14,W-44,196,30,y_(),k,9); lead("e",W/2-6,b,80,W-170,k,165,L=>hand(L-24,b-10,128,90)); text("d",W/2-6,a,42,W-170,r_(),{w:700,keep:1}); }],
["B22","빨간 동그라미 화살표",200,()=>{ const {W,H}=E, r=r_(); line(12,12,W-24,H-24,88,"#fff",r,9); if(!has("e")) return; text("e",W/2-62,H/2,80,W-320,b_(),{ul:1,keep:1}); pill(W-108,H/2,142,142,r); arrow(W-108,H/2,92,"#fff"); },1],
["B23","파란 점선과 손가락",240,()=>{ const {W,H}=E, [a,b]=Yb(184,92,H/2), s=b_(); line(14,14,W-28,H-28,28,c("#EEF3FF","l"),s,8,[24,14]); lead("e",W/2,b,80,W-130,s,165,L=>hand(L-24,b-10,128,90),{ul:1}); text("d",W/2,a,42,W-160,r_(),{w:700,keep:1}); }],
["B24","휘어진 화살표와 형광펜",300,()=>{ const {x,W}=E, r=r_(), e=has("e"), y=has("d")?212:180; let X=W/2; if(e){ const f=fit("e",88,W-120,{keep:1}); rect(W/2-f.w/2-22,y+f.size*.02,f.w+44,f.size*.62,y_()); }
  if(has("d")){ const f=fit("d",54,W-420,{w:700,keep:1}); X=W/2-60; text("d",X,e?58:150,54,W-420,r,{w:700,keep:1}); X+=f.w/2+24; } text("e",W/2,y,88,W-120,b_(),{keep:1}); if(!e) return;
  x.strokeStyle=r; x.lineWidth=11; x.lineCap=x.lineJoin="round"; const Y=y-62; x.beginPath(); x.moveTo(X,52); x.quadraticCurveTo(X+112,44,X+104,Y); x.moveTo(X+72,Y-34); x.lineTo(X+104,Y); x.lineTo(X+138,Y-32); x.stroke(); }],
["B25","마우스로 콕, 파란 단추",260,()=>{ const W=E.W, [a,b]=Yb(76,152,120); thick(20,16,W-40,204,34,b_()); text("d",W/2-74,a,44,W-368,y_(),{w:700,keep:1}); text("e",W/2-74,b,82,W-368,"#fff",{ul:1,keep:1}); if(has("d")||has("e")){ rays(925,122,24,54,[-180,-135,-90,-45,90,135],y_(),9); cursor(925,122,120); } }],
["B26","검색창을 누르는 손",250,()=>{ const {x,W}=E, g=c("#14A44D","m"); line(16,24,W-32,156,78,"#fff",g,11); text("e",88,102,72,W-350,k_(),{al:"left",keep:1}); pill(W-104,102,128,128,g); x.strokeStyle="#fff"; x.lineWidth=12; x.lineCap="round"; x.beginPath(); x.arc(W-112,92,25,0,7); x.moveTo(W-93,112); x.lineTo(W-76,130); x.stroke(); if(has("e")) hand(W-104,122,114,-18); },1],
["B27","위아래 세모 줄",240,()=>{ const {W,H}=E, r=r_(); rect(0,0,W,H,y_()); if(!has("e")) return; for(let i=-6;i<=6;i++){ const X=W/2+i*78; tri(X,30,34,r); E.x.save(); E.x.translate(X,H-30); E.x.scale(1,-1); tri(0,0,34,r); E.x.restore(); } text("e",W/2,H/2,86,W-110,k_(),{keep:1}); },1],
["B28","빨간 이름표와 화살표",270,()=>{ const {W}=E, s=b_(), r=r_(), d=has("d"), y=d?66:34; line(16,y,W-32,186,26,c("#F3F6FF","l"),s,9); if(d){ const f=fit("d",46,W-300,{w:700,keep:1}); rr(56,10,f.w+72,92,20,r); text("d",92+f.w/2,56,46,W-300,"#fff",{w:700,keep:1}); } if(!has("e")) return; const cy=y+(d?108:93); text("e",W/2-60,cy,80,W-320,s,{keep:1}); pill(W-110,cy-(d?6:0),124,124,r); arrow(W-110,cy-(d?6:0),80,"#fff"); }],
["B29","빛줄기와 손",260,()=>{ const {x,W,H}=E, [a,b]=Yb(62,150,H/2), r=r_(); rect(0,0,W,H,y_()); x.fillStyle="rgba(255,255,255,.55)"; for(let i=0;i<24;i+=2){ const p=t=>[W/2+Math.cos(t)*900,H/2+Math.sin(t)*900], u=Math.PI/12; x.beginPath(); x.moveTo(W/2,H/2); x.lineTo(...p(i*u)); x.lineTo(...p((i+1)*u)); x.fill(); }
  text("d",W/2-74,a,48,W-368,k_(),{w:700,keep:1}); if(!has("e")) return; const f=fit("e",90,W-368,{keep:1}); setFont(f.size); const m=x.measureText("한"); x.textAlign="center"; x.lineJoin="round"; x.strokeStyle="#fff"; x.lineWidth=f.size*.2; x.strokeText(E.w.e,W/2-74,b+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2); text("e",W/2-74,b,90,W-368,r,{keep:1}); rays(930,118,28,54,[-170,-130,-90,-50],r,9); hand(930,118,142,-18); }],
["B30","빨간 칸 손가락, 파란 글자",210,()=>{ const {W,H}=E, r=r_(), [a,b]=Yb(162,80,H/2); rect(0,0,W,H,c("#FFF9D6","l")); rect(0,0,220,H,r); const x=E.x; x.fillStyle=r; x.beginPath(); x.moveTo(218,H/2-44); x.lineTo(258,H/2); x.lineTo(218,H/2+44); x.fill(); x.strokeStyle=r; x.lineWidth=8; x.strokeRect(4,4,W-8,H-8); hand(180,H/2-8,140,90); text("e",660,b,78,W-330,b_(),{ul:1,keep:1}); text("d",660,a,42,W-330,r,{w:700,keep:1}); }]);
/* 사용자가 고른 네 개가 맨 앞, 새로 그린 것이 다음. 나머지 옛 모양은 접어 둔다(번호는 글 기록에 남아 있어 지우지 않는다) */
const BEST=["B4","B6","B11","B3"], OLD=["B1","B2","B5","B7","B8","B9","B10","B12","B13","B14"];
BTN.sort((a,b)=>{ const o=v=>BEST.includes(v[0])?BEST.indexOf(v[0]):OLD.includes(v[0])?200+OLD.indexOf(v[0]):+v[0].slice(1); return o(a)-o(b); });

/* ── 썸네일 1:1 틀 (1000x1000). T14~T25 는 아래 PT 에서 넣는다. T13 은 글자 칸이 다섯이라 more 로 칸과 이름을 따로 준다. 빈 줄이 있으면 남은 줄로 자리를 다시 잡는다 ── */
const R="#E5121B", U="#1B2FD6", K="#111111", Y="#FFF200", W0="#FFFFFF";
const Ys=()=>{ const a=has("l1"), b=has("l2"), t=has("cta"); return a&&b&&t?[215,515,815]:!t?(a&&b?[330,680,0]:[500,500,0]):a||b?[370,370,780]:[0,0,500]; };
const SQ=[
["T1","지금 쓰는 형식",()=>{ const t=has("cta"), y=has("l1")&&has("l2")?t?[170,440]:[310,690]:t?[300,300]:[500,500]; bg(c("#DFF3FF","l"),0,0,1000,t?600:1000); if(t) rect(0,600,1000,400,c("#FF6A00","m"));
  text("l1",500,y[0],256,930,c("#0B2A6F","s"),{on:1,keep:1}); text("l2",500,y[1],256,930,c("#FF3D00","m"),{on:1,keep:1}); text("cta",500,800,250,930,"#fff",{keep:1}); }],
["T2","연분홍, 빨간 알약",()=>{ const [a,b,t]=Ys(); bg(c("#FFECEC","l")); text("l1",500,a,235,880,c(R,"m"),{on:1}); text("l2",500,b,235,880,c(U,"s"),{on:1}); go(500,t,740,185,c(R,"m"),c(Y,"y")); }],
["T3","연하늘, 파란 알약",()=>{ const [a,b,t]=Ys(); bg(c("#EAF0FF","l")); text("l1",500,a,235,880,c(U,"s"),{on:1}); text("l2",500,b,235,880,c(R,"m"),{on:1}); go(500,t,740,185,c(U,"s"),c(Y,"y")); }],
["T4","앞에 체크 표시",()=>{ const [a,b,t]=Ys(); bg(W0); if(has("l1")) check(150,a,92,c(R,"m")); text("l1",610,a,215,680,c(K,"k"),{on:1}); text("l2",500,b,235,880,c(R,"m"),{on:1}); go(500,t,740,185,c(K,"k"),c(Y,"y")); }],
["T5","가운데 색 상자",()=>{ const [a,b,t]=Ys(), m=c(R,"m"); bg(W0); text("l1",500,a-10,235,880,c(K,"k"),{on:1}); if(has("l2")) rr(50,b-150,900,290,44,m); text("l2",500,b-5,205,800,"#fff"); more("cta",500,t+10,115,620,m,{on:1}); }],
["T6","형광펜",()=>{ const [a,b,t]=Ys(), m=c(R,"m"); bg(W0); text("l1",500,a-10,235,880,c(K,"k"),{on:1}); if(has("l2")) rect(40,b-30,920,165,c("#FFF27A","y")); text("l2",500,b,235,860,c(U,"s"),{on:1}); more("cta",500,t+10,115,620,m,{on:1}); }],
["T7","밑줄",()=>{ const [a,b,t]=Ys(), m=c(R,"m"); bg(W0); text("l1",500,a-10,235,880,c(U,"s"),{on:1}); if(has("l1")||has("l2")){ text("l2",500,b-25,235,880,m,{on:1}); rect(60,(has("l2")?b:a)+130,880,20,m); } more("cta",500,t+10,115,620,c(U,"s"),{on:1}); }],
["T8","검정 머리띠",()=>{ const a=has("l1"), t=has("cta"); bg(W0); if(a) rect(0,0,1000,350,c(K,"k")); text("l1",500,177,235,880,c(Y,"y")); text("l2",500,a?t?530:675:t?370:500,235,880,c(U,"s"),{on:1}); go(500,has("l2")?815:a?675:500,740,185,c(R,"m"),c(Y,"y")); }],
["T9","파란 판, 노란 띠",()=>{ const t=has("cta"), y=has("l1")&&has("l2")?t?[195,490]:[330,680]:t?[345,345]:[500,500]; bg(c(U,"s"),0,0,1000,t?690:1000); if(t) rect(0,690,1000,310,c("#FFE600","y")); text("l1",500,y[0],235,900,"#fff",{on:1}); text("l2",500,y[1],235,900,c(Y,"y"),{on:1});
  if(t){ text("cta",80,845,150,680,c(U,"s"),{al:"left"}); chev(880,845,84,c(U,"s")); } }],
["T10","초록 판, 흰 알약",()=>{ const [a,b,t]=Ys(), m=c("#0B8A3C","m"); bg(m); text("l1",500,a,235,880,"#fff",{on:1}); text("l2",500,b,235,880,c(Y,"y"),{on:1}); go(500,t,740,185,"#fff",m); }],
["T11","말풍선",()=>{ const [a,b,t]=Ys(), s=c(U,"s"), x=E.x; bg(c("#EAF0FF","l")); if(has("l1")){ rr(60,a-155,880,300,60,s); x.beginPath(); x.moveTo(300,a+135); x.lineTo(270,a+225); x.lineTo(420,a+135); x.fill(); } text("l1",500,a-5,205,780,"#fff"); text("l2",500,b+(has("l1")?40:0),220,880,c(R,"m"),{on:1}); go(500,t+15,740,185,s,c(Y,"y")); }],
["T12","검정 액자",()=>{ const t=has("cta"), y=has("l1")&&has("l2")?t?[215,530]:[320,680]:t?[376,376]:[500,500], h=t?660:908; rect(0,0,1000,1000,c(K,"k")); bg(W0,46,46,908,h); text("l1",500,y[0],225,820,c(U,"s"),{on:1}); text("l2",500,y[1],225,820,c(R,"m"),{on:1}); more("cta",500,853,150,720,c(Y,"y")); }],
["T13","흰 판, 남색 판",()=>{ const n=c("#002B6B","s"), ink=c("#00154A","k"), y=c(Y,"y"), up=has("hd")||has("l1"), low=[["l2",200],["cta",142],["nm",56]].filter(v=>has(v[0])), cut=!low.length?1000:up?470:0;
  rect(0,0,1000,1000,n); if(cut) bg(W0,0,0,1000,cut); const m=cut/470; rich("hd",500,(has("l1")?132:235)*m,has("l1")?118:190,860,ink,c("#F50A0A","m")); text("l1",500,(has("hd")?332:235)*m,216,900,ink,{on:1});
  const gap=(1000-cut-low.reduce((a,v)=>a+v[1],0))/(low.length+1); let t=cut; for(const [k,hh] of low){ t+=gap; const cy=t+hh/2; t+=hh; if(k==="l2") text(k,500,cy,206,930,y); else if(k==="cta") goDisc(k,500,cy,640,hh,y,ink); else text(k,500,cy,56,800,"#fff",{w:700,keep:1}); } },
  {keys:["hd","l1","l2","cta","nm"],lab:{l1:"큰 글자 (검색어)",l2:"노란 글자 (금액·핵심)"},hint:"맨 윗줄은 첫 낱말이 강조색입니다. 다른 낱말을 강조하려면 *낱말* 처럼 별표로 감싸세요. 블로그 이름은 이 기기에 기억됩니다."}]];

/* ── 워프 썸네일 틀 12개 (1400x800, 가로 배치). 번호와 이름은 1:1 과 같은 짝이다 ── */
const pair=(cx,mw,t,b,size,ca,cb,o={on:1})=>{ const h=b-t, two=has("l1")&&has("l2"), y=two?[t+h*.27,t+h*.74]:[t+h/2,t+h/2]; text("l1",cx,y[0],size,mw,ca,o); text("l2",cx,y[1],size,mw,cb,o); return y; };
const left=()=>has("cta")?[480,840]:[700,1260];   // 오른쪽에 행동 문구 칸이 있으면 왼쪽만, 없으면 전체 폭
const beside=(y,size,ca,cb)=>{ const two=has("l1")&&has("l2"); text("l1",two?365:700,y,size,two?610:1240,ca,{on:1}); text("l2",two?1035:700,y,size,two?610:1240,cb,{on:1}); };
const act=(cx,mw,fill,disc,arrow,on)=>{ text("cta",cx,330,150,mw,fill,{on}); pill(cx,545,150,150,disc); chev(cx+4,545,74,arrow); };
const WIDE=[
["T1",()=>{ const t=has("cta"); bg(c("#DFF3FF","l"),0,0,1400,t?545:800); if(t) rect(0,545,1400,255,c("#FF6A00","m")); pair(700,1300,10,t?540:790,t?220:290,c("#0B2A6F","s"),c("#FF3D00","m")); text("cta",700,672,190,1240,"#fff"); }],
["T2",()=>{ const [cx,mw]=left(); bg(c("#FFECEC","l")); pair(cx,mw,60,740,270,c(R,"m"),c(U,"s")); if(has("cta")){ rr(945,55,400,690,56,c(R,"m")); act(1145,340,c(Y,"y"),"#fff",c(R,"m")); } }],
["T3",()=>{ const [cx,mw]=left(), x=E.x; bg(c("#EAF0FF","l")); pair(cx-10,mw-20,60,740,270,c(U,"s"),c(R,"m")); if(has("cta")){ pill(1150,400,450,450,c(U,"s")); text("cta",1150,360,130,360,c(Y,"y")); chev(1154,490,70,"#fff"); } }],
["T4",()=>{ const t=has("cta"), two=has("l1")&&has("l2"), y=two?t?[150,395]:[235,565]:t?[280,280]:[400,400]; bg(W0); if(has("l1")) check(165,y[0],95,c(R,"m")); text("l1",810,y[0],205,1040,c(K,"k"),{on:1}); text("l2",700,y[1],215,1260,c(R,"m"),{on:1}); go(700,has("l1")||has("l2")?655:400,1100,190,c(K,"k"),c(Y,"y")); }],
["T5",()=>{ const t=has("cta"), two=has("l1")&&has("l2"), y=two?t?[140,390]:[210,570]:t?[290,290]:[400,400], m=c(R,"m"); bg(W0); text("l1",700,y[0],190,1260,c(K,"k"),{on:1}); if(has("l2")) rr(50,y[1]-130,1300,260,44,m); text("l2",700,y[1],205,1200,"#fff"); more("cta",700,has("l1")||has("l2")?660:400,140,900,m,{on:1}); }],
["T6",()=>{ const [cx,mw]=left(), two=has("l1")&&has("l2"), yb=two?60+680*.74:400; bg(W0); if(has("l2")) rect(cx-mw/2-10,yb-30,mw+20,180,c("#FFF27A","y")); pair(cx,mw,60,740,265,c(K,"k"),c(U,"s")); if(has("cta")){ rect(945,90,6,620,c(R,"m")); act(1170,370,c(R,"m"),c(R,"m"),"#fff",1); } }],
["T7",()=>{ const t=has("cta"), m=c(R,"m"), y=t?250:370; bg(W0); beside(y,290,c(U,"s"),m); if(has("l1")||has("l2")) rect(60,y+185,1280,22,m); more("cta",700,has("l1")||has("l2")?620:400,190,1000,c(U,"s"),{on:1}); }],
["T8",()=>{ const a=has("l1"), t=has("cta"), b=has("l2"), cx=a?970:700, mw=a?780:1260; bg(W0); if(a) rect(0,0,b||t?540:1400,800,c(K,"k")); text("l1",b||t?270:700,400,270,b||t?460:1260,c(Y,"y")); text("l2",cx,t?275:400,270,mw,c(U,"s"),{on:1}); go(cx,b?580:400,a?760:1000,200,c(R,"m"),c(Y,"y")); }],
["T9",()=>{ const t=has("cta"); bg(c(U,"s"),0,0,t?960:1400,800); pair(t?480:700,t?860:1280,60,740,270,"#fff",c(Y,"y")); if(t){ rect(960,0,440,800,c("#FFE600","y")); act(1180,370,c(U,"s"),c(U,"s"),"#fff"); } }],
["T10",()=>{ const m=c("#0B8A3C","m"), any=has("l1")||has("l2"); bg(m); beside(has("cta")?265:400,290,"#fff",c(Y,"y")); go(700,any?590:400,1100,220,"#fff",m); }],
["T11",()=>{ const [cx,mw]=left(), s=c(U,"s"), x=E.x, b=has("l2"), y=b?205:380; bg(c("#EAF0FF","l")); if(has("l1")){ rr(cx-mw/2,y-155,mw,310,60,s); x.beginPath(); x.moveTo(cx-190,y+145); x.lineTo(cx-225,y+235); x.lineTo(cx-70,y+145); x.fill(); } text("l1",cx,y,225,mw-90,"#fff"); text("l2",cx,has("l1")?590:400,250,mw,c(R,"m"),{on:1});
  if(has("cta")){ rr(945,150,400,500,60,c(R,"m")); act(1145,340,"#fff",c(Y,"y"),c(R,"m")); } }],
["T12",()=>{ const t=has("cta"); rect(0,0,1400,800,c(K,"k")); bg(W0,40,40,t?920:1320,720); pair(t?500:700,t?840:1220,60,740,260,c(U,"s"),c(R,"m")); if(t) act(1180,360,c(Y,"y"),c(Y,"y"),c(K,"k")); }]];

/* ── 손가락·화살표 썸네일 12가지. 1:1 과 워프(가로)에 같은 그림을 쓴다. G 가 그림 크기에 맞는 자리와 크기를 준다 ── */
const G=()=>{ const w=E.W===1400, a=has("l1"), b=has("l2"), t=has("cta"), y=!w?Ys():a&&b?t?[150,392,655]:[235,565,0]:a||b?t?[280,280,655]:[400,400,0]:[0,0,400]; return {w,W:E.W,H:E.H,cx:E.W/2,y,two:a&&b,any:a||b,s:w?212:235,mw:E.W-120,bw:w?1060:820,bh:w?170:180}; };
const two=(g,ca,cb,o={on:1},s=g.s)=>{ text("l1",g.cx,g.y[0],s,g.mw,ca,o); text("l2",g.cx,g.y[1],s,g.mw,cb,o); };
/* 두꺼운 단추를 손(또는 마우스)이 누르는 모양 */
function press(g,col,ink,ray,mouse){ if(!has("cta")) return; const y=g.y[2]-6, R0=g.cx+g.bw/2-118; thick(g.cx-g.bw/2,y-g.bh/2,g.bw,g.bh,g.bh*.3,col); text("cta",g.cx-88,y,g.bh*.66,g.bw-300,ink,{keep:1}); rays(R0,y-12,30,60,mouse?[-180,-135,-90,-45]:[-170,-130,-90,-50],ray,10); mouse?cursor(R0,y-12,138):hand(R0,y-12,g.bh*.98,-18); }
/* 글자 뒤로 꺾쇠 셋이 달려간다 */
function run(cy,size,mw,fill,col,cx=E.W/2){ if(!has("cta")) return; const o={keep:1,on:1}, f=fit("cta",size,mw-size*2,o), s=f.size*.72, L=cx-(f.w+s*2.1)/2; text("cta",L+f.w/2,cy,size,mw-size*2,fill,o); [.35,.65,1].forEach((a,i)=>{ E.x.globalAlpha=a; chev(L+f.w+s*(.7+i*.55),cy,s,col); }); E.x.globalAlpha=1; }
const burst=()=>{ const {x,W,H}=E; x.fillStyle="rgba(255,255,255,.5)"; const u=Math.PI/14; for(let i=0;i<28;i+=2){ x.beginPath(); x.moveTo(W/2,H/2); x.lineTo(W/2+Math.cos(i*u)*1200,H/2+Math.sin(i*u)*1200); x.lineTo(W/2+Math.cos((i+1)*u)*1200,H/2+Math.sin((i+1)*u)*1200); x.fill(); } };
const PT=[
["T14","빨간 단추를 누르는 손",()=>{ const g=G(); bg(c("#FFF9D6","l")); two(g,b_(),r_()); press(g,r_(),"#fff",y_()); }],
["T15","노란 판, 양쪽 손가락",()=>{ const g=G(), y=g.y[2], w=g.bw-260; bg(y_()); two(g,k_(),r_(),{st:"#fff"}); if(!has("cta")) return; pill(g.cx,y,w,g.bh*.92,b_()); text("cta",g.cx,y,g.bh*.6,w-90,"#fff",{keep:1}); hand(g.cx-w/2-16,y-8,158,90); hand(g.cx+w/2+16,y-8,158,90,1); }],
["T16","빨간 화살표 띠",()=>{ const g=G(), x=E.x, y=g.y[1], h=g.w?106:135; bg(W0); text("l1",g.cx,g.y[0],g.s,g.mw,k_(),{on:1}); if(has("l2")){ x.beginPath(); [[44,y-h],[g.W-150,y-h],[g.W-40,y],[g.W-150,y+h],[44,y+h]].forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p)); x.closePath(); x.lineJoin="round"; x.lineWidth=20; x.strokeStyle=x.fillStyle=r_(); x.stroke(); x.fill(); text("l2",g.cx-50,y,g.s*.88,g.W-270,"#fff"); } run(g.y[2],g.w?140:130,g.mw,b_(),r_()); }],
["T17","아래로 세모 셋",()=>{ const g=G(), t=has("cta"), y=t&&g.any?g.w?[128,338,655]:[175,425,830]:g.y, m=t&&g.any&&!g.two?g.w?235:300:0, s=t?g.w?188:212:g.s, x=g.cx; bg(W0); text("l1",x,m||y[0],s,g.mw,b_(),{on:1}); text("l2",x,m||y[1],s,g.mw,r_(),{on:1}); if(!t) return;
  if(g.any) for(const i of [-1,0,1]) tri(x+i*100,g.w?502:622,66,r_()); thick(x-g.bw/2,y[2]-g.bh/2,g.bw,g.bh,44,b_()); more("cta",x,y[2],g.bh*.64,g.bw-230,"#fff",{keep:1}); }],
["T18","휘어진 화살표와 형광펜",()=>{ const g=G(), x=E.x, r=r_(), o={on:1}, d=g.two?105:0, mw=g.mw-d*2.3; bg(W0); if(has("l2")){ const f=fit("l2",g.s,g.mw-20,o); rect(g.cx-f.w/2-24,g.y[1]+f.size*.06,f.w+48,f.size*.56,y_()); }
  text("l1",g.cx-d,g.y[0],g.s*.92,mw,k_(),o); text("l2",g.cx,g.y[1],g.s,g.mw-20,b_(),o); if(g.two){ const X=g.cx-d+fit("l1",g.s*.92,mw,o).w/2+26, a=g.y[0]-14, z=g.y[1]-g.s*.52-14; x.strokeStyle=r; x.lineWidth=20; x.lineCap=x.lineJoin="round"; x.beginPath(); x.moveTo(X,a); x.quadraticCurveTo(X+120,a-6,X+112,z); x.moveTo(X+66,z-46); x.lineTo(X+112,z); x.lineTo(X+156,z-46); x.stroke(); } run(g.y[2],g.w?140:130,g.mw,r,r); }],
["T19","빛줄기와 손",()=>{ const g=G(); bg(y_()); burst(); two(g,k_(),r_(),{st:"#fff"}); press(g,b_(),"#fff",y_()); }],
["T20","위를 가리키는 큰 손",()=>{ const g=G(), y=g.y[2], w=g.w?760:590, X=g.w?1130:835; bg(b_()); two(g,"#fff",y_()); if(!has("cta")) return; pill(X-w/2-(g.w?140:130),y+6,w,g.bh*.95,"#fff"); more("cta",X-w/2-(g.w?140:130),y+6,g.bh*.58,w-130,b_(),{keep:1}); const s=g.w?200:236, t=y+6-s*.46; hand(X,t,s,0); rays(X,t,26,50,[-160,-125,-55,-20],y_(),10); }],
["T21","빨간 액자, 동그라미 화살표",()=>{ const g=G(), r=r_(), y=g.y[2], R0=g.w?82:86; rect(0,0,g.W,g.H,r); bg(W0,28,28,g.W-56,g.H-56); two({...g,mw:g.mw-30},b_(),r); if(!has("cta")) return; const o={keep:1,on:1}, z=g.w?140:134, m=g.mw-R0*2-70, f=fit("cta",z,m,o), L=g.cx-(f.w+36+R0*2)/2; text("cta",L+f.w/2,y-6,z,m,k_(),o); pill(L+f.w+36+R0,y-6,R0*2,R0*2,r); arrow(L+f.w+36+R0,y-6,R0*1.3,"#fff"); }],
["T22","검정 상자와 손가락",()=>{ const g=G(), k=k_(), h=g.w?112:132; rect(0,0,g.W,g.H,k); bg(y_(),24,24,g.W-48,g.H-48); text("l1",g.cx,g.y[0],g.s,g.mw-20,k,{on:1}); if(has("l2")){ rr(60,g.y[1]-h,g.W-120,h*2,30,k); text("l2",g.cx,g.y[1],g.s*.88,g.W-200,y_()); } lead("cta",g.cx,g.y[2]-6,g.w?145:138,g.mw-20,r_(),g.w?250:225,L=>hand(L-34,g.y[2]-16,g.w?200:185,90),{on:1}); }],
["T23","마우스로 콕, 파란 단추",()=>{ const g=G(); bg(c("#EAF0FF","l")); two(g,k_(),r_()); press(g,b_(),"#fff",y_(),1); }],
["T24","검색창을 누르는 손",()=>{ const g=G(), x=E.x, n=c("#14A44D","m"), y=g.y[0], h=g.w?190:210, D=h-36, X=g.W-40-h/2; bg(W0); if(has("l1")){ line(44,y-h/2,g.W-88,h,h/2,"#fff",n,15); text("l1",105,y,h*.64,g.W-390,k_(),{al:"left",keep:1}); pill(X,y,D,D,n); x.strokeStyle="#fff"; x.lineWidth=16; x.lineCap="round"; x.beginPath(); x.arc(X-10,y-12,34,0,7); x.moveTo(X+16,y+14); x.lineTo(X+38,y+36); x.stroke(); }
  text("l2",g.cx,g.y[1]+(g.w?18:12),g.s*.96,g.mw,r_(),{on:1}); if(has("l1")) hand(X,y+22,g.w?145:165,-18); go(g.cx,g.y[2],g.bw-80,g.bh,n,"#fff"); }],
["T25","빨간 판, 위아래 세모 줄",()=>{ const g=G(), x=E.x, w=c(U,"s"), y=!g.any?g.y:g.two&&has("cta")?g.w?[190,400,618]:[245,505,770]:g.w&&has("cta")?[270,270,600]:g.y; bg(r_()); const n=g.w?7:5; for(let i=-n;i<=n;i++){ const X=g.cx+i*86; tri(X,46,46,y_()); x.save(); x.translate(X,g.H-46); x.scale(1,-1); tri(0,0,46,y_()); x.restore(); } two({...g,y},"#fff",y_(),{on:1},g.w?185:212); go(g.cx,y[2],g.bw-90,g.w?150:165,"#fff",w); }]];
/* 지금 쓰는 T1 다음에 손가락·화살표 썸네일, 그다음 예전 틀 */
SQ.splice(1,0,...PT); WIDE.splice(1,0,...PT.map(([id,,f])=>[id,f]));

const KINDS={
  sq:{name:"썸네일 1:1",rec:"썸네일",keys:["l1","l2","cta"],px:300,list:SQ.map(([id,n,f,more])=>({id,n,W:1000,H:1000,f,more}))},
  wide:{name:"워프 썸네일",rec:"워프",keys:["l1","l2","cta"],px:360,list:WIDE.map(([id,f])=>({id,n:SQ.find(v=>v[0]===id)[1],W:1400,H:800,f}))},
  btn:{name:"버튼",rec:"버튼",keys:["d","e"],px:480,list:BTN.map(([id,n,H,f,one])=>({id,n,W:1080,H,f,one,old:OLD.includes(id)}))}};
const LABEL={l1:"윗줄",l2:"가운데 줄",cta:"행동 문구",d:"작은 안내 글",e:"버튼 글자",hd:"맨 윗줄",nm:"블로그 이름"};
const NM="pic_blog_name", nmOld=()=>{ try{ return localStorage.getItem(NM)||""; }catch(e){ return ""; } };   // 블로그 이름은 이 기기에만 기억한다

function draw(cv,fr,s,px){ const k=px?px/fr.W:1; cv.width=Math.round(fr.W*k); cv.height=Math.round(fr.H*k); const x=cv.getContext("2d"); x.scale(k,k); x.fillStyle="#fff"; x.fillRect(0,0,fr.W,fr.H);
  const w={}; for(const n in LABEL) w[n]=wordOf(s,n).replace(/\s+/g," ").trim();
  if(!Object.keys(w).some(n=>n!=="nm"&&w[n])) Object.assign(w,LABEL,w.nm?{nm:w.nm}:{});   // 아무것도 안 썼을 때는 줄 이름으로 모양만 보여 준다
  E={x,W:fr.W,H:fr.H,w,z:s.z,f:FONTS[s.font],pal:PALS[s.pal],ph:s.photo&&s.kind!=="btn"?{img:px?s.photo.sm:s.photo.lg,k:s.pk,pos:s.pp}:null}; fr.f(); }
/* 버튼 글자는 직접 고치기 전까지 썸네일 문구를 따라간다 */
function wordOf(s,n){ if(s.w[n]!=null) return s.w[n]; const t=k=>String(s.w[k]||"").trim();
  return n==="d"?s.kw||[t("l1"),t("l2")].filter(Boolean).join(" "):n==="e"?[t("l1"),t("cta")].filter(Boolean).join(" "):""; }

/* ── 화면 ── */
const h=s=>String(s??"").replace(/[&<>"]/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[m]));
const IOS=/iPhone|iPad/i.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1), PHONE=IOS||/Android/i.test(navigator.userAgent);
const STAR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1L3.2 9.6l6.1-.8z"/></svg>';
const drafts=new Map();   // 닫았다 다시 열어도 새로고침 전까지는 치던 글자가 남는다
let el=null, o=null, s=null, raf=0, idle=0, url="", cssReady=null, fontSeq=0, scrollY0=0, serial=0;
const keysOf=()=>(frame().more||{}).keys||kind().keys, labOf=k=>((frame().more||{}).lab||{})[k]||LABEL[k];
const q=x=>el.querySelector(x), kind=()=>KINDS[s.kind], frame=()=>kind().list.find(f=>f.id===s.fr[s.kind])||kind().list[0];

function fontCss(){ return cssReady||(cssReady=new Promise(done=>{ const l=document.createElement("link"); l.rel="stylesheet"; l.href="https://fonts.googleapis.com/css2?"+FONTS.filter(f=>f.g).map(f=>"family="+f.g).join("&")+"&display=swap"; l.onload=l.onerror=()=>done(); document.head.append(l); setTimeout(done,4000); })); }
/* 지금 글자에 쓰이는 글꼴 조각을 받아 둔다. 받는 동안은 기본 글꼴로 보이고, 다 받으면 다시 그린다 */
async function loadFont(){ await fontCss(); const f=FONTS[s.font], t=Object.keys(LABEL).map(n=>wordOf(s,n)).join("")+"한"; const one=f.css.split(",")[0];
  await Promise.race([Promise.all(f.ws.map(w=>document.fonts.load(`${w} 40px ${one}`,t).catch(()=>{}))),new Promise(r=>setTimeout(r,5000))]); }

function paint(){ cancelAnimationFrame(raf); raf=requestAnimationFrame(()=>{ if(!el) return; const f=frame();
    draw(q(".pm-big canvas"),f,s); q(".pm-big").style.setProperty("--r",f.W/f.H); q(".pm-big img").hidden=true;
    el.querySelectorAll(".pm-it").forEach(it=>draw(it.querySelector("canvas"),kind().list.find(x=>x.id===it.dataset.id),s,kind().px)); });
  clearTimeout(idle); idle=setTimeout(async()=>{ if(!el) return; const n=++serial; const b=await blob(); if(!el||n!==serial) return; URL.revokeObjectURL(url); url=URL.createObjectURL(b); const i=q(".pm-big img"); i.src=url; i.hidden=false; },350); }   // 길게 누르거나 오른쪽 단추로도 저장할 수 있게 진짜 그림을 얹는다
function update(){ serial++; paint(); const n=++fontSeq; loadFont().then(()=>{ if(el&&n===fontSeq) paint(); }); }
async function blob(){ const f=frame(), st={...s,w:{...s.w},z:{...s.z}}, cv=document.createElement("canvas"); await loadFont(); draw(cv,f,st); return new Promise((ok,no)=>cv.toBlob(b=>b?ok(b):no(new Error("그림을 만들지 못했습니다")),"image/png")); }

function fields(){ const one=s.kind==="btn"&&frame().one;
  q(".pm-fields").innerHTML=keysOf().map(k=>`<div class="pm-f"><label for="pm-${k}">${labOf(k)}${k==="d"&&one?' <span class="hint">이 틀에는 안 나옵니다</span>':""}</label><div class="pm-r"><input type="text" id="pm-${k}" data-w="${k}" value="${h(wordOf(s,k))}" autocomplete="off"><div class="pm-z" role="group" aria-label="${labOf(k)} 크기"><button data-z="${k}" data-by="-0.05" aria-label="${labOf(k)} 작게">−</button><span>${Math.round((s.z[k]||1)*100)}%</span><button data-z="${k}" data-by="0.05" aria-label="${labOf(k)} 크게">+</button></div></div></div>`).join("")
    +(frame().more?`<p class="hint">${frame().more.hint}</p>`:"")+`<p class="hint">줄을 비우면 그 줄은 빠집니다. '신청', '조회', '계산'은 넘어간 글에 그 기능이 있을 때만 쓰세요.</p>`; }
function gallery(){ const fav=o.fav, l=kind().list, sorted=[...l.filter(f=>fav.includes(f.id)),...l.filter(f=>!fav.includes(f.id))];
  const card=f=>`<div class="pm-it" data-id="${f.id}"><button class="pm-fr" data-fr="${f.id}" aria-label="${f.id} ${f.n}"><canvas></canvas><span><b>${f.id}</b> ${f.n}</span></button><button class="pm-star" data-star="${f.id}" title="별표로 앞에 고정">${STAR}</button></div>`, old=sorted.filter(f=>f.old&&!fav.includes(f.id)), open=!!s.old||old.some(f=>f.id===frame().id);
  q(".pm-gal").className="pm-gal k-"+s.kind; q(".pm-gal").innerHTML=sorted.filter(f=>!old.includes(f)).map(card).join("")+(old.length?`<button class="btn pm-more" data-do="old" aria-expanded="${open}">${open?"예전 모양 접기":`예전 모양 ${old.length}개 보기`}</button>`:"")+(open?old.map(card).join(""):""); marks(); }
function marks(){ const f=frame();
  el.querySelectorAll("[data-kind]").forEach(b=>{ b.classList.toggle("on",b.dataset.kind===s.kind); b.setAttribute("aria-pressed",b.dataset.kind===s.kind); });
  el.querySelectorAll(".pm-it").forEach(i=>{ i.classList.toggle("on",i.dataset.id===f.id); const st=o.fav.includes(i.dataset.id), b=i.querySelector(".pm-star"); b.classList.toggle("on",st); b.setAttribute("aria-label",`${i.dataset.id} 별표 ${st?"풀기":"달기"}`); });
  el.querySelectorAll("[data-pal]").forEach(b=>{ b.classList.toggle("on",+b.dataset.pal===s.pal); b.setAttribute("aria-pressed",+b.dataset.pal===s.pal); });
  q("[data-font]").value=s.font; q(".pm-name").textContent=`${f.id} ${f.n} · ${f.W}x${f.H}`; q(".pm-photo").hidden=s.kind==="btn"; q(".pm-phset").hidden=!s.photo; q("[data-ph=pk]").value=Math.round(s.pk*100); q("[data-ph=pp]").value=Math.round(s.pp*100); }
const say=(t,bad)=>{ const m=q(".pm-msg"); m.textContent=t; m.classList.toggle("bad",!!bad); };

async function setPhoto(file){ if(!file) return; if(s.kind==="btn"){ say("사진은 썸네일에만 넣을 수 있습니다.",1); return; }
  const st=s, u=URL.createObjectURL(file); try{ const im=new Image(); im.src=u; await im.decode(); const to=max=>{ const k=Math.min(1,max/Math.min(im.naturalWidth,im.naturalHeight),4000/Math.max(im.naturalWidth,im.naturalHeight)), v=document.createElement("canvas"); v.width=Math.max(1,Math.round(im.naturalWidth*k)); v.height=Math.max(1,Math.round(im.naturalHeight*k)); v.getContext("2d").drawImage(im,0,0,v.width,v.height); return v; };
    st.photo={lg:to(1400),sm:to(360)}; if(!el||s!==st) return; marks(); update(); say("사진을 바탕에 넣었습니다."); }
  catch(e){ if(el&&s===st) say("이 사진은 열 수 없습니다. JPG나 PNG 사진으로 해 주세요.",1); } finally{ URL.revokeObjectURL(u); } }

/* 복사하거나 저장한 틀을 그 글의 기록에 남긴다 */
function picked(){ if(!o.onPick) return ""; const f=frame(), k=kind(), w={}; keysOf().forEach(n=>w[n]=wordOf(s,n).trim());
  const r={"틀":f.id,"색":PALS[s.pal].id,"글꼴":FONTS[s.font].id,"문구":w}; if(s.photo&&s.kind!=="btn") r["사진"]=true; o.onPick(k.rec,r); return ` 이 글에 ${k.rec==="워프"?"워프 썸네일":k.rec} ${f.id} 로 적어 두었습니다.`; }
const fileName=()=>`${(o.file||"그림").replace(/[\\/:*?"<>|\s]+/g,"_").slice(0,40)}_${kind().rec}_${frame().id}.png`;
const blank=()=>{ if(keysOf().some(k=>k!=="nm"&&wordOf(s,k).trim())) return false; say("글자를 먼저 써 주세요.",1); return true; };
async function copy(){ if(blank()) return; say("복사하는 중…"); const b=blob();
  try{ if(!navigator.clipboard||!window.ClipboardItem) throw new Error("no clipboard"); await navigator.clipboard.write([new ClipboardItem({"image/png":b})]); say("그림을 복사했습니다. 네이버 글에 붙여넣으세요."+picked()); }
  catch(e){ console.warn(e); b.catch(()=>{}); say("이 브라우저에서는 그림 복사가 안 됩니다. '사진으로 저장'을 눌러 주세요.",1); } }
async function save(){ if(blank()) return; say("저장하는 중…");
  try{ const b=await blob(), name=fileName(), file=new File([b],name,{type:"image/png"});
    if(IOS&&navigator.canShare&&navigator.canShare({files:[file]})){ try{ await navigator.share({files:[file]}); }catch(e){ if(e.name==="AbortError"){ say("저장을 그만두었습니다."); return; } throw e; } say("창에서 '이미지 저장'을 누르면 사진에 들어갑니다."+picked()); return; }
    const a=document.createElement("a"), u=URL.createObjectURL(b); a.href=u; a.download=name; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u),60000);
    say((PHONE?"사진을 내려받았습니다. 갤러리에 안 보이면 큰 그림을 길게 눌러 저장하세요.":"사진을 내려받았습니다.")+picked()); }
  catch(e){ console.warn(e); say("저장하지 못했습니다. 큰 그림을 길게 누르거나 오른쪽 단추로 저장해 주세요.",1); } }

function shuffle(){ const l=kind().list.filter(f=>f.id!==frame().id&&!f.old), ps=PALS.map((_,i)=>i).filter(i=>i!==s.pal); s.fr[s.kind]=l[Math.floor(Math.random()*l.length)].id; s.pal=ps[Math.floor(Math.random()*ps.length)]; fields(); marks(); update(); say(""); }

function onClick(ev){ const t=ev.target.closest("button"); if(!t) return; const d=t.dataset;
  if(d.kind){ s.kind=d.kind; fields(); gallery(); update(); say(""); }
  else if(d.fr){ s.fr[s.kind]=d.fr; fields(); marks(); update(); say(""); }
  else if(d.star){ o.fav=o.fav.includes(d.star)?o.fav.filter(x=>x!==d.star):[...o.fav,d.star]; o.onFav&&o.onFav(o.fav); gallery(); update(); const b=q(`[data-star="${d.star}"]`); b&&b.focus({preventScroll:true}); }
  else if(d.pal){ s.pal=+d.pal; marks(); update(); }
  else if(d.z){ s.z[d.z]=Math.round(Math.min(1.2,Math.max(.6,(s.z[d.z]||1)+ +d.by))*100)/100; t.parentNode.querySelector("span").textContent=Math.round(s.z[d.z]*100)+"%"; update(); }
  else if(d.do==="copy") copy(); else if(d.do==="save") save(); else if(d.do==="mix") shuffle(); else if(d.do==="close") close();
  else if(d.do==="old"){ if(t.getAttribute("aria-expanded")==="true"){ s.old=0; if(frame().old&&!o.fav.includes(frame().id)){ s.fr[s.kind]=kind().list[0].id; fields(); } } else s.old=1; gallery(); update(); }
  else if(d.do==="pick") q("input[type=file]").click(); else if(d.do==="nophoto"){ s.photo=null; marks(); update(); say(""); } }
function onInput(ev){ const d=ev.target.dataset;
  if(d.w){ s.w[d.w]=ev.target.value; if(d.w==="nm") try{ localStorage.setItem(NM,s.w.nm.trim()); }catch(e){} update(); say(""); }
  else if(d.ph){ s[d.ph]=ev.target.value/100; update(); }
  else if(d.font!=null){ s.font=+ev.target.value; update(); }
  else if(ev.target.type==="file"){ setPhoto(ev.target.files[0]); ev.target.value=""; } }
const shown=()=>el&&el.getClientRects().length>0;
function onPaste(ev){ if(!shown()) return; const it=[...((ev.clipboardData||{}).items||[])].find(i=>i.kind==="file"&&i.type.startsWith("image/")); if(!it) return; ev.preventDefault(); ev.stopImmediatePropagation(); setPhoto(it.getAsFile()); }
function onKey(ev){ if(ev.key==="Escape"&&!ev.isComposing){ ev.preventDefault(); close(); return; } if(ev.altKey&&ev.code==="KeyQ"){ ev.preventDefault(); ev.stopImmediatePropagation(); return; }
  if(ev.key!=="Tab") return; const f=[...el.querySelectorAll("button,input,select")].filter(x=>x.offsetParent); if(!f.length) return; const a=f[0], z=f[f.length-1];   // 탭 키가 뒤 화면으로 새지 않게
  if(ev.shiftKey&&document.activeElement===a){ ev.preventDefault(); z.focus(); } else if(!ev.shiftKey&&document.activeElement===z){ ev.preventDefault(); a.focus(); } }
const onPop=()=>shut();   // 휴대폰 뒤로 가기는 이 화면만 닫는다

function open(opt){ if(el) return; o={fav:[],...opt,fav:[...(opt.fav||[])]};
  const sv=o.saved||{}, w=o.words||{}, base=JSON.stringify([w.l1||"",w.l2||"",w.cta||""]), id=n=>Math.max(0,n);
  s=drafts.get(o.id); if(!s||s.base!==base){ const last=[sv["썸네일"],sv["워프"]].filter(Boolean).sort((a,b)=>String(b["때"]||"").localeCompare(String(a["때"]||"")))[0], look=last||sv["버튼"]||{};
    const same=r=>r&&r["기준"]===base&&r["문구"]?r["문구"]:{}, t={l1:w.l1||"",l2:w.l2||"",cta:w.cta||"",...same(last)}, b=same(sv["버튼"]), fr=(k,d)=>KINDS[k].list.some(f=>f.id===(sv[KINDS[k].rec]||{})["틀"])?sv[KINDS[k].rec]["틀"]:d;
    s={kind:"sq",base,kw:w.kw||"",w:{l1:t.l1,l2:t.l2,cta:t.cta,hd:t.hd||"",nm:t.nm!=null?t.nm:nmOld(),...(b.d!=null?{d:b.d}:{}),...(b.e!=null?{e:b.e}:{})},z:{},fr:{sq:fr("sq","T1"),wide:fr("wide","T1"),btn:fr("btn","B4")},pal:id(PALS.findIndex(p=>p.id===look["색"])),font:id(FONTS.findIndex(f=>f.id===look["글꼴"])),photo:null,pk:.55,pp:.5}; drafts.set(o.id,s); }
  if(o.onPick){ const pick=o.onPick; o.onPick=(k,r)=>pick(k,{...r,"기준":base}); }
  const kinds=o.kinds||Object.keys(KINDS), into=o.into; if(!kinds.includes(s.kind)) s.kind=kinds[0];
  el=document.createElement("div"); el.className=into?"pm pm-in":"pm"; if(!into){ el.setAttribute("role","dialog"); el.setAttribute("aria-modal","true"); } el.setAttribute("aria-label","그림 고치기");
  el.innerHTML=(into?"":`<div class="pm-top"><h2>그림 고치기${o.title?` <span>${h(o.title)}</span>`:""}</h2><button class="btn" data-do="close">닫기</button></div>`)+`
  <div class="pm-body"><div class="pm-stage">${kinds.length>1?`<div class="seg pm-kinds">${kinds.map(k=>`<button data-kind="${k}">${KINDS[k].name}</button>`).join("")}</div>`:""}
    <div class="pm-view"><div class="pm-big"><canvas></canvas><img alt="지금 고른 그림" hidden></div></div><div class="pm-name"></div>
    <div class="pm-acts"><p class="pm-msg" role="status"></p><div><button class="btn pri" data-do="copy">그림 복사</button><button class="btn" data-do="save">사진으로 저장</button><button class="btn" data-do="mix">다른 틀로 섞기</button></div></div></div>
  <div class="pm-side"><div class="card pm-fields"></div>
    <div class="card"><div class="pm-lb">색</div><div class="pm-pals">${PALS.map((p,i)=>`<button data-pal="${i}"><i>${(p.m?[p.m,p.s,p.y]:["#fff","#c9ccd3","#fff"]).map(x=>`<u style="background:${x}"></u>`).join("")}</i>${p.id}</button>`).join("")}</div>
      <label class="pm-lb" for="pm-font">글꼴</label><select id="pm-font" data-font>${FONTS.map((f,i)=>`<option value="${i}">${f.id}</option>`).join("")}</select>
      <div class="pm-photo"><div class="pm-lb">바탕 사진</div><div class="pm-r"><button class="btn" data-do="pick">사진 고르기</button><span class="hint">${PHONE?"내 사진에서 고릅니다.":"복사한 사진은 Ctrl+V 로 바로 들어갑니다."}</span></div><input type="file" accept="image/*" hidden>
        <div class="pm-phset" hidden><label>사진 진하게<input type="range" min="10" max="100" data-ph="pk"></label><label>사진 위치<input type="range" min="0" max="100" data-ph="pp"></label><button class="btn" data-do="nophoto">사진 빼기</button></div></div></div>
    <div class="card"><div class="pm-lb">틀 <span class="hint">누르면 크게 보입니다. 별표를 달면 앞에 고정됩니다.</span></div><div class="pm-gal"></div></div></div></div>`;
  el.onclick=onClick; el.oninput=onInput; scrollY0=window.scrollY; (into||document.body).append(el); window.addEventListener("paste",onPaste,true);
  if(into){ const top=()=>el&&el.style.setProperty("--top",document.querySelector("header").offsetHeight+"px"); top(); o.top=top; window.addEventListener("resize",top); fields(); gallery(); update(); return; }
  document.documentElement.classList.add("pm-on"); window.addEventListener("keydown",onKey,true); history.pushState({pm:1},""); window.addEventListener("popstate",onPop);
  fields(); gallery(); update(); q("[data-do=close]").focus({preventScroll:true}); }
function shut(){ if(!el) return; const done=o.onClose, inside=o.into; if(o.top) window.removeEventListener("resize",o.top); clearTimeout(idle); cancelAnimationFrame(raf); serial++; window.removeEventListener("paste",onPaste,true); window.removeEventListener("keydown",onKey,true); window.removeEventListener("popstate",onPop); el.remove(); el=null; URL.revokeObjectURL(url); url=""; document.documentElement.classList.remove("pm-on"); if(done) done(); if(inside) return;
  const y=scrollY0, keep=()=>window.scrollTo(0,y); keep(); window.addEventListener("scroll",keep,{once:true}); setTimeout(()=>window.removeEventListener("scroll",keep),300); }   // 뒤로 가기가 주소의 #inflow 자리로 화면을 옮겨서, 보던 자리로 되돌린다
function close(){ if(history.state&&history.state.pm) history.back(); else shut(); }
return {open,shut,KINDS,PALS,FONTS};
})();
