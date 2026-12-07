/* Our Diary · Supabase adapter
   Gives the app the same storage, file and live-room calls it uses inside Claude,
   backed by your own Supabase project. Loaded before the app script. */
(function () {
  'use strict';
  if (window.__ourHome) return;
  var CFG = window.OUR_DIARY || {}, CONF_KEY = 'our-diary-config';
  function valid(c) { return c && /^https:\/\/.+/.test(c.supabaseUrl || '') && (c.supabaseKey || '').length > 20; }
  if (!valid(CFG)) { try { var sv = JSON.parse(localStorage.getItem(CONF_KEY) || 'null'); if (valid(sv)) CFG = Object.assign({}, CFG, sv); } catch (e) {} }
  if (!valid(CFG)) {
    window.OUR_DIARY = null;
    if (CFG.setup !== false && !localStorage.getItem('our-diary-local')) addEventListener('DOMContentLoaded', showSetup);
    return;
  }
  window.OUR_DIARY = CFG;
  function showSetup() {
    var st = document.createElement('style');
    st.textContent = '.od-gate{position:fixed;inset:0;z-index:200;display:grid;place-items:center;padding:24px;overflow:auto;background:radial-gradient(circle at 20% 10%,#ffd1df,transparent 50%),radial-gradient(circle at 90% 90%,#e3d8ff,transparent 50%),#fff6f8;font-family:Figtree,system-ui,sans-serif;color:#4a2c3a}.od-card{width:min(380px,100%);background:#fff;border-radius:30px;padding:26px 22px 20px;box-shadow:0 20px 50px rgba(217,70,122,.18);display:flex;flex-direction:column;gap:10px;text-align:center}.od-h{font:700 28px/1.1 Fraunces,Georgia,serif;margin:0}.od-e{font-size:50px;line-height:1}.od-s{margin:0 0 4px;font-weight:600;font-size:14px;line-height:1.45;color:#8a6a78}.od-i{width:100%;box-sizing:border-box;min-height:48px;border-radius:16px;border:1px solid rgba(59,37,49,.16);background:#fff;padding:12px 14px;font:600 14px Figtree,system-ui,sans-serif;color:#4a2c3a;outline:none}.od-i:focus{border-color:#ff6f9f;box-shadow:0 0 0 3px rgba(255,111,159,.25)}.od-b{min-height:52px;border:0;border-radius:999px;background:#bf4f77;color:#fff;font:600 16px Figtree,system-ui,sans-serif;cursor:pointer}.od-b:disabled{opacity:.6}.od-l{border:0;background:none;color:#a07a8a;font:700 13px Figtree,system-ui,sans-serif;cursor:pointer;padding:6px}.od-hm{height:46px;border:0;border-radius:99px;background:#fff;color:#4a2c3a;font:800 14px Figtree,system-ui,sans-serif;cursor:pointer;box-shadow:inset 0 0 0 1.5px #f3d3e0}.od-err{min-height:18px;margin:0;font-weight:700;font-size:13px;color:#d6336c}';
    document.head.appendChild(st);
    var el = document.createElement('div'); el.className = 'od-gate';
    el.innerHTML = '<form class="od-card"><span class="od-e">🔗</span><h1 class="od-h">Connect our diary</h1><p class="od-s">Paste the two values from Supabase → Project Settings → API. You only do this once per phone.</p><input class="od-i" name="u" type="url" placeholder="Project URL (https://….supabase.co)" required autocomplete="off"><input class="od-i" name="k" type="text" placeholder="anon public key" required autocomplete="off"><input class="od-i" name="w" type="url" placeholder="Your diary website (optional, for updates)" autocomplete="off"><button class="od-b" type="submit">Connect</button><p class="od-err" role="alert"></p><button class="od-hm" type="button">🖥️ Use our own computer instead</button><button class="od-l" type="button">Skip, keep it only on this phone</button></form>';
    document.body.appendChild(el);
    var f = el.querySelector('form'), er = f.querySelector('.od-err'), btn = f.querySelector('.od-b');
    f.querySelector('.od-l').onclick = function () { localStorage.setItem('our-diary-local', '1'); el.remove(); };
    var hm = f.querySelector('.od-hm'); if (hm) { if (!window.ourHomeForm) hm.remove(); else hm.onclick = function () { el.style.display = 'none'; window.ourHomeForm(function () { el.style.display = ''; }); }; }
    f.onsubmit = function (e) {
      e.preventDefault(); var u = f.u.value.trim().replace(/\/+$/, ''), k = f.k.value.trim(); btn.disabled = true; er.textContent = '';
      if (u && !/^https?:\/\//.test(u)) u = 'https://' + u;
      /* someone typed our home computer's address here instead of a Supabase one: use it */
      var home = new Promise(function (ok) { var t = setTimeout(function () { ok(null); }, 6000); fetch(u + '/api/ping', { headers: { Authorization: 'Bearer ' + k.toLowerCase() } }).then(function (r) { return r.json().then(function (j) { return { s: r.status, j: j }; }); }).then(function (x) { clearTimeout(t); ok(x && x.j && (x.j.app === 'our-little-world' || x.j.error === 'wrong_key' || x.j.error === 'too_many_tries') ? x : null); }, function () { clearTimeout(t); ok(null); }); });
      home.then(function (x) {
        if (x) {
          btn.disabled = false;
          if (!x.j.authed) { er.textContent = x.s === 429 ? 'Too many tries. Wait 10 minutes 🙈' : 'That\'s our computer, but the key didn\'t work. Check it in ADDRESS.txt 🔑'; return; }
          localStorage.setItem('our-home-server', JSON.stringify({ url: u, key: k.toLowerCase(), mt: x.j.mt, rv: x.j.rv })); localStorage.removeItem('our-diary-local'); location.reload(); return;
        }
      fetch(u + '/auth/v1/settings', { headers: { apikey: k } }).then(function (r) {
        btn.disabled = false; if (!r.ok) { er.textContent = 'That URL or key didn\'t work. Check them again 🔍'; return; }
        var w = (f.w.value || '').trim().replace(/\/+$/, ''); localStorage.setItem(CONF_KEY, JSON.stringify({ supabaseUrl: u, supabaseKey: k, site: w })); if (w) localStorage.setItem('our-diary-site', JSON.stringify(w)); location.reload();
      }).catch(function () { btn.disabled = false; er.textContent = 'Couldn\'t reach that address. Check the URL and your internet 📶'; });
      });
    };
  }
  if (!window.supabase || !window.supabase.createClient) { console.error('[Our Diary] Supabase library failed to load'); window.OUR_DIARY = null; return; }

  var sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'our-diary-auth' } });
  var TABLE = 'docs', BUCKET = 'media', CACHE_KEY = 'our-diary-cache-v1';

  /* ---------- install prompt (Android / desktop Chrome) ---------- */
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); window.__bip = e; });
  if ('serviceWorker' in navigator && window.isSecureContext && !window.Capacitor) {
    addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }

  /* ---------- sign-in gate (one shared account for the two of you) ---------- */
  var session = null, authReady = null;
  function gate() {
    if (authReady) return authReady;
    authReady = sb.auth.getSession().then(function (r) {
      session = r.data && r.data.session;
      if (session) return session;
      return showSignIn();
    });
    return authReady;
  }
  function showSignIn() {
    return new Promise(function (resolve) {
      var css = document.createElement('style');
      css.textContent = '.od-gate{position:fixed;inset:0;z-index:200;display:grid;place-items:center;padding:24px;background:radial-gradient(circle at 20% 10%,#ffd1df,transparent 50%),radial-gradient(circle at 90% 90%,#e3d8ff,transparent 50%),#fff6f8;font-family:Figtree,system-ui,sans-serif;color:#4a2c3a}'
        + '.od-card{width:min(360px,100%);background:#fff;border-radius:30px;padding:28px 22px 22px;box-shadow:0 20px 50px rgba(217,70,122,.18);display:flex;flex-direction:column;gap:12px;text-align:center}'
        + '.od-h{font:700 30px/1.1 Fraunces,Georgia,serif;margin:0}.od-e{font-size:56px;line-height:1;animation:odB 1.2s ease-in-out infinite}@keyframes odB{50%{transform:scale(1.12)}}'
        + '.od-s{margin:0 0 4px;font-weight:600;font-size:14px;color:#8a6a78}'
        + '.od-i{width:100%;box-sizing:border-box;min-height:50px;border-radius:16px;border:1px solid rgba(59,37,49,.16);background:#fff;padding:12px 16px;font:600 16px Figtree,system-ui,sans-serif;color:#4a2c3a;outline:none}.od-i:focus{border-color:#ff6f9f;box-shadow:0 0 0 4px #ffe1ea}'
        + '.od-b{min-height:52px;border:0;border-radius:999px;background:#bf4f77;color:#fff;font:600 16px Figtree,system-ui,sans-serif;cursor:pointer;box-shadow:inset 0 1px 0 rgba(255,255,255,.2),0 8px 18px -8px rgba(191,79,119,.7)}.od-b:disabled{opacity:.6}'
        + '.od-err{min-height:18px;margin:0;font-weight:700;font-size:13px;color:#d6336c}';
      document.head.appendChild(css);
      var el = document.createElement('div'); el.className = 'od-gate';
      el.innerHTML = '<form class="od-card"><img class="od-e" src="icons/icon-192.png" alt="" style="width:88px;height:88px;border-radius:26px;box-shadow:0 10px 24px -8px rgba(176,48,106,.45)"><h1 class="od-h">Our Little World</h1><p class="od-s">Sign in once on this phone. After that it\'s just your PIN.</p>'
        + '<input class="od-i" type="email" autocomplete="username" placeholder="Our email" required>'
        + '<input class="od-i" type="password" autocomplete="current-password" placeholder="Our password" required>'
        + '<button class="od-b" type="submit">Open our diary</button><p class="od-err" role="alert"></p>' + (localStorage.getItem(CONF_KEY) ? '<button class="od-l" type="button" style="border:0;background:none;color:#a07a8a;font:700 12px Figtree,system-ui,sans-serif;cursor:pointer">Connected to the wrong project?</button>' : '') + '</form>';
      document.body.appendChild(el);
      var f = el.querySelector('form'), em = f.querySelectorAll('input')[0], pw = f.querySelectorAll('input')[1], btn = f.querySelector('button'), er = f.querySelector('.od-err');
      if (CFG.email) em.value = CFG.email;
      var chg = f.querySelector('.od-l'); if (chg) chg.onclick = function () { localStorage.removeItem(CONF_KEY); location.reload(); };
      f.addEventListener('submit', function (e) {
        e.preventDefault(); btn.disabled = true; er.textContent = '';
        sb.auth.signInWithPassword({ email: em.value.trim(), password: pw.value }).then(function (r) {
          btn.disabled = false;
          if (r.error) { er.textContent = r.error.message === 'Invalid login credentials' ? 'That email or password isn\'t right 🙈' : r.error.message; return; }
          session = r.data.session; el.remove(); resolve(session);
        }).catch(function () { btn.disabled = false; er.textContent = 'No connection. Try again 📶'; });
      });
    });
  }
  window.ourDiarySignOut = function () { sb.auth.signOut().finally(function () { try { localStorage.removeItem(CACHE_KEY); localStorage.removeItem(CONF_KEY); } catch (e) {} location.reload(); }); };

  /* ---------- helpers ---------- */
  function isObj(x) { return x && typeof x === 'object' && !Array.isArray(x); }
  function merge(a, b) { var o = Object.assign({}, a); Object.keys(b).forEach(function (k) { o[k] = isObj(b[k]) && isObj(o[k]) ? merge(o[k], b[k]) : b[k]; }); return o; }
  function err(code, msg) { var e = new Error(msg || code); e.code = code; return e; }
  function clone(x) { return x == null ? x : JSON.parse(JSON.stringify(x)); }

  /* ---------- documents: local mirror + live changes ---------- */
  var docs = new Map(), colSubs = {}, docSubs = {}, loaded = false, fromCache = false, started = null, lastSync = 0;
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
  function persist() { clearTimeout(saveT); saveT = setTimeout(function () { try { var o = {}; docs.forEach(function (v, k) { o[k] = v; }); localStorage.setItem(CACHE_KEY, JSON.stringify(o)); } catch (e) {} }, 400); }

  function fetchAll() {
    var all = [], step = 1000;
    function page(from) {
      return sb.from(TABLE).select('path,data').order('path').range(from, from + step - 1).then(function (r) {
        if (r.error) throw r.error;
        all = all.concat(r.data || []);
        return (r.data || []).length === step ? page(from + step) : all;
      });
    }
    return page(0).then(function (rows) {
      docs = new Map(); rows.forEach(function (r) { docs.set(r.path, r.data); });
      outbox.forEach(function (o) { if (o.op === 'set') docs.set(o.path, o.data); else if (o.op === 'del') docs.delete(o.path); else if (docs.has(o.path)) docs.set(o.path, merge(docs.get(o.path), o.data)); });
      loaded = true; fromCache = false; lastSync = Date.now(); persist(); emitAll();
    });
  }
  function startDocs() {
    if (started) return started;
    try { var c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'); if (c) { Object.keys(c).forEach(function (k) { docs.set(k, c[k]); }); fromCache = true; } } catch (e) {}
    started = gate().then(function () {
      var first = true;
      sb.channel('docs-live').on('postgres_changes', { event: '*', schema: 'public', table: TABLE }, function (pl) {
        if (pl.eventType === 'DELETE') { var p = pl.old && pl.old.path; if (p && docs.has(p)) { docs.delete(p); persist(); emitPath(p); } return; }
        var n = pl.new; if (!n || !n.path) return; docs.set(n.path, n.data); persist(); emitPath(n.path);
      }).subscribe(function (st) { if (st === 'SUBSCRIBED') { if (!first) fetchAll().catch(function () {}); first = false; } });
      document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && Date.now() - lastSync > 30000) fetchAll().catch(function () {}); });
      flush();
      return fetchAll();
    });
    return started;
  }
  function onSnap(store, key, cb, fail, snap) {
    var s = { cb: cb }; (store[key] = store[key] || []).push(s);
    if (fromCache || loaded) setTimeout(function () { cb(snap()); }, 0);
    startDocs().catch(function (e) { fail && fail(e); });
    return function () { store[key] = (store[key] || []).filter(function (x) { return x !== s; }); };
  }
  /* every change goes through send(); if the phone is offline it waits in an outbox and goes later */
  var OUT_KEY = 'our-diary-outbox', outbox = [];
  try { outbox = JSON.parse(localStorage.getItem(OUT_KEY) || '[]'); } catch (e) {}
  function saveOut() { try { localStorage.setItem(OUT_KEY, JSON.stringify(outbox)); } catch (e) {} }
  function isNet(e) { var m = String((e && (e.message || e.details)) || e || ''); return !navigator.onLine || /fetch|network|timeout|offline|load failed/i.test(m); }
  function exec(o) {
    var p = o.path.split('/');
    if (o.op === 'set') return sb.from(TABLE).upsert({ path: o.path, col: p[0], id: p[1], data: o.data, updated_at: new Date().toISOString() }).then(function (r) { if (r.error) throw r.error; });
    if (o.op === 'del') return sb.from(TABLE).delete().eq('path', o.path).then(function (r) { if (r.error) throw r.error; });
    return sb.rpc('doc_merge', { p_path: o.path, p_patch: o.data }).then(function (r) { if (r.error) throw r.error; if (r.data) { docs.set(o.path, r.data); persist(); emitPath(o.path); } });
  }
  var flushing = false;
  function flush() {
    if (flushing || !outbox.length || !navigator.onLine) return Promise.resolve();
    flushing = true;
    var o = outbox[0];
    return exec(o).then(function () { outbox.shift(); saveOut(); flushing = false; window.dispatchEvent(new CustomEvent('ourdiary-outbox', { detail: outbox.length })); return flush(); },
      function (e) { flushing = false; if (!isNet(e)) { outbox.shift(); saveOut(); console.warn('[Our Diary] dropped a change the server refused', e); return flush(); } });
  }
  addEventListener('online', function () { flush(); });
  setInterval(flush, 15000);
  function send(o) {
    if (outbox.length) { outbox.push(o); saveOut(); flush(); return Promise.resolve(); }
    return exec(o).catch(function (e) {
      if (isNet(e)) { outbox.push(o); saveOut(); window.dispatchEvent(new CustomEvent('ourdiary-outbox', { detail: outbox.length })); return; }
      throw e;
    });
  }
  window.ourDiaryOutbox = function () { return outbox.length; };
  function write(path, data) {
    docs.set(path, data); persist(); emitPath(path);
    return send({ op: 'set', path: path, data: data });
  }
  function docRef(path) {
    return {
      id: path.split('/')[1],
      onSnapshot: function (cb, fail) { return onSnap(docSubs, path, cb, fail, function () { return snapDoc(path); }); },
      set: function (data) { return write(path, clone(data)); },
      update: function (f) {
        var patch = clone(f), cur = docs.get(path);
        if (cur !== undefined) { docs.set(path, merge(cur, patch)); persist(); emitPath(path); }
        return send({ op: 'merge', path: path, data: patch }).catch(function (e) { if (e && e.code === 'P0002') throw err('invalid_argument', 'No such document'); throw e; });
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

  /* ---------- files (private bucket, short-lived signed links) ---------- */
  var urls = {}, pend = {}, waiters = {}, urlT = null;
  function flushUrls() {
    var ids = Object.keys(pend); pend = {}; if (!ids.length) return;
    sb.storage.from(BUCKET).createSignedUrls(ids, 60 * 60 * 24 * 6).then(function (r) {
      (r.data || []).forEach(function (x) { if (x && x.signedUrl) { urls[x.path] = { u: x.signedUrl, t: Date.now() }; } });
      ids.forEach(function (id) { (waiters[id] || []).forEach(function (w) { w(urls[id] ? urls[id].u : ''); }); delete waiters[id]; });
      if (assets.onUrl) assets.onUrl();
    }).catch(function () { ids.forEach(function (id) { (waiters[id] || []).forEach(function (w) { w(''); }); delete waiters[id]; }); });
  }
  function want(id) { pend[id] = 1; clearTimeout(urlT); urlT = setTimeout(function () { gate().then(flushUrls); }, 30); }
  var FRESH = 1000 * 60 * 60 * 24 * 5;
  var assets = {
    onUrl: null,
    upload: function (blob) {
      return gate().then(function () {
        var ext = ((blob.type || '').split('/')[1] || 'bin').replace('jpeg', 'jpg').replace(/[^a-z0-9]/g, '').slice(0, 5);
        var id = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)) + '.' + ext;
        return sb.storage.from(BUCKET).upload(id, blob, { contentType: blob.type || 'application/octet-stream', upsert: false }).then(function (r) {
          if (r.error) throw err('upload_failed', r.error.message);
          try { urls[id] = { u: URL.createObjectURL(blob), t: Date.now() + FRESH * 10 }; } catch (e) {}
          return { id: id };
        });
      });
    },
    delete: function (id) { delete urls[id]; return sb.storage.from(BUCKET).remove([id]).then(function () {}); },
    urlFor: function (id) { var c = urls[id]; if (c && Date.now() - c.t < FRESH) return c.u; want(id); return c ? c.u : ''; },
    urlForAsync: function (id) { var c = urls[id]; if (c && Date.now() - c.t < FRESH) return Promise.resolve(c.u); return new Promise(function (res) { (waiters[id] = waiters[id] || []).push(res); want(id); }); }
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

  /* ---------- live room: who's here, heartbeats, drawing ---------- */
  var roomP = null;
  function room() {
    if (roomP) return roomP;
    roomP = gate().then(function (sess) {
      var me = 'tab-' + Math.random().toString(36).slice(2, 10), state = null, ready = false, peersCb = [], subs = {};
      var ch = sb.channel('room-' + (sess && sess.user ? sess.user.id : 'us'), { config: { presence: { key: me }, broadcast: { self: false } } });
      ch.on('presence', { event: 'sync' }, function () {
        var ps = ch.presenceState(), peers = Object.keys(ps).map(function (k) { var a = ps[k], m = Object.assign({}, a[a.length - 1]); delete m.presence_ref; return { id: k, isMe: k === me, presence: m }; });
        peersCb.forEach(function (cb) { try { cb({ peers: peers }); } catch (e) {} });
      });
      (CFG.roomTopics || ['beat', 'draw', 'clear']).forEach(function (t) {
        ch.on('broadcast', { event: t }, function (m) { (subs[t] || []).forEach(function (cb) { try { cb({ data: m.payload, sameTab: false }); } catch (e) {} }); });
      });
      ch.subscribe(function (st) { if (st === 'SUBSCRIBED') { ready = true; if (state) ch.track(state); } });
      return {
        presence: function (s) { state = s; return ready ? ch.track(s) : Promise.resolve(); },
        onPeers: function (cb) { peersCb.push(cb); return function () { peersCb = peersCb.filter(function (x) { return x !== cb; }); }; },
        emit: function (t, data) { return ch.send({ type: 'broadcast', event: t, payload: data }); },
        on: function (t, cb) { (subs[t] = subs[t] || []).push(cb); return function () { subs[t] = (subs[t] || []).filter(function (x) { return x !== cb; }); }; }
      };
    });
    return roomP;
  }

  /* ---------- the same entry point the app uses inside Claude ---------- */
  window.claude = {
    use: function (name) {
      if (name === 'db') return gate().then(function () { return db; });
      if (name === 'assets') return Promise.resolve(assets);
      if (name === 'downloads') return Promise.resolve(downloads);
      if (name === 'room') return room();
      return Promise.resolve(null);
    }
  };
})();
