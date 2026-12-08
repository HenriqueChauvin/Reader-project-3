// Registro do tempo de leitura (por livro, por página e por dia) e cálculo de estatísticas.
(function () {
  var cm = null, pages = [], pend = null, lastT = Date.now(), lastAct = Date.now(), lastFlush = Date.now(), inS = false, visit = 0, vpages = [];
  var z = function () { return new Array(24).fill(0); };
  ['mousemove', 'pointermove', 'keydown', 'pointerdown', 'wheel', 'touchstart'].forEach(function (e) {
    addEventListener(e, function () { lastAct = Date.now(); }, { passive: true, capture: true });
  });
  function newPend(day) { return { day: day, ms: 0, pg: 0, ss: 0, hr: z() }; }
  function flush() {
    if (!cm || !pend || (!pend.ms && !pend.pg && !pend.ss)) return Promise.resolve();
    var p = pend, b = cm; pend = null; lastFlush = Date.now();
    return CR.db.tx(['meta', 'days'], 'readwrite', function (s) {
      var g = s('days').get(p.day);
      g.onsuccess = function () {
        var r = g.result || { day: p.day, ms: 0, pg: 0, ss: 0, bk: {}, hr: z() };
        r.ms += p.ms; r.pg += p.pg; r.ss += p.ss; r.bk[b.id] = (r.bk[b.id] || 0) + p.ms;
        for (var i = 0; i < 24; i++) r.hr[i] += p.hr[i];
        s('days').put(r);
      };
      s('meta').put(b);
    }).catch(function () { /* ignora */ });
  }
  setInterval(function () {
    var now = Date.now(), dt = Math.min(now - lastT, 2500); lastT = now;
    if (!cm || !pages.length || document.hidden || !document.hasFocus()) return;
    if (now - lastAct > CR.settings.get('idle') * 60000) { inS = false; return; }
    var day = CR.day(now);
    if (pend && pend.day !== day) flush();
    if (!pend) pend = newPend(day);
    if (!inS) { inS = true; pend.ss++; }
    cm.ms = (cm.ms || 0) + dt;
    var sh = dt / pages.length;
    pages.forEach(function (p) { cm.pt[p] = (cm.pt[p] || 0) + sh; });
    pend.ms += dt; pend.hr[new Date(now).getHours()] += dt; visit += dt;
    if (now - lastFlush > 15000) flush();
  }, 1000);
  document.addEventListener('visibilitychange', function () { if (document.hidden) flush(); });
  addEventListener('beforeunload', flush);

  function countVisit() {
    if (visit >= 8000 && vpages.length) { if (!pend) pend = newPend(CR.day()); pend.pg += vpages.length; }
    visit = 0;
  }
  CR.tracker = {
    begin: function (c) { cm = c; cm.pt = cm.pt || {}; cm.ms = cm.ms || 0; pages = []; vpages = []; visit = 0; inS = false; lastAct = Date.now(); },
    setPages: function (a) { countVisit(); vpages = a; pages = a; },
    end: function () { countVisit(); var p = flush(); cm = null; pages = []; vpages = []; return p; },
    // Estimativa de tempo restante: média entre a mediana e a média do tempo por página (páginas paradas por mais de 5 min contam 5 min).
    eta: function (b, remain) {
      if (!b || remain <= 0) return null;
      var v = Object.keys(b.pt || {}).map(function (k) { return Math.min(b.pt[k], 300000); }).filter(function (x) { return x >= 2000; }).sort(function (a, c) { return a - c; });
      if (v.length < 5) return null;
      var med = v[v.length >> 1], avg = v.reduce(function (a, c) { return a + c; }, 0) / v.length;
      return (med + avg) / 2 * remain;
    }
  };
  CR.stats = {
    load: async function () {
      var days = (await CR.db.req('days', 'readonly', function (s) { return s.getAll(); })) || [];
      var books = (await CR.db.req('meta', 'readonly', function (s) { return s.getAll(); })) || [];
      var map = {}; days.forEach(function (d) { map[d.day] = d; });
      return { days: days, map: map, books: books };
    },
    streak: function (map, pred) {
      var today = CR.day(), k = today;
      if (!(map[k] && pred(map[k]))) k = CR.addDays(today, -1);
      var cur = 0; while (map[k] && pred(map[k])) { cur++; k = CR.addDays(k, -1); }
      var best = 0, run = 0, prev = null;
      Object.keys(map).sort().forEach(function (d) {
        if (pred(map[d])) { run = (prev && CR.addDays(prev, 1) === d) ? run + 1 : 1; prev = d; best = Math.max(best, run); }
      });
      return { cur: cur, best: Math.max(best, cur) };
    },
    reset: function () {
      return CR.db.tx(['days', 'meta'], 'readwrite', function (s) {
        s('days').clear();
        var g = s('meta').getAll();
        g.onsuccess = function () { g.result.forEach(function (b) { delete b.pt; b.ms = 0; s('meta').put(b); }); };
      });
    }
  };
})();
