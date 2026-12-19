/* My India Bucket List — SPA application logic */
(function(){
"use strict";
var $=function(s,r){return (r||document).querySelector(s);};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));};
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
window.toast=function(msg,err){var t=document.createElement("div");t.className="toast"+(err?" err":"");t.textContent=msg;$("#toasts").appendChild(t);setTimeout(function(){t.remove();},3600);};
var store=MIBLStore.load();
var DATA=null;
var F={destQ:"",destState:"All",destCat:"All",destSort:"popular",stateQ:"",stateType:"All",foodQ:"",foodState:"All",foodCat:"All",cultureQ:"",cultureType:"All",bucketQ:"",bucketCol:"All",bucketSort:"priority",bucketStatus:"all",journalQ:"",festMonth:"All",festState:"All",mapQ:"",mapState:"All",mapCat:"All",mapStatus:"all",searchQ:"",searchState:"All",searchKind:"all",searchStatus:"all",craftQ:"",craftState:"All",wildQ:"",wildState:"All",wildType:"All",natureCat:"All",galleryCat:"All",compareA:"",compareB:"",hiddenState:"All",hiddenCat:"All",hotelQ:"",hotelState:"All",hotelCat:"All",hotelStar:"All",hotelAmenity:"All",hotelSort:"name",compareHotels:[],mapHotels:false,mapHotelCat:"All"};
var editingTripId=null, editingJournalId=null, pendingBucket=null, editingRoadId=null, pendingRoadStops=[];
var GRADS=[["#183F35","#2E7D5B"],["#C66B48","#C5A66A"],["#102E28","#183F35"],["#7C4DBE","#183F35"],["#B7791F","#C66B48"],["#1D5C6E","#183F35"],["#8A3B20","#C5A66A"]];
function persist(){ MIBLStore.save(store); var bc=$("#bucketCount"); if(bc) bc.textContent=store.bucket.length; }
function initials(name){ return name.split(/\s+/).filter(Boolean).slice(0,2).map(function(w){return w[0];}).join("").toUpperCase(); }
function gradFor(name){ var h=0; for(var i=0;i<name.length;i++) h=(h*31+name.charCodeAt(i))>>>0; var g=GRADS[h%GRADS.length]; return "linear-gradient(135deg,"+g[0]+","+g[1]+")"; }
function imgForDest(id){ return (DATA.images||[]).filter(function(x){return x.destinationId===id && x.permissionVerified && x.imageUrl;}); }
function primaryImgForDest(id){ var a=imgForDest(id); return a.find(function(x){return x.featured;})||a[0]||null; }
function imgForStateName(stateName){ return (DATA.images||[]).filter(function(x){return x.state===stateName && x.permissionVerified && x.imageUrl;}); }
function imgFallback(el,name){
  el.onerror=null; var p=el.parentElement; if(!p) return;
  var src=el.getAttribute('src')||"", alt=el.getAttribute('alt')||name;
  var overlay=p.querySelector('.card-art-overlay'); var overlayHtml=overlay?overlay.outerHTML:"";
  p.classList.add('img-failed');
  p.innerHTML="<div class='img-fallback' style='background:"+gradFor(name)+"'><span class='mono'>"+esc(initials(name))+"</span><span class='img-fallback-note'>Photograph could not load</span><button type='button' class='btn btn-ghost btn-sm img-retry'>Retry photo</button></div>"+overlayHtml;
  var btn=p.querySelector('.img-retry');
  if(btn) btn.onclick=function(){
    var img=document.createElement('img');
    img.loading='lazy'; img.decoding='async'; img.alt=alt; img.src=src;
    img.onload=function(){ img.classList.add('loaded'); };
    img.onerror=function(){ imgFallback(img,name); };
    p.classList.remove('img-failed');
    p.innerHTML=""; p.appendChild(img);
    if(overlayHtml){ var holder=document.createElement('div'); holder.innerHTML=overlayHtml; p.appendChild(holder.firstChild); }
  };
}
window.MIBLImgFallback=imgFallback;
function art(name,cat,sub,imgUrl,alt){
  var bg="background:"+gradFor(name);
  if(imgUrl){
    return "<div class='card-art has-photo' style='"+bg+"'><img loading='lazy' decoding='async' src='"+esc(imgUrl)+"' alt='"+esc(alt||name)+"' onload=\"this.classList.add('loaded')\" onerror=\"MIBLImgFallback(this,'"+esc(name).replace(/'/g,"\\'")+"')\"><div class='card-art-overlay'><span class='chip catpos'>"+esc(cat||"India")+"</span>"+(sub?"<span class='art-sub'>"+esc(sub)+"</span>":"")+"</div></div>";
  }
  return "<div class='card-art' style='"+bg+"' role='img' aria-label='"+esc(name)+" illustration'><span class='chip catpos'>"+esc(cat||"India")+"</span><span class='mono'>"+esc(initials(name))+"</span>"+(sub?"<span style='margin-left:auto;text-align:right;font-size:12px'>"+esc(sub)+"</span>":"")+"</div>";
}
function artDest(d,sub){ var im=primaryImgForDest(d.id); return art(d.name,d.category,sub||d.state, im?im.thumbnailUrl||im.imageUrl:"", im?im.altText:d.name); }
function destById(id){ return (DATA.destinations||[]).find(function(d){return d.id===id;}); }
function stateById(id){ return (DATA.states||[]).find(function(s){return s.id===id;}); }
function stateTypeOf(stateName){ var s=(DATA.states||[]).find(function(x){return x.name===stateName;}); return s?s.type:"State"; }
function keyOf(type,id){ return type+":"+id; }
function bucketEntry(type,id){ return store.bucket.find(function(b){return b.type===type&&b.id===id;}); }
function collections(){ var c=MIBLStore.DEFAULT_COLLECTIONS.slice(); (store.bucket||[]).forEach(function(b){ if(b.collection&&c.indexOf(b.collection)<0) c.push(b.collection); }); store.customCollections.forEach(function(x){ if(c.indexOf(x)<0)c.push(x); }); return c; }
function addBucket(type,id,name,state,opts){
  opts=opts||{};
  var ex=bucketEntry(type,id);
  if(ex){ toast("Already in your bucket list."); location.hash="#bucket"; return ex; }
  var entry={key:keyOf(type,id),type:type,id:id,name:name,state:state,collection:opts.collection||defaultCollection(type),priority:opts.priority||"Medium",targetDate:opts.targetDate||"",notes:opts.notes||"",rating:opts.rating||"",addedAt:Date.now(),visited:!!opts.visited};
  store.bucket.push(entry); persist(); return entry;
}
function defaultCollection(type){ return {destination:"Places to visit",food:"Food to taste",culture:"Culture to explore",railway:"Adventure experiences",roadtrip:"Adventure experiences",experience:"Culture to explore",festival:"Festivals to experience",unesco:"Heritage destinations",craft:"Arts and crafts to discover",wildlife:"Wildlife and nature"}[type]||"Places to visit"; }
function removeBucket(key){ store.bucket=store.bucket.filter(function(b){return b.key!==key;}); persist(); }
function toggleVisitedDest(id){
  if(store.visitedDestinations[id]) delete store.visitedDestinations[id]; else store.visitedDestinations[id]=true;
  var b=bucketEntry("destination",id); if(b) b.visited=!!store.visitedDestinations[id];
  persist();
}
function exploredSets(){
  var states=new Set(), uts=new Set();
  Object.keys(store.visitedDestinations||{}).forEach(function(id){ var d=destById(id); if(d){ (stateTypeOf(d.state)==="Union Territory"?uts:states).add(d.state);} });
  store.bucket.forEach(function(b){ if(b.type==="destination"&&b.visited){ var d=destById(b.id); if(d){ (stateTypeOf(d.state)==="Union Territory"?uts:states).add(d.state);} } else if(b.visited&&b.state){ (stateTypeOf(b.state)==="Union Territory"?uts:states).add(b.state);} });
  return {states:states,uts:uts};
}
function stats(){
  var ex=exploredSets();
  var foodsTried=Object.keys(store.foodTried||{}).length;
  var cult=Object.keys(store.cultureDone||{}).length;
  var unescoV=Object.keys(store.unescoVisited||{}).length + Object.keys(store.visitedDestinations||{}).filter(function(id){var d=destById(id);return d&&d.unesco;}).length;
  return {statesTotal:28,utsTotal:8,destTotal:(DATA.destinations||[]).length,bucket:store.bucket.length,visited:Object.keys(store.visitedDestinations||{}).length,statesEx:ex.states.size,utsEx:ex.uts.size,foods:foodsTried,cult:cult,unesco:unescoV,rail:Object.keys(store.railDone||{}).length,road:Object.keys(store.roadDone||{}).length,wild:Object.keys(store.wildDone||{}).length,crafts:Object.keys(store.craftDone||{}).length,fest:Object.keys(store.festDone||{}).length};
}
function isVisitedDest(id){ return !!store.visitedDestinations[id]; }
function distanceKm(a,b){
  var R=6371, rad=Math.PI/180;
  var dLat=(b.latitude-a.latitude)*rad, dLng=(b.longitude-a.longitude)*rad;
  var h=Math.sin(dLat/2)*Math.sin(dLat/2)+Math.cos(a.latitude*rad)*Math.cos(b.latitude*rad)*Math.sin(dLng/2)*Math.sin(dLng/2);
  return 2*R*Math.asin(Math.sqrt(h));
}
function nearbyDestinations(d, limit){
  return (DATA.destinations||[]).filter(function(x){ return x.id!==d.id && x.latitude!=null && x.longitude!=null; })
    .map(function(x){ return {d:x, km:distanceKm(d,x)}; })
    .sort(function(a,b){ return a.km-b.km; })
    .slice(0, limit||4);
}
function destCard(d, extra){
  var inB=!!bucketEntry("destination",d.id), vis=isVisitedDest(d.id);
  return "<article class='card'>"+artDest(d,d.state)+"<div class='card-body'><h3><a href='#destination/"+d.id+"' style='color:inherit;text-decoration:none'>"+esc(d.name)+"</a></h3>"
    +"<div class='meta'>"+esc(d.state)+" · "+esc(d.district||"")+"</div>"
    +(vis?"<span class='badge badge-ok'>Visited ✓</span>":"")+(inB?"<span class='badge badge-terra'>In bucket list ★</span>":"")+(d.unesco?"<span class='badge'>UNESCO</span>":"")+(d.hiddenGem?"<span class='badge badge-soft'>Hidden Gem</span>":"")
    +"<p style='margin:0;color:var(--muted);font-size:14px'>"+esc(d.description.slice(0,150))+"…</p>"
    +(extra||"")
    +"<div class='card-actions'><a class='btn btn-green btn-sm' href='#destination/"+d.id+"'>Details</a>"
    +"<button class='btn btn-primary btn-sm' data-action='add-bucket' data-type='destination' data-id='"+d.id+"'>"+(inB?"In Bucket List":"★ Bucket List")+"</button>"
    +"<button class='btn btn-ghost btn-sm' data-action='toggle-visited' data-id='"+d.id+"'>"+(vis?"Undo Visited":"Mark Visited")+"</button></div></div></article>";
}
function emptyState(title,text,cta){ return "<div class='empty'><h3>"+esc(title)+"</h3><p>"+esc(text)+"</p>"+(cta||"")+"</div>"; }
function sectionHead(eyebrow,title,link){ return "<div class='section-head'><div><p class='eyebrow'>"+esc(eyebrow)+"</p><h2 style='margin:.1em 0'>"+esc(title)+"</h2></div>"+(link||"")+"</div>"; }
function unique(arr){ return arr.filter(function(v,i){return arr.indexOf(v)===i;}); }

/* ---------- Views ---------- */
function vHome(){
  var s=stats();
  var pct=Math.round((s.statesEx+s.utsEx)/36*100);
  var rec=(DATA.destinations||[]).filter(function(d){return d.popularity>=4;}).sort(function(a,b){return b.popularity-a.popularity;}).slice(0,4);
  var hidden=(DATA.destinations||[]).filter(function(d){return d.hiddenGem;}).slice(0,4);
  var cont=store.bucket.filter(function(b){return !b.visited;}).slice(0,4);
  var now=new Date(); var upcoming=(store.trips||[]).filter(function(t){return !t.end || new Date(t.end)>=now;}).sort(function(a,b){return (a.start||"").localeCompare(b.start||"");}).slice(0,4);
  var foods=(DATA.foods||[]).filter(function(f){return !store.foodTried[f.id];}).slice(0,4);
  var cult=(DATA.culture||[]).slice(0,4);
  var memories=(store.journal||[]).slice(0,3);
  var recent=(store.recentDestinations||[]).map(destById).filter(Boolean).slice(0,4);
  var topStates=(DATA.states||[]).slice().sort(function(a,b){ return (DATA.destinations||[]).filter(function(d){return d.state===b.name;}).length-(DATA.destinations||[]).filter(function(d){return d.state===a.name;}).length; }).slice(0,8);
  var order=["North India","South India","East India","West India","Central India","Northeast India"];
  var grouped={}; order.forEach(function(r){grouped[r]=[];});
  (DATA.states||[]).forEach(function(st){grouped[regionGroupOf(st)].push(st);});
  var contHtml=cont.length? "<div class='grid'>"+cont.map(function(b){var d=destById(b.id); return d?destCard(d):"<div class='card'><div class='card-body'><h3>"+esc(b.name)+"</h3><div class='meta'>"+esc(b.type)+" · "+esc(b.collection)+"</div><a class='btn btn-ghost btn-sm' href='#bucket'>Open in bucket list</a></div></div>";}).join("")+"</div>" : emptyState("Nothing saved yet","Add places you dream of with the ★ Bucket List button on any destination — they will wait for you here.","<a class='btn btn-primary' href='#destinations'>Explore Destinations</a>");
  var upHtml=upcoming.length? "<div class='grid'>"+upcoming.map(tripCard).join("")+"</div>" : emptyState("No upcoming trips","Create a trip in the Travel Planner with dates, day-wise plans and a budget.","<a class='btn btn-primary' href='#planner'>Plan a Trip</a>");
  var memHtml=memories.length? "<div class='grid'>"+memories.map(journalCard).join("")+"</div>" : emptyState("Your journal is empty","After a trip, save photos and moments here — your personal passport stamps of India.","<a class='btn btn-primary' href='#journal'>Write a Memory</a>");
  function homeCat(cat,title){
    var list=(DATA.destinations||[]).filter(function(d){return d.category===cat;}).slice(0,2);
    return "<div class='panel'><h3>"+esc(title)+"</h3>"+(list.length?list.map(function(d){return "<p style='margin:6px 0'><a href='#destination/"+d.id+"'>"+esc(d.name)+"</a> <span class='meta'>· "+esc(d.state)+"</span></p>";}).join(""):"<p class='meta'>No verified entries yet.</p>")+"<a class='btn btn-ghost btn-sm' href='#destinations' data-action-link-dest-cat='"+esc(cat)+"'>See all →</a></div>";
  }
  return ""
  +"<section class='hero' style='--hero-img:url(&quot;https://upload.wikimedia.org/wikipedia/commons/thumb/d/da/Taj-Mahal.jpg/1280px-Taj-Mahal.jpg&quot;)'><p class='eyebrow' style='color:var(--gold)'>My India Bucket List</p><h1>Discover Incredible India</h1><p>Explore extraordinary destinations, timeless heritage, vibrant cultures and unforgettable flavours across all 28 states and 8 Union Territories.</p>"
  +"<form id='heroSearchForm' class='searchbar' role='search' style='max-width:520px;margin-top:16px;position:relative;z-index:2'><span aria-hidden='true'>⌕</span><label class='sr-only' for='heroSearchInput'>Search India</label><input id='heroSearchInput' type='search' placeholder='Search a state, dish, festival, monument…' autocomplete='off'><button class='btn btn-primary btn-sm' type='submit'>Search</button></form>"
  +"<div class='row'><a class='btn btn-primary' href='#explore'>Explore India</a><a class='btn btn-ghost' style='color:#F7F4EC;border-color:#F7F4EC' href='#bucket'>Build My Bucket List</a></div><p class='hero-credit'>Taj Mahal, Agra · Photo: Yann Forget / CC BY-SA 4.0 · Wikimedia Commons</p></section>"
  +"<div class='stats'>"
  +stat(s.statesTotal,"States")+stat(s.utsTotal,"Union Territories")+stat(s.destTotal,"Destinations in database")+stat(s.bucket,"In your bucket list")+stat(s.visited,"Destinations visited")+stat(s.statesEx+" / 28","States explored")+stat(s.utsEx+" / 8","UTs explored")+stat(s.foods,"Foods tried")+stat(s.cult,"Cultural experiences")+stat(s.unesco,"UNESCO sites visited")
  +"</div>"
  +"<section class='section'>"+sectionHead("My India Exploration Progress","Your Journey So Far","<a class='btn btn-ghost btn-sm' href='#progress'>Achievements</a>")
  +"<div class='panel'><div style='display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px'><b>"+s.statesEx+" states + "+s.utsEx+" UTs explored</b><span class='meta'>"+pct+"% of India (36 regions)</span></div><div class='progress' style='margin-top:10px'><i style='width:"+pct+"%'></i></div><div class='card-actions'><a class='btn btn-ghost btn-sm' href='#passport'>Open Passport</a><a class='btn btn-ghost btn-sm' href='#progress'>Full Dashboard</a></div></div></section>"
  +"<section class='section'>"+sectionHead("Continue","Continue Exploring","<a class='btn btn-ghost btn-sm' href='#bucket'>My Bucket List</a>")+contHtml+"</section>"
  +"<section class='section'>"+sectionHead("Planner","My Upcoming Trips","<a class='btn btn-ghost btn-sm' href='#planner'>Travel Planner</a>")+upHtml+"</section>"
  +"<section class='section'>"+sectionHead("Handpicked","Featured Destinations","<a class='btn btn-ghost btn-sm' href='#destinations'>All Destinations</a>")+"<div class='grid'>"+rec.map(destCard).join("")+"</div></section>"
  +"<section class='section'>"+sectionHead("Directory","States & Union Territories","<a class='btn btn-ghost btn-sm' href='#states'>All 36</a>")+"<div style='display:flex;flex-wrap:wrap;gap:8px'>"+topStates.map(function(st){return "<a class='chip' style='text-decoration:none' href='#state/"+st.id+"'>"+esc(st.name)+"</a>";}).join("")+"</div></section>"
  +"<section class='section'>"+sectionHead("Regions","Six Ways Across India","<a class='btn btn-ghost btn-sm' href='#explore'>Explore India</a>")+"<div class='grid'>"+order.map(function(r){return "<article class='card'><div class='card-body'><h3>"+esc(r)+"</h3><div class='meta'>"+(grouped[r]||[]).length+" region(s)</div><p style='margin:0;color:var(--muted);font-size:14px'>"+esc((grouped[r]||[]).slice(0,4).map(function(x){return x.name;}).join(", "))+"</p><a class='btn btn-ghost btn-sm' href='#explore'>Browse →</a></div></article>";}).join("")+"</div></section>"
  +"<section class='section'>"+sectionHead("Taste","Foods to Try","<a class='btn btn-ghost btn-sm' href='#food'>Food Explorer</a>")+"<div class='grid'>"+foods.map(foodCard).join("")+"</div></section>"
  +"<section class='section'>"+sectionHead("Live it","Cultural Experiences","<a class='btn btn-ghost btn-sm' href='#culture'>Culture Explorer</a>")+"<div class='grid'>"+cult.map(cultureCard).join("")+"</div></section>"
  +"<section class='section'>"+sectionHead("Celebrate","Festivals of India","<a class='btn btn-ghost btn-sm' href='#festivals'>Festival Calendar</a>")+"<div class='grid'>"+(DATA.festivals||[]).slice(0,3).map(function(f){return genericCard(f,f.name,"Festival",[f.state,f.month+" · "+f.date],f.description,"<a class='btn btn-green btn-sm' href='#festivals'>Festival Calendar</a>");}).join("")+"</div></section>"
  +"<section class='section'>"+sectionHead("Heritage","UNESCO World Heritage","<a class='btn btn-ghost btn-sm' href='#unesco'>All Sites</a>")+"<div class='grid'>"+(DATA.unesco||[]).slice(0,4).map(unescoCard).join("")+"</div></section>"
  +"<section class='section'>"+sectionHead("Wildlife","Wildlife & Nature","<a class='btn btn-ghost btn-sm' href='#wildlife'>All Wildlife</a>")+"<div class='grid'>"+(DATA.wildlife||[]).slice(0,4).map(wildlifeCard).join("")+"</div></section>"
  +"<section class='section'>"+sectionHead("Landscapes","Mountains, Beaches & Waterfalls")+"<div class='three-col'>"+homeCat("Hill Station","Mountains & Hill Stations")+homeCat("Beach","Beaches")+homeCat("Waterfall","Waterfalls")+"</div></section>"
  +"<section class='section'>"+sectionHead("Off the map","Hidden Gems","<a class='btn btn-ghost btn-sm' href='#hidden'>Hidden India</a>")+"<div class='grid'>"+hidden.map(destCard).join("")+"</div></section>"
  +"<section class='section'>"+sectionHead("Experiences","Popular Experiences","<a class='btn btn-ghost btn-sm' href='#experiences'>All Experiences</a>")+"<div class='grid'>"+(DATA.experiences||[]).slice(0,3).map(function(e){return genericCard(e,e.name,e.type,[e.state],e.description,"<a class='btn btn-green btn-sm' href='#experiences'>Explore</a>");}).join("")+"</div></section>"
  +"<section class='section'>"+sectionHead("Memories","Travel Memories","<a class='btn btn-ghost btn-sm' href='#journal'>Journal</a>")+memHtml+"</section>"
  +(recent.length?"<section class='section'>"+sectionHead("Pick up where you left off","Recently Viewed","<a class='btn btn-ghost btn-sm' href='#destinations'>All Destinations</a>")+"<div class='grid'>"+recent.map(destCard).join("")+"</div></section>":"");
}

function stat(n,label){ return "<div class='stat'><b>"+esc(String(n))+"</b><span>"+esc(label)+"</span></div>"; }
function tripCard(t){
  var total=tripTotal(t); var cur=currencySymbol();
  var done=t.end && new Date(t.end)<new Date();
  return "<article class='card'><div class='card-body'><h3>"+esc(t.name)+"</h3><div class='meta'>"+esc(t.start||"Dates TBC")+(t.end?" → "+esc(t.end):"")+"</div>"
  +"<div class='meta'>"+(t.destIds||[]).length+" destination(s) · Est. "+cur+Number(total||0).toLocaleString()+"</div>"
  +(done?"<span class='badge badge-soft'>Completed</span>":"<span class='badge badge-ok'>Upcoming</span>")
  +"<div class='card-actions'>"+(tripRouteUrl(t)?"<a class='btn btn-green btn-sm' href='"+tripRouteUrl(t)+"' target='_blank' rel='noopener'>Route Map ↗</a>":"")+"<button class='btn btn-primary btn-sm' data-action='print-trip' data-id='"+esc(t.id)+"'>Print Itinerary</button><button class='btn btn-ghost btn-sm' data-action='edit-trip' data-id='"+esc(t.id)+"'>Edit</button><button class='btn btn-ghost btn-sm' data-action='delete-trip' data-id='"+esc(t.id)+"'>Delete</button></div></div></article>";
}
function journalCard(j){
  return "<article class='card'>"+(j.photo?"<img class='photo' style='border-radius:0' src='"+esc(j.photo)+"' alt='Photo from "+esc(j.title)+"'>":(j.photoId?"<img class='photo' data-photo-id='"+esc(j.photoId)+"' style='border-radius:0;background:var(--sand)' alt='Photo from "+esc(j.title)+"'>":art(j.title,j.state||"Trip",j.date||"")))+"<div class='card-body'><h3>"+esc(j.title)+"</h3><div class='meta'>"+esc(j.destination||"")+(j.state?" · "+esc(j.state):"")+(j.date?" · "+esc(j.date):"")+"</div>"
  +"<p style='margin:0;color:var(--muted);font-size:14px'>"+esc((j.experience||"").slice(0,170))+"</p>"
  +"<div class='card-actions'>"+(j.rating?"<span class='badge'>"+"★".repeat(Number(j.rating))+"</span>":"")+"<button class='btn btn-ghost btn-sm' data-action='edit-journal' data-id='"+esc(j.id)+"'>Edit</button><button class='btn btn-ghost btn-sm' data-action='delete-journal' data-id='"+esc(j.id)+"'>Delete</button></div></div></article>";
}
function foodCard(f){
  var tried=!!store.foodTried[f.id]; var inB=!!bucketEntry("food",f.id);
  return "<article class='card'>"+art(f.name,f.category,f.state)+"<div class='card-body'><h3>"+esc(f.name)+"</h3><div class='meta'>"+esc(f.state)+" · "+esc(f.category)+"</div>"
  +(tried?"<span class='badge badge-ok'>Tried ✓</span>":"")+(inB?"<span class='badge badge-terra'>In bucket list ★</span>":"")
  +"<p style='margin:0;color:var(--muted);font-size:14px'>"+esc(f.description)+"</p><div class='meta'>Ingredients: "+esc(f.ingredients||"")+"</div>"+(f.where?"<div class='meta'>Where to try: "+esc(f.where)+"</div>":"")+(f.sourceUrl?"<a class='meta' href='"+esc(f.sourceUrl)+"' target='_blank' rel='noopener'>Source ↗</a>":"")
  +"<div class='card-actions'><button class='btn btn-primary btn-sm' data-action='add-bucket' data-type='food' data-id='"+f.id+"'>"+(inB?"In Bucket List":"★ Food Bucket")+"</button><button class='btn btn-ghost btn-sm' data-action='toggle-food' data-id='"+f.id+"'>"+(tried?"Undo Tried":"Mark Tried")+"</button></div></div></article>";
}
function cultureCard(c){
  var done=!!store.cultureDone[c.id]; var inB=!!bucketEntry("culture",c.id);
  return "<article class='card'>"+art(c.name,c.type,c.state)+"<div class='card-body'><h3>"+esc(c.name)+"</h3><div class='meta'>"+esc(c.state)+" · "+esc(c.type)+"</div>"
  +(done?"<span class='badge badge-ok'>Experienced ✓</span>":"")+(inB?"<span class='badge badge-terra'>In bucket list ★</span>":"")
  +"<p style='margin:0;color:var(--muted);font-size:14px'>"+esc(c.description)+"</p><div class='meta'>Where: "+esc(c.whereToExperience||"")+"</div>"
  +(function(){ var rel=(DATA.festivals||[]).filter(function(f){return f.state===c.state;}).slice(0,2); return rel.length?"<div class='meta'>Related festivals: "+rel.map(function(f){return esc(f.name);}).join(", ")+"</div>":""; })()
  +(slugForState(c.state)?"<a class='meta' href='#state/"+slugForState(c.state)+"'>Open "+esc(c.state)+" profile →</a>":"")
  +"<div class='card-actions'><button class='btn btn-primary btn-sm' data-action='add-bucket' data-type='culture' data-id='"+c.id+"'>"+(inB?"In Bucket List":"★ Cultural Bucket")+"</button><button class='btn btn-ghost btn-sm' data-action='toggle-culture' data-id='"+c.id+"'>"+(done?"Undo Done":"Mark Experienced")+"</button></div></div></article>";
}

/* States */
function stateCard(s){
  var ex=exploredSets(); var done=s.type==="Union Territory"?ex.uts.has(s.name):ex.states.has(s.name);
  var count=(DATA.destinations||[]).filter(function(d){return d.state===s.name;}).length;
  var pimg=(window.MIBL_PLACE_IMAGES_BY_STATE||{})[s.name];
  return "<article class='card'>"+art(s.name,s.region,s.type+" · Capital: "+s.capital.split("(")[0],pimg?pimg.image:"",pimg?pimg.alt:s.name)+"<div class='card-body'><h3><a href='#state/"+s.id+"' style='color:inherit;text-decoration:none'>"+esc(s.name)+"</a></h3>"
  +(done?"<span class='badge badge-ok'>Explored ✓</span>":"")+"<div class='meta'>Capital: "+esc(s.capital)+" · "+count+" destination(s) in database</div>"
  +"<p style='margin:0;color:var(--muted);font-size:14px'>"+esc(s.introduction.slice(0,140))+"…</p>"
  +"<div class='card-actions'><a class='btn btn-green btn-sm' href='#state/"+s.id+"'>Open Profile</a><a class='btn btn-ghost btn-sm' href='#destinations' data-action-link-state='"+esc(s.name)+"'>Destinations in "+esc(s.name)+"</a></div></div></article>";
}
function vStates(){
  return "<p class='eyebrow'>Complete Directory</p><h1>28 States &amp; 8 Union Territories</h1><p class='lead'>Every Indian state and UT has its own profile — capitals, languages, signature destinations, foods and culture. Tap a profile to explore its places.</p>"
  +"<div class='filters'><input class='input grow' id='stateQ' type='search' placeholder='Search states or capitals…' value='"+esc(F.stateQ)+"' aria-label='Search states'>"
  +"<select class='select' id='stateType' aria-label='Filter by type'><option>All</option><option>State</option><option>Union Territory</option></select></div><div id='stateGrid'></div>";
}
function filteredStates(){
  var q=F.stateQ.toLowerCase();
  return (DATA.states||[]).filter(function(s){
    if(F.stateType!=="All"&&s.type!==F.stateType) return false;
    if(q&&!(s.name+" "+s.capital+" "+s.region).toLowerCase().includes(q)) return false;
    return true;
  });
}
function renderStateGrid(){
  var el=$("#stateGrid"); if(!el) return;
  var list=filteredStates();
  el.innerHTML=list.length? "<div class='grid'>"+list.map(stateCard).join("")+"</div>" : emptyState("No regions found","Try a different search — India has 36 to explore.","<button class='btn btn-ghost btn-sm' onclick=\"document.getElementById('stateQ').value='';document.getElementById('stateQ').dispatchEvent(new Event('input'))\">Clear search</button>");
}
function vStateDetail(id){
  var s=stateById(id); if(!s) return emptyState("Region not found","This state profile could not be found.","<a class='btn btn-primary' href='#states'>Back to States</a>");
  var dests=(DATA.destinations||[]).filter(function(d){return d.state===s.name;});
  var foods=(DATA.foods||[]).filter(function(f){return f.state===s.name;});
  var cult=(DATA.culture||[]).filter(function(c){return c.state===s.name;});
  var fests=(DATA.festivals||[]).filter(function(f){return f.state===s.name;});
  var uns=(DATA.unesco||[]).filter(function(u){return u.state===s.name;});
  var crafts=(DATA.crafts||[]).filter(function(c){return c.state===s.name;});
  var wild=(DATA.wildlife||[]).filter(function(w){return w.state===s.name;});
  var exps=(DATA.experiences||[]).filter(function(e){return e.state===s.name;});
  var districts=unique(dests.map(function(d){return d.district;}).filter(Boolean)).sort();
  var natural=dests.filter(function(d){return /Nature|Lake|Waterfall|Hill Station|Wildlife|Beach|Island|Scenic/.test(d.category);});
  var textiles=crafts.filter(function(c){return /saree|silk|shawl|embroidery|phulkari|chador|pashmina|kasavu|paithani|kanchipuram/i.test(c.name);});
  return "<a class='btn btn-ghost btn-sm' href='#states'>← All States &amp; UTs</a>"
  +"<div class='detail-hero' style='background:"+gradFor(s.name)+";margin-top:14px'><span class='chip'>"+esc(s.type)+" · "+esc(s.region)+"</span><h1>"+esc(s.name)+"</h1><p style='max-width:70ch'>"+esc(s.introduction)+"</p></div>"
  +"<div class='kv' style='margin-top:16px'><div><b>Capital</b>"+esc(s.capital)+"</div><div><b>Languages</b>"+esc(s.languages)+"</div><div><b>Known for</b>"+esc(s.knownFor)+"</div><div><b>Destinations listed</b>"+dests.length+"</div></div>"
  + (function(){ var sg=imgForStateName(s.name).slice(0,8); if(!sg.length) return ""; return "<section class='section'>"+sectionHead("Photography",s.name+" in Pictures")+"<div class='gallery-thumbs state-gallery'>"+sg.map(function(im){ return "<a class='gthumb active' href='#destination/"+im.destinationId+"' title='"+esc(im.destination)+"'><img loading='lazy' src='"+esc(im.thumbnailUrl||im.imageUrl)+"' alt='"+esc(im.altText)+"'><span class='gcap'>"+esc(im.destination)+"</span></a>"; }).join("")+"</div><p class='meta'>Verified-licensed photos only. See <a href='#credits'>Photo Credits</a>.</p></section>"; })()
  +"<div class='two-col' style='margin-top:20px'><div>"
  +"<section class='section'>"+sectionHead("Explore","Destinations in "+s.name)+"<div class='grid'>"+(dests.map(destCard).join("")||"")+"</div>"+(dests.length?"":"<p class='meta'>More verified destinations for this region are being added to the database.</p>")+"</section>"
  +"<section class='section'>"+sectionHead("Heritage","UNESCO Sites in "+s.name)+"<div class='grid'>"+uns.map(unescoCard).join("")+"</div>"+(uns.length?"":"<p class='meta'>No inscribed UNESCO site is recorded for this state or UT in the dataset.</p>")+"</section>"
  +"<section class='section'>"+sectionHead("Nature","Natural Attractions & Wildlife")+"<div class='grid'>"+(natural.slice(0,4).map(destCard).join(""))+(wild.slice(0,4).map(wildlifeCard).join(""))+"</div>"+((natural.length+wild.length)?"":"<p class='meta'>No nature records for this region yet.</p>")+"</section>"
  +"</div><aside>"
  +"<div class='panel'><h3>About "+esc(s.name)+"</h3><p><b>Geography / region:</b> "+esc(s.geography||s.region)+"</p><p><b>History:</b> "+esc(s.history)+"</p><p><b>Cities &amp; districts in records:</b> "+(districts.length?esc(districts.join(", ")):"not yet documented")+"</p><p><a href='"+esc(s.tourismUrl)+"' target='_blank' rel='noopener'>Official tourism information ↗</a></p></div>"
  +(dests.filter(function(d){return d.latitude!=null;}).length?"<div class='panel' style='margin-top:16px'><h3>Map Location</h3><div id='stateMap' style='height:280px;border-radius:12px;overflow:hidden;border:1px solid var(--line)'></div><p class='meta'>Markers show listed destinations in this region. © OpenStreetMap contributors.</p></div>":"")
  +"<div class='panel' style='margin-top:16px'><h3>Traditional Clothing &amp; Textiles</h3>"
  +(textiles.length?textiles.map(function(c){return "<p style='margin:.3em 0'><b>"+esc(c.name)+"</b> <span class='meta'>"+esc(c.whereToExperience||"")+"</span></p>";}).join("")+"<p class='meta'>Clothing varies by community, occasion and season; these are recorded textiles, not a complete costume guide.</p>":"<p class='meta'>Traditional clothing is not yet documented for this region in this dataset.</p>")+"</div>"
  +"<div class='panel' style='margin-top:16px'><h3>Arts &amp; Crafts</h3>"+(crafts.map(function(c){return "<p style='margin:.3em 0'><b>"+esc(c.name)+"</b> <span class='meta'>"+(c.gi?"GI-tagged":"GI not verified")+"</span></p>";}).join("")||"<p class='meta'>See the Arts &amp; Crafts explorer for regional crafts.</p>")+"<a class='btn btn-primary btn-sm' href='#crafts'>Open Arts &amp; Crafts</a></div>"
  +"<div class='panel' style='margin-top:16px'><h3>Foods of "+esc(s.name)+"</h3>"+(foods.map(function(f){return "<p style='margin:.3em 0'><b>"+esc(f.name)+"</b> <span class='meta'>"+esc(f.category)+"</span></p>";}).join("")||"<p class='meta'>Regional dishes are listed in the Food Explorer.</p>")+"<a class='btn btn-primary btn-sm' href='#food'>Open Food Explorer</a></div>"
  +"<div class='panel' style='margin-top:16px'><h3>Culture &amp; Festivals</h3>"+(cult.map(function(c){return "<p style='margin:.3em 0'><b>"+esc(c.name)+"</b> <span class='meta'>"+esc(c.type)+"</span></p>";}).join("")||"<p class='meta'>See the Culture Explorer for regional traditions.</p>")+(fests.map(function(f){return "<p style='margin:.3em 0'>☼ <b>"+esc(f.name)+"</b> <span class='meta'>"+esc(f.month)+" · "+esc(f.dateType)+"</span></p>";}).join(""))+"</div>"
  +"<div class='panel' style='margin-top:16px'><h3>Local Experiences</h3>"+(exps.map(function(e){return "<p style='margin:.3em 0'><b>"+esc(e.name)+"</b> <span class='meta'>"+esc(e.type)+"</span></p>";}).join("")||"<p class='meta'>See Local Experiences for guided walks and stays.</p>")+"</div>"
  +"</aside></div>";
}

/* Destinations */
function vDestinations(){
  var cats=unique((DATA.destinations||[]).map(function(d){return d.category;})).sort();
  var sts=unique((DATA.destinations||[]).map(function(d){return d.state;})).sort();
  return "<p class='eyebrow'>Tourist Destination Explorer</p><h1>Every Place Worth the Journey</h1><p class='lead'>Historic forts, temples, beaches, hills, waterfalls, wildlife and hidden corners — filter by state or category, then open a destination for the full story and map.</p>"
  +"<div class='filters'><input class='input grow' id='destQ' type='search' placeholder='Search places…' value='"+esc(F.destQ)+"' aria-label='Search destinations'>"
  +"<select class='select' id='destState' aria-label='Filter by state'><option>All</option>"+sts.map(function(x){return "<option"+(F.destState===x?" selected":"")+">"+esc(x)+"</option>";}).join("")+"</select>"
  +"<select class='select' id='destCat' aria-label='Filter by category'><option>All</option>"+cats.map(function(x){return "<option"+(F.destCat===x?" selected":"")+">"+esc(x)+"</option>";}).join("")+"</select>"
  +"<select class='select' id='destSort' aria-label='Sort destinations'><option value='popular'>Most popular</option><option value='az'>A to Z</option><option value='state'>By state</option></select></div>"
  +"<div id='destGrid'></div>";
}
function filteredDest(){
  var q=F.destQ.toLowerCase();
  var list=(DATA.destinations||[]).filter(function(d){
    if(F.destState!=="All"&&d.state!==F.destState) return false;
    if(F.destCat!=="All"&&d.category!==F.destCat) return false;
    if(q&&!(d.name+" "+d.state+" "+d.district).toLowerCase().includes(q)) return false;
    return true;
  });
  if(F.destSort==="az") list.sort(function(a,b){return a.name.localeCompare(b.name);});
  else if(F.destSort==="state") list.sort(function(a,b){return a.state.localeCompare(b.state)||b.popularity-a.popularity;});
  else list.sort(function(a,b){return b.popularity-a.popularity||a.name.localeCompare(b.name);});
  return list;
}
function renderDestGrid(){
  var el=$("#destGrid"); if(!el) return;
  var list=filteredDest();
  el.innerHTML="<p class='meta'>Showing "+list.length+" of "+(DATA.destinations||[]).length+" destinations</p>"+(list.length?"<div class='grid'>"+list.map(destCard).join("")+"</div>":emptyState("No destinations match","Try clearing the search or choosing another state/category.","<button class='btn btn-ghost btn-sm' data-action='clear-dest-filters'>Clear filters</button>"));
}
function vDestinationDetail(id){
  var d=destById(id); if(!d) return emptyState("Destination not found","This place could not be found in the database.","<a class='btn btn-primary' href='#destinations'>Browse Destinations</a>");
  var related=(DATA.destinations||[]).filter(function(x){return x.id!==id&&(x.state===d.state||x.category===d.category);}).slice(0,4);
  var nearby=nearbyDestinations(d,4);
  var inB=!!bucketEntry("destination",d.id), vis=isVisitedDest(d.id);
  var notes=store.destNotes[d.id]||"";
  var imgs=imgForDest(id);
  var hero=imgs[0];
  var heroStyle=hero?"background-image:linear-gradient(180deg,rgba(16,46,40,.15),rgba(16,46,40,.72)),url('"+esc(hero.imageUrl)+"');background-size:cover;background-position:center;":"background:"+gradFor(d.name);
  return "<a class='btn btn-ghost btn-sm' href='#destinations'>← All Destinations</a> <a class='btn btn-ghost btn-sm' href='#map'>Open India Map</a>"
  +"<div class='detail-hero' style=\""+heroStyle+";margin-top:14px\"><span class='chip'>"+esc(d.category)+(d.unesco?" · UNESCO":"")+"</span><h1>"+esc(d.name)+"</h1><p>"+esc(d.state)+" · "+esc(d.district||"")+"</p>"
  +(vis?"<span class='badge badge-ok'>Visited ✓</span> <span class='badge' style='margin-left:6px'>"+esc(d.category)+"</span>":"")
  +(hero?"<p class='meta' style='color:#F3EEDA;margin-top:10px'>Photo: "+esc(hero.attribution)+"</p>":"<p class='meta' style='color:#F3EEDA;margin-top:10px'>Photograph pending verified permission — see <a href='https://www.incredibleindia.gov.in/en/travel/repository' target='_blank' rel='noopener' style='color:#F7F4EC'>Incredible India Media Repository</a></p>")
  +"</div>"
  + (imgs.length? "<div class='panel' style='margin-top:16px'><div class='section-head'><div><p class='eyebrow'>Photo Gallery</p><h3 style='margin:.1em 0'>"+esc(d.name)+" in pictures</h3></div><span class='meta'>"+imgs.length+" verified image(s)</span></div><div class='gallery-main' id='galleryMain'><img id='galleryMainImg' data-gidx='0' loading='lazy' src='"+esc(hero.imageUrl)+"' alt='"+esc(hero.altText)+"' onload=\"this.classList.add('loaded')\" onerror=\"MIBLImgFallback(this,'"+esc(d.name).replace(/'/g,"\\'")+"')\"><button class='gallery-nav prev' data-action='gallery-prev' aria-label='Previous image'>‹</button><button class='gallery-nav next' data-action='gallery-next' aria-label='Next image'>›</button><button class='gallery-full' data-action='gallery-open' aria-label='View full screen'>⤢</button></div><div class='gallery-caption' id='galleryCaption'>"+esc(hero.altText)+" <span class='meta'>— "+esc(hero.attribution)+"</span></div><div class='gallery-thumbs' id='galleryThumbs'>"+imgs.map(function(im,i){return "<button class='gthumb "+(i===0?"active":"")+"' data-action='gallery-pick' data-gidx='"+i+"'><img loading='lazy' src='"+esc(im.thumbnailUrl||im.imageUrl)+"' alt='"+esc(im.altText)+"'></button>";}).join("")+"</div></div>"
    : "<div class='panel' style='margin-top:16px'><h3>Photo Gallery</h3><div class='empty' style='padding:20px'><p><b>No publishable photograph yet.</b></p><p class='meta'>We only show images with verified reuse permission. Official reference: <a href='https://www.incredibleindia.gov.in/en/travel/repository' target='_blank' rel='noopener'>Incredible India Media Repository</a> / <a href='https://www.tourism.gov.in/' target='_blank' rel='noopener'>Ministry of Tourism</a>. This destination is marked as <em>pending image permission</em> in the image database.</p></div></div>")
  +"<div class='card-actions' style='margin-top:14px'><button class='btn btn-primary' data-action='add-bucket' data-type='destination' data-id='"+d.id+"'>"+(inB?"★ In My Bucket List":"★ Add to Bucket List")+"</button><button class='btn btn-green' data-action='toggle-visited' data-id='"+d.id+"'>"+(vis?"Undo Visited":"Mark as Visited")+"</button><a class='btn btn-ghost' href='#state/"+slugForState(d.state)+"'>"+esc(d.state)+" Profile</a>"
  +"<a class='btn btn-ghost' target='_blank' rel='noopener' href='"+(d.latitude!=null?"https://www.google.com/maps/dir/?api=1&destination="+d.latitude+","+d.longitude:"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(d.name+" "+d.state))+"'>Get Directions ↗</a>"
  +"<a class='btn btn-ghost' target='_blank' rel='noopener' href='"+esc(d.tourismInfo||d.sourceUrl||"https://www.incredibleindia.gov.in/en")+"'>Official Tourism ↗</a></div>"
  +"<div class='kv' style='margin-top:16px'>"
  +kv("Best season",d.bestSeason)+kv("Recommended duration",d.duration)+kv("Budget guidance",d.budget)+kv("District",d.district)+kv("Location note",d.latitude!=null?"Approx. "+d.latitude+", "+d.longitude+" (verify locally)":"Precise coordinates not listed — Information not yet verified.")
  +"</div>"
  +"<div class='two-col' style='margin-top:20px'><div class='panel'><h3>About "+esc(d.name)+"</h3><p>"+esc(d.description)+"</p><h4>Why it is famous</h4><p>"+esc(d.whyFamous||d.description)+"</p><h4>Main attractions</h4><p>"+(related.slice(0,2).map(function(r){return esc(r.name);}).join(", ")||"Local highlights of "+esc(d.name))+" and the surrounding "+esc(d.state)+" countryside. (See Nearby below.)</p><h4>Local activities</h4><ul>"+(d.activities||[]).map(function(a){return "<li>"+esc(a)+"</li>";}).join("")+"</ul><h4>Travel tips</h4><p>"+esc(d.tips||"")+"</p><p class='meta'>Source: <a href='"+esc(d.sourceUrl||"https://www.incredibleindia.gov.in/en")+"' target='_blank' rel='noopener'>Incredible India / Ministry of Tourism ↗</a> · "+(d.verified?"Verified listing":"Information not yet verified.")+"</p></div>"
  +"<aside><div class='panel'><h3>Map Location</h3><div id='miniMap' style='height:280px;border-radius:12px;overflow:hidden;border:1px solid var(--line)'></div><p class='meta'>Approximate position from curated data. © OpenStreetMap contributors.</p></div>"
  +"<div class='panel' style='margin-top:16px'><h3>My Notes</h3><label class='field' for='destNote'>Personal notes for "+esc(d.name)+"</label><textarea class='input' id='destNote' rows='4' placeholder='Why do you want to go? Who with? What to remember…'>"+esc(notes)+"</textarea><button class='btn btn-primary btn-sm' data-action='save-dest-note' data-id='"+d.id+"' style='margin-top:8px'>Save Note</button></div></aside></div>"
  +"<section class='section'>"+sectionHead("Where to Stay","Hotels & Stays Near "+d.name)+(function(){ var stays=hotelsNearDestination(d,4); return "<p class='meta'>Nearest stays from the Hotels & Stays database by straight-line distance. No availability or prices are checked.</p>"+(stays.length?"<div class='grid'>"+stays.map(function(x){return hotelCard(x.h,"<div class='meta'>≈ "+Math.round(x.km)+" km from "+esc(d.name)+"</div>");}).join("")+"</div>":"<p class='meta'>No stays in the database near this destination yet.</p>"); })()
  +"<section class='section'>"+sectionHead("Nearby","Nearby Attractions")+"<p class='meta'>Sorted by straight-line distance from "+esc(d.name)+" (not driving distance).</p><div class='grid'>"+nearby.map(function(x){ return destCard(x.d, "<div class='meta'>≈ "+Math.round(x.km)+" km away</div>"); }).join("")+"</div></section>";
}
function kv(k,v){ return "<div><b>"+esc(k)+"</b>"+esc(v||"—")+"</div>"; }
function slugForState(name){ var s=(DATA.states||[]).find(function(x){return x.name===name;}); return s?s.id:""; }

/* Map view */
function vMap(){
  var sts=unique((DATA.states||[]).map(function(s){return s.name;})).sort();
  var cats=unique((DATA.destinations||[]).map(function(d){return d.category;})).sort();
  return "<p class='eyebrow'>Interactive India Map</p><h1>India, Pin by Pin</h1><p class='lead'>Click any state boundary for its profile, or a destination marker for its story panel. Boundary fill: gold = not yet explored, terracotta = saved in your bucket list, green = visited. Markers: green = visited, terracotta = bucket list, purple = hidden gem.</p>"
  +"<div class='filters no-print'><input class='input grow' id='mapQ' type='search' placeholder='Search map places…' value='"+esc(F.mapQ)+"' aria-label='Search map'>"
  +"<select class='select' id='mapState' aria-label='Filter map by state'><option>All</option>"+sts.map(function(x){return "<option"+(F.mapState===x?" selected":"")+">"+esc(x)+"</option>";}).join("")+"</select>"
  +"<select class='select' id='mapCat' aria-label='Filter map by category'><option>All</option>"+cats.map(function(x){return "<option"+(F.mapCat===x?" selected":"")+">"+esc(x)+"</option>";}).join("")+"</select>"
  +"<select class='select' id='mapStatus' aria-label='Filter map by status'><option value='all'>All places</option><option value='visited'>Visited only</option><option value='bucket'>Bucket list only</option></select>"
  +"<button class='btn btn-ghost btn-sm' data-action='map-reset'>Reset Map</button>"
  +"<button class='btn btn-ghost btn-sm' data-action='map-open-state'>Open State Profile</button>"
  +"<button class='btn btn-ghost btn-sm' data-action='map-toggle-states'>Show / Hide Boundaries</button>"
  +"<label class='check-row' style='font-size:13px'><input type='checkbox' id='mapHotels'"+(F.mapHotels?" checked":"")+"> Show hotels</label>"
  +"<select class='select' id='mapHotelCat' aria-label='Filter hotels on map by type'><option>All</option>"+unique(hotelList().map(function(h){return h.category;})).sort().map(function(x){return "<option"+(F.mapHotelCat===x?" selected":"")+">"+esc(x)+"</option>";}).join("")+"</select></div>"
  +"<p class='meta' id='mapStatesNote' aria-live='polite'>Loading state boundaries…</p>"
  +"<div class='legend'><span><i class='dot' style='background:#C7A45B'></i>State not explored</span><span><i class='dot' style='background:#B96B4C'></i>State with saved place</span><span><i class='dot' style='background:#2E7D5B'></i>State explored</span><span><i class='dot' style='background:#183F35'></i>Marker</span><span><i class='dot' style='background:#C66B48'></i>Bucket list</span><span><i class='dot' style='background:#2E7D5B'></i>Visited</span><span><i class='dot' style='background:#7C4DBE'></i>Hidden gem</span><span id='mapCount' class='meta'></span><span class='meta'>Boundaries © Natural Earth · Map © OpenStreetMap contributors</span></div>"
  +"<div class='map-shell'><div id='indiaMap' role='application' aria-label='Interactive map of India'></div><aside class='panel' id='mapPanel'><h3>Start exploring</h3><p>Pan and zoom across India, or search a place above. Clicking a marker opens that destination here — with a one-tap link to its full page.</p><p class='meta'>Map © OpenStreetMap contributors · Leaflet.js</p></aside></div>";
}
function mapFilters(){ return {q:F.mapQ,state:F.mapState==="All"?null:F.mapState,category:F.mapCat,status:F.mapStatus}; }
function refreshMapPlot(){
  if(!window.MIBLMap||!MIBLMap.getMap()) return;
  var n=MIBLMap.plot(DATA.destinations,store,function(d){ renderMapPanel(d); },mapFilters());
  var c=$("#mapCount"); if(c) c.textContent=n+" marker(s) shown";
}
function refreshMapHotels(){
  if(!window.MIBLMap||!MIBLMap.getMap()) return;
  if(!F.mapHotels){ MIBLMap.clearHotels(); return; }
  var list=hotelList().filter(function(h){return F.mapHotelCat==="All"||h.category===F.mapHotelCat;});
  MIBLMap.setHotels(list,{fit:false,onSelect:function(h){ renderHotelMapPanel(h,"mapPanel"); }});
}
function renderMapPanel(d){
  var p=$("#mapPanel"); if(!p) return;
  var inB=!!bucketEntry("destination",d.id), vis=isVisitedDest(d.id);
  var im=primaryImgForDest(d.id);
  p.innerHTML=art(d.name,d.category,d.state, im?im.thumbnailUrl||im.imageUrl:'', im?im.altText:d.name)+"<h3 style='margin-top:12px'>"+esc(d.name)+"</h3><div class='meta'>"+esc(d.state)+" · "+esc(d.district||"")+"</div>"
  +(vis?"<span class='badge badge-ok'>Visited ✓</span> ":"")+(inB?"<span class='badge badge-terra'>Bucket ★</span>":"")
  +"<p>"+esc(d.description)+"</p><p class='meta'>Best: "+esc(d.bestSeason)+" · "+esc(d.duration)+"</p>"
  +"<div class='card-actions'><a class='btn btn-primary btn-sm' href='#destination/"+d.id+"'>Open Details</a><button class='btn btn-green btn-sm' data-action='add-bucket' data-type='destination' data-id='"+d.id+"'>★ Bucket</button><button class='btn btn-ghost btn-sm' data-action='toggle-visited' data-id='"+d.id+"'>"+(vis?"Undo Visited":"Mark Visited")+"</button><a class='btn btn-ghost btn-sm' target='_blank' rel='noopener' href='https://www.google.com/maps/dir/?api=1&destination="+d.latitude+","+d.longitude+"'>Directions ↗</a></div>"
  +"<h4>Nearby Attractions</h4>"+nearbyDestinations(d,4).map(function(x){return "<p style='margin:.25em 0'><a href='#destination/"+x.d.id+"'>"+esc(x.d.name)+"</a> <span class='meta'>≈ "+Math.round(x.km)+" km · "+esc(x.d.category)+"</span></p>";}).join("");
}

/* Culture & Food */
function vCulture(){
  var types=unique((DATA.culture||[]).map(function(c){return c.type;})).sort();
  return "<p class='eyebrow'>Indian Culture Explorer</p><h1>Festivals, Dance, Music, Dress &amp; Craft</h1><p class='lead'>From Onam boats to Madhubani walls — discover living traditions state by state, save the ones you dream of, and mark the ones you have lived.</p>"
  +"<div class='filters'><input class='input grow' id='cultureQ' type='search' placeholder='Search culture…' value='"+esc(F.cultureQ)+"' aria-label='Search culture'>"
  +"<select class='select' id='cultureType' aria-label='Filter culture type'><option>All</option>"+types.map(function(x){return "<option"+(F.cultureType===x?" selected":"")+">"+esc(x)+"</option>";}).join("")+"</select></div><div id='cultureGrid'></div>";
}
function renderCultureGrid(){
  var el=$("#cultureGrid"); if(!el) return; var q=F.cultureQ.toLowerCase();
  var list=(DATA.culture||[]).filter(function(c){ if(F.cultureType!=="All"&&c.type!==F.cultureType) return false; if(q&&!(c.name+" "+c.state+" "+c.description).toLowerCase().includes(q)) return false; return true;});
  el.innerHTML=list.length?"<div class='grid'>"+list.map(cultureCard).join("")+"</div>":emptyState("No traditions match","Try another search — India's culture is vast.");
}
function vFood(){
  var sts=unique((DATA.foods||[]).map(function(f){return f.state;})).sort();
  var cats=unique((DATA.foods||[]).map(function(f){return f.category;})).sort();
  return "<p class='eyebrow'>Indian Food Explorer</p><h1>100 Indian Foods to Try Before You Die</h1><p class='lead'>"+(DATA.foods||[]).length+" regional dishes and drinks — from Dhokla mornings to Haleem Ramzan nights. Mark each bite you conquer. (When a dish is traditionally restricted — e.g. pork/beef/alcohol — we describe respectfully; choose per your own practice.)</p>"
  +"<div class='filters'><input class='input grow' id='foodQ' type='search' placeholder='Search foods…' value='"+esc(F.foodQ)+"' aria-label='Search foods'>"
  +"<select class='select' id='foodState' aria-label='Filter foods by state'><option>All</option>"+sts.map(function(x){return "<option"+(F.foodState===x?" selected":"")+">"+esc(x)+"</option>";}).join("")+"</select>"
  +"<select class='select' id='foodCat' aria-label='Filter foods by category'><option>All</option>"+cats.map(function(x){return "<option"+(F.foodCat===x?" selected":"")+">"+esc(x)+"</option>";}).join("")+"</select></div>"
  +"<div class='panel' style='margin:14px 0'><div style='display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px'><b>100 Indian Foods Challenge</b><span class='meta'>"+Object.keys(store.foodTried||{}).length+" / "+(DATA.foods||[]).length+" tasted</span></div><div class='progress' style='margin-top:10px'><i style='width:"+Math.min(100,Math.round(Object.keys(store.foodTried||{}).length/100*100))+"%'></i></div><p class='meta' style='margin:6px 0 0'>Taste 100 regional dishes to complete the challenge. Every dish is a real record with its state and source.</p></div><div id='foodGrid'></div>";
}
function renderFoodGrid(){
  var el=$("#foodGrid"); if(!el) return; var q=F.foodQ.toLowerCase();
  var list=(DATA.foods||[]).filter(function(f){ if(F.foodState!=="All"&&f.state!==F.foodState) return false; if(F.foodCat!=="All"&&f.category!==F.foodCat) return false; if(q&&!(f.name+" "+f.state+" "+f.description).toLowerCase().includes(q)) return false; return true;});
  el.innerHTML="<p class='meta'>Showing "+list.length+" dishes · "+Object.keys(store.foodTried||{}).length+" tried so far</p>"+(list.length?"<div class='grid'>"+list.map(foodCard).join("")+"</div>":emptyState("No dishes match","Try another craving."));
}

/* Bucket list */
function vBucket(){
  var cols=collections();
  return "<p class='eyebrow'>My Personal Bucket List</p><h1>Your Lifetime India List</h1><p class='lead'>Everything you save — destinations, foods, culture, trains and road trips — kept in this browser, organised by collection and priority. Duplicate entries are prevented automatically.</p>"
  +"<div class='tabs' role='tablist' aria-label='Collections'>"
  +cols.map(function(c){return "<button data-action='filter-bucket-col' data-col='"+esc(c)+"' class='"+(F.bucketCol===c?"active":"")+"'>"+esc(c)+"</button>";}).join("")
  +"<button data-action='filter-bucket-col' data-col='All' class='"+(F.bucketCol==="All"?"active":"")+"'>All Collections</button></div>"
  +"<div class='filters'><input class='input grow' id='bucketQ' type='search' placeholder='Search saved places…' value='"+esc(F.bucketQ)+"' aria-label='Search bucket list'>"
  +"<select class='select' id='bucketStatus' aria-label='Filter bucket by status'><option value='all'>All statuses</option><option value='todo'>To do</option><option value='visited'>Completed/Visited</option></select>"
  +"<select class='select' id='bucketSort' aria-label='Sort bucket list'><option value='priority'>Sort: Priority</option><option value='state'>Sort: State</option><option value='added'>Sort: Date added</option></select></div>"
  +"<form id='collectionForm' class='filters no-print'><input class='input grow' id='newCollection' placeholder='New collection name…' aria-label='New collection name'><button class='btn btn-green btn-sm' type='submit'>Create Collection</button></form>"
  +"<div id='bucketGrid'></div>";
}
function bucketFiltered(){
  var q=F.bucketQ.toLowerCase(); var pr={High:0,Medium:1,Low:2};
  var list=store.bucket.filter(function(b){
    if(F.bucketCol!=="All"&&b.collection!==F.bucketCol) return false;
    if(F.bucketStatus==="todo"&&b.visited) return false;
    if(F.bucketStatus==="visited"&&!b.visited) return false;
    if(q&&!(b.name+" "+(b.state||"")+" "+b.collection).toLowerCase().includes(q)) return false;
    return true;
  });
  if(F.bucketSort==="priority") list.sort(function(a,b){return (pr[a.priority]||1)-(pr[b.priority]||1)||b.addedAt-a.addedAt;});
  else if(F.bucketSort==="state") list.sort(function(a,b){return (a.state||"").localeCompare(b.state||"");});
  else list.sort(function(a,b){return b.addedAt-a.addedAt;});
  return list;
}
function bucketCard(b){
  var link=b.type==="destination"?"<a class='btn btn-green btn-sm' href='#destination/"+b.id+"'>Details</a>":(b.type==="food"?"<a class='btn btn-green btn-sm' href='#food'>Food Explorer</a>":b.type==="culture"?"<a class='btn btn-green btn-sm' href='#culture'>Culture</a>":"");
  var pimg=b.type==="destination"?(window.MIBL_PLACE_IMAGES_BY_ID||{})[b.id]:null;
  return "<article class='card'>"+(pimg?art(b.name,b.type,b.state,pimg.image,pimg.alt):"")+"<div class='card-body'><div style='display:flex;gap:6px;flex-wrap:wrap'><span class='chip'>"+esc(b.type)+"</span><span class='badge "+(b.priority==="High"?"badge-terra":b.priority==="Low"?"badge-soft":"")+"'>"+esc(b.priority||"Medium")+" priority</span>"+(b.visited?"<span class='badge badge-ok'>Done ✓</span>":"")+"</div>"
  +"<h3>"+esc(b.name)+"</h3><div class='meta'>"+esc(b.state||"")+" · Added "+new Date(b.addedAt).toLocaleDateString()+"</div>"
  +"<label class='field' for='col-"+esc(b.key)+"'>Collection</label><select class='select' id='col-"+esc(b.key)+"' data-bucket-field='collection' data-key='"+esc(b.key)+"'>"+collections().map(function(c){return "<option"+(c===b.collection?" selected":"")+">"+esc(c)+"</option>";}).join("")+"</select>"
  +"<label class='field' for='pr-"+esc(b.key)+"'>Priority</label><select class='select' id='pr-"+esc(b.key)+"' data-bucket-field='priority' data-key='"+esc(b.key)+"'>"+["High","Medium","Low"].map(function(p){return "<option"+(p===b.priority?" selected":"")+">"+p+"</option>";}).join("")+"</select>"
  +"<label class='field' for='rt-"+esc(b.key)+"'>My rating</label><select class='select' id='rt-"+esc(b.key)+"' data-bucket-field='rating' data-key='"+esc(b.key)+"'>"+["","★ 1","★★ 2","★★★ 3","★★★★ 4","★★★★★ 5"].map(function(v,i){return "<option value='"+(i||"")+"'"+(String(b.rating||"")===String(i||"")?" selected":"")+">"+(v||"Not rated")+"</option>";}).join("")+"</select>"
  +"<label class='field' for='dt-"+esc(b.key)+"'>Target date</label><input class='input' id='dt-"+esc(b.key)+"' type='date' value='"+esc(b.targetDate||"")+"' data-bucket-field='targetDate' data-key='"+esc(b.key)+"'>"
  +"<label class='field' for='nt-"+esc(b.key)+"'>My notes</label><textarea class='input' id='nt-"+esc(b.key)+"' rows='2' data-bucket-field='notes' data-key='"+esc(b.key)+"' placeholder='Why this one?'>"+esc(b.notes||"")+"</textarea>"
  +"<div class='card-actions'>"+link+"<button class='btn btn-ghost btn-sm' data-action='bucket-toggle-done' data-key='"+esc(b.key)+"'>"+(b.visited?"Undo Done":"Mark Done")+"</button><button class='btn btn-ghost btn-sm' data-action='remove-bucket' data-key='"+esc(b.key)+"'>Remove</button></div></div></article>";
}
function renderBucketGrid(){
  var el=$("#bucketGrid"); if(!el) return;
  var list=bucketFiltered();
  el.innerHTML="<p class='meta'>"+list.length+" item(s) · "+store.bucket.length+" total in bucket list</p>"+(list.length?"<div class='grid'>"+list.map(bucketCard).join("")+"</div>":(store.bucket.length?emptyState("Nothing in this view","No saved items match these filters. Try another collection.","<button class='btn btn-ghost btn-sm' data-action='filter-bucket-col' data-col='All'>Show all</button>"):emptyState("Your bucket list is empty","Tap ★ Bucket List on any destination, dish, tradition, train or road trip to start your lifetime India list.","<a class='btn btn-primary' href='#destinations'>Explore Destinations</a><a class='btn btn-ghost' href='#food'>Foods to Try</a>")));
}

/* Planner */
function currencySymbol(){ return {INR:"₹",USD:"$",EUR:"€",GBP:"£"}[store.settings.currency]||"₹"; }
function tripActualTotal(t){ var a=t.actual||{}; return ["transport","stay","food","activities","other"].reduce(function(n,k){return n+Number(a[k]||0);},0); }
function money(n){ return currencySymbol()+Number(n||0).toLocaleString(); }
var BUDGET_CATS=[["transport","Transport"],["stay","Accommodation"],["food","Food"],["activities","Activities"],["other","Other"]];
function budgetSummaryHtml(trips){
  var est=trips.reduce(function(n,t){return n+tripTotal(t);},0);
  var act=trips.reduce(function(n,t){return n+tripActualTotal(t);},0);
  var caps=trips.reduce(function(n,t){return n+Number(t.personalBudget||0);},0);
  var diff=est-act;
  return "<div class='stats'>"+stat(money(est),"Estimated total")+stat(money(act),"Actual spent")+stat((diff>=0?"+":"")+money(diff),"Estimated minus actual")+stat(money(caps),"Personal budget caps")+stat(trips.length,"Trips tracked")+"</div>"
  +"<div class='table-wrap'><table><thead><tr><th>Category</th><th>Estimated</th><th>Actual</th><th>Difference</th></tr></thead><tbody>"+BUDGET_CATS.map(function(c){
    var e=trips.reduce(function(n,t){return n+Number((t.budget||{})[c[0]]||0);},0);
    var a=trips.reduce(function(n,t){return n+Number((t.actual||{})[c[0]]||0);},0);
    return "<tr><th>"+c[1]+"</th><td>"+money(e)+"</td><td>"+money(a)+"</td><td>"+(e-a>=0?"+":"")+money(e-a)+"</td></tr>";
  }).join("")+"</tbody></table></div>";
}
function tripBudgetPanel(t){
  var act=tripActualTotal(t), cap=Number(t.personalBudget||0), est=tripTotal(t);
  var ref=cap||est; var pct=ref?Math.min(100,Math.round(act/ref*100)):0;
  return "<div class='panel' style='margin-top:16px'><div class='section-head'><div><h3 style='margin:0'>"+esc(t.name)+"</h3><div class='meta'>"+esc(t.start||"dates TBC")+(t.end?" → "+esc(t.end):"")+" · Estimated "+money(est)+"</div></div><span class='badge'>"+(cap?"Cap "+money(cap):"No cap set")+"</span></div>"
  +"<div class='form-grid' style='margin-top:10px'>"+BUDGET_CATS.map(function(c){
    var v=Number((t.actual||{})[c[0]]||0);
    return "<div><label class='field' for='ac_"+c[0]+"_"+esc(t.id)+"'>"+c[1]+" actual</label><input class='input' id='ac_"+c[0]+"_"+esc(t.id)+"' type='number' min='0' value='"+v+"' data-actual-field='"+c[0]+"' data-id='"+esc(t.id)+"'></div>";
  }).join("")+"</div>"
  +"<div class='form-grid' style='margin-top:10px'><div><label class='field' for='cap_"+esc(t.id)+"'>Personal budget cap</label><input class='input' id='cap_"+esc(t.id)+"' type='number' min='0' value='"+(cap||"")+"' data-trip-cap data-id='"+esc(t.id)+"'></div>"
  +"<div><label class='field' for='an_"+esc(t.id)+"'>Accommodation notes</label><textarea class='input' id='an_"+esc(t.id)+"' rows='2' data-trip-note='accommodationNotes' data-id='"+esc(t.id)+"'>"+esc(t.accommodationNotes||"")+"</textarea></div>"
  +"<div><label class='field' for='tn_"+esc(t.id)+"'>Transport notes</label><textarea class='input' id='tn_"+esc(t.id)+"' rows='2' data-trip-note='transportNotes' data-id='"+esc(t.id)+"'>"+esc(t.transportNotes||"")+"</textarea></div></div>"
  +"<div class='progress' style='margin-top:10px'><i id='tripCapBar-"+esc(t.id)+"' style='width:"+pct+"%'></i></div>"
  +"<div class='meta' id='tripActual-"+esc(t.id)+"'>Actual: "+money(act)+(cap?" of "+money(cap)+" cap":(est?" of "+money(est)+" estimated":""))+"</div></div>";
}
function vBudget(){
  var trips=store.trips||[];
  return "<p class='eyebrow'>Travel Budget Tracker</p><h1>What the Journey Costs</h1><p class='lead'>Plan an estimate, then record what you actually spent. Everything stays in this browser. We never fetch live prices.</p>"
  +"<div id='budgetSummary'>"+budgetSummaryHtml(trips)+"</div>"
  +(trips.length?trips.map(tripBudgetPanel).join(""):emptyState("No trips to budget yet","Create a trip in the Travel Planner first, then track its real costs here.","<a class='btn btn-primary' href='#planner'>Open Travel Planner</a>"));
}
function tripTotal(t){ var b=t.budget||{}; return (Number(b.transport)||0)+(Number(b.stay)||0)+(Number(b.food)||0)+(Number(b.activities)||0); }
function vPlanner(){
  var now=new Date();
  var upcoming=(store.trips||[]).filter(function(t){return !t.end||new Date(t.end)>=now;});
  var past=(store.trips||[]).filter(function(t){return t.end&&new Date(t.end)<now;});
  var editing=editingTripId?(store.trips||[]).find(function(t){return t.id===editingTripId;}):null;
  var cur=currencySymbol();
  return "<p class='eyebrow'>Travel Planner</p><h1>Plan the Journey, Day by Day</h1><p class='lead'>Create trips with multiple destinations, dates, a day-wise itinerary and a budget split — transport, stay, food and activities. Print or export any itinerary.</p>"
  +"<form id='tripForm' class='panel no-print'><h3>"+(editing?"Edit Trip":"Create Trip")+"</h3><input type='hidden' id='tripId' value='"+(editing?esc(editing.id):"")+"'>"
  +"<div class='form-grid'><div><label class='field' for='tripName'>Trip name *</label><input class='input' id='tripName' required placeholder='e.g. Kerala Slow Trip' value='"+esc(editing?editing.name:"")+"'></div>"
  +"<div><label class='field' for='tripStart'>Start date</label><input class='input' id='tripStart' type='date' value='"+esc(editing?editing.start||"":"")+"'></div>"
  +"<div><label class='field' for='tripEnd'>End date</label><input class='input' id='tripEnd' type='date' value='"+esc(editing?editing.end||"":"")+"'></div></div>"
  +"<details style='margin-top:12px'><summary style='font-weight:800;cursor:pointer'>Select destinations (tick any number)</summary><div style='max-height:220px;overflow:auto;border:1px solid var(--line);border-radius:12px;padding:12px;margin-top:8px'>"
  +(DATA.destinations||[]).map(function(d){ var chk=editing&&(editing.destIds||[]).indexOf(d.id)>=0; return "<label class='check-row'><input type='checkbox' class='tripDest' value='"+d.id+"'"+(chk?" checked":"")+"> "+esc(d.name)+" <span class='meta'>"+esc(d.state)+"</span></label>";}).join("")+"</div></details>"
  +"<div class='form-grid' style='margin-top:12px'>"
  +budgetField("transport","Transport costs",editing)+budgetField("stay","Accommodation costs",editing)+budgetField("food","Food expenses",editing)+budgetField("activities","Activity expenses",editing)+"</div>"
  +"<p class='meta'>Estimated total: <b id='tripTotalLive'>"+cur+"0</b></p>"
  +"<label class='field' for='tripItinerary'>Day-wise itinerary (one line per day/activity)</label><textarea class='input' id='tripItinerary' rows='5' placeholder='Day 1: Arrive Kochi, Fort Kochi walk&#10;Day 2: Alleppey houseboat…'>"+esc(editing?editing.itinerary||"":"")+"</textarea>"
  +"<label class='field' for='tripNotes'>Travel notes</label><textarea class='input' id='tripNotes' rows='2'>"+esc(editing?editing.notes||"":"")+"</textarea>"
  +"<div class='form-grid' style='margin-top:12px'><div><label class='field' for='tripCap'>Personal budget cap (optional)</label><input class='input' id='tripCap' type='number' min='0' value='"+(editing?Number(editing.personalBudget||0):0)+"'></div>"
  +"<div><label class='field' for='tripAccomNotes'>Accommodation notes</label><input class='input' id='tripAccomNotes' value='"+esc(editing?editing.accommodationNotes||"":"")+"' placeholder='Where to stay, bookings…'></div>"
  +"<div><label class='field' for='tripTransportNotes'>Transport notes</label><input class='input' id='tripTransportNotes' value='"+esc(editing?editing.transportNotes||"":"")+"' placeholder='Trains, flights, car hire…'></div></div>"
  +"<div class='card-actions'><button class='btn btn-primary' type='submit'>"+(editing?"Save Changes":"Create Trip")+"</button>"+(editing?"<button class='btn btn-ghost' type='button' data-action='cancel-trip-edit'>Cancel edit</button>":"")+"</div></form>"
  +tripMapPanel(editing||upcoming[0]||past[0])
  +"<section class='section'>"+sectionHead("Upcoming","Upcoming Trips")+(upcoming.length?"<div class='grid'>"+upcoming.map(tripCard).join("")+"</div>":emptyState("No upcoming trips","Your next adventure starts with a name and a date above."))+"</section>"
  +"<section class='section'>"+sectionHead("Done","Completed Trips")+(past.length?"<div class='grid'>"+past.map(tripCard).join("")+"</div>":emptyState("No completed trips yet","Finished trips will appear here for your records."))+"</section>";
}
function tripRouteUrl(t){
  var ds=((t&&t.destIds)||[]).map(destById).filter(Boolean).filter(function(d){return d.latitude!=null;});
  if(!ds.length) return "";
  var origin=encodeURIComponent(ds[0].latitude+","+ds[0].longitude);
  var dest=encodeURIComponent(ds[ds.length-1].latitude+","+ds[ds.length-1].longitude);
  var wp=ds.slice(1,-1).map(function(d){return d.latitude+","+d.longitude;}).join("|");
  return "https://www.google.com/maps/dir/?api=1&origin="+origin+"&destination="+dest+(wp?"&waypoints="+encodeURIComponent(wp):"")+"&travelmode=driving";
}
function tripMapPanel(t){
  if(!t) return "";
  var ds=(t.destIds||[]).map(destById).filter(Boolean).filter(function(d){return d.latitude!=null;});
  if(!ds.length) return "";
  var url=tripRouteUrl(t);
  return "<section class='section'><div class='panel'><div class='section-head'><div><p class='eyebrow'>Route</p><h3 style='margin:.1em 0'>"+esc(t.name)+" on the Map</h3></div>"+(url?"<a class='btn btn-primary btn-sm' href='"+url+"' target='_blank' rel='noopener'>Route on Google Maps ↗</a>":"")+"</div><div id='tripMap' style='height:340px;border-radius:12px;overflow:hidden;border:1px solid var(--line)'></div><p class='meta'>Approximate positions from curated coordinates. Distances are not computed offline — use the route link for live routing.</p></div></section>";
}
function budgetField(k,label,t){ var v=t&&t.budget?Number(t.budget[k]||0):0; return "<div><label class='field' for='b_"+k+"'>"+label+" ("+currencySymbol()+")</label><input class='input tripBudget' id='b_"+k+"' data-bk='"+k+"' type='number' min='0' value='"+v+"'></div>"; }

/* Journal */
function vJournal(){
  var editing=editingJournalId?(store.journal||[]).find(function(j){return j.id===editingJournalId;}):null;
  var sorted=(store.journal||[]).slice().sort(function(a,b){return (b.date||"").localeCompare(a.date||"");});
  return "<p class='eyebrow'>Travel Journal &amp; Memories</p><h1>Your India Diary</h1><p class='lead'>Stamp each journey with photos, favourite moments and foods tried. Search the timeline or revisit the gallery of days gone by.</p>"
  +"<form id='journalForm' class='panel no-print'><h3>"+(editing?"Edit Memory":"New Memory")+"</h3><input type='hidden' id='journalId' value='"+(editing?esc(editing.id):"")+"'>"
  +"<div class='form-grid'><div><label class='field' for='jTitle'>Trip title *</label><input class='input' id='jTitle' required value='"+esc(editing?editing.title:"")+"' placeholder='Monsoon in Chikmagalur'></div>"
  +"<div><label class='field' for='jDest'>Destination</label><input class='input' id='jDest' value='"+esc(editing?editing.destination||"":"")+"'></div>"
  +"<div><label class='field' for='jState'>State</label><input class='input' id='jState' value='"+esc(editing?editing.state||"":"")+"'></div>"
  +"<div><label class='field' for='jDate'>Travel date</label><input class='input' id='jDate' type='date' value='"+esc(editing?editing.date||"":"")+"'></div>"
  +"<div><label class='field' for='jRating'>Trip rating</label><select class='select' id='jRating'>"+["","1","2","3","4","5"].map(function(v){return "<option value='"+v+"'"+(String(editing?editing.rating||"":"")===v?" selected":"")+">"+(v?"★".repeat(Number(v))+" "+v+"/5":"Not rated")+"</option>";}).join("")+"</select></div></div>"
  +"<label class='field' for='jExp'>Travel experience</label><textarea class='input' id='jExp' rows='3'>"+esc(editing?editing.experience||"":"")+"</textarea>"
  +"<div class='form-grid'><div><label class='field' for='jMoments'>Favourite moments</label><textarea class='input' id='jMoments' rows='2'>"+esc(editing?editing.moments||"":"")+"</textarea></div>"
  +"<div><label class='field' for='jFood'>Food tried</label><textarea class='input' id='jFood' rows='2'>"+esc(editing?editing.food||"":"")+"</textarea></div>"
  +"<div><label class='field' for='jCulture'>Cultural experiences</label><textarea class='input' id='jCulture' rows='2'>"+esc(editing?editing.culture||"":"")+"</textarea></div></div>"
  +"<label class='field' for='jNotes'>Personal notes</label><textarea class='input' id='jNotes' rows='2'>"+esc(editing?editing.notes||"":"")+"</textarea>"
  +"<div class='form-grid'><div><label class='field' for='jPhotoUrl'>Photo URL (optional)</label><input class='input' id='jPhotoUrl' value='"+esc(editing?editing.photo&&editing.photo.indexOf("data:")!==0?editing.photo:"":"")+"' placeholder='https://…'></div>"
  +"<div><label class='field' for='jPhotoFile'>Or upload photo (kept only in this browser)</label><input class='input' id='jPhotoFile' type='file' accept='image/*'></div></div>"
  +"<p class='meta'>Large photos can exceed browser storage — prefer a small image or a URL.</p>"
  +"<div class='card-actions'><button class='btn btn-primary' type='submit'>"+(editing?"Save Memory":"Save Memory")+"</button>"+(editing?"<button class='btn btn-ghost' type='button' data-action='cancel-journal-edit'>Cancel</button>":"")+"</div></form>"
  +"<div class='filters no-print'><input class='input grow' id='journalQ' type='search' placeholder='Search memories…' value='"+esc(F.journalQ)+"' aria-label='Search journal'></div>"
  +"<div id='journalList'></div>";
}
function renderJournal(){
  var el=$("#journalList"); if(!el) return; var q=F.journalQ.toLowerCase();
  var sorted=(store.journal||[]).filter(function(j){ return !q||(j.title+" "+(j.destination||"")+" "+(j.experience||"")).toLowerCase().includes(q); }).sort(function(a,b){return (b.date||"").localeCompare(a.date||"");});
  el.innerHTML=sorted.length? "<h2>Memory Gallery</h2><div class='grid'>"+sorted.map(journalCard).join("")+"</div><h2 style='margin-top:24px'>Timeline</h2><div class='timeline'>"+sorted.map(function(j){return "<div class='t-item'><b>"+esc(j.date||"Undated")+" — "+esc(j.title)+"</b><div class='meta'>"+esc(j.destination||"")+(j.state?" · "+esc(j.state):"")+"</div><p style='margin:.3em 0'>"+esc((j.experience||"").slice(0,220))+"</p></div>";}).join("")+"</div>"
  : emptyState("No memories yet","Write your first memory above — a sunrise boat, a mountain road, a perfect plate of food.",""); 
}

/* Hidden / Rail / Festivals / UNESCO / Experiences / Road */
function vHidden(){
  var all=(DATA.destinations||[]).filter(function(d){return d.hiddenGem;});
  var cats=unique(all.map(function(d){return d.category;})).sort();
  var sts=unique(all.map(function(d){return d.state;})).sort();
  var list=all.filter(function(d){ return (F.hiddenState==="All"||d.state===F.hiddenState) && (F.hiddenCat==="All"||d.category===F.hiddenCat); });
  return "<p class='eyebrow'>Hidden India Discovery</p><h1>Secrets of India</h1><p class='lead'>Lesser-known villages, islands, lakes and valleys from the destination database. These are real records with coordinates, not invented attractions.</p>"
  +"<div class='alert'><b>Travel responsibly.</b> Some places sit near fragile ecosystems, working villages or sensitive borders. Check permits with officials, follow local guidance, hire local guides, avoid plastic and never enter restricted or closed areas. This page does not advertise any location as safe to enter freely.</div>"
  +"<div class='filters'><select class='select' id='hiddenState' aria-label='Filter hidden gems by state'><option>All</option>"+sts.map(function(x){return "<option"+(F.hiddenState===x?" selected":"")+">"+esc(x)+"</option>";}).join("")+"</select>"
  +"<select class='select' id='hiddenCat' aria-label='Filter hidden gems by category'><option>All</option>"+cats.map(function(x){return "<option"+(F.hiddenCat===x?" selected":"")+">"+esc(x)+"</option>";}).join("")+"</select></div>"
  +"<div id='hiddenGrid'>"+(list.length?"<div class='grid'>"+list.map(function(d){
      var near=nearbyDestinations(d,2).map(function(x){return x.d.name+" ("+Math.round(x.km)+" km)";}).join(", ");
      return destCard(d,"<div class='meta'>Coordinates: "+d.latitude.toFixed(3)+", "+d.longitude.toFixed(3)+"</div>"+(near?"<div class='meta'>Nearby: "+esc(near)+"</div>":""));
    }).join("")+"</div>":emptyState("No hidden gems match","Try another state or category.","<a class='btn btn-primary' href='#hidden'>Clear filters</a>"))+"</div>";
}
function genericCard(item,artTitle,artCat,metaLines,desc,actions){
  return "<article class='card'>"+art(artTitle,artCat,"")+"<div class='card-body'><h3>"+esc(artTitle)+"</h3>"+metaLines.map(function(m){return "<div class='meta'>"+esc(m)+"</div>";}).join("")+"<p style='margin:0;color:var(--muted);font-size:14px'>"+esc(desc)+"</p><div class='card-actions'>"+actions+"</div></div></article>";
}
function vRailways(){
  return "<p class='eyebrow'>Indian Railway Journeys</p><h1>Dream Train Journeys</h1><p class='lead'>Mountain railways, coastal runs and palace-on-wheels circuits. Durations are indicative — always confirm trains and timings on Indian Railways' official channels; we do not list fares or schedules.</p><div class='grid'>"
  +(DATA.railways||[]).map(function(r){
    var inB=!!bucketEntry("railway",r.id), done=!!store.railDone[r.id];
    return genericCard(r,r.name,"Railway Journey",[r.route,"States: "+r.states,"Stops: "+r.stops,r.duration],r.highlights,
      "<button class='btn btn-primary btn-sm' data-action='add-bucket' data-type='railway' data-id='"+r.id+"'>"+(inB?"In Bucket List":"★ Railway Bucket")+"</button><button class='btn btn-ghost btn-sm' data-action='toggle-rail' data-id='"+r.id+"'>"+(done?"Completed ✓ (undo)":"Mark Completed")+"</button><a class='btn btn-ghost btn-sm' href='"+esc(r.sourceUrl)+"' target='_blank' rel='noopener'>Indian Railways ↗</a>");
  }).join("")+"</div>"
  +"<div class='panel' style='margin-top:18px'><h3>Official Railway Information</h3><p>This explorer never stores live train timings, availability or ticket prices. Confirm everything on official channels before travelling.</p><ul><li><a href='https://indianrailways.gov.in/' target='_blank' rel='noopener'>Indian Railways (official) ↗</a></li><li><a href='https://indianrail.gov.in/' target='_blank' rel='noopener'>National Train Enquiry System ↗</a></li><li><a href='https://www.irctc.co.in/' target='_blank' rel='noopener'>IRCTC (official booking) ↗</a></li></ul><p class='meta'>Scenic and heritage routes are curated; schedules are not.</p></div>";
}

function vFestivals(){
  var months=["All","January","February","March","April","May","June","July","August","September","October","November","December"];
  var sts=unique((DATA.festivals||[]).map(function(f){return f.state;})).sort();
  return "<p class='eyebrow'>Festival Calendar</p><h1>India Celebrates, All Year</h1><p class='lead'>Lunar festivals shift each year; fixed-date festivals do not. We label every date honestly so your planner never chases a moving target.</p>"
  +"<div class='filters'><select class='select' id='festMonth' aria-label='Filter festivals by month'><option>All</option>"+months.slice(1).map(function(m){return "<option"+(F.festMonth===m?" selected":"")+">"+m+"</option>";}).join("")+"</select>"
  +"<select class='select' id='festState' aria-label='Filter festivals by state'><option>All</option>"+sts.map(function(x){return "<option"+(F.festState===x?" selected":"")+">"+esc(x)+"</option>";}).join("")+"</select></div>"+festivalCalendarStrip()+"<div id='festGrid'></div>";
}
function festivalCalendarStrip(){
  var months=["January","February","March","April","May","June","July","August","September","October","November","December"];
  var list=DATA.festivals||[];
  return "<div class='panel' style='margin:14px 0'><h2>Year at a Glance</h2><div class='three-col'>"+months.map(function(m){
    var fs=list.filter(function(f){return (f.month||"").indexOf(m)>=0;});
    return "<div><b>"+m.slice(0,3)+"</b>"+(fs.length?fs.map(function(f){return "<p class='meta' style='margin:2px 0'>"+esc(f.name)+" <span>("+esc(f.dateType.indexOf('Fixed')===0?'fixed':'variable')+")</span></p>";}).join(""):"<p class='meta' style='margin:2px 0'>—</p>")+"</div>";
  }).join("")+"</div><p class='meta'>Variable-date festivals shift each year; verify the official calendar before planning.</p></div>";
}
function renderFestivals(){
  var el=$("#festGrid"); if(!el) return;
  var list=(DATA.festivals||[]).filter(function(f){
    if(F.festState!=="All"&&f.state!==F.festState) return false;
    if(F.festMonth!=="All"&&f.month.indexOf(F.festMonth)<0) return false;
    return true;
  });
  el.innerHTML=list.length?"<div class='grid'>"+list.map(function(f){
    var saved=store.festSaved.indexOf(f.id)>=0, inB=!!bucketEntry("festival",f.id), done=!!store.festDone[f.id];
    return genericCard(f,f.name,"Festival",[f.state,f.month+" · "+f.date,"Date type: "+(f.dateType.indexOf("Fixed")===0?"Fixed":"Variable — check yearly calendar")],f.description+" "+(f.howToExperience||""),
      "<button class='btn btn-primary btn-sm' data-action='add-bucket' data-type='festival' data-id='"+f.id+"'>"+(inB?"In Bucket List ★":"★ Bucket List")+"</button>"
      +"<button class='btn btn-ghost btn-sm' data-action='toggle-fest' data-id='"+f.id+"'>"+(done?"Experienced ✓ (undo)":"Mark Experienced")+"</button>"
      +"<button class='btn btn-ghost btn-sm' data-action='fest-to-planner' data-id='"+f.id+"'>Add to Travel Planner</button>"+(saved?"<span class='badge badge-ok'>Saved to planner ✓</span>":""));
  }).join("")+"</div>":emptyState("No festivals in this filter","India celebrates something every month — try another month or region.");
}
function unescoCard(u){
  var vis=!!store.unescoVisited[u.id]; var dmatch=(DATA.destinations||[]).find(function(d){return d.unesco&&d.name===u.name;});
  return genericCard(u,u.name,"UNESCO · "+u.year,[u.state,"Category: "+u.category,"Inscribed: "+u.year],u.description,
    (dmatch?"<a class='btn btn-green btn-sm' href='#destination/"+dmatch.id+"'>Destination Page</a>":"")
    +"<button class='btn btn-primary btn-sm' data-action='add-bucket' data-type='unesco' data-id='"+u.id+"'>★ Bucket List</button>"
    +"<button class='btn btn-ghost btn-sm' data-action='toggle-unesco' data-id='"+u.id+"'>"+(vis?"Visited ✓ (undo)":"Mark Visited")+"</button>"
    +(function(){ var h=(DATA.heritage||[]).find(function(x){return x.id===u.id;}); var q=h&&h.coordinates?h.coordinates.latitude+","+h.coordinates.longitude:u.name+" "+u.state; return "<a class='btn btn-ghost btn-sm' target='_blank' rel='noopener' href='https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(q)+"'>Map ↗</a>"; })()
    +"<a class='btn btn-ghost btn-sm' target='_blank' rel='noopener' href='"+esc(u.sourceUrl||"https://whc.unesco.org/en/statesparties/in")+"'>UNESCO ↗</a>");
}
function vUnesco(){
  return "<p class='eyebrow'>UNESCO Heritage Explorer</p><h1>World Heritage in India</h1><p class='lead'>All 45 properties inscribed for India on the UNESCO World Heritage List (checked December 2026) - cultural, natural and mixed. The official register at whc.unesco.org is authoritative and grows over time.</p><div class='grid'>"
  +(DATA.unesco||[]).map(unescoCard).join("")+"</div><p class='meta' style='margin-top:14px'>Dataset is updateable in <code>data/unesco.json</code>.</p>"
  +"<section class='section'>"+sectionHead("Kept Separate","Tentative List")+"<div class='panel'><p>The <b>Tentative List</b> is a separate UNESCO inventory of properties a State Party intends to nominate in future. It is <b>not</b> the same as inscription, and membership changes over time.</p><p>No tentative-list entries are bundled in this offline dataset. The "+(DATA.unesco||[]).length+" sites above are inscribed World Heritage properties only.</p><p><a class='btn btn-ghost btn-sm' href='https://whc.unesco.org/en/statesparties/in' target='_blank' rel='noopener'>Official UNESCO list for India ↗</a></p></div></section>";
}
function vExperiences(){
  return "<p class='eyebrow'>Local Experience Collection</p><h1>Live It Like a Local</h1><p class='lead'>Heritage walks, artisan workshops, village homestays and nature experiences led by residents. Save them, then tick them off as you live them.</p><div class='grid'>"
  +(DATA.experiences||[]).map(function(e){
    var done=!!store.expDone[e.id], inB=!!bucketEntry("experience",e.id);
    return genericCard(e,e.name,e.type,[e.state],e.description+" "+(e.note||""),
      "<button class='btn btn-primary btn-sm' data-action='add-bucket' data-type='experience' data-id='"+e.id+"'>"+(inB?"In Bucket List":"★ Save Experience")+"</button><button class='btn btn-ghost btn-sm' data-action='toggle-exp' data-id='"+e.id+"'>"+(done?"Completed ✓ (undo)":"Mark Completed")+"</button>");
  }).join("")+"</div>";
}
function roadTotal(rt){ var b=rt.budget||{}; return Number(b.fuel||0)+Number(b.stay||0)+Number(b.food||0)+Number(b.activities||0); }
function vRoadtrips(){
  var editing=editingRoadId?(store.roadTrips||[]).find(function(x){return x.id===editingRoadId;}):null;
  var ds=(DATA.destinations||[]).slice().sort(function(a,b){return a.name.localeCompare(b.name);});
  var cur=currencySymbol();
  var saved=(store.roadTrips||[]);
  var stopIds=pendingRoadStops.length?pendingRoadStops:((editing&&editing.stopIds)||[]);
  function rBudget(k,label){ var v=editing&&editing.budget?Number(editing.budget[k]||0):0; return "<div><label class='field' for='r_"+k+"'>"+label+" ("+cur+")</label><input class='input' id='r_"+k+"' type='number' min='0' value='"+v+"'></div>"; }
  return "<p class='eyebrow'>Road Trip Planner</p><h1>India by Highway</h1><p class='lead'>Build your own multi-stop road trip, order the stops, see the route on the map and open it in Google Maps. Distances are only shown when a reliable routing service is used, so none are estimated offline.</p>"
  +"<form id='roadForm' class='panel no-print'><h3>"+(editing?"Edit Road Trip":"Plan a Road Trip")+"</h3><input type='hidden' id='roadId' value='"+esc(editing?editing.id:"")+"'>"
  +"<div class='form-grid'><div><label class='field' for='roadName'>Trip name *</label><input class='input' id='roadName' required value='"+esc(editing?editing.name:"")+"' placeholder='Western Ghats run'></div>"
  +"<div><label class='field' for='roadStart'>Start date</label><input class='input' id='roadStart' type='date' value='"+esc(editing?editing.start||"":"")+"'></div>"
  +"<div><label class='field' for='roadEnd'>End date</label><input class='input' id='roadEnd' type='date' value='"+esc(editing?editing.end||"":"")+"'></div></div>"
  +"<label class='field' for='roadStopPick'>Add a stop</label><div class='filters'><select class='select grow' id='roadStopPick'>"+ds.map(function(d){return "<option value='"+esc(d.id)+"'>"+esc(d.name)+" ("+esc(d.state)+")</option>";}).join("")+"</select><button class='btn btn-green btn-sm' type='button' data-action='road-add-stop'>+ Add Stop</button></div>"
  +"<div style='display:flex;flex-wrap:wrap;gap:8px;margin:8px 0'>"+(stopIds.length?stopIds.map(function(id,i){var d=destById(id); if(!d) return ""; return "<span class='chip' style='display:inline-flex;align-items:center;gap:6px'>"+(i+1)+". "+esc(d.name)+" <button type='button' class='icon-btn' style='padding:0 6px' data-action='road-stop-up' data-id='"+esc(id)+"' aria-label='Move up'>↑</button><button type='button' class='icon-btn' style='padding:0 6px' data-action='road-stop-down' data-id='"+esc(id)+"' aria-label='Move down'>↓</button><button type='button' class='icon-btn' style='padding:0 6px' data-action='road-stop-remove' data-id='"+esc(id)+"' aria-label='Remove'>✕</button></span>";}).join(""):"<span class='meta'>No stops yet — add destinations above.</span>")+"</div>"
  +"<div class='form-grid'>"+rBudget("fuel","Fuel estimate")+rBudget("stay","Stay estimate")+rBudget("food","Food estimate")+rBudget("activities","Activities estimate")+"</div>"
  +"<label class='field' for='roadNotes'>Notes</label><textarea class='input' id='roadNotes' rows='2'>"+esc(editing?editing.notes||"":"")+"</textarea>"
  +"<div class='card-actions'><button class='btn btn-primary' type='submit'>"+(editing?"Save Changes":"Save Road Trip")+"</button>"+(editing?"<button class='btn btn-ghost' type='button' data-action='cancel-road-edit'>Cancel edit</button>":"")+"</div></form>"
  +tripMapPanel({name:editing?editing.name:(((store.roadTrips||[])[0]||{}).name||"Your Route"),destIds:stopIds.length?stopIds:(((store.roadTrips||[])[0]||{}).stopIds||[])})
  +"<section class='section'>"+sectionHead("My Road Trips","Saved Routes")+(saved.length?"<div class='grid'>"+saved.map(function(rt){
    var st=rt.stopIds.map(destById).filter(Boolean); var url=tripRouteUrl({destIds:rt.stopIds});
    return "<article class='card'><div class='card-body'><h3>"+esc(rt.name)+"</h3><div class='meta'>"+st.length+" stops · "+esc(rt.start||"dates TBC")+(rt.end?" → "+esc(rt.end):"")+"</div><ol style='margin:6px 0;padding-left:20px'>"+st.map(function(d){return "<li>"+esc(d.name)+" <span class='meta'>"+esc(d.state)+"</span></li>";}).join("")+"</ol><p class='meta'>Estimated budget: "+cur+Number(roadTotal(rt)).toLocaleString()+"</p>"+(url?"<a class='meta' href='"+url+"' target='_blank' rel='noopener'>Route on Google Maps ↗</a>":"")+"<div class='card-actions'><button class='btn btn-ghost btn-sm' data-action='edit-road' data-id='"+esc(rt.id)+"'>Edit</button><button class='btn btn-ghost btn-sm' data-action='delete-road' data-id='"+esc(rt.id)+"'>Delete</button></div></div></article>";
  }).join("")+"</div>":emptyState("No road trips planned yet","Add stops above, name the route and save it here.",""))+"</section>"
  +"<section class='section'>"+sectionHead("Curated Inspiration","Classic Indian Road Journeys")+"<div class='grid'>"+(DATA.roadtrips||[]).map(function(r){
    var inB=!!bucketEntry("roadtrip",r.id), done=!!store.roadDone[r.id];
    return genericCard(r,r.name,"Road Trip",[r.route,"States: "+r.states,"Key stops: "+r.stops],r.highlights,
      "<button class='btn btn-primary btn-sm' data-action='add-bucket' data-type='roadtrip' data-id='"+r.id+"'>"+(inB?"In Bucket List":"★ Bucket List")+"</button><button class='btn btn-ghost btn-sm' data-action='toggle-road' data-id='"+r.id+"'>"+(done?"Done ✓ (undo)":"Mark Done")+"</button>");
  }).join("")+"</div></section>";
}
function achievements(s){
  return [
    {t:"First Destination",d:"Visit your first destination",done:s.visited>=1},
    {t:"First State Explorer",d:"Explore your first state",done:s.statesEx>=1},
    {t:"5 States Explored",d:"Visit destinations in 5 states",done:s.statesEx>=5},
    {t:"10 States Explored",d:"Visit destinations in 10 states",done:s.statesEx>=10},
    {t:"15 States Explored",d:"Visit destinations in 15 states",done:s.statesEx>=15},
    {t:"20 States Explored",d:"Visit destinations in 20 states",done:s.statesEx>=20},
    {t:"All 28 States Explored",d:"One destination visited in every state",done:s.statesEx>=28},
    {t:"All 8 Union Territories Explored",d:"Visit all eight UTs",done:s.utsEx>=8},
    {t:"Food Explorer",d:"Taste 10 regional foods",done:s.foods>=10},
    {t:"Culture Explorer",d:"Complete 5 cultural experiences",done:s.cult>=5},
    {t:"Heritage Explorer",d:"Visit 5 UNESCO sites",done:s.unesco>=5},
    {t:"Railway Explorer",d:"Complete a dream train journey",done:s.rail>=1},
    {t:"Road Tripper",d:"Complete a road trip",done:s.road>=1},
    {t:"Wildlife Watcher",d:"Explore 3 wildlife areas",done:s.wild>=3},
    {t:"Craft Patron",d:"Discover 3 traditional crafts",done:s.crafts>=3},
    {t:"Festival Goer",d:"Experience 3 festivals",done:s.fest>=3},
    {t:"India Explorer",d:"All 28 states and all 8 UTs",done:s.statesEx>=28&&s.utsEx>=8}
  ];
}
function vProgress(){
  var s=stats(); var ex=exploredSets();
  var ach=achievements(s);
  var doneTotal=s.visited+s.foods+s.cult+s.unesco+s.wild+s.crafts+s.fest+s.rail+s.road;
  var maxTotal=(DATA.destinations||[]).length+(DATA.foods||[]).length+(DATA.culture||[]).length+(DATA.unesco||[]).length+(DATA.wildlife||[]).length+(DATA.crafts||[]).length+(DATA.festivals||[]).length+(DATA.railways||[]).length+(DATA.roadtrips||[]).length;
  function bar(label,val,max){ var p=max?Math.round(val/max*100):0; return "<div style='margin:10px 0'><div style='display:flex;justify-content:space-between'><b>"+esc(label)+"</b><span class='meta'>"+val+" / "+max+" ("+p+"%)</span></div><div class='progress'><i style='width:"+p+"%'></i></div></div>"; }
  return "<p class='eyebrow'>Travel Progress &amp; Achievements</p><h1>Your India Dashboard</h1><p class='lead'>Every number below is calculated live from places you have marked visited, foods tasted and experiences completed in this browser. Your stamp collection lives in the <a href='#passport'>Passport</a>.</p>"
  +"<div class='stats'>"+stat(s.statesEx+" / 28","States visited")+stat(s.utsEx+" / 8","UTs visited")+stat(s.visited,"Destinations visited")+stat(s.bucket,"Destinations saved")+stat(s.cult,"Cultural experiences")+stat(s.foods,"Regional foods tried")+stat(s.unesco,"UNESCO sites visited")+stat(s.wild,"Wildlife explored")+stat(s.crafts,"Crafts discovered")+stat(s.fest,"Festivals experienced")+stat(s.rail,"Railway journeys")+stat(s.road,"Road trips")+stat(doneTotal,"Total completed experiences")+"</div>"
  +"<div class='panel'><h3>Exploration Progress</h3>"
  +bar("States",s.statesEx,28)+bar("Union Territories",s.utsEx,8)+bar("Destinations visited",s.visited,(DATA.destinations||[]).length)+bar("Foods tried",s.foods,(DATA.foods||[]).length)+bar("Cultural experiences",s.cult,(DATA.culture||[]).length)+bar("UNESCO sites visited",s.unesco,(DATA.unesco||[]).length)+bar("Wildlife explored",s.wild,(DATA.wildlife||[]).length)+bar("Crafts discovered",s.crafts,(DATA.crafts||[]).length)+bar("Festivals experienced",s.fest,(DATA.festivals||[]).length)+bar("Total completed experiences",doneTotal,maxTotal)
  +"<p class='meta'>States explored: "+(Array.from(ex.states).join(", ")||"none yet")+"<br>UTs explored: "+(Array.from(ex.uts).join(", ")||"none yet")+"</p></div>"
  +"<section class='section'>"+sectionHead("Badges","Achievement Badges")+"<div class='grid'>"+ach.map(function(a){return "<div class='card'><div class='card-body ach "+(a.done?"done":"")+"'><span class='medal'>"+(a.done?"★":"—")+"</span><div><h3 style='margin:0'>"+esc(a.t)+"</h3><p class='meta'>"+esc(a.d)+"</p>"+(a.done?"<span class='badge badge-ok'>Unlocked ✓</span>":"<span class='badge badge-soft'>Locked</span>")+"</div></div></div>";}).join("")+"</div></section>";
}

/* ---------- Hotels & Stays ---------- */
var HOTEL_BRIEF_TYPES=["Luxury hotels","Budget hotels","Premium hotels","Resorts and beach resorts","Heritage hotels and palace stays","Homestays","Eco-resorts and nature stays","Hill station stays","Boutique hotels","Family-friendly accommodation","Business hotels","Spiritual and pilgrimage stays","Houseboats and backwater stays","Treehouses and unique stays","Campsites and glamping"];
var HOTEL_TYPE_ALIAS={"Resorts and beach resorts":"Resorts & beach resorts","Heritage hotels and palace stays":"Heritage & palace stays","Eco-resorts and nature stays":"Eco-resorts & nature stays","Spiritual and pilgrimage stays":"Spiritual & pilgrimage stays","Houseboats and backwater stays":"Houseboats & backwater stays","Treehouses and unique stays":"Treehouses & unique stays","Campsites and glamping":"Campsites & glamping","Family-friendly accommodation":"Family-friendly accommodation","Boutique hotels":"Boutique hotels"};
function hotelList(){ return (DATA.hotels && DATA.hotels.hotels) || []; }
function hotelById(id){ return hotelList().find(function(h){return h.id===id;})||null; }
function hotelImage(h){ return (h.images&&h.images[0])||null; }
function hotelSavedEntry(id){ return (store.hotelSaved||{})[id]||null; }
function hotelPrefs(){ store.hotelPrefs=store.hotelPrefs||{}; return store.hotelPrefs; }
function hotelTypeKey(name){ return HOTEL_TYPE_ALIAS[name]||name; }
function hotelTypeCount(name){ return hotelList().filter(function(h){return h.category===hotelTypeKey(name);}).length; }
function hotelsFiltered(){
  var q=(F.hotelQ||"").toLowerCase();
  return hotelList().filter(function(h){
    if(F.hotelState!=="All"&&h.state!==F.hotelState) return false;
    if(F.hotelCat!=="All"&&h.category!==F.hotelCat) return false;
    if(F.hotelStar!=="All"){ if(F.hotelStar==="Unrated"?h.stars!=null:h.stars!==Number(F.hotelStar)) return false; }
    if(F.hotelAmenity!=="All"&&!(h.amenities||[]).some(function(a){return a.indexOf(F.hotelAmenity)===0;})) return false;
    if(q&&(h.name+" "+(h.city||"")+" "+h.state+" "+h.category+" "+(h.address||"")).toLowerCase().indexOf(q)<0) return false;
    return true;
  }).sort(function(a,b){
    if(F.hotelSort==="state") return a.state.localeCompare(b.state)||a.name.localeCompare(b.name);
    if(F.hotelSort==="category") return a.category.localeCompare(b.category)||a.name.localeCompare(b.name);
    if(F.hotelSort==="stars") return (b.stars||0)-(a.stars||0)||a.name.localeCompare(b.name);
    return a.name.localeCompare(b.name);
  });
}
function hotelsNearDestination(d, limit){
  return hotelList().filter(function(h){return h.latitude!=null;})
    .map(function(h){return {h:h, km:distanceKm(d,{latitude:h.latitude,longitude:h.longitude})};})
    .sort(function(a,b){return a.km-b.km;})
    .slice(0,limit||4);
}
function hotelCard(h, extra){
  var img=hotelImage(h), saved=hotelSavedEntry(h.id);
  var inCompare=(F.compareHotels||[]).indexOf(h.id)>=0;
  var near=(h.nearbyDestinations||[])[0];
  return "<article class='card hotel-card'>"
  +(img?"<div class='card-art has-photo' style='background:"+gradFor(h.name)+"'><img loading='lazy' src='"+esc(img.thumbnailUrl||img.imageUrl)+"' alt='"+esc(img.altText)+"' onerror=\"this.style.display='none'\"><div class='card-art-overlay'><span class='chip catpos'>"+esc(h.category)+"</span></div></div>"
      :"<div class='card-art' style='background:"+gradFor(h.name)+"'><span class='chip catpos'>"+esc(h.category)+"</span><span class='mono'>"+esc(initials(h.name))+"</span></div>")
  +"<div class='card-body'><h3><a href='#hotel/"+h.id+"' style='color:inherit;text-decoration:none'>"+esc(h.name)+"</a></h3>"
  +"<div class='meta'>"+esc(h.city||(near?"Near "+near.name:"Location on map"))+" · "+esc(h.state)+"</div>"
  +"<div class='meta'>"+(h.address?esc(h.address):"Address not yet verified")+"</div>"
  +((h.amenities||[]).length?"<div class='meta'>Amenities: "+esc(h.amenities.slice(0,4).join(", "))+"</div>":"<div class='meta'>Amenities not yet verified</div>")
  +"<div class='meta'>Guest rating: Not verified · Indicative price: Not verified</div>"
  +(near?"<div class='meta'>≈ "+near.km+" km from "+esc(near.name)+"</div>":"")
  +(extra||"")
  +"<div class='card-actions'><a class='btn btn-green btn-sm' href='#hotel/"+h.id+"'>Details</a>"
  +(h.websiteVerified?"<a class='btn btn-primary btn-sm' href='"+esc(h.website)+"' target='_blank' rel='noopener'>Official Website ↗</a>":"<span class='badge badge-soft'>No verified booking link</span>")
  +"<button class='btn btn-ghost btn-sm' data-action='hotel-save' data-id='"+h.id+"'>"+(saved?"Saved ★":"☆ Save")+"</button>"
  +"<label class='check-row' style='font-size:12px'><input type='checkbox' data-compare-hotel='"+h.id+"'"+(inCompare?" checked":"")+"> Compare</label>"
  +"</div></div></article>";
}
function renderCompareBar(){
  var ids=F.compareHotels||[];
  return ids.length?"<div class='panel' style='position:sticky;bottom:12px;z-index:30;margin-top:14px;display:flex;gap:10px;align-items:center;flex-wrap:wrap'><b>"+ids.length+" selected for comparison</b><a class='btn btn-primary btn-sm' href='#hotel-compare'>Compare "+(ids.length>1?"these stays":"stays")+"</a><button class='btn btn-ghost btn-sm' data-action='hotel-compare-clear'>Clear selection</button><span class='meta'>Maximum 3.</span></div>":"";
}
function renderHotelMapPanel(h, targetId){
  var p=$("#"+(targetId||"hotelMapPanel")); if(!p) return;
  var near=(h.nearbyDestinations||[]).slice(0,3);
  p.innerHTML="<h3>"+esc(h.name)+"</h3><div class='meta'>"+esc(h.category)+" · "+esc(h.state)+"</div>"
  +(h.address?"<p class='meta'>"+esc(h.address)+"</p>":"<p class='meta'>Address not yet verified.</p>")
  +"<p>"+esc(h.description)+"</p>"
  +"<div class='card-actions'><a class='btn btn-primary btn-sm' href='#hotel/"+h.id+"'>Open Hotel</a><a class='btn btn-ghost btn-sm' target='_blank' rel='noopener' href='https://www.google.com/maps/dir/?api=1&destination="+h.latitude+","+h.longitude+"'>Directions ↗</a></div>"
  +(near.length?"<h4>Nearby Attractions</h4>"+near.map(function(n){return "<p style='margin:.25em 0'>"+esc(n.name)+" <span class='meta'>≈ "+n.km+" km</span></p>";}).join(""):"");
}
function vHotels(){
  var states=unique(hotelList().map(function(h){return h.state;})).sort();
  var cats=unique(hotelList().map(function(h){return h.category;})).sort();
  var amens=unique([].concat.apply([],hotelList().map(function(h){return h.amenities||[];}))).filter(function(a){return a.indexOf("(")<0;}).sort();
  var pr=hotelPrefs();
  return "<p class='eyebrow'>Hotels & Stays</p><h1>Sleep Somewhere Remarkable</h1><p class='lead'>Real accommodation records across all 28 states and 8 UTs, from homestays to palace hotels. We show only what is verified: no invented ratings, prices or availability.</p>"
  +"<div class='panel hotel-search'><h3 class='sr-only' style='position:static;margin:0 0 8px'>Search stays</h3>"
  +"<div class='form-grid'><div><label class='field' for='hotelQ'>Destination, city or state</label><input class='input' id='hotelQ' type='search' value='"+esc(F.hotelQ)+"' placeholder='e.g. Munnar, Jaipur, Goa'></div>"
  +"<div><label class='field' for='hpCheckIn'>Check-in</label><input class='input' id='hpCheckIn' type='date' value='"+esc(pr.checkIn||"")+"'></div>"
  +"<div><label class='field' for='hpCheckOut'>Check-out</label><input class='input' id='hpCheckOut' type='date' value='"+esc(pr.checkOut||"")+"'></div>"
  +"<div><label class='field' for='hpGuests'>Guests</label><input class='input' id='hpGuests' type='number' min='1' value='"+(pr.guests||2)+"'></div>"
  +"<div><label class='field' for='hpRooms'>Rooms</label><input class='input' id='hpRooms' type='number' min='1' value='"+(pr.rooms||1)+"'></div></div>"
  +"<p class='meta'>Dates and guests are saved for your planning only. No availability or prices are checked offline.</p>"
  +"<div class='filters'><select class='select' id='hotelState' aria-label='Filter stays by state'><option>All</option>"+states.map(function(x){return "<option"+(F.hotelState===x?" selected":"")+">"+esc(x)+"</option>";}).join("")+"</select>"
  +"<select class='select' id='hotelCat' aria-label='Filter stays by accommodation type'><option>All</option>"+cats.map(function(x){return "<option"+(F.hotelCat===x?" selected":"")+">"+esc(x)+"</option>";}).join("")+"</select>"
  +"<select class='select' id='hotelStar' aria-label='Filter stays by star category'><option>All</option>"+["5","4","3"].map(function(x){return "<option"+(F.hotelStar===x?" selected":"")+">"+x+" star</option>";}).join("")+"<option"+(F.hotelStar==="Unrated"?" selected":"")+">Unrated</option></select>"
  +"<select class='select' id='hotelAmenity' aria-label='Filter stays by amenity'><option>All</option>"+amens.map(function(x){return "<option"+(F.hotelAmenity===x?" selected":"")+">"+esc(x)+"</option>";}).join("")+"</select>"
  +"<select class='select' id='hotelSort' aria-label='Sort stays'><option value='name'"+(F.hotelSort==="name"?" selected":"")+">Sort: Name</option><option value='state'"+(F.hotelSort==="state"?" selected":"")+">Sort: State</option><option value='category'"+(F.hotelSort==="category"?" selected":"")+">Sort: Type</option><option value='stars'"+(F.hotelSort==="stars"?" selected":"")+">Sort: Stars</option><option disabled title='No verified prices in the database'>Sort: Price (not verified)</option><option disabled title='No sourced guest ratings in the database'>Sort: Guest rating (not verified)</option></select>"
  +"<select class='select' disabled title='No verified prices in the database'><option>Budget range (no verified prices yet)</option></select></div>"
  +"<p class='meta'>Accommodation types from the brief without verified records are not offered as filters: "+HOTEL_BRIEF_TYPES.filter(function(x){return !hotelTypeCount(x);}).map(function(x){return esc(x);}).join(", ")+".</p></div>"
  +"<div class='map-shell' style='margin-top:16px'><div id='hotelMap' style='height:440px;border-radius:16px;border:1px solid var(--line)'></div><aside class='panel' id='hotelMapPanel'><h3>Find a stay</h3><p>Click a marker on the map to see the stay here. Markers are real OpenStreetMap accommodation records. Map © OpenStreetMap contributors · Leaflet.js</p></aside></div>"
  +"<div id='hotelGrid'></div>";
}
function renderHotelGrid(){
  var el=$("#hotelGrid"); if(!el) return;
  var list=hotelsFiltered();
  el.innerHTML="<p class='meta'>"+list.length+" stay(s) found</p>"+(list.length?"<div class='grid'>"+list.map(function(h){return hotelCard(h);}).join("")+"</div>":emptyState("No stays match","Try another state, type or search term.","<a class='btn btn-primary' href='#hotels'>Clear filters</a>"))+"<div id='hotelCompareBar'>"+renderCompareBar()+"</div>";
  if(window.MIBLMap&&MIBLMap.getMap()) MIBLMap.setHotels(list,{fit:false,onSelect:renderHotelMapPanel});
}
function vHotelDetail(id){
  var h=hotelById(id); if(!h) return emptyState("Stay not found","This accommodation record could not be found.","<a class='btn btn-primary' href='#hotels'>All Hotels & Stays</a>");
  var img=hotelImage(h); var saved=hotelSavedEntry(id)||{};
  var near=h.nearbyDestinations||[];
  var trips=store.trips||[];
  return "<a class='btn btn-ghost btn-sm' href='#hotels'>← All Hotels & Stays</a>"
  +"<div class='detail-hero' style='"+(img?"background-image:linear-gradient(180deg,rgba(16,46,40,.15),rgba(16,46,40,.75)),url(\'"+esc(img.imageUrl)+"\');background-size:cover;background-position:center;":"background:"+gradFor(h.name)+";")+"margin-top:14px'><span class='chip'>"+esc(h.category)+"</span><h1>"+esc(h.name)+"</h1><p>"+esc(h.city||"")+(h.city?" · ":"")+esc(h.state)+"</p></div>"
  +(img?"<p class='meta' style='margin-top:8px'>Photo: "+esc(img.attribution)+" · <a href='"+esc(img.sourceUrl)+"' target='_blank' rel='noopener'>Source</a></p>":"<p class='meta' style='margin-top:8px'>No verified hotel photograph available yet.</p>")
  +"<div class='card-actions' style='margin-top:12px'><button class='btn btn-primary' data-action='hotel-save' data-id='"+h.id+"'>"+(saved.savedAt?"Saved ★":"☆ Save to My Stays")+"</button>"
  +(h.websiteVerified?"<a class='btn btn-green' href='"+esc(h.website)+"' target='_blank' rel='noopener'>Visit Official Website ↗</a><a class='btn btn-ghost' href='"+esc(h.bookingUrl||h.website)+"' target='_blank' rel='noopener'>Check Booking Options ↗</a>":"<span class='badge badge-soft'>No verified website or booking link</span>")
  +(h.phone?"<a class='btn btn-ghost' href='tel:"+esc(h.phone)+"'>Contact Hotel</a>":"")
  +"<a class='btn btn-ghost' target='_blank' rel='noopener' href='https://www.google.com/maps/dir/?api=1&destination="+h.latitude+","+h.longitude+"'>View on Google Maps ↗</a></div>"
  +((h.website&&!h.websiteVerified)?"<p class='meta'>A website is listed in OpenStreetMap but could not be verified when checked ("+esc(h.website)+"). It is not offered as a booking link.</p>":"")
  +"<div class='two-col' style='margin-top:18px'><div>"
  +"<div class='panel'><h3>About This Stay</h3><p>"+esc(h.description)+"</p>"
  +"<div class='kv' style='margin-top:10px'>"+kv("Accommodation type",h.category)+kv("Star rating",h.stars?h.stars+" star":"Not verified")+kv("Address",h.address||"Not yet verified")+kv("Phone",h.phone||"Not listed")+kv("Guest rating","Not verified")+kv("Indicative price","Not verified")+kv("Availability","Not checked offline")+kv("Last verified",h.lastVerified)+"</div>"
  +"<p class='meta'>Source: <a href='"+esc(h.sourceUrl)+"' target='_blank' rel='noopener'>OpenStreetMap record ↗</a> · "+esc(h.verification||"")+"</p></div>"
  +"<div class='panel' style='margin-top:16px'><h3>Facilities</h3>"+((h.amenities||[]).length?"<div style='display:flex;flex-wrap:wrap;gap:6px'>"+h.amenities.map(function(a){return "<span class='chip'>"+esc(a)+"</span>";}).join("")+"</div><p class='meta'>From OpenStreetMap tags; services can change. Confirm with the hotel.</p>":"<p class='meta'>No facilities have been verified for this stay yet. Confirm directly with the hotel.</p>")+"</div>"
  +"<div class='panel' style='margin-top:16px'><h3>Where to Stay Nearby</h3><p class='meta'>Nearest tourist attractions by straight-line distance.</p>"+(near.length?near.map(function(n){return "<p style='margin:.3em 0'><a href='#destination/"+n.destinationId+"'>"+esc(n.name)+"</a> <span class='meta'>≈ "+n.km+" km · "+esc(n.state)+"</span></p>";}).join(""):"<p class='meta'>No attractions in the database near this stay.</p>")+"</div>"
  +"</div><aside>"
  +"<div class='panel'><h3>Map Location</h3><div id='hotelMiniMap' style='height:280px;border-radius:12px;overflow:hidden;border:1px solid var(--line)'></div><p class='meta'>Coordinates from OpenStreetMap. © OpenStreetMap contributors.</p></div>"
  +"<div class='panel' style='margin-top:16px'><h3>My Stay Notes</h3>"
  +"<label class='field' for='hsNotes'>Personal notes</label><textarea class='input' id='hsNotes' rows='3' data-hotel-note='"+h.id+"' placeholder='What did you like? Who with?'>"+esc(saved.notes||"")+"</textarea>"
  +"<label class='field' for='hsCheckIn' style='margin-top:8px'>Planned check-in</label><input class='input' id='hsCheckIn' type='date' value='"+esc(saved.checkIn||"")+"' data-hotel-checkin='"+h.id+"'>"
  +"<label class='field' for='hsCheckOut' style='margin-top:8px'>Planned check-out</label><input class='input' id='hsCheckOut' type='date' value='"+esc(saved.checkOut||"")+"' data-hotel-checkout='"+h.id+"'>"
  +"<label class='check-row' style='margin-top:8px'><input type='checkbox' data-hotel-shortlist='"+h.id+"'"+(saved.shortlisted?" checked":"")+"> Shortlisted</label>"
  +(trips.length?"<label class='field' for='hsTrip' style='margin-top:8px'>Attach to a travel plan</label><select class='select' id='hsTrip' data-hotel-trip='"+h.id+"'><option value=''>Not attached</option>"+trips.map(function(tr){return "<option value='"+esc(tr.id)+"'"+(saved.tripId===tr.id?" selected":"")+">"+esc(tr.name)+"</option>";}).join("")+"</select>":"<p class='meta'>No travel plans yet. <a href='#planner'>Create one</a> and you can attach this stay.</p>")
  +"</div></aside></div>";
}
function vHotelSaved(){
  var saved=Object.keys(store.hotelSaved||{}).map(function(id){ return {h:hotelById(id), s:store.hotelSaved[id]}; }).filter(function(x){return x.h;});
  var shortlisted=saved.filter(function(x){return x.s.shortlisted;}).length;
  var trips=store.trips||[];
  return "<p class='eyebrow'>My Saved Hotels</p><h1>My Stays Wishlist</h1><p class='lead'>Saved stays, notes, shortlists and planned dates. Everything is stored only in this browser.</p>"
  +"<div class='stats'>"+stat(saved.length,"Saved stays")+stat(shortlisted,"Shortlisted")+stat(saved.filter(function(x){return x.s.checkIn;}).length,"With planned dates")+"</div>"
  +(saved.length?"<div class='grid'>"+saved.map(function(x){
    var h=x.h, s=x.s;
    return "<article class='card'><div class='card-body'><h3><a href='#hotel/"+h.id+"' style='color:inherit;text-decoration:none'>"+esc(h.name)+"</a></h3><div class='meta'>"+esc(h.category)+" · "+esc(h.state)+"</div>"
    +"<label class='field' for='svn-"+esc(h.id)+"'>Notes</label><textarea class='input' id='svn-"+esc(h.id)+"' rows='2' data-hotel-note='"+h.id+"'>"+esc(s.notes||"")+"</textarea>"
    +"<div class='form-grid' style='margin-top:6px'><div><label class='field' for='svci-"+esc(h.id)+"'>Check-in</label><input class='input' id='svci-"+esc(h.id)+"' type='date' value='"+esc(s.checkIn||"")+"' data-hotel-checkin='"+h.id+"'></div><div><label class='field' for='svco-"+esc(h.id)+"'>Check-out</label><input class='input' id='svco-"+esc(h.id)+"' type='date' value='"+esc(s.checkOut||"")+"' data-hotel-checkout='"+h.id+"'></div></div>"
    +"<label class='check-row' style='margin-top:6px'><input type='checkbox' data-hotel-shortlist='"+h.id+"'"+(s.shortlisted?" checked":"")+"> Shortlisted</label>"
    +(trips.length?"<label class='field' for='svt-"+esc(h.id)+"'>Travel plan</label><select class='select' id='svt-"+esc(h.id)+"' data-hotel-trip='"+h.id+"'><option value=''>Not attached</option>"+trips.map(function(tr){return "<option value='"+esc(tr.id)+"'"+(s.tripId===tr.id?" selected":"")+">"+esc(tr.name)+"</option>";}).join("")+"</select>":"")
    +"<div class='card-actions'><button class='btn btn-ghost btn-sm' data-action='hotel-save' data-id='"+h.id+"'>Remove</button><a class='btn btn-green btn-sm' href='#hotel/"+h.id+"'>Open</a></div></div></article>";
  }).join("")+"</div>":emptyState("No saved stays yet","Open any hotel and tap ☆ Save to keep it here.","<a class='btn btn-primary' href='#hotels'>Browse Hotels & Stays</a>"));
}
function vHotelCompare(){
  var hs=(F.compareHotels||[]).map(hotelById).filter(Boolean);
  if(!hs.length) return emptyState("Nothing selected to compare","Tick “Compare” on up to three hotels and they will line up here.","<a class='btn btn-primary' href='#hotels'>Browse Hotels & Stays</a>");
  var rows=[
    ["Location",function(h){return (h.city?h.city+", ":"")+h.state+" ("+h.latitude+", "+h.longitude+")";}],
    ["Accommodation type",function(h){return h.category;}],
    ["Amenities",function(h){return (h.amenities||[]).join(", ")||"Not verified";}],
    ["Guest rating",function(){return "Not verified";}],
    ["Indicative price",function(){return "Not verified";}],
    ["Distance from attractions",function(h){var n=(h.nearbyDestinations||[])[0];return n?("≈ "+n.km+" km to "+n.name):"Not verified";}],
    ["Official booking link",function(h){return h.websiteVerified?h.website:"No verified link";}]
  ];
  return "<p class='eyebrow'>Hotel Comparison</p><h1>Compare Stays</h1><p class='lead'>Only verified fields are shown. Ratings and prices are not available from a reliable source, so they are marked as unverified rather than guessed.</p>"
  +"<div class='table-wrap'><table><thead><tr><th>Attribute</th>"+hs.map(function(h){return "<th>"+esc(h.name)+"</th>";}).join("")+"</tr></thead><tbody>"
  +rows.map(function(r){ return "<tr><th>"+esc(r[0])+"</th>"+hs.map(function(h){ var v=r[1](h); return "<td>"+((r[0]==="Official booking link"&&h.websiteVerified)?"<a href='"+esc(v)+"' target='_blank' rel='noopener'>Visit website ↗</a>":esc(v))+"</td>";}).join("")+"</tr>"; }).join("")
  +"</tbody></table></div><div class='card-actions'><button class='btn btn-ghost btn-sm' data-action='hotel-compare-clear'>Clear selection</button><a class='btn btn-ghost btn-sm' href='#hotels'>Back to stays</a></div>";
}

/* ---------- Exploration challenges ---------- */
function challengeDefs(){
  var s=stats(), ex=exploredSets();
  var unescoTotal=(DATA.unesco||[]).length;
  var festAvail=(DATA.festivals||[]).length;
  var wfAvail=(DATA.destinations||[]).filter(function(d){return d.category==="Waterfall";}).length;
  var npAvail=(DATA.wildlife||[]).filter(function(w){return w.type==="National Park";}).length;
  var craftAvail=(DATA.crafts||[]).length;
  var wfDone=(DATA.destinations||[]).filter(function(d){return d.category==="Waterfall"&&isVisitedDest(d.id);}).length;
  var npDone=(DATA.wildlife||[]).filter(function(w){return w.type==="National Park"&&store.wildDone[w.id];}).length;
  return [
    {id:"ch-states",name:"All 28 States",desc:"Explore every Indian state.",done:s.statesEx,target:28,available:28,unit:"states",icon:"◈"},
    {id:"ch-uts",name:"All 8 Union Territories",desc:"Explore every Union Territory.",done:s.utsEx,target:8,available:8,unit:"UTs",icon:"◇"},
    {id:"ch-food",name:"100 Regional Foods",desc:"Taste 100 Indian dishes.",done:s.foods,target:100,available:(DATA.foods||[]).length,unit:"foods",icon:"✦"},
    {id:"ch-unesco",name:"UNESCO Heritage Sites",desc:"Visit every inscribed site on the list.",done:s.unesco,target:unescoTotal,available:unescoTotal,unit:"sites",icon:"♛"},
    {id:"ch-fest",name:"25 Festivals",desc:"Experience 25 festivals.",done:s.fest,target:25,available:festAvail,unit:"festivals",icon:"☼"},
    {id:"ch-wf",name:"50 Waterfalls",desc:"Visit 50 waterfalls.",done:wfDone,target:50,available:wfAvail,unit:"waterfalls",icon:"❧"},
    {id:"ch-np",name:"25 National Parks",desc:"Explore 25 national parks.",done:npDone,target:25,available:npAvail,unit:"parks",icon:"◉"},
    {id:"ch-craft",name:"50 Traditional Arts & Crafts",desc:"Discover 50 crafts.",done:s.crafts,target:50,available:craftAvail,unit:"crafts",icon:"✂"}
  ];
}
function challengeGoal(c){ return Math.min(c.target, c.available || c.target); }
function challengeCard(c){
  var goal=challengeGoal(c); var pct=goal?Math.min(100,Math.round(c.done/goal*100)):0; var done=c.done>=goal && goal>0;
  return "<article class='card'><div class='card-body'><div style='display:flex;justify-content:space-between;align-items:center'><span class='medal' style='width:42px;height:42px;font-size:18px'>"+c.icon+"</span>"+(done?"<span class='badge badge-ok'>Achieved ✓</span>":"<span class='badge badge-soft'>"+esc(c.unit)+"</span>")+"</div><h3>"+esc(c.name)+"</h3><p class='meta' style='margin:0'>"+esc(c.desc)+"</p><div class='progress'><i style='width:"+pct+"%'></i></div><div class='meta'>"+c.done+" / "+goal+" · "+pct+"%"+(c.available<c.target?" · target "+c.target+" (only "+c.available+" verified records available offline)":"")+"</div></div></article>";
}
function customChallengeCard(c){
  var pct=c.target?Math.min(100,Math.round(c.count/c.target*100)):0; var done=c.count>=c.target;
  return "<article class='card'><div class='card-body'><div style='display:flex;justify-content:space-between'><span class='chip'>Custom</span>"+(done?"<span class='badge badge-ok'>Achieved ✓</span>":"")+"</div><h3>"+esc(c.name)+"</h3><div class='progress'><i style='width:"+pct+"%'></i></div><div class='meta'>"+c.count+" / "+c.target+" · "+pct+"%</div><div class='card-actions'><button class='btn btn-ghost btn-sm' data-action='custom-challenge-inc' data-id='"+esc(c.id)+"'>+1</button><button class='btn btn-ghost btn-sm' data-action='custom-challenge-dec' data-id='"+esc(c.id)+"'>−1</button><button class='btn btn-ghost btn-sm' data-action='custom-challenge-delete' data-id='"+esc(c.id)+"'>Delete</button></div></div></article>";
}
function vChallenges(){
  var list=challengeDefs();
  var custom=store.customChallenges||[];
  var completed=list.filter(function(c){ var g=challengeGoal(c); return g>0&&c.done>=g; }).length;
  return "<p class='eyebrow'>India Exploration Challenges</p><h1>How Far Will You Go?</h1><p class='lead'>Every challenge below is calculated live from what you have saved, visited and completed in this browser. Targets adapt honestly when the offline database holds fewer verified records than the challenge asks for.</p>"
  +"<div class='stats'>"+stat(completed+" / "+list.length,"Built-in challenges achieved")+stat(custom.length,"Custom challenges")+stat((store.customChallenges||[]).filter(function(c){return c.count>=c.target;}).length,"Custom achieved")+"</div>"
  +"<div class='grid'>"+list.map(challengeCard).join("")+"</div>"
  +"<section class='section'>"+sectionHead("Your Own Goals","Custom Challenges")
  +"<form id='customChallengeForm' class='filters no-print'><input class='input grow' id='ccName' required placeholder='e.g. Visit 5 hill stations' aria-label='Challenge name'><input class='input' id='ccTarget' type='number' min='1' value='5' style='width:110px' aria-label='Challenge target'><button class='btn btn-primary btn-sm' type='submit'>Create Challenge</button></form>"
  +(custom.length?"<div class='grid'>"+custom.map(customChallengeCard).join("")+"</div>":"<p class='meta'>No custom challenges yet. Name a goal above and tick it up as you go.</p>")
  +"</section>";
}

/* ---------- Explore India hub ---------- */
function regionGroupOf(s){
  var r=((s.region||"")+"").toLowerCase();
  if(r.indexOf("north-east")>=0) return "Northeast India";
  if(r.indexOf("north")>=0) return "North India";
  if(r.indexOf("south")>=0||r.indexOf("island")>=0) return "South India";
  if(r.indexOf("east")>=0) return "East India";
  if(r.indexOf("west")>=0) return "West India";
  if(r.indexOf("central")>=0) return "Central India";
  return "North India";
}
function vExplore(){
  var order=["North India","South India","East India","West India","Central India","Northeast India"];
  var grouped={}; order.forEach(function(r){ grouped[r]=[]; });
  (DATA.states||[]).forEach(function(s){ grouped[regionGroupOf(s)].push(s); });
  var interests=[
    {t:"Mountains & Hill Stations",h:"#destinations",cat:"Hill Station"},
    {t:"Beaches & Islands",h:"#destinations",cat:"Beach"},
    {t:"Waterfalls",h:"#destinations",cat:"Waterfall"},
    {t:"Wildlife & Nature",h:"#wildlife"},
    {t:"Heritage & UNESCO",h:"#unesco"},
    {t:"Food",h:"#food"},
    {t:"Culture",h:"#culture"},
    {t:"Festivals",h:"#festivals"},
    {t:"Arts & Crafts",h:"#crafts"}
  ];
  return "<p class='eyebrow'>Explore India</p><h1>One Country, Endless Journeys</h1><p class='lead'>Find your way in by region or by what you love. Every link leads to verified records in your own offline India library.</p>"
  +"<div class='stats'>"+stat((DATA.states||[]).length,"States & UTs")+stat((DATA.destinations||[]).length,"Destinations")+stat((DATA.foods||[]).length,"Foods")+stat((DATA.culture||[]).length,"Cultural traditions")+stat((DATA.wildlife||[]).length,"Wildlife areas")+"</div>"
  +"<div class='grid'>"+order.map(function(r){
    var list=grouped[r]||[];
    return "<article class='card'><div class='card-art' style='background:"+gradFor(r)+"'><span class='chip catpos'>"+esc(r)+"</span><span class='mono'>"+esc(initials(r.replace(' India','')))+"</span></div><div class='card-body'><h3>"+esc(r)+"</h3><div class='meta'>"+list.length+" state(s) / UT(s)</div><div style='display:flex;flex-wrap:wrap;gap:6px'>"+list.map(function(s){return "<a class='chip' style='text-decoration:none' href='#state/"+s.id+"'>"+esc(s.name)+"</a>";}).join("")+"</div></div></article>";
  }).join("")+"</div>"
  +"<section class='section'>"+sectionHead("By interest","What Do You Love?")+"<div class='grid'>"+interests.map(function(x){ return "<a class='card' style='text-decoration:none' href='"+x.h+"'"+(x.cat?" data-action-link-dest-cat='"+esc(x.cat)+"'":"")+"><div class='card-body'><h3>"+esc(x.t)+"</h3><div class='meta'>Browse →</div></div></a>"; }).join("")+"</div></section>";
}

/* ---------- Arts & Crafts ---------- */
function vCrafts(){
  var sts=unique((DATA.crafts||[]).map(function(c){return c.state;})).sort();
  return "<p class='eyebrow'>Arts & Crafts of India</p><h1>Made by Hand, Carried for Generations</h1>"
  +"<p class='lead'>Paintings, silks, embroidery and metalwork from across India. GI (Geographical Indication) status is only claimed where it is registered in this dataset; everything else is labelled honestly as unverified rather than guessed.</p>"
  +"<div class='filters'><input class='input grow' id='craftQ' type='search' placeholder='Search crafts…' value='"+esc(F.craftQ)+"' aria-label='Search crafts'>"
  +"<select class='select' id='craftState' aria-label='Filter crafts by state'><option>All</option>"+sts.map(function(x){return "<option"+(F.craftState===x?" selected":"")+">"+esc(x)+"</option>";}).join("")+"</select></div><div id='craftGrid'></div>";
}
function renderCrafts(){
  var el=$("#craftGrid"); if(!el) return; var q=(F.craftQ||"").toLowerCase();
  var list=(DATA.crafts||[]).filter(function(c){ if(F.craftState!=="All"&&c.state!==F.craftState) return false; if(q&&(c.name+" "+c.state+" "+c.description).toLowerCase().indexOf(q)<0) return false; return true; });
  el.innerHTML=list.length?"<div class='grid'>"+list.map(function(c){
    var inB=!!bucketEntry("craft",c.id), done=!!store.craftDone[c.id];
    return genericCard(c,c.name,"Craft",[c.state,"GI status: "+(c.gi?"GI-tagged":"Not verified in this dataset")],c.description,
      "<button class='btn btn-primary btn-sm' data-action='add-bucket' data-type='craft' data-id='"+c.id+"'>"+(inB?"In Bucket List ★":"★ Save Craft")+"</button>"
      +"<button class='btn btn-ghost btn-sm' data-action='toggle-craft' data-id='"+c.id+"'>"+(done?"Discovered ✓ (undo)":"Mark Discovered")+"</button>"
      +(c.sourceUrl?"<a class='btn btn-ghost btn-sm' href='"+esc(c.sourceUrl)+"' target='_blank' rel='noopener'>Source</a>":""));
  }).join("")+"</div>":emptyState("No crafts match","Try another state or search term.","<a class='btn btn-primary' href='#crafts'>Clear filters</a>");
}

/* ---------- Wildlife ---------- */
function natureCatOfWild(w){
  if(w.type==="National Park") return "National Parks";
  if(w.type==="Tiger Reserve") return "Tiger Reserves";
  if(w.type==="Wildlife Sanctuary") return /bird|migrat|waterbird|wetland/i.test((w.ecosystem||"")+" "+(w.notableWildlife||"")) ? "Bird Sanctuaries" : "Forests";
  return "Forests";
}
function natureCatOfDest(d){
  switch(d.category){ case "Beach": return "Beaches"; case "Waterfall": return "Waterfalls"; case "Hill Station": case "Scenic Viewpoint": return "Mountains"; case "Lake": return "Lakes"; case "Island": return "Islands"; case "Nature": return "Forests"; default: return ""; }
}
function natureItems(){
  var out=[];
  (DATA.wildlife||[]).forEach(function(w){ out.push({kind:"w",item:w,cat:natureCatOfWild(w)}); });
  (DATA.destinations||[]).forEach(function(d){ var c=natureCatOfDest(d); if(c) out.push({kind:"d",item:d,cat:c}); });
  return out;
}
function vWildlife(){
  var sts=unique((DATA.wildlife||[]).map(function(w){return w.state;}).concat((DATA.destinations||[]).map(function(d){return d.state;}))).sort();
  var cats=["National Parks","Tiger Reserves","Bird Sanctuaries","Beaches","Waterfalls","Mountains","Lakes","Islands","Forests"];
  return "<p class='eyebrow'>Indian Nature Explorer</p><h1>Where India Roars, Swims and Migrates</h1><p class='lead'>National parks, tiger reserves, bird sanctuaries, beaches, waterfalls, mountains, lakes, islands and forests. Always check the official forest department for permits, seasonal closures and safari rules before travelling.</p>"
  +"<div class='filters'><input class='input grow' id='wildQ' type='search' placeholder='Search nature places…' value='"+esc(F.wildQ)+"' aria-label='Search nature places'>"
  +"<select class='select' id='wildState' aria-label='Filter nature places by state'><option>All</option>"+sts.map(function(x){return "<option"+(F.wildState===x?" selected":"")+">"+esc(x)+"</option>";}).join("")+"</select>"
  +"<select class='select' id='natureCat' aria-label='Filter nature places by habitat type'><option>All</option>"+cats.map(function(x){return "<option"+(F.natureCat===x?" selected":"")+">"+esc(x)+"</option>";}).join("")+"</select></div><div id='wildGrid'></div>";
}
function wildlifeCard(w){
  var inB=!!bucketEntry("wildlife",w.id), done=!!store.wildDone[w.id];
  return genericCard(w,w.name,"Wildlife",[w.state,w.type+" · "+w.ecosystem,"Notable wildlife: "+(w.notableWildlife||"verify officially")],w.description,
    "<button class='btn btn-primary btn-sm' data-action='add-bucket' data-type='wildlife' data-id='"+w.id+"'>"+(inB?"In Bucket List ★":"★ Save")+"</button>"
    +"<button class='btn btn-ghost btn-sm' data-action='toggle-wild' data-id='"+w.id+"'>"+(done?"Explored ✓ (undo)":"Mark Explored")+"</button>"
    +(w.sourceUrl?"<a class='btn btn-ghost btn-sm' href='"+esc(w.sourceUrl)+"' target='_blank' rel='noopener'>Official info</a>":""));
}
function renderWildlife(){
  var el=$("#wildGrid"); if(!el) return; var q=(F.wildQ||"").toLowerCase();
  var list=natureItems().filter(function(x){
    if(F.wildState!=="All"&&x.item.state!==F.wildState) return false;
    if(F.natureCat!=="All"&&x.cat!==F.natureCat) return false;
    if(q&&(x.item.name+" "+x.item.state+" "+(x.item.ecosystem||"")+" "+(x.item.notableWildlife||"")+" "+(x.item.category||"")).toLowerCase().indexOf(q)<0) return false;
    return true;
  });
  var counts={}; list.forEach(function(x){counts[x.cat]=(counts[x.cat]||0)+1;});
  el.innerHTML=list.length?"<p class='meta'>"+list.length+" place(s) · "+Object.keys(counts).map(function(k){return k+": "+counts[k];}).join(" · ")+"</p><div class='grid'>"+list.map(function(x){ return x.kind==="w"?wildlifeCard(x.item):destCard(x.item,"<div class='meta'>Habitat: "+esc(x.cat)+"</div>"); }).join("")+"</div>"
  :emptyState("No nature places match","Try another state, habitat or search term.","<a class='btn btn-primary' href='#wildlife'>Clear filters</a>");
}

/* ---------- Passport ---------- */
function vPassport(){
  var all=(DATA.states||[]).slice().sort(function(a,b){ return ((a.type==="Union Territory")-(b.type==="Union Territory")) || a.name.localeCompare(b.name); });
  var ex=exploredSets(); var done=ex.states.size+ex.uts.size; var pct=Math.round(done/36*100);
  var remaining=36-done;
  return "<p class='eyebrow'>Digital Passport</p><h1>Your India Passport</h1><p class='lead'>Collect a stamp for every state and Union Territory you explore. A stamp is earned when you mark any destination there as visited.</p>"
  +"<div class='panel' style='background:"+gradFor('India Passport')+";color:#F8F5EF;border-radius:22px'><p class='eyebrow' style='color:var(--gold)'>Challenge</p><h2 style='color:#F8F5EF;margin:.1em 0'>Explore All 28 States + 8 Union Territories</h2>"
  +"<div class='progress' style='margin:14px 0 8px;background:rgba(255,255,255,.2)'><i style='width:"+pct+"%'></i></div><p style='margin:0'>"+done+" / 36 regions · "+pct+"% complete · "+remaining+" remaining</p></div>"
  +"<div class='stats'>"+stat(ex.states.size+" / 28","States stamped")+stat(ex.uts.size+" / 8","UTs stamped")+stat(done,"Total stamps")+stat(pct+"%","Overall exploration")+"</div>"
  +"<section class='section'>"+sectionHead("Stamp Collection","All 36 Regions")+"<div class='stamp-grid'>"+all.map(function(s){
    var isUT=s.type==="Union Territory"; var earned=isUT?ex.uts.has(s.name):ex.states.has(s.name);
    return "<div class='stamp"+(earned?" earned":"")+"'><div class='stamp-head'><span class='stamp-seal'>"+(earned?"✓":"○")+"</span><span class='stamp-type'>"+esc(isUT?"UT":"STATE")+"</span></div><b>"+esc(s.name)+"</b><span class='meta'>"+esc(s.capital.split("(")[0])+"</span><span class='stamp-state'>"+(earned?"EXPLORED":isUT?"Union Territory":"Not yet explored")+"</span></div>";
  }).join("")+"</div></section>"
  +"<div class='card-actions'><button class='btn btn-primary btn-sm' data-action='passport-download'>Download Passport Report</button><a class='btn btn-ghost btn-sm' href='#progress'>Progress Dashboard</a></div><p class='meta'>Stamps are stored only in this browser. Export a backup from Settings &amp; Data to keep them.</p>";
}

/* ---------- Photo gallery ---------- */
var GALLERY_CATS=["Landscapes","Monuments","Temples","Forts","Beaches","Mountains","Wildlife","Food","Festivals","Culture","Handicrafts"];
function galleryCatOf(d){
  if(!d) return "Landscapes";
  var c=d.category||"";
  if(c==="Pilgrimage"||c==="Ancient Temple") return "Temples";
  if(c==="Forts & Palaces") return "Forts";
  if(c==="Beach"||c==="Island") return "Beaches";
  if(c==="Hill Station"||c==="Scenic Viewpoint") return "Mountains";
  if(c==="Wildlife") return "Wildlife";
  if(c==="Museum"||c==="Heritage Village"||c==="UNESCO Heritage"||c==="Historical") return "Monuments";
  return "Landscapes";
}
function galleryItems(){
  return (DATA.images||[]).filter(function(im){ return im.permissionVerified && im.imageUrl; }).map(function(im){
    var d=destById(im.destinationId);
    return Object.assign({},im,{gcat:galleryCatOf(d)});
  });
}
function vGallery(){
  var items=galleryItems();
  var counts={}; items.forEach(function(i){counts[i.gcat]=(counts[i.gcat]||0)+1;});
  var list=F.galleryCat==="All"?items:items.filter(function(i){return i.gcat===F.galleryCat;});
  return "<p class='eyebrow'>Photo Gallery</p><h1>India in Frame</h1><p class='lead'>Only openly licensed or permitted photographs are shown, each with photographer, licence and source. Categories without verified photos stay honestly empty.</p>"
  +"<div class='filters'>"+["All"].concat(GALLERY_CATS).map(function(c){ return "<button class='btn "+(F.galleryCat===c?"btn-green":"btn-ghost")+" btn-sm' data-action='gallery-cat' data-id='"+esc(c)+"'>"+esc(c)+" ("+(c==="All"?items.length:(counts[c]||0))+")</button>"; }).join("")+"</div>"
  +(list.length?"<div class='grid'>"+list.map(function(im){
      return "<figure class='card' style='margin:0'><img loading='lazy' src='"+esc(im.thumbnailUrl||im.imageUrl)+"' alt='"+esc(im.altText||im.destination)+"' style='width:100%;height:190px;object-fit:cover' onerror=\"this.style.display='none'\"><figcaption class='card-body'><h3>"+esc(im.destination)+"</h3><div class='meta'>"+esc(im.state)+" · "+esc(im.license)+"</div><p class='meta' style='margin:0'>"+esc(im.attribution)+"</p><a class='meta' href='"+esc(im.sourceUrl)+"' target='_blank' rel='noopener'>Source</a></figcaption></figure>";
    }).join("")+"</div>":emptyState("No verified photos in this category yet","We never fill a gallery with unrelated or unlicensed images. Check Photo Credits for what is pending.","<a class='btn btn-primary' href='#credits'>Photo Credits</a>"));
}

/* ---------- Surprise me ---------- */
function surprisePool(){
  var ds=DATA.destinations||[];
  return [
    {kind:"Destination",items:ds,route:function(x){return "#destination/"+x.id;}},
    {kind:"Dish",items:DATA.foods||[],route:function(){return "#food";}},
    {kind:"Festival",items:DATA.festivals||[],route:function(){return "#festivals";}},
    {kind:"Cultural tradition",items:(DATA.culture||[]).filter(function(c){return c.type!=="Festival";}),route:function(){return "#culture";}},
    {kind:"Historical monument",items:ds.filter(function(d){return /UNESCO Heritage|Historical|Forts & Palaces|Ancient Temple/.test(d.category);}),route:function(x){return "#destination/"+x.id;}},
    {kind:"Nature destination",items:ds.filter(function(d){return /Nature|Lake|Waterfall|Hill Station|Wildlife|Beach|Island/.test(d.category);}),route:function(x){return "#destination/"+x.id;}},
    {kind:"Hidden gem",items:ds.filter(function(d){return d.hiddenGem;}),route:function(x){return "#destination/"+x.id;}}
  ];
}
function vSurprise(){
  var pools=surprisePool().filter(function(p){return p.items.length;});
  var pool=pools[Math.floor(Math.random()*pools.length)];
  var item=pool.items[Math.floor(Math.random()*pool.items.length)];
  var route=pool.route(item), isDest=route.indexOf("#destination/")===0;
  var img=isDest?primaryImgForDest(item.id):null;
  var desc=item.description||"";
  var where=isDest?item.state+" · "+(item.district||""):(item.state||"Pan-India");
  return "<p class='eyebrow'>Surprise Me</p><h1>Spin the Globe: India</h1><p class='lead'>A random discovery from your offline India library. Every spin is a real record, never invented.</p>"
  +"<article class='card' style='max-width:760px'>"+(img? "<img src='"+esc(img.imageUrl)+"' alt='"+esc(img.altText||item.name)+"' style='width:100%;height:280px;object-fit:cover'>" : "<div class='card-art' style='background:"+gradFor(item.name)+";min-height:200px'><span class='mono' style='font-size:44px'>"+esc(initials(item.name))+"</span></div>")
  +"<div class='card-body'><span class='chip'>"+esc(pool.kind)+"</span><h2 style='margin:.2em 0'>"+esc(item.name)+"</h2><div class='meta'>"+esc(where)+"</div><p style='color:var(--muted)'>"+esc(desc)+"</p>"
  +"<div class='card-actions'><a class='btn btn-green btn-sm' href='"+route+"'>Open</a>"
  +(isDest?"<button class='btn btn-primary btn-sm' data-action='add-bucket' data-type='destination' data-id='"+item.id+"'>★ Add to Bucket List</button>":"")
  +"<button class='btn btn-ghost btn-sm' data-action='surprise-again'>↻ Surprise Me Again</button></div></div></article>";
}

/* ---------- Compare destinations ---------- */
function landscapeOf(d){
  var c=d.category||"";
  if(/Hill Station|Adventure|Scenic/.test(c)) return "Mountains & highlands";
  if(/Beach|Island/.test(c)) return "Coast & islands";
  if(/Lake|Waterfall|Nature|Wildlife/.test(c)) return "Rivers, lakes & forests";
  if(/UNESCO|Historical|Forts|Temple|Pilgrimage|Museum|Heritage/.test(c)) return "Heritage & monuments";
  return "Mixed";
}
function vCompare(){
  var ds=(DATA.destinations||[]).slice().sort(function(a,b){return a.name.localeCompare(b.name);});
  if(!F.compareA) F.compareA=ds[0]?ds[0].id:"";
  if(!F.compareB) F.compareB=ds[1]?ds[1].id:ds[0]?ds[0].id:"";
  return "<p class='eyebrow'>Destination Comparison</p><h1>Which One Is for You?</h1><p class='lead'>Compare two destinations on state, category, landscape, historical importance, best season, attractions, nearby places and suggested visit duration.</p>"
  +"<div class='filters'><select class='select' id='compareA' aria-label='First destination'>"+ds.map(function(d){return "<option value='"+esc(d.id)+"'"+(d.id===F.compareA?" selected":"")+">"+esc(d.name)+" ("+esc(d.state)+")</option>";}).join("")+"</select>"
  +"<select class='select' id='compareB' aria-label='Second destination'>"+ds.map(function(d){return "<option value='"+esc(d.id)+"'"+(d.id===F.compareB?" selected":"")+">"+esc(d.name)+" ("+esc(d.state)+")</option>";}).join("")+"</select></div><div id='compareTable'></div>";
}
function renderCompare(){
  var el=$("#compareTable"); if(!el) return;
  var a=destById(F.compareA), b=destById(F.compareB);
  if(!a||!b){ el.innerHTML=emptyState("Pick two destinations","Choose one in each dropdown.",""); return; }
  var rows=[
    ["State",a.state,b.state],
    ["Coordinates",a.latitude+", "+a.longitude,b.latitude+", "+b.longitude],
    ["Category",a.category,b.category],
    ["Landscape",landscapeOf(a),landscapeOf(b)],
    ["Historical importance",a.unesco?"UNESCO World Heritage":(a.whyFamous||"See description"),b.unesco?"UNESCO World Heritage":(b.whyFamous||"See description")],
    ["Best season",a.bestSeason||"Verify with tourism department",b.bestSeason||"Verify with tourism department"],
    ["Suggested visit duration",a.duration||"Not verified",b.duration||"Not verified"],
    ["Main attractions",(a.mainAttractions&&a.mainAttractions.length?a.mainAttractions.join(", "):a.description),(b.mainAttractions&&b.mainAttractions.length?b.mainAttractions.join(", "):b.description)],
    ["Nearby destinations",(a.nearby&&a.nearby.length?a.nearby.join(", "):"Not yet verified"),(b.nearby&&b.nearby.length?b.nearby.join(", "):"Not yet verified")]
  ];
  el.innerHTML="<div class='table-wrap'><table><thead><tr><th>Attribute</th><th>"+esc(a.name)+"</th><th>"+esc(b.name)+"</th></tr></thead><tbody>"+rows.map(function(r){return "<tr><th>"+esc(r[0])+"</th><td>"+esc(r[1])+"</td><td>"+esc(r[2])+"</td></tr>";}).join("")+"</tbody></table></div>";
}

/* Universal Search */
function searchAll(q,stateF,kindF,statusF){
  q=(q||"").toLowerCase().trim();
  var out={states:[],dests:[],foods:[],culture:[],festivals:[],unesco:[],railways:[],crafts:[],wildlife:[]};
  if(!q) return out;
  function hit(text){ return text.toLowerCase().includes(q); }
  if(kindF==="all"||kindF==="states") out.states=(DATA.states||[]).filter(function(s){return hit(s.name+" "+s.capital)&&(!stateF||stateF==="All"||s.name===stateF);});
  if(kindF==="all"||kindF==="crafts") out.crafts=(DATA.crafts||[]).filter(function(c){return hit(c.name+" "+c.state+" "+c.description);});
  if(kindF==="all"||kindF==="wildlife") out.wildlife=(DATA.wildlife||[]).filter(function(w){return hit(w.name+" "+w.state+" "+w.ecosystem+" "+w.notableWildlife);});
  if(kindF==="all"||kindF==="destinations") out.dests=(DATA.destinations||[]).filter(function(d){ if(stateF&&stateF!=="All"&&d.state!==stateF) return false; if(statusF==="visited"&&!isVisitedDest(d.id)) return false; if(statusF==="bucket"&&!bucketEntry("destination",d.id)) return false; return hit(d.name+" "+d.state+" "+d.district+" "+d.category);});
  if(kindF==="all"||kindF==="foods") out.foods=(DATA.foods||[]).filter(function(f){return hit(f.name+" "+f.state+" "+f.category)&&(!stateF||stateF==="All"||f.state===stateF);});
  if(kindF==="all"||kindF==="culture") out.culture=(DATA.culture||[]).filter(function(c){return hit(c.name+" "+c.state)&&(!stateF||stateF==="All"||c.state===stateF);});
  if(kindF==="all"||kindF==="festivals") out.festivals=(DATA.festivals||[]).filter(function(f){return hit(f.name+" "+f.state)&&(!stateF||stateF==="All"||f.state===stateF);});
  if(kindF==="all"||kindF==="unesco") out.unesco=(DATA.unesco||[]).filter(function(u){return hit(u.name+" "+u.state)&&(!stateF||stateF==="All"||u.state===stateF);});
  if(kindF==="all"||kindF==="railways") out.railways=(DATA.railways||[]).filter(function(r){return hit(r.name+" "+r.route);});
  return out;
}
function vSearch(q){
  var sts=unique((DATA.states||[]).map(function(s){return s.name;})).sort();
  return "<p class='eyebrow'>Universal Search</p><h1>Search All of India</h1>"
  +"<form id='searchForm' class='filters'><input class='input grow' id='searchQinput' type='search' placeholder='Try “Taj”, “Onam”, “Biriyani”, “Kaziranga”…' value='"+esc(q||"")+"' aria-label='Universal search'>"
  +"<select class='select' id='searchState' aria-label='Filter search by state'><option>All</option>"+sts.map(function(x){return "<option"+(F.searchState===x?" selected":"")+">"+esc(x)+"</option>";}).join("")+"</select>"
  +"<select class='select' id='searchKind' aria-label='Filter search by type'><option value='all'>All types</option><option value='states'>States</option><option value='destinations'>Destinations</option><option value='foods'>Foods</option><option value='culture'>Culture</option><option value='festivals'>Festivals</option><option value='unesco'>UNESCO</option><option value='railways'>Railways</option></select>"
  +"<select class='select' id='searchStatus' aria-label='Filter search by status'><option value='all'>Any status</option><option value='visited'>Visited only</option><option value='bucket'>Bucket list only</option></select>"
  +"<button class='btn btn-primary btn-sm' type='submit'>Search</button><button class='btn btn-ghost btn-sm' type='button' data-action='search-clear'>Clear</button></form>"
  +"<div id='searchResults'></div>";
}
function fmtBytes(n){ n=Number(n||0); if(n<1024) return n+" B"; if(n<1048576) return (n/1024).toFixed(1)+" KB"; return (n/1048576).toFixed(1)+" MB"; }
function recordSearch(q){ q=(q||"").trim(); if(!q) return; store.recentSearches=(store.recentSearches||[]).filter(function(x){return x.toLowerCase()!==q.toLowerCase();}); store.recentSearches.unshift(q); store.recentSearches=store.recentSearches.slice(0,6); persist(); }
function renderSearchResults(q){
  var el=$("#searchResults"); if(!el) return;
  q=q||$("#searchQinput")&&$("#searchQinput").value||"";
  if(!q.trim()){
    var recent=(store.recentSearches||[]);
    var sugg=["Taj Mahal","Onam","Biryani","Munnar","Kaziranga","Darjeeling","Warli","Hampi"];
    el.innerHTML=emptyState("Start with a place, taste or festival","Search across "+(DATA.states||[]).length+" regions, "+(DATA.destinations||[]).length+" destinations, "+(DATA.foods||[]).length+" foods, culture, festivals, crafts, wildlife, UNESCO sites and railways.",
      (recent.length?"<p class='meta'><b>Recent searches</b></p><div class='tabs' style='justify-content:center'>"+recent.map(function(x){return "<button class='btn btn-ghost btn-sm' data-action='search-suggestion' data-q='"+esc(x)+"'>↺ "+esc(x)+"</button>";}).join("")+"</div>":"")
      +"<p class='meta'><b>Suggestions</b></p><div class='tabs' style='justify-content:center'>"+sugg.map(function(x){return "<button class='btn btn-ghost btn-sm' data-action='search-suggestion' data-q='"+esc(x)+"'>"+esc(x)+"</button>";}).join("")+"</div>");
    return;
  }
  var r=searchAll(q,F.searchState,$("#searchKind")?$("#searchKind").value:"all",$("#searchStatus")?$("#searchStatus").value:"all");
  var total=r.states.length+r.dests.length+r.foods.length+r.culture.length+r.festivals.length+r.unesco.length+r.railways.length+r.crafts.length+r.wildlife.length;
  if(!total){ el.innerHTML=emptyState("No matches for “"+q+"”","Try another spelling, or clear the state/status filters — India is big, the right word is out there."); return; }
  var html="<p class='meta'>"+total+" result(s) for “"+esc(q)+"”</p>";
  if(r.states.length) html+=sectionHead("Regions","States & UTs")+"<div class='grid'>"+r.states.map(stateCard).join("")+"</div>";
  if(r.dests.length) html+=sectionHead("Places","Destinations")+"<div class='grid'>"+r.dests.map(destCard).join("")+"</div>";
  if(r.foods.length) html+=sectionHead("Taste","Foods")+"<div class='grid'>"+r.foods.map(foodCard).join("")+"</div>";
  if(r.culture.length) html+=sectionHead("Live","Culture")+"<div class='grid'>"+r.culture.map(cultureCard).join("")+"</div>";
  if(r.festivals.length) html+=sectionHead("Celebrate","Festivals")+"<div class='grid'>"+r.festivals.map(function(f){return genericCard(f,f.name,"Festival",[f.state,f.month],f.description,"<a class='btn btn-green btn-sm' href='#festivals'>Festival Calendar</a>");}).join("")+"</div>";
  if(r.unesco.length) html+=sectionHead("Heritage","UNESCO Sites")+"<div class='grid'>"+r.unesco.map(unescoCard).join("")+"</div>";
  if(r.crafts.length) html+=sectionHead("Made by hand","Arts & Crafts")+"<div class='grid'>"+r.crafts.map(function(c){return genericCard(c,c.name,"Craft",[c.state],c.description,"<a class='btn btn-green btn-sm' href='#crafts'>Arts & Crafts</a>");}).join("")+"</div>";
  if(r.wildlife.length) html+=sectionHead("Nature","Wildlife & Nature")+"<div class='grid'>"+r.wildlife.map(wildlifeCard).join("")+"</div>";
  if(r.railways.length) html+=sectionHead("Journeys","Railway Journeys")+"<div class='grid'>"+r.railways.map(function(x){return genericCard(x,x.name,"Railway",[x.route],x.highlights,"<a class='btn btn-green btn-sm' href='#railways'>Railway Journeys</a>");}).join("")+"</div>";
  el.innerHTML=html;
}

/* Photography Credits */
function vCredits(){
  var imgs=(DATA.images||[]);
  var verified=imgs.filter(function(i){return i.permissionVerified && i.imageUrl;});
  var pending=imgs.filter(function(i){return !i.permissionVerified;});
  var byState={};
  verified.forEach(function(im){ (byState[im.state]=byState[im.state]||[]).push(im); });
  var states=Object.keys(byState).sort();
  return "<p class='eyebrow'>Image Attribution &amp; Sources</p><h1>Photography Credits</h1>"
  +"<p class='lead'>Every photograph shown in this app includes source, license and attribution. We prioritise official/government tourism sources and openly licensed images. Images without verified reuse permission are <b>not published</b> — they appear as pending placeholders with source references.</p>"
  +"<div class='stats'>"+stat(imgs.length,"Image records")+stat(verified.length,"Verified & displayed")+stat(pending.length,"Pending permission")+stat(states.length,"States/UTs with verified photos")+"</div>"
  +"<div class='panel'><h3>Source policy</h3><ul>"
  +"<li>Primary reference: <a href='https://www.incredibleindia.gov.in/en/travel/repository' target='_blank' rel='noopener'>Incredible India Media Repository</a> (Ministry of Tourism, Government of India).</li>"
  +"<li>Also referenced: <a href='https://www.tourism.gov.in/' target='_blank' rel='noopener'>Ministry of Tourism</a>, state/UT tourism departments, ASI, UNESCO.</li>"
  +"<li>Only images with verified reuse permission are displayed. Pending items list the official source for manual permission verification.</li>"
  +"<li>No scraping, no watermark removal, no unlicensed downloads, no AI-generated images presented as real destination photos.</li>"
  +"<li>Wikimedia Commons images are used where openly licensed; each carries author/license attribution below.</li></ul></div>"
  +"<section class='section'><h2>Verified photographs ("+verified.length+")</h2><div class='table-wrap'><table><thead><tr><th>Destination</th><th>State/UT</th><th>Photographer</th><th>License</th><th>Source</th></tr></thead><tbody>"
  +verified.map(function(im){return "<tr><td>"+esc(im.destination)+"</td><td>"+esc(im.state)+"</td><td>"+esc(im.photographer||"?")+"</td><td>"+esc(im.license)+"</td><td><a href='"+esc(im.sourceUrl)+"' target='_blank' rel='noopener'>"+esc(im.sourceName)+"</a></td></tr>";}).join("")
  +"</tbody></table></div></section>"
  +"<section class='section'><h2>Pending permission ("+pending.length+")</h2><p class='meta'>These destinations have no published photo until reuse permission is verified. Official source is linked for each.</p><div class='table-wrap'><table><thead><tr><th>Destination</th><th>State/UT</th><th>Status</th><th>Reference source</th></tr></thead><tbody>"
  +pending.map(function(im){return "<tr><td>"+esc(im.destination)+"</td><td>"+esc(im.state)+"</td><td><span class='badge badge-soft'>Pending permission</span></td><td><a href='"+esc(im.sourceUrl)+"' target='_blank' rel='noopener'>"+esc(im.sourceName)+"</a></td></tr>";}).join("")
  +"</tbody></table></div></section>";
}

/* Settings */
function vSettings(){
  var cur=store.settings.currency;
  return "<p class='eyebrow'>Personal Settings &amp; Data</p><h1>Your Passport, Your Rules</h1><p class='lead'>Personalise the app and back up your journey. Everything is stored only in this browser's localStorage — it is <b>not</b> cloud-synced, and clearing browser storage will delete it. Export regularly.</p>"
  +"<div class='two-col'><div class='panel'><h3>Profile &amp; Appearance</h3>"
  +"<form id='settingsForm'><label class='field' for='setName'>Traveller name (shown in exports)</label><input class='input' id='setName' value='"+esc(store.settings.name||"")+"' placeholder='Your name'>"
  +"<label class='field' for='setCurrency' style='margin-top:10px'>Default currency (planner budgets)</label><select class='select' id='setCurrency'>"+["INR","USD","EUR","GBP"].map(function(c){return "<option"+(c===cur?" selected":"")+">"+c+"</option>";}).join("")+"</select>"
  +"<label class='field' style='margin-top:10px'>Theme</label><div class='card-actions'><button type='button' class='btn btn-ghost btn-sm' data-action='set-theme' data-theme='light'>Light</button><button type='button' class='btn btn-ghost btn-sm' data-action='set-theme' data-theme='dark'>Dark</button></div>"
  +"<button class='btn btn-primary' type='submit' style='margin-top:14px'>Save Settings</button></form></div>"
  +"<div class='panel'><h3>Your Data</h3><p class='meta'>Export includes bucket list (with priorities, dates, notes), visited marks, foods tried, culture done, journal, trips and settings.</p>"
  +"<div class='card-actions'><button class='btn btn-green btn-sm' data-action='export-data'>Export JSON Backup</button></div>"
  +"<p class='meta'>Scrapbook photos are stored in the browser's IndexedDB when available (localStorage otherwise). They are included in JSON backups.</p><button class='btn btn-ghost btn-sm' data-action='clear-photos'>Clear Stored Photos…</button>"
  +"<p class='meta' id='storageEstimate'>Storage used: "+(function(){ try{ return fmtBytes(new Blob([localStorage.getItem(MIBLStore.KEY)||""]).size)+" in browser localStorage for your saved data."; }catch(e){ return "unknown"; } })()+" No backend, no cloud sync.</p>"
  +"<label class='field' for='importFile' style='margin-top:14px'>Import a previous backup</label><input class='input' id='importFile' type='file' accept='application/json,.json'>"
  +"<div class='card-actions' style='margin-top:14px'><button class='btn btn-ghost btn-sm' data-action='reset-data'>Reset All Personal Data…</button></div>"
  +"<p class='meta'>Reset asks for confirmation and permanently clears bucket list, journal, trips and progress in this browser. Export first if unsure.</p></div></div>"
  +"<div class='panel' style='margin-top:18px'><h3>About the Data</h3><p>Curated from official portals — Ministry of Tourism / Incredible India, UNESCO and Indian Railways — with coordinate approximations only for well-known places. See <code>data/*.json</code> to extend or correct any record; the app falls back to the embedded copy when opened as a local file.</p><p class='meta'>"+esc((DATA.meta||{}).generated||"")+"</p></div>";
}

/* Modals */
function hydrateJournalPhotos(){
  if(!window.MIBLIDB||!MIBLIDB.available()) return;
  Array.prototype.slice.call(document.querySelectorAll("img[data-photo-id]")).forEach(function(img){
    var key=img.getAttribute("data-photo-id");
    MIBLIDB.get(key).then(function(data){ if(data) img.src=data; },function(){});
  });
}
function openModal(html){ $("#modalRoot").innerHTML="<div class='modal-back' data-action='close-modal-bg'><div class='modal' role='dialog' aria-modal='true'>"+html+"</div></div>"; }
function closeModal(){ $("#modalRoot").innerHTML=""; }
function bucketModal(type,id,name,state){
  pendingBucket={type:type,id:id,name:name,state:state};
  openModal("<h3>★ Add to Bucket List</h3><p><b>"+esc(name)+"</b>"+(state?" · "+esc(state):"")+"</p>"
  +"<form id='bucketModalForm'><label class='field' for='bmCollection'>Collection</label><select class='select' id='bmCollection'>"+collections().map(function(c){return "<option"+(c===defaultCollection(type)?" selected":"")+">"+esc(c)+"</option>";}).join("")+"</select>"
  +"<label class='field' for='bmPriority' style='margin-top:10px'>Priority</label><select class='select' id='bmPriority'><option>High</option><option selected>Medium</option><option>Low</option></select>"
  +"<label class='field' for='bmDate' style='margin-top:10px'>Target visit date (optional)</label><input class='input' id='bmDate' type='date'>"
  +"<label class='field' for='bmRating' style='margin-top:10px'>Initial rating (optional)</label><select class='select' id='bmRating'><option value=''>Not rated</option><option value='1'>★ 1</option><option value='2'>★★ 2</option><option value='3'>★★★ 3</option><option value='4'>★★★★ 4</option><option value='5'>★★★★★ 5</option></select>"
  +"<label class='field' for='bmNotes' style='margin-top:10px'>Why this one?</label><textarea class='input' id='bmNotes' rows='3'></textarea>"
  +"<div class='card-actions'><button class='btn btn-primary' type='submit' data-action='submit-bucket-modal'>Add to Bucket List</button><button class='btn btn-ghost' type='button' data-action='close-modal'>Cancel</button></div></form>");
}
function findItem(type,id){
  var map={destination:DATA.destinations,food:DATA.foods,culture:DATA.culture,railway:DATA.railways,roadtrip:DATA.roadtrips,experience:DATA.experiences,unesco:DATA.unesco,festival:DATA.festivals,craft:DATA.crafts,wildlife:DATA.wildlife};
  return (map[type]||[]).find(function(x){return x.id===id;})||{};
}

/* Downloads / print */
function download(filename,text,mime){
  var blob=new Blob([text],{type:mime||"application/json"}); var a=document.createElement("a");
  a.href=URL.createObjectURL(blob); a.download=filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function(){URL.revokeObjectURL(a.href);},500);
}
function printTrip(t){
  var cur=currencySymbol();
  $("#printArea").innerHTML="<h1>"+esc(t.name)+"</h1><p>"+esc(t.start||"")+" → "+esc(t.end||"")+"</p><h3>Destinations</h3><ul>"+(t.destIds||[]).map(function(id){var d=destById(id);return "<li>"+esc(d?d.name:id)+"</li>";}).join("")+"</ul><h3>Day-wise Itinerary</h3><pre style='white-space:pre-wrap'>"+esc(t.itinerary||"")+"</pre><h3>Budget ("+cur+")</h3><p>Transport: "+Number((t.budget||{}).transport||0).toLocaleString()+" · Stay: "+Number((t.budget||{}).stay||0).toLocaleString()+" · Food: "+Number((t.budget||{}).food||0).toLocaleString()+" · Activities: "+Number((t.budget||{}).activities||0).toLocaleString()+"</p><p><b>Total estimated: "+cur+tripTotal(t).toLocaleString()+"</b></p><h3>Notes</h3><p>"+esc(t.notes||"")+"</p>";
  window.print();
}

/* Router & rendering */
var currentRoute="home";
function parseHash(){
  var h=(location.hash||"#home").slice(1);
  var qi=h.indexOf("?"); var qs={};
  if(qi>=0){ var qstr=h.slice(qi+1); h=h.slice(0,qi); qstr.split("&").forEach(function(p){var kv=p.split("="); qs[kv[0]]=decodeURIComponent((kv[1]||"").replace(/\+/g," "));}); }
  var parts=h.split("/").filter(Boolean);
  return {route:parts[0]||"home",param:parts[1]||"",query:qs};
}
function applyTheme(){ document.documentElement.setAttribute("data-theme",store.settings&&store.settings.theme==="dark"?"dark":"light"); var l=$("#themeLabel"); if(l) l.textContent=store.settings.theme==="dark"?"Light":"Dark"; }
function render(){
  if(!DATA) return;
  persist();
  if(window.MIBLMap) MIBLMap.destroy();
  var r=parseHash(); currentRoute=r.route;
  $$("#sideNav a").forEach(function(a){
    var dr=a.getAttribute("data-route");
    var active = dr===r.route || (r.route==="state"&&dr==="states") || (r.route==="destination"&&dr==="destinations");
    a.classList.toggle("active",!!active);
  });
  var app=$("#app"); var html="";
  try{
    switch(r.route){
      case "home": html=vHome(); break;
      case "states": html=vStates(); break;
      case "state": html=vStateDetail(r.param); break;
      case "destinations": html=vDestinations(); break;
      case "destination": html=vDestinationDetail(r.param); break;
      case "map": html=vMap(); break;
      case "culture": html=vCulture(); break;
      case "food": html=vFood(); break;
      case "bucket": html=vBucket(); break;
      case "planner": html=vPlanner(); break;
      case "budget": html=vBudget(); break;
      case "hotels": html=vHotels(); break;
      case "hotel": html=vHotelDetail(r.param); break;
      case "hotel-saved": html=vHotelSaved(); break;
      case "hotel-compare": html=vHotelCompare(); break;
      case "journal": html=vJournal(); break;
      case "hidden": html=vHidden(); break;
      case "railways": html=vRailways(); break;
      case "festivals": html=vFestivals(); break;
      case "unesco": html=vUnesco(); break;
      case "experiences": html=vExperiences(); break;
      case "roadtrips": html=vRoadtrips(); break;
      case "progress": html=vProgress(); break;
      case "explore": html=vExplore(); break;
      case "challenges": html=vChallenges(); break;
      case "crafts": html=vCrafts(); break;
      case "wildlife": html=vWildlife(); break;
      case "passport": html=vPassport(); break;
      case "gallery": html=vGallery(); break;
      case "surprise": html=vSurprise(); break;
      case "compare": html=vCompare(); break;
      case "search": html=vSearch(r.query.q||""); break;
      case "credits": html=vCredits(); break;
      case "settings": html=vSettings(); break;
      default: html=vHome();
    }
  }catch(e){
    html=emptyState("Something went wrong","We hit an error loading this page ("+esc(e.message)+"). Your saved data is untouched.","<a class='btn btn-primary' href='#home'>Back to Dashboard</a>");
    if(window.console) console.error(e);
  }
  app.innerHTML=html;
  window.scrollTo(0,0);
  // view-specific init
  if(r.route==="states"){ var st=$("#stateType"); if(st) st.value=F.stateType; renderStateGrid(); }
  if(r.route==="destinations") renderDestGrid();
  if(r.route==="destination"){
    var d=destById(r.param);
    if(d){ store.recentDestinations=(store.recentDestinations||[]).filter(function(x){return x!==d.id;}); store.recentDestinations.unshift(d.id); store.recentDestinations=store.recentDestinations.slice(0,8); persist(); }
    if(d&&d.latitude!=null&&window.MIBLMap){ MIBLMap.init("miniMap",[d],store,null,{}); setTimeout(function(){ if(MIBLMap.getMap()) MIBLMap.getMap().setView([d.latitude,d.longitude],10); },60); }
    else { var mm=$("#miniMap"); if(mm) mm.innerHTML="<div style='padding:16px' class='meta'>Precise coordinates are not listed for this place yet — Information not yet verified.</div>"; }
  }
  if(r.route==="state"){
    var sd=stateById(r.param);
    if(sd&&window.MIBLMap){
      var sdD=(DATA.destinations||[]).filter(function(x){return x.state===sd.name&&x.latitude!=null;});
      if(sdD.length) MIBLMap.init("stateMap",sdD,store,null,{});
    }
  }
  if(r.route==="planner"){
    var nowP=new Date();
    var upP=(store.trips||[]).filter(function(x){return !x.end||new Date(x.end)>=nowP;});
    var pastP=(store.trips||[]).filter(function(x){return x.end&&new Date(x.end)<nowP;});
    var pT=editingTripId?(store.trips||[]).find(function(x){return x.id===editingTripId;}):(upP[0]||pastP[0]);
    var pDs=pT?((pT.destIds||[]).map(destById).filter(Boolean).filter(function(d){return d.latitude!=null;})):[];
    if(pDs.length&&window.MIBLMap) MIBLMap.init("tripMap",pDs,store,null,{route:true});
  }
  if(r.route==="roadtrips"){
    var rIds=pendingRoadStops.length?pendingRoadStops:(((store.roadTrips||[])[0]||{}).stopIds||[]);
    var rDs=rIds.map(destById).filter(Boolean).filter(function(d){return d.latitude!=null;});
    if(rDs.length&&window.MIBLMap) MIBLMap.init("tripMap",rDs,store,null,{route:true});
  }
  if(r.route==="map"){
    if(window.MIBLMap){
      MIBLMap.init("indiaMap",DATA.destinations,store,function(d){renderMapPanel(d);},mapFilters());
      refreshMapPlot();
      refreshMapHotels();
    }
  }
  if(r.route==="culture") renderCultureGrid();
  if(r.route==="food") renderFoodGrid();
  if(r.route==="bucket") renderBucketGrid();
  if(r.route==="journal") renderJournal();
  if(r.route==="festivals") renderFestivals();
  if(r.route==="crafts") renderCrafts();
  if(r.route==="wildlife") renderWildlife();
  if(r.route==="compare") renderCompare();
  if(r.route==="hotels"){
    if(window.MIBLMap) MIBLMap.initHotels("hotelMap", hotelsFiltered(), {store:store,onSelect:renderHotelMapPanel});
    renderHotelGrid();
  }
  if(r.route==="hotel"){
    var hh=hotelById(r.param);
    if(hh&&window.MIBLMap) MIBLMap.initHotels("hotelMiniMap",[hh],{store:store});
  }
  if(r.route==="search") renderSearchResults(r.query.q||"");
  if(r.route==="settings"&&navigator.storage&&navigator.storage.estimate){ navigator.storage.estimate().then(function(est){ var el=document.getElementById("storageEstimate"); if(el&&est){ el.textContent="Storage used: "+fmtBytes(est.usage||0)+(est.quota?" of "+fmtBytes(est.quota)+" available browser quota":"")+". No backend, no cloud sync."; } }).catch(function(){}); }
  if(r.route==="planner") updateTripTotalLive();
  hydrateJournalPhotos();
  var sb=$("#sidebar"); if(sb) sb.classList.remove("open");
}
function updateTripTotalLive(){
  var el; el=$("#tripTotalLive"); if(!el) return;
  var total=0; $$(".tripBudget").forEach(function(i){ total+=Number(i.value)||0; });
  el.textContent=currencySymbol()+total.toLocaleString();
}

/* Global events */
document.addEventListener("click",function(e){
  var link=e.target.closest("[data-action-link-state]");
  if(link){ F.destState=link.getAttribute("data-action-link-state"); }
  var linkCat=e.target.closest("[data-action-link-dest-cat]");
  if(linkCat){ F.destCat=linkCat.getAttribute("data-action-link-dest-cat"); }
  var el=e.target.closest("[data-action]");
  if(e.target.classList&&e.target.classList.contains("modal-back")){ closeModal(); return; }
  if(!el) return;
  var act=el.getAttribute("data-action"), id=el.getAttribute("data-id"), type=el.getAttribute("data-type");
  if(act==="gallery-pick"||act==="gallery-prev"||act==="gallery-next"||act==="gallery-open"){
    var imgs = (function(){ var r=parseHash(); return imgForDest(r.param); })();
    if(!imgs.length) return;
    var cur = Number((document.getElementById('galleryMainImg')||{}).dataset.gidx||0);
    if(act==="gallery-pick") cur = Number(el.getAttribute('data-gidx')||0);
    if(act==="gallery-prev") cur = (cur-1+imgs.length)%imgs.length;
    if(act==="gallery-next") cur = (cur+1)%imgs.length;
    if(act==="gallery-open"){
      var im=imgs[cur]; openModal("<div style='padding:0'><img src='"+esc(im.imageUrl)+"' alt='"+esc(im.altText)+"' style='width:100%;max-height:75vh;object-fit:contain;border-radius:14px;background:#0c1d18'><p style='margin:10px 4px 0'><b>"+esc(im.altText)+"</b></p><p class='meta'>"+esc(im.attribution)+" · <a href='"+esc(im.sourceUrl)+"' target='_blank' rel='noopener'>Source</a> · "+esc(im.license)+"</p><div class='card-actions'><button class='btn btn-ghost btn-sm' data-action='close-modal'>Close</button></div></div>"); return;
    }
    var im=imgs[cur]; var main=document.getElementById('galleryMainImg'); var cap=document.getElementById('galleryCaption');
    if(main){ main.classList.remove('loaded'); }
    if(main){ main.src=im.imageUrl; main.alt=im.altText; main.dataset.gidx=cur; main.onerror=function(){MIBLImgFallback(this,im.destination);}; }
    if(cap) cap.innerHTML=esc(im.altText)+" <span class='meta'>· "+esc(im.attribution)+"</span>";
    $$('.gthumb').forEach(function(t,i){t.classList.toggle('active',i===cur);});
    return;
  }
  if(act==="close-modal"||act==="close-modal-bg"){ closeModal(); return; }
  if(act==="add-bucket"){
    var item=findItem(type,id);
    if(bucketEntry(type,id)){ toast("Already in your bucket list."); return; }
    if(type==="destination"){ bucketModal(type,id,item.name,item.state); return; }
    addBucket(type,id,item.name||id,item.state||item.route||""); toast("★ Added to bucket list: "+(item.name||id)); render(); return;
  }
  if(act==="toggle-visited"){ toggleVisitedDest(id); toast("Updated visited status."); render(); return; }
  if(act==="toggle-wild"){ if(store.wildDone[id]) delete store.wildDone[id]; else store.wildDone[id]=true; persist(); render(); return; }
  if(act==="toggle-craft"){ if(store.craftDone[id]) delete store.craftDone[id]; else store.craftDone[id]=true; persist(); render(); return; }
  if(act==="toggle-fest"){ if(store.festDone[id]) delete store.festDone[id]; else store.festDone[id]=true; persist(); render(); return; }
  if(act==="gallery-cat"){ F.galleryCat=id; render(); return; }
  if(act==="surprise-again"){ location.hash="#surprise?r="+Date.now(); return; }
  if(act==="map-retry-states"){ if(window.MIBLMap) MIBLMap.retryStates(); return; }
  if(act==="hotel-save"){
    store.hotelSaved=store.hotelSaved||{};
    if(store.hotelSaved[id]){ delete store.hotelSaved[id]; toast("Removed from saved stays."); }
    else { store.hotelSaved[id]={savedAt:Date.now(),notes:"",shortlisted:false,checkIn:"",checkOut:"",tripId:""}; toast("Saved to My Stays."); }
    persist(); render(); return;
  }
  if(act==="hotel-compare-clear"){ F.compareHotels=[]; render(); return; }
  if(act==="search-clear"){ var qc=$("#searchQinput"); if(qc) qc.value=""; renderSearchResults(""); return; }
  if(act==="clear-photos"){
    if(!window.confirm("Delete all scrapbook photos stored in this browser? Journal text stays, but photos cannot be recovered unless you have a backup.")) return;
    if(window.MIBLIDB&&MIBLIDB.available()) MIBLIDB.clear().catch(function(){});
    (store.journal||[]).forEach(function(j){ if(j.photoId){ delete j.photoId; } });
    persist(); toast("Stored photos cleared."); render(); return;
  }
  if(act==="passport-download"){
    var exS=exploredSets();
    var lines=["MY INDIA BUCKET LIST - INDIA TRAVEL PASSPORT","Generated: "+new Date().toLocaleString(),"Traveller: "+((store.settings||{}).name||"Not set"),""];
    lines.push("STAMPED ("+(exS.states.size+exS.uts.size)+"/36)");
    (DATA.states||[]).filter(function(x){return x.type==="Union Territory"?exS.uts.has(x.name):exS.states.has(x.name);}).forEach(function(x){lines.push("  [x] "+x.name+" ("+(x.type==="Union Territory"?"UT":"State")+") - "+x.capital);});
    lines.push("","REMAINING ("+(36-exS.states.size-exS.uts.size)+")");
    (DATA.states||[]).filter(function(x){return x.type==="Union Territory"?!exS.uts.has(x.name):!exS.states.has(x.name);}).forEach(function(x){lines.push("  [ ] "+x.name+" ("+(x.type==="Union Territory"?"UT":"State")+") - "+x.capital);});
    lines.push("","CHALLENGE: Explore All 28 States + 8 Union Territories","  States: "+exS.states.size+"/28","  Union Territories: "+exS.uts.size+"/8","  Overall: "+Math.round((exS.states.size+exS.uts.size)/36*100)+"%","","Generated locally in your browser. No account, no server.");
    download("india-passport-report.txt", lines.join("\n"), "text/plain");
    toast("Passport report downloaded.");
    return;
  }
  if(act==="search-suggestion"){ var qs=el.getAttribute("data-q")||""; var qi=$("#searchQinput"); if(qi) qi.value=qs; renderSearchResults(qs); return; }
  if(act==="custom-challenge-inc"||act==="custom-challenge-dec"||act==="custom-challenge-delete"){
    var cc=(store.customChallenges||[]).find(function(x){return x.id===id;});
    if(cc&&act==="custom-challenge-inc"){ cc.count=Number(cc.count||0)+1; persist(); }
    if(cc&&act==="custom-challenge-dec"){ cc.count=Math.max(0,Number(cc.count||0)-1); persist(); }
    if(cc&&act==="custom-challenge-delete"){ store.customChallenges=store.customChallenges.filter(function(x){return x.id!==id;}); persist(); }
    render(); return;
  }
  if(act==="road-add-stop"){ var rs=$("#roadStopPick"); if(rs&&rs.value&&pendingRoadStops.indexOf(rs.value)<0) pendingRoadStops.push(rs.value); render(); return; }
  if(act==="road-stop-remove"){ pendingRoadStops=pendingRoadStops.filter(function(x){return x!==id;}); render(); return; }
  if(act==="road-stop-up"){ var ru=pendingRoadStops.indexOf(id); if(ru>0){ pendingRoadStops.splice(ru,1); pendingRoadStops.splice(ru-1,0,id); } render(); return; }
  if(act==="road-stop-down"){ var rd2=pendingRoadStops.indexOf(id); if(rd2>=0&&rd2<pendingRoadStops.length-1){ pendingRoadStops.splice(rd2,1); pendingRoadStops.splice(rd2+1,0,id); } render(); return; }
  if(act==="edit-road"){ var ert=(store.roadTrips||[]).find(function(x){return x.id===id;}); if(ert){ editingRoadId=ert.id; pendingRoadStops=(ert.stopIds||[]).slice(); } render(); return; }
  if(act==="delete-road"){ if(window.confirm("Delete this saved road trip?")){ store.roadTrips=(store.roadTrips||[]).filter(function(x){return x.id!==id;}); persist(); toast("Road trip deleted."); } render(); return; }
  if(act==="cancel-road-edit"){ editingRoadId=null; pendingRoadStops=[]; render(); return; }
  if(act==="map-toggle-states"){ var shown=window.MIBLMap?MIBLMap.toggleStates():false; toast(shown?"State boundaries shown.":"State boundaries hidden."); return; }
  if(act==="toggle-food"){ if(store.foodTried[id]) delete store.foodTried[id]; else store.foodTried[id]=true; persist(); toast("Food list updated."); render(); return; }
  if(act==="toggle-culture"){ if(store.cultureDone[id]) delete store.cultureDone[id]; else store.cultureDone[id]=true; persist(); toast("Culture list updated."); render(); return; }
  if(act==="toggle-rail"){ if(store.railDone[id]) delete store.railDone[id]; else store.railDone[id]=true; persist(); render(); return; }
  if(act==="toggle-road"){ if(store.roadDone[id]) delete store.roadDone[id]; else store.roadDone[id]=true; persist(); render(); return; }
  if(act==="toggle-exp"){ if(store.expDone[id]) delete store.expDone[id]; else store.expDone[id]=true; persist(); render(); return; }
  if(act==="toggle-unesco"){ if(store.unescoVisited[id]) delete store.unescoVisited[id]; else store.unescoVisited[id]=true; persist(); render(); return; }
  if(act==="remove-bucket"){ removeBucket(el.getAttribute("data-key")); toast("Removed from bucket list."); render(); return; }
  if(act==="bucket-toggle-done"){ var b=store.bucket.find(function(x){return x.key===el.getAttribute("data-key");}); if(b){ b.visited=!b.visited; if(b.type==="destination"){ if(b.visited) store.visitedDestinations[b.id]=true; else delete store.visitedDestinations[b.id]; } persist(); } render(); return; }
  if(act==="filter-bucket-col"){ F.bucketCol=el.getAttribute("data-col"); render(); return; }
  if(act==="save-dest-note"){ var noteEl=$("#destNote"); store.destNotes[id]=noteEl?noteEl.value:""; persist(); toast("Note saved for this destination."); return; }
  if(act==="clear-dest-filters"){ F.destQ="";F.destState="All";F.destCat="All"; render(); return; }
  if(act==="map-reset"){ if(window.MIBLMap) MIBLMap.resetView(); return; }
  if(act==="map-open-state"){ var st=F.mapState; var s=(DATA.states||[]).find(function(x){return x.name===st;}); if(s) location.hash="#state/"+s.id; else toast("Choose a state in the filter first, then open its profile.",true); return; }
  if(act==="edit-trip"){ editingTripId=id; location.hash="#planner"; render(); return; }
  if(act==="cancel-trip-edit"){ editingTripId=null; render(); return; }
  if(act==="delete-trip"){ if(confirm("Delete this trip?")){ store.trips=(store.trips||[]).filter(function(t){return t.id!==id;}); persist(); toast("Trip deleted."); render(); } return; }
  if(act==="print-trip"){ var t=(store.trips||[]).find(function(x){return x.id===id;}); if(t) printTrip(t); return; }
  if(act==="fest-to-planner"){
    var f=(DATA.festivals||[]).find(function(x){return x.id===id;}); if(!f) return;
    openModal("<h3>Add Festival to Planner</h3><p><b>"+esc(f.name)+"</b> · "+esc(f.state)+" · "+esc(f.month)+" ("+esc(f.dateType)+")</p><form id='festModalForm'><input type='hidden' id='festId' value='"+f.id+"'><label class='field' for='festTripName'>Trip name</label><input class='input' id='festTripName' required value='"+esc(f.name+" Trip")+"'><label class='field' for='festTripDate' style='margin-top:10px'>Start date (check this year's festival date)</label><input class='input' id='festTripDate' type='date'><div class='card-actions'><button class='btn btn-primary' type='button' data-action='submit-fest-modal' data-fid='"+f.id+"'>Create Trip</button><button class='btn btn-ghost' type='button' data-action='close-modal'>Cancel</button></div></form>");
    return;
  }
  if(act==="edit-journal"){ editingJournalId=id; location.hash="#journal"; render(); window.scrollTo(0,0); return; }
  if(act==="cancel-journal-edit"){ editingJournalId=null; render(); return; }
  if(act==="delete-journal"){ if(confirm("Delete this memory?")){ var dj=(store.journal||[]).find(function(j){return j.id===id;}); if(dj&&dj.photoId&&window.MIBLIDB) MIBLIDB.del(dj.photoId).catch(function(){}); store.journal=(store.journal||[]).filter(function(j){return j.id!==id;}); persist(); toast("Memory deleted."); render(); } return; }
  if(act==="export-data"){
    var payload={app:"mibl",version:2,exportedAt:new Date().toISOString(),data:store,journalPhotos:{}};
    function doExport(){ download("my-india-bucket-list-backup.json",JSON.stringify(payload,null,2)); toast("Backup downloaded."+(Object.keys(payload.journalPhotos||{}).length?" Includes "+Object.keys(payload.journalPhotos).length+" scrapbook photo(s).":"")); }
    if(window.MIBLIDB&&MIBLIDB.available()){ MIBLIDB.all().then(function(photos){ payload.journalPhotos=photos||{}; doExport(); },doExport); } else doExport();
    return;
  }
  if(act==="reset-data"){
    openModal("<h3>Reset all personal data?</h3><p>This permanently clears your bucket list, visited marks, journal, trips and progress <b>in this browser</b>. Export a backup first if you might want it back.</p><div class='card-actions'><button class='btn btn-primary' data-action='confirm-reset'>Yes, reset everything</button><button class='btn btn-ghost' data-action='close-modal'>Cancel</button></div>");
    return;
  }
  if(act==="confirm-reset"){ localStorage.removeItem(MIBLStore.KEY); if(window.MIBLIDB&&MIBLIDB.available()) MIBLIDB.clear().catch(function(){}); store=MIBLStore.defaults(); editingTripId=null; editingJournalId=null; applyTheme(); persist(); closeModal(); toast("All personal data reset."); location.hash="#home"; render(); return; }
  if(act==="set-theme"){ store.settings.theme=el.getAttribute("data-theme"); persist(); applyTheme(); toast("Theme updated."); return; }
  if(act==="submit-bucket-modal"){
    e.preventDefault();
    if(!pendingBucket) { closeModal(); return; }
    addBucket(pendingBucket.type,pendingBucket.id,pendingBucket.name,pendingBucket.state,{collection:$("#bmCollection").value,priority:$("#bmPriority").value,targetDate:$("#bmDate").value,notes:$("#bmNotes").value,rating:($("#bmRating")||{}).value||""});
    var nm=pendingBucket.name; closeModal(); pendingBucket=null; toast("★ Added to your bucket list: "+nm); render(); return;
  }
  if(act==="submit-fest-modal"){
    e.preventDefault();
    var fid=el.getAttribute('data-fid'); var ff=(DATA.festivals||[]).find(function(x){return x.id===fid;});
    var trip={id:"trip-"+Date.now(),name:$("#festTripName").value,start:$("#festTripDate").value,end:$("#festTripDate").value,destIds:[],itinerary:"",notes:"Festival: "+(ff?ff.name+" ("+(ff.state||"")+", "+(ff.month||"")+")":""),budget:{transport:0,stay:0,food:0,activities:0},createdAt:Date.now()};
    store.trips=store.trips||[]; store.trips.push(trip);
    if(fid&&store.festSaved.indexOf(fid)<0) store.festSaved.push(fid);
    persist(); closeModal(); toast("Trip created from festival."); location.hash="#planner"; render(); return;
  }
});
document.addEventListener("change",function(e){
  var t=e.target;
  if(t.hasAttribute&&t.hasAttribute("data-actual-field")){
    var at=(store.trips||[]).find(function(x){return x.id===t.getAttribute("data-id");});
    if(at){ at.actual=at.actual||{}; at.actual[t.getAttribute("data-actual-field")]=Number(t.value)||0; persist(); var bs=$("#budgetSummary"); if(bs) bs.innerHTML=budgetSummaryHtml(store.trips||[]); var tv=(store.trips||[]).find(function(x){return x.id===at.id;}); if(tv){ var elA=$("#tripActual-"+tv.id); var elB=$("#tripCapBar-"+tv.id); var aT=tripActualTotal(tv), cT=Number(tv.personalBudget||0)||tripTotal(tv); if(elA) elA.textContent="Actual: "+money(aT)+(Number(tv.personalBudget||0)?" of "+money(Number(tv.personalBudget))+" cap":" of "+money(tripTotal(tv))+" estimated"); if(elB) elB.style.width=(cT?Math.min(100,Math.round(aT/cT*100)):0)+"%"; } }
    return;
  }
  if(t.hasAttribute&&t.hasAttribute("data-trip-cap")){
    var tt=(store.trips||[]).find(function(x){return x.id===t.getAttribute("data-id");});
    if(tt){ tt.personalBudget=Number(t.value)||0; persist(); toast("Budget cap saved."); }
    return;
  }
  if(t.hasAttribute&&t.hasAttribute("data-trip-note")){
    var tn=(store.trips||[]).find(function(x){return x.id===t.getAttribute("data-id");});
    if(tn){ tn[t.getAttribute("data-trip-note")]=t.value; persist(); toast("Notes saved."); }
    return;
  }
  if(t.hasAttribute&&t.hasAttribute("data-bucket-field")){
    var b=store.bucket.find(function(x){return x.key===t.getAttribute("data-key");});
    if(b){ b[t.getAttribute("data-bucket-field")]=t.value; persist(); toast("Bucket list updated."); }
    return;
  }
  if(t.id==="destState"){ F.destState=t.value; renderDestGrid(); }
  if(t.id==="destCat"){ F.destCat=t.value; renderDestGrid(); }
  if(t.id==="destSort"){ F.destSort=t.value; renderDestGrid(); }
  if(t.id==="stateType"){ F.stateType=t.value; renderStateGrid(); }
  if(t.id==="cultureType"){ F.cultureType=t.value; renderCultureGrid(); }
  if(t.id==="foodState"){ F.foodState=t.value; renderFoodGrid(); }
  if(t.id==="foodCat"){ F.foodCat=t.value; renderFoodGrid(); }
  if(t.id==="bucketStatus"){ F.bucketStatus=t.value; renderBucketGrid(); }
  if(t.id==="bucketSort"){ F.bucketSort=t.value; renderBucketGrid(); }
  if(t.id==="craftState"){ F.craftState=t.value; renderCrafts(); }
  if(t.id==="wildState"){ F.wildState=t.value; renderWildlife(); }
  if(t.id==="hiddenState"){ F.hiddenState=t.value; render(); }
  if(t.id==="hiddenCat"){ F.hiddenCat=t.value; render(); }
  if(t.id==="wildType"){ F.wildType=t.value; renderWildlife(); }
  if(t.id==="natureCat"){ F.natureCat=t.value; renderWildlife(); }
  if(t.id==="hotelState"){ F.hotelState=t.value; renderHotelGrid(); }
  if(t.id==="hotelCat"){ F.hotelCat=t.value; renderHotelGrid(); }
  if(t.id==="hotelStar"){ F.hotelStar=t.value; renderHotelGrid(); }
  if(t.id==="hotelAmenity"){ F.hotelAmenity=t.value; renderHotelGrid(); }
  if(t.id==="hotelSort"){ F.hotelSort=t.value; renderHotelGrid(); }
  if(t.id==="hpCheckIn"||t.id==="hpCheckOut"||t.id==="hpGuests"||t.id==="hpRooms"){
    store.hotelPrefs=store.hotelPrefs||{};
    store.hotelPrefs[t.id==="hpCheckIn"?"checkIn":t.id==="hpCheckOut"?"checkOut":t.id==="hpGuests"?"guests":"rooms"]=t.value;
    persist(); toast("Stay preferences saved."); return;
  }
  if(t.hasAttribute&&t.hasAttribute("data-compare-hotel")){
    var cid=t.getAttribute("data-compare-hotel");
    F.compareHotels=F.compareHotels||[];
    if(t.checked){ if(F.compareHotels.indexOf(cid)<0){ if(F.compareHotels.length>=3){ t.checked=false; toast("Compare up to 3 stays at a time.",true); return; } F.compareHotels.push(cid); } }
    else F.compareHotels=F.compareHotels.filter(function(x){return x!==cid;});
    var cbar=$("#hotelCompareBar"); if(cbar) cbar.innerHTML=renderCompareBar(); else toast("Comparison updated. Open Hotels & Stays to compare.");
    return;
  }
  if(t.hasAttribute&&t.hasAttribute("data-hotel-note")){
    var hn=t.getAttribute("data-hotel-note"); store.hotelSaved=store.hotelSaved||{}; store.hotelSaved[hn]=store.hotelSaved[hn]||{savedAt:Date.now()}; store.hotelSaved[hn].notes=t.value; persist(); toast("Notes saved."); return;
  }
  if(t.hasAttribute&&t.hasAttribute("data-hotel-checkin")){
    var hci=t.getAttribute("data-hotel-checkin"); store.hotelSaved=store.hotelSaved||{}; store.hotelSaved[hci]=store.hotelSaved[hci]||{savedAt:Date.now()}; store.hotelSaved[hci].checkIn=t.value; persist(); return;
  }
  if(t.hasAttribute&&t.hasAttribute("data-hotel-checkout")){
    var hco=t.getAttribute("data-hotel-checkout"); store.hotelSaved=store.hotelSaved||{}; store.hotelSaved[hco]=store.hotelSaved[hco]||{savedAt:Date.now()}; store.hotelSaved[hco].checkOut=t.value; persist(); return;
  }
  if(t.hasAttribute&&t.hasAttribute("data-hotel-shortlist")){
    var hsl=t.getAttribute("data-hotel-shortlist"); store.hotelSaved=store.hotelSaved||{}; store.hotelSaved[hsl]=store.hotelSaved[hsl]||{savedAt:Date.now()}; store.hotelSaved[hsl].shortlisted=t.checked; persist(); toast(t.checked?"Shortlisted.":"Removed from shortlist."); return;
  }
  if(t.hasAttribute&&t.hasAttribute("data-hotel-trip")){
    var htr=t.getAttribute("data-hotel-trip"); store.hotelSaved=store.hotelSaved||{}; store.hotelSaved[htr]=store.hotelSaved[htr]||{savedAt:Date.now()}; store.hotelSaved[htr].tripId=t.value; persist(); toast("Travel plan updated."); return;
  }
  if(t.id==="mapHotels"){ F.mapHotels=t.checked; refreshMapHotels(); return; }
  if(t.id==="mapHotelCat"){ F.mapHotelCat=t.value; refreshMapHotels(); return; }
  if(t.id==="compareA"){ F.compareA=t.value; renderCompare(); }
  if(t.id==="compareB"){ F.compareB=t.value; renderCompare(); }
  if(t.id==="festMonth"){ F.festMonth=t.value; renderFestivals(); }
  if(t.id==="festState"){ F.festState=t.value; renderFestivals(); }
  if(t.id==="mapState"){ F.mapState=t.value; refreshMapPlot(); }
  if(t.id==="mapCat"){ F.mapCat=t.value; refreshMapPlot(); }
  if(t.id==="mapStatus"){ F.mapStatus=t.value; refreshMapPlot(); }
  if(t.id==="searchState"){ F.searchState=t.value; renderSearchResults(); }
  if(t.id==="searchKind"||t.id==="searchStatus"){ renderSearchResults(); }
  if(t.classList&&t.classList.contains("tripBudget")) updateTripTotalLive();
  if(t.id==="importFile"&&t.files&&t.files[0]){
    var file=t.files[0]; var rd=new FileReader();
    rd.onload=function(){
      try{
        var parsed=JSON.parse(rd.result);
        var data=parsed.data||parsed;
        if(!data||typeof data!=="object"||Array.isArray(data)) throw new Error("Invalid backup: expected a JSON object.");
        if(data.bucket!==undefined&&!Array.isArray(data.bucket)) throw new Error("Invalid backup: bucket must be an array.");
        var arrKeys=["bucket","journal","trips","roadTrips","customCollections","recentDestinations","recentSearches","festSaved"];
        var objKeys=["visitedDestinations","foodTried","cultureDone","unescoVisited","wildDone","craftDone","festDone","destNotes","settings"];
        arrKeys.forEach(function(k){ if(data[k]!==undefined&&!Array.isArray(data[k])) throw new Error("Invalid backup: "+k+" must be an array."); });
        objKeys.forEach(function(k){ if(data[k]!==undefined&&(typeof data[k]!=="object"||Array.isArray(data[k]))) throw new Error("Invalid backup: "+k+" must be an object."); });
        if(!Array.isArray(data.bucket)) throw new Error("Invalid backup: missing bucket list array.");
        if(!window.confirm("Restore this backup? It will replace all personal data currently stored in this browser.")) return;
        var photos=data.journalPhotos||{}; delete data.journalPhotos;
        if(window.MIBLIDB&&MIBLIDB.available()){ Object.keys(photos).forEach(function(k){ MIBLIDB.put(k,photos[k]).catch(function(){}); }); }
        var def=MIBLStore.defaults(); Object.keys(def).forEach(function(k){ if(data[k]===undefined) data[k]=def[k]; });
        store=data; persist(); applyTheme(); toast("Backup imported successfully."); render();
      }catch(err){ toast("Import failed: "+err.message,true); }
    };
    rd.readAsText(file);
  }
});
document.addEventListener("input",function(e){
  var t=e.target;
  if(t.id==="destQ"){ F.destQ=t.value; renderDestGrid(); }
  if(t.id==="stateQ"){ F.stateQ=t.value; renderStateGrid(); }
  if(t.id==="cultureQ"){ F.cultureQ=t.value; renderCultureGrid(); }
  if(t.id==="foodQ"){ F.foodQ=t.value; renderFoodGrid(); }
  if(t.id==="bucketQ"){ F.bucketQ=t.value; renderBucketGrid(); }
  if(t.id==="journalQ"){ F.journalQ=t.value; renderJournal(); }
  if(t.id==="mapQ"){ F.mapQ=t.value; refreshMapPlot(); }
  if(t.id==="searchQinput"){ renderSearchResults(t.value); }
  if(t.id==="craftQ"){ F.craftQ=t.value; renderCrafts(); }
  if(t.id==="wildQ"){ F.wildQ=t.value; renderWildlife(); }
  if(t.id==="hotelQ"){ F.hotelQ=t.value; renderHotelGrid(); }
});
document.addEventListener("submit",function(e){
  var f=e.target;
  if(f.id==="globalSearchForm"){ e.preventDefault(); var q=$("#globalSearch").value.trim(); recordSearch(q); location.hash="#search?q="+encodeURIComponent(q); return; }
  if(f.id==="searchForm"){ e.preventDefault(); var qq=$("#searchQinput").value; recordSearch(qq); location.hash="#search?q="+encodeURIComponent(qq); renderSearchResults(qq); return; }
  if(f.id==="heroSearchForm"){ e.preventDefault(); var hq=$("#heroSearchInput").value.trim(); location.hash="#search?q="+encodeURIComponent(hq); return; }
  if(f.id==="bucketModalForm"){
    e.preventDefault(); if(!pendingBucket) return;
    addBucket(pendingBucket.type,pendingBucket.id,pendingBucket.name,pendingBucket.state,{collection:$("#bmCollection").value,priority:$("#bmPriority").value,targetDate:$("#bmDate").value,notes:$("#bmNotes").value,rating:($("#bmRating")||{}).value||""});
    closeModal(); pendingBucket=null; toast("★ Added to your bucket list."); render(); return;
  }
  if(f.id==="festModalForm"){
    e.preventDefault(); var fid=$("#festId").value; var ff=(DATA.festivals||[]).find(function(x){return x.id===fid;});
    var trip={id:"trip-"+Date.now(),name:$("#festTripName").value,start:$("#festTripDate").value,end:$("#festTripDate").value,destIds:[],itinerary:"",notes:"Festival: "+(ff?ff.name+" ("+(ff.state||"")+", "+(ff.month||"")+")":""),budget:{transport:0,stay:0,food:0,activities:0},createdAt:Date.now()};
    store.trips=store.trips||[]; store.trips.push(trip);
    if(store.festSaved.indexOf(fid)<0) store.festSaved.push(fid);
    persist(); closeModal(); toast("Trip created from festival."); location.hash="#planner"; render(); return;
  }
  if(f.id==="collectionForm"){
    e.preventDefault(); var cn=$("#newCollection").value.trim();
    if(!cn){ toast("Enter a collection name.",true); return; }
    if(collections().indexOf(cn)>=0){ toast("That collection already exists.",true); return; }
    store.customCollections.push(cn); persist(); toast("Collection created: "+cn); F.bucketCol=cn; render(); return;
  }
  if(f.id==="tripForm"){
    e.preventDefault();
    var budget={}; $$(".tripBudget").forEach(function(i){ budget[i.getAttribute("data-bk")]=Number(i.value)||0; });
    var destIds=$$(".tripDest").filter(function(c){return c.checked;}).map(function(c){return c.value;});
    var tid=$("#tripId").value||("trip-"+Date.now());
    var trip={id:tid,name:$("#tripName").value.trim(),start:$("#tripStart").value,end:$("#tripEnd").value,destIds:destIds,itinerary:$("#tripItinerary").value,notes:$("#tripNotes").value,budget:budget,personalBudget:Number($("#tripCap").value)||0,accommodationNotes:$("#tripAccomNotes").value,transportNotes:$("#tripTransportNotes").value,updatedAt:Date.now()};
    store.trips=store.trips||[];
    var exIdx=store.trips.findIndex(function(t){return t.id===tid;});
    if(exIdx>=0) store.trips[exIdx]=Object.assign({},store.trips[exIdx],trip); else { trip.createdAt=Date.now(); store.trips.push(trip); }
    editingTripId=null; persist(); toast("Trip saved."); render(); return;
  }
  if(f.id==="journalForm"){
    e.preventDefault();
    var jid=$("#journalId").value||("j-"+Date.now());
    var prevEntry=(store.journal||[]).find(function(j){return j.id===jid;});
    var entry={id:jid,title:$("#jTitle").value.trim(),destination:$("#jDest").value.trim(),state:$("#jState").value.trim(),date:$("#jDate").value,experience:$("#jExp").value,moments:$("#jMoments").value,food:$("#jFood").value,culture:$("#jCulture").value,notes:$("#jNotes").value,photo:$("#jPhotoUrl").value.trim(),photoId:prevEntry?prevEntry.photoId||"":"",rating:$("#jRating").value,updatedAt:Date.now()};
    if(entry.photo && entry.photoId && window.MIBLIDB){ MIBLIDB.del(entry.photoId).catch(function(){}); entry.photoId=""; }
    var fileEl=$("#jPhotoFile");
    function finish(){
      store.journal=store.journal||[];
      var ix=store.journal.findIndex(function(j){return j.id===jid;});
      if(ix>=0) store.journal[ix]=Object.assign({},store.journal[ix],entry); else { entry.createdAt=Date.now(); store.journal.push(entry); }
      editingJournalId=null; persist(); toast("Memory saved."); render();
    }
    if(fileEl.files&&fileEl.files[0]){
      if(fileEl.files[0].size>1500000){ toast("Photo is large ("+Math.round(fileEl.files[0].size/1024)+" KB) — it may not fit browser storage. The memory will still save without it if storage fails.",true); }
      var rd=new FileReader();
      rd.onload=function(){
        var data=rd.result;
        if(window.MIBLIDB&&MIBLIDB.available()){
          MIBLIDB.put(jid,data).then(function(){ entry.photo=""; entry.photoId=jid; finish(); },function(){ entry.photo=data; finish(); });
        } else { entry.photo=data; finish(); }
      };
      rd.onerror=function(){ toast("Could not read that photo — saving without it.",true); finish(); };
      rd.readAsDataURL(fileEl.files[0]);
    } else finish();
    return;
  }
  if(f.id==="customChallengeForm"){
    e.preventDefault();
    var cname=$("#ccName").value.trim(); var ctarget=Math.max(1,Number($("#ccTarget").value)||1);
    if(!cname) return;
    store.customChallenges=store.customChallenges||[];
    store.customChallenges.push({id:"cc-"+Date.now(),name:cname,target:ctarget,count:0,createdAt:Date.now()});
    persist(); toast("Challenge created."); render(); return;
  }
  if(f.id==="roadForm"){
    e.preventDefault();
    if(!pendingRoadStops.length){ toast("Add at least one stop first.",true); return; }
    var rid=$("#roadId").value||("rt-"+Date.now());
    var entry={id:rid,name:$("#roadName").value.trim(),start:$("#roadStart").value,end:$("#roadEnd").value,stopIds:pendingRoadStops.slice(),notes:$("#roadNotes").value,budget:{fuel:Number($("#r_fuel").value||0),stay:Number($("#r_stay").value||0),food:Number($("#r_food").value||0),activities:Number($("#r_activities").value||0)},updatedAt:Date.now()};
    store.roadTrips=store.roadTrips||[];
    var rix=store.roadTrips.findIndex(function(x){return x.id===rid;});
    if(rix>=0) store.roadTrips[rix]=Object.assign({},store.roadTrips[rix],entry); else store.roadTrips.push(entry);
    pendingRoadStops=[]; editingRoadId=null; persist(); toast("Road trip saved."); render(); return;
  }
  if(f.id==="settingsForm"){
    e.preventDefault();
    store.settings.name=$("#setName").value.trim(); store.settings.currency=$("#setCurrency").value;
    persist(); toast("Settings saved."); render(); return;
  }
});

/* Chrome wiring */
$("#hamburger").addEventListener("click",function(){ var sb=$("#sidebar"); var open=sb.classList.toggle("open"); this.setAttribute("aria-expanded",open); });
$("#themeToggle").addEventListener("click",function(){
  store.settings.theme=store.settings.theme==="dark"?"light":"dark"; persist(); applyTheme();
});
window.addEventListener("hashchange",render);

/* Gallery gestures: touch swipe plus arrow keys */
(function(){
  var x0=null;
  document.addEventListener("touchstart",function(e){
    if(!e.target.closest||!e.target.closest("#galleryMain")) return;
    x0=e.touches[0].clientX;
  },{passive:true});
  document.addEventListener("touchend",function(e){
    if(x0==null||!e.target.closest||!e.target.closest("#galleryMain")) return;
    var dx=e.changedTouches[0].clientX-x0; x0=null;
    if(Math.abs(dx)<40) return;
    var btn=document.querySelector(dx<0?"[data-action='gallery-next']":"[data-action='gallery-prev']");
    if(btn) btn.click();
  },{passive:true});
  document.addEventListener("keydown",function(e){
    if(!document.querySelector("#galleryMain")) return;
    if(/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||"")) return;
    if(e.key!=="ArrowLeft"&&e.key!=="ArrowRight") return;
    var btn=document.querySelector(e.key==="ArrowLeft"?"[data-action='gallery-prev']":"[data-action='gallery-next']");
    if(btn){ e.preventDefault(); btn.click(); }
  });
})();

/* Boot */
applyTheme();
MIBLLoader.loadAll().then(function(data){
  DATA=data; persist(); render();
}).catch(function(err){
  $("#app").innerHTML=emptyState("Could not load India data","Data files failed to load ("+esc(err.message)+"). Serve this folder with a local web server (e.g. python -m http.server) and reload.","<button class='btn btn-primary' onclick='location.reload()'>Reload</button>");
});
})();


