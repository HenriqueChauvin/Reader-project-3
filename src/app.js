(function(){
  var $=function(i){return document.getElementById(i)},root=document.documentElement;
  var pdf=null,buf=null,fname='',cm=null,books=[],view='lib',order=[],n=0,cur=1,zoom=1,token=0,mode=2,cover=true,dir='0px',flipOn=false,flipDir=0,anim=false,curSlots=null,markOn=false,marks=[],inkOn=false,inkPages={},undo=[],redo=[],drawing=null,penAt=0,lastPg=0;
  var ls={get:function(k){try{return localStorage.getItem(k)}catch(e){return null}},set:function(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
  var seq=function(m){return Array.from({length:m},function(_,i){return i+1})};
  var wide=function(){return mode===2&&$('stage').clientWidth>=800};
  var dark=function(){var t=root.getAttribute('data-theme');return t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches};
  var S=CR.settings,lastShown=0;
  var applyTheme=function(){var t=S.get('theme');if(t==='auto')root.removeAttribute('data-theme');else root.setAttribute('data-theme',t)};applyTheme();

  function pagesOf(p){
    if(!wide())return [p];
    if(cover){if(p===1)return [1];var s=p%2===0?p:p-1;return s+1<=n?[s,s+1]:[s]}
    var s2=p%2===1?p:p-1;return s2+1<=n?[s2,s2+1]:[s2];
  }
  function nextP(){var a=pagesOf(cur);return Math.min(n,a[a.length-1]+1)}
  function prevP(){var f=pagesOf(cur)[0];return f<=1?1:pagesOf(f-1)[0]}
  function save(){if(!cm)return Promise.resolve();cm.cur=cur;cm.order=order;cm.last=Date.now();return req('meta','readwrite',function(s){return s.put(cm)}).catch(function(){})}

  function slotsOf(ps,cs){return ps.length===2?[cs[0],cs[1]]:(ps[0]===1&&cover?[null,cs[0]]:[cs[0],null])}
  function mkSlots(ns){
    var ref=ns[0]||ns[1];
    return ns.map(function(c){var d=el('div','slot');d.style.width=ref.style.width;d.style.height=ref.style.height;if(c)d.append(c);return d})}
  function playFlip(O,N,fwd,book){
    anim=true;
    var ref=O[0]||O[1]||N[0]||N[1],W=ref.style.width,H=ref.style.height;
    var cp=function(c){var k;if(c){k=document.createElement('canvas');k.width=c.width;k.height=c.height;k.getContext('2d').drawImage(c,0,0)}else{k=document.createElement('div');k.style.background='var(--paper)'}
      k.style.width=W;k.style.height=H;return k};
    var f=cp(fwd?O[1]:N[1]),b=cp(fwd?N[0]:O[0]);f.className='face';b.className='face bk';
    var sl=mkSlots([fwd?O[0]:N[0],fwd?N[1]:O[1]]),leaf=el('div','leaf');
    leaf.style.width=W;leaf.style.height=H;leaf.append(f,b);sl[1].append(leaf);book.replaceChildren(sl[0],sl[1]);
    var P='perspective(4200px) rotateY(',D=780,o={duration:D,easing:'ease-in-out'};
    var sh=[{filter:'brightness(1)'},{filter:'brightness(.7)',offset:.5},{filter:'brightness(1)'}];
    f.animate(sh,o);b.animate(sh,o);
    var a=leaf.animate(fwd?[{transform:P+'0deg)'},{transform:P+'-180deg)'}]:[{transform:P+'-180deg)'},{transform:P+'0deg)'}],{duration:D,easing:'ease-in-out',fill:'forwards'});
    return a.finished.catch(function(){}).then(function(){anim=false})}
  async function render(){
    if(!pdf||view!=='reader')return;
    var my=++token,ps=pagesOf(cur),book=$('book'),st=$('stage');
    var aw=(st.clientWidth-32)/(wide()?2:1),ah=st.clientHeight-32,cs=[];
    for(var i=0;i<ps.length;i++){
      var page=await pdf.getPage(order[ps[i]-1]);if(my!==token)return;
      var vp=page.getViewport({scale:1}),dpr=Math.min(devicePixelRatio||1,2);
      var sc=Math.min(aw/vp.width,ah/vp.height)*zoom,v=page.getViewport({scale:sc*dpr});
      var c=document.createElement('canvas');
      c.width=Math.floor(v.width);c.height=Math.floor(v.height);
      c.style.width=Math.floor(v.width/dpr)+'px';c.style.height=Math.floor(v.height/dpr)+'px';
      await page.render({canvasContext:c.getContext('2d'),viewport:v}).promise;
      if(my!==token)return;c.dataset.pg=order[ps[i]-1];paintMarks(c);c._base=cloneC(c);paintInk(c);cs.push(c);
    }
    var fl=flipDir;flipDir=0;
    if(flipOn&&wide()&&zoom===1){
      var ns=slotsOf(ps,cs);book.classList.add('flip');
      if(fl&&curSlots&&!anim&&!matchMedia('(prefers-reduced-motion: reduce)').matches){await playFlip(curSlots,ns,fl>0,book);if(my!==token)return}
      curSlots=ns;book.replaceChildren.apply(book,mkSlots(ns));
    }else{
      curSlots=null;book.classList.remove('flip');book.style.setProperty('--d',dir);book.replaceChildren.apply(book,cs);
    }
    book.scrollTo(0,0);
    var last=ps[ps.length-1];
    $('pg').value=ps[0];$('sl').max=n;$('sl').value=ps[0];
    $('pos').textContent=(ps.length>1?'Páginas '+ps[0]+'–'+last:'Página '+ps[0])+' de '+n;
    if(last>=n)cm.done=true;
    save();
    CR.tracker.setPages(ps.map(function(x){return order[x-1]}));lastShown=last;updFoot();
  }
  function updFoot(){
    if(!cm||!n)return;
    $('pct').textContent=Math.round(lastShown/n*100)+'% lido';
    var e=lastShown>=n?null:CR.tracker.eta(cm,n-lastShown);
    $('eta').textContent=lastShown>=n?'Livro concluído':(e==null?'estimativa após algumas páginas':'faltam cerca de '+CR.fmt(e));
  }
  setInterval(function(){if(view==='reader')updFoot()},20000);
  function go(p,d,f){cur=Math.max(1,Math.min(n,p));dir=d||'0px';flipDir=f||0;render()}
  var same=function(t){return pagesOf(t)[0]===pagesOf(cur)[0]};
  var fwd=function(){var t=nextP();if(anim||same(t))return;go(t,'24px',1)},back=function(){var t=prevP();if(anim||same(t))return;go(t,'-24px',-1)};

  var req=CR.db.req;
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e}
  var title=function(b){return b.title||b.name.replace(/\.pdf$/i,'').split(/_--_|\s--\s/)[0].replace(/_+/g,' ').trim()};
  var opts=function(b){return{data:new Uint8Array(b.slice(0)),wasmUrl:window.__WASM,standardFontDataUrl:window.__FONTS}};
  var VIEWS={home:'v-home',lib:'lib',prog:'v-prog',goals:'v-goals',set:'v-set',book:'v-book',fav:'v-fav',notes:'v-notes',explore:'v-explore'};
  function setView(v){view=v;$('toast').hidden=true;document.body.classList.toggle('inreader',v==='reader');Object.keys(VIEWS).forEach(function(k){$(VIEWS[k]).hidden=k!==v});$('reader').hidden=v!=='reader';$('rfoot').hidden=v!=='reader';$('tools').hidden=v!=='reader';$('title').hidden=v!=='reader';if(v!=='reader')document.title='Akademia'}
  async function thumbOf(d){
    var p=await d.getPage(1),v=p.getViewport({scale:260/p.getViewport({scale:1}).width}),c=document.createElement('canvas');
    c.width=v.width|0;c.height=v.height|0;await p.render({canvasContext:c.getContext('2d'),viewport:v}).promise;return c.toDataURL('image/jpeg',.72)}
  async function leaveReader(){toggleMark(false);toggleInk(false);token++;if(cm){await save();await CR.tracker.end()}cm=null}
  async function nav(v,arg){if(arg!==undefined)CR.arg=arg;if(view==='reader')await leaveReader();if(v==='lib')await renderLib();setView(v);if(CR.syncNav)CR.syncNav(v);if(CR.views[v])await CR.views[v](CR.arg);var m=document.querySelector('.view:not([hidden]),#lib:not([hidden])');if(m)m.scrollTop=0}
  async function renderLib(){
    try{books=(await req('meta','readonly',function(s){return s.getAll()}))||[]}
    catch(e){books=[];$('msg').textContent='Este navegador não permitiu guardar livros. Você ainda pode ler, mas a biblioteca não será salva.'}
    var mk=await countMarks(),q=$('q').value.trim().toLowerCase(),hero=$('hero'),grid=$('grid');
    hero.replaceChildren();grid.replaceChildren();
    $('libbody').hidden=!books.length;$('emptylib').hidden=books.length>0;
    var recent=books.filter(function(b){return b.last}).sort(function(a,b){return b.last-a.last})[0];
    var tot=function(b){return b.order?b.order.length:b.pages};
    if(recent&&!q){
      var h=el('div','hero'),im=el('img');im.src=recent.thumb;im.alt='';
      var tx=el('div'),bt=el('button','btn primary','Continuar da página '+(recent.cur||1));bt.onclick=function(){openBook(recent.id)};
      tx.append(el('h3','',title(recent)),el('p','','Você leu até a página '+(recent.cur||1)+' de '+tot(recent)),bt);
      h.append(im,tx);hero.append(h)}
    books.filter(function(b){return !q||b.name.toLowerCase().indexOf(q)>=0})
      .sort(function(a,b){return (b.last||b.added)-(a.last||a.added)}).forEach(function(b){
      var a=el('article','card'),c=el('button','cv'),im=el('img');im.src=b.thumb;im.alt='';c.append(im);
      c.setAttribute('aria-label','Abrir '+title(b));c.onclick=function(){openBook(b.id)};
      var pr=el('div','pr'),i=el('i');i.style.width=b.last?Math.round((b.cur||1)/tot(b)*100)+'%':'0';pr.append(i);
      var rm=el('button','rm','×');rm.title='Remover da biblioteca';rm.setAttribute('aria-label','Remover '+title(b));
      rm.onclick=async function(){if(!confirm('Remover "'+title(b)+'" da biblioteca?'))return;
        await req('meta','readwrite',function(s){return s.delete(b.id)});await req('files','readwrite',function(s){return s.delete(b.id)});renderLib()};
      var nm=mk[b.id]||0,ml=el('button','lnk',nm?nm+(nm===1?' marcação':' marcações'):'Menu do livro');ml.onclick=function(){nav('book',b.id)};
      var fv=el('button','rm fv'+(b.fav?' on':''),b.fav?'★':'☆');fv.title=b.fav?'Remover dos favoritos':'Favoritar';fv.setAttribute('aria-label',fv.title);
      fv.onclick=async function(){b.fav=!b.fav;await req('meta','readwrite',function(s){return s.put(b)});renderLib()};
      var ed=el('button','rm','✎');ed.style.right='2.2rem';ed.title='Renomear';ed.setAttribute('aria-label','Renomear '+title(b));ed.onclick=async function(){var t=prompt('Nome do livro:',title(b));if(!t||!t.trim())return;b.title=t.trim();await req('meta','readwrite',function(s){return s.put(b)});renderLib()};
      a.append(c,el('div','ti',title(b)),pr,el('div','sub',b.last?'Página '+(b.cur||1)+' de '+tot(b):b.pages+' páginas'),ml,fv,rm,ed);grid.append(a)})}
  async function addFiles(list,openAfter,stay){
    var fs=Array.from(list).filter(function(f){return /\.pdf$/i.test(f.name)||f.type==='application/pdf'});
    if(!fs.length){$('msg').textContent='Escolha arquivos PDF.';return}
    await window.__ready;var okIds=[],bad=[];
    for(var i=0;i<fs.length;i++){
      $('msg').textContent='Adicionando '+(i+1)+' de '+fs.length+': '+fs[i].name;
      try{
        var f=fs[i],b=await f.arrayBuffer(),d=await pdfjsLib.getDocument(opts(b)).promise,id=f.name+':'+f.size;
        var old=await req('meta','readonly',function(s){return s.get(id)}).catch(function(){return null});
        var m=old||{id:id,name:f.name,cur:1,order:null,last:0,added:Date.now()};
        if(f.__meta)Object.assign(m,f.__meta);
        try{var md=await d.getMetadata();m.author=((md.info&&md.info.Author)||'').trim()||m.author||''}catch(x){}
        m.pages=d.numPages;m.thumb=await thumbOf(d);try{d.cleanup()}catch(x){}
        await req('files','readwrite',function(s){return s.put(b,id)});
        await req('meta','readwrite',function(s){return s.put(m)});okIds.push(id)
      }catch(e){bad.push(fs[i].name)}
    }
    $('msg').textContent=bad.length?'Não foi possível adicionar: '+bad.join(', ')+'. Verifique se são PDFs válidos e sem senha.':(okIds.length+(okIds.length>1?' livros adicionados.':' livro adicionado.'));
    await renderLib();
    if(view!=='reader'&&!stay)setView('lib');
    if(openAfter&&okIds.length===1&&!bad.length){openBook(okIds[0]);return}
    var added=books.filter(function(b){return okIds.indexOf(b.id)>=0});
    if(added.length===1)CR.ui.modal({img:added[0].thumb,title:'Livro adicionado',text:title(added[0])+' já está na sua biblioteca.',buttons:[{label:'Abrir agora',primary:true,onclick:function(){openBook(added[0].id)}},{label:stay?'Continuar explorando':'Ficar na biblioteca'}]});
    else if(added.length>1)CR.ui.modal({title:added.length+' livros adicionados',text:'Todos já estão na sua biblioteca.',buttons:[{label:'Ok',primary:true}]})
  }
  async function openBook(id,o){
    o=o||{};
    var op=null;
    try{
      await window.__ready;
      var m=await req('meta','readonly',function(s){return s.get(id)});
      if(!o.quick)op=CR.ui.openAnim(m,title(m),(m.cur>1&&m.last)?'Continuando da página '+m.cur:'Começando a leitura');
      var b=await req('files','readonly',function(s){return s.get(id)});
      pdf=await pdfjsLib.getDocument(opts(b)).promise;
      buf=b;fname=m.name;cm=m;
      order=m.order&&m.order.length&&m.order.every(function(x){return x>=1&&x<=pdf.numPages})?m.order:seq(pdf.numPages);
      n=order.length;cur=Math.max(1,Math.min(m.cur||1,n));if(o.page){var ix=order.indexOf(o.page);if(ix>=0)cur=ix+1}
      $('stage').classList.remove('empty');$('book').replaceChildren();curSlots=null;
      $('exp').hidden=!window.__OFFLINE;$('restore').hidden=n===pdf.numPages;
      $('title').textContent=title(m);document.title=title(m)+' – Akademia';
      marks=(await req('marks','readonly',function(s){return s.index('book').getAll(id)}))||[];updMarkBtn();
      inkPages={};((await req('ink','readonly',function(s){return s.index('book').getAll(id)}))||[]).forEach(function(r){inkPages[r.page]=r});undo=[];redo=[];lastPg=0;
      CR.tracker.begin(cm);setView('reader');await render();if(op)await op.finish();
    }catch(e){cm=null;if(op)op.cancel();alert('Não foi possível abrir este livro ('+String(e&&e.message||e).slice(0,120)+').');setView('lib')}
  }
  function parse(s){var out={};s.split(/[,;\s]+/).forEach(function(t){
    var m=t.match(/^(\d+)(?:-(\d+))?$/);if(!m)return;var a=+m[1],b=+(m[2]||m[1]);
    for(var i=Math.min(a,b);i<=Math.max(a,b);i++)out[i]=1});return out}
  function setOrder(o){order=o;n=o.length;$('restore').hidden=n===pdf.numPages;go(Math.min(cur,n))}

  $('file').onchange=function(e){addFiles(e.target.files);e.target.value=''};
  $('home').onclick=function(){nav('home')};$('back').onclick=function(){nav('lib')};$('q').oninput=function(){if(view!=='lib')nav('lib');else renderLib()};
  $('prev').onclick=back;$('next').onclick=fwd;
  $('pg').onchange=function(e){go(parseInt(e.target.value,10)||1)};
  $('sl').oninput=function(e){$('pos').textContent='Página '+e.target.value+' de '+n};
  $('sl').onchange=function(e){go(+e.target.value)};
  $('zoom').onchange=function(e){zoom=+e.target.value;render()};
  $('view').onclick=function(){mode=mode===2?1:2;S.set('mode',mode);this.textContent=mode===2?'Duas páginas':'Uma página';render()};
  $('cover').onchange=function(e){cover=e.target.checked;S.set('cover',cover);render()};
  $('flip').onclick=function(){flipOn=!flipOn;this.setAttribute('aria-pressed',flipOn);S.set('flip',flipOn);render()};
  $('night').onclick=function(){var on=this.getAttribute('aria-pressed')!=='true';this.setAttribute('aria-pressed',on);$('book').classList.toggle('night',on)};
  $('full').onclick=function(){try{document.fullscreenElement?document.exitFullscreen():root.requestFullscreen()}catch(e){}};
  $('theme').onclick=function(){S.set('theme',dark()?'light':'dark');applyTheme()};
  $('delBtn').onclick=function(){
    if(!pdf)return;var d=parse($('del').value);
    var keep=order.filter(function(_,i){return !d[i+1]});
    if(!keep.length||keep.length===n)return;$('del').value='';$('more').open=false;setOrder(keep)};
  $('restore').onclick=function(){setOrder(seq(pdf.numPages))};
  $('exp').onclick=async function(){
    try{
      var L=window.PDFLib,src=await L.PDFDocument.load(buf.slice(0)),out=await L.PDFDocument.create();
      var pgs=await out.copyPages(src,order.map(function(p){return p-1}));
      pgs.forEach(function(p){out.addPage(p)});
      var url=URL.createObjectURL(new Blob([await out.save()],{type:'application/pdf'}));
      var a=document.createElement('a');a.href=url;a.download=fname.replace(/\.pdf$/i,'')+' (editado).pdf';a.click();
      setTimeout(function(){URL.revokeObjectURL(url)},4000);
    }catch(e){alert('Não foi possível gerar o PDF.')}
  };
  $('book').addEventListener('click',function(e){
    if(!pdf||zoom>1||markOn||inkOn)return;var r=this.getBoundingClientRect(),x=(e.clientX-r.left)/r.width;
    if(x<.3)back();else if(x>.7)fwd()});
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&view==='reader'&&$('modal').hidden&&!document.fullscreenElement){if(markOn||inkOn){toggleMark(false);toggleInk(false);return}nav('lib');return}
    if(view!=='reader'||!pdf||/INPUT|SELECT|SUMMARY/.test(e.target.tagName))return;
    var k=e.key;
    if(k==='ArrowRight'||k==='PageDown'||k===' '){e.preventDefault();fwd()}
    else if(k==='ArrowLeft'||k==='PageUp'){back()}
    else if(k==='Home')go(1);else if(k==='End')go(n);
    else if(k==='f'||k==='F')$('full').click();else if(k==='n'||k==='N')$('night').click();else if(k==='h'||k==='H')$('mark').click();else if(k==='d'||k==='D')$('ink').click();
    else if((k==='z'||k==='Z')&&(e.ctrlKey||e.metaKey)){e.preventDefault();e.shiftKey?doRedo():doUndo()}else if((k==='y'||k==='Y')&&(e.ctrlKey||e.metaKey)){e.preventDefault();doRedo()}else if((k==='e'||k==='E')&&inkOn)setTool('erase');
    else if(k==='+'||k==='-'){var z=$('zoom'),i=Math.max(0,Math.min(z.options.length-1,z.selectedIndex+(k==='+'?1:-1)));z.selectedIndex=i;z.onchange({target:z})}
  });
  // ---- Marca-texto: faixas coloridas sobre a página (funciona em PDFs escaneados) ----
  var MC=CR.MARK_COLORS,mcol=function(k){return MC.find(function(x){return x.k===k})||MC[0]};
  var rgba=function(h,a){var v=parseInt(h.slice(1),16);return 'rgba('+(v>>16)+','+((v>>8)&255)+','+(v&255)+','+a+')'};
  function paintMark(c,m){
    var x=c.getContext('2d'),W=c.width,H=c.height;x.save();x.globalCompositeOperation='multiply';x.fillStyle=rgba(mcol(m.color).c,.6);x.beginPath();
    if(x.roundRect)x.roundRect(m.x*W,m.y*H,m.w*W,m.h*H,Math.min(6,W*.004));else x.rect(m.x*W,m.y*H,m.w*W,m.h*H);
    x.fill();x.restore()}
  function paintMarks(c){var pg=+c.dataset.pg;marks.forEach(function(m){if(m.page===pg)paintMark(c,m)})}
  function updMarkBtn(){$('bmenu').textContent='Marcações'+(marks.length?' ('+marks.length+')':'')}
  function countMarks(){return new Promise(function(ok){var out={};CR.db.tx(['marks'],'readonly',function(s){var r=s('marks').index('book').openKeyCursor();r.onsuccess=function(){var c=r.result;if(c){out[c.key]=(out[c.key]||0)+1;c.continue()}}}).then(function(){ok(out)},function(){ok({})})})}
  var pal=$('palette');
  MC.forEach(function(m){var b=el('button');b.style.background=m.c;b.title=m.n;b.setAttribute('aria-label',m.n);b.dataset.k=m.k;b.onclick=function(){S.set('markColor',m.k);syncPal()};pal.append(b)});
  function syncPal(){Array.from(pal.children).forEach(function(b){b.classList.toggle('sel',b.dataset.k===S.get('markColor'))})}
  function toggleMark(on){if(on&&inkOn)toggleInk(false);markOn=on;$('mark').setAttribute('aria-pressed',on);pal.hidden=!on;$('book').classList.toggle('marking',on);syncPal()}
  $('mark').onclick=function(){toggleMark(!markOn)};
  var drag=null,box=null;
  function selUpd(e){var r=drag.r,x=Math.max(r.left,Math.min(r.right,e.clientX)),y=Math.max(r.top,Math.min(r.bottom,e.clientY));drag.x1=x;drag.y1=y;
    box.style.cssText='left:'+Math.min(drag.x0,x)+'px;top:'+Math.min(drag.y0,y)+'px;width:'+Math.abs(x-drag.x0)+'px;height:'+Math.abs(y-drag.y0)+'px;background:'+rgba(mcol(S.get('markColor')).c,.5)}
  $('book').addEventListener('pointerdown',function(e){
    if(!markOn||e.button>0)return;var c=e.target;if(!c.dataset||!c.dataset.pg||anim)return;e.preventDefault();
    drag={c:c,r:c.getBoundingClientRect(),x0:e.clientX,y0:e.clientY};box=el('div','selbox');document.body.append(box);
    try{c.setPointerCapture(e.pointerId)}catch(x){}selUpd(e)});
  document.addEventListener('pointermove',function(e){if(drag)selUpd(e)});
  document.addEventListener('pointerup',function(e){
    if(!drag)return;selUpd(e);var d=drag;drag=null;box.remove();var r=d.r;
    var q={x:(Math.min(d.x0,d.x1)-r.left)/r.width,y:(Math.min(d.y0,d.y1)-r.top)/r.height,w:Math.abs(d.x1-d.x0)/r.width,h:Math.abs(d.y1-d.y0)/r.height};
    if(q.w>=.015&&q.h>=.007)addMark(d.c,q)});
  async function addMark(c,q){
    var m={bookId:cm.id,page:+c.dataset.pg,x:q.x,y:q.y,w:q.w,h:q.h,color:S.get('markColor'),note:'',created:Date.now()};
    paintMark(c,m);if(c._base)paintMark(c._base,m);
    var px=.012,sx=Math.max(0,q.x-px)*c.width,sy=Math.max(0,q.y-px)*c.height,sw=Math.min(c.width-sx,(q.w+2*px)*c.width),sh=Math.min(c.height-sy,(q.h+2*px)*c.height),k=Math.min(1,560/sw),t=document.createElement('canvas');
    t.width=Math.max(1,sw*k|0);t.height=Math.max(1,sh*k|0);t.getContext('2d').drawImage(c,sx,sy,sw,sh,0,0,t.width,t.height);m.img=t.toDataURL('image/jpeg',.82);
    try{m.id=await req('marks','readwrite',function(s){return s.add(m)})}catch(e){CR.ui.toast('Não foi possível salvar a marcação');return}
    marks.push(m);updMarkBtn();
    CR.ui.toast('Marcação salva','Desfazer',async function(){await req('marks','readwrite',function(s){return s.delete(m.id)});marks=marks.filter(function(x){return x.id!==m.id});updMarkBtn();render()})}
  // ---- Desenho com caneta, marcador livre e borracha (traços vetoriais por página) ----
  var INKC=['#111111','#1e63ff','#e5333d','#1f9d55','#ffd60a','#ff6fae'],SIZES={pen:[.0016,.003,.0055],hl:[.014,.022,.034]};
  var ink=Object.assign({tool:'pen',pen:{c:'#111111',s:1},hl:{c:'#ffd60a',s:1}},S.get('ink')||{});
  var ibar=$('inkbar'),itool={},icol=[],isz=[];
  var persistInk=function(){S.set('ink',{tool:ink.tool==='erase'?'pen':ink.tool,pen:ink.pen,hl:ink.hl})};
  function ib(cls,txt,fn){var b=el('button',cls,txt);b.onclick=fn;return b}
  function sep(){return el('span','sep')}
  [['pen','Caneta'],['hl','Marcador'],['erase','Borracha']].forEach(function(t){itool[t[0]]=ib('tl',t[1],function(){setTool(t[0])});ibar.append(itool[t[0]])});
  ibar.append(sep());
  INKC.forEach(function(c){var b=el('button','cd');b.style.background=c;b.dataset.c=c;b.setAttribute('aria-label','Cor '+c);b.onclick=function(){ink[ink.tool].c=c;persistInk();syncInk()};icol.push(b);ibar.append(b)});
  ibar.append(sep());
  [0,1,2].forEach(function(i){var b=el('button','sz'),d=el('i');d.style.width=d.style.height=(6+i*4)+'px';b.append(d);b.setAttribute('aria-label','Espessura '+(i+1));b.onclick=function(){ink[ink.tool].s=i;persistInk();syncInk()};isz.push(b);ibar.append(b)});
  ibar.append(sep(),ib('tl','Desfazer',function(){doUndo()}),ib('tl','Refazer',function(){doRedo()}),ib('tl danger2','Limpar página',clearPage),ib('tl primary','Concluir',function(){toggleInk(false)}));
  function setTool(t){ink.tool=t;if(t!=='erase')persistInk();syncInk()}
  function syncInk(){
    ['pen','hl','erase'].forEach(function(t){itool[t].classList.toggle('on',ink.tool===t)});
    var cur=ink.tool==='erase'?null:ink[ink.tool];ibar.classList.toggle('er',!cur);$('book').classList.toggle('erasing',!cur);
    icol.forEach(function(b){b.classList.toggle('sel',!!cur&&b.dataset.c===cur.c)});isz.forEach(function(b,i){b.classList.toggle('sel',!!cur&&i===cur.s)})}
  function toggleInk(on){if(on&&markOn)toggleMark(false);inkOn=on;$('ink').setAttribute('aria-pressed',on);ibar.hidden=!on;$('book').classList.toggle('inking',on);if(!on)drawing=null;syncInk()}
  $('ink').onclick=function(){toggleInk(!inkOn)};
  var pf=function(p){return .3+1.4*p};
  function cloneC(c){var k=document.createElement('canvas');k.width=c.width;k.height=c.height;k.getContext('2d').drawImage(c,0,0);return k}
  function drawStroke(x,W,H,st){
    var p=st.p,n=p.length;if(!n)return;x.save();x.lineCap='round';x.lineJoin='round';
    var P=p.map(function(q){return[q[0]*W,q[1]*H,q[2]]}),i;
    if(st.t==='hl'){
      x.globalCompositeOperation='multiply';x.strokeStyle=x.fillStyle=rgba(st.c,.55);x.lineWidth=st.w*W;
      if(n===1){x.beginPath();x.arc(P[0][0],P[0][1],st.w*W/2,0,6.3);x.fill()}
      else{x.beginPath();x.moveTo(P[0][0],P[0][1]);for(i=1;i<n-1;i++)x.quadraticCurveTo(P[i][0],P[i][1],(P[i][0]+P[i+1][0])/2,(P[i][1]+P[i+1][1])/2);x.lineTo(P[n-1][0],P[n-1][1]);x.stroke()}
    }else{
      x.strokeStyle=x.fillStyle=st.c;
      if(n===1){x.beginPath();x.arc(P[0][0],P[0][1],st.w*W*pf(P[0][2])/2,0,6.3);x.fill()}
      else{var m0=P[0];for(i=1;i<n;i++){var pj=P[i],m1=i===n-1?pj:[(pj[0]+P[i+1][0])/2,(pj[1]+P[i+1][1])/2];
        x.lineWidth=st.w*W*pf((pj[2]+P[i-1][2])/2);x.beginPath();x.moveTo(m0[0],m0[1]);
        if(i===n-1)x.lineTo(m1[0],m1[1]);else x.quadraticCurveTo(pj[0],pj[1],m1[0],m1[1]);x.stroke();m0=m1}}
    }
    x.restore()}
  function paintInk(c){var r=inkPages[+c.dataset.pg];if(r)r.strokes.forEach(function(st){drawStroke(c.getContext('2d'),c.width,c.height,st)})}
  function redrawPage(c){var x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);if(c._base)x.drawImage(c._base,0,0);paintInk(c)}
  function canvasOf(pg){return Array.from($('book').querySelectorAll('canvas')).find(function(c){return +c.dataset.pg===pg})}
  function savePageInk(pg){
    if(!cm)return Promise.resolve();var r=inkPages[pg],id=cm.id+':'+pg;
    if(!r||!r.strokes.length){delete inkPages[pg];return req('ink','readwrite',function(s){return s.delete(id)}).catch(function(){})}
    var c=canvasOf(pg);
    if(c){var t=document.createElement('canvas'),k=Math.min(1,260/c.width);t.width=Math.max(1,c.width*k|0);t.height=Math.max(1,c.height*k|0);t.getContext('2d').drawImage(c,0,0,t.width,t.height);r.img=t.toDataURL('image/jpeg',.8)}
    r.id=id;r.bookId=cm.id;r.page=pg;r.updated=Date.now();
    return req('ink','readwrite',function(s){return s.put(r)}).catch(function(){CR.ui.toast('Não foi possível salvar o desenho')})}
  function step(en,undoing){
    var r=inkPages[en.pg]=inkPages[en.pg]||{strokes:[]},list=en.k==='add'?[en.s]:en.ss,adding=(en.k==='add')!==undoing;
    if(adding)r.strokes=r.strokes.concat(list.filter(function(x){return r.strokes.indexOf(x)<0}));else r.strokes=r.strokes.filter(function(x){return list.indexOf(x)<0});
    var c=canvasOf(en.pg);if(c)redrawPage(c);savePageInk(en.pg)}
  function doUndo(){if(!inkOn||!undo.length)return;var en=undo.pop();redo.push(en);step(en,true)}
  function doRedo(){if(!inkOn||!redo.length)return;var en=redo.pop();undo.push(en);step(en,false)}
  function clearPage(){
    var r=inkPages[lastPg];if(!lastPg||!r||!r.strokes.length){CR.ui.toast('Não há desenhos na página em que você estava desenhando.');return}
    var en={k:'del',pg:lastPg,ss:r.strokes.slice()};undo.push(en);redo=[];r.strokes=[];var c=canvasOf(lastPg);if(c)redrawPage(c);savePageInk(lastPg);
    CR.ui.toast('Desenhos da página apagados','Desfazer',doUndo)}
  function eraseAt(c,pg,cx,cy){
    var r=inkPages[pg],W=c.width,H=c.height,rad=Math.max(10,W*.012),gone=[];if(!r)return gone;
    r.strokes=r.strokes.filter(function(st){var lim=rad+st.w*W/2,hit=false;lim*=lim;
      for(var i=0;i<st.p.length&&!hit;i++){var dx=st.p[i][0]*W-cx,dy=st.p[i][1]*H-cy;if(dx*dx+dy*dy<=lim)hit=true}
      if(hit)gone.push(st);return !hit});
    return gone}
  var spec=function(d){return{t:d.tool,c:ink[d.tool].c,w:SIZES[d.tool][ink[d.tool].s]}};
  function liveSeg(d){
    var c=d.c,x=c.getContext('2d'),W=c.width,H=c.height,st=spec(d),p=d.pts,n=p.length;
    if(st.t==='hl'){st.p=p;redrawPage(c);drawStroke(x,W,H,st);return}
    x.save();x.lineCap='round';x.strokeStyle=x.fillStyle=st.c;var a=[p[n-1][0]*W,p[n-1][1]*H];
    if(n===1){x.beginPath();x.arc(a[0],a[1],st.w*W*pf(p[0][2])/2,0,6.3);x.fill()}
    else{var q=[p[n-2][0]*W,p[n-2][1]*H],mid=[(q[0]+a[0])/2,(q[1]+a[1])/2],m0=d.m0||[p[0][0]*W,p[0][1]*H];
      x.lineWidth=st.w*W*pf((p[n-1][2]+p[n-2][2])/2);x.beginPath();x.moveTo(m0[0],m0[1]);
      if(n===2)x.lineTo(mid[0],mid[1]);else x.quadraticCurveTo(q[0],q[1],mid[0],mid[1]);x.stroke();d.m0=mid}
    x.restore()}
  function inkAdd(e){
    var d=drawing,c=d.c,r=d.r,list=(e.getCoalescedEvents&&e.getCoalescedEvents())||[];if(!list.length)list=[e];
    list.forEach(function(ev){
      var x=Math.max(0,Math.min(1,(ev.clientX-r.left)/r.width)),y=Math.max(0,Math.min(1,(ev.clientY-r.top)/r.height)),pr=ev.pointerType==='pen'?(ev.pressure||.5):.5;
      if(d.er){var g=eraseAt(c,d.pg,x*c.width,y*c.height);if(g.length){d.gone=d.gone.concat(g);redrawPage(c)}return}
      var L=d.pts[d.pts.length-1];if(L&&Math.abs(L[0]-x)*c.width<1.2&&Math.abs(L[1]-y)*c.height<1.2)return;
      d.pts.push([Math.round(x*1e4)/1e4,Math.round(y*1e4)/1e4,Math.round(pr*100)/100]);liveSeg(d)})}
  $('book').addEventListener('pointerdown',function(e){
    if(!inkOn||anim)return;var c=e.target;if(!c.dataset||!c.dataset.pg)return;
    if(e.pointerType==='pen')penAt=Date.now();else if(e.pointerType==='touch'&&Date.now()-penAt<2500)return;
    var er=ink.tool==='erase'||(e.buttons&32)>0;if(e.button>0&&!(e.buttons&32))return;
    e.preventDefault();lastPg=+c.dataset.pg;
    drawing={c:c,pg:lastPg,r:c.getBoundingClientRect(),er:er,pts:[],gone:[],m0:null,tool:ink.tool==='erase'?'pen':ink.tool};
    try{c.setPointerCapture(e.pointerId)}catch(x){}inkAdd(e)});
  document.addEventListener('pointermove',function(e){if(drawing)inkAdd(e)});
  function inkEnd(){
    var d=drawing;if(!d)return;drawing=null;
    if(d.er){if(d.gone.length){undo.push({k:'del',pg:d.pg,ss:d.gone});redo=[];savePageInk(d.pg)}return}
    if(!d.pts.length)return;
    var st=spec(d);st.p=d.pts;(inkPages[d.pg]=inkPages[d.pg]||{strokes:[]}).strokes.push(st);
    undo.push({k:'add',pg:d.pg,s:st});redo=[];redrawPage(d.c);savePageInk(d.pg)}
  document.addEventListener('pointerup',inkEnd);document.addEventListener('pointercancel',inkEnd);
  $('bmenu').onclick=function(){if(cm)nav('book',cm.id)};
  var sx=null;
  $('stage').addEventListener('touchstart',function(e){sx=e.touches[0].clientX},{passive:true});
  $('stage').addEventListener('touchend',function(e){
    if(sx===null||!pdf||zoom>1||markOn||inkOn)return;var d=e.changedTouches[0].clientX-sx;sx=null;
    if(Math.abs(d)>60){d<0?fwd():back()}});
  ['dragenter','dragover'].forEach(function(t){document.addEventListener(t,function(e){e.preventDefault();document.body.classList.add('drag')})});
  ['dragleave','drop'].forEach(function(t){document.addEventListener(t,function(e){
    e.preventDefault();document.body.classList.remove('drag');
    if(t==='drop'&&e.dataTransfer.files.length)addFiles(e.dataTransfer.files)})});
  var sp=$('splash');function endSplash(){if(!sp)return;var x=sp;sp=null;x.classList.add('out');setTimeout(function(){x.remove()},600)}
  setTimeout(endSplash,2400);sp.addEventListener('click',endSplash);
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
  CR.applySettings=function(){applyTheme();mode=S.get('mode');cover=S.get('cover');flipOn=S.get('flip');$('view').textContent=mode===2?'Duas páginas':'Uma página';$('cover').checked=cover;$('flip').setAttribute('aria-pressed',flipOn);if(view==='reader')render();if(CR.syncShell)CR.syncShell()};
  CR.nav=nav;CR.open=openBook;CR.title=title;CR.addFiles=addFiles;CR.applySettings();
  if(window.chauvin&&window.chauvin.onOpenFile)window.chauvin.onOpenFile(function(name,bytes){addFiles([new File([bytes],name,{type:'application/pdf'})],true)});
  nav('home');
  var rt;addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(render,200)});
})();
