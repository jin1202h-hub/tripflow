const $=s=>document.querySelector(s);
const names={home:"홈",dashboard:"전체 대시보드",flights:"항공권",stays:"숙소",tours:"투어 · 티켓",deals:"프로모션",assistant:"TRIPFLOW AI 여행 비서",travelkit:"여행 유틸리티",itinerary:"여행 일정",budget:"경비 관리",prices:"가격 비교 그래프",miles:"마일리지 계산기",report:"여행 리포트",settings:"연동 설정",timeline:"여행 타임라인",map:"여행 지도",share:"동행자 공유",currency:"환율 계산기",checklist:"여행 준비 체크리스트",flightlog:"항공편 관리",journal:"여행 일지",stats:"여행 통계"};
const guestNumber=Math.max(1,Math.min(10,Number(localStorage.getItem("tripflow-guest-number")||1)));
const guestKey="tripflow-v1-guest-"+guestNumber;
const emptyState=()=>({plans:[],expenses:[],prices:[],deals:[],miles:[],journal:[],flightlog:[],checklist:[]});
const readLocal=k=>{try{const raw=JSON.parse(localStorage.getItem(k)||"null");if(!raw||typeof raw!=="object"||Array.isArray(raw))return emptyState();const base=emptyState();const merged={...base,...raw};for(const key of Object.keys(base))if(!Array.isArray(merged[key]))merged[key]=[];if(!Number.isFinite(Number(merged.budgetLimit)))merged.budgetLimit=0;return merged;}catch{return emptyState();}};
let state=readLocal(guestKey);
fetch("./promotions.json",{cache:"no-store"}).then(r=>r.ok?r.json():[]).then(rows=>{if(Array.isArray(rows)){const ids=new Set(state.deals.map(x=>x.id||x.url));state.deals=[...rows.filter(x=>!ids.has(x.id||x.url)),...state.deals];save();if(page==="deals")render();}}).catch(()=>{});
let page="home";
let signedInUser=null;
let storageKey=guestKey;
let authReadyPromise=null;
function waitForAuth(){
 if(window.TripflowAuth?.signIn)return Promise.resolve(window.TripflowAuth);
 if(!authReadyPromise)authReadyPromise=new Promise((resolve,reject)=>{
  const done=()=>{clearTimeout(timer);window.removeEventListener("tripflow-auth-ready",done);window.TripflowAuth?.signIn?resolve(window.TripflowAuth):reject(new Error("인증 모듈을 초기화하지 못했습니다."));};
  const timer=setTimeout(()=>{window.removeEventListener("tripflow-auth-ready",done);reject(new Error("로그인 서비스 연결 시간이 초과되었습니다. 페이지를 새로고침해 주세요."));},12000);
  window.addEventListener("tripflow-auth-ready",done,{once:true});
 });
 return authReadyPromise;
}
async function startLogin(){try{const auth=await waitForAuth();await auth.signIn();}catch(err){const code=err?.code||"unknown";const messages={"auth/unauthorized-domain":"Firebase 승인 도메인에 현재 접속 주소가 등록되지 않았습니다.","auth/operation-not-allowed":"Firebase Authentication에서 Google 제공업체가 비활성화되어 있습니다.","auth/invalid-api-key":"Firebase 웹 앱 API 키를 확인해야 합니다.","auth/popup-closed-by-user":"Google 로그인 창이 닫혔습니다. 다시 시도할 수 있습니다.","auth/popup-blocked":"브라우저가 로그인 팝업을 차단했습니다.","auth/network-request-failed":"네트워크 또는 Google 인증 서버 연결에 실패했습니다.","auth/invalid-credential":"Google OAuth 클라이언트 설정을 확인해야 합니다."};if(window.TripflowAuthDiagnostics)window.TripflowAuthDiagnostics.lastError={code,message:err?.message};notify("Google 로그인 실패 ["+code+"]: "+(messages[code]||err?.message||"Firebase 설정을 확인해 주세요."));}}
async function startAnonymousLogin(){try{const auth=await waitForAuth();await auth.signInAnonymous();}catch(err){const code=err?.code||"unknown";const message=code==="auth/operation-not-allowed"?"Firebase Authentication에서 익명 로그인(Anonymous)을 한 번 활성화해야 합니다.":(err?.message||"익명 로그인을 사용할 수 없습니다.");notify("익명 클라우드 로그인 실패 ["+code+"]: "+message);}}
function save(){
  localStorage.setItem(storageKey,JSON.stringify(state));
  if(signedInUser && window.TripflowCloud?.enabled){
    window.TripflowCloud.save(state).catch(err=>notify("클라우드 저장 실패: "+(err?.message||"다시 시도해 주세요.")));
  }
}
function notify(message){
  const t=$("#toast"); if(!t)return;
  t.textContent=message;t.classList.add("show");
  setTimeout(()=>t.classList.remove("show"),3200);
}
function updateAccount(){
  const button=$("#profileButton");
  if(!button)return;
  button.innerHTML=signedInUser
    ? '<span class="avatar">'+esc((signedInUser.displayName||"U").slice(0,1).toUpperCase())+'</span><span>'+esc(signedInUser.displayName||"로그인 사용자")+'</span><span class="chevron">⌄</span>'
    : '<span class="avatar">G</span><span>게스트 모드</span><span class="chevron">⌄</span>';
}
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function field(label,name,type="text",placeholder=""){return '<label>'+label+'<input name="'+name+'" type="'+type+'" placeholder="'+placeholder+'" required></label>';}
function card(title,body){return '<article class="card"><h3>'+title+'</h3>'+body+'</article>';}
function render(){
 $("#currentSection").textContent=names[page];document.querySelectorAll(".nav-item[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
 const root=$("#pageRoot");let html='<div class="page-heading"><div><p class="eyebrow">YOUR TRAVEL WORKSPACE</p><h1>'+names[page]+'</h1><p>여행 준비부터 기록까지, TRIPFLOW에서 관리하세요.</p></div></div>';
 if(page==="home"){
  $("#appShell")?.classList.add("home-mode");
  const destinations=[["오사카","일본 · 간사이","japan","2박 3일","https://flive.app/"],["도쿄","일본 · 간토","japan","3박 4일","https://flive.app/"],["후쿠오카","일본 · 규슈","japan","2박 3일","https://flive.app/"],["타이베이","대만","asia","3박 4일","https://flive.app/"],["다낭","베트남","asia","4박 5일","https://flive.app/"],["방콕","태국","asia","4박 5일","https://flive.app/"],["싱가포르","동남아시아","asia","4박 5일","https://flive.app/"],["파리","프랑스","long","7박 8일","https://flive.app/"],["로마","이탈리아","long","7박 8일","https://flive.app/"],["밴쿠버","캐나다","long","7박 8일","https://flive.app/"]];
  html='<section class="flive-home"><div class="flive-topline"><span>TRIPFLOW / WEEKEND DISCOVERY</span><span>SMART TRAVEL PLANNER</span></div><section class="home-account"><div><span class="eyebrow">MY TRIPFLOW ACCOUNT</span><h2>'+(signedInUser?'로그인되어 있습니다':'내 여행을 저장하고 이어서 관리하세요')+'</h2><p>'+(signedInUser?esc(signedInUser.displayName||signedInUser.email||'로그인 사용자')+' · 일정과 경비 클라우드 동기화':'Google 계정으로 로그인하면 여행 일정과 경비를 다른 기기에서도 이어서 관리할 수 있습니다.')+'</p></div><div class="quick">'+(signedInUser?'<button id="homeSignOut">로그아웃</button>':'<label class="guest-number-picker">게스트 번호<select id="guestNumberSelect"><option value="1" '+(guestNumber===1?'selected':'')+'>게스트 1</option><option value="2" '+(guestNumber===2?'selected':'')+'>게스트 2</option><option value="3" '+(guestNumber===3?'selected':'')+'>게스트 3</option><option value="4" '+(guestNumber===4?'selected':'')+'>게스트 4</option><option value="5" '+(guestNumber===5?'selected':'')+'>게스트 5</option><option value="6" '+(guestNumber===6?'selected':'')+'>게스트 6</option><option value="7" '+(guestNumber===7?'selected':'')+'>게스트 7</option><option value="8" '+(guestNumber===8?'selected':'')+'>게스트 8</option><option value="9" '+(guestNumber===9?'selected':'')+'>게스트 9</option><option value="10" '+(guestNumber===10?'selected':'')+'>게스트 10</option></select></label><button class="primary" id="homeSignIn">Google로 로그인</button>')+'<button id="homeAccountSettings">계정 설정</button></div></section><div class="flive-hero"><p class="eyebrow">YOUR NEXT WEEKEND, DISCOVERED</p><h1>이번 주말, 어디로<br><em>떠나볼까요?</em></h1><p class="flive-sub">쓸 수 있는 연차와 여행 시기에 맞춰 다음 여행지를 찾아보세요.</p><div class="leave-panel"><label>사용 가능한 연차<select id="leaveCount"><option value="0">연차 0일 · 주말 여행</option><option value="1">연차 1일</option><option value="2" selected>연차 2일</option><option value="3">연차 3일</option><option value="4">연차 4일</option><option value="5">연차 5일</option></select></label><label>여행 시작일<input id="discoveryDate" type="date"></label><label>여행 기간<select id="tripLength"><option value="2">2박 3일</option><option value="3" selected>3박 4일</option><option value="4">4박 5일</option><option value="5">5박 6일</option><option value="7">7박 8일</option></select></label><button class="primary" id="applyDiscovery">조건 적용</button></div></div><div class="destination-heading"><div><p class="eyebrow">DESTINATIONS TO EXPLORE</p><h2>지금 떠나기 좋은 여행지</h2><p>FLIVE에서 실제 왕복 항공권 가격과 날짜별 운임을 확인하세요. TRIPFLOW는 확인되지 않은 가격을 임의로 표시하지 않습니다.</p></div><div class="destination-filters"><button class="region-filter active" data-region="all">전체</button><button class="region-filter" data-region="japan">일본</button><button class="region-filter" data-region="asia">아시아</button><button class="region-filter" data-region="long">장거리</button></div></div><div class="destination-grid" id="destinationGrid">' + destinations.map((d,i)=>'<article class="destination-card" data-region="'+d[2]+'"><div class="destination-number">'+String(i+1).padStart(2,"0")+'</div><div class="destination-info"><span>'+d[1]+'</span><h3>'+d[0]+'</h3><small>추천 일정 · '+d[3]+'</small></div><a href="'+d[4]+'" target="_blank" rel="noopener">FLIVE 가격 확인 ↗</a></article>').join("") + '</div><div class="flive-note"><span>TRIPFLOW</span><p>목적지를 선택하면 FLIVE의 실제 항공권 가격 검색으로 이동합니다. FLIVE에서 최신 운임과 날짜별 가격을 확인하세요.</p></div><div class="grid three flive-stats">' + card("나의 여행 일정",'<strong class="metric">'+state.plans.length+'</strong><p>저장된 일정</p>')+card("여행 경비",'<strong class="metric">'+state.expenses.length+'</strong><p>저장된 지출 기록</p>')+card("여행 도구",'<div class="quick"><button data-go="itinerary">일정 만들기</button><button data-go="budget">예산 관리</button><button data-go="miles">마일리지 계산</button></div>')+'</div></section>';
 } else { $("#appShell")?.classList.remove("home-mode"); }
 if(page==="flights"){
 html+=card("항공권 실시간 검색",'<p class="muted">검색 조건을 입력하면 항공권 판매처의 현재 검색 결과로 이동합니다. 가격은 판매처에서 실시간으로 확인하세요.</p><div class="flight-mode-tabs"><button type="button" class="active" data-flight-mode="round">왕복·편도</button><button type="button" data-flight-mode="multi">다구간</button></div><form id="flightSearchForm" class="form-grid search-form"><label>출발 공항<input name="origin" id="flightOrigin" list="airportOptions" value="ICN" required></label><label>도착 공항<input name="destination" id="flightDestination" list="airportOptions" required></label><datalist id="airportOptions"></datalist><label>출발일<input name="depart" type="date" required></label><label>귀국일<input name="return" type="date"></label><label>인원<input name="adults" type="number" min="1" max="9" value="1"></label><label>좌석 등급<select name="cabin"><option value="economy">일반석</option><option value="premium_economy">프리미엄 일반석</option><option value="business">비즈니스</option><option value="first">일등석</option></select></label><div id="multiLegFields" hidden class="multi-leg-fields"><label>구간 2 도착 공항<input name="leg2" list="airportOptions"></label><label>구간 2 출발일<input name="date2" type="date"></label><label>구간 3 도착 공항<input name="leg3" list="airportOptions"></label><label>구간 3 출발일<input name="date3" type="date"></label><label>구간 4 도착 공항<input name="leg4" list="airportOptions"></label><label>구간 4 출발일<input name="date4" type="date"></label></div><button class="primary" type="submit">항공권 검색</button></form><div id="flightSearchResults" class="search-results"></div>');
 let items=[["대한항공","https://www.koreanair.com/"],["아시아나항공","https://flyasiana.com/"],["제주항공","https://www.jejuair.net/"],["Skyscanner","https://www.skyscanner.co.kr/"],["FLIVE","https://flive.app/"]];
 html+=card("항공사·비교 사이트",'<div class="link-list">'+items.map(i=>'<a target="_blank" rel="noopener" href="'+i[1]+'"><b>'+i[0]+'</b><span>공식 사이트 열기 ↗</span></a>').join("")+'</div>');
}
if(page==="stays"){
 html+=card("숙소 실시간 검색",'<p class="muted">여행지와 숙박 조건을 입력하면 예약 플랫폼의 현재 객실 검색 결과로 이동합니다. 세금·수수료와 취소 조건을 포함한 최종 금액을 확인하세요.</p><form id="staySearchForm" class="form-grid search-form"><label>여행지<input name="destination" id="stayDestination" list="stayDestinationOptions" placeholder="예: 오사카 / 도쿄 / 파리 / 제주" autocomplete="off" required><datalist id="stayDestinationOptions"><option value="도쿄"></option><option value="오사카"></option><option value="후쿠오카"></option><option value="삿포로"></option><option value="타이베이"></option><option value="홍콩"></option><option value="다낭"></option><option value="방콕"></option><option value="싱가포르"></option><option value="발리"></option><option value="파리"></option><option value="런던"></option><option value="뉴욕"></option><option value="제주"></option><option value="부산"></option><option value="서울"></option></datalist></label><label>체크인<input name="checkin" type="date" required></label><label>체크아웃<input name="checkout" type="date" required></label><label>객실 수<input name="rooms" type="number" min="1" max="8" value="1" required></label><label>성인<input name="adults" type="number" min="1" max="20" value="2" required></label><label>아동<input name="children" type="number" min="0" max="10" value="0" required></label><button class="primary" type="submit">숙소 가격 검색 ↗</button></form><div id="staySearchResults" class="search-results"></div>');
 let items=[["호텔스닷컴","https://kr.hotels.com/"],["트립닷컴","https://kr.trip.com/"],["메리어트","https://www.marriott.com/"],["아고다","https://www.agoda.com/"],["Booking.com","https://www.booking.com/"]];
 html+=card("숙소 예약 사이트",'<div class="link-list">'+items.map(i=>'<a target="_blank" rel="noopener" href="'+i[1]+'"><b>'+i[0]+'</b><span>사이트 열기 ↗</span></a>').join("")+'</div>');
}
if(page==="tours"){let items=[["마이리얼트립","https://www.myrealtrip.com/"],["클룩","https://www.klook.com/ko/"],["GetYourGuide","https://www.getyourguide.com/"]];html+=card("투어·티켓 검색처",'<p class="muted">상품 가격과 이용 가능 날짜는 판매처에서 확인하세요.</p><div class="link-list">'+items.map(i=>'<a target="_blank" rel="noopener" href="'+i[1]+'"><b>'+i[0]+'</b><span>공식 사이트 열기 ↗</span></a>').join("")+'</div>');}
 if(page==="itinerary"){html+=card("일정 추가",'<form id="planForm" class="form-grid">'+field("날짜","date","date")+field("시간","time","time")+field("장소 / 활동","place")+field("메모","note")+'<button class="primary">일정 저장</button></form>')+card("내 일정",list(state.plans,"plan"));}
 if(page==="budget"){
  const cats=["항공","숙소","교통","식비","관광·티켓","쇼핑","보험","통신","비자·서류","기타"];
  const trips=[...new Set([...state.plans.map(p=>p.trip||p.title).filter(Boolean),...state.expenses.map(x=>x.trip).filter(Boolean)])];
  const grouped=Object.entries(state.expenses.reduce((acc,x)=>{const k=x.trip||"미분류 여행";(acc[k]??=[]).push(x);return acc;},{}));
  const total=state.expenses.reduce((a,x)=>a+Number(x.amount||0),0);
  const tiles=cats.map(c=>{const sum=state.expenses.filter(x=>x.trip===(trips[0]||"")).filter(x=>x.category===c).reduce((a,x)=>a+Number(x.amount||0),0);return '<button type="button" class="budget-category-tile" data-budget-category="'+c+'"><span>'+c+'</span><strong>'+won(sum)+'</strong><small>터치하여 금액 입력</small></button>';}).join("");
  html+=card("① 여행 스케줄 만들기",'<p class="muted">먼저 여행 이름과 기간만 저장합니다. 세부 일정은 입력하지 않아도 됩니다.</p><form id="budgetTripForm" class="form-grid"><label>스케줄 이름<input name="trip" placeholder="예: 오사카 여행" required></label><label>출발일<input name="start" type="date"></label><label>귀국일<input name="end" type="date"></label><label>총 예산 (원)<input name="limit" type="number" min="0"></label><button class="primary">스케줄 저장</button></form><div class="budget-trip-switch">'+(trips.length?trips.map(t=>'<div class="budget-trip-item"><button type="button" class="budget-trip-chip" data-budget-trip="'+esc(t)+'">'+esc(t)+'</button><button type="button" class="budget-trip-delete" data-delete-budget-trip="'+esc(t)+'">삭제</button></div>').join(""):'<span class="muted">저장된 스케줄이 없습니다.</span>')+'</div>')+
  card("② 경비 카테고리 대시보드",'<p class="muted">카테고리를 터치하고 금액을 입력하면 선택한 스케줄에 저장됩니다.</p><div class="budget-category-dashboard">'+tiles+'</div><div id="budgetQuickEntry"><p class="muted">스케줄을 선택한 다음 카테고리를 터치하세요.</p></div>')+
  card("③ 스케줄별 합계",'<div class="budget-summary"><div><small>전체 지출</small><strong>'+won(total)+'</strong></div><div><small>스케줄</small><strong>'+trips.length+'개</strong></div><div><small>기록</small><strong>'+state.expenses.length+'건</strong></div></div>'+(grouped.length?grouped.map(([name,items])=>{const vals=cats.map(c=>({c,v:items.filter(x=>x.category===c).reduce((a,x)=>a+Number(x.amount||0),0)})).filter(x=>x.v>0);const sum=vals.reduce((a,x)=>a+x.v,0);let cursor=0;const stops=vals.map(x=>{const a=cursor;cursor+=x.v;return 'var(--pie-'+(cats.indexOf(x.c)%10)+') '+(a/sum*100)+'% '+(cursor/sum*100)+'%';});return '<section class="trip-expense-group"><header><h4>'+esc(name)+'</h4><strong>'+won(sum)+'</strong></header><div class="expense-pie-wrap"><div class="expense-pie" style="background:conic-gradient('+stops.join(",")+')"></div><div class="expense-pie-legend">'+vals.map(x=>'<div><i style="background:var(--pie-'+(cats.indexOf(x.c)%10)+')"></i><span>'+x.c+'</span><b>'+won(x.v)+'</b><small>'+Math.round(x.v/sum*100)+'%</small></div>').join("")+'</div></div></section>';}).join(""):'<p class="muted">카테고리별 경비가 저장되면 여기에 합산됩니다.</p>'))
 }

 if(["dashboard","hubDiscover","hubPlan","hubTools","hubMemories"].includes(page)){
 const hubs=[["hubDiscover","여행 탐색","항공권부터 숙소와 현지 체험까지, 여행의 시작을 한곳에서.",[["flights","항공권 검색","다구간 · 항공사 비교"],["stays","숙소 검색","지역 · 일정 · 인원"],["tours","투어와 티켓","현지 체험과 입장권"],["deals","공식 프로모션","검증된 행사 보관"]]],["hubPlan","여행 설계","여행 일정과 동선, 예산을 연결해 계획을 완성합니다.",[["itinerary","여행 일정","날짜별 일정 만들기"],["timeline","여행 타임라인","시간순으로 정리"],["map","여행 지도","방문 장소 모아보기"],["budget","여행 경비","카테고리별 예산"],["checklist","준비 체크리스트","출발 전 점검"],["share","동행자 공유","여행 정보 공유"]]],["hubTools","여행 도구","여행 중 필요한 실용 정보와 계산 도구를 모았습니다.",[["travelkit","여행 유틸리티","D-day · 시차 · 날씨 · 터미널"],["currency","환율 계산기","통화 환산"],["miles","마일리지·카드","공제 및 적립"],["prices","가격 비교","가격 기록과 비교"],["assistant","TRIPFLOW AI","여행 계획 상담"]]],["hubMemories","여행 기록","여행 전후의 기록을 보관하고 결과를 정리합니다.",[["journal","여행 일지","사진과 메모"],["flightlog","항공편 관리","항공편 정보 기록"],["stats","여행 통계","여행 활동 분석"],["report","여행 PDF 리포트","여행별 보고서 만들기"],["deals","프로모션 보관함","저장한 공식 행사"]]]];
 const selected=page==="dashboard"?hubs: hubs.filter(x=>x[0]===page);
 const stats=[["여행 일정",state.plans.length],["경비 기록",state.expenses.length],["프로모션",state.deals.length]];
 html+='<section class="hub-hero"><div class="hub-hero-copy"><span class="hub-kicker">TRIPFLOW / JOURNEY CONTROL CENTER</span><h2>여행의 모든 순간을<br><em>하나의 흐름으로.</em></h2><p>탐색하고, 설계하고, 이동하고, 기록하는 여행의 전 과정을 연결합니다.</p><div class="hub-hero-actions"><button class="primary" data-go="flights">여행 시작하기 ↗</button><button class="ghost-button" data-go="itinerary">일정 만들기</button></div></div><div class="hub-hero-art"><div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><div class="hub-globe">✦</div><span class="orbit-tag tag-a">DISCOVER</span><span class="orbit-tag tag-b">PLAN</span><span class="orbit-tag tag-c">EXPLORE</span></div></section><div class="hub-stat-row">'+stats.map(x=>'<div class="hub-stat"><small>'+x[0]+'</small><strong>'+x[1]+'</strong></div>').join("")+'</div>'+selected.map((g,i)=>'<section class="hub-section"><div class="hub-section-head"><div><span class="hub-index">0'+(i+1)+' / '+(page==="dashboard"?"04":"01")+'</span><h3>'+g[1]+'</h3><p>'+g[2]+'</p></div><span class="hub-section-mark">✳</span></div><div class="hub-grid">'+g[3].map((x,j)=>'<button class="hub-card" data-go="'+x[0]+'"><span class="hub-card-no">0'+(j+1)+'</span><span class="hub-card-icon">'+(["✈","⌂","◇","◷","◎","✧"][j%6])+'</span><strong>'+x[1]+'</strong><small>'+x[2]+'</small><span class="hub-card-arrow">↗</span></button>').join("")+'</div></section>').join("")+'</section>';
 }


 if(page==="timeline"){const rows=[...state.plans].sort((a,b)=>(a.date||"").localeCompare(b.date||"")||(a.time||"").localeCompare(b.time||""));html+=card("여행 타임라인 만들기",'<p class="muted">항공·숙소·관광·식사·이동 일정을 시간순으로 한 여행에 모읍니다.</p><form id="timelineForm" class="form-grid"><label>여행 이름<input name="trip" required></label><label>날짜<input name="date" type="date" required></label><label>시간<input name="time" type="time"></label><label>유형<select name="kind"><option>항공</option><option>숙소</option><option>관광</option><option>식사</option><option>교통</option><option>기타</option></select></label><label>장소·활동<input name="place" required></label><label>메모<input name="note"></label><button class="primary">타임라인에 추가</button></form>')+card("시간순 일정",rows.length?rows.map(x=>'<article class="timeline-row"><time>'+esc(x.date||"날짜 미정")+' '+esc(x.time||"")+'</time><div><small>'+esc(x.trip||"내 여행")+' · '+esc(x.kind||"일정")+'</small><h4>'+esc(x.place||x.title||"일정")+'</h4><p>'+esc(x.note||"")+'</p></div></article>').join(""):'<p class="muted">아직 일정이 없습니다.</p>');}
 if(page==="map"){const places=[...new Set([...state.plans.map(x=>x.place),...state.flightlog.map(x=>x.destination),...state.journal.map(x=>x.place)].filter(Boolean))];html+=card("TRIPFLOW SMART MAP",'<p class="muted">현재 위치는 기기의 위치 권한을 허용한 경우에만 표시됩니다. 위치는 이 화면에서 지도 중심과 주변 검색에만 사용합니다.</p><div class="map-toolbar"><form id="mapSearchForm" class="form-grid"><label>장소·지역 검색<input name="place" placeholder="예: 오사카성, 간사이공항, 도톤보리" autocomplete="off" required></label><button class="primary">지도에서 찾기</button></form><button type="button" class="secondary-button" id="mapLocateMe">◎ 현재 위치 사용</button></div><div id="tripflowMap" class="tripflow-map" role="application" aria-label="여행 지도"></div><p id="mapStatus" class="muted" aria-live="polite">지도를 불러오는 중입니다.</p><div class="map-place-grid">'+(places.length?places.map(p=>'<button type="button" class="map-saved-place" data-map-place="'+esc(p)+'">'+esc(p)+' 지도에서 보기</button>').join(""):'<p class="muted">타임라인이나 항공편 관리에 장소를 저장하면 여기에 모입니다.</p>')+'</div>');}
 if(page==="share"){html+=card("동행자와 여행 정보 공유",'<p>여행 일정과 경비를 파일로 내보내 동행자에게 전달할 수 있습니다. 예약번호 등 민감한 정보는 공유 전에 제거하세요.</p><button class="primary" id="shareExport">여행 공유 파일 만들기</button><label class="file-label">공유 파일 가져오기<input id="shareImport" type="file" accept="application/json"></label><p class="muted">현재는 파일 공유 방식입니다. 실시간 공동 편집은 별도 공유 데이터베이스가 필요합니다.</p>');}
 if(page==="currency"){html+=card("환율 계산기",'<p class="muted">Frankfurter 공개 환율 데이터입니다. 카드사 수수료는 별도입니다.</p><form id="currencyForm" class="form-grid"><label>금액<input name="amount" type="number" min="0" step="any" value="100" required></label><label>기준 통화<select name="from"><option>USD</option><option>JPY</option><option>EUR</option><option>KRW</option><option>TWD</option><option>THB</option><option>VND</option><option>SGD</option><option>GBP</option><option>AUD</option><option>CAD</option></select></label><label>변환 통화<select name="to"><option>KRW</option><option>JPY</option><option>USD</option><option>EUR</option><option>TWD</option><option>THB</option><option>VND</option><option>SGD</option><option>GBP</option><option>AUD</option><option>CAD</option></select></label><button class="primary">최신 환율 조회</button></form><div id="currencyResult" class="result-panel"></div>');}
 if(page==="checklist"){const defaults=["여권 유효기간 확인","입국·비자 조건 확인","항공권 예약 및 수하물 규정 확인","숙소 예약 및 취소 규정 확인","여행자 보험 확인","현지 교통·통신 준비","결제 카드 및 현금 준비","충전기·어댑터 준비"];const items=state.checklist.length?state.checklist:defaults.map(text=>({text,done:false}));html+=card("여행 준비 체크리스트",'<form id="checklistForm" class="form-grid"><label>준비 항목<input name="text" placeholder="준비할 내용" required></label><button class="primary">항목 추가</button></form><div class="checklist-items">'+items.map((x,i)=>'<label><input type="checkbox" data-check-item="'+i+'" '+(x.done?"checked":"")+'><span class="'+(x.done?"done":"")+'">'+esc(x.text)+'</span><button type="button" data-check-delete="'+i+'">삭제</button></label>').join("")+'</div>');}
 if(page==="flightlog"){html+=card("항공편 기록",'<p class="muted">예약한 항공편 정보를 직접 저장합니다. 실시간 운항 추적은 아닙니다.</p><form id="flightLogForm" class="form-grid"><label>여행 이름<input name="trip" required></label><label>항공사<input name="airline" required></label><label>편명<input name="number" placeholder="KE123" required></label><label>출발 공항<input name="origin" placeholder="ICN" required></label><label>도착 공항<input name="destination" placeholder="KIX" required></label><label>출발 일시<input name="depart" type="datetime-local" required></label><label>도착 일시<input name="arrive" type="datetime-local"></label><label>터미널·메모<input name="terminal"></label><button class="primary">항공편 저장</button></form>')+card("저장된 항공편",state.flightlog.length?state.flightlog.map(x=>'<article class="timeline-row"><div><small>'+esc(x.trip)+' · '+esc(x.airline)+'</small><h4>'+esc(x.number)+' · '+esc(x.origin)+' → '+esc(x.destination)+'</h4><p>'+esc(x.depart)+' → '+esc(x.arrive||"미입력")+' · '+esc(x.terminal||"터미널 미입력")+'</p></div></article>').join(""):'<p class="muted">항공편이 없습니다.</p>');}
 if(page==="journal"){html+=card("여행 일지",'<p class="muted">날짜별 여행 사진과 메모를 기록하는 공간입니다. 현재는 메모 기록을 지원합니다.</p><form id="journalForm" class="form-grid"><label>날짜<input name="date" type="date" required></label><label>장소<input name="place" required></label><label>제목<input name="title" required></label><label>메모<textarea name="memo" rows="4"></textarea></label><button class="primary">일지 저장</button></form>')+card("기록",state.journal.length?state.journal.map(x=>'<article class="journal-entry"><small>'+esc(x.date)+' · '+esc(x.place)+'</small><h4>'+esc(x.title)+'</h4><p>'+esc(x.memo||"")+'</p></article>').join(""):'<p class="muted">아직 여행 기록이 없습니다.</p>');}
 if(page==="stats"){const total=state.expenses.reduce((a,x)=>a+Number(x.amount||0),0);html+=card("나의 여행 통계",'<div class="budget-summary"><div><small>저장 일정</small><strong>'+state.plans.length+'개</strong></div><div><small>항공편</small><strong>'+state.flightlog.length+'개</strong></div><div><small>여행 기록</small><strong>'+state.journal.length+'개</strong></div><div><small>누적 지출</small><strong>'+won(total)+'</strong></div></div><div class="stats-actions"><button data-go="report">여행 리포트 보기</button><button data-go="budget">지출 분석 보기</button></div>');}

 if(page==="prices"){html+=card("가격 직접 기록",'<p class="muted">직접 확인한 금액만 저장합니다. 자동 실시간 가격이 아닙니다.</p><form id="priceForm" class="form-grid">'+field("날짜","date","date")+field("상품 / 구간","item")+field("가격 (원)","amount","number")+'<button class="primary">가격 저장</button></form>')+card("기록 그래프",'<div class="bars">'+state.prices.map(x=>'<div><span>'+esc(x.date)+' · '+esc(x.item)+'</span><b style="height:'+Math.max(8,Math.min(180,Number(x.amount)/10000))+'px"></b><small>'+won(x.amount)+'</small></div>').join("")+'</div>');}
 if(page==="deals"){const sites=["FLIVE","대한항공","아시아나항공","Skyscanner","Booking.com","Agoda","Trip.com","Hotels.com","Airbnb","기타"];const deals=state.deals||[];html+=card("웹사이트별 프로모션 대시보드",'<p class="muted">공식 제공처에서 직접 확인한 행사만 수동 등록하세요. 자동 수집이 허용되지 않는 사이트는 스크래핑·크롤링하지 않으며, 각 사이트 약관과 권한을 준수합니다. 종료일·적용 조건은 원문에서 확인하세요.</p><div class="promo-site-grid">'+sites.map(site=>{const rows=deals.filter(x=>x.site===site);return '<section class="promo-site-card"><h4>'+site+'</h4><strong>'+rows.length+'건</strong><small>'+rows.filter(x=>!x.until||x.until>=new Date().toISOString().slice(0,10)).length+' 진행·예정</small></section>';}).join("")+'</div><form id="dealForm" class="form-grid"><label>사이트<select name="site">'+sites.map(x=>'<option>'+x+'</option>').join("")+'</select></label><label>행사명<input name="name" required></label><label>혜택 요약<input name="benefit"></label><label>시작일<input name="from" type="date"></label><label>종료일<input name="until" type="date"></label><label>공식 링크<input name="url" type="url" required></label><label>프로모션 이미지 주소 (선택)<input name="image" type="url" placeholder="https://..."></label><button class="primary">프로모션 기록</button></form><div class="promo-import-tools"><label>프로모션 파일 업로드 (JSON 또는 CSV)<input id="promotionUpload" type="file" accept=".json,.csv,application/json,text/csv"></label><button type="button" id="promotionExport">저장된 프로모션 내보내기</button><small>파일 열 이름: site,name,benefit,from,until,url,image</small></div>')+card("저장된 행사",deals.length?deals.map(x=>'<article class="promo-row"><div>'+(x.image&&/^https?:\/\//i.test(x.image)?'<img class="promo-thumb" src="'+esc(x.image)+'" alt="" loading="lazy">':"")+'<small>'+esc(x.site||"기타")+' · '+esc(x.from||"기간 미정")+' ~ '+esc(x.until||"종료일 미정")+'</small><h4>'+esc(x.name)+'</h4><p>'+esc(x.benefit||"혜택 상세 확인")+'</p></div><a class="search-link" target="_blank" rel="noopener" href="'+esc(x.url)+'">공식 페이지 ↗</a></article>').join(""):'<p class="muted">아직 검증된 프로모션이 없습니다.</p>');}
 if(page==="assistant"){html+=card("TRIPFLOW AI TRAVEL ASSISTANT",'<div class="ai-intro"><span class="ai-spark">✦</span><div><strong>여행 계획을 대화로 완성하세요.</strong><p>목적지와 기간을 입력하면 일정·항공·숙소·예산 초안을 구성하고, 승인 후 일정표에 저장하는 흐름입니다.</p></div></div><div class="ai-setup-warning" id="aiConnectionState">AI 중계 서버 연결을 확인하는 중입니다.</div><form id="aiEndpointForm" class="ai-endpoint-form"><label>AI 중계 서버 주소<input name="endpoint" type="url" placeholder="https://tripflow-ai.onrender.com" value=""></label><button type="submit">서버 주소 저장</button></form><div id="travelChat" class="travel-chat"><div class="chat-message bot">안녕하세요. 여행 목적지와 여행 기간, 동행 인원을 알려주세요.</div></div><form id="travelChatForm" class="travel-chat-form"><textarea name="message" rows="2" placeholder="예: 일본 4박 5일, 성인 2명 여행을 준비해줘." required></textarea><button class="primary">여행 계획 요청 ↗</button></form><div id="aiDraftActions" hidden><button class="primary" id="aiApprovePlan">제안 일정을 TRIPFLOW에 저장</button><button id="aiDiscardPlan">초안 삭제</button></div><p class="muted">AI 답변은 초안이며, 항공권·숙소 가격과 입국 요건은 공식 제공처에서 별도 확인해야 합니다.</p>');}
 if(page==="miles"){
  const rows=[["국내선",5000,7500,6000,9000,0,0,0,0],["일본",15000,22500,22500,32500,32500,47500,0,0],["중국",15000,22500,22500,32500,32500,47500,0,0],["동북아시아",15000,22500,22500,32500,32500,47500,0,0],["동남아시아",20000,30000,35000,52500,45000,67500,0,0],["괌",20000,30000,35000,52500,45000,67500,0,0],["싱가포르",20000,30000,35000,52500,45000,67500,30000,45000],["서남아시아",25000,37500,45000,67500,57500,87500,0,0],["타슈켄트",25000,37500,45000,67500,57500,87500,0,0],["유럽",35000,52500,62500,92500,80000,120000,0,0],["중동",35000,52500,62500,92500,80000,120000,0,0],["북미",35000,52500,62500,92500,80000,120000,0,0],["대양주",35000,52500,62500,92500,80000,120000,0,0]];
  html+=card("SKYPASS 보너스 항공권 계산기",'<p class="muted">대한민국 출발 기준 편도 공제표로 계산합니다. 왕복·인원·보유 마일리지를 반영합니다. 프리미엄석은 현재 싱가포르 노선에 한해 표시합니다.</p><form id="mileForm" class="form-grid"><label>도착 지역<select name="region">'+rows.map(r=>'<option>'+r[0]+'</option>').join("")+'</select></label><label>좌석 등급<select name="cabin"><option value="economy">일반석</option><option value="prestige">프레스티지석</option><option value="first">일등석</option><option value="premium">프리미엄석 (싱가포르 전용)</option></select></label><label>시즌<select name="season"><option value="off">평수기</option><option value="peak">성수기</option></select></label><label>여정<select name="journey"><option value="one">편도</option><option value="round">왕복</option></select></label><label>탑승 인원<input name="people" type="number" min="1" max="9" value="1"></label><label>보유 마일리지<input name="balance" type="number" min="0" value="0"></label><button class="primary">필요 마일 계산</button></form><div id="mileResult" class="mile-result"></div>')+
  card("신용카드 사용액 → 예상 SKYPASS 적립",'<p class="muted">카드별 적립률과 월·연간 한도를 반영한 예상치입니다. 실제 적립은 카드사 매출 분류·제외 항목·실적 조건에 따라 달라집니다.</p><form id="cardMilesForm" class="form-grid"><label>저장된 카드 규칙<select id="cardProfileSelect"><option value="">직접 입력</option></select></label><label>카드 상품명<input name="cardName" placeholder="카드사·상품명"></label><label>적립 규칙 이름 (선택)<input name="cardName" placeholder="예: 기본 적립 시나리오"></label><label>국내 일반 결제액 (원)<input name="domestic" type="number" min="0" value="1000000"></label><label>대한항공 직판 항공권 결제액 (원)<input name="airline" type="number" min="0" value="0"></label><label>해외 결제액 (원화 환산)<input name="overseas" type="number" min="0" value="0"></label><label>특급호텔·백화점·골프장 결제액 (원)<input name="premiumSpend" type="number" min="0" value="0"></label><label>연간 총 이용액 (원)<input name="annualSpend" type="number" min="0" value="0"></label><label>신규 발급 첫해<select name="firstYear"><option value="yes">첫해</option><option value="no">2차년도 이후</option></select></label><label>전월 실적 조건 충족<select name="eligible"><option value="yes">충족</option><option value="no">미충족</option></select></label><label>기본 적립 단위 (원)<input name="baseUnit" type="number" min="1" value="1000"></label><label>기본 적립 마일 (단위당)<input name="baseRate" type="number" min="0" step="0.1" value="1"></label><label>대한항공 추가 적립률<input name="airRate" type="number" min="0" step="0.1" value="1"></label><label>해외 추가 적립률<input name="overRate" type="number" min="0" step="0.1" value="1"></label><label>특별 업종 추가 적립률<input name="hotelRate" type="number" min="0" step="0.1" value="1"></label><label>대한항공 결제 추가 적립 월 한도 (마일)<input name="airCap" type="number" min="0" value="0"><small>0이면 한도 없음</small></label><label>해외 결제 추가 적립 월 한도 (마일)<input name="overCap" type="number" min="0" value="0"></label><label>특별 업종 추가 적립 월 한도 (마일)<input name="hotelCap" type="number" min="0" value="0"></label><label>카드 혜택·제외 조건 메모<input name="cardNotes" placeholder="전월 실적, 적립 제외 항목 등"></label><button class="primary">예상 적립 마일 계산</button><button type="button" id="saveCardProfile">이 카드 규칙 저장</button></form></form><div id="cardMilesResult" class="mile-result"></div><p class="muted">카드사·상품별 적립 조건을 직접 입력해 여러 카드 규칙을 저장하고 비교할 수 있습니다. 등록되지 않은 카드의 공식 적립률을 자동으로 추측하지 않습니다.</p>')+
  card("대한항공 보너스 항공권 공제 마일리지표 · 편도",'<div class="table-scroll"><table class="award-table"><thead><tr><th>도착 지역</th><th>일반석<br>평수기 / 성수기</th><th>프레스티지석<br>평수기 / 성수기</th><th>일등석<br>평수기 / 성수기</th><th>프리미엄석<br>평수기 / 성수기</th></tr></thead><tbody>'+rows.map(r=>'<tr><th>'+r[0]+'</th><td>'+r[1].toLocaleString()+' / '+r[2].toLocaleString()+'</td><td>'+r[3].toLocaleString()+' / '+r[4].toLocaleString()+'</td><td>'+(r[5]?r[5].toLocaleString()+' / '+r[6].toLocaleString():'—')+'</td><td>'+(r[7]?r[7].toLocaleString()+' / '+r[8].toLocaleString():'—')+'</td></tr>').join("")+'</tbody></table></div><p class="muted">대한민국 출발 기준. 국내선·국제선 연결은 구간별 별도 공제이며 세금·유류할증료는 별도입니다. 성수기는 탑승일 기준입니다.</p><a class="search-link" href="https://www.koreanair.com/contents/skypass/use-miles/award-ticket/redemption" target="_blank" rel="noopener">대한항공 공식 공제 마일리지 및 노선별 성수기 확인 ↗</a>');
 } if(page==="report"){html+=card("여행 리포트",'<p>일정 '+state.plans.length+'개 · 지출 '+state.expenses.length+'건 · 가격 메모 '+state.prices.length+'건</p><button class="primary" id="print">인쇄 / PDF 저장</button> <button id="export">데이터 백업</button> <label class="file-label">백업 복원<input id="import" type="file" accept="application/json"></label>');}
 if(page==="travelkit"){
 const saved=JSON.parse(localStorage.getItem("tripflow-travelkit")||"{}");
 const transport=[["일본","https://www.japan.travel/en/plan/transportation/"],["대한민국","https://www.korail.com/"],["대만","https://www.metro.taipei/"],["싱가포르","https://www.lta.gov.sg/"],["태국","https://www.bts.co.th/"],["영국","https://tfl.gov.uk/"],["프랑스","https://www.ratp.fr/en"],["미국","https://www.amtrak.com/"]];
 html+=card("여행 D-day · 시차",'<div class="travelkit-grid"><label>여행 출발일<input id="tkDate" type="date" value="'+esc(saved.date||"")+'"></label><div class="tk-result" id="tkDday">출발일을 선택하세요.</div><label>기준 도시 시간대<select id="tkZoneA"><option value="Asia/Seoul">서울</option><option value="Asia/Tokyo">도쿄</option><option value="Asia/Taipei">타이베이</option><option value="Asia/Bangkok">방콕</option><option value="Europe/London">런던</option><option value="Europe/Paris">파리</option><option value="America/New_York">뉴욕</option><option value="America/Los_Angeles">로스앤젤레스</option></select></label><label>비교 도시 시간대<select id="tkZoneB"><option value="Asia/Tokyo">도쿄</option><option value="Asia/Seoul">서울</option><option value="Asia/Taipei">타이베이</option><option value="Asia/Bangkok">방콕</option><option value="Europe/London">런던</option><option value="Europe/Paris">파리</option><option value="America/New_York">뉴욕</option><option value="America/Los_Angeles">로스앤젤레스</option></select></label><div class="tk-result" id="tkTimeDiff">시차 계산 중</div></div>')+
 card("공항 · 수하물 메모",'<div class="travelkit-grid"><label>공항 / 도시<input id="tkAirport" placeholder="예: 인천공항 T2"></label><label>터미널 · 게이트 메모<input id="tkTerminal" placeholder="항공사 터미널, 체크인 카운터 등"></label><label>수하물 규정 메모<textarea id="tkBaggage" rows="3" placeholder="항공사별 위탁·기내 수하물 조건을 기록하세요."></textarea></label><label>여권 만료일<input id="tkPassport" type="date" value="'+esc(saved.passport||"")+'"></label><div class="tk-result" id="tkPassportAlert">여권 만료일을 입력하세요.</div><button class="primary" id="tkSave">메모 저장</button></div><p class="muted">터미널과 수하물 규정은 항공사·공항·운임에 따라 달라집니다. 실제 이용 전 공식 안내를 확인하세요.</p>')+
 card("여행지 날씨",'<div class="travelkit-grid"><label>도시명<input id="tkWeatherCity" placeholder="예: Osaka, Japan" value="Tokyo, Japan"></label><button class="primary" id="tkWeatherSearch">날씨 확인</button><div id="tkWeatherResult" class="tk-weather-result">도시를 검색하면 Open-Meteo 공개 예보를 불러옵니다.</div></div>')+
 card("국가별 여행 정보",'<div class="travelkit-grid"><label>국가 선택<select id="tkCountry"><option value="JP">일본</option><option value="TW">대만</option><option value="TH">태국</option><option value="SG">싱가포르</option><option value="GB">영국</option><option value="FR">프랑스</option><option value="US">미국</option><option value="KR">대한민국</option></select></label><div id="tkPowerInfo" class="tk-result"></div><div class="tk-transport"><strong>대중교통 공식 사이트</strong>'+transport.map(x=>'<a href="'+x[1]+'" target="_blank" rel="noopener">'+x[0]+' ↗</a>').join("")+'</div></div>')+
 card("여행 사진 앨범",'<label class="upload-drop">사진 추가<input id="tkPhotos" type="file" accept="image/*" multiple></label><div id="tkPhotoGrid" class="tk-photo-grid"></div><p class="muted">사진은 이 브라우저에 저장되며, 브라우저 데이터 삭제 시 사라질 수 있습니다.</p>')+
 card("여행별 PDF 보고서",'<p>저장된 일정과 경비를 보고서로 정리할 수 있습니다.</p><button class="primary" data-go="report">여행 리포트 만들기 ↗</button>');
 }
 if(page==="settings"){html+=card("계정 및 데이터",'<p id="accountMessage">Google 계정으로 로그인하면 여행 일정과 경비가 계정별로 저장되고 다른 기기에서도 동기화됩니다.</p><p>Firebase Spark 무료 플랜을 사용합니다. 유료 요금제로 자동 전환하지 않습니다.</p><div class="auth-setup-note"><strong>Google 로그인이 되지 않을 때 확인할 설정</strong><ol><li>Firebase Console → Authentication → Sign-in method에서 Google 사용 설정</li><li>Authentication → Settings → Authorized domains에 <code>jin1202h-hub.github.io</code> 추가</li><li>Firestore 데이터베이스 생성 후 저장소의 <code>firestore.rules</code> 게시</li><li>대체 로그인 사용 시 Authentication → Sign-in method에서 Anonymous 사용 설정</li></ol><small>익명 클라우드 로그인은 이메일 없이 클라우드 저장을 지원하지만, 다른 기기에서 같은 계정으로 복구하려면 Google 계정 연결이 필요합니다. 기기 저장 모드는 이 브라우저에만 저장됩니다.</small></div><div class="quick"><button class="primary" id="signInButton">Google로 로그인</button><button type="button" id="anonymousSignIn">익명 클라우드 로그인</button><button id="signOutButton">로그아웃</button><button type="button" id="continueLocal">기기 저장 모드로 계속</button><button id="export">데이터 백업</button><p id="authDiagnostics" class="muted">인증 상태: 확인 대기 중</p></div><p class="muted">로그인 전 데이터는 현재 브라우저에만 저장됩니다. 계정 로그인 후에는 해당 계정의 클라우드 데이터가 우선 적용됩니다.</p>');}
 root.innerHTML=html;
 updateAccount();
 const signInButton=$("#signInButton"),signOutButton=$("#signOutButton");
 $("#guestNumberSelect")?.addEventListener("change",e=>{const n=Math.max(1,Math.min(10,Number(e.target.value)||1));localStorage.setItem("tripflow-guest-number",String(n));storageKey="tripflow-v1-guest-"+n;state=readLocal(storageKey);notify("게스트 "+n+"번 공간으로 전환했습니다.");render();});
 $("#homeSignIn")?.addEventListener("click",startLogin);
 $("#homeSignOut")?.addEventListener("click",async()=>{try{await window.TripflowAuth?.signOut();}catch(err){notify("로그아웃 실패: "+(err?.message||"다시 시도해 주세요."));}});
 $("#homeAccountSettings")?.addEventListener("click",()=>go("settings"));
 if(signInButton)signInButton.disabled=!!signedInUser;
 if(signOutButton)signOutButton.disabled=!signedInUser;
 signInButton?.addEventListener("click",startLogin);
 signOutButton?.addEventListener("click",async()=>{try{await window.TripflowAuth?.signOut();}catch(err){notify("로그아웃 실패: "+(err?.message||"다시 시도해 주세요."));}});
 $("#anonymousSignIn")?.addEventListener("click",startAnonymousLogin);
 $("#continueLocal")?.addEventListener("click",()=>{
  if(signedInUser){localStorage.setItem(guestKey,JSON.stringify(state));signedInUser=null;storageKey=guestKey;state=readLocal(guestKey);updateAccount();render();}
  notify("기기 저장 모드입니다. 이 브라우저에만 저장되며 다른 기기와 자동 동기화되지 않습니다.");
 });
 const diagnostic=$("#authDiagnostics");
 if(diagnostic){const d=window.TripflowAuthDiagnostics||{};diagnostic.textContent="인증 상태: "+(d.status||"초기화 중")+" · 접속 도메인: "+(d.hostname||location.hostname)+" · Firebase 프로젝트: "+(d.projectId||"확인 불가")+(d.lastError?" · 오류: "+(d.lastError.code||d.lastError.message):"");}
 root.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>go(b.dataset.go));
 bindForms();
}
const KOREAN_PLACE_ALIASES={"인천":["ICN"],"인천공항":["ICN"],"서울":["ICN","GMP"],"서울공항":["ICN","GMP"],"김포공항":["GMP"],"김포":["GMP"],"김해":["PUS"],"부산":["PUS"],"제주":["CJU"],"대구":["TAE"],"청주":["CJJ"],"도쿄":["HND","NRT"],"나리타":["NRT"],"하네다":["HND"],"오사카":["KIX","ITM"],"간사이":["KIX"],"교토":["KIX"],"후쿠오카":["FUK"],"삿포로":["CTS"],"나고야":["NGO"],"오키나와":["OKA"],"타이베이":["TPE"],"대만":["TPE"],"가오슝":["KHH"],"홍콩":["HKG"],"마카오":["MFM"],"상하이":["PVG","SHA"],"베이징":["PEK","PKX"],"칭다오":["TAO"],"하노이":["HAN"],"호치민":["SGN"],"다낭":["DAD"],"나트랑":["CXR"],"방콕":["BKK","DMK"],"푸껫":["HKT"],"싱가포르":["SIN"],"쿠알라룸푸르":["KUL"],"발리":["DPS"],"마닐라":["MNL"],"세부":["CEB"],"뉴욕":["JFK","EWR","LGA"],"로스앤젤레스":["LAX"],"샌프란시스코":["SFO"],"시애틀":["SEA"],"밴쿠버":["YVR"],"토론토":["YYZ"],"런던":["LHR","LGW"],"파리":["CDG","ORY"],"로마":["FCO"],"프랑크푸르트":["FRA"],"암스테르담":["AMS"],"두바이":["DXB"],"시드니":["SYD"],"멜버른":["MEL"]};
const KOREAN_STAY_NAMES={"도쿄":"Tokyo","오사카":"Osaka","교토":"Kyoto","후쿠오카":"Fukuoka","삿포로":"Sapporo","나고야":"Nagoya","오키나와":"Okinawa","타이베이":"Taipei","가오슝":"Kaohsiung","홍콩":"Hong Kong","상하이":"Shanghai","베이징":"Beijing","칭다오":"Qingdao","하노이":"Hanoi","호치민":"Ho Chi Minh City","다낭":"Da Nang","나트랑":"Nha Trang","방콕":"Bangkok","푸껫":"Phuket","싱가포르":"Singapore","쿠알라룸푸르":"Kuala Lumpur","발리":"Bali","마닐라":"Manila","세부":"Cebu","뉴욕":"New York","로스앤젤레스":"Los Angeles","샌프란시스코":"San Francisco","시애틀":"Seattle","밴쿠버":"Vancouver","토론토":"Toronto","런던":"London","파리":"Paris","로마":"Rome","프랑크푸르트":"Frankfurt","암스테르담":"Amsterdam","두바이":"Dubai","시드니":"Sydney","멜버른":"Melbourne","제주":"Jeju","부산":"Busan","서울":"Seoul"};
KOREAN_STAY_NAMES["김포"]="Gimpo";KOREAN_STAY_NAMES["김포공항"]="Seoul";KOREAN_STAY_NAMES["인천"]="Incheon";KOREAN_STAY_NAMES["인천공항"]="Incheon";KOREAN_STAY_NAMES["타이중"]="Taichung";KOREAN_STAY_NAMES["화롄"]="Hualien";KOREAN_STAY_NAMES["마카오"]="Macau";KOREAN_STAY_NAMES["자카르타"]="Jakarta";KOREAN_STAY_NAMES["호이안"]="Hoi An";KOREAN_STAY_NAMES["푸꾸옥"]="Phu Quoc";KOREAN_STAY_NAMES["치앙마이"]="Chiang Mai";KOREAN_STAY_NAMES["이스탄불"]="Istanbul";KOREAN_STAY_NAMES["취리히"]="Zurich";KOREAN_STAY_NAMES["바르셀로나"]="Barcelona";KOREAN_STAY_NAMES["마드리드"]="Madrid";KOREAN_STAY_NAMES["프라하"]="Prague";KOREAN_STAY_NAMES["비엔나"]="Vienna";KOREAN_STAY_NAMES["시카고"]="Chicago";KOREAN_STAY_NAMES["호놀룰루"]="Honolulu";KOREAN_STAY_NAMES["하코다테"]="Hakodate";KOREAN_STAY_NAMES["히로시마"]="Hiroshima";KOREAN_STAY_NAMES["고베"]="Kobe";KOREAN_STAY_NAMES["요코하마"]="Yokohama";KOREAN_STAY_NAMES["마쓰야마"]="Matsuyama";KOREAN_STAY_NAMES["오타루"]="Otaru";
function resolveStayPlace(value){const v=String(value||"").trim();if(KOREAN_STAY_NAMES[v])return KOREAN_STAY_NAMES[v];const a=resolveAirport(v);return a?(a.city||a.n):v;}
let airportDirectory=[];
async function loadAirportDirectory(){
 const list=$("#airportOptions");const stayList=$("#stayDestinationOptions");if(!list&&!stayList)return;
 try{
  const response=await fetch("./airports.json");if(!response.ok)throw new Error("airport list unavailable");
  airportDirectory=await response.json();
  if(list)list.innerHTML=airportDirectory.map(a=>'<option value="'+esc(a.n+' ('+a.c+') · '+(a.city?a.city+', ':'')+a.country)+'"></option>').join("");
  if(stayList){const cities=[...new Set(airportDirectory.map(a=>a.city).filter(Boolean))].sort();stayList.innerHTML=cities.map(city=>'<option value="'+esc(city)+'"></option>').join("")+stayList.innerHTML;}
 }catch(error){notify("공항 목록 로딩 실패. IATA 코드로 검색할 수 있습니다.");}
}
function resolveAirport(value){
 const v=String(value||"").trim();if(!v)return null;
 const compact=v.toLowerCase().replace(/[\s·,._-]+/g,"");
 const alias=Object.entries(KOREAN_PLACE_ALIASES).sort((a,b)=>b[0].length-a[0].length).find(([k])=>compact.includes(k.toLowerCase().replace(/[\s·,._-]+/g,"")));
 const match=v.match(/\(([A-Z0-9]{3})\)/);
 const code=match?match[1]:(/^[A-Za-z0-9]{3}$/.test(v)?v.toUpperCase():null);
 if(code){const found=airportDirectory.find(a=>a.c===code);if(found)return found;}
 const lower=v.toLowerCase();
 const codes=alias?alias[1]:(KOREAN_PLACE_ALIASES[v]||[]);const matches=airportDirectory.filter(a=>codes.includes(a.c));
 if(matches.length)return matches.find(a=>["ICN","NRT","KIX","TPE","BKK","JFK","LHR","CDG"].includes(a.c))||matches[0];
 return airportDirectory.find(a=>a.n.toLowerCase()===lower||(a.city||"").toLowerCase()===lower||a.n.toLowerCase().includes(lower)||(a.city||"").toLowerCase().includes(lower))||null;
}
function won(n){return Number(n||0).toLocaleString("ko-KR")+"원";}
function list(arr,type){return arr.length?'<ul class="records">'+arr.map((x,i)=>'<li><span><b>'+esc(x.place||x.item||x.name||x.card||"기록")+'</b><small>'+esc(x.date||x.until||"")+' '+(x.amount?won(x.amount):"")+'</small></span><button data-del="'+type+'" data-i="'+i+'">삭제</button></li>').join("")+'</ul>':'<p class="muted">아직 기록이 없습니다.</p>';}
function bindForms(){
 document.querySelectorAll(".region-filter").forEach(b=>b.addEventListener("click",()=>{
  document.querySelectorAll(".region-filter").forEach(x=>x.classList.toggle("active",x===b));
  document.querySelectorAll(".destination-card").forEach(x=>x.hidden=b.dataset.region!=="all"&&x.dataset.region!==b.dataset.region);
 }));
 $("#applyDiscovery")?.addEventListener("click",()=>{
  const leave=Number($("#leaveCount").value),date=$("#discoveryDate").value;
  const note=leave===0?"주말을 활용한 짧은 여행":("연차 "+leave+"일을 활용한 여행");
  notify(date?note+" · "+date+" 출발 조건을 선택했어요. 여행지를 골라 항공권을 검색하세요.":note+" 여행지를 골라 항공권을 검색하세요.");
  document.querySelector(".destination-heading")?.scrollIntoView({behavior:"smooth",block:"start"});
 });
 $("#swapAirports")?.addEventListener("click",()=>{const from=$("#flightOrigin"),to=$("#flightDestination");if(from&&to){const value=from.value;from.value=to.value;to.value=value;}});
 document.querySelectorAll("[data-flight-mode]").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll("[data-flight-mode]").forEach(x=>x.classList.toggle("active",x===b));$("#multiLegFields").hidden=b.dataset.flightMode!=="multi";$("#flightSearchForm").dataset.mode=b.dataset.flightMode;}));
 $("#flightSearchForm")?.addEventListener("submit",e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));const mode=e.target.dataset.mode||"round";const first=resolveAirport(d.origin);if(!first){notify("첫 출발 공항을 확인해 주세요.");return;}let from=first;const legs=[];const entries=[{to:d.destination,date:d.depart},...(mode==="multi"?[2,3,4].map(n=>({to:d["leg"+n],date:d["date"+n]||d.depart})).filter(x=>x.to):[])];for(const x of entries){const to=resolveAirport(x.to);if(!to){notify("공항 목록 또는 IATA 코드로 도착지를 입력해 주세요.");return;}legs.push({from,to,date:x.date});from=to;}const out=legs.map((x,i)=>{const dt=(x.date||d.depart).replaceAll("-","").slice(2);const url="https://www.skyscanner.co.kr/transport/flights/"+x.from.c.toLowerCase()+"/"+x.to.c.toLowerCase()+"/"+dt+"/?adultsv2="+encodeURIComponent(d.adults)+"&cabinclass="+encodeURIComponent(d.cabin)+"&currency=KRW&locale=ko-KR";return '<article class="multi-leg-result"><b>구간 '+(i+1)+' · '+esc(x.from.city||x.from.n)+' ('+x.from.c+') → '+esc(x.to.city||x.to.n)+' ('+x.to.c+')</b><small>'+esc(x.date||d.depart)+'</small><a class="search-link" target="_blank" rel="noopener" href="'+url+'">해당 구간 검색 ↗</a></article>';}).join("");$("#flightSearchResults").innerHTML='<h3>'+(mode==="multi"?"다구간":"항공권")+' 검색</h3>'+out+'<p class="muted">각 구간별 판매처 검색으로 연결됩니다. 통합 운임은 판매처에서 확인하세요.</p>';});
 $("#staySearchForm")?.addEventListener("submit",e=>{
  e.preventDefault();const d=Object.fromEntries(new FormData(e.target));
  if(d.checkout<=d.checkin){notify("체크아웃 날짜는 체크인 이후여야 합니다.");return;}
  const stayPlace=resolveStayPlace(d.destination);
  const booking='https://www.booking.com/searchresults.ko.html?ss='+encodeURIComponent(stayPlace)+'&checkin='+encodeURIComponent(d.checkin)+'&checkout='+encodeURIComponent(d.checkout)+'&group_adults='+encodeURIComponent(d.adults)+'&no_rooms='+encodeURIComponent(d.rooms)+'&group_children='+encodeURIComponent(d.children);
  const trip='https://kr.trip.com/hotels/list?city='+encodeURIComponent(stayPlace)+'&checkin='+encodeURIComponent(d.checkin)+'&checkout='+encodeURIComponent(d.checkout);
  const agoda='https://www.agoda.com/search?city='+encodeURIComponent(stayPlace)+'&checkIn='+encodeURIComponent(d.checkin)+'&checkOut='+encodeURIComponent(d.checkout)+'&rooms='+encodeURIComponent(d.rooms)+'&adults='+encodeURIComponent(d.adults)+'&children='+encodeURIComponent(d.children);
  $("#staySearchResults").innerHTML='<p>입력한 조건으로 아래 예약 사이트에서 객실 가격을 확인하세요.</p><div class="quick"><a class="search-link" target="_blank" rel="noopener" href="'+booking+'">Booking.com 가격 보기 ↗</a><a class="search-link" target="_blank" rel="noopener" href="'+trip+'">Trip.com 가격 보기 ↗</a><a class="search-link" target="_blank" rel="noopener" href="'+agoda+'">Agoda 가격 보기 ↗</a></div><small>사이트별 검색 URL 형식이 달라 조건이 일부 반영되지 않을 수 있습니다. 검색 결과에서 인원·객실·날짜를 확인하세요.</small>';
 });

 // Open provider pages inside the TRIPFLOW overlay. Providers may still deny iframe embedding.
 const providerModal=$("#providerModal"),providerFrame=providerModal?.querySelector("iframe"),providerOpen=providerModal?.querySelector("[data-provider-open]");
 const closeProvider=()=>{providerModal?.classList.remove("open");if(providerFrame)providerFrame.src="about:blank";document.body.classList.remove("modal-open");};
 providerModal?.querySelector("[data-provider-close]")?.addEventListener("click",closeProvider);
 providerModal?.addEventListener("click",e=>{if(e.target===providerModal)closeProvider();});
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&providerModal?.classList.contains("open"))closeProvider();});
 document.addEventListener("click",e=>{
  const link=e.target.closest("#flightSearchResults a,#staySearchResults a,.world-actions a,.promo-row a,.link-list a");
  if(!link||!/^https?:/i.test(link.href))return;
  e.preventDefault();
  if(providerFrame)providerFrame.src=link.href;
  if(providerOpen)providerOpen.href=link.href;
  providerModal?.classList.add("open");document.body.classList.add("modal-open");
 });
 providerOpen?.addEventListener("click",e=>{e.preventDefault();if(providerOpen.href&&providerOpen.href!=="#")location.href=providerOpen.href;});

 $("#providerModal")?.addEventListener("click",e=>{if(e.target.id==="providerModal")$("#providerModal [data-provider-close]").click();});

 const tkRead=()=>JSON.parse(localStorage.getItem("tripflow-travelkit")||"{}");
 const tkWrite=o=>localStorage.setItem("tripflow-travelkit",JSON.stringify({...tkRead(),...o}));
 const updateDday=()=>{const v=$("#tkDate")?.value,el=$("#tkDday");if(!el)return;if(!v){el.textContent="출발일을 선택하세요.";return;}const n=Math.ceil((new Date(v+"T00:00:00")-new Date(new Date().toDateString()))/86400000);el.textContent=n>0?"출발까지 D-"+n:n===0?"오늘 출발합니다.":"출발일이 "+Math.abs(n)+"일 지났습니다.";tkWrite({date:v});};
 const updateZones=()=>{const a=$("#tkZoneA"),b=$("#tkZoneB"),el=$("#tkTimeDiff");if(!a||!b||!el)return;try{const now=new Date(),fmt=z=>new Intl.DateTimeFormat("ko-KR",{timeZone:z,dateStyle:"short",timeStyle:"short"}).format(now),off=z=>{const p=new Intl.DateTimeFormat("en-US",{timeZone:z,timeZoneName:"longOffset"}).formatToParts(now).find(x=>x.type==="timeZoneName")?.value||"GMT";return Number((offMatch= p.match(/GMT([+-])(\\d{2}):(\\d{2})/))?(offMatch[1]==="-"?-1:1)*(Number(offMatch[2])*60+Number(offMatch[3])):0);};const diff=(off(b.value)-off(a.value))/60;el.textContent=a.options[a.selectedIndex].text+" "+fmt(a.value)+" · "+b.options[b.selectedIndex].text+" "+fmt(b.value)+" · 시차 "+(diff>0?"+":"")+diff+"시간";}catch{el.textContent="시간대를 표시할 수 없습니다.";}}
 $("#tkDate")?.addEventListener("change",updateDday);$("#tkZoneA")?.addEventListener("change",updateZones);$("#tkZoneB")?.addEventListener("change",updateZones);updateDday();updateZones();
 if($("#tkPassport")){const d=tkRead();$("#tkPassport").value=d.passport||"";$("#tkAirport").value=d.airport||"";$("#tkTerminal").value=d.terminal||"";$("#tkBaggage").value=d.baggage||"";const p=$("#tkPassport").value;if(p){const days=Math.ceil((new Date(p+"T00:00:00")-new Date())/86400000);$("#tkPassportAlert").textContent=days<0?"여권 만료일이 지났습니다.":days<180?"여권 만료까지 "+days+"일 남았습니다. 출국 국가의 잔여 유효기간 요건을 확인하세요.":"여권 만료까지 "+days+"일 남았습니다.";}}
 $("#tkSave")?.addEventListener("click",()=>{tkWrite({passport:$("#tkPassport").value,airport:$("#tkAirport").value,terminal:$("#tkTerminal").value,baggage:$("#tkBaggage").value});notify("여행 메모를 저장했습니다.");});
 const power={JP:"일본 · 100V · A형(일부 B형)",TW:"대만 · 110V · A/B형",TH:"태국 · 220V · A/B/C/O형",SG:"싱가포르 · 230V · G형",GB:"영국 · 230V · G형",FR:"프랑스 · 230V · C/E형",US:"미국 · 120V · A/B형",KR:"대한민국 · 220V · C/F형"};
 if($("#tkCountry")){$("#tkPowerInfo").textContent=power[$("#tkCountry").value];$("#tkCountry").addEventListener("change",e=>$("#tkPowerInfo").textContent=power[e.target.value]);}
 $("#tkWeatherSearch")?.addEventListener("click",async()=>{const box=$("#tkWeatherResult"),city=$("#tkWeatherCity").value.trim();if(!city)return;box.textContent="날씨 정보를 불러오는 중…";try{const geo=await fetch("https://geocoding-api.open-meteo.com/v1/search?name="+encodeURIComponent(city)+"&count=1&language=ko&format=json").then(r=>r.json());const p=geo.results?.[0];if(!p)throw new Error("도시를 찾지 못했습니다.");const w=await fetch("https://api.open-meteo.com/v1/forecast?latitude="+p.latitude+"&longitude="+p.longitude+"&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto").then(r=>r.json());const c=w.current;box.innerHTML="<strong>"+esc(p.name+", "+(p.country||""))+"</strong><p>현재 "+c.temperature_2m+"°C · 체감 "+c.apparent_temperature+"°C · 습도 "+c.relative_humidity_2m+"% · 풍속 "+c.wind_speed_10m+" km/h</p><p>오늘 최고 "+w.daily.temperature_2m_max[0]+"°C / 최저 "+w.daily.temperature_2m_min[0]+"°C · 강수확률 "+w.daily.precipitation_probability_max[0]+"%</p><small>Open-Meteo · 현지 시간대 기준</small>";}catch(err){box.textContent="날씨 조회 실패: "+err.message;}}); 
 const photoKey="tripflow-photo-album";const loadPhotos=()=>{try{return JSON.parse(localStorage.getItem(photoKey)||"[]");}catch{return [];}};
 const drawPhotos=()=>{const g=$("#tkPhotoGrid");if(!g)return;g.innerHTML=loadPhotos().map((p,i)=>'<figure><img src="'+p.data+'" alt="'+esc(p.name)+'"><figcaption>'+esc(p.name)+' <button data-photo-del="'+i+'">삭제</button></figcaption></figure>').join("");};
 drawPhotos();$("#tkPhotos")?.addEventListener("change",async e=>{const files=[...e.target.files];const photos=loadPhotos();for(const f of files.slice(0,8)){if(f.size>1200000){notify(f.name+"은 1.2MB를 초과해 제외했습니다.");continue;}const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(f);});photos.push({name:f.name,data});}try{localStorage.setItem(photoKey,JSON.stringify(photos.slice(-30)));drawPhotos();}catch{notify("브라우저 저장 공간이 부족합니다. 사진 크기를 줄여 주세요.");}e.target.value="";});
 $("#tkPhotoGrid")?.addEventListener("click",e=>{const b=e.target.closest("[data-photo-del]");if(!b)return;const p=loadPhotos();p.splice(Number(b.dataset.photoDel),1);localStorage.setItem(photoKey,JSON.stringify(p));drawPhotos();});
 const aiState=$("#aiConnectionState");let aiDraft=null;const chat=$("#travelChat");if(aiState){const endpoint=localStorage.getItem("tripflow-ai-endpoint")||"";aiState.textContent=endpoint?"AI 중계 서버 연결을 확인할 수 있습니다.":"AI 중계 서버가 아직 연결되지 않았습니다. 보안 API 서버 배포와 AI 제공자 키 설정이 필요합니다.";if(endpoint){fetch((endpoint.endsWith("/")?endpoint.slice(0,-1):endpoint)+"/health").then(r=>r.ok?aiState.textContent="AI 중계 서버 연결됨":Promise.reject()).catch(()=>aiState.textContent="AI 중계 서버에 연결할 수 없습니다.");}}
 $("#aiEndpointForm")?.addEventListener("submit",e=>{e.preventDefault();const v=new FormData(e.target).get("endpoint").trim().replace(/\/$/,"");if(!/^https:\/\//i.test(v)){notify("https 주소를 입력해 주세요.");return;}localStorage.setItem("tripflow-ai-endpoint",v);notify("AI 서버 주소를 저장했습니다.");render();});
 $("#travelChatForm")?.addEventListener("submit",async e=>{e.preventDefault();const input=e.target.elements.message,msg=input.value.trim();if(!msg)return;const add=(who,t)=>{const el=document.createElement("div");el.className="chat-message "+who;el.textContent=t;chat.append(el);};add("user",msg);input.value="";const endpoint=localStorage.getItem("tripflow-ai-endpoint")||"";if(!endpoint){add("bot","현재 AI 중계 서버가 연결되지 않았습니다. 실제 AI 응답을 위해서는 서버 주소와 API 키 설정이 필요합니다. 이 화면은 임의의 답변을 AI인 것처럼 표시하지 않습니다.");return;}try{const r=await fetch((endpoint.endsWith("/")?endpoint.slice(0,-1):endpoint)+"/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:msg,history:[]})});if(!r.ok)throw new Error("서버 응답 "+r.status);const data=await r.json();add("bot",data.reply||"응답을 받지 못했습니다.");if(Array.isArray(data.itinerary)){aiDraft=data.itinerary;$("#aiDraftActions").hidden=false;}}catch(err){add("bot","AI 연결 오류: "+err.message);}});
 $("#aiApprovePlan")?.addEventListener("click",()=>{if(!aiDraft?.length)return;state.plans.push(...aiDraft);save();notify("AI 제안 일정을 저장했습니다.");go("itinerary");});$("#aiDiscardPlan")?.addEventListener("click",()=>{aiDraft=null;$("#aiDraftActions").hidden=true;});
 loadAirportDirectory();
 const bind=(id,arr,keys)=>{const f=$("#"+id);if(!f)return;f.onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(f));arr.push(d);save();render();};};
 bind("planForm",state.plans);bind("priceForm",state.prices);bind("dealForm",state.deals);
 $("#promotionUpload")?.addEventListener("change",async e=>{
  const file=e.target.files?.[0];if(!file)return;
  try{
   const raw=await file.text();let rows=[];
   if(file.name.toLowerCase().endsWith(".json")){const parsed=JSON.parse(raw);rows=Array.isArray(parsed)?parsed:(Array.isArray(parsed.promotions)?parsed.promotions:[]);}
   else{
    const grid=raw.trim().split(/\\r?\\n/).map(line=>line.split(",")),headers=(grid.shift()||[]).map(x=>x.trim().toLowerCase());
    rows=grid.map(line=>Object.fromEntries(headers.map((h,i)=>[h,(line[i]||"").trim()])));
   }
   const valid=rows.map(x=>({site:String(x.site||"기타").trim(),name:String(x.name||"").trim(),benefit:String(x.benefit||"").trim(),from:String(x.from||"").trim(),until:String(x.until||"").trim(),url:String(x.url||"").trim(),image:String(x.image||"").trim()})).filter(x=>x.name&&/^https?:\/\//i.test(x.url));
   if(!valid.length)throw new Error("유효한 행사가 없습니다. name과 http(s) 공식 url이 필요합니다.");
   const existing=new Set(state.deals.map(x=>x.url));const fresh=valid.filter(x=>!existing.has(x.url));state.deals.unshift(...fresh);save();notify(fresh.length+"건의 프로모션을 업로드했습니다.");render();
  }catch(err){notify("프로모션 업로드 실패: "+err.message);}
  e.target.value="";
 });
 $("#promotionExport")?.addEventListener("click",()=>{const blob=new Blob([JSON.stringify(state.deals,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="tripflow-promotions.json";a.click();URL.revokeObjectURL(a.href);});

 $("#budgetLimitForm")?.addEventListener("submit",e=>{e.preventDefault();state.budgetLimit=Number(new FormData(e.target).get("budgetLimit")||0);save();render();});
 $("#budgetTripForm")?.addEventListener("submit",e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));const trip=d.trip.trim();if(!trip)return;state.plans.push({trip,title:trip,start:d.start,end:d.end,note:"경비 스케줄"});state.tripBudgets=state.tripBudgets||{};state.tripBudgets[trip]=Number(d.limit||0);save();notify(trip+" 스케줄을 저장했습니다.");render();});
 document.querySelectorAll("[data-budget-trip]").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll("[data-budget-trip]").forEach(x=>x.classList.toggle("active",x===b));const box=$("#budgetQuickEntry");if(box)box.dataset.trip=b.dataset.budgetTrip;}));
 document.querySelectorAll("[data-delete-budget-trip]").forEach(b=>b.addEventListener("click",()=>{const trip=b.dataset.deleteBudgetTrip;if(!confirm("‘"+trip+"’ 스케줄과 연결된 경비 기록을 모두 삭제할까요? 되돌릴 수 없습니다."))return;state.plans=state.plans.filter(p=>(p.trip||p.title)!==trip);state.expenses=state.expenses.filter(x=>x.trip!==trip);if(state.tripBudgets)delete state.tripBudgets[trip];save();notify("스케줄과 연결 경비를 삭제했습니다.");render();}));
 document.querySelectorAll("[data-budget-category]").forEach(b=>b.addEventListener("click",()=>{const box=$("#budgetQuickEntry");const trip=box?.dataset.trip||document.querySelector("[data-budget-trip].active")?.dataset.budgetTrip||document.querySelector("[data-budget-trip]")?.dataset.budgetTrip;if(!trip){notify("먼저 여행 스케줄을 만들어 주세요.");return;}box.dataset.trip=trip;box.innerHTML='<form id="budgetQuickForm" class="category-expense-form budget-quick-form"><h4>'+b.dataset.budgetCategory+' · '+esc(trip)+'</h4><label>금액 (원)<input name="amount" type="number" min="1" required></label><label>메모 (선택)<input name="memo"></label><button class="primary">스케줄에 저장</button></form>';box.querySelector("form").addEventListener("submit",e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));state.expenses.push({trip,category:b.dataset.budgetCategory,item:b.dataset.budgetCategory,date:new Date().toISOString().slice(0,10),amount:Number(d.amount),method:"간편 입력",memo:d.memo||""});save();notify("경비를 스케줄에 저장했습니다.");render();});}));
 $("#mileForm")?.addEventListener("submit",e=>{
  e.preventDefault();
  const d=Object.fromEntries(new FormData(e.target));
  const data={"국내선":[5000,7500,6000,9000,0,0,0,0],"일본":[15000,22500,22500,32500,32500,47500,0,0],"중국":[15000,22500,22500,32500,32500,47500,0,0],"동북아시아":[15000,22500,22500,32500,32500,47500,0,0],"동남아시아":[20000,30000,35000,52500,45000,67500,0,0],"괌":[20000,30000,35000,52500,45000,67500,0,0],"싱가포르":[20000,30000,35000,52500,45000,67500,30000,45000],"서남아시아":[25000,37500,45000,67500,57500,87500,0,0],"타슈켄트":[25000,37500,45000,67500,57500,87500,0,0],"유럽":[35000,52500,62500,92500,80000,120000,0,0],"중동":[35000,52500,62500,92500,80000,120000,0,0],"북미":[35000,52500,62500,92500,80000,120000,0,0],"대양주":[35000,52500,62500,92500,80000,120000,0,0]};
  const r=data[d.region],i=d.cabin==="economy"?0:d.cabin==="prestige"?2:d.cabin==="first"?4:6,unit=r[i+(d.season==="peak"?1:0)];
  if(!unit){$("#mileResult").innerHTML="<p>선택한 좌석 등급은 해당 구간에 적용되지 않습니다. 프리미엄석은 싱가포르 노선에 한해 계산됩니다.</p>";return;}
  const total=unit*Number(d.people||1)*(d.journey==="round"?2:1),balance=Number(d.balance||0);
  $("#mileResult").innerHTML="<h2>필요 마일리지: "+total.toLocaleString("ko-KR")+" 마일</h2><p>1인 편도 "+unit.toLocaleString("ko-KR")+" 마일 · "+d.people+"명 · "+(d.journey==="round"?"왕복":"편도")+"</p><p>"+(balance>=total?"보유 마일로 계산상 충족합니다.":"추가 필요 마일: "+(total-balance).toLocaleString("ko-KR")+" 마일")+"</p><small>실제 보너스 좌석과 세금·유류할증료는 별도입니다.</small>";
});

 const profileKey="tripflow-card-mile-profiles";
 const getProfiles=()=>{try{return JSON.parse(localStorage.getItem(profileKey)||"[]");}catch{return [];}};
 const refreshCardProfiles=()=>{const select=$("#cardProfileSelect");if(!select)return;const keep=select.value;select.innerHTML='<option value="">직접 입력</option>'+getProfiles().map((p,i)=>'<option value="'+i+'">'+esc(p.cardName||p.cardLabel||("저장 카드 "+(i+1)))+'</option>').join("");select.value=keep;};
 refreshCardProfiles();
 $("#saveCardProfile")?.addEventListener("click",()=>{const form=$("#cardMilesForm");if(!form)return;const d=Object.fromEntries(new FormData(form));if(!String(d.cardName||"").trim()){notify("카드 상품명을 입력해 주세요.");return;}const profiles=getProfiles();const keep={};["cardName","baseUnit","baseRate","airRate","overRate","hotelRate","airCap","overCap","hotelCap","cardNotes","eligible"].forEach(k=>keep[k]=d[k]??"");const idx=$("#cardProfileSelect").value;if(idx!=="")profiles[Number(idx)]=keep;else profiles.push(keep);localStorage.setItem(profileKey,JSON.stringify(profiles));refreshCardProfiles();$("#cardProfileSelect").value=String(idx===""?profiles.length-1:idx);notify("카드 적립 규칙을 저장했습니다.");});
 $("#cardProfileSelect")?.addEventListener("change",e=>{if(e.target.value==="")return;const p=getProfiles()[Number(e.target.value)];if(!p)return;const form=$("#cardMilesForm");Object.entries(p).forEach(([k,v])=>{if(form.elements[k])form.elements[k].value=v;});notify("저장한 카드 규칙을 불러왔습니다.");});

$("#cardMilesForm")?.addEventListener("submit",e=>{
  e.preventDefault();
  const d=Object.fromEntries(new FormData(e.target));
  const eligible=d.eligible==="yes";
  let base=Number(d.baseRate||1),air=Number(d.airRate||0),over=Number(d.overRate||0),hotel=Number(d.hotelRate||0),airCap=Number(d.airCap||0)||Infinity,overCap=Number(d.overCap||0)||Infinity,hotelCap=Number(d.hotelCap||0)||Infinity,annualBonus=0;
  const baseMiles=Math.floor(Number(d.domestic||0)/Math.max(1,Number(d.baseUnit||1000)))*base;
  const cappedMiles=(spend,rate,cap)=>{const amount=Number(spend||0);if(!rate)return 0;if(!Number.isFinite(cap))return Math.floor(amount/Math.max(1,Number(d.baseUnit||1000)))*rate;const unit=Math.max(1,Number(d.baseUnit||1000));const capSpend=cap*unit/rate;return Math.floor(Math.min(amount,capSpend)/unit)*rate+Math.floor(Math.max(0,amount-capSpend)/unit);};
  const airlineMiles=cappedMiles(d.airline,air,airCap),overseasMiles=cappedMiles(d.overseas,over,overCap),hotelMiles=cappedMiles(d.premiumSpend,hotel,hotelCap);
  const total=eligible?baseMiles+airlineMiles+overseasMiles+hotelMiles+annualBonus:0;
  $("#cardMilesResult").innerHTML="<h2>예상 적립: "+total.toLocaleString("ko-KR")+" 마일</h2><p>국내 기본 "+baseMiles.toLocaleString()+" · 대한항공 직판 "+airlineMiles.toLocaleString()+" · 해외 "+overseasMiles.toLocaleString()+" · 특급호텔 등 "+hotelMiles.toLocaleString()+" · 연간 보너스 "+annualBonus.toLocaleString()+"</p>"+(eligible?"":"<p>전월 실적 조건 미충족으로 적립을 0으로 계산했습니다.</p>")+"<small>공개된 대표 적립 조건을 단순화한 예상치입니다. 실제 적립은 카드사 매출 분류, 제외 항목 및 잔여 한도에 따라 달라집니다.</small>";
});
 const budgetCalc=()=>{const currency=$("#calcCurrency")?.value||"KRW",rate=currency==="KRW"?1:Number($("#calcRate")?.value||0),people=Math.max(1,Number($("#calcPeople")?.value||1)),days=Math.max(1,Number($("#calcDays")?.value||1)),rows=[...document.querySelectorAll(".calc-cost")].map(x=>({category:x.dataset.category,amount:Number(x.value||0)})),foreign=rows.reduce((sum,x)=>sum+x.amount,0),total=foreign*rate,limit=Number($("#calcLimit")?.value||0),result=$("#budgetCalcResult");if(!result)return;document.querySelectorAll(".calc-currency-label").forEach(x=>x.textContent=currency);result.innerHTML='<div class="budget-calc-metrics"><div><small>총 여행 경비</small><strong>'+won(total)+'</strong></div><div><small>1인당</small><strong>'+won(total/people)+'</strong></div><div><small>1일당</small><strong>'+won(total/days)+'</strong></div><div><small>예산 대비</small><strong>'+(limit?(total<=limit?"잔여 "+won(limit-total):"초과 "+won(total-limit)):"미설정")+'</strong></div></div><div class="budget-calc-breakdown">'+rows.filter(x=>x.amount>0).map(x=>'<div><span>'+esc(x.category)+'</span><b>'+won(x.amount*rate)+'</b><small>'+((total?x.amount*rate/total*100:0).toFixed(1))+'%</small></div>').join("")+'</div><p class="muted">'+(currency==="KRW"?"원화 입력":"입력 합계 "+foreign.toLocaleString("ko-KR")+" "+currency+" × 환율 "+rate.toLocaleString("ko-KR")+"원")+'</p>';};["#calcPeople","#calcDays","#calcCurrency","#calcRate","#calcLimit"].forEach(q=>$(q)?.addEventListener("input",budgetCalc));document.querySelectorAll(".calc-cost").forEach(x=>x.addEventListener("input",budgetCalc));budgetCalc();$("#budgetCalcReset")?.addEventListener("click",()=>{document.querySelectorAll(".calc-cost").forEach(x=>x.value=0);budgetCalc();});$("#budgetCalcSave")?.addEventListener("click",()=>{const rate=$("#calcCurrency").value==="KRW"?1:Number($("#calcRate").value||0);state.budgetLimit=Number($("#calcLimit").value||0);document.querySelectorAll(".calc-cost").forEach(x=>{const amount=Number(x.value||0)*rate;if(amount>0)state.expenses.push({trip:"여행 예산 계산",date:new Date().toISOString().slice(0,10),item:x.dataset.category,category:x.dataset.category,amount:Math.round(amount),method:"예산 계산기",memo:"종합 계산기에서 저장"});});save();notify("계산 결과를 지출 내역에 저장했습니다.");render();});

 $("#timelineForm")?.addEventListener("submit",e=>{e.preventDefault();state.plans.push(Object.fromEntries(new FormData(e.target)));save();notify("타임라인에 저장했습니다.");render();});
 let tripMap=null,tripMapMarker=null;
 const mapStatus=$("#mapStatus");
 const setMapStatus=t=>{if(mapStatus)mapStatus.textContent=t;};
 const ensureMap=()=>{
  const el=$("#tripflowMap");if(!el||!window.L)return null;
  if(!tripMap){tripMap=L.map(el,{scrollWheelZoom:true}).setView([36.5,127.8],5);L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(tripMap);}
  setTimeout(()=>tripMap.invalidateSize(),120);return tripMap;
 };
 const showMapPoint=(lat,lon,label)=>{
  const map=ensureMap();if(!map)return;
  map.setView([lat,lon],14);
  if(tripMapMarker)tripMap.removeLayer(tripMapMarker);
  tripMapMarker=L.marker([lat,lon]).addTo(map).bindPopup(esc(label)).openPopup();
  setMapStatus(label+" · "+lat.toFixed(5)+", "+lon.toFixed(5));
 };
 ensureMap();
 const geocodePlace=async q=>{
  setMapStatus("‘"+q+"’ 위치를 찾는 중…");
  const url="https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q="+encodeURIComponent(q);
  const r=await fetch(url,{headers:{Accept:"application/json"}});if(!r.ok)throw new Error("지도 검색 서버 응답 오류");
  const rows=await r.json();if(!rows.length)throw new Error("검색 결과가 없습니다. 지역명을 조금 더 구체적으로 입력해 주세요.");
  showMapPoint(Number(rows[0].lat),Number(rows[0].lon),rows[0].display_name||q);
 };
 $("#mapSearchForm")?.addEventListener("submit",async e=>{e.preventDefault();try{await geocodePlace(new FormData(e.target).get("place"));}catch(err){setMapStatus(err.message);}});
 $("#mapLocateMe")?.addEventListener("click",()=>{
  if(!navigator.geolocation){setMapStatus("이 기기에서 위치 서비스를 지원하지 않습니다.");return;}
  setMapStatus("위치 권한을 요청하고 있습니다…");
  navigator.geolocation.getCurrentPosition(async pos=>{
   const {latitude,longitude}=pos.coords;showMapPoint(latitude,longitude,"현재 위치");
   try{const r=await fetch("https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat="+latitude+"&lon="+longitude);const d=await r.json();setMapStatus("현재 위치: "+(d.display_name||"좌표 확인 완료"));if(tripMapMarker)tripMapMarker.setPopupContent(esc("현재 위치 · "+(d.name||d.display_name||"내 위치")));}catch{setMapStatus("현재 위치를 표시했습니다.");}
  },err=>setMapStatus(err.code===1?"위치 권한이 거부되었습니다. 브라우저 사이트 설정에서 위치 권한을 허용해 주세요.":"위치를 확인하지 못했습니다. GPS와 위치 서비스를 확인해 주세요."),{enableHighAccuracy:true,timeout:15000,maximumAge:60000});
 });
 document.querySelectorAll("[data-map-place]").forEach(b=>b.addEventListener("click",()=>geocodePlace(b.dataset.mapPlace).catch(err=>setMapStatus(err.message))));

 $("#shareExport")?.addEventListener("click",()=>{const payload={format:"tripflow-share-v1",plans:state.plans,expenses:state.expenses,flightlog:state.flightlog,journal:state.journal};const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}));a.download="tripflow-travel-share.json";a.click();URL.revokeObjectURL(a.href);});
 $("#shareImport")?.addEventListener("change",async e=>{try{const d=JSON.parse(await e.target.files[0].text());if(d.format!=="tripflow-share-v1")throw new Error("공유 파일 형식이 아닙니다.");["plans","expenses","flightlog","journal"].forEach(k=>{if(Array.isArray(d[k]))state[k].push(...d[k]);});save();notify("공유 여행 데이터를 가져왔습니다.");render();}catch(err){notify(err.message);}});
 const fetchCurrency=async()=>{
  const form=$("#currencyForm"),box=$("#currencyResult");if(!form||!box)return;
  const d=Object.fromEntries(new FormData(form));box.textContent="최신 환율을 조회하고 있습니다…";
  try{
   const r=await fetch("https://api.frankfurter.dev/v1/latest?base="+encodeURIComponent(d.from)+"&symbols="+encodeURIComponent(d.to),{cache:"no-store"});
   if(!r.ok)throw new Error("환율 API 응답 오류 ("+r.status+")");
   const x=await r.json(),rate=Number(x.rates?.[d.to]);if(!Number.isFinite(rate))throw new Error("선택한 통화의 환율 데이터가 없습니다.");
   box.innerHTML="<h3>"+Number(d.amount).toLocaleString("ko-KR")+" "+esc(d.from)+" = "+(Number(d.amount)*rate).toLocaleString("ko-KR",{maximumFractionDigits:2})+" "+esc(d.to)+"</h3><p>기준일 "+esc(x.date)+" · 1 "+esc(d.from)+" = "+rate.toLocaleString("ko-KR",{maximumFractionDigits:6})+" "+esc(d.to)+"</p><small>Frankfurter 공개 환율 데이터 · 은행 영업일 기준으로 갱신되며 카드사 적용 환율·수수료와 다를 수 있습니다.</small>";
  }catch(err){box.textContent="환율 조회 실패: "+err.message+" · 잠시 후 다시 시도해 주세요.";}
 };
 $("#currencyForm")?.addEventListener("submit",e=>{e.preventDefault();fetchCurrency();});
 $("#currencyForm")?.querySelectorAll("select,input").forEach(el=>el.addEventListener("change",()=>{if($("#currencyResult")?.textContent)fetchCurrency();}));
 fetchCurrency();
 $("#checklistForm")?.addEventListener("submit",e=>{e.preventDefault();const t=new FormData(e.target).get("text").trim();if(t)state.checklist.push({text:t,done:false});save();render();});
 document.querySelectorAll("[data-check-item]").forEach(b=>b.addEventListener("change",()=>{state.checklist[Number(b.dataset.checkItem)].done=b.checked;save();render();}));
 document.querySelectorAll("[data-check-delete]").forEach(b=>b.addEventListener("click",()=>{state.checklist.splice(Number(b.dataset.checkDelete),1);save();render();}));
 $("#flightLogForm")?.addEventListener("submit",e=>{e.preventDefault();state.flightlog.push(Object.fromEntries(new FormData(e.target)));save();notify("항공편을 저장했습니다.");render();});
 $("#journalForm")?.addEventListener("submit",e=>{e.preventDefault();state.journal.push(Object.fromEntries(new FormData(e.target)));save();notify("여행 일지를 저장했습니다.");render();});

 const taskKey="tripflow-manual-tasks";let tasks=JSON.parse(localStorage.getItem(taskKey)||"null")||["항공권 예약 및 조건 확인","숙소 예약 및 취소 규정 확인","여권·입국 조건 확인","현지 교통 및 이동 계획","여행자 보험 확인"];const drawTasks=()=>{const box=$("#manualTaskList");if(box)box.innerHTML=tasks.map((t,i)=>'<label><input type="checkbox" data-task-check="'+i+'"> <span>'+esc(t)+'</span><button type="button" data-task-delete="'+i+'">삭제</button></label>').join("");};$("#manualTaskForm")?.addEventListener("submit",e=>{e.preventDefault();const value=new FormData(e.target).get("task").trim();if(value){tasks.push(value);localStorage.setItem(taskKey,JSON.stringify(tasks));drawTasks();e.target.reset();}});$("#manualTaskList")?.addEventListener("click",e=>{const b=e.target.closest("[data-task-delete]");if(!b)return;tasks.splice(Number(b.dataset.taskDelete),1);localStorage.setItem(taskKey,JSON.stringify(tasks));drawTasks();});
 document.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{const a={plan:state.plans,expense:state.expenses,deal:state.deals}[b.dataset.del];a.splice(Number(b.dataset.i),1);save();render();});
 $("#print")?.addEventListener("click",()=>print());$("#export")?.addEventListener("click",exportData);
 $("#import")?.addEventListener("change",async e=>{try{state=JSON.parse(await e.target.files[0].text());save();render();}catch{alert("백업 파일을 읽을 수 없습니다.");}});
}
function exportData(){const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="tripflow-backup.json";a.click();URL.revokeObjectURL(a.href);}
function go(p){page=p;render();$("#sidebar").classList.remove("open");}
document.querySelectorAll("[data-page]").forEach(b=>b.onclick=()=>go(b.dataset.page));
$("#profileButton")?.addEventListener("click",()=>go("settings"));
window.addEventListener("tripflow-auth-error",event=>{
 const d=event.detail||{};
 const m={"auth/unauthorized-domain":"Firebase 승인 도메인에 jin1202h-hub.github.io를 등록해야 합니다.","auth/operation-not-allowed":"Firebase Authentication에서 Google 로그인을 활성화해야 합니다.","auth/invalid-api-key":"Firebase 웹 앱 API 키를 확인해야 합니다."};
 notify("Google 로그인 오류 ["+(d.code||"unknown")+"]: "+(m[d.code]||d.message||d.code));
});
window.addEventListener("tripflow-auth-change",async event=>{
  const user=event.detail;
  if(user && (!signedInUser || signedInUser.uid!==user.uid)){
    signedInUser=user;storageKey=guestKey+"-"+user.uid;
    state=readLocal(storageKey);
    updateAccount();render();
    try{
      const cloud=await window.TripflowCloud.load();
      if(cloud && typeof cloud==="object"){
        state={...emptyState(),...cloud};
        for(const key of Object.keys(emptyState()))if(!Array.isArray(state[key]))state[key]=[];
        if(!Number.isFinite(Number(state.budgetLimit)))state.budgetLimit=0;
        localStorage.setItem(storageKey,JSON.stringify(state));
        notify("Firebase 여행 데이터 동기화 완료");
      }else{
        await window.TripflowCloud.save(state);
        notify("이 기기의 여행 데이터를 계정에 저장했습니다.");
      }
      render();
    }catch(err){notify("클라우드 연결 오류: "+(err?.message||"Firestore 설정을 확인해 주세요."));}
  }else if(!user && signedInUser){
    signedInUser=null;storageKey=guestKey;state=readLocal(guestKey);
    updateAccount();render();notify("로그아웃했습니다. 게스트 데이터로 전환했습니다.");
  }
});
$("#mobileMenu").onclick=()=>$("#sidebar").classList.toggle("open");$("#dismissBanner").onclick=()=>$("#integrationBanner").remove();
const themeKey="tripflow-theme";
function applyTheme(mode){
  const selected=mode==="dark"?"dark":"light";
  document.documentElement.dataset.theme=selected;
  document.documentElement.style.colorScheme=selected;
  localStorage.setItem(themeKey,selected);
  const button=$("#themeToggle");
  if(button){
    button.innerHTML=selected==="dark"?'<span class="theme-icon" aria-hidden="true">☀</span><span class="theme-label">화이트 모드</span>':'<span class="theme-icon" aria-hidden="true">☾</span><span class="theme-label">다크 모드</span>';
    button.setAttribute("aria-label",selected==="dark"?"화이트 모드로 전환":"다크 모드로 전환");
  }
  const meta=document.querySelector('meta[name="theme-color"]');
  if(meta)meta.content=selected==="dark"?"#0b141d":"#f7f8f6";
}
applyTheme(localStorage.getItem(themeKey)||"light");
$("#themeToggle")?.addEventListener("click",()=>applyTheme(document.documentElement.dataset.theme==="dark"?"light":"dark"));
render();

