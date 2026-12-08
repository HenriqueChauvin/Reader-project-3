// Telas: início, progresso (calendário e estatísticas), metas e configurações.
(function () {
  var E = CR.el, S = CR.settings, $ = function (i) { return document.getElementById(i); };
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  var ICON = {
    lib: '<path d="M4 5c3-1.5 6-1.5 8 0 2-1.5 5-1.5 8 0v13c-3-1.5-6-1.5-8 0-2-1.5-5-1.5-8 0Z"/><path d="M12 5v13"/>',
    prog: '<path d="M5 19V11M12 19V5M19 19v-5"/>',
    goals: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8"/>',
    set: '<path d="M4 7h16M4 12h16M4 17h16"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="17" r="2"/>'
  };
  var tot = function (b) { return b.order ? b.order.length : b.pages; };
  var fmtDay = function (k) { var p = k.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; };
  var isRead = function (d) { return d.ms >= 60000; };
  function sec(id, title) {
    var s = $(id); s.replaceChildren();
    var b = E('div', 'vbar'), bk = E('button', 'btn', '‹ Início'); bk.onclick = function () { CR.nav('home'); };
    b.append(bk, E('h2', '', title)); s.append(b); return s;
  }
  function panel(t) { var p = E('div', 'panel'); if (t) p.append(E('h3', '', t)); return p; }
  function stat(v, l) { var d = E('div', 'stat'); d.append(E('b', '', v), E('span', '', l)); return d; }

  async function home() {
    var s = $('v-home'); s.replaceChildren();
    var st = await CR.stats.load(), today = CR.day(), tm = (st.map[today] || {}).ms || 0, goal = S.get('goal'), h = new Date().getHours();
    s.append(E('h2', 'vh', h < 5 ? 'Boa madrugada' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'));
    var rec = st.books.filter(function (b) { return b.last; }).sort(function (a, b) { return b.last - a.last; })[0], hero = E('div', 'hero'), tx = E('div');
    if (rec) {
      var im = E('img'); im.src = rec.thumb; im.alt = '';
      var e = CR.tracker.eta(rec, tot(rec) - (rec.cur || 1)), bt = E('button', 'btn primary', 'Continuar lendo');
      bt.onclick = function () { CR.open(rec.id); };
      tx.append(E('h3', '', CR.title(rec)), E('p', '', Math.round((rec.cur || 1) / tot(rec) * 100) + '% lido' + (e == null ? '' : ' · faltam cerca de ' + CR.fmt(e))), bt);
      hero.append(im, tx);
    } else {
      var b2 = E('button', 'btn primary', 'Ir para a biblioteca'); b2.onclick = function () { CR.nav('lib'); };
      tx.append(E('h3', '', 'Comece pela sua biblioteca'), E('p', '', 'Adicione um PDF para começar a ler.'), b2); hero.append(tx);
    }
    s.append(hero);
    var str = CR.stats.streak(st.map, isRead), cs = E('div', 'cards');
    cs.append(stat(CR.fmt(tm), 'lidos hoje (meta de ' + goal + ' min)'), stat(str.cur + (str.cur === 1 ? ' dia' : ' dias'), 'de sequência lendo'), stat(String(st.books.length), st.books.length === 1 ? 'livro na biblioteca' : 'livros na biblioteca'));
    s.append(cs);
    var tl = E('div', 'tiles');
    [['lib', 'Biblioteca', st.books.length === 1 ? '1 livro' : st.books.length + ' livros'], ['prog', 'Progresso', 'calendário e estatísticas'], ['goals', 'Metas', 'meta diária de leitura'], ['set', 'Configurações', 'tema, efeitos e versão']].forEach(function (t) {
      var b = E('button', 'tile'), ic = E('span', 'ico'), x = E('span');
      ic.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[t[0]] + '</svg>';
      x.append(E('b', '', t[1]), E('small', '', t[2])); b.append(ic, x); b.onclick = function () { CR.nav(t[0]); }; tl.append(b);
    });
    s.append(tl);
  }

  var cal = { y: 0, m: 0, sel: null };
  async function prog() {
    var s = sec('v-prog', 'Progresso'), st = await CR.stats.load(), now = new Date();
    if (!cal.y) { cal.y = now.getFullYear(); cal.m = now.getMonth(); }
    var p = panel('Calendário'), holder = E('div'); p.append(holder); s.append(p);
    function draw() {
      holder.replaceChildren();
      var nv = E('div', 'calnav'), pv = E('button', 'btn', '‹'), nx = E('button', 'btn', '›');
      pv.setAttribute('aria-label', 'Mês anterior'); nx.setAttribute('aria-label', 'Próximo mês');
      pv.onclick = function () { cal.m--; if (cal.m < 0) { cal.m = 11; cal.y--; } cal.sel = null; draw(); };
      nx.onclick = function () { cal.m++; if (cal.m > 11) { cal.m = 0; cal.y++; } cal.sel = null; draw(); };
      nv.append(pv, E('b', '', MESES[cal.m] + ' de ' + cal.y), nx); holder.append(nv);
      var g = E('div', 'cal'); ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].forEach(function (w) { g.append(E('div', 'wd', w)); });
      var first = new Date(cal.y, cal.m, 1).getDay(), dim = new Date(cal.y, cal.m + 1, 0).getDate(), today = CR.day(), since = S.get('since'), gm = S.get('goal') * 60000, rd = 0, sum = 0;
      for (var i = 0; i < first; i++) g.append(E('div', 'empty'));
      for (var d = 1; d <= dim; d++) {
        var key = cal.y + '-' + ('0' + (cal.m + 1)).slice(-2) + '-' + ('0' + d).slice(-2), ms = (st.map[key] || {}).ms || 0, b = E('button', 'd', String(d)), c = '';
        if (ms >= 60000) { var r = ms / gm; c = 'read l' + (r < .5 ? 1 : r < 1 ? 2 : r < 1.5 ? 3 : 4); rd++; sum += ms; }
        else if (key > today) c = 'fut'; else if (key < since) c = 'pre'; else if (key < today) c = 'miss';
        if (key === today) c += ' today'; if (key === cal.sel) c += ' sel';
        b.className = 'd ' + c;
        b.setAttribute('aria-label', fmtDay(key) + (ms >= 60000 ? ': ' + CR.fmt(ms) : ''));
        (function (k) { b.onclick = function () { cal.sel = k; draw(); }; })(key);
        g.append(b);
      }
      holder.append(g, E('p', 'muted', rd + (rd === 1 ? ' dia lido' : ' dias lidos') + ' neste mês · ' + CR.fmt(sum)));
      var lg = E('div', 'legend');
      [['d read l3', 'lido'], ['d miss', 'não lido'], ['d pre', 'antes do primeiro uso']].forEach(function (x) { var i2 = E('i', x[0]); lg.append(i2, E('span', '', x[1])); });
      holder.append(lg);
      if (cal.sel) {
        var rec = st.map[cal.sel], txt;
        if (rec && rec.ms >= 1000) {
          txt = fmtDay(cal.sel) + ': ' + CR.fmt(rec.ms) + ' de leitura' + (rec.pg ? ', cerca de ' + rec.pg + ' páginas' : '') + '. ' +
            Object.keys(rec.bk || {}).map(function (id) { var bb = st.books.find(function (x) { return x.id === id; }); return (bb ? CR.title(bb) : 'Livro removido') + ' (' + CR.fmt(rec.bk[id]) + ')'; }).join(', ');
        } else txt = fmtDay(cal.sel) + ': nenhuma leitura registrada.';
        holder.append(E('p', 'seld', txt));
      }
    }
    draw();
    s.append(general(st), perBook(st));
  }
  function general(st) {
    var p = panel('Estatísticas gerais'), tm = 0, ss = 0, hr = new Array(24).fill(0), rd = st.days.filter(isRead);
    st.days.forEach(function (d) { tm += d.ms; ss += d.ss || 0; (d.hr || []).forEach(function (v, i) { hr[i] += v; }); });
    var best = st.days.reduce(function (a, d) { return !a || d.ms > a.ms ? d : a; }, null), str = CR.stats.streak(st.map, isRead), c = E('div', 'cards'), has = best && best.ms >= 1000;
    c.append(stat(CR.fmt(tm), 'tempo total de leitura'), stat(String(rd.length), 'dias de leitura'), stat(str.cur + ' / ' + str.best, 'sequência atual / maior (dias)'),
      stat(rd.length ? CR.fmt(tm / rd.length) : '—', 'média por dia lido'), stat(has ? CR.fmt(best.ms) : '—', 'dia mais longo' + (has ? ' (' + fmtDay(best.day) + ')' : '')), stat(String(ss), 'sessões de leitura'));
    p.append(c);
    var mx = Math.max.apply(null, hr);
    if (tm >= 60000 && mx > 0) {
      var ph = hr.indexOf(mx); p.append(E('p', 'muted', 'Você lê mais entre ' + ph + 'h e ' + (ph + 1) + 'h.'));
      var hb = E('div', 'hrs'); hr.forEach(function (v, i) { var b = E('i'); b.style.height = Math.max(2, v / mx * 60) + 'px'; b.title = i + 'h: ' + CR.fmt(v); hb.append(b); }); p.append(hb);
    }
    return p;
  }
  function perBook(st) {
    var p = panel('Por livro'), bs = st.books;
    if (!bs.length) { p.append(E('p', 'muted', 'Adicione um livro para ver as estatísticas dele.')); return p; }
    var sel = E('select'), out = E('div');
    bs.forEach(function (b) { var o = E('option', '', CR.title(b)); o.value = b.id; sel.append(o); });
    var rec = bs.filter(function (b) { return b.last; }).sort(function (a, b) { return b.last - a.last; })[0]; if (rec) sel.value = rec.id;
    p.append(sel, out);
    function draw() {
      out.replaceChildren();
      var b = bs.find(function (x) { return x.id === sel.value; }), t = tot(b), pt = b.pt || {}, ks = Object.keys(pt).filter(function (k) { return pt[k] >= 2000; });
      var avg = ks.length ? ks.reduce(function (a, k) { return a + Math.min(pt[k], 300000); }, 0) / ks.length : 0, e = CR.tracker.eta(b, t - (b.cur || 1));
      var dr = st.days.filter(function (d) { return (d.bk || {})[b.id] > 0; }).map(function (d) { return d.day; }).sort(), c = E('div', 'cards');
      c.append(stat(CR.fmt(b.ms || 0), 'tempo no livro'), stat(Math.round((b.cur || 1) / t * 100) + '%', 'lido (página ' + (b.cur || 1) + ' de ' + t + ')'),
        stat(e == null ? '—' : CR.fmt(e), 'estimativa para terminar'), stat(avg ? CR.fmt(avg) : '—', 'média por página'),
        stat(String(dr.length), 'dias lendo este livro'), stat(dr.length ? fmtDay(dr[0]) : '—', 'primeira leitura'));
      out.append(c);
      var top = ks.sort(function (a, b2) { return pt[b2] - pt[a]; }).slice(0, 5);
      if (top.length) { var ol = E('ol', 'top'); top.forEach(function (k) { ol.append(E('li', '', 'Página ' + k + ' do arquivo: ' + CR.fmt(pt[k]))); }); out.append(E('h4', '', 'Páginas em que você mais ficou'), ol); }
    }
    sel.onchange = draw; draw(); return p;
  }

  async function goals() {
    var s = sec('v-goals', 'Metas'), st = await CR.stats.load(), goal = S.get('goal'), gm = goal * 60000, today = CR.day(), tm = (st.map[today] || {}).ms || 0;
    var p = panel('Meta de hoje'), row = E('div', 'goalrow'), pc = Math.min(1, tm / gm), C = 2 * Math.PI * 52, ring = E('div', 'ring');
    ring.innerHTML = '<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="rb"/><circle cx="60" cy="60" r="52" class="rf" stroke-dasharray="' + C + '" stroke-dashoffset="' + C * (1 - pc) + '" transform="rotate(-90 60 60)"/></svg>';
    ring.append(E('b', '', Math.round(pc * 100) + '%'));
    var tx = E('div'), stp = E('div', 'step'), mn = E('button', 'btn', '−'), pl = E('button', 'btn', '+');
    mn.setAttribute('aria-label', 'Diminuir meta'); pl.setAttribute('aria-label', 'Aumentar meta');
    mn.onclick = function () { S.set('goal', Math.max(5, goal - 5)); goals(); };
    pl.onclick = function () { S.set('goal', Math.min(600, goal + 5)); goals(); };
    stp.append(E('span', 'muted', 'Meta diária'), mn, E('b', '', goal + ' min'), pl);
    tx.append(E('h3', '', tm >= gm ? 'Meta de hoje cumprida' : 'Faltam ' + Math.max(1, Math.ceil((gm - tm) / 60000)) + ' min'), E('p', 'muted', CR.fmt(tm) + ' lidos de ' + goal + ' min'), stp);
    row.append(ring, tx); p.append(row); s.append(p);
    var w = panel('Últimos 7 dias'), box = E('div', 'wk'), ds = [], mx = gm;
    for (var i = 6; i >= 0; i--) { var k = CR.addDays(today, -i), ms = (st.map[k] || {}).ms || 0; ds.push([k, ms]); mx = Math.max(mx, ms); }
    ds.forEach(function (x) {
      var col = E('div', 'col'), bar = E('i'), pr = x[0].split('-');
      bar.style.height = Math.max(2, x[1] / mx * 100) + 'px'; if (x[1] >= gm) bar.className = 'ok'; bar.title = fmtDay(x[0]) + ': ' + CR.fmt(x[1]);
      col.append(E('small', '', CR.min(x[1]) + ' min'), bar, E('small', '', DIAS[new Date(+pr[0], +pr[1] - 1, +pr[2]).getDay()])); box.append(col);
    });
    w.append(box, E('p', 'muted', 'Barras mais escuras: dias em que você cumpriu a meta.')); s.append(w);
    var g = CR.stats.streak(st.map, function (d) { return d.ms >= gm; }), ok = st.days.filter(function (d) { return d.ms >= gm; }).length, sp = panel('Constância'), cs = E('div', 'cards');
    cs.append(stat(String(g.cur), 'dias seguidos cumprindo a meta'), stat(String(g.best), 'maior sequência'), stat(String(ok), 'dias com meta cumprida')); sp.append(cs); s.append(sp);
  }

  function settings() {
    var s = sec('v-set', 'Configurações'), p = panel();
    function row(t, sm, ctl) { var r = E('div', 'row'), l = E('div'); l.append(E('b', '', t)); if (sm) l.append(E('small', '', sm)); r.append(l, ctl); p.append(r); }
    function sel(opts, val, cb) { var x = E('select'); opts.forEach(function (o) { var op = E('option', '', o[1]); op.value = o[0]; x.append(op); }); x.value = String(val); x.onchange = function () { cb(x.value); }; return x; }
    function chk(val, cb) { var x = E('input'); x.type = 'checkbox'; x.checked = val; x.onchange = function () { cb(x.checked); }; return x; }
    row('Tema', 'Automático segue o tema do Windows', sel([['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Escuro']], S.get('theme'), function (v) { S.set('theme', v); CR.applySettings(); }));
    row('Efeito de folhear', 'Animação de virar a página (modo duas páginas)', chk(S.get('flip'), function (v) { S.set('flip', v); CR.applySettings(); }));
    row('Capa sozinha', 'A primeira página aparece sozinha, como num livro fechado', chk(S.get('cover'), function (v) { S.set('cover', v); CR.applySettings(); }));
    row('Páginas na tela', 'Quantas páginas mostrar ao abrir um livro', sel([['2', 'Duas páginas'], ['1', 'Uma página']], S.get('mode'), function (v) { S.set('mode', +v); CR.applySettings(); }));
    row('Pausa por inatividade', 'Sem mexer por esse tempo, a contagem de leitura pausa', sel([['1', '1 minuto'], ['2', '2 minutos'], ['3', '3 minutos'], ['5', '5 minutos'], ['10', '10 minutos']], S.get('idle'), function (v) { S.set('idle', +v); }));
    s.append(p);
    var p2 = panel('Aplicativo'), vt = E('p', 'muted', 'Versão de desenvolvimento'), ub = E('button', 'btn', 'Verificar atualizações'), us = E('p', 'muted', ''), rb = E('button', 'btn danger', 'Zerar estatísticas de leitura');
    if (window.chauvin && window.chauvin.getVersion) window.chauvin.getVersion().then(function (v) { vt.textContent = 'Versão ' + v; });
    ub.onclick = async function () {
      if (!(window.chauvin && window.chauvin.checkUpdate)) { us.textContent = 'Disponível só no aplicativo instalado.'; return; }
      us.textContent = 'Verificando…';
      var r = await window.chauvin.checkUpdate();
      us.textContent = !r.ok ? 'Não foi possível verificar (' + r.error + ').' : (r.latest && r.latest !== r.current ? 'Há uma versão nova (' + r.latest + '). Ela será baixada em segundo plano.' : 'Você está na versão mais recente.');
    };
    rb.onclick = async function () {
      if (!confirm('Apagar o histórico, o calendário e o tempo por página? Seus livros e o ponto onde você parou serão mantidos.')) return;
      await CR.stats.reset(); settings();
    };
    p2.append(vt, ub, us, rb); s.append(p2);
  }

  // Menu do livro: resumo e marcações
  async function book(id) {
    var s = $('v-book'); s.replaceChildren();
    var b = await CR.db.req('meta', 'readonly', function (x) { return x.get(id); });
    if (!b) { CR.nav('lib'); return; }
    var ms = (await CR.db.req('marks', 'readonly', function (x) { return x.index('book').getAll(id); })) || [];
    var bar = E('div', 'vbar'), bk = E('button', 'btn', '‹ Biblioteca'); bk.onclick = function () { CR.nav('lib'); };
    bar.append(bk, E('h2', '', CR.title(b))); s.append(bar);
    var t = tot(b), e = CR.tracker.eta(b, t - (b.cur || 1)), hero = E('div', 'hero'), im = E('img'), tx = E('div'), cs = E('div', 'cards');
    im.src = b.thumb; im.alt = '';
    var bt = E('button', 'btn primary', b.last ? 'Continuar lendo' : 'Começar a ler'); bt.onclick = function () { CR.open(id); };
    cs.append(stat(Math.round((b.cur || 1) / t * 100) + '%', 'lido'), stat(CR.fmt(b.ms || 0), 'tempo no livro'), stat(e == null ? '—' : CR.fmt(e), 'para terminar'), stat(String(ms.length), ms.length === 1 ? 'marcação' : 'marcações'));
    tx.append(cs, bt); hero.append(im, tx); s.append(hero);
    var p = panel('Marcações'), f = 'all', chips = E('div', 'chips'), list = E('div', 'mlist'); p.append(chips, list); s.append(p);
    var cname = function (k) { return CR.MARK_COLORS.find(function (c) { return c.k === k; }) || CR.MARK_COLORS[0]; };
    function draw() {
      chips.replaceChildren(); list.replaceChildren();
      if (!ms.length) { list.append(E('p', 'muted', 'Você ainda não marcou nada neste livro. Abra o livro, toque em Marcar (ou aperte H) e arraste sobre o trecho.')); return; }
      var all = E('button', 'chip' + (f === 'all' ? ' on' : ''), 'Todas (' + ms.length + ')'); all.onclick = function () { f = 'all'; draw(); }; chips.append(all);
      CR.MARK_COLORS.forEach(function (c) {
        var n = ms.filter(function (m) { return m.color === c.k; }).length; if (!n) return;
        var ch = E('button', 'chip' + (f === c.k ? ' on' : '')), d = E('i', 'dot'); d.style.background = c.c; ch.append(d, document.createTextNode(c.n + ' (' + n + ')')); ch.onclick = function () { f = c.k; draw(); }; chips.append(ch);
      });
      ms.filter(function (m) { return f === 'all' || m.color === f; }).sort(function (a, c) { return a.page - c.page || a.created - c.created; }).forEach(function (m) {
        var it = E('div', 'mk'), img = E('img'), body = E('div', 'mt'), hd = E('div', 'mh'), dot = E('i', 'dot'), L = b.order ? b.order.indexOf(m.page) + 1 : m.page;
        img.src = m.img; img.alt = 'Trecho marcado'; dot.style.background = cname(m.color).c;
        hd.append(dot, E('b', '', L > 0 ? 'Página ' + L : 'Página ' + m.page + ' do arquivo (removida do livro)'), E('span', 'muted', fmtDay(CR.day(m.created))));
        var ta = E('textarea'); ta.placeholder = 'Adicionar uma anotação…'; ta.rows = 2; ta.value = m.note || '';
        ta.onchange = function () { m.note = ta.value; CR.db.req('marks', 'readwrite', function (x) { return x.put(m); }); };
        var row = E('div', 'dbtn'), go = E('button', 'btn', 'Ir para a página'), del = E('button', 'btn danger2', 'Excluir');
        go.onclick = function () { CR.open(id, { page: m.page, quick: true }); };
        del.onclick = async function () {
          if (!confirm('Excluir esta marcação?')) return;
          await CR.db.req('marks', 'readwrite', function (x) { return x.delete(m.id); });
          ms = ms.filter(function (x) { return x.id !== m.id; }); draw();
        };
        row.append(go, del); body.append(hd, ta, row); it.append(img, body); list.append(it);
      });
    }
    draw();
    var ik = (await CR.db.req('ink', 'readonly', function (x) { return x.index('book').getAll(id); })) || [];
    if (ik.length) {
      var ip = panel('Anotações à mão'), gr = E('div', 'inkgrid'); ip.append(gr); s.append(ip);
      ik.sort(function (a, c) { return a.page - c.page; }).forEach(function (r) {
        var it = E('div', 'ik'), im2 = E('img'), L = b.order ? b.order.indexOf(r.page) + 1 : r.page, row = E('div', 'dbtn'), go = E('button', 'btn', 'Ir para a página'), del = E('button', 'btn danger2', 'Apagar');
        im2.src = r.img || ''; im2.alt = 'Página com desenho';
        go.onclick = function () { CR.open(id, { page: r.page, quick: true }); };
        del.onclick = async function () { if (!confirm('Apagar os desenhos desta página?')) return; await CR.db.req('ink', 'readwrite', function (x) { return x.delete(r.id); }); it.remove(); };
        row.append(go, del);
        it.append(im2, E('b', '', (L > 0 ? 'Página ' + L : 'Página ' + r.page) + ' · ' + r.strokes.length + (r.strokes.length === 1 ? ' traço' : ' traços')), row); gr.append(it);
      });
    }
  }
  CR.views = { home: home, prog: prog, goals: goals, set: settings, book: book };
})();
