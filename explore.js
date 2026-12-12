'use strict';
// Busca e download de livros em fontes legais (Internet Archive e OpenStax).
// Roda no processo principal do Electron: não depende de CORS e só fala com sites da lista permitida.
const cfg = { ia: 'https://archive.org', os: 'https://openstax.org' };
const EXTRA_HOSTS = [];
const MAX_BYTES = 500 * 1024 * 1024;
const UA = 'Akademia/1.5 (leitor de PDFs de uso pessoal)';
const OPEN_HOSTS = ['archive.org', 'openstax.org', 'dominiopublico.gov.br', 'dominiopublico.mec.gov.br', 'scielo.org'];

const hostIn = (h, list) => list.some((d) => h === d || h.endsWith('.' + d));
const allowed = () => ['archive.org', 'openstax.org', new URL(cfg.ia).hostname, new URL(cfg.os).hostname].concat(EXTRA_HOSTS);
function checkUrl(u) {
  const x = new URL(u);
  if (!/^https?:$/.test(x.protocol)) throw new Error('Endereço não permitido.');
  if (!hostIn(x.hostname, allowed())) throw new Error('Site não permitido.');
  return x;
}
async function getJSON(u) {
  checkUrl(u);
  const r = await fetch(u, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(25000) });
  if (!r.ok) throw new Error('O site respondeu com erro ' + r.status + '.');
  checkUrl(r.url || u);
  return r.json();
}
async function streamDownload(url, onProgress) {
  checkUrl(url);
  const r = await fetch(url, { headers: { 'User-Agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(600000) });
  if (!r.ok) throw new Error('O site respondeu com erro ' + r.status + '.');
  checkUrl(r.url || url);
  const total = +r.headers.get('content-length') || 0;
  if (total > MAX_BYTES) throw new Error('Arquivo grande demais (limite de 500 MB).');
  const chunks = []; let got = 0; const rd = r.body.getReader();
  for (;;) {
    const { done, value } = await rd.read(); if (done) break;
    got += value.length; if (got > MAX_BYTES) { rd.cancel(); throw new Error('Arquivo grande demais (limite de 500 MB).'); }
    chunks.push(Buffer.from(value)); if (onProgress) onProgress(got, total);
  }
  const buf = Buffer.concat(chunks);
  if (buf.subarray(0, 1024).indexOf('%PDF') < 0) throw new Error('O arquivo baixado não é um PDF válido.');
  return buf;
}
const safeName = (t) => (String(t || 'livro').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) || 'livro') + '.pdf';
const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
async function pool(list, n, fn) { let i = 0; await Promise.all(Array.from({ length: Math.min(n, list.length) }, async () => { while (i < list.length) { const x = list[i++]; await fn(x); } })); }

// ---------- Internet Archive ----------
const LEGAL = '(date:[* TO 1930-12-31] OR licenseurl:(*creativecommons.org* OR *publicdomain*))';
const clean = (s) => String(s || '').replace(/[^\p{L}\p{N}\s'’-]/gu, ' ').replace(/\s+/g, ' ').trim();
async function searchIA(q, page) {
  const t = clean(q), pg = Math.max(1, +page || 1), rows = 24;
  const p = new URLSearchParams();
  ['identifier', 'title', 'creator', 'date', 'licenseurl', 'downloads', 'format', 'language'].forEach((f) => p.append('fl[]', f));
  p.set('q', (t ? '(' + t + ') AND ' : '') + 'mediatype:texts AND NOT access-restricted-item:true AND ' + LEGAL);
  p.set('rows', String(rows)); p.set('page', String(pg)); p.set('output', 'json');
  if (!t) p.append('sort[]', 'downloads desc');
  const j = await getJSON(cfg.ia + '/advancedsearch.php?' + p.toString());
  const resp = j.response || { docs: [], numFound: 0 }, total = resp.numFound || 0;
  const items = (resp.docs || []).filter((d) => !d.format || [].concat(d.format).some((f) => /pdf/i.test(f))).map((d) => {
    const year = String(d.date || '').slice(0, 4), cr = Array.isArray(d.creator) ? d.creator[0] : d.creator, lic = d.licenseurl;
    return { src: 'ia', id: d.identifier, title: [].concat(d.title || d.identifier)[0], author: cr || '', year,
      license: lic ? 'Licença aberta' : (year && +year <= 1930 ? 'Domínio público' : ''), cover: cfg.ia + '/services/img/' + encodeURIComponent(d.identifier), page: cfg.ia + '/details/' + encodeURIComponent(d.identifier) };
  });
  return { items, total, page: pg, more: pg * rows < total };
}
async function downloadIA(id, onProgress) {
  const m = await getJSON(cfg.ia + '/metadata/' + encodeURIComponent(id));
  const rank = (f) => { const t = String(f.format || ''); return /^Text PDF$/i.test(t) ? 0 : /Image Container PDF/i.test(t) ? 1 : /PDF/i.test(t) ? 2 : 3; };
  const files = (m.files || []).filter((f) => /\.pdf$/i.test(f.name || '')).sort((a, b) => rank(a) - rank(b) || (+b.size || 0) - (+a.size || 0));
  if (!files.length) throw new Error('Este item não tem arquivo PDF para baixar.');
  const f = files.find((x) => (+x.size || 0) <= MAX_BYTES) || files[0];
  const url = cfg.ia + '/download/' + encodeURIComponent(id) + '/' + f.name.split('/').map(encodeURIComponent).join('/');
  const title = (m.metadata && [].concat(m.metadata.title || id)[0]) || id;
  return { name: safeName(title), bytes: await streamDownload(url, onProgress) };
}

// ---------- OpenStax ----------
let osCache = null, osAt = 0;
async function loadOS() {
  if (osCache && Date.now() - osAt < 6 * 3600e3) return osCache;
  const fields = 'title,cover_url,pdf_url,high_resolution_pdf_url,book_state,publish_date,license_name,license_version,authors,book_subjects';
  let off = 0, items = [], total = Infinity;
  for (let i = 0; i < 10 && off < total; i++) {
    const j = await getJSON(cfg.os + '/apps/cms/api/v2/pages/?type=books.Book&fields=' + fields + '&limit=20&offset=' + off);
    const arr = j.items || []; total = (j.meta && j.meta.total_count) || arr.length; items = items.concat(arr); off += arr.length; if (!arr.length) break;
  }
  await pool(items.filter((b) => b.pdf_url === undefined && b.high_resolution_pdf_url === undefined && b.meta && b.meta.detail_url), 6, async (b) => { try { Object.assign(b, await getJSON(b.meta.detail_url)); } catch (e) { /* ignora */ } });
  osCache = items.filter((b) => /live|new_edition/.test(b.book_state || 'live')).map((b) => ({
    src: 'os', id: String(b.id), title: b.title || 'Sem título',
    author: (b.authors || []).slice(0, 3).map((a) => a && a.value && a.value.name).filter(Boolean).join(', '), year: String(b.publish_date || '').slice(0, 4),
    license: b.license_name ? b.license_name + (b.license_version ? ' ' + b.license_version : '') : 'Licença aberta', cover: b.cover_url || '',
    page: (b.meta && b.meta.html_url) || '', subjects: (b.book_subjects || []).map((s) => s && s.subject_name).filter(Boolean), pdf: b.high_resolution_pdf_url || b.pdf_url || ''
  })).filter((x) => x.pdf).sort((a, b) => a.title.localeCompare(b.title));
  osAt = Date.now();
  return osCache;
}
async function searchOS(q, page) {
  const all = await loadOS(), words = norm(q).split(/\s+/).filter(Boolean), pg = Math.max(1, +page || 1), rows = 24;
  const hit = all.filter((b) => { const t = norm(b.title + ' ' + b.author + ' ' + b.subjects.join(' ')); return words.every((w) => t.indexOf(w) >= 0); });
  return { items: hit.slice((pg - 1) * rows, pg * rows).map(({ pdf, ...rest }) => rest), total: hit.length, page: pg, more: pg * rows < hit.length };
}
async function downloadOS(id, onProgress) {
  const b = (await loadOS()).find((x) => x.id === String(id));
  if (!b) throw new Error('Livro não encontrado no catálogo do OpenStax.');
  return { name: safeName(b.title), bytes: await streamDownload(b.pdf, onProgress) };
}

module.exports = {
  search: (src, q, page) => (src === 'ia' ? searchIA(q, page) : src === 'os' ? searchOS(q, page) : Promise.reject(new Error('Fonte desconhecida.'))),
  download: (src, id, onProgress) => (src === 'ia' ? downloadIA(id, onProgress) : src === 'os' ? downloadOS(id, onProgress) : Promise.reject(new Error('Fonte desconhecida.'))),
  canOpen: (u) => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) && hostIn(x.hostname, OPEN_HOSTS); } catch (e) { return false; } },
  _config: (c) => { Object.assign(cfg, c); EXTRA_HOSTS.push(new URL(cfg.ia).hostname, new URL(cfg.os).hostname); osCache = null; }
};
