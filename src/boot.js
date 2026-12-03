// Carrega as bibliotecas locais (pasta vendor) antes do app começar.
window.__OFFLINE=1;
window.__WASM=new URL('vendor/wasm/',location.href).href;
window.__FONTS=new URL('vendor/standard_fonts/',location.href).href;
window.__ready=(async function(){
  var lib=await import('./vendor/pdf.min.mjs');
  lib.GlobalWorkerOptions.workerSrc=new URL('vendor/pdf.worker.min.mjs',location.href).href;
  window.pdfjsLib=lib;
  await new Promise(function(ok,no){var s=document.createElement('script');s.src='vendor/pdf-lib.min.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)});
})();
