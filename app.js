(function(){
"use strict";
var VIEWER=!!window.VIEWER; /* 남자친구용 보기 전용 앱이면 true */
var KEY="cycle-v2", DAY=86400000;
var FLOWS=["아주 적음","적음","보통","많음"];
var SYMPTOMS=["복통","두통","요통","피로","붓기","가슴 통증","여드름","식욕 증가","예민함","우울감"];
var SUPS=["종합비타민","비타민C","비타민D","오메가3","철분"];
var PROTECT=["콘돔","피임약","질외사정","사후피임약","안 함"];
var SNOTE=["복통","출혈","통증","기타"];
var TAGS=["식욕 변화","감정 기복","부정출혈","분비물 변화","복통"];
var CATS=[["period","생리"],["sup","영양제"],["sex","성관계"],["memo","메모"]];
var WD=["일","월","화","수","목","금","토"];
var HEART='<svg class="heart" viewBox="0 0 10 10"><path d="M5 9S.5 6.2.5 3.3A2.3 2.3 0 0 1 5 2.4a2.3 2.3 0 0 1 4.5.9C9.5 6.2 5 9 5 9z"/></svg>';

function pad(n){return n<10?"0"+n:""+n}
function key(y,m,d){return y+"-"+pad(m+1)+"-"+pad(d)}
function parse(k){var a=k.split("-");return Date.UTC(+a[0],+a[1]-1,+a[2])}
function fmt(ms){var d=new Date(ms);return key(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())}
function add(k,n){return fmt(parse(k)+n*DAY)}
function diff(a,b){return Math.round((parse(a)-parse(b))/DAY)}
function md(k){var a=k.split("-");return (+a[1])+"월 "+(+a[2])+"일"}
function ymd(k){return k.replace(/-/g,".")}
function esc(s){return String(s||"").replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
var now=new Date(), TODAY=key(now.getFullYear(),now.getMonth(),now.getDate());

function sample(){
  var s={days:{},sample:true}, gaps=[29,28,31,27,30,29,33,28,29,30,27,29,28,30], lens=[5,4,5,6,5], st=add(TODAY,-14), i, j;
  for(i=0;i<=gaps.length;i++){
    var n=lens[i%lens.length];
    for(j=0;j<n;j++) s.days[add(st,j)]={period:true,flow:j===1?"많음":j>=n-1?"적음":"보통"};
    s.days[st].sym=["복통","피로"];
    if(i<gaps.length) st=add(st,-gaps[gaps.length-1-i]);
  }
  function put(k,o){var r=s.days[k]=s.days[k]||{}; for(var x in o) r[x]=o[x]}
  put(add(TODAY,-6),{sex:true,protect:"콘돔"}); put(add(TODAY,-24),{sex:true,protect:"콘돔",snote:["복통"]});
  put(add(TODAY,-3),{sup:["종합비타민","오메가3"]}); put(add(TODAY,-2),{sup:["종합비타민"]});
  put(add(TODAY,-19),{tags:["부정출혈"],memo:"오후에 소량, 하루 만에 멈춤"});
  return s;
}
var state;
if(!VIEWER) try{state=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!state||!state.days) state=VIEWER?{days:{}}:sample();
Object.keys(state.days).forEach(function(k){var t=state.days[k].tags; if(t){var i=t.indexOf("이유 모를 복통"); if(i>=0){ if(t.indexOf("복통")<0) t[i]="복통"; else t.splice(i,1); }}});
function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){} queuePush()}

var partner=false, openKey=null, sheetView=null, M={}, S={};

/* ---- 남자친구 화면 ----
   남자친구에게 보이는 것은 모두 buildShare()가 만든 자료에서만 나온다(미리보기도, 실제로 보내는 것도 같다).
   넣는 것: PV.from 이후의 날짜 중 버튼으로 고른 기록(생리양·증상, 영양제, 피임 방법·특이사항)과 예정·가임기·배란 표시.
   넣지 않는 것: 메모 항목 전체, 직접 적은 글, PV.from 이전의 모든 기록, 주기 수치. */
var PV={from:"2026-07-01"};
var V=null; /* 남자친구 화면에 쓰는 자료. 내 화면일 때는 null */
function buildShare(){
  var from=PV.from, days={}, marks={}, starts=[];
  Object.keys(state.days).forEach(function(k){
    if(k<from) return; var r=state.days[k], o={};
    if(r.period){o.period=true; if(r.flow) o.flow=r.flow; if(r.sym&&r.sym.length) o.sym=r.sym.slice()}
    if(r.sup&&r.sup.length) o.sup=r.sup.slice();
    if(r.sex){o.sex=true; if(r.protect) o.protect=r.protect; if(r.snote&&r.snote.length) o.snote=r.snote.slice()}
    if(Object.keys(o).length) days[k]=o;
  });
  Object.keys(M).sort().forEach(function(k){ if(k<from) return; var m=M[k], c=(m.p?"p":"")+(m.e?"e":"")+(m.f?"f":"")+(m.o?"o":""); if(c) marks[k]=c });
  S.eps.forEach(function(e){ if(e.start>=from) starts.push(e.start) });
  return {v:1,from:from,days:days,marks:marks,starts:starts};
}
function expand(p){
  if(!p||typeof p.days!=="object"||typeof p.marks!=="object"||!/^\d{4}-\d{2}-\d{2}$/.test(p.from)) return null;
  var marks={}; Object.keys(p.marks).forEach(function(k){var o={},c=String(p.marks[k]); for(var i=0;i<c.length;i++) o[c.charAt(i)]=true; marks[k]=o});
  return {from:p.from,days:p.days,marks:marks,starts:(p.starts||[]).slice().sort(),at:p.at||null};
}
function dayOf(k){return V?V.days[k]:state.days[k]}
function markOf(k){return V?V.marks[k]:M[k]}
function cdOf(k){
  if(V){var c=null; V.starts.forEach(function(x){if(x<=k) c=x}); return c?diff(k,c)+1:null}
  var ep=epAt(k); return ep?diff(k,ep.start)+1:null;
}

/* ---- 주기 계산 ----
   1) 생리로 기록한 날을 묶어 한 번의 생리로 본다(중간에 이틀까지 비어도 같은 생리).
   2) 최근 12번의 주기 중 유난히 길거나 짧은 주기(가운데 값에서 8일 넘게 차이, 또는 15~60일 밖)는 계산에서 뺀다.
   3) 남은 주기를 최근일수록 더 무겁게 평균 낸다. 흩어진 정도는 예상 범위와 가임기 폭에 반영한다. */
function wstats(arr){
  if(!arr.length) return null;
  var sw=0,sx=0,i,w,n=arr.length;
  for(i=0;i<n;i++){w=Math.pow(0.85,n-1-i);sw+=w;sx+=w*arr[i]}
  var mean=sx/sw, sv=0;
  for(i=0;i<n;i++){w=Math.pow(0.85,n-1-i);sv+=w*(arr[i]-mean)*(arr[i]-mean)}
  return {mean:mean,sd:Math.sqrt(sv/sw)};
}
function median(a){var b=a.slice().sort(function(x,y){return x-y}),h=b.length>>1;return b.length%2?b[h]:(b[h-1]+b[h])/2}
function compute(){
  var pd=Object.keys(state.days).filter(function(k){return state.days[k].period}).sort(), eps=[], i, j;
  pd.forEach(function(k){var e=eps[eps.length-1]; if(e&&diff(k,e.last)<=3) e.last=k; else eps.push({start:k,last:k})});
  eps.forEach(function(e,idx){e.len=diff(e.last,e.start)+1; if(idx<eps.length-1){e.cycle=diff(eps[idx+1].start,e.start); e.out=e.cycle<15||e.cycle>60}});
  var withCycle=eps.filter(function(e){return e.cycle&&!e.out}), recent=withCycle.slice(-12);
  if(recent.length>=4){var med=median(recent.map(function(e){return e.cycle})); recent.forEach(function(e){if(Math.abs(e.cycle-med)>8) e.out=true})}
  var good=withCycle.filter(function(e){return !e.out}), used=good.slice(-12).map(function(e){return e.cycle});
  var ws=wstats(used), mean=ws?ws.mean:28, sd=used.length>=3?Math.max(1,ws.sd):3;
  var lastEp=eps[eps.length-1], ongoing=lastEp&&diff(TODAY,lastEp.last)<=1;
  var lenArr=eps.filter(function(e){return !(ongoing&&e===lastEp)}).slice(-12).map(function(e){return e.len});
  var ls=wstats(lenArr), len=ls?Math.max(1,Math.round(ls.mean)):5;
  var widen=Math.min(3,Math.max(0,Math.round(sd-2)));

  M={};
  function mark(k,c){(M[k]=M[k]||{})[c]=true}
  function fertile(nextStart,w){var ov=add(nextStart,-14); for(var q=-5-w;q<=1+w;q++) mark(add(ov,q),"f"); mark(ov,"o")}
  pd.forEach(function(k){mark(k,"p")});
  eps.forEach(function(e,idx){if(idx>0&&!eps[idx-1].out) fertile(e.start,0)});
  var next=null;
  if(lastEp){
    if(ongoing) for(j=diff(lastEp.last,lastEp.start)+1;j<len;j++){var k2=add(lastEp.start,j); if(k2>TODAY) mark(k2,"e")}
    for(i=1;i<=14;i++){var st=add(lastEp.start,Math.round(i*mean)); if(i===1) next=st; for(j=0;j<len;j++) mark(add(st,j),"e"); fertile(st,widen)}
  }
  Object.keys(M).forEach(function(k){var m=M[k]; if(m.p){delete m.e;delete m.f;delete m.o} else if(m.e){delete m.f;delete m.o}});
  function plain(n){var a=good.slice(-n).map(function(e){return e.cycle}); return a.length?a.reduce(function(x,y){return x+y},0)/a.length:null}
  S={eps:eps,mean:mean,sd:sd,len:len,lenMean:ls?ls.mean:null,next:next,widen:widen,count:good.length,used:used.length,
     a3:plain(3),a6:plain(6),a12:plain(12),all:plain(999),ongoing:ongoing};
}
function cls(k){var m=markOf(k); if(!m) return ""; return m.p?"p":m.e?"e":m.f?"f":""}
function epAt(k){var c=null; S.eps.forEach(function(e){if(e.start<=k) c=e}); return c}

/* ---- 화면 ---- */
var scroller=document.getElementById("scroller"), app=document.getElementById("app"), sheet=document.getElementById("sheet");
function renderStatus(){
  var h=document.getElementById("st1"), p=document.getElementById("st2"); if(!h||VIEWER) return;
  if(!S.eps.length){h.textContent="첫 기록을 남겨보세요"; p.textContent="날짜를 눌러 그날 있었던 일을 기록해요"; return}
  var m=M[TODAY]||{}, cur=epAt(TODAY);
  if(m.p){h.innerHTML="생리 <b>"+(diff(TODAY,cur.start)+1)+"일째</b>"}
  else{var n=diff(S.next,TODAY); h.innerHTML=n>0?"다음 생리까지 <b>"+n+"일</b>":n===0?"<b>오늘</b> 생리 예정":"예정일에서 <b>"+(-n)+"일</b> 지남"}
  p.textContent=md(S.next)+" 예정 · 평균 주기 "+S.mean.toFixed(1)+"일"+(m.o?" · 오늘 배란 예정":m.f?" · 지금 가임기":"");
}
function renderNote(){
  var n=document.getElementById("note");
  if(VIEWER){n.hidden=true; var vi=document.getElementById("vinfo"); if(vi){var d=V&&V.at?new Date(V.at):null; vi.textContent=d?(d.getMonth()+1)+"월 "+d.getDate()+"일 "+pad(d.getHours())+":"+pad(d.getMinutes())+" 업데이트":""}}
  else if(partner){n.hidden=false;n.innerHTML="<span>남자친구에게 보이는 화면 미리보기 (보기 전용)</span>"}
  else if(state.sample){n.hidden=false;n.innerHTML='<span>지금 보이는 건 예시 기록이에요</span><button data-act="clear">지우고 시작하기</button>'}
  else n.hidden=true;
}
function renderCal(){
  var html="", y0=now.getFullYear(), m0=now.getMonth();
  for(var off=-42;off<=12;off++){
    var dt=new Date(y0,m0+off,1), y=dt.getFullYear(), m=dt.getMonth(), first=dt.getDay(), count=new Date(y,m+1,0).getDate();
    if(V&&key(y,m,count)<V.from) continue;
    html+='<section class="month" id="m'+y+"-"+m+'"><div class="mhead"><span class="m">'+(m+1)+'월</span><span class="y">'+y+'</span></div><div class="grid">';
    for(var b=0;b<first;b++) html+="<span></span>";
    for(var d=1;d<=count;d++){
      var k=key(y,m,d), c=cls(k), wd=(first+d-1)%7, cl="d";
      var label="";
      if(c){cl+=" "+c; var st0=cls(add(k,-1))!==c; if(wd===0||d===1||st0) cl+=" l"; if(wd===6||d===count||cls(add(k,1))!==c) cl+=" r";
        if(st0||d===1) label=c==="p"?"생리":c==="e"?"예정":"가임기";}
      var mk=markOf(k);
      if(mk&&mk.o){label="배란"; cl+=" o"}
      if(k===TODAY) cl+=" t"; if(k>TODAY) cl+=" future";
      var r=dayOf(k), marks="";
      if(r){ if(r.sex) marks+=HEART; if(r.sup&&r.sup.length) marks+='<i class="dot sup"></i>';
        if(r.memo||r.pmemo||r.sexMemo||(r.tags&&r.tags.length)||(r.sym&&r.sym.length)) marks+='<i class="dot"></i>'; }
      html+='<button class="'+cl+'" data-k="'+k+'" aria-label="'+md(k)+'"><span class="n">'+d+'</span><span class="marks">'+marks+'</span><span class="band">'+label+'</span></button>';
    }
    for(var t=(first+count)%7;t>0&&t<7;t++) html+="<span></span>";
    html+="</div></section>";
  }
  var keep=scroller.scrollTop; scroller.innerHTML=html; scroller.scrollTop=keep;
}
function goToday(smooth){
  var el=document.getElementById("m"+now.getFullYear()+"-"+now.getMonth()); if(!el) return;
  scroller.scrollTo({top:el.offsetTop-scroller.offsetTop,behavior:smooth?"smooth":"auto"});
}
function f1(x){return x==null?"–":x.toFixed(1)}
function renderStats(){
  var el=document.getElementById("stats");
  if(S.eps.length<2){el.innerHTML='<p class="fine" style="margin-top:20px">생리를 두 번 이상 기록하면 주기 수치가 여기에 나와요.</p>';return}
  var reg=S.sd<=2?"규칙적":S.sd<=4?"보통":"불규칙", r=Math.max(1,Math.round(S.sd)), ov=add(S.next,-14);
  var h='<div class="cards">'
    +'<div class="card"><small>평균 주기</small><strong>'+S.mean.toFixed(1)+'일</strong><em>최근 '+S.used+'회, 최근일수록 더 반영</em></div>'
    +'<div class="card"><small>주기 변동</small><strong>±'+S.sd.toFixed(1)+'일</strong><em>'+reg+'</em></div>'
    +'<div class="card"><small>평균 생리 기간</small><strong>'+f1(S.lenMean)+'일</strong><em>첫날부터 마지막 날까지</em></div>'
    +'<div class="card"><small>기록된 주기</small><strong>'+S.count+'회</strong><em>'+ymd(S.eps[0].start)+'부터</em></div></div>';
  h+='<h2>다음 예정</h2>'
    +'<div class="kv"><span>생리 시작</span><b>'+md(S.next)+'<i>'+md(add(S.next,-r))+' ~ '+md(add(S.next,r))+' 사이일 가능성이 커요</i></b></div>'
    +'<div class="kv"><span>배란 예정</span><b>'+md(ov)+'</b></div>'
    +'<div class="kv"><span>가임기</span><b>'+md(add(ov,-5-S.widen))+' ~ '+md(add(ov,1+S.widen))+'</b></div>';
  h+='<h2>기간별 평균 주기</h2><div class="avgs">'
    +'<div><small>최근 3회</small><b>'+f1(S.a3)+'</b></div><div><small>최근 6회</small><b>'+f1(S.a6)+'</b></div>'
    +'<div><small>최근 12회</small><b>'+f1(S.a12)+'</b></div><div><small>전체</small><b>'+f1(S.all)+'</b></div></div>';
  h+='<h2>주기 기록</h2><table class="tbl"><tr><th>시작일</th><th>생리</th><th>주기</th></tr>';
  S.eps.slice().reverse().forEach(function(e){
    var cell;
    if(e.cycle){var w=Math.max(8,Math.min(100,(e.cycle-15)/30*100)); cell='<div class="bar'+(e.out?" out":"")+'"><i style="width:'+w+'%"></i>'+e.cycle+'일'+(e.out?' <small>계산 제외</small>':'')+'</div>'}
    else cell='<div class="bar"><small>진행 중 · '+(diff(TODAY,e.start)+1)+'일째</small></div>';
    h+='<tr><td>'+ymd(e.start)+'</td><td>'+e.len+'일</td><td>'+cell+'</td></tr>';
  });
  h+='</table><p class="fine">예측은 최근 12번의 주기를 최근일수록 더 무겁게 평균 내서 계산해요. 유난히 길거나 짧았던 주기는 빼고, 주기가 들쭉날쭉할수록 예상 범위와 가임기를 넓게 잡아요. 배란일은 다음 생리 예정일 14일 전으로 추정하며 참고용이에요.</p>';
  el.innerHTML=h;
}
function chips(list,isOn,act){return list.map(function(x){return '<button class="chip'+(isOn(x)?" on":"")+'" data-act="'+act+'" data-v="'+x+'">'+x+"</button>"}).join("")}
function inList(a){return function(x){return (a||[]).indexOf(x)>=0}}
function has(r,c){return c==="period"?!!r.period:c==="sup"?!!(r.sup&&r.sup.length):c==="sex"?!!r.sex:!!(r.memo||(r.tags&&r.tags.length))}
function summary(r,c){
  var a=c==="period"?[r.flow].concat(r.sym||[],[r.pmemo]):c==="sup"?(r.sup||[]):c==="sex"?[r.protect].concat(r.snote||[],[r.sexMemo]):(r.tags||[]).concat([r.memo]);
  return a.filter(Boolean).join(", ");
}
function norm(r){
  if(r.flow||(r.sym&&r.sym.length)||r.pmemo) r.period=true; else delete r.period;
  if(r.protect||(r.snote&&r.snote.length)||r.sexMemo) r.sex=true; else delete r.sex;
}
function renderSheet(){
  var k=openKey; if(!k) return;
  var r=dayOf(k)||{}, m=markOf(k)||{}, cd=cdOf(k), ctx=[], v=sheetView, h;
  if(cd&&cd<=60) ctx.push("주기 "+cd+"일째");
  if(m.e) ctx.push("생리 예정"); if(m.o) ctx.push("배란 예정일"); else if(m.f) ctx.push("가임기");
  var date=md(k)+" "+WD[new Date(parse(k)).getUTCDay()]+"요일";
  if(v&&!V&&k<=TODAY){
    var name=CATS.filter(function(c){return c[0]===v})[0][1];
    h='<header><button class="pill" data-act="back">‹ 뒤로</button><div class="mid"><h2 id="shTitle">'+name+'</h2><p class="ctx">'+date+'</p></div><button class="pill" data-act="close">완료</button></header>';
    if(v==="period") h+='<div class="sec"><h3>생리양</h3><div class="row">'+chips(FLOWS,function(x){return r.flow===x},"flow")+'</div>'
      +'<h3>증상</h3><div class="row">'+chips(SYMPTOMS,inList(r.sym),"sym")+'</div>'
      +'<textarea id="taP" data-f="pmemo" placeholder="생리 관련 메모">'+esc(r.pmemo)+'</textarea></div>';
    if(v==="sup") h+='<div class="sec"><div class="row">'+chips(SUPS,inList(r.sup),"sup")+'</div></div>';
    if(v==="sex") h+='<div class="sec"><h3>피임 방법</h3><div class="row">'+chips(PROTECT,function(x){return r.protect===x},"protect")+'</div>'
      +'<h3>특이사항 (없으면 비워두기)</h3><div class="row">'+chips(SNOTE,inList(r.snote),"snote")+'</div>'
      +'<textarea id="taS" data-f="sexMemo" placeholder="특이사항 메모">'+esc(r.sexMemo)+'</textarea></div>';
    if(v==="memo") h+='<div class="sec"><h3>갑작스러운 증상</h3><div class="row">'+chips(TAGS.concat((r.tags||[]).filter(function(x){return TAGS.indexOf(x)<0})),inList(r.tags),"tag")+'</div>'
      +'<textarea id="taM" data-f="memo" placeholder="그 밖에 적어둘 것">'+esc(r.memo)+'</textarea></div>';
    if(has(r,v)) h+='<div class="sec"><div class="hd"><span></span><button data-act="rm" data-v="'+v+'">이 날의 '+name+' 기록 지우기</button></div></div>';
  }else{
    h='<header><div><h2 id="shTitle">'+date+'</h2><p class="ctx">'+(ctx.join(" · ")||"&nbsp;")+'</p></div><button class="pill" data-act="close">완료</button></header>';
    if(V){
      var any=false; h+='<div class="sec ro">';
      CATS.forEach(function(c){var t=summary(r,c[0]); if(has(r,c[0])){any=true;h+="<p><span>"+c[1]+"</span> "+esc(t||"기록됨")+"</p>"}});
      if(!any) h+="<p>이 날은 기록이 없어요.</p>";
      h+="</div>";
    }else if(k>TODAY){
      h+='<div class="sec ro">아직 오지 않은 날이에요. 기록은 당일부터 남길 수 있어요.</div>';
    }else{
      h+='<div class="menu">'+CATS.map(function(c){return '<button class="item" data-act="go" data-v="'+c[0]+'"><b>'+c[1]+'</b><span>'+esc(summary(r,c[0]))+'</span><i>›</i></button>'}).join("")+"</div>";
    }
    if(m.f||m.o) h+='<p class="fine">배란일과 가임기는 추정이에요. 피임 판단에는 쓰지 마세요.</p>';
  }
  sheet.innerHTML=h;
}
function refresh(){
  if(!VIEWER){compute(); V=partner?expand(JSON.parse(JSON.stringify(buildShare()))):null}
  renderStatus();renderNote();renderCal(); if(!VIEWER) renderStats(); renderSheet();
}
function openSheet(k){openKey=k;sheetView=null;renderSheet();app.classList.add("open")}
function closeSheet(){
  if(openKey&&!VIEWER){var r=state.days[openKey]; if(r&&!Object.keys(r).some(function(x){var v=r[x];return Array.isArray(v)?v.length:v})) delete state.days[openKey]; save()}
  openKey=null;sheetView=null;app.classList.remove("open");refresh();
}
function rec(){ if(state.sample) delete state.sample; return state.days[openKey]=state.days[openKey]||{} }
function toggle(r,f,v){r[f]=r[f]||[]; var i=r[f].indexOf(v); if(i>=0) r[f].splice(i,1); else r[f].push(v)}

scroller.addEventListener("click",function(e){var b=e.target.closest("[data-k]"); if(b) openSheet(b.dataset.k)});
document.getElementById("veil").addEventListener("click",closeSheet);
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&openKey) closeSheet()});
document.getElementById("btnToday").addEventListener("click",function(){setTab("cal");goToday(true)});
function setTab(){}
if(!VIEWER){
document.getElementById("btnPartner").addEventListener("click",function(){
  partner=!partner;this.setAttribute("aria-pressed",partner);
  var hideStats=partner; document.getElementById("tabStats").hidden=hideStats; app.classList.toggle("nostats",hideStats); if(hideStats) setTab("cal");
  if(openKey) closeSheet(); else refresh();
  goToday(false);
});
document.getElementById("note").addEventListener("click",function(e){ if(e.target.dataset.act==="clear"){state={days:{}};save();refresh()} });
setTab=function(t){
  document.getElementById("viewCal").hidden=t!=="cal"; document.getElementById("viewStats").hidden=t!=="stats";
  document.getElementById("tabCal").setAttribute("aria-selected",t==="cal"); document.getElementById("tabStats").setAttribute("aria-selected",t==="stats");
};
document.getElementById("tabCal").addEventListener("click",function(){setTab("cal")});
document.getElementById("tabStats").addEventListener("click",function(){setTab("stats")});
}
sheet.addEventListener("input",function(e){var f=e.target.dataset.f; if(f&&!V){var r=rec(); r[f]=e.target.value; norm(r); save()}});
sheet.addEventListener("click",function(e){
  var b=e.target.closest("[data-act]"); if(!b) return;
  var a=b.dataset.act, v=b.dataset.v, r;
  if(a==="close"){closeSheet();return}
  if(V) return;
  if(a==="go"||a==="back"){sheetView=a==="go"?v:null; renderSheet(); sheet.scrollTop=0; return}
  r=rec();
  if(a==="rm"){ if(v==="period"){delete r.flow;delete r.sym;delete r.pmemo} else if(v==="sex"){delete r.protect;delete r.snote;delete r.sexMemo} else if(v==="sup"){delete r.sup} else {delete r.tags;delete r.memo} }
  else if(a==="flow") r.flow=r.flow===v?null:v;
  else if(a==="protect") r.protect=r.protect===v?null:v;
  else if(a==="sym") toggle(r,"sym",v);
  else if(a==="sup") toggle(r,"sup",v);
  else if(a==="snote") toggle(r,"snote",v);
  else if(a==="tag") toggle(r,"tags",v);
  norm(r); save();
  var top=sheet.scrollTop; refresh(); sheet.scrollTop=top;
});

if(!VIEWER){
// 기록 가져오기: "2023-05-29 많음" 같은 줄을 읽어 그 날짜의 생리 기록으로 넣는다. 기록 내용은 폰에만 저장된다.
document.getElementById("impBtn").addEventListener("click",function(){
  var ta=document.getElementById("impText"), msg=document.getElementById("impMsg"), ok=[], bad=0;
  ta.value.split(/\n/).forEach(function(line){
    line=line.trim(); if(!line) return;
    var m=line.match(/^(\d{4})-(\d{2})-(\d{2})\s+(.+)$/), d=m&&new Date(Date.UTC(+m[1],+m[2]-1,+m[3]));
    if(m&&FLOWS.indexOf(m[4])>=0&&d.getUTCDate()===+m[3]&&d.getUTCMonth()===+m[2]-1&&line.slice(0,10)<=TODAY) ok.push([line.slice(0,10),m[4]]); else bad++;
  });
  if(!ok.length){msg.textContent=bad?"읽을 수 있는 줄이 없어요. 형식을 확인해 주세요.":"붙여넣은 내용이 없어요.";return}
  if(bad){msg.textContent="읽지 못한 줄이 "+bad+"개 있어서 넣지 않았어요. 글을 처음부터 끝까지 다시 복사해 주세요.";return}
  if(state.sample) state={days:{}};
  ok.forEach(function(x){var r=state.days[x[0]]=state.days[x[0]]||{}; r.flow=x[1]; norm(r)});
  save(); ta.value=""; refresh(); msg.textContent=ok.length+"일의 기록을 넣었어요.";
});

(function(){
  var msg=document.getElementById("bkMsg"), file=document.getElementById("bkFile"), apply=document.getElementById("bkApply"), pending=null;
  document.getElementById("bkSave").addEventListener("click",function(){
    var name="calendar-backup-"+TODAY+".json", text=JSON.stringify({app:"my-calendar",saved:TODAY,days:state.days});
    var f; try{f=new File([text],name,{type:"application/json"})}catch(e){}
    if(f&&navigator.canShare&&navigator.canShare({files:[f]})){
      navigator.share({files:[f]}).then(function(){msg.textContent="백업 파일을 내보냈어요. 파일 앱이나 메모 등 안전한 곳에 저장해 두세요."}).catch(function(){});
    }else{
      var a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([text],{type:"application/json"})); a.download=name; document.body.appendChild(a); a.click(); a.remove();
      msg.textContent="백업 파일("+name+")을 저장했어요.";
    }
  });
  document.getElementById("bkLoad").addEventListener("click",function(){file.value="";file.click()});
  file.addEventListener("change",function(){
    var f=file.files[0]; if(!f) return; var rd=new FileReader();
    rd.onload=function(){
      try{var d=JSON.parse(rd.result); if(!d||typeof d.days!=="object"||Array.isArray(d.days)) throw 0; pending=d.days;
        msg.textContent="백업에서 "+Object.keys(pending).length+"일치 기록을 찾았어요. 바꾸면 지금 기록은 지워져요."; apply.hidden=false;
      }catch(e){pending=null;apply.hidden=true;msg.textContent="이 파일은 백업 파일이 아니에요. 이 앱에서 저장한 파일을 골라주세요."}
    };
    rd.readAsText(f);
  });
  apply.addEventListener("click",function(){ if(!pending) return; state={days:pending}; pending=null; apply.hidden=true; save(); refresh(); msg.textContent="백업을 불러왔어요."; });
})();
}

/* ---- 공유 ----
   내 앱: buildShare() 자료를 폰에서 잠근 뒤 보관함에 올린다. 보관함 주소와 비밀 값은 이 폰과 연결 코드에만 있다.
   남자친구 앱: 연결 코드로 보관함에서 받아와 풀어서 보여준다. 마지막으로 받은 자료는 폰에 남겨 인터넷 없이도 보인다. */
var SKEY="cycle-share", VKEY="cycle-view";
function okUrl(u){return /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.(firebaseio\.com|firebasedatabase\.app)$/.test(u)||(location.hostname==="localhost"&&/^http:\/\/localhost:\d+$/.test(u))}
function utf8(t){return new TextEncoder().encode(t)}
function b64(buf){var b=new Uint8Array(buf),t="";for(var i=0;i<b.length;i++) t+=String.fromCharCode(b[i]);return btoa(t)}
function unb64(t){var x=atob(t),b=new Uint8Array(x.length);for(var i=0;i<x.length;i++) b[i]=x.charCodeAt(i);return b}
function urlsafe(t){return t.replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
function sha(t){return crypto.subtle.digest("SHA-256",utf8(t))}
function keysOf(secret){
  return Promise.all([sha("i:"+secret),sha("k:"+secret)]).then(function(r){
    var id=Array.prototype.map.call(new Uint8Array(r[0]),function(x){return (x<16?"0":"")+x.toString(16)}).join("").slice(0,40);
    return crypto.subtle.importKey("raw",r[1],"AES-GCM",false,["encrypt","decrypt"]).then(function(k){return {id:id,key:k}});
  });
}
function seal(key,text){
  var iv=crypto.getRandomValues(new Uint8Array(12));
  return crypto.subtle.encrypt({name:"AES-GCM",iv:iv},key,utf8(text)).then(function(ct){var a=new Uint8Array(12+ct.byteLength);a.set(iv);a.set(new Uint8Array(ct),12);return b64(a)});
}
function unseal(key,data){
  var a=unb64(data);
  return crypto.subtle.decrypt({name:"AES-GCM",iv:a.slice(0,12)},key,a.slice(12)).then(function(pt){return new TextDecoder().decode(pt)});
}
function makeCode(u,s){return "MC1."+urlsafe(btoa(u+" "+s))}
function readCode(text){
  var m=String(text||"").match(/MC1\.([A-Za-z0-9_-]{20,})/); if(!m) return null;
  try{var p=atob(m[1].replace(/-/g,"+").replace(/_/g,"/")).split(" "); if(p.length===2&&okUrl(p[0])&&/^[A-Za-z0-9_-]{20,}$/.test(p[1])) return {u:p[0],s:p[1]}}catch(e){}
  return null;
}
function hash(t){var h=5381;for(var i=0;i<t.length;i++) h=((h<<5)+h+t.charCodeAt(i))|0;return t.length+":"+h}
function when(ms){var d=new Date(ms);return (d.getMonth()+1)+"월 "+d.getDate()+"일 "+pad(d.getHours())+":"+pad(d.getMinutes())}

var share=null, pushT=null, pushing=false, again=false;
function queuePush(){ if(!share||VIEWER) return; clearTimeout(pushT); pushT=setTimeout(pushNow,1200) }
function pushNow(){}
if(!VIEWER){
  try{share=JSON.parse(localStorage.getItem(SKEY))}catch(e){}
  if(share&&!(okUrl(share.u)&&share.s)) share=null;
  var saveShare=function(){try{ if(share) localStorage.setItem(SKEY,JSON.stringify(share)); else localStorage.removeItem(SKEY) }catch(e){}};
  var shEl=document.getElementById("share"), shNote="", busy=false;
  var renderShare=function(){
    var h;
    if(!share){
      h='<p class="fine">남자친구 앱에 기록이 자동으로 보이게 해요. 2026년 7월 이후 기록 중 버튼으로 고른 것과 예정·가임기 표시만, 이 폰에서 잠근 뒤 보내요. 메모와 직접 적은 글은 보내지 않아요.</p>'
        +'<textarea class="one" id="shUrl" placeholder="보관함 주소 (https://…)" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false"></textarea>'
        +'<button class="pill" data-act="start">공유 시작</button>';
    }else{
      var st=share.err?(/^4\d\d$/.test(share.err)?"보관함이 받지 않았어요 (오류 "+share.err+"). 보관함 규칙을 확인해 주세요.":"아직 보내지 못한 기록이 있어요. 인터넷이 연결되면 다시 보내요.")
        :share.at?"공유 중 · "+when(share.at)+"에 보냄":"보내는 중…";
      h='<p class="fine">'+st+'</p><button class="pill" data-act="guide">남자친구에게 보낼 안내</button> <button class="pill" data-act="stop">공유 끊기</button>';
    }
    shEl.innerHTML=h+'<p class="fine" id="shMsg" role="status">'+esc(shNote)+'</p>';
  };
  var send=function(cfg){ /* 지금 자료를 잠가서 cfg의 보관함에 올린다 */
    compute(); var body=JSON.stringify(buildShare()), p=JSON.parse(body); p.at=Date.now();
    return keysOf(cfg.s).then(function(k){return seal(k.key,JSON.stringify(p)).then(function(data){return fetch(cfg.u+"/s/"+k.id+".json",{method:"PUT",body:JSON.stringify(data)})})})
      .then(function(res){ if(!res.ok) throw new Error(String(res.status)); return {sent:hash(body),at:p.at} });
  };
  pushNow=function(){
    if(!share||state.sample) return;
    if(pushing){again=true;return}
    compute(); if(hash(JSON.stringify(buildShare()))===share.sent&&!share.err) return;
    pushing=true;
    var cur=share;
    send(cur).then(function(r){cur.sent=r.sent;cur.at=r.at;cur.err=null}, function(e){cur.err=String(e&&e.message||e)}).then(function(){ if(share===cur) saveShare() })
      .then(function(){ pushing=false; renderShare(); if(again){again=false;pushNow()} });
  };
  shEl.addEventListener("click",function(e){
    var b=e.target.closest("[data-act]"); if(!b) return; var a=b.dataset.act;
    if(a==="start"){
      var u=document.getElementById("shUrl").value.trim().replace(/\/+$/,"");
      if(state.sample){shNote="예시 기록은 공유할 수 없어요. 먼저 내 기록을 넣어주세요.";renderShare();return}
      if(!okUrl(u)){shNote="보관함 주소가 아니에요. https://로 시작해서 firebasedatabase.app 또는 firebaseio.com으로 끝나는 주소를 붙여넣어 주세요.";renderShare();return}
      if(busy) return; busy=true;
      var cfg={u:u,s:urlsafe(b64(crypto.getRandomValues(new Uint8Array(24))))}; shNote="보관함에 연결하는 중…"; renderShare(); document.getElementById("shUrl").value=u;
      send(cfg).then(function(r){cfg.sent=r.sent;cfg.at=r.at;share=cfg;saveShare();shNote="연결됐어요. 이제 '남자친구에게 보낼 안내'를 눌러 보내주세요."},
        function(e){var c=String(e&&e.message||e); shNote=/^\d+$/.test(c)?"보관함이 받지 않았어요 (오류 "+c+"). 보관함 규칙을 붙여넣고 게시했는지 확인해 주세요.":"보관함에 닿지 못했어요. 인터넷 연결과 주소를 확인해 주세요."})
        .then(function(){busy=false;renderShare(); if(!share) document.getElementById("shUrl").value=u});
    }
    if(a==="guide"){
      var url=new URL("v/",location.href.split(/[?#]/)[0]).href;
      var text="달력 앱 연결 방법\n1. 이 주소 열기 (아이폰은 Safari): "+url+"\n2. 공유 버튼을 눌러 '홈 화면에 추가'\n3. 홈 화면의 '달력'을 열고, 이 글을 통째로 복사해서 붙여넣기\n\n연결 코드: "+makeCode(share.u,share.s);
      var done=function(){shNote="안내 글을 복사했어요. 카톡 등에 붙여넣어 보내세요.";renderShare()};
      var show=function(){shNote="아래 글을 길게 눌러 전체 복사해서 보내세요.";renderShare();var t=document.createElement("textarea");t.readOnly=true;t.value=text;t.style.minHeight="150px";shEl.appendChild(t)};
      if(navigator.share){shNote="";renderShare();navigator.share({text:text}).catch(function(){})}
      else if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done,show);
      else show();
    }
    if(a==="stop"){
      if(b.dataset.sure!=="1"){b.dataset.sure="1";b.textContent="정말 끊기 (남자친구 앱에서 기록이 사라져요)";return}
      if(busy) return; busy=true;
      var old=share;
      keysOf(old.s).then(function(k){return fetch(old.u+"/s/"+k.id+".json",{method:"DELETE"})}).then(function(res){
        if(!res.ok) throw 0; share=null; saveShare(); shNote="공유를 끊었어요. 다시 시작하면 새 연결 코드가 만들어져요.";
      }).catch(function(){shNote="끊지 못했어요. 인터넷이 연결된 상태에서 다시 눌러주세요."}).then(function(){busy=false;renderShare()});
    }
  });
  renderShare();
  window.addEventListener("online",pushNow);
  document.addEventListener("visibilitychange",function(){ if(document.visibilityState==="visible") pushNow(); });
  setTimeout(pushNow,1500);
}

var link=null;
if(VIEWER){
  try{link=JSON.parse(localStorage.getItem(VKEY))}catch(e){}
  if(link&&!(okUrl(link.u)&&link.s)) link=null;
  var saveLink=function(){try{ if(link) localStorage.setItem(VKEY,JSON.stringify(link)); else localStorage.removeItem(VKEY) }catch(e){}};
  var lkMsg=document.getElementById("lkMsg");
  var showView=function(){
    V=link&&link.data?expand(link.data):null;
    document.getElementById("viewLink").hidden=!!V; document.getElementById("viewCal").hidden=!V; document.getElementById("tabsV").hidden=!V;
    if(V) refresh();
  };
  var pull=function(first){
    if(!link) return Promise.resolve();
    var cur=link;
    return keysOf(cur.s).then(function(k){
      return fetch(cur.u+"/s/"+k.id+".json",{cache:"no-store"}).then(function(res){ if(!res.ok) throw 0; return res.json() }).catch(function(){throw new Error("net")}).then(function(data){
        if(link!==cur) return;
        if(data==null){ link=null; saveLink(); lkMsg.textContent="지금은 공유된 기록이 없어요. 새 연결 코드를 받아 다시 붙여넣어 주세요."; if(openKey) closeSheet(); showView(); return }
        return unseal(k.key,data).then(function(text){
          var p=JSON.parse(text); if(!expand(p)) throw new Error("bad");
          var moved=!link.data; link.data=p; saveLink(); showView(); if(moved) goToday(false);
        });
      });
    }).catch(function(e){ if(first){ link=null; saveLink(); lkMsg.textContent=e&&e.message==="net"?"보관함에 닿지 못했어요. 인터넷 연결을 확인하고 다시 눌러주세요.":"연결 코드가 맞지 않아요. 안내 글을 처음부터 끝까지 다시 복사해 주세요."; showView() } });
  };
  document.getElementById("lkBtn").addEventListener("click",function(){
    var c=readCode(document.getElementById("lkText").value);
    if(!c){lkMsg.textContent="연결 코드를 찾지 못했어요. 받은 안내 글을 통째로 붙여넣어 주세요.";return}
    link=c; lkMsg.textContent="연결하는 중…"; pull(true);
  });
  var fromHash=readCode(decodeURIComponent(location.hash||""));
  if(fromHash){ if(!link||link.s!==fromHash.s) link=fromHash; saveLink(); try{history.replaceState(null,"",location.pathname)}catch(e){} }
  showView(); pull(!(link&&link.data));
  window.addEventListener("online",function(){pull(false)});
  document.addEventListener("visibilitychange",function(){ if(document.visibilityState==="visible") pull(false); });
}

if(!VIEWER||V){refresh();goToday(false)}
["gesturestart","gesturechange","gestureend"].forEach(function(n){document.addEventListener(n,function(e){e.preventDefault()},{passive:false})});
if("serviceWorker" in navigator) navigator.serviceWorker.register(VIEWER?"../sw.js":"sw.js").catch(function(){});
})();
