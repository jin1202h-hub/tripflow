(function(){
 let airports=[],globe=null,root=null;
 const koreanAirportAliases={"인천":"ICN","인천공항":"ICN","김포":"GMP","부산":"PUS","김해":"PUS","제주":"CJU","도쿄":"NRT","나리타":"NRT","하네다":"HND","오사카":"KIX","간사이":"KIX","후쿠오카":"FUK","삿포로":"CTS","나고야":"NGO","오키나와":"OKA","타이베이":"TPE","대만":"TPE","홍콩":"HKG","상하이":"PVG","베이징":"PEK","칭다오":"TAO","하노이":"HAN","호치민":"SGN","다낭":"DAD","나트랑":"CXR","방콕":"BKK","푸껫":"HKT","싱가포르":"SIN","쿠알라룸푸르":"KUL","발리":"DPS","마닐라":"MNL","세부":"CEB","뉴욕":"JFK","로스앤젤레스":"LAX","샌프란시스코":"SFO","시애틀":"SEA","밴쿠버":"YVR","토론토":"YYZ","런던":"LHR","파리":"CDG","로마":"FCO","두바이":"DXB","시드니":"SYD","멜버른":"MEL"};

 const $=s=>document.querySelector(s);
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 function sunPosition(){const now=new Date(),start=new Date(Date.UTC(now.getUTCFullYear(),0,0));const day=Math.floor((now-start)/86400000),decl=23.44*Math.sin(2*Math.PI*(284+day)/365),lon=(12-(now.getUTCHours()+now.getUTCMinutes()/60))*15,latR=decl*Math.PI/180,lonR=lon*Math.PI/180;return{x:Math.cos(latR)*Math.sin(lonR)*120,y:Math.sin(latR)*120,z:Math.cos(latR)*Math.cos(lonR)*120};}
 function setDestination(a){
  $("#worldAirportName").textContent=a.n;$("#worldAirportMeta").textContent=[a.city,a.country,a.c].filter(Boolean).join(" · ");
  const links={worldFlight:"https://www.google.com/travel/flights?q="+encodeURIComponent("Flights from ICN to "+a.c),worldSky:"https://www.skyscanner.co.kr/transport/flights/icn/"+a.c.toLowerCase()+"/",worldBooking:"https://www.booking.com/searchresults.ko.html?ss="+encodeURIComponent(a.city||a.n),worldAgoda:"https://www.agoda.com/search?city="+encodeURIComponent(a.city||a.n)};
  Object.entries(links).forEach(([id,url])=>{const link=$("#"+id);link.href=url;link.target="_blank";link.rel="noopener noreferrer";link.removeAttribute("data-popup-url");});
  if(globe)globe.pointOfView({lat:a.lat,lng:a.lng,altitude:1.7},700);
 }
 async function mount(){
  const page=$("#pageRoot");if(!page||!page.querySelector(".flive-home")||page.querySelector(".world-explorer"))return;
  root=document.createElement("section");root.className="world-explorer";
  root.innerHTML='<div class="world-head"><div><span class="eyebrow">TRIPFLOW GLOBAL</span><h2>세계 어디든, 공항에서 바로 탐색</h2><p>정기 여객 서비스 공항 4,012곳을 지도에 표시합니다. 지구본의 점이나 공항 검색으로 목적지를 선택하세요.</p></div><div class="world-time" id="worldClock"></div></div><div class="world-layout"><div class="globe-frame"><div id="tripflowGlobe" role="img" aria-label="전 세계 공항 4,012곳이 표시된 지구본"></div><div class="globe-hint">드래그 회전 · 휠 확대 · 공항 점 선택 · 현재 UTC 기준 낮과 밤</div></div><aside class="world-detail"><span class="eyebrow">SELECTED AIRPORT</span><h3 id="worldAirportName">공항 선택</h3><p id="worldAirportMeta">지도에서 공항을 선택하세요.</p><div class="world-price-row"><div><small>항공권</small><strong>판매처 실시간 조회</strong><em>실제 운임 확인</em></div><div><small>숙소</small><strong>예약처 실시간 조회</strong><em>객실·날짜별 확인</em></div></div><div class="world-actions"><a id="worldFlight" href="#" data-popup-url="#">Google Flights</a><a id="worldSky" href="#" data-popup-url="#">Skyscanner</a><a id="worldBooking" href="#" data-popup-url="#">Booking.com</a><a id="worldAgoda" href="#" data-popup-url="#">Agoda</a></div><small class="world-disclaimer">현재 공급사의 직접 요금 API는 연결되지 않았습니다. 검색은 판매처의 현재 가격 페이지를 내부 팝업으로 엽니다. 실제 가격과 재고는 예약처에서 최종 확인해야 합니다.</small></aside></div><div class="airport-picker"><label>공항명·도시·IATA 코드로 찾기<input id="worldAirportSearch" type="search" placeholder="예: 인천 / Tokyo / LHR"></label><div id="worldAirportMatches" class="airport-matches"></div><div class="airport-count" id="airportCount">공항 목록 불러오는 중…</div></div><div class="world-account-dashboard"><div><span class="eyebrow">MY TRIPFLOW</span><h3>내 여행 대시보드</h3><p>로그인 후 개인 일정과 예산을 계정에 저장하고 이어서 관리하세요.</p></div><div class="dashboard-shortcuts"><button data-go="itinerary">여행 일정</button><button data-go="budget">경비 관리</button><button data-go="report">여행 리포트</button><button data-go="settings">로그인·계정 설정</button></div></div>';
  page.prepend(root);
  root.addEventListener("click",e=>{const b=e.target.closest("[data-airport-code]");if(b){const a=airports.find(x=>x.c===b.dataset.airportCode);if(a)setDestination(a);}});
  const search=$("#worldAirportSearch"),matches=$("#worldAirportMatches");
  search.addEventListener("input",()=>{const q=search.value.trim().toLowerCase();if(q.length<2){matches.innerHTML="";return;}const alias=koreanAirportAliases[search.value.trim()];const found=airports.filter(a=>(alias?a.c===alias:[a.n,a.city,a.c,a.country].some(v=>String(v||"").toLowerCase().includes(q)))).slice(0,18);matches.innerHTML=found.map(a=>'<button type="button" data-airport-code="'+esc(a.c)+'"><b>'+esc(a.n)+'</b><small>'+esc([a.city,a.country,a.c].filter(Boolean).join(" · "))+'</small></button>').join("")||"<p>검색 결과가 없습니다.</p>";});
  root.querySelector(".dashboard-shortcuts").addEventListener("click",e=>{const b=e.target.closest("[data-go]");if(b)document.querySelector('[data-page="'+b.dataset.go+'"]')?.click();});
  try{
   const response=await fetch("./airports.json");if(!response.ok)throw new Error("airport data unavailable");airports=await response.json();
   $("#airportCount").textContent=airports.length.toLocaleString("ko-KR")+"개 공항 · 정기 여객 운항 · IATA 코드 포함";
   const initial=airports.find(a=>a.c==="NRT")||airports.find(a=>a.c==="ICN")||airports[0];if(initial)setDestination(initial);
   if(typeof window.Globe!=="function"){$("#airportCount").textContent="지구본 엔진을 불러오지 못했습니다. 공항명 검색은 계속 사용할 수 있습니다.";return;}
   const el=$("#tripflowGlobe");
   globe=window.Globe()(el).globeImageUrl("https://unpkg.com/three-globe/example/img/earth-dark.jpg").backgroundColor("rgba(0,0,0,0)").showAtmosphere(true).atmosphereColor("#789db4").atmosphereAltitude(0.12).pointsData(airports).pointLat("lat").pointLng("lng").pointColor(d=>d.type==="large_airport"?"#e5bd83":d.type==="medium_airport"?"#90bac8":"#718d9d").pointAltitude(0.006).pointRadius(d=>d.type==="large_airport"?0.035:d.type==="medium_airport"?0.024:0.016).pointResolution(8).pointLabel(d=>"<b>"+String(d.n||"Airport")+"</b><br>"+String(d.city||"")+" · "+String(d.c||"")+"<br>"+String(d.country||"")).onPointClick(setDestination);
   globe.pointOfView({lat:28,lng:125,altitude:2.05},0);
   const scene=globe.scene();let sun=null;if(window.THREE){scene.add(new THREE.AmbientLight(0x91a4b7,0.7));sun=new THREE.DirectionalLight(0xffffff,2.0);sun.position.set(...Object.values(sunPosition()));scene.add(sun);}
   const clock=()=>{if(sun)sun.position.set(...Object.values(sunPosition()));$("#worldClock").textContent="현재 UTC "+new Intl.DateTimeFormat("ko-KR",{timeZone:"UTC",hour:"2-digit",minute:"2-digit",hour12:false}).format(new Date())+" · 낮/밤 조명";};clock();setInterval(clock,60000);
   globe.controls().autoRotate=false;globe.controls().enableDamping=true;globe.controls().dampingFactor=0.08;globe.controls().minDistance=globe.controls().getDistance()*0.72;globe.controls().maxDistance=globe.controls().getDistance()*2.6;
  }catch(e){$("#airportCount").textContent="공항 데이터 로딩 실패. 새로고침 후 다시 시도해 주세요.";}
 }
 const observer=new MutationObserver(()=>{if(!root||!document.body.contains(root))mount();});
 function start(){const page=$("#pageRoot");if(page){observer.observe(page,{childList:true,subtree:true});mount();}}
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();