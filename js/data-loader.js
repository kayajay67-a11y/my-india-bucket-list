window.MIBLLoader = (function(){
  // Prefer live JSON files (works on any static server). Fall back to the
  // embedded copy so the app also works when opened as file:// (where fetch of JSON is blocked).
  function loadAll(){
    var files = {
      states:"data/states.json", destinations:"data/destinations.json", foods:"data/food.json",
      culture:"data/culture.json", festivals:"data/festivals.json", unesco:"data/unesco.json",
      railways:"data/railways.json", roadtrips:"data/road-trips.json", experiences:"data/experiences.json",
      images:"data/images.json", crafts:"data/crafts.json", heritage:"data/heritage.json", wildlife:"data/wildlife.json",
      destinationImages:"data/destination-images.json", hotels:"data/hotels.json"
    };
    var keys = Object.keys(files);
    var jobs = keys.map(function(k){
      return fetch(files[k]).then(function(r){ if(!r.ok) throw new Error(k); return r.json(); })
        .then(function(v){ return [k,v]; }, function(){ return [k,null]; });
    });
    return Promise.all(jobs).then(function(results){
      var out = {};
      results.forEach(function(r){ out[r[0]] = r[1]; });
      var embedded = window.MIBL_DATA || {};
      keys.forEach(function(k){ var v=out[k]; if(v==null || (Array.isArray(v) && !v.length)) out[k] = embedded[k] || []; });
      // destination-images.json is grouped per destination: flatten it into the
      // image records the rest of the app already understands.
      var grouped = out.destinationImages;
      if (grouped && !Array.isArray(grouped)) grouped = grouped.records;
      var flat = [];
      (Array.isArray(grouped) ? grouped : []).forEach(function(rec){
        (rec.images || []).forEach(function(im, i){
          flat.push(Object.assign({}, im, {
            destinationId: rec.destinationId,
            destination: rec.destinationName,
            state: rec.state,
            category: rec.category,
            permissionVerified: im.verified !== false && !!im.imageUrl,
            featured: i === 0,
            sourceName: "Wikimedia Commons"
          }));
        });
      });
      if (flat.length) out.images = flat;
      // Central place map (data/placeImages.js) as a last-resort image source.
      if ((!out.images || !out.images.length) && window.MIBL_PLACE_IMAGES) {
        out.images = window.MIBL_PLACE_IMAGES.map(function(p){
          return { id:p.id+"-img-1", destinationId:p.id, destination:p.name, state:p.state, category:p.category,
            imageUrl:p.image, thumbnailUrl:p.thumbnail, photographer:p.credit, sourceName:p.source, sourceUrl:p.sourceUrl,
            license:p.license, attribution:p.attribution, permissionVerified:true, altText:p.alt, featured:true };
        });
      }
      out.meta = embedded.meta || {};
      return out;
    });
  }
  return { loadAll: loadAll };
})();
