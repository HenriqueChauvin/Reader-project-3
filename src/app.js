(function(){
  var $=function(i){return document.getElementById(i)},root=document.documentElement;
  var pdf=null,buf=null,fname='',cm=null,books=[],view='lib',order=[],n=0,cur=1,zoom=1,token=0,mode=2,cover=true,dir='0px',flipOn=false,flipDir=0,anim=false,curSlots=null;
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
      if(my!==token)return;cs.push(c);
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
  var VIEWS={home:'v-home',lib:'lib',prog:'v-prog',goals:'v-goals',set:'v-set'};
  function setView(v){view=v;Object.keys(VIEWS).forEach(function(k){$(VIEWS[k]).hidden=k!==v});$('reader').hidden=v!=='reader';$('rfoot').hidden=v!=='reader';$('tools').hidden=v!=='reader';$('title').hidden=v!=='reader';if(v!=='reader')document.title='Chauvin Reading'}
  async function thumbOf(d){
    var p=await d.getPage(1),v=p.getViewport({scale:260/p.getViewport({scale:1}).width}),c=document.createElement('canvas');
    c.width=v.width|0;c.height=v.height|0;await p.render({canvasContext:c.getContext('2d'),viewport:v}).promise;return c.toDataURL('image/jpeg',.72)}
  async function leaveReader(){token++;if(cm){await save();await CR.tracker.end()}cm=null}
  async function nav(v){if(view==='reader')await leaveReader();if(v==='lib')await renderLib();setView(v);if(CR.views[v])await CR.views[v]();var m=document.querySelector('.view:not([hidden]),#lib:not([hidden])');if(m)m.scrollTop=0}
  async function renderLib(){
    try{books=(await req('meta','readonly',function(s){return s.getAll()}))||[]}
    catch(e){books=[];$('msg').textContent='Este navegador não permitiu guardar livros. Você ainda pode ler, mas a biblioteca não será salva.'}
    var q=$('q').value.trim().toLowerCase(),hero=$('hero'),grid=$('grid');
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
      var ed=el('button','rm','✎');ed.style.right='2.2rem';ed.title='Renomear';ed.setAttribute('aria-label','Renomear '+title(b));ed.onclick=async function(){var t=prompt('Nome do livro:',title(b));if(!t||!t.trim())return;b.title=t.trim();await req('meta','readwrite',function(s){return s.put(b)});renderLib()};
      a.append(c,el('div','ti',title(b)),pr,el('div','sub',b.last?'Página '+(b.cur||1)+' de '+tot(b):b.pages+' páginas'),rm,ed);grid.append(a)})}
  async function addFiles(list,openAfter){
    var fs=Array.from(list).filter(function(f){return /\.pdf$/i.test(f.name)||f.type==='application/pdf'});
    if(!fs.length){$('msg').textContent='Escolha arquivos PDF.';return}
    await window.__ready;var okIds=[],bad=[];
    for(var i=0;i<fs.length;i++){
      $('msg').textContent='Adicionando '+(i+1)+' de '+fs.length+': '+fs[i].name;
      try{
        var f=fs[i],b=await f.arrayBuffer(),d=await pdfjsLib.getDocument(opts(b)).promise,id=f.name+':'+f.size;
        var old=await req('meta','readonly',function(s){return s.get(id)}).catch(function(){return null});
        var m=old||{id:id,name:f.name,cur:1,order:null,last:0,added:Date.now()};
        m.pages=d.numPages;m.thumb=await thumbOf(d);try{d.cleanup()}catch(x){}
        await req('files','readwrite',function(s){return s.put(b,id)});
        await req('meta','readwrite',function(s){return s.put(m)});okIds.push(id)
      }catch(e){bad.push(fs[i].name)}
    }
    $('msg').textContent=bad.length?'Não foi possível adicionar: '+bad.join(', ')+'. Verifique se são PDFs válidos e sem senha.':(okIds.length+(okIds.length>1?' livros adicionados.':' livro adicionado.'));
    await renderLib();
    if(view!=='reader')setView('lib');
    if(openAfter&&okIds.length===1&&!bad.length){openBook(okIds[0]);return}
    var added=books.filter(function(b){return okIds.indexOf(b.id)>=0});
    if(added.length===1)CR.ui.modal({img:added[0].thumb,title:'Livro adicionado',text:title(added[0])+' já está na sua biblioteca.',buttons:[{label:'Abrir agora',primary:true,onclick:function(){openBook(added[0].id)}},{label:'Ficar na biblioteca'}]});
    else if(added.length>1)CR.ui.modal({title:added.length+' livros adicionados',text:'Todos já estão na sua biblioteca.',buttons:[{label:'Ok',primary:true}]})
  }
  async function openBook(id){
    var op=null;
    try{
      await window.__ready;
      var m=await req('meta','readonly',function(s){return s.get(id)});
      op=CR.ui.openAnim(m,title(m),(m.cur>1&&m.last)?'Continuando da página '+m.cur:'Começando a leitura');
      var b=await req('files','readonly',function(s){return s.get(id)});
      pdf=await pdfjsLib.getDocument(opts(b)).promise;
      buf=b;fname=m.name;cm=m;
      order=m.order&&m.order.length&&m.order.every(function(x){return x>=1&&x<=pdf.numPages})?m.order:seq(pdf.numPages);
      n=order.length;cur=Math.max(1,Math.min(m.cur||1,n));
      $('stage').classList.remove('empty');$('book').replaceChildren();curSlots=null;
      $('exp').hidden=!window.__OFFLINE;$('restore').hidden=n===pdf.numPages;
      $('title').textContent=title(m);document.title=title(m)+' – Chauvin Reading';
      CR.tracker.begin(cm);setView('reader');await render();await op.finish();
    }catch(e){cm=null;if(op)op.cancel();alert('Não foi possível abrir este livro ('+String(e&&e.message||e).slice(0,120)+').');setView('lib')}
  }
  function parse(s){var out={};s.split(/[,;\s]+/).forEach(function(t){
    var m=t.match(/^(\d+)(?:-(\d+))?$/);if(!m)return;var a=+m[1],b=+(m[2]||m[1]);
    for(var i=Math.min(a,b);i<=Math.max(a,b);i++)out[i]=1});return out}
  function setOrder(o){order=o;n=o.length;$('restore').hidden=n===pdf.numPages;go(Math.min(cur,n))}

  $('file').onchange=function(e){addFiles(e.target.files);e.target.value=''};
  $('home').onclick=function(){nav('home')};$('back').onclick=function(){nav('lib')};$('q').oninput=renderLib;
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
    if(!pdf||zoom>1)return;var r=this.getBoundingClientRect(),x=(e.clientX-r.left)/r.width;
    if(x<.3)back();else if(x>.7)fwd()});
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&view==='reader'&&$('modal').hidden&&!document.fullscreenElement){nav('lib');return}
    if(view!=='reader'||!pdf||/INPUT|SELECT|SUMMARY/.test(e.target.tagName))return;
    var k=e.key;
    if(k==='ArrowRight'||k==='PageDown'||k===' '){e.preventDefault();fwd()}
    else if(k==='ArrowLeft'||k==='PageUp'){back()}
    else if(k==='Home')go(1);else if(k==='End')go(n);
    else if(k==='f'||k==='F')$('full').click();else if(k==='n'||k==='N')$('night').click();
    else if(k==='+'||k==='-'){var z=$('zoom'),i=Math.max(0,Math.min(z.options.length-1,z.selectedIndex+(k==='+'?1:-1)));z.selectedIndex=i;z.onchange({target:z})}
  });
  var sx=null;
  $('stage').addEventListener('touchstart',function(e){sx=e.touches[0].clientX},{passive:true});
  $('stage').addEventListener('touchend',function(e){
    if(sx===null||!pdf||zoom>1)return;var d=e.changedTouches[0].clientX-sx;sx=null;
    if(Math.abs(d)>60){d<0?fwd():back()}});
  ['dragenter','dragover'].forEach(function(t){document.addEventListener(t,function(e){e.preventDefault();document.body.classList.add('drag')})});
  ['dragleave','drop'].forEach(function(t){document.addEventListener(t,function(e){
    e.preventDefault();document.body.classList.remove('drag');
    if(t==='drop'&&e.dataTransfer.files.length)addFiles(e.dataTransfer.files)})});
  var sp=$('splash');function endSplash(){if(!sp)return;var x=sp;sp=null;x.classList.add('out');setTimeout(function(){x.remove()},600)}
  setTimeout(endSplash,2400);sp.addEventListener('click',endSplash);
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
  CR.applySettings=function(){applyTheme();mode=S.get('mode');cover=S.get('cover');flipOn=S.get('flip');$('view').textContent=mode===2?'Duas páginas':'Uma página';$('cover').checked=cover;$('flip').setAttribute('aria-pressed',flipOn);if(view==='reader')render()};
  CR.nav=nav;CR.open=openBook;CR.title=title;CR.applySettings();
  if(window.chauvin&&window.chauvin.onOpenFile)window.chauvin.onOpenFile(function(name,bytes){addFiles([new File([bytes],name,{type:'application/pdf'})],true)});
  nav('home');
  var rt;addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(render,200)});
})();
