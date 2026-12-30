(function(){
  const places=[
    {name:"서울",country:"대한민국",lat:37.5665,lng:126.978,code:"ICN"},
    {name:"도쿄",country:"일본",lat:35.6762,lng:139.6503,code:"TYO"},
    {name:"오사카",country:"일본",lat:34.6937,lng:135.5023,code:"KIX"},
    {name:"타이베이",country:"대만",lat:25.033,lng:121.5654,code:"TPE"},
    {name:"방콕",country:"태국",lat:13.7563,lng:100.5018,code:"BKK"},
    {name:"다낭",country:"베트남",lat:16.0544,lng:108.2022,code:"DAD"},
    {name:"싱가포르",country:"싱가포르",lat:1.3521,lng:103.8198,code:"SIN"},
    {name:"파리",country:"프랑스",lat:48.8566,lng:2.3522,code:"PAR"},
    {name:"런던",country:"영국",lat:51.5072,lng:-0.1276,code:"LON"},
    {name:"뉴욕",country:"미국",lat:40.7128,lng:-74.006,code:"NYC"},
    {name:"밴쿠버",country:"캐나다",lat:49.2827,lng:-123.1207,code:"YVR"},
    {name:"시드니",country:"호주",lat:-33.8688,lng:151.2093,code:"SYD"}
  ];
  let active=places[1], globeInstance=null;
  const flightUrl=p=>"https://www.google.com/travel/flights?q="+encodeURIComponent("Flights from Seoul to "+p.name);
  const stayUrl=p=>"https://www.booking.com/searchresults.ko.html?ss="+encodeURIComponent(p.name);
  function mount(){
    const root=document.querySelector("#pageRoot");
    if(!root || !document.querySelector(".flive-home") || root.querySelector(".world-explorer"))return;
    const section=document.createElement("section");
    section.className="world-explorer";
    section.innerHTML='<div class="world-head"><div><span class="eyebrow">GLOBAL PRICE EXPLORER</span><h2>지구본에서 여행 가격 탐색</h2><p>도시를 선택해 항공권과 숙소 검색으로 이동하세요. 실제 가격은 판매처가 반환한 최신 결과만 표시합니다.</p></div><div class="world-legend"><span class="flight-dot"></span>항공권 검색 <span class="stay-dot"></span>숙소 검색</div></div><div class="world-layout"><div class="globe-frame"><div id="tripflowGlobe" role="img" aria-label="도시를 선택할 수 있는 3D 지구본"></div><div class="globe-hint">드래그하여 회전 · 휠로 확대 · 점을 눌러 도시 선택</div></div><aside class="world-detail"><span class="eyebrow">SELECTED DESTINATION</span><h3 id="worldCity">도쿄</h3><p id="worldCountry">일본</p><div class="world-price-row"><div><small>항공권 가격</small><strong>실시간 조회 필요</strong><em>공식 판매처 검색</em></div><div><small>숙소 1박 가격</small><strong>실시간 조회 필요</strong><em>예약처 검색</em></div></div><div class="world-actions"><a id="worldFlight" target="_blank" rel="noopener">항공권 가격 검색 ↗</a><a id="worldStay" target="_blank" rel="noopener">숙소 가격 검색 ↗</a></div><small class="world-disclaimer">현재 TRIPFLOW 내부에 공급사 실시간 요금 API가 연결되어 있지 않습니다. 숫자를 임의로 표시하지 않으며, 링크를 열어 판매처의 현재 요금과 재고를 확인합니다.</small></aside></div><div class="world-city-strip" id="worldCityStrip"></div>';
    root.prepend(section);
    const strip=section.querySelector("#worldCityStrip");
    strip.innerHTML=places.map((p,i)=>'<button type="button" data-city="'+i+'">'+p.name+' <small>'+p.code+'</small></button>').join("");
    function select(p){
      active=p;
      section.querySelector("#worldCity").textContent=p.name;
      section.querySelector("#worldCountry").textContent=p.country+" · "+p.code;
      section.querySelector("#worldFlight").href=flightUrl(p);
      section.querySelector("#worldStay").href=stayUrl(p);
      strip.querySelectorAll("button").forEach((b,i)=>b.classList.toggle("active",places[i]===p));
      if(globeInstance)globeInstance.pointOfView({lat:p.lat,lng:p.lng, altitude:1.7},700);
    }
    strip.addEventListener("click",e=>{const b=e.target.closest("[data-city]");if(b)select(places[Number(b.dataset.city)]);});
    select(active);
    const load=()=>{
      if(typeof window.Globe!=="function")return;
      const el=section.querySelector("#tripflowGlobe");
      globeInstance=window.Globe()(el)
        .globeImageUrl("https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg")
        .backgroundColor("rgba(0,0,0,0)")
        .showAtmosphere(true).atmosphereColor("#8bb9ad").atmosphereAltitude(0.16)
        .pointsData(places).pointLat("lat").pointLng("lng").pointColor(()=>"#f0b65b")
        .pointAltitude(0.025).pointRadius(0.48).pointLabel(d=>d.name+" · "+d.country)
        .onPointClick(d=>select(d))
        .labelsData(places).labelLat("lat").labelLng("lng").labelText("name")
        .labelSize(0.55).labelDotRadius(0.18).labelColor(()=>"#eaf3ed")
        .labelResolution(2);
      globeInstance.pointOfView({lat:active.lat,lng:active.lng,altitude:1.8},0);
      const controls=globeInstance.controls();controls.autoRotate=true;controls.autoRotateSpeed=0.35;
      setTimeout(()=>{try{globeInstance.width(el.clientWidth);globeInstance.height(el.clientHeight);}catch{}},200);
    };
    if(window.Globe)load();
    else if(!document.querySelector('script[data-tripflow-globe]')){
      const s=document.createElement("script");s.src="https://unpkg.com/globe.gl";s.async=true;s.dataset.tripflowGlobe="1";s.onload=load;document.head.appendChild(s);
    }
  }
  const observer=new MutationObserver(()=>mount());
  function start(){const root=document.querySelector("#pageRoot");if(root){observer.observe(root,{childList:true,subtree:true});mount();}}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();