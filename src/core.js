// Base compartilhada: datas, formatação, banco de dados (IndexedDB v2) e configurações.
window.CR = window.CR || {};
(function () {
  var pad = function (x) { return ('0' + x).slice(-2); };
  CR.day = function (t) { var d = new Date(t || Date.now()); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  CR.addDays = function (k, n) { var p = k.split('-'); return CR.day(new Date(+p[0], +p[1] - 1, +p[2] + n).getTime()); };
  CR.min = function (ms) { return Math.round(ms / 60000); };
  CR.fmt = function (ms) {
    var m = Math.round(ms / 60000);
    if (m < 1) return ms >= 1000 ? 'menos de 1 min' : '0 min';
    var h = Math.floor(m / 60);
    return h ? h + ' h' + (m % 60 ? ' ' + pad(m % 60) + ' min' : '') : m + ' min';
  };
  CR.MARK_COLORS = [{ k: 'yellow', n: 'Amarelo', c: '#ffd60a' }, { k: 'green', n: 'Verde', c: '#30d158' }, { k: 'blue', n: 'Azul', c: '#64d2ff' }, { k: 'pink', n: 'Rosa', c: '#ff6fae' }, { k: 'orange', n: 'Laranja', c: '#ff9f0a' }];
  CR.el = function (t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };

  var dbp = new Promise(function (ok, no) {
    try {
      var r = indexedDB.open('chauvin-reading', 5);
      r.onupgradeneeded = function () {
        var d = r.result;
        if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('files')) d.createObjectStore('files');
        if (!d.objectStoreNames.contains('days')) d.createObjectStore('days', { keyPath: 'day' });
        if (!d.objectStoreNames.contains('marks')) d.createObjectStore('marks', { keyPath: 'id', autoIncrement: true }).createIndex('book', 'bookId');
        if (!d.objectStoreNames.contains('notes')) d.createObjectStore('notes', { keyPath: 'id', autoIncrement: true });
        if (!d.objectStoreNames.contains('ink')) d.createObjectStore('ink', { keyPath: 'id' }).createIndex('book', 'bookId');
      };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { no(r.error); };
    } catch (e) { no(e); }
  });
  function tx(names, mode, fn) {
    return dbp.then(function (d) {
      return new Promise(function (ok, no) {
        var t = d.transaction(names, mode), res = fn(function (n) { return t.objectStore(n); });
        t.oncomplete = function () { ok(res); };
        t.onerror = t.onabort = function () { no(t.error); };
      });
    });
  }
  CR.db = { tx: tx, req: function (st, mode, fn) { return tx([st], mode, function (s) { return fn(s(st)); }).then(function (r) { return r && r.result; }); } };

  var s = { goal: 20, idle: 3, theme: 'auto', flip: false, cover: true, mode: 2, since: null, markColor: 'yellow', name: 'Henrique' }, raw = null;
  try { raw = localStorage.getItem('chauvin:settings'); } catch (e) { /* ignora */ }
  if (raw) { try { Object.assign(s, JSON.parse(raw)); } catch (e) { /* ignora */ } }
  else { try { var ot = localStorage.getItem('leitor:theme'); if (ot) s.theme = ot; if (localStorage.getItem('leitor:flip') === '1') s.flip = true; } catch (e) { /* ignora */ } }
  if (!s.since) s.since = CR.day();
  function save() { try { localStorage.setItem('chauvin:settings', JSON.stringify(s)); } catch (e) { /* ignora */ } }
  save();
  CR.settings = { get: function (k) { return s[k]; }, set: function (k, v) { s[k] = v; save(); } };
})();
