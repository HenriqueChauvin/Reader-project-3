// Janelas de aviso e animação de abertura do livro.
(function () {
  var E = CR.el, $ = function (i) { return document.getElementById(i); };
  CR.ui = {
    modal: function (o) {
      var m = $('modal'); m.hidden = false; m.replaceChildren();
      var box = E('div', 'dlg'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
      if (o.img) { var im = E('img'); im.src = o.img; im.alt = ''; box.append(im); }
      var tx = E('div', 'dt'); tx.append(E('h3', '', o.title)); if (o.text) tx.append(E('p', '', o.text));
      var bs = E('div', 'dbtn');
      (o.buttons || []).forEach(function (b) {
        var x = E('button', 'btn' + (b.primary ? ' primary' : ''), b.label);
        x.onclick = function () { CR.ui.close(); if (b.onclick) b.onclick(); };
        bs.append(x);
      });
      tx.append(bs); box.append(tx); m.append(box);
      var f = bs.querySelector('.primary') || bs.firstChild; if (f) f.focus();
    },
    toast: function (text, label, fn) {
      var t = $('toast'); t.replaceChildren(); t.hidden = false; t.append(E('span', '', text));
      if (label) { var b = E('button', 'btn', label); b.onclick = function () { t.hidden = true; if (fn) fn(); }; t.append(b); }
      clearTimeout(CR.ui._t); CR.ui._t = setTimeout(function () { t.hidden = true; }, 5500);
    },
    close: function () { var m = $('modal'); m.hidden = true; m.replaceChildren(); },
    openAnim: function (m, ttl, sub) {
      var o = $('opening'), t0 = Date.now(), skipped = false, min = matchMedia('(prefers-reduced-motion: reduce)').matches ? 250 : 2000;
      o.replaceChildren(); o.className = ''; o.hidden = false;
      var book = E('div', 'book3d'), cv = E('div', 'cvr'), cf = E('div', 'cf'), im = E('img');
      im.src = m.thumb; im.alt = ''; cf.append(im); cv.append(cf, E('div', 'cb')); book.append(E('div', 'pgs'), cv);
      var cap = E('div', 'ocap'); cap.append(E('h2', '', ttl), E('p', '', sub));
      var wrap = E('div', 'ob'); wrap.append(book, cap); o.append(wrap);
      requestAnimationFrame(function () { requestAnimationFrame(function () { o.classList.add('go'); }); });
      function hide() { o.classList.add('out'); setTimeout(function () { o.hidden = true; o.className = ''; o.replaceChildren(); }, 600); }
      o.onclick = function () { skipped = true; };
      return {
        finish: function () {
          return new Promise(function (ok) {
            (function chk() { if (skipped || Date.now() - t0 >= min) { hide(); ok(); } else setTimeout(chk, 60); })();
          });
        },
        cancel: hide
      };
    }
  };
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !$('modal').hidden) { CR.ui.close(); e.stopImmediatePropagation(); }
  });
})();
