/* Our Little World · home-server adapter
   Same storage, file and live-room calls the app uses inside Claude, backed by the
   small server running on your own computer. Everything is kept on the phone too,
   so the app works when the computer is off and catches up when it's back.
   Loaded before supa.js; when a home server is set up, supa.js stays out of the way. */
(function () {
  'use strict';
  var HK = 'our-home-server', CFG0 = window.OUR_DIARY || {};
  function saved() { try { return JSON.parse(localStorage.getItem(HK) || 'null'); } catch (e) { return null; } }
  function okConf(h) { return h && /^https?:\/\/.+/.test(h.url || '') && (h.key || '').length >= 8; }
  function clean(u) { u = String(u || '').trim().replace(/\/+$/, ''); if (u && !/^https?:\/\//.test(u)) u = 'https://' + u; return u; }

  /* ---------- the "use our computer" connect screen (opened from the setup screen) ---------- */
  window.ourHomeForm = function (back) {
    var st = document.createElement('style');
    st.textContent = '.oh-gate{position:fixed;inset:0;z-index:210;display:grid;place-items:center;padding:24px;overflow:auto;background:radial-gradient(circle at 20% 10%,#ffd1df,transparent 50%),radial-gradient(circle at 90% 90%,#d8f0ff,transparent 50%),#fff6f8;font-family:Figtree,system-ui,sans-serif;color:#4a2c3a}'
      + '.oh-card{width:min(380px,100%);background:#fff;border-radius:30px;padding:26px 22px 22px;box-shadow:0 24px 48px -24px rgba(194,24,91,.35);display:flex;flex-direction:column;gap:10px;text-align:center}'
      + '.oh-e{font-size:46px}.oh-h{margin:0;font:700 24px Fraunces,Georgia,serif}.oh-s{margin:0 0 4px;font-weight:700;font-size:14px;line-height:1.45;color:#8a6a7a}'
      + '.oh-i{width:100%;box-sizing:border-box;height:50px;border:0;border-radius:16px;padding:0 16px;background:#fff4f8;box-shadow:inset 0 0 0 1.5px #f3d3e0;font:700 15px Figtree,system-ui,sans-serif;color:#4a2c3a;outline:none}'
      + '.oh-i:focus{box-shadow:inset 0 0 0 2px #ff6f9f}.oh-b{height:52px;border:0;border-radius:99px;background:#bf4f77;color:#fff;font:600 16px Figtree,system-ui,sans-serif;cursor:pointer;box-shadow:0 10px 22px -10px rgba(224,69,123,.8)}'
      + '.oh-b:disabled{opacity:.6}.oh-err{min-height:18px;font-weight:800;font-size:13px;color:#c2185b}.oh-l{border:0;background:none;color:#8a6a7a;font:800 13px Figtree,system-ui,sans-serif;cursor:pointer;text-decoration:underline}';
    document.head.appendChild(st);
    var el = document.createElement('div'); el.className = 'oh-gate';
    el.innerHTML = '<form class="oh-card"><span class="oh-e">🖥️</span><h1 class="oh-h">Use our computer</h1>'
      + '<p class="oh-s">Everything stays on your own computer. Type the address and the key it shows. You only do this once per phone.</p>'
      + '<input class="oh-i" name="u" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Address, e.g. https://ours.share.zrok.io" required>'
      + '<input class="oh-i" name="k" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Key, e.g. abcd-efgh-jkmn-pqrs" required>'
      + '<div class="oh-err" role="alert"></div><button class="oh-b" type="submit">💗 Connect</button>'
      + (back ? '<button class="oh-l" type="button">← Back</button>' : '') + '</form>';
    document.body.appendChild(el);
    var f = el.querySelector('form'), er = f.querySelector('.oh-err'), btn = f.querySelector('.oh-b'), bk = f.querySelector('.oh-l');
    if (bk) bk.onclick = function () { el.remove(); back(); };
    if (/^https?:$/.test(location.protocol) && !/^(localhost|127\.)/.test(location.hostname)) {
      fetch(location.origin + '/api/ping').then(function (r) { return r.json(); }).then(function (j) { if (j && j.app === 'our-little-world' && !f.u.value) f.u.value = location.origin; }).catch(function () {});
    }
    f.onsubmit = function (e) {
      e.preventDefault(); var u = clean(f.u.value), k = f.k.value.trim().toLowerCase(); btn.disabled = true; er.textContent = '';
      fetch(u + '/api/ping', { headers: { Authorization: 'Bearer ' + k } }).then(function (r) { return r.json().then(function (j) { return { s: r.status, j: j }; }); }).then(function (x) {
        btn.disabled = false;
        if (x.s === 429) { er.textContent = 'Too many tries. Wait 10 minutes 🙈'; return; }
        if (x.s === 401) { er.textContent = 'That key didn\'t work. Check it again 🔑'; return; }
        if (!x.j || x.j.app !== 'our-little-world') { er.textContent = 'That address isn\'t our computer. Check it again 🔍'; return; }
        if (!x.j.authed) { er.textContent = 'That key didn\'t work. Check it again 🔑'; return; }
        localStorage.setItem(HK, JSON.stringify({ url: u, key: k, mt: x.j.mt, rv: x.j.rv }));
        localStorage.removeItem('our-diary-local'); location.reload();
      }).catch(function () { btn.disabled = false; er.textContent = 'Couldn\'t reach the computer. Is it on, and is the address right? 📶'; });
    };
  };

  var H = saved() || (okConf(CFG0.home) ? CFG0.home : null);
  if (!okConf(H)) return;
  H.url = clean(H.url);
  window.__ourHome = true;
  var CFG = Object.assign({}, CFG0, { home: H, mode: 'home' });
  window.OUR_DIARY = CFG;
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); window.__bip = e; });
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !window.Capacitor) {
    addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }

  /* ---------- helpers ---------- */
  function isObj(x) { return x && typeof x === 'object' && !Array.isArray(x); }
  function merge(a, b) { var o = Object.assign({}, a); Object.keys(b).forEach(function (k) { o[k] = isObj(b[k]) && isObj(o[k]) ? merge(o[k], b[k]) : b[k]; }); return o; }
  function err(code, msg) { var e = new Error(msg || code); e.code = code; return e; }
  function clone(x) { return x == null ? x : JSON.parse(JSON.stringify(x)); }
  function netErr(m) { var e = new Error('network: ' + (m || 'offline')); e.net = true; return e; }
  function api(path, o) {
    o = o || {};
    var ctl = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ctl) ctl.abort(); }, o.timeout || 20000);
    var h = Object.assign({ Authorization: 'Bearer ' + H.key }, o.headers || {});
    return fetch(H.url + path, { method: o.method || 'GET', headers: h, body: o.body, signal: ctl ? ctl.signal : undefined, cache: 'no-store' })
      .then(function (r) {
        clearTimeout(t);
        if (r.status === 401) { status(false, 'key'); throw err('wrong_key', 'The computer did not accept this phone\'s key'); }
        if (r.status >= 500 || r.status === 429) { lost(); throw netErr('server ' + r.status); }
        return r.json().then(function (j) { if (!r.ok) throw err(j && j.error || 'failed'); status(true); return j; }, function () { lost(); throw netErr('not our computer'); });
      }, function (e) { clearTimeout(t); lost(); throw netErr(e && e.message); });
  }
  function save() { try { localStorage.setItem(HK, JSON.stringify(H)); } catch (e) {} }
  /* the computer's address changes when it restarts; it posts the new one (signed with our key) and we pick it up */
  var rvAt = 0;
  function hmacHex(msg) {
    var te = new TextEncoder();
    return crypto.subtle.importKey('raw', te.encode(H.key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
      .then(function (k) { return crypto.subtle.sign('HMAC', k, te.encode(msg)); })
      .then(function (b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); });
  }
  function rediscover(force) {
    if (!H.rv || !window.crypto || !crypto.subtle || (!force && Date.now() - rvAt < 20000)) return Promise.resolve(false);
    rvAt = Date.now();
    return fetch('https://ntfy.sh/' + encodeURIComponent(H.rv) + '/json?poll=1&since=48h', { cache: 'no-store' }).then(function (r) { return r.text(); }).then(function (t) {
      var best = null;
      t.split('\n').forEach(function (l) { try { var m = JSON.parse(l); if (m && m.event === 'message' && m.message) { var j = JSON.parse(m.message); if (j && j.u && j.at && j.s && (!best || j.at > best.at)) best = j; } } catch (e) {} });
      if (!best || best.u === H.url || !/^https?:\/\/[^\s/]+$/.test(best.u)) return false;
      return hmacHex(best.u + '|' + best.at).then(function (sig) {
        if (sig !== best.s) return false;
        return fetch(best.u + '/api/ping', { headers: { Authorization: 'Bearer ' + H.key }, cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
          if (!j || !j.authed) return false;
          H.url = best.u; if (j.mt) { H.mt = mt = j.mt; } save(); rvAt = 0;
          window.dispatchEvent(new CustomEvent('ourdiary-home', { detail: { ok: true, moved: H.url } }));
          setTimeout(function () { liveFail = 0; flush(); sync(false).catch(function () {}); live(); if (assets.onUrl) assets.onUrl(); }, 50);
          return true;
        });
      });
    }).catch(function () { return false; });
  }
  var lostT = null;
  function lost() { status(false); clearTimeout(lostT); lostT = setTimeout(rediscover, 1500); }
  var online = null, lastOk = 0;
  function keyBanner() {
    if (document.querySelector('.oh-ban')) return;
    var b = document.createElement('button'); b.className = 'oh-ban';
    b.style.cssText = 'position:fixed;left:50%;bottom:calc(96px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:150;border:0;border-radius:99px;padding:12px 18px;background:#4a2c3a;color:#fff;font:800 14px Figtree,system-ui,sans-serif;box-shadow:0 12px 24px -12px rgba(0,0,0,.6);cursor:pointer;max-width:92vw';
    b.textContent = '🖥️ Our computer has a new key. Tap to reconnect';
    b.onclick = function () { b.remove(); window.ourHomeForm(function () {}); };
    document.body.appendChild(b);
  }
  function status(ok, why) {
    if (why === 'key') keyBanner();
    if (ok) lastOk = Date.now();
    if (online === ok && !why) return; online = ok;
    window.dispatchEvent(new CustomEvent('ourdiary-home', { detail: { ok: ok, why: why || '', at: lastOk } }));
  }
  window.ourHomeStatus = function () { return { ok: online, at: lastOk, url: H.url, pending: outbox.length, synced: lastSync }; };
  window.ourHomeFind = function () { return rediscover(true); };
  window.ourDiarySignOut = function () {
    if (outbox.length && !confirm(outbox.length + ' changes have not reached our computer yet. Disconnect anyway?')) return;
    try { localStorage.removeItem(HK); localStorage.removeItem(CACHE_KEY); localStorage.removeItem(SEQ_KEY); localStorage.removeItem(OUT_KEY); } catch (e) {} location.reload();
  };

  /* ---------- documents: full copy on the phone + live changes from the computer ---------- */
  var CACHE_KEY = 'our-home-cache-v1', SEQ_KEY = 'our-home-seq', OUT_KEY = 'our-home-outbox';
  var docs = new Map(), colSubs = {}, docSubs = {}, loaded = false, fromCache = false, started = null, seq = 0, lastSync = 0;
  try { seq = +localStorage.getItem(SEQ_KEY) || 0; } catch (e) {}
  function colOf(path) { return path.split('/')[0]; }
  function snapCol(c) {
    var arr = []; docs.forEach(function (v, p) { if (colOf(p) === c) arr.push({ id: p.split('/')[1], data: (function (d) { return function () { return clone(d); }; })(v) }); });
    return { docs: arr, metadata: { fromCache: fromCache } };
  }
  function snapDoc(p) { var v = docs.get(p); return { id: p.split('/')[1], exists: v !== undefined, data: function () { return clone(v); }, metadata: { fromCache: fromCache } }; }
  function emitCol(c) { (colSubs[c] || []).forEach(function (s) { try { s.cb(snapCol(c)); } catch (e) { console.error(e); } }); }
  function emitDoc(p) { (docSubs[p] || []).forEach(function (s) { try { s.cb(snapDoc(p)); } catch (e) { console.error(e); } }); }
  function emitPath(p) { emitCol(colOf(p)); emitDoc(p); }
  function emitAll() { Object.keys(colSubs).forEach(emitCol); Object.keys(docSubs).forEach(emitDoc); }
  var saveT = null;
  function persist() { clearTimeout(saveT); saveT = setTimeout(function () { try { var o = {}; docs.forEach(function (v, k) { o[k] = v; }); localStorage.setItem(CACHE_KEY, JSON.stringify(o)); localStorage.setItem(SEQ_KEY, String(seq)); } catch (e) {} }, 400); }
  function overlayOutbox(paths) {
    outbox.forEach(function (o) { if (o.op === 'set') docs.set(o.path, o.data); else if (o.op === 'del') docs.delete(o.path); else if (docs.has(o.path)) docs.set(o.path, merge(docs.get(o.path), o.data)); if (paths) paths[o.path] = 1; });
  }
  function applyChanges(r) {
    var paths = {};
    if (r.full) { docs = new Map(); }
    (r.docs || []).forEach(function (x) { if (x.x) docs.delete(x.p); else docs.set(x.p, x.d); paths[x.p] = 1; });
    if (r.full || (r.docs || []).length) overlayOutbox(paths);
    seq = r.seq || seq; loaded = true; fromCache = false; lastSync = Date.now(); persist();
    if (r.full) emitAll();
    else { var cols = {}; Object.keys(paths).forEach(function (p) { cols[colOf(p)] = 1; emitDoc(p); }); Object.keys(cols).forEach(emitCol); }
  }
  var syncing = null;
  function sync(full) {
    if (syncing) return syncing;
    syncing = api('/api/docs?since=' + (full || !seq ? 0 : seq), { timeout: 60000 }).then(function (r) {
      syncing = null;
      if (!full && seq && r.seq < seq) return sync(true);
      applyChanges(r);
      window.dispatchEvent(new CustomEvent('ourdiary-synced', { detail: { at: lastSync } }));
    }, function (e) { syncing = null; throw e; });
    return syncing;
  }
  window.ourHomeSync = function () { return Promise.all([flush(), sync(false)]); };
  var liveOn = false, liveFail = 0;
  function live() {
    if (liveOn || document.visibilityState === 'hidden') return;
    liveOn = true;
    api('/api/live?since=' + seq, { timeout: 34000 }).then(function (r) {
      liveOn = false; liveFail = 0;
      if (seq && r.seq < seq) return sync(true).then(live, live);
      if ((r.docs || []).length) applyChanges(r);
      live();
    }, function (e) {
      liveOn = false; liveFail++;
      if (e && e.code === 'wrong_key') return;
      setTimeout(live, Math.min(300000, [5000, 15000, 30000, 60000, 120000][Math.min(4, liveFail - 1)] || 300000));
    });
  }
  function startDocs() {
    if (started) return started;
    try { var c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'); if (c) { Object.keys(c).forEach(function (k) { docs.set(k, c[k]); }); fromCache = true; } } catch (e) {}
    if (!fromCache) seq = 0;
    var first = sync(!fromCache).then(function () { live(); }, function (e) {
      setTimeout(live, 5000);
      if (fromCache) return;
      if (e && e.code === 'wrong_key') throw e;
      loaded = true; fromCache = true; emitAll();
    });
    started = fromCache ? Promise.resolve() : first;
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { flush(); if (Date.now() - lastSync > 20000) sync(false).catch(function () {}); live(); } });
    addEventListener('online', function () { flush(); sync(false).catch(function () {}); live(); });
    /* automatic catch-up every hour, even if nothing else woke it up */
    setInterval(function () { flush(); sync(false).catch(function () {}); live(); }, 3600000);
    flush();
    return started;
  }
  function onSnap(store, key, cb, fail, snap) {
    var s = { cb: cb }; (store[key] = store[key] || []).push(s);
    if (fromCache || loaded) setTimeout(function () { cb(snap()); }, 0);
    startDocs().then(function () { if (!fromCache && loaded) {} }, function (e) { fail && fail(e); });
    return function () { store[key] = (store[key] || []).filter(function (x) { return x !== s; }); };
  }

  /* every change goes into an outbox first if the computer can't be reached, then goes when it can */
  var outbox = [];
  try { outbox = JSON.parse(localStorage.getItem(OUT_KEY) || '[]'); } catch (e) {}
  function saveOut() { try { localStorage.setItem(OUT_KEY, JSON.stringify(outbox)); } catch (e) {} window.dispatchEvent(new CustomEvent('ourdiary-outbox', { detail: outbox.length })); }
  var flushing = null, flushFail = 0, flushT = null;
  function flush() {
    if (flushing) return flushing;
    if (!outbox.length) return Promise.resolve();
    var batch = outbox.slice(0, 50);
    flushing = api('/api/ops', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ops: batch }), timeout: 30000 }).then(function (r) {
      flushing = null; flushFail = 0;
      var redo = [];
      (r.out || []).forEach(function (res, i) { var o = batch[i]; if (res && res.data && o) { docs.set(o.path, res.data); emitPath(o.path); }
        if (res && res.err === 'missing' && o && o.op === 'merge' && docs.has(o.path)) redo.push({ op: 'set', path: o.path, data: docs.get(o.path) });
        else if (res && res.err) console.warn('[Our Little World] the computer skipped a change', o && o.path, res.err); });
      outbox.splice(0, batch.length); Array.prototype.unshift.apply(outbox, redo); saveOut(); persist();
      if (r.seq && r.seq > seq + batch.length) sync(false).catch(function () {}); else if (r.seq) { seq = Math.max(seq, r.seq); persist(); }
      return flush();
    }, function (e) {
      flushing = null; flushFail++;
      if (e && e.code === 'wrong_key') return;
      clearTimeout(flushT); flushT = setTimeout(flush, Math.min(300000, 5000 * Math.pow(2, Math.min(6, flushFail - 1))));
    });
    return flushing;
  }
  function send(o) {
    if (outbox.length || flushing) { outbox.push(o); saveOut(); flush(); return Promise.resolve(); }
    return api('/api/ops', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ops: [o] }) }).then(function (r) {
      var res = (r.out || [])[0] || {};
      if (res.err === 'missing' && o.op === 'merge') throw err('invalid_argument', 'No such document');
      if (res.data) { docs.set(o.path, res.data); persist(); emitPath(o.path); }
      if (r.seq) { if (r.seq === seq + 1) { seq = r.seq; persist(); } else sync(false).catch(function () {}); }
    }, function (e) {
      if (e && e.net) { outbox.push(o); saveOut(); clearTimeout(flushT); flushT = setTimeout(flush, 5000); return; }
      throw e;
    });
  }
  window.ourDiaryOutbox = function () { return outbox.length; };
  function write(path, data) { docs.set(path, data); persist(); emitPath(path); return send({ op: 'set', path: path, data: data }); }
  function docRef(path) {
    return {
      id: path.split('/')[1],
      onSnapshot: function (cb, fail) { return onSnap(docSubs, path, cb, fail, function () { return snapDoc(path); }); },
      set: function (data) { return write(path, clone(data)); },
      update: function (f) {
        var patch = clone(f), cur = docs.get(path);
        if (cur === undefined) return Promise.reject(err('invalid_argument', 'No such document'));
        docs.set(path, merge(cur, patch)); persist(); emitPath(path);
        return send({ op: 'merge', path: path, data: patch });
      },
      delete: function () { docs.delete(path); persist(); emitPath(path); return send({ op: 'del', path: path }); },
      get: function () { return startDocs().then(function () { return snapDoc(path); }); }
    };
  }
  var db = {
    collection: function (c) {
      return {
        doc: function (id) { return docRef(c + '/' + id); },
        onSnapshot: function (cb, fail) { return onSnap(colSubs, c, cb, fail, function () { return snapCol(c); }); }
      };
    },
    doc: function (path) { return docRef(path); }
  };

  /* ---------- files: photos, clips, voice notes, books ---------- */
  var mt = H.mt || '', blobs = {};
  function mediaUrl(id) { return H.url + '/api/media/' + encodeURIComponent(id) + '?t=' + mt; }
  if (!mt || !H.rv) api('/api/ping').then(function (j) { if (j && j.mt) { var ch = mt !== j.mt; mt = j.mt; H.mt = mt; if (j.rv) H.rv = j.rv; save(); if (ch && assets.onUrl) assets.onUrl(); } }).catch(function () {});
  var assets = {
    onUrl: null,
    upload: function (blob) {
      var ext = ((blob.type || '').split('/')[1] || 'bin').split(';')[0].replace('jpeg', 'jpg').replace('quicktime', 'mov').replace(/[^a-z0-9]/g, '').slice(0, 5);
      return api('/api/media', { method: 'POST', headers: { 'Content-Type': blob.type || 'application/octet-stream', 'X-Ext': ext }, body: blob, timeout: 600000 }).then(function (r) {
        if (!r || !r.id) throw err('upload_failed');
        try { blobs[r.id] = URL.createObjectURL(blob); } catch (e) {}
        return { id: r.id };
      }, function (e) { if (e && e.net) throw err('upload_failed', 'Our computer isn\'t reachable right now. Try again when it\'s on 🖥️'); throw e; });
    },
    delete: function (id) { delete blobs[id]; return api('/api/media/' + encodeURIComponent(id), { method: 'DELETE' }).then(function () {}, function () {}); },
    urlFor: function (id) { return blobs[id] || (mt ? mediaUrl(id) : ''); },
    urlForAsync: function (id) { return Promise.resolve(assets.urlFor(id)); }
  };

  /* ---------- downloads ---------- */
  function b64Of(blob) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1] || ''); }; r.onerror = no; r.readAsDataURL(blob); }); }
  function nativeSave(SV, blob, name, share) {
    var STEP = 786432, id;
    return SV.begin({}).then(function (r) { id = r.id; var i = 0;
      function next() { if (i >= blob.size) return SV.end({ id: id, name: name, mime: blob.type || 'application/octet-stream', share: !!share });
        var part = blob.slice(i, i + STEP); i += STEP; return b64Of(part).then(function (b) { return SV.chunk({ id: id, data: b }); }).then(next); }
      return next(); })
      .then(function (r) { if (r && r.saved && window.__app) window.__app.toast('Saved to your gallery 📲 Our Little World'); });
  }
  var downloads = {
    save: function (o) {
      var C = window.Capacitor, SV = C && C.isNativePlatform && C.isNativePlatform() && ((C.Plugins && C.Plugins.Saver) || (C.registerPlugin && C.registerPlugin('Saver')));
      if (SV && /android/i.test(navigator.userAgent)) return nativeSave(SV, o.data, o.filename, o.share);
      var file = o.data instanceof File ? o.data : new File([o.data], o.filename, { type: o.data.type });
      if (navigator.canShare && navigator.canShare({ files: [file] }) && /android|iphone|ipad/i.test(navigator.userAgent)) return navigator.share({ files: [file], title: o.filename }).catch(function () {});
      var a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = o.filename; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); return Promise.resolve();
    }
  };

  /* ---------- live room: who's here, heartbeats, drawing together ---------- */
  var roomP = null;
  function room() {
    if (roomP) return roomP;
    var me = 'tab-' + Math.random().toString(36).slice(2, 10), state = null, peersCb = [], subs = {}, n = 0, pv = 0, polling = false, lastPeers = '';
    function tellPeers(list) {
      var key = JSON.stringify(list); if (key === lastPeers) return; lastPeers = key;
      var peers = list.map(function (p) { return { id: p.id, isMe: p.id === me, presence: p.presence || {} }; });
      peersCb.forEach(function (cb) { try { cb({ peers: peers }); } catch (e) {} });
    }
    function poll() {
      if (polling || document.visibilityState === 'hidden') return; polling = true;
      api('/api/room/poll?me=' + me + '&since=' + n + '&pv=' + pv, { timeout: 26000 }).then(function (r) {
        polling = false;
        if (!n && r.n) n = r.n - (r.events || []).length;
        (r.events || []).forEach(function (e) { n = Math.max(n, e.n); (subs[e.t] || []).forEach(function (cb) { try { cb({ data: e.data, sameTab: false }); } catch (x) {} }); });
        n = Math.max(n, r.n || 0); pv = r.pv || pv; tellPeers(r.peers || []);
        poll();
      }, function () { polling = false; setTimeout(poll, 8000); });
    }
    function beat() { if (state && document.visibilityState !== 'hidden') api('/api/room/presence', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ me: me, state: state }) }).then(function (r) { tellPeers(r.peers || []); }, function () {}); }
    setInterval(beat, 25000);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState !== 'hidden') { beat(); poll(); }
    });
    roomP = Promise.resolve({
      presence: function (s) { state = s; beat(); poll(); return Promise.resolve(); },
      onPeers: function (cb) { peersCb.push(cb); poll(); return function () { peersCb = peersCb.filter(function (x) { return x !== cb; }); }; },
      emit: function (t, data) { return api('/api/room/emit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ me: me, t: t, data: data }) }).then(function () {}, function () {}); },
      on: function (t, cb) { (subs[t] = subs[t] || []).push(cb); poll(); return function () { subs[t] = (subs[t] || []).filter(function (x) { return x !== cb; }); }; }
    });
    return roomP;
  }

  /* ---------- the same entry point the app uses inside Claude ---------- */
  window.claude = {
    use: function (name) {
      if (name === 'db') return Promise.resolve(db);
      if (name === 'assets') return Promise.resolve(assets);
      if (name === 'downloads') return Promise.resolve(downloads);
      if (name === 'room') return room();
      return Promise.resolve(null);
    }
  };
})();
