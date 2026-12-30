const $=s=>document.querySelector(s);
const names={home:"홈",flights:"항공권",stays:"숙소",tours:"투어 · 티켓",deals:"프로모션",assistant:"여행 상담",itinerary:"여행 일정",budget:"경비 관리",prices:"가격 비교 그래프",miles:"마일리지 계산기",report:"여행 리포트",settings:"연동 설정"};
const guestKey="tripflow-v1";
const emptyState=()=>({plans:[],expenses:[],prices:[],deals:[],miles:[]});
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
  html='<section class="flive-home"><div class="flive-topline"><span>TRIPFLOW / WEEKEND DISCOVERY</span><span>SMART TRAVEL PLANNER</span></div><section class="home-account"><div><span class="eyebrow">MY TRIPFLOW ACCOUNT</span><h2>'+(signedInUser?'로그인되어 있습니다':'내 여행을 저장하고 이어서 관리하세요')+'</h2><p>'+(signedInUser?esc(signedInUser.displayName||signedInUser.email||'로그인 사용자')+' · 일정과 경비 클라우드 동기화':'Google 계정으로 로그인하면 여행 일정과 경비를 다른 기기에서도 이어서 관리할 수 있습니다.')+'</p></div><div class="quick">'+(signedInUser?'<button id="homeSignOut">로그아웃</button>':'<button class="primary" id="homeSignIn">Google로 로그인</button>')+'<button id="homeAccountSettings">계정 설정</button></div></section><div class="flive-hero"><p class="eyebrow">YOUR NEXT WEEKEND, DISCOVERED</p><h1>이번 주말, 어디로<br><em>떠나볼까요?</em></h1><p class="flive-sub">쓸 수 있는 연차와 여행 시기에 맞춰 다음 여행지를 찾아보세요.</p><div class="leave-panel"><label>사용 가능한 연차<select id="leaveCount"><option value="0">연차 0일 · 주말 여행</option><option value="1">연차 1일</option><option value="2" selected>연차 2일</option><option value="3">연차 3일</option><option value="4">연차 4일</option><option value="5">연차 5일</option></select></label><label>여행 시작일<input id="discoveryDate" type="date"></label><label>여행 기간<select id="tripLength"><option value="2">2박 3일</option><option value="3" selected>3박 4일</option><option value="4">4박 5일</option><option value="5">5박 6일</option><option value="7">7박 8일</option></select></label><button class="primary" id="applyDiscovery">조건 적용</button></div></div><div class="destination-heading"><div><p class="eyebrow">DESTINATIONS TO EXPLORE</p><h2>지금 떠나기 좋은 여행지</h2><p>FLIVE에서 실제 왕복 항공권 가격과 날짜별 운임을 확인하세요. TRIPFLOW는 확인되지 않은 가격을 임의로 표시하지 않습니다.</p></div><div class="destination-filters"><button class="region-filter active" data-region="all">전체</button><button class="region-filter" data-region="japan">일본</button><button class="region-filter" data-region="asia">아시아</button><button class="region-filter" data-region="long">장거리</button></div></div><div class="destination-grid" id="destinationGrid">' + destinations.map((d,i)=>'<article class="destination-card" data-region="'+d[2]+'"><div class="destination-number">'+String(i+1).padStart(2,"0")+'</div><div class="destination-info"><span>'+d[1]+'</span><h3>'+d[0]+'</h3><small>추천 일정 · '+d[3]+'</small></div><a href="'+d[4]+'" target="_blank" rel="noopener">FLIVE 가격 확인 ↗</a></article>').join("") + '</div><div class="flive-note"><span>TRIPFLOW</span><p>목적지를 선택하면 FLIVE의 실제 항공권 가격 검색으로 이동합니다. FLIVE에서 최신 운임과 날짜별 가격을 확인하세요.</p></div><div class="grid three flive-stats">' + card("나의 여행 일정",'<strong class="metric">'+state.plans.length+'</strong><p>저장된 일정</p>')+card("여행 경비",'<strong class="metric">'+state.expenses.length+'</strong><p>저장된 지출 기록</p>')+card("여행 도구",'<div class="quick"><button data-go="itinerary">일정 만들기</button><button data-go="budget">예산 관리</button><button data-go="miles">마일리지 계산</button></div>')+'</div></section>';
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
  html+=card("① 여행 스케줄 만들기",'<p class="muted">먼저 여행 이름과 기간만 저장합니다. 세부 일정은 입력하지 않아도 됩니다.</p><form id="budgetTripForm" class="form-grid"><label>스케줄 이름<input name="trip" placeholder="예: 오사카 여행" required></label><label>출발일<input name="start" type="date"></label><label>귀국일<input name="end" type="date"></label><label>총 예산 (원)<input name="limit" type="number" min="0"></label><button class="primary">스케줄 저장</button></form><div class="budget-trip-switch">'+(trips.length?trips.map(t=>'<button type="button" class="budget-trip-chip" data-budget-trip="'+esc(t)+'">'+esc(t)+'</button>').join(""):'<span class="muted">저장된 스케줄이 없습니다.</span>')+'</div>')+
  card("② 경비 카테고리 대시보드",'<p class="muted">카테고리를 터치하고 금액을 입력하면 선택한 스케줄에 저장됩니다.</p><div class="budget-category-dashboard">'+tiles+'</div><div id="budgetQuickEntry"><p class="muted">스케줄을 선택한 다음 카테고리를 터치하세요.</p></div>')+
  card("③ 스케줄별 합계",'<div class="budget-summary"><div><small>전체 지출</small><strong>'+won(total)+'</strong></div><div><small>스케줄</small><strong>'+trips.length+'개</strong></div><div><small>기록</small><strong>'+state.expenses.length+'건</strong></div></div>'+(grouped.length?grouped.map(([name,items])=>{const vals=cats.map(c=>({c,v:items.filter(x=>x.category===c).reduce((a,x)=>a+Number(x.amount||0),0)})).filter(x=>x.v>0);const sum=vals.reduce((a,x)=>a+x.v,0);let cursor=0;const stops=vals.map(x=>{const a=cursor;cursor+=x.v;return 'var(--pie-'+(cats.indexOf(x.c)%10)+') '+(a/sum*100)+'% '+(cursor/sum*100)+'%';});return '<section class="trip-expense-group"><header><h4>'+esc(name)+'</h4><strong>'+won(sum)+'</strong></header><div class="expense-pie-wrap"><div class="expense-pie" style="background:conic-gradient('+stops.join(",")+')"></div><div class="expense-pie-legend">'+vals.map(x=>'<div><i style="background:var(--pie-'+(cats.indexOf(x.c)%10)+')"></i><span>'+x.c+'</span><b>'+won(x.v)+'</b><small>'+Math.round(x.v/sum*100)+'%</small></div>').join("")+'</div></div></section>';}).join(""):'<p class="muted">카테고리별 경비가 저장되면 여기에 합산됩니다.</p>'))
 } if(page==="prices"){html+=card("가격 직접 기록",'<p class="muted">직접 확인한 금액만 저장합니다. 자동 실시간 가격이 아닙니다.</p><form id="priceForm" class="form-grid">'+field("날짜","date","date")+field("상품 / 구간","item")+field("가격 (원)","amount","number")+'<button class="primary">가격 저장</button></form>')+card("기록 그래프",'<div class="bars">'+state.prices.map(x=>'<div><span>'+esc(x.date)+' · '+esc(x.item)+'</span><b style="height:'+Math.max(8,Math.min(180,Number(x.amount)/10000))+'px"></b><small>'+won(x.amount)+'</small></div>').join("")+'</div>');}
 if(page==="deals"){const sites=["FLIVE","대한항공","아시아나항공","Skyscanner","Booking.com","Agoda","Trip.com","Hotels.com","Airbnb","기타"];const deals=state.deals||[];html+=card("웹사이트별 프로모션 대시보드",'<p class="muted">공식 페이지에서 확인한 행사만 기록합니다. 종료·적용 조건은 원문에서 확인하세요.</p><div class="promo-site-grid">'+sites.map(site=>{const rows=deals.filter(x=>x.site===site);return '<section class="promo-site-card"><h4>'+site+'</h4><strong>'+rows.length+'건</strong><small>'+rows.filter(x=>!x.until||x.until>=new Date().toISOString().slice(0,10)).length+' 진행·예정</small></section>';}).join("")+'</div><form id="dealForm" class="form-grid"><label>사이트<select name="site">'+sites.map(x=>'<option>'+x+'</option>').join("")+'</select></label><label>행사명<input name="name" required></label><label>혜택 요약<input name="benefit"></label><label>시작일<input name="from" type="date"></label><label>종료일<input name="until" type="date"></label><label>공식 링크<input name="url" type="url" required></label><button class="primary">프로모션 기록</button></form>')+card("저장된 행사",deals.length?deals.map(x=>'<article class="promo-row"><div><small>'+esc(x.site||"기타")+' · '+esc(x.from||"기간 미정")+' ~ '+esc(x.until||"종료일 미정")+'</small><h4>'+esc(x.name)+'</h4><p>'+esc(x.benefit||"혜택 상세 확인")+'</p></div><a class="search-link" target="_blank" rel="noopener" href="'+esc(x.url)+'">공식 페이지 ↗</a></article>').join(""):'<p class="muted">아직 검증된 프로모션이 없습니다.</p>');}
 if(page==="assistant"){const savedTasks=JSON.parse(localStorage.getItem("tripflow-manual-tasks")||"null")||["항공권 예약 및 조건 확인","숙소 예약 및 취소 규정 확인","여권·입국 조건 확인","현지 교통 및 이동 계획","여행자 보험 확인"];html+=card("직접 관리하는 여행 준비 목록",'<p class="muted">자동으로 일정을 판단하거나 항목을 생성하지 않습니다. 필요한 항목을 직접 추가하고 완료 여부를 관리하세요.</p><form id="manualTaskForm" class="manual-task-form"><input name="task" placeholder="직접 추가할 준비 항목" required><button class="primary">항목 추가</button></form><div id="manualTaskList" class="manual-task-list">'+savedTasks.map((t,i)=>'<label><input type="checkbox" data-task-check="'+i+'"> <span>'+esc(t)+'</span><button type="button" data-task-delete="'+i+'">삭제</button></label>').join("")+'</div>');}
 if(page==="miles"){
  const rows=[["국내선",5000,7500,6000,9000,0,0,0,0],["일본",15000,22500,22500,32500,32500,47500,0,0],["중국",15000,22500,22500,32500,32500,47500,0,0],["동북아시아",15000,22500,22500,32500,32500,47500,0,0],["동남아시아",20000,30000,35000,52500,45000,67500,0,0],["괌",20000,30000,35000,52500,45000,67500,0,0],["싱가포르",20000,30000,35000,52500,45000,67500,30000,45000],["서남아시아",25000,37500,45000,67500,57500,87500,0,0],["타슈켄트",25000,37500,45000,67500,57500,87500,0,0],["유럽",35000,52500,62500,92500,80000,120000,0,0],["중동",35000,52500,62500,92500,80000,120000,0,0],["북미",35000,52500,62500,92500,80000,120000,0,0],["대양주",35000,52500,62500,92500,80000,120000,0,0]];
  html+=card("SKYPASS 보너스 항공권 계산기",'<p class="muted">대한민국 출발 기준 편도 공제표로 계산합니다. 왕복·인원·보유 마일리지를 반영합니다. 프리미엄석은 현재 싱가포르 노선에 한해 표시합니다.</p><form id="mileForm" class="form-grid"><label>도착 지역<select name="region">'+rows.map(r=>'<option>'+r[0]+'</option>').join("")+'</select></label><label>좌석 등급<select name="cabin"><option value="economy">일반석</option><option value="prestige">프레스티지석</option><option value="first">일등석</option><option value="premium">프리미엄석 (싱가포르 전용)</option></select></label><label>시즌<select name="season"><option value="off">평수기</option><option value="peak">성수기</option></select></label><label>여정<select name="journey"><option value="one">편도</option><option value="round">왕복</option></select></label><label>탑승 인원<input name="people" type="number" min="1" max="9" value="1"></label><label>보유 마일리지<input name="balance" type="number" min="0" value="0"></label><button class="primary">필요 마일 계산</button></form><div id="mileResult" class="mile-result"></div>')+
  card("신용카드 사용액 → 예상 SKYPASS 적립",'<p class="muted">카드별 적립률과 월·연간 한도를 반영한 예상치입니다. 실제 적립은 카드사 매출 분류·제외 항목·실적 조건에 따라 달라집니다.</p><form id="cardMilesForm" class="form-grid"><label>적립 규칙 이름 (선택)<input name="cardName" placeholder="예: 기본 적립 시나리오"></label><label>국내 일반 결제액 (원)<input name="domestic" type="number" min="0" value="1000000"></label><label>대한항공 직판 항공권 결제액 (원)<input name="airline" type="number" min="0" value="0"></label><label>해외 결제액 (원화 환산)<input name="overseas" type="number" min="0" value="0"></label><label>특급호텔·백화점·골프장 결제액 (원)<input name="premiumSpend" type="number" min="0" value="0"></label><label>연간 총 이용액 (원)<input name="annualSpend" type="number" min="0" value="0"></label><label>신규 발급 첫해<select name="firstYear"><option value="yes">첫해</option><option value="no">2차년도 이후</option></select></label><label>전월 실적 조건 충족<select name="eligible"><option value="yes">충족</option><option value="no">미충족</option></select></label><label>기본 적립 단위 (원)<input name="baseUnit" type="number" min="1" value="1000"></label><label>기본 적립 마일 (단위당)<input name="baseRate" type="number" min="0" step="0.1" value="1"></label><label>대한항공 추가 적립률<input name="airRate" type="number" min="0" step="0.1" value="1"></label><label>해외 추가 적립률<input name="overRate" type="number" min="0" step="0.1" value="1"></label><label>특별 업종 추가 적립률<input name="hotelRate" type="number" min="0" step="0.1" value="1"></label><button class="primary">예상 적립 마일 계산</button></form><div id="cardMilesResult" class="mile-result"></div><p class="muted">카드 상품 선택·비교가 아닌, 사용자가 입력한 가상의 적립 규칙으로 계산하는 학습용 계산기입니다.</p>')+
  card("대한항공 보너스 항공권 공제 마일리지표 · 편도",'<div class="table-scroll"><table class="award-table"><thead><tr><th>도착 지역</th><th>일반석<br>평수기 / 성수기</th><th>프레스티지석<br>평수기 / 성수기</th><th>일등석<br>평수기 / 성수기</th><th>프리미엄석<br>평수기 / 성수기</th></tr></thead><tbody>'+rows.map(r=>'<tr><th>'+r[0]+'</th><td>'+r[1].toLocaleString()+' / '+r[2].toLocaleString()+'</td><td>'+r[3].toLocaleString()+' / '+r[4].toLocaleString()+'</td><td>'+(r[5]?r[5].toLocaleString()+' / '+r[6].toLocaleString():'—')+'</td><td>'+(r[7]?r[7].toLocaleString()+' / '+r[8].toLocaleString():'—')+'</td></tr>').join("")+'</tbody></table></div><p class="muted">대한민국 출발 기준. 국내선·국제선 연결은 구간별 별도 공제이며 세금·유류할증료는 별도입니다. 성수기는 탑승일 기준입니다.</p><a class="search-link" href="https://www.koreanair.com/contents/skypass/use-miles/award-ticket/redemption" target="_blank" rel="noopener">대한항공 공식 공제 마일리지 및 노선별 성수기 확인 ↗</a>');
 } if(page==="report"){html+=card("여행 리포트",'<p>일정 '+state.plans.length+'개 · 지출 '+state.expenses.length+'건 · 가격 메모 '+state.prices.length+'건</p><button class="primary" id="print">인쇄 / PDF 저장</button> <button id="export">데이터 백업</button> <label class="file-label">백업 복원<input id="import" type="file" accept="application/json"></label>');}
 if(page==="settings"){html+=card("계정 및 데이터",'<p id="accountMessage">Google 계정으로 로그인하면 여행 일정과 경비가 계정별로 저장되고 다른 기기에서도 동기화됩니다.</p><p>Firebase Spark 무료 플랜을 사용합니다. 유료 요금제로 자동 전환하지 않습니다.</p><div class="auth-setup-note"><strong>Google 로그인이 되지 않을 때 확인할 설정</strong><ol><li>Firebase Console → Authentication → Sign-in method에서 Google 사용 설정</li><li>Authentication → Settings → Authorized domains에 <code>jin1202h-hub.github.io</code> 추가</li><li>Firestore 데이터베이스 생성 후 저장소의 <code>firestore.rules</code> 게시</li><li>대체 로그인 사용 시 Authentication → Sign-in method에서 Anonymous 사용 설정</li></ol><small>익명 클라우드 로그인은 이메일 없이 클라우드 저장을 지원하지만, 다른 기기에서 같은 계정으로 복구하려면 Google 계정 연결이 필요합니다. 기기 저장 모드는 이 브라우저에만 저장됩니다.</small></div><div class="quick"><button class="primary" id="signInButton">Google로 로그인</button><button type="button" id="anonymousSignIn">익명 클라우드 로그인</button><button id="signOutButton">로그아웃</button><button type="button" id="continueLocal">기기 저장 모드로 계속</button><button id="export">데이터 백업</button><p id="authDiagnostics" class="muted">인증 상태: 확인 대기 중</p></div><p class="muted">로그인 전 데이터는 현재 브라우저에만 저장됩니다. 계정 로그인 후에는 해당 계정의 클라우드 데이터가 우선 적용됩니다.</p>');}
 root.innerHTML=html;
 updateAccount();
 const signInButton=$("#signInButton"),signOutButton=$("#signOutButton");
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

 // External booking providers block iframe embedding (often HTTP 403). Let target=_blank links open directly instead.
 $("#providerModal [data-provider-close]")?.addEventListener("click",()=>{const m=$("#providerModal");m.classList.remove("open");m.querySelector("iframe").src="about:blank";document.body.classList.remove("modal-open");});
 $("#providerModal")?.addEventListener("click",e=>{if(e.target.id==="providerModal")$("#providerModal [data-provider-close]").click();});
 loadAirportDirectory();
 const bind=(id,arr,keys)=>{const f=$("#"+id);if(!f)return;f.onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(f));arr.push(d);save();render();};};
 bind("planForm",state.plans);bind("priceForm",state.prices);bind("dealForm",state.deals);
 $("#budgetLimitForm")?.addEventListener("submit",e=>{e.preventDefault();state.budgetLimit=Number(new FormData(e.target).get("budgetLimit")||0);save();render();});
 $("#budgetTripForm")?.addEventListener("submit",e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));const trip=d.trip.trim();if(!trip)return;state.plans.push({trip,title:trip,start:d.start,end:d.end,note:"경비 스케줄"});state.tripBudgets=state.tripBudgets||{};state.tripBudgets[trip]=Number(d.limit||0);save();notify(trip+" 스케줄을 저장했습니다.");render();});
 document.querySelectorAll("[data-budget-trip]").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll("[data-budget-trip]").forEach(x=>x.classList.toggle("active",x===b));const box=$("#budgetQuickEntry");if(box)box.dataset.trip=b.dataset.budgetTrip;}));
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
$("#cardMilesForm")?.addEventListener("submit",e=>{
  e.preventDefault();
  const d=Object.fromEntries(new FormData(e.target));
  const eligible=d.eligible==="yes";
  let base=Number(d.baseRate||1),air=Number(d.airRate||0),over=Number(d.overRate||0),hotel=Number(d.hotelRate||0),airCap=Infinity,overCap=Infinity,hotelCap=Infinity,annualBonus=0;
  const baseMiles=Math.floor(Number(d.domestic||0)/Math.max(1,Number(d.baseUnit||1000)))*base;
  const cappedMiles=(spend,rate,cap)=>{const amount=Number(spend||0);if(!rate)return 0;if(!Number.isFinite(cap))return Math.floor(amount/Math.max(1,Number(d.baseUnit||1000)))*rate;const unit=Math.max(1,Number(d.baseUnit||1000));const capSpend=cap*unit/rate;return Math.floor(Math.min(amount,capSpend)/unit)*rate+Math.floor(Math.max(0,amount-capSpend)/unit);};
  const airlineMiles=cappedMiles(d.airline,air,airCap),overseasMiles=cappedMiles(d.overseas,over,overCap),hotelMiles=cappedMiles(d.premiumSpend,hotel,hotelCap);
  const total=eligible?baseMiles+airlineMiles+overseasMiles+hotelMiles+annualBonus:0;
  $("#cardMilesResult").innerHTML="<h2>예상 적립: "+total.toLocaleString("ko-KR")+" 마일</h2><p>국내 기본 "+baseMiles.toLocaleString()+" · 대한항공 직판 "+airlineMiles.toLocaleString()+" · 해외 "+overseasMiles.toLocaleString()+" · 특급호텔 등 "+hotelMiles.toLocaleString()+" · 연간 보너스 "+annualBonus.toLocaleString()+"</p>"+(eligible?"":"<p>전월 실적 조건 미충족으로 적립을 0으로 계산했습니다.</p>")+"<small>공개된 대표 적립 조건을 단순화한 예상치입니다. 실제 적립은 카드사 매출 분류, 제외 항목 및 잔여 한도에 따라 달라집니다.</small>";
});
 const budgetCalc=()=>{const currency=$("#calcCurrency")?.value||"KRW",rate=currency==="KRW"?1:Number($("#calcRate")?.value||0),people=Math.max(1,Number($("#calcPeople")?.value||1)),days=Math.max(1,Number($("#calcDays")?.value||1)),rows=[...document.querySelectorAll(".calc-cost")].map(x=>({category:x.dataset.category,amount:Number(x.value||0)})),foreign=rows.reduce((sum,x)=>sum+x.amount,0),total=foreign*rate,limit=Number($("#calcLimit")?.value||0),result=$("#budgetCalcResult");if(!result)return;document.querySelectorAll(".calc-currency-label").forEach(x=>x.textContent=currency);result.innerHTML='<div class="budget-calc-metrics"><div><small>총 여행 경비</small><strong>'+won(total)+'</strong></div><div><small>1인당</small><strong>'+won(total/people)+'</strong></div><div><small>1일당</small><strong>'+won(total/days)+'</strong></div><div><small>예산 대비</small><strong>'+(limit?(total<=limit?"잔여 "+won(limit-total):"초과 "+won(total-limit)):"미설정")+'</strong></div></div><div class="budget-calc-breakdown">'+rows.filter(x=>x.amount>0).map(x=>'<div><span>'+esc(x.category)+'</span><b>'+won(x.amount*rate)+'</b><small>'+((total?x.amount*rate/total*100:0).toFixed(1))+'%</small></div>').join("")+'</div><p class="muted">'+(currency==="KRW"?"원화 입력":"입력 합계 "+foreign.toLocaleString("ko-KR")+" "+currency+" × 환율 "+rate.toLocaleString("ko-KR")+"원")+'</p>';};["#calcPeople","#calcDays","#calcCurrency","#calcRate","#calcLimit"].forEach(q=>$(q)?.addEventListener("input",budgetCalc));document.querySelectorAll(".calc-cost").forEach(x=>x.addEventListener("input",budgetCalc));budgetCalc();$("#budgetCalcReset")?.addEventListener("click",()=>{document.querySelectorAll(".calc-cost").forEach(x=>x.value=0);budgetCalc();});$("#budgetCalcSave")?.addEventListener("click",()=>{const rate=$("#calcCurrency").value==="KRW"?1:Number($("#calcRate").value||0);state.budgetLimit=Number($("#calcLimit").value||0);document.querySelectorAll(".calc-cost").forEach(x=>{const amount=Number(x.value||0)*rate;if(amount>0)state.expenses.push({trip:"여행 예산 계산",date:new Date().toISOString().slice(0,10),item:x.dataset.category,category:x.dataset.category,amount:Math.round(amount),method:"예산 계산기",memo:"종합 계산기에서 저장"});});save();notify("계산 결과를 지출 내역에 저장했습니다.");render();});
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
$("#mobileMenu").onclick=()=>$("#sidebar").classList.toggle("open");$("#dismissBanner").onclick=()=>$("#integrationBanner").remove();render();

