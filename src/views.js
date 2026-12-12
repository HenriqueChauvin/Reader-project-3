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
    var b = E('div', 'vbar'); b.append(E('h2', '', title)); s.append(b); return s;
  }
  function panel(t) { var p = E('div', 'panel'); if (t) p.append(E('h3', '', t)); return p; }
  function stat(v, l) { var d = E('div', 'stat'); d.append(E('b', '', v), E('span', '', l)); return d; }


  // ===== Estrutura: barra lateral, busca no topo e tema =====
  var IC = {
    home: '<path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4v-5h-6v5H5a1 1 0 0 1-1-1z"/>', lib: ICON.lib, prog: ICON.prog, goals: ICON.goals, set: ICON.set,
    fav: '<path d="m12 4 2.4 5 5.4.7-4 3.8 1 5.4-4.8-2.6-4.8 2.6 1-5.4-4-3.8 5.4-.7z"/>',
    notes: '<path d="M7 4h7l4 4v12H7z"/><path d="M14 4v4h4M10 13h5M10 16h5"/>',
    explore: '<circle cx="12" cy="12" r="8"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4-4"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', play: '<path d="m8 5 11 7-11 7z"/>', arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', chev: '<path d="m9 6 6 6-6 6"/>',
    bolt: '<path d="M13 3 5 13h6l-1 8 8-10h-6z"/>', trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 20h6"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>',
    dots: '<circle cx="6" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18" cy="12" r="1.4"/>'
  };
  function ico(n, cls) { var s = E('span', cls || 'i'); s.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + IC[n] + '</svg>'; return s; }
  var isDark = function () { var t = S.get('theme'); return t === 'auto' ? matchMedia('(prefers-color-scheme: dark)').matches : t === 'dark'; };
  var NAV = [['home', 'Início'], ['lib', 'Biblioteca'], ['explore', 'Explorar'], ['prog', 'Estatísticas'], ['goals', 'Metas'], ['fav', 'Favoritos'], ['notes', 'Caderno de leitura'], ['set', 'Configurações']];
  var shell = {};
  function buildShell() {
    var sd = $('side'); sd.replaceChildren();
    var br = E('div', 'brandrow'), lg = E('span', 'logo'); lg.append(ico('lib')); br.append(lg, E('b', '', 'Akademia')); sd.append(br);
    var nv = E('nav', 'snav'); shell.btn = {};
    NAV.forEach(function (n) { var b = E('button', 'sbtn'); b.append(ico(n[0]), E('span', 'lbl', n[1])); b.onclick = function () { CR.nav(n[0]); }; shell.btn[n[0]] = b; nv.append(b); });
    sd.append(nv, E('div', 'grow'));
    var pf = E('button', 'profile'); shell.av = E('span', 'av'); shell.nm = E('span', 'lbl nm'); pf.append(shell.av, shell.nm, ico('chev', 'i chv')); pf.onclick = function () { CR.nav('set'); }; sd.append(pf);
    var dk = E('label', 'dark'); shell.sw = E('input'); shell.sw.type = 'checkbox'; shell.sw.className = 'sw'; shell.sw.setAttribute('aria-label', 'Modo escuro');
    shell.sw.onchange = function () { S.set('theme', shell.sw.checked ? 'dark' : 'light'); CR.applySettings(); };
    dk.append(ico('moon'), E('span', 'lbl', 'Modo escuro'), shell.sw); sd.append(dk);
    var tb = $('topbar'); tb.replaceChildren();
    var sr = E('label', 'search'), q = E('input'); q.id = 'q'; q.type = 'search'; q.placeholder = 'Buscar na sua biblioteca...'; q.setAttribute('aria-label', 'Buscar na sua biblioteca'); sr.append(ico('search'), q);
    shell.th = E('button', 'round'); shell.th.setAttribute('aria-label', 'Alternar tema'); shell.th.onclick = function () { S.set('theme', isDark() ? 'light' : 'dark'); CR.applySettings(); };
    tb.append(sr, shell.th); CR.syncShell();
  }
  CR.syncShell = function () {
    if (!shell.btn) return;
    var nm = S.get('name') || ''; shell.av.textContent = nm ? nm.charAt(0).toUpperCase() : '?'; shell.nm.textContent = nm || 'Definir nome';
    shell.sw.checked = isDark(); shell.th.replaceChildren(ico(isDark() ? 'sun' : 'moon'));
  };
  CR.syncNav = function (v) { var k = v === 'book' ? 'lib' : v; Object.keys(shell.btn).forEach(function (n) { shell.btn[n].classList.toggle('on', n === k); }); };
  CR.toggleFav = async function (b) { b.fav = !b.fav; await CR.db.req('meta', 'readwrite', function (x) { return x.put(b); }); };

  // ===== Início =====
  var TIPS = [
    ['Use o caderno de leitura para registrar suas reflexões e citações favoritas.', 'Abrir caderno', 'notes'],
    ['No leitor, aperte H e arraste sobre um trecho para marcá-lo. Depois veja tudo no menu do livro.', 'Ir para a biblioteca', 'lib'],
    ['Aperte D no leitor para desenhar sobre a página com caneta, mesa digitalizadora ou mouse.', null],
    ['Defina uma meta diária e acompanhe a sua sequência de dias lendo.', 'Definir meta', 'goals'],
    ['Marque seus livros com a estrela para encontrá-los rápido em Favoritos.', 'Ver favoritos', 'fav'],
    ['Esc dentro do livro volta para a biblioteca, F abre a tela cheia e N liga o modo noturno.', null]
  ];
  function bookOptions(b) {
    CR.ui.modal({ img: b.thumb, title: CR.title(b), text: b.fav ? 'Este livro está nos seus favoritos.' : '', buttons: [
      { label: 'Menu do livro', primary: true, onclick: function () { CR.nav('book', b.id); } },
      { label: b.fav ? 'Remover dos favoritos' : 'Favoritar', onclick: async function () { await CR.toggleFav(b); home(); } },
      { label: 'Fechar' }] });
  }
  function head(icon, title, linkText, to) {
    var h = E('div', 'phd'); h.append(ico(icon, 'i pi'), E('b', '', title));
    if (linkText) { var l = E('button', 'lnk2'); l.append(document.createTextNode(linkText), ico('arrow')); l.onclick = function () { CR.nav(to); }; h.append(l); }
    return h;
  }
  async function home() {
    var s = $('v-home'); s.replaceChildren();
    var st = await CR.stats.load(), today = CR.day(), tm = (st.map[today] || {}).ms || 0, hr = new Date().getHours(), nm = S.get('name'), gm = S.get('goal') * 60000;
    var rec = st.books.filter(function (b) { return b.last; }).sort(function (a, c) { return c.last - a.last; })[0] || st.books.slice().sort(function (a, c) { return (c.added || 0) - (a.added || 0); })[0];
    s.append(E('h1', 'vh', (hr < 5 ? 'Boa madrugada' : hr < 12 ? 'Bom dia' : hr < 18 ? 'Boa tarde' : 'Boa noite') + (nm ? ', ' + nm : '') + '.'),
      E('p', 'vs', rec && rec.last ? 'Que tal continuar sua leitura?' : rec ? 'Que tal começar um novo livro?' : st.books.length ? 'Escolha um livro para começar.' : 'Que tal adicionar o seu primeiro livro?'));
    var dash = E('div', 'dash'), hero = E('div', 'hcard');
    if (rec) {
      var im = E('img'), info = E('div', 'hi'), t = tot(rec), pc = Math.round((rec.cur || 1) / t * 100), e = CR.tracker.eta(rec, t - (rec.cur || 1)), bar = E('div', 'pbar'), fl = E('i'), pb = E('button', 'btn primary play'), dt = E('button', 'dotsb');
      im.src = rec.thumb; im.alt = ''; fl.style.width = pc + '%'; bar.append(fl);
      pb.append(ico('play'), document.createTextNode(rec.last ? 'Continuar lendo' : 'Começar a ler')); pb.onclick = function () { CR.open(rec.id); };
      dt.append(ico('dots')); dt.setAttribute('aria-label', 'Mais opções do livro'); dt.onclick = function () { bookOptions(rec); };
      info.append(E('h2', '', CR.title(rec)), E('p', 'au', rec.author || t + ' páginas'), bar, E('p', 'pm', pc + '% lido' + (e == null ? '' : ' • ' + CR.fmt(e) + ' restantes')), pb);
      hero.append(im, info, dt);
    } else {
      var ad = E('button', 'btn primary play'); ad.append(ico('plus'), document.createTextNode('Adicionar livro')); ad.onclick = function () { $('file').click(); };
      var xp = E('button', 'btn play'); xp.append(ico('explore'), document.createTextNode('Explorar livros gratuitos')); xp.onclick = function () { CR.nav('explore'); };
      var inf2 = E('div', 'hi'); inf2.append(E('h2', '', 'Sua leitura começa aqui'), E('p', 'au', 'Adicione um PDF ou explore livros gratuitos. O Akademia acompanha o seu progresso, o tempo e as suas marcações.'), ad, document.createTextNode(' '), xp); hero.append(inf2);
    }
    var pcard = E('div', 'gcard'), nums = E('div', 'pnums'), a = E('div'), b2 = E('div'), wk = E('div', 'wkb'), done = st.books.filter(function (b) { return b.done; }).length;
    a.append(E('b', '', CR.fmt(tm)), E('span', '', 'Tempo de leitura hoje')); b2.append(E('b', '', String(done)), E('span', '', done === 1 ? 'Livro lido' : 'Livros lidos')); nums.append(a, E('i', 'vs2'), b2);
    var dow = (new Date().getDay() + 6) % 7, vals = [], mx = gm;
    for (var i = 0; i < 7; i++) { var ms = (st.map[CR.addDays(today, i - dow)] || {}).ms || 0; vals.push(ms); mx = Math.max(mx, ms); }
    ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].forEach(function (n, i) {
      var c = E('div', 'c' + (i === dow ? ' td' : '')), bi = E('i'); bi.style.height = Math.max(6, vals[i] / mx * 54) + 'px'; if (i > dow) bi.className = 'fu'; bi.title = n + ': ' + CR.fmt(vals[i]); c.append(bi, E('small', '', n)); wk.append(c);
    });
    pcard.append(head('prog', 'Seu progresso', 'Ver mais', 'prog'), nums, wk); dash.append(hero, pcard); s.append(dash);
    var qh = E('div', 'qh'); qh.append(ico('bolt', 'i bolt'), document.createTextNode('Ações rápidas')); s.append(qh);
    var qa = E('div', 'quick');
    [['plus', 'Adicionar livro', 'à sua biblioteca', '#4f7bff', function () { $('file').click(); }], ['prog', 'Ver estatísticas', 'seu progresso', '#2fb7a2', function () { CR.nav('prog'); }],
     ['trophy', 'Definir meta', 'de leitura', '#f0a020', function () { CR.nav('goals'); }], ['fav', 'Ver favoritos', 'seus livros preferidos', '#a074ff', function () { CR.nav('fav'); }]].forEach(function (q) {
      var b = E('button', 'qa'), ic = E('span', 'qi'), tx = E('span', 'qt'); b.style.setProperty('--t', q[3]); ic.append(ico(q[0])); tx.append(E('b', '', q[1]), E('small', '', q[2])); b.append(ic, tx, ico('chev', 'i chv')); b.onclick = q[4]; qa.append(b);
    });
    s.append(qa);
    var lower = E('div', 'lower'), lc = E('div', 'gcard'), row = E('div', 'crow');
    st.books.slice().sort(function (a, c) { return (c.last || c.added) - (a.last || a.added); }).slice(0, 5).forEach(function (b) {
      var cv = E('button', 'cvx'), im3 = E('img'); im3.src = b.thumb; im3.alt = CR.title(b); cv.title = CR.title(b); cv.append(im3); cv.onclick = function () { CR.open(b.id); }; row.append(cv);
    });
    var at = E('button', 'addt'); at.append(E('span', '', '+ Adicionar livro')); at.onclick = function () { $('file').click(); }; row.append(at);
    var xt = E('button', 'addt'); xt.append(E('span', '', 'Explorar livros')); xt.onclick = function () { CR.nav('explore'); }; row.append(xt);
    lc.append(head('lib', 'Sua biblioteca', 'Ver todos', 'lib'), row);
    var tip = TIPS[Math.floor((new Date() - new Date(new Date().getFullYear(), 0, 0)) / 864e5) % TIPS.length], tc = E('div', 'gcard tip');
    tc.append(head('bulb', 'Dica do Akademia'), E('p', '', tip[0]));
    if (tip[2]) { var tb = E('button', 'btn'); tb.append(document.createTextNode(tip[1]), ico('arrow')); tb.onclick = function () { CR.nav(tip[2]); }; tc.append(tb); }
    lower.append(lc, tc); s.append(lower);
  }

  // ===== Favoritos =====
  async function fav() {
    var s = sec('v-fav', 'Favoritos'), st = await CR.stats.load(), fs = st.books.filter(function (b) { return b.fav; });
    if (!fs.length) { var p = panel(); p.append(E('p', 'muted', 'Você ainda não favoritou nenhum livro. Na biblioteca, toque na estrela ☆ do livro para encontrá-lo aqui.')); s.append(p); return; }
    var g = E('div', 'grid');
    fs.forEach(function (b) {
      var a = E('article', 'card'), c = E('button', 'cv'), im = E('img'), pr = E('div', 'pr'), i = E('i'), star = E('button', 'rm fv on', '★');
      im.src = b.thumb; im.alt = ''; c.append(im); c.setAttribute('aria-label', 'Abrir ' + CR.title(b)); c.onclick = function () { CR.open(b.id); };
      i.style.width = b.last ? Math.round((b.cur || 1) / tot(b) * 100) + '%' : '0'; pr.append(i);
      star.title = 'Remover dos favoritos'; star.onclick = async function () { await CR.toggleFav(b); fav(); };
      a.append(c, E('div', 'ti', CR.title(b)), pr, E('div', 'sub', b.last ? 'Página ' + (b.cur || 1) + ' de ' + tot(b) : tot(b) + ' páginas'), star); g.append(a);
    });
    s.append(g);
  }

  // ===== Caderno de leitura =====
  async function notes() {
    var s = sec('v-notes', 'Caderno de leitura'), st = await CR.stats.load();
    var ns = ((await CR.db.req('notes', 'readonly', function (x) { return x.getAll(); })) || []).sort(function (a, c) { return c.updated - a.updated; });
    var nb = E('button', 'btn primary', 'Nova anotação');
    nb.onclick = async function () {
      var n = { title: '', body: '', bookId: '', created: Date.now(), updated: Date.now() };
      await CR.db.req('notes', 'readwrite', function (x) { return x.add(n); }); await notes(); var f = document.querySelector('#v-notes .nt input'); if (f) f.focus();
    };
    s.firstChild.append(nb);
    var p = panel('Minhas anotações'); s.append(p);
    if (!ns.length) p.append(E('p', 'muted', 'Escreva reflexões, resumos e ideias de estudo. Elas ficam salvas automaticamente.'));
    ns.forEach(function (n) {
      var c = E('div', 'nt'), ti = E('input'), bd = E('textarea'), sl = E('select'), ft = E('div', 'nf'), del = E('button', 'btn danger2', 'Excluir'), timer = null;
      ti.type = 'text'; ti.placeholder = 'Título'; ti.value = n.title; bd.placeholder = 'Escreva aqui…'; bd.rows = 4; bd.value = n.body;
      var o0 = E('option', '', 'Sem livro relacionado'); o0.value = ''; sl.append(o0);
      st.books.forEach(function (b) { var o = E('option', '', CR.title(b)); o.value = b.id; sl.append(o); }); sl.value = n.bookId || '';
      function save() { clearTimeout(timer); timer = setTimeout(function () { n.title = ti.value; n.body = bd.value; n.bookId = sl.value; n.updated = Date.now(); CR.db.req('notes', 'readwrite', function (x) { return x.put(n); }); }, 500); }
      ti.oninput = bd.oninput = save; sl.onchange = save;
      del.onclick = async function () { if (!confirm('Excluir esta anotação?')) return; await CR.db.req('notes', 'readwrite', function (x) { return x.delete(n.id); }); notes(); };
      ft.append(sl, E('span', 'muted', fmtDay(CR.day(n.created))), del); c.append(ti, bd, ft); p.append(c);
    });
    var marks = ((await CR.db.req('marks', 'readonly', function (x) { return x.getAll(); })) || []).sort(function (a, c) { return c.created - a.created; }).slice(0, 30);
    var mp = panel('Citações e marcações'); s.append(mp);
    if (!marks.length) mp.append(E('p', 'muted', 'Os trechos que você marcar nos livros (tecla H) aparecem aqui.'));
    var list = E('div', 'mlist'); mp.append(list);
    marks.forEach(function (m) {
      var b = st.books.find(function (x) { return x.id === m.bookId; }); if (!b) return;
      var it = E('div', 'mk'), im = E('img'), body = E('div', 'mt'), L = b.order ? b.order.indexOf(m.page) + 1 : m.page, go = E('button', 'btn', 'Ir para a página');
      im.src = m.img; im.alt = 'Trecho marcado'; go.onclick = function () { CR.open(m.bookId, { page: m.page, quick: true }); };
      body.append(E('b', '', CR.title(b) + ' · ' + (L > 0 ? 'Página ' + L : 'Página ' + m.page)), E('p', 'muted', m.note || 'Sem anotação.'), go); it.append(im, body); list.append(it);
    });
  }
  var cal = { y: 0, m: 0, sel: null };
  async function prog() {
    var s = sec('v-prog', 'Estatísticas'), st = await CR.stats.load(), now = new Date();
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
    var nmI = E('input'); nmI.type = 'text'; nmI.value = S.get('name') || ''; nmI.placeholder = 'Seu nome'; nmI.onchange = function () { S.set('name', nmI.value.trim()); CR.syncShell(); };
    row('Seu nome', 'Aparece na saudação da tela de início', nmI);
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

  // ===== Explorar =====
  var ex = { src: 'ia', q: '', items: [], page: 1, more: false, total: 0, loading: false, err: '' };
  var SRCS = [['ia', 'Internet Archive'], ['os', 'OpenStax'], ['br', 'Domínio Público e SciELO']];
  var SITES = [['Domínio Público (MEC)', 'https://dominiopublico.mec.gov.br/pesquisa/PesquisaObraForm.do', 'Obras de domínio público e autorizadas, muitas em português.'], ['SciELO Livros', 'https://books.scielo.org/', 'Livros acadêmicos de acesso aberto, em boa parte em português.']];
  async function explore() {
    var s = sec('v-explore', 'Explorar'), X = window.chauvin && window.chauvin.explore;
    s.append(E('p', 'muted', 'Livros gratuitos e legais, direto das fontes: obras de domínio público e com licença aberta.'));
    if (!X) { var pn = panel(); pn.append(E('p', 'muted', 'A exploração de livros funciona no aplicativo instalado (Windows). Nesta versão de teste ela não está disponível.')); s.append(pn); return; }
    var have = {}, prog = {};
    ((await CR.db.req('meta', 'readonly', function (x) { return x.getAll(); })) || []).forEach(function (b) { if (b.srcKey) have[b.srcKey] = true; });
    if (!explore._pg) { explore._pg = true; X.onProgress(function (id, got, total) { if (explore._cb && explore._cb[id]) explore._cb[id](got, total); }); }
    explore._cb = prog;
    var tabs = E('div', 'chips'), form = E('form', 'xform'), qi = E('input'), go = E('button', 'btn primary', 'Buscar'), out = E('div'), more = E('button', 'btn', 'Carregar mais');
    qi.type = 'search'; qi.placeholder = ex.src === 'os' ? 'Filtrar por título, autor ou assunto' : 'Buscar por título ou autor'; qi.value = ex.q; go.type = 'submit'; form.append(qi, go);
    SRCS.forEach(function (t) { var b = E('button', 'chip' + (ex.src === t[0] ? ' on' : ''), t[1]); b.onclick = function () { ex.src = t[0]; ex.q = ''; ex.items = []; explore(); }; tabs.append(b); });
    form.onsubmit = function (e) { e.preventDefault(); ex.q = qi.value.trim(); load(true); };
    more.onclick = function () { ex.page++; load(false); };
    s.append(tabs); if (ex.src !== 'br') s.append(form); s.append(out);
    s.append(E('p', 'muted', 'No Internet Archive, o app mostra só obras anteriores a 1931 ou com licença aberta (dados do próprio site). As regras de domínio público variam de país para país, então confira antes de compartilhar um livro.'));
    async function load(reset) {
      if (reset) { ex.items = []; ex.page = 1; ex.more = false; }
      ex.loading = true; ex.err = ''; draw();
      var r; try { r = await X.search(ex.src, ex.q, ex.page); } catch (e) { r = { error: String((e && e.message) || e) }; }
      ex.loading = false; if (r.error) ex.err = r.error; else { ex.items = ex.items.concat(r.items); ex.more = r.more; ex.total = r.total; }
      draw();
    }
    function card(it) {
      var c = E('article', 'xcard'), cv = E('div', 'xcv'), im = E('img'), key = it.src + ':' + it.id, bt = E('button', 'btn primary', have[key] ? 'Na biblioteca ✓' : 'Adicionar à biblioteca'), lk = E('button', 'lnk', 'Ver no site');
      im.src = it.cover; im.alt = ''; im.loading = 'lazy'; im.onerror = function () { im.remove(); cv.append(E('span', 'xph', (it.title || '?').charAt(0))); }; cv.append(im);
      bt.disabled = !!have[key]; lk.onclick = function () { if (it.page) X.open(it.page); };
      bt.onclick = async function () {
        bt.disabled = true; bt.textContent = 'Baixando… 0%'; prog[it.id] = function (g, t) { bt.textContent = t ? 'Baixando… ' + Math.round(g / t * 100) + '%' : 'Baixando… ' + Math.round(g / 1048576) + ' MB'; };
        var r; try { r = await X.download(it.src, it.id); } catch (e) { r = { ok: false, error: String((e && e.message) || e) }; }
        delete prog[it.id];
        if (!r.ok) { bt.disabled = false; bt.textContent = 'Tentar de novo'; CR.ui.toast('Não foi possível baixar: ' + r.error); return; }
        bt.textContent = 'Adicionando…';
        var f = new File([r.bytes], r.name, { type: 'application/pdf' }); f.__meta = { srcKey: key, author: it.author || '', title: it.title };
        await CR.addFiles([f], false, true); have[key] = true; bt.textContent = 'Na biblioteca ✓';
      };
      var tx = E('div', 'xt'), meta = [it.author, it.year, it.license].filter(Boolean).join(' · ');
      tx.append(E('b', '', it.title), E('span', 'muted', meta), bt, lk); c.append(cv, tx); return c;
    }
    function draw() {
      out.replaceChildren();
      if (ex.src === 'br') {
        var p = panel('Duas fontes em português'); p.append(E('p', 'muted', 'Estes sites não têm uma interface de busca que o Akademia possa usar com segurança. Abra o site, baixe o PDF e adicione-o na Biblioteca (botão Adicionar PDFs ou arrastando o arquivo para a janela).'));
        SITES.forEach(function (t) { var row = E('div', 'row'), l = E('div'), b = E('button', 'btn', 'Abrir o site'); l.append(E('b', '', t[0]), E('small', '', t[2])); b.onclick = function () { X.open(t[1]); }; row.append(l, b); p.append(row); });
        out.append(p); return;
      }
      if (ex.err) out.append(E('p', 'muted', 'Não foi possível carregar a lista (' + ex.err + '). Verifique a conexão com a internet e tente de novo.'));
      if (!ex.items.length && !ex.loading && !ex.err) out.append(E('p', 'muted', ex.q ? 'Nenhum livro encontrado para essa busca.' : 'Digite um título ou autor para buscar.'));
      var g = E('div', 'xgrid'); ex.items.forEach(function (it) { g.append(card(it)); }); out.append(g);
      if (ex.loading) out.append(E('p', 'muted', 'Carregando…'));
      else if (ex.more) { var w = E('div', 'xmore'); w.append(more); out.append(w); }
    }
    if (ex.src === 'br') draw(); else if (!ex.items.length && !ex.loading) load(true); else draw();
  }
  CR.views = { home: home, prog: prog, goals: goals, set: settings, book: book, fav: fav, notes: notes, explore: explore };
  buildShell();
})();
