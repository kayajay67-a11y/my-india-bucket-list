window.MIBLStore = (function(){
  var KEY = "mibl_v1";
  var DEFAULT_COLLECTIONS = ["Places to visit","Food to taste","Festivals to experience","Culture to explore","Arts and crafts to discover","Wildlife and nature","Heritage destinations","Adventure experiences","Spiritual experiences","Hidden places"];
  function defaults(){
    return {
      bucket: [],            // {key,type,id,name,state,collection,priority,targetDate,notes,addedAt,visited}
      visitedDestinations: {}, // id -> true
      destNotes: {},           // id -> text
      foodTried: {}, foodBucket: [],
      cultureDone: {}, cultureBucket: [],
      railBucket: [], railDone: {}, roadBucket: [], roadDone: {},
      expDone: {}, expBucket: [], festSaved: [],
      unescoVisited: {},
      wildDone: {}, craftDone: {}, festDone: {},
      recentDestinations: [],
      journal: [], trips: [], roadTrips: [],
      customCollections: [],
      customChallenges: [],
      hotelSaved: {}, hotelPrefs: {},
      settings: { theme:"light", name:"", currency:"INR" }
    };
  }
  function load(){
    try{
      var raw = localStorage.getItem(KEY);
      if(!raw) return defaults();
      var parsed = JSON.parse(raw);
      var d = defaults();
      for(var k in d){ if(parsed[k]===undefined) parsed[k]=d[k]; }
      return parsed;
    }catch(e){ return defaults(); }
  }
  function save(state){
    try{ localStorage.setItem(KEY, JSON.stringify(state)); return true; }
    catch(e){ toast("Could not save: browser storage may be full.", true); return false; }
  }
  return { KEY:KEY, defaults:defaults, load:load, save:save, DEFAULT_COLLECTIONS:DEFAULT_COLLECTIONS };
})();
