/* IndexedDB photo store for the personal travel scrapbook.
   localStorage keeps journal text; IndexedDB keeps photo data URLs. */
window.MIBLIDB = (function(){
  var DB = "mibl_media", STORE = "photos", p = null;
  function available(){ return !!window.indexedDB; }
  function open(){
    if (p) return p;
    p = new Promise(function(res, rej){
      if (!available()) { rej(new Error("IndexedDB is not available")); return; }
      var req = indexedDB.open(DB, 1);
      req.onupgradeneeded = function(){ var db = req.result; if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE); };
      req.onsuccess = function(){ res(req.result); };
      req.onerror = function(){ rej(req.error || new Error("IndexedDB failed to open")); };
    });
    return p;
  }
  function run(mode, fn){
    return open().then(function(db){
      return new Promise(function(res, rej){
        var tr = db.transaction(STORE, mode);
        var st = tr.objectStore(STORE);
        var out = fn(st);
        tr.oncomplete = function(){ res(out && "result" in out ? out.result : true); };
        tr.onerror = function(){ rej(tr.error); };
        tr.onabort = function(){ rej(tr.error || new Error("IndexedDB transaction aborted")); };
      });
    });
  }
  function put(key, value){ return run("readwrite", function(st){ return st.put(value, key); }); }
  function del(key){ return run("readwrite", function(st){ return st.delete(key); }); }
  function clear(){ return run("readwrite", function(st){ return st.clear(); }); }
  function get(key){
    return open().then(function(db){
      return new Promise(function(res, rej){
        var tr = db.transaction(STORE, "readonly");
        var r = tr.objectStore(STORE).get(key);
        r.onsuccess = function(){ res(r.result || null); };
        r.onerror = function(){ rej(r.error); };
      });
    });
  }
  function all(){
    return open().then(function(db){
      return new Promise(function(res, rej){
        var tr = db.transaction(STORE, "readonly");
        var out = {}, r = tr.objectStore(STORE).openCursor();
        r.onsuccess = function(){ var c = r.result; if (c) { out[c.key] = c.value; c.continue(); } else res(out); };
        r.onerror = function(){ rej(r.error); };
      });
    });
  }
  return { available: available, put: put, get: get, del: del, all: all, clear: clear };
})();
