window.MIBLMap = (function(){
  var map=null, markers=[], group=null, stateLayer=null, geoData=null, geoPromise=null, statesVisible=true, lastState=null, lastDestinations=[], hotelGroup=null;
  function colorFor(d, state){
    if(state.visitedDestinations && state.visitedDestinations[d.id]) return "#2E7D5B";
    if(state.bucket.some(function(b){return b.type==="destination"&&b.id===d.id;})) return "#C66B48";
    if(d.hiddenGem) return "#7C4DBE";
    return "#183F35";
  }
  function init(elId, destinations, state, onSelect, filters){
    if(typeof L==="undefined"){ var el=document.getElementById(elId); if(el) el.innerHTML="<div class='alert'>Map library (Leaflet) could not be loaded. Check your connection and reload.</div>"; return null; }
    filters = filters||{};
    destroy();
    lastState=state||{};
    map = L.map(elId,{scrollWheelZoom:true,zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false}).setView([22.5,79.5],5);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:18,attribution:"&copy; <a href='https://www.openstreetmap.org/copyright'>OpenStreetMap</a> contributors"}).addTo(map);
    addStatesLayer();
    group = L.layerGroup().addTo(map);
    plot(destinations,state,onSelect,filters);
    setTimeout(function(){ if(map) map.invalidateSize(); },80);
    return map;
  }
  function statesNote(msg){
    var note=document.getElementById('mapStatesNote');
    if(note) note.innerHTML=msg;
  }
  function loadGeo(){
    if(window.MIBL_INDIA_STATES) return Promise.resolve(window.MIBL_INDIA_STATES);
    if(geoData) return Promise.resolve(geoData);
    if(geoPromise) return geoPromise;
    geoPromise=fetch('assets/india-states.geojson').then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); })
      .then(function(g){ geoData=g; geoPromise=null; return g; }, function(e){ geoPromise=null; throw e; });
    return geoPromise;
  }
  function stateFill(name){
    var visited=false, bucket=false;
    var destsById={};
    (lastDestinations||[]).forEach(function(d){ destsById[d.id]=d; });
    Object.keys(lastState.visitedDestinations||{}).forEach(function(id){ var d=destsById[id]; if(d&&d.state===name) visited=true; });
    (lastState.bucket||[]).forEach(function(b){ if(b.type==="destination"){ var d=destsById[b.id]; if(d&&d.state===name) bucket=true; } });
    if(visited) return "#2E7D5B";
    if(bucket) return "#C66B48";
    return "#C7A45B";
  }
  var lastDestinations=[];
  function addStatesLayer(){
    statesNote("Loading state boundaries…");
    loadGeo().then(function(g){
      if(!map){ return; }
      if(stateLayer){ map.removeLayer(stateLayer); stateLayer=null; }
      stateLayer=L.geoJSON(g,{
        style:function(f){ return {color:"#173F35",weight:1,opacity:.5,fillColor:stateFill(f.properties.name),fillOpacity:.16}; },
        onEachFeature:function(f, layer){
          var p=f.properties||{};
          var count=(lastDestinations||[]).filter(function(d){return d.state===p.name;}).length;
          layer.bindPopup(placeImg(null,p.name)+"<b>"+escapeHtml(p.name)+"</b><br>"+escapeHtml(p.type||"Region")+" · Capital: "+escapeHtml(p.capital||"see profile")
            +"<br>"+count+" destination(s) listed<br><a href='#state/"+encodeURIComponent(p.id||"")+"'>Open state profile →</a>");
          layer.on("mouseover",function(){ this.setStyle({weight:2.5,fillOpacity:.3}); });
          layer.on("mouseout",function(){ if(stateLayer) stateLayer.resetStyle(this); });
        }
      });
      if(statesVisible) stateLayer.addTo(map);
      statesNote("Boundaries: Natural Earth (public domain), simplified for display. Boundaries are indicative, not legal.");
    }).catch(function(e){
      statesNote("State boundaries could not load ("+escapeHtml(e.message)+"). <button class='btn btn-ghost btn-sm' data-action='map-retry-states'>Retry</button> Destination pins still work.");
    });
  }
  function plot(destinations,state,onSelect,filters){
    if(!map||!group) return;
    lastDestinations=destinations||[];
    lastState=state||lastState||{};
    group.clearLayers(); markers=[];
    var bounds=[];
    destinations.forEach(function(d){
      if(d.latitude==null||d.longitude==null) return;
      if(filters){
        if(filters.state && d.state!==filters.state) return;
        if(filters.category && filters.category!=="All" && d.category!==filters.category) return;
        if(filters.status==="visited" && !(state.visitedDestinations&&state.visitedDestinations[d.id])) return;
        if(filters.status==="bucket" && !state.bucket.some(function(b){return b.type==="destination"&&b.id===d.id;})) return;
        if(filters.q && (d.name+" "+d.state+" "+d.district).toLowerCase().indexOf(filters.q.toLowerCase())<0) return;
      }
      var c=colorFor(d,state);
      var icon=L.divIcon({className:"",html:"<div class='marker-pin' style='background:"+c+"'></div>",iconSize:[26,26],iconAnchor:[13,24]});
      var m=L.marker([d.latitude,d.longitude],{icon:icon,title:d.name}).addTo(group);
      m.bindPopup(placeImg(d.id)+"<b>"+escapeHtml(d.name)+"</b><br>"+escapeHtml(d.state)+" · "+escapeHtml(d.category)+"<br><a href='#destination/"+d.id+"'>Open details</a> · <a target='_blank' rel='noopener' href='https://www.google.com/maps/dir/?api=1&destination="+d.latitude+","+d.longitude+"'>Directions</a>");
      m.on("click",function(){ if(onSelect) onSelect(d); });
      markers.push(m); bounds.push([d.latitude,d.longitude]);
    });
    if(bounds.length>1){
      if(filters && filters.route) L.polyline(bounds,{color:"#B96B4C",weight:3,opacity:.85,dashArray:"6 8"}).addTo(group);
      try{ map.fitBounds(bounds,{padding:[30,30]}); }catch(e){}
    }
    else if(bounds.length===1){ map.setView(bounds[0],9); }
    if(stateLayer){ stateLayer.setStyle(function(f){ return {fillColor:stateFill(f.properties.name)}; }); }
    return markers.length;
  }
  function setHotels(points, opts){
    opts=opts||{};
    if(!map) return 0;
    if(hotelGroup){ map.removeLayer(hotelGroup); hotelGroup=null; }
    hotelGroup=L.layerGroup();
    var bounds=[];
    (points||[]).forEach(function(h){
      if(h.latitude==null||h.longitude==null) return;
      var m=L.circleMarker([h.latitude,h.longitude],{radius:6,color:"#123B47",weight:1.5,fillColor:"#1D5C6E",fillOpacity:.85});
      m.bindPopup("<b>"+escapeHtml(h.name)+"</b><br>"+escapeHtml(h.category||"Stay")+" · "+escapeHtml(h.state||"")
        +"<br><a href='#hotel/"+encodeURIComponent(h.id)+"'>Open details</a> · <a target='_blank' rel='noopener' href='https://www.google.com/maps/dir/?api=1&destination="+h.latitude+","+h.longitude+"'>Directions</a>");
      m.on("click",function(){ if(opts.onSelect) opts.onSelect(h); });
      m.addTo(hotelGroup); bounds.push([h.latitude,h.longitude]);
    });
    hotelGroup.addTo(map);
    if(opts.fit&&bounds.length===1){ map.setView(bounds[0],13); }
    else if(opts.fit&&bounds.length>1){ try{ map.fitBounds(bounds,{padding:[30,30],maxZoom:10}); }catch(e){} }
    return bounds.length;
  }
  function clearHotels(){ if(hotelGroup&&map){ map.removeLayer(hotelGroup); } hotelGroup=null; }
  function initHotels(elId, points, opts){
    opts=opts||{};
    init(elId, [], opts.store||{}, null, {});
    return setHotels(points, {fit:true, onSelect:opts.onSelect});
  }
  function toggleStates(){
    statesVisible=!statesVisible;
    if(stateLayer){ if(statesVisible) stateLayer.addTo(map); else map.removeLayer(stateLayer); }
    return statesVisible;
  }
  function retryStates(){ addStatesLayer(); }
  function flyToDestination(d){
    if(map&&d.latitude!=null){ map.flyTo([d.latitude,d.longitude],10); }
  }
  function resetView(){ if(map) map.flyTo([22.5,79.5],5); }
  function destroy(){ if(map){ try{ map.off(); map.remove(); }catch(e){ if(window.console) console.warn("Map cleanup:",e.message); } map=null; group=null; markers=[]; stateLayer=null; hotelGroup=null; } markers=[]; }
  function reset(){ resetView(); }
  function placeImg(id,stateName){
    var p = id ? (window.MIBL_PLACE_IMAGES_BY_ID||{})[id] : (window.MIBL_PLACE_IMAGES_BY_STATE||{})[stateName];
    if(!p||!p.image) return "";
    return "<img loading='lazy' decoding='async' src='"+escapeHtml(p.thumbnail||p.image)+"' alt='"+escapeHtml(p.alt)+"' style='width:100%;height:110px;object-fit:cover;border-radius:8px;margin-bottom:6px;display:block'>";
  }
  function escapeHtml(s){ return String(s||"").replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];}); }
  return {init:init,initHotels:initHotels,setHotels:setHotels,clearHotels:clearHotels,plot:plot,flyToDestination:flyToDestination,resetView:resetView,reset:reset,destroy:destroy,toggleStates:toggleStates,retryStates:retryStates,getMap:function(){return map;}};
})();
