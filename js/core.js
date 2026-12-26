/* Banyan TextLab - application core: state, pipeline, UI helpers */
(function (global) {
  'use strict';
  const PALETTES = {
    /* Banyan: earthy, print-friendly default; adjacent hues differ in lightness as well as hue */
    banyan: ['#1F5C45', '#C58423', '#3E6A93', '#A64B2A', '#86A97F', '#7B5A8C', '#D2B77A', '#2F8A86', '#6E5038', '#5E6B78', '#D49A8C', '#4E7A3A'],
    vibrant: ['#7C3AED', '#06B6D4', '#F43F5E', '#F59E0B', '#10B981', '#3B82F6', '#EC4899', '#84CC16', '#8B5CF6', '#14B8A6', '#EF4444', '#6366F1', '#F97316', '#22C55E', '#0EA5E9', '#D946EF'],
    okabe: ['#E69F00', '#56B4E9', '#009E73', '#F0E442', '#0072B2', '#D55E00', '#CC79A7', '#000000', '#999999', '#882255', '#44AA99', '#117733'],
    viridis: ['#440154', '#482878', '#3E4A89', '#31688E', '#26828E', '#1F9E89', '#35B779', '#6DCD59', '#B4DE2C', '#FDE725', '#2A788E', '#90D743'],
    mono: ['#111111', '#444444', '#777777', '#999999', '#BBBBBB', '#333333', '#666666', '#888888', '#AAAAAA', '#222222', '#555555', '#CCCCCC'],
    /* journal-style palettes as published in the ggsci R package (Xiao, 2024) */
    npg: ['#E64B35', '#4DBBD5', '#00A087', '#3C5488', '#F39B7F', '#8491B4', '#91D1C2', '#DC0000', '#7E6148', '#B09C85'],
    aaas: ['#3B4992', '#EE0000', '#008B45', '#631879', '#008280', '#BB0021', '#5F559B', '#A20056', '#808180', '#1B1919'],
    nejm: ['#BC3C29', '#0072B5', '#E18727', '#20854E', '#7876B1', '#6F99AD', '#FFDC91', '#EE4C97'],
    lancet: ['#00468B', '#ED0000', '#42B540', '#0099B4', '#925E9F', '#FDAF91', '#AD002A', '#ADB6B6', '#1B1919'],
    jama: ['#374E55', '#DF8F44', '#00A1D5', '#B24745', '#79AF97', '#6A6599', '#80796B'],
    bmj: ['#2A6EBB', '#F0AB00', '#C50084', '#7D5CC6', '#E37222', '#69BE28', '#00B2A9', '#CD202C', '#747678'],
    jco: ['#0073C2', '#EFC000', '#868686', '#CD534C', '#7AA6DC', '#003C67', '#8F7700', '#3B3B3B', '#A73030', '#4A6990'],
    frontiers: ['#D51317', '#F39200', '#EFD500', '#95C11F', '#007B3D', '#31B7BC', '#0094CD', '#164194', '#6F286A', '#706F6F'],
    d3: ['#1F77B4', '#FF7F0E', '#2CA02C', '#D62728', '#9467BD', '#8C564B', '#E377C2', '#7F7F7F', '#BCBD22', '#17BECF'],
    /* colour-blind-safe qualitative schemes: Paul Tol (tol-colors 2.2.0), IBM Design Library, Tableau 10 */
    tolbright: ['#4477AA', '#EE6677', '#228833', '#CCBB44', '#66CCEE', '#AA3377', '#BBBBBB'],
    tolvibrant: ['#0077BB', '#EE7733', '#33BBEE', '#EE3377', '#CC3311', '#009988', '#BBBBBB'],
    tolmuted: ['#332288', '#CC6677', '#DDCC77', '#117733', '#88CCEE', '#882255', '#44AA99', '#999933', '#AA4499', '#DDDDDD'],
    tolhc: ['#004488', '#DDAA33', '#BB5566', '#000000'],
    ibm: ['#648FFF', '#DC267F', '#FFB000', '#785EF0', '#FE6100'],
    tableau: ['#4E79A7', '#F28E2B', '#E15759', '#76B7B2', '#59A14F', '#EDC948', '#B07AA1', '#FF9DA7', '#9C755F', '#BAB0AC'],
    observable: ['#4269D0', '#EFB118', '#FF725C', '#6CC5B0', '#3CA951', '#FF8AB7', '#A463F2', '#97BBF5', '#9C6B4E', '#9498A0']
  };
  const PLASMA = [[0, '#0D0887'], [0.25, '#7E03A8'], [0.5, '#CC4778'], [0.75, '#F89540'], [1, '#F0F921']];
  const BANYAN_SEQ = [[0, '#F6EFDC'], [0.35, '#C9D3A8'], [0.65, '#6E9E7F'], [1, '#173A2C']];
  const SEQ = { banyan: BANYAN_SEQ, vibrant: PLASMA, okabe: 'Cividis', viridis: 'Viridis', mono: 'Greys', npg: 'YlGnBu', aaas: 'Blues', nejm: 'Cividis', lancet: 'Blues', jama: 'Cividis', bmj: 'Viridis', jco: 'Cividis', frontiers: 'Viridis', d3: 'Viridis', observable: 'Viridis', tolbright: 'Cividis', tolvibrant: 'Viridis', tolmuted: 'Cividis', tolhc: 'Cividis', ibm: 'Viridis', tableau: 'Viridis' };

  const S = global.S = {
    raw: [], docs: [], format: '', origin: '', version: 0, textVersion: 0, removedDup: 0, rawCount: 0,
    palette: (() => { let p = localStorage.getItem('bt_palette'); if (!localStorage.getItem('bt_design41')) { if (!p || p === 'banyan') p = 'vibrant'; try { localStorage.setItem('bt_design41', '1'); localStorage.setItem('bt_palette', p); } catch (e) { } } return p || 'vibrant'; })(), theme: localStorage.getItem('bt_theme') || 'light',
    settings: null, _s: { fields: ['title', 'abstract'], norm: 'lemma', kwNorm: 'lemma', academicStop: true, removeCopyright: true, minLen: 3, keepNumbers: false, customStop: '', thesaurus: '', yearFrom: '', yearTo: '', docTypes: [], query: '', dedupe: true },
    surf: new Map(), thes: new Map(), lex: null, current: 'home'
  };
  const U = global.U = {};
  U.PALETTES = PALETTES;
  const DEFAULT_SETTINGS = JSON.stringify(S._s); S.settings = S._s; delete S._s;
  U.defaultSettings = () => JSON.parse(DEFAULT_SETTINGS);
  U.pal = () => PALETTES[S.palette] || PALETTES.vibrant;
  U.seq = () => SEQ[S.palette] || 'Viridis';
  U.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  U.fmt = (x, d = 0) => (x == null || isNaN(x)) ? '–' : Number(x).toLocaleString('en-GB', { maximumFractionDigits: d, minimumFractionDigits: d });
  U.$ = (sel, root) => (root || document).querySelector(sel);
  U.$$ = (sel, root) => [...(root || document).querySelectorAll(sel)];
  U.L = t => { if (t == null) return ''; const s = S.surf.get(t); if (s) return s; return String(t).includes(' ') ? String(t).split(' ').map(w => S.surf.get(w) || w).join(' ') : t; };

  /* ------------------------------ toasts & busy overlay ------------------------------ */
  U.toast = (msg, kind = 'info') => {
    const t = document.createElement('div'); t.className = 'toast toast--' + kind; t.setAttribute('role', 'status'); t.textContent = msg;
    const box = U.$('#toasts'); while (box.children.length >= 3) box.firstElementChild.remove(); t.title = 'Click to dismiss'; t.addEventListener('click', () => t.remove()); box.appendChild(t); setTimeout(() => t.classList.add('toast--out'), 3800); setTimeout(() => t.remove(), 4300);
  };
  U.busy = (on, msg, pct) => {
    const o = U.$('#busy'); o.hidden = !on; if (msg) U.$('#busy-msg').textContent = msg;
    U.$('#busy-bar').style.width = (pct == null ? 0 : Math.round(pct * 100)) + '%';
    U.$('#busy-bar').parentElement.hidden = pct == null;
  };
  // Optional Cancel button on the busy overlay (used by live API retrieval).
  U.busyCancel = fn => { const b = U.$('#busy-cancel'); if (!b) return; b.hidden = !fn; b.disabled = false; b.textContent = 'Cancel'; b.onclick = fn ? () => { b.disabled = true; b.textContent = 'Stopping…'; fn(); } : null; };
  /* Clear the loaded dataset and every cached result; optionally restore default pre-processing settings. */
  U.clearData = (resetSettings) => {
    const keep = new Set(['palette', 'theme', 'settings', 'current', 'lex', '_enStop', 'codeRules', 'version', 'textVersion']);
    Object.keys(S).forEach(k => { if (!keep.has(k)) delete S[k]; });
    Object.assign(S, { raw: [], docs: [], format: '', origin: '', removedDup: 0, rawCount: 0, surf: new Map(), thes: new Map(), prepMs: 0 });
    if (resetSettings) { S.settings = U.defaultSettings(); delete S.codeRules; }
    S.version++; S.textVersion = (S.textVersion || 0) + 1;
    U.$('#app').classList.remove('has-data'); U.updateChip();
  };
  U.defer = fn => new Promise((res, rej) => setTimeout(() => { try { res(fn()); } catch (e) { rej(e); } }, 30));
  U.safe = async (label, fn) => { try { return await fn(); } catch (e) { console.error(e); U.toast(label + ': ' + (e.message || e), 'error'); U.busy(false); } };

  /* -------------------------------------- downloads ---------------------------------- */
  U.download = (name, content, mime = 'text/plain;charset=utf-8') => {
    const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  U.toCSV = (rows, cols) => {
    const q = v => { const s = Array.isArray(v) ? v.join('; ') : (v == null ? '' : String(v)); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    return '\uFEFF' + [cols.map(c => q(c.label)).join(','), ...rows.map(r => cols.map(c => q(c.raw ? c.raw(r) : r[c.key])).join(','))].join('\r\n');
  };
  U.toXLSX = (name, sheets) => {
    const wb = XLSX.utils.book_new();
    sheets.forEach(({ title, rows, cols }) => {
      const aoa = [cols.map(c => c.label), ...rows.map(r => cols.map(c => { const v = c.raw ? c.raw(r) : r[c.key]; const x = Array.isArray(v) ? v.join('; ') : v; return typeof x === 'string' && x.length > 32760 ? x.slice(0, 32740) + ' …[truncated]' : x; }))];
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), title.slice(0, 31).replace(/[\\/?*\[\]:]/g, ' '));
    });
    XLSX.writeFile(wb, name);
  };

  /* --------------------------------------- plots ------------------------------------- */
  const isDark = () => S.theme === 'dark';
  U.plot = (el, data, layout = {}, opts = {}) => {
    const node = typeof el === 'string' ? document.getElementById(el) : el;
    if (!node) return;
    const txt = isDark() ? '#E2E8F0' : '#1F2937', grid = isDark() ? 'rgba(148,163,184,.14)' : 'rgba(15,23,42,.08)';
    const base = {
      font: { family: 'Inter, Segoe UI, system-ui, sans-serif', size: 12, color: txt }, paper_bgcolor: 'rgba(0,0,0,0)', plot_bgcolor: 'rgba(0,0,0,0)',
      colorway: U.pal(), margin: { l: 60, r: 24, t: 36, b: 52 }, hoverlabel: { font: { family: 'Inter, sans-serif' }, bgcolor: isDark() ? '#1E293B' : '#FFFFFF', bordercolor: isDark() ? '#334155' : '#E2E8F0' }, legend: { orientation: 'h', y: -0.18 },
      xaxis: { gridcolor: grid, zerolinecolor: grid, automargin: true }, yaxis: { gridcolor: grid, zerolinecolor: grid, automargin: true }
    };
    const merged = Object.assign({}, base, layout);
    ['xaxis', 'yaxis'].forEach(k => { if (layout[k]) merged[k] = Object.assign({}, base[k], layout[k]); });
    const name = (node.dataset.name || node.id || 'banyan_chart');
    Plotly.react(node, data, merged, {
      responsive: true, displaylogo: false, topojsonURL: 'vendor/', modeBarButtonsToRemove: ['lasso2d', 'select2d'],
      toImageButtonOptions: { format: 'png', scale: 4, filename: name },
      modeBarButtonsToAdd: [{ name: 'Publication export (TIFF, PDF, EPS, SVG…)', icon: Plotly.Icons.disk, click: gd => global.PUB ? PUB.open(gd) : Plotly.downloadImage(gd, { format: 'svg', filename: name }) }]
    });
    if (global.PUB && opts.figbar !== false) PUB.attach(node);
  };

  /* --------------------------------------- tables ------------------------------------ */
  U.table = (container, cols, rows, opts = {}) => {
    const root = typeof container === 'string' ? document.getElementById(container) : container;
    const st = { page: 0, size: opts.pageSize || 12, sort: opts.sort || null, dir: opts.dir || -1, q: '' };
    const name = opts.name || 'table';
    root.innerHTML = `<div class="tbl-tools"><input class="input input--sm" type="search" placeholder="Filter rows…" aria-label="Filter table rows"><span class="tbl-info"></span><span class="spacer"></span><button class="btn btn--ghost btn--sm" data-act="csv">CSV</button><button class="btn btn--ghost btn--sm" data-act="xlsx">Excel</button><button class="btn btn--ghost btn--sm" data-act="docx" title="APA-style three-line table">Word</button><button class="btn btn--ghost btn--sm" data-act="tex" title="LaTeX booktabs">LaTeX</button><button class="btn btn--ghost btn--sm" data-act="md">Markdown</button></div><div class="tbl-wrap"><table class="tbl"><thead></thead><tbody></tbody></table></div><div class="tbl-pager"><button class="btn btn--ghost btn--sm" data-act="prev" aria-label="Previous page">‹</button><span class="pg"></span><button class="btn btn--ghost btn--sm" data-act="next" aria-label="Next page">›</button></div>`;
    const thead = U.$('thead', root), tbody = U.$('tbody', root);
    const filtered = () => { let r = rows; if (st.q) { const q = st.q.toLowerCase(); r = r.filter(x => cols.some(c => String(c.raw ? c.raw(x) : x[c.key]).toLowerCase().includes(q))); } if (st.sort) { const c = cols.find(c => c.key === st.sort); const g = c.raw || (x => x[c.key]); r = [...r].sort((a, b) => { const va = g(a), vb = g(b); return (typeof va === 'number' && typeof vb === 'number' ? va - vb : String(va).localeCompare(String(vb))) * st.dir; }); } return r; };
    const draw = () => {
      thead.innerHTML = '<tr>' + cols.map(c => `<th scope="col" data-k="${c.key}" class="${c.num ? 'num' : ''}" tabindex="0">${U.esc(c.label)}${st.sort === c.key ? (st.dir > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('') + '</tr>';
      const r = filtered(); const pages = Math.max(1, Math.ceil(r.length / st.size)); st.page = Math.min(st.page, pages - 1);
      tbody.innerHTML = r.slice(st.page * st.size, (st.page + 1) * st.size).map(x => '<tr>' + cols.map(c => { const v = c.fmt ? c.fmt(x) : U.esc(c.raw ? c.raw(x) : x[c.key]); return `<td class="${c.num ? 'num' : ''}">${v}</td>`; }).join('') + '</tr>').join('') || `<tr><td colspan="${cols.length}" class="muted">No rows</td></tr>`;
      U.$('.pg', root).textContent = `Page ${st.page + 1} / ${pages}`; U.$('.tbl-info', root).textContent = `${U.fmt(r.length)} rows`;
    };
    thead.addEventListener('click', e => { const th = e.target.closest('th'); if (!th) return; const k = th.dataset.k; if (st.sort === k) st.dir *= -1; else { st.sort = k; st.dir = -1; } draw(); });
    thead.addEventListener('keydown', e => { if (e.key === 'Enter') e.target.click(); });
    U.$('input', root).addEventListener('input', e => { st.q = e.target.value; st.page = 0; draw(); });
    root.addEventListener('click', e => {
      const b = e.target.closest('button[data-act]'); if (!b) return; const a = b.dataset.act;
      if (a === 'prev') { st.page = Math.max(0, st.page - 1); draw(); } else if (a === 'next') { st.page++; draw(); }
      else if (a === 'csv') U.download(name + '.csv', U.toCSV(filtered(), cols), 'text/csv;charset=utf-8');
      else if (a === 'xlsx') U.toXLSX(name + '.xlsx', [{ title: name, rows: filtered(), cols }]);
      else if (['docx', 'tex', 'md'].includes(a)) U.safe('Table export', () => U.tableExport(a, name, filtered(), cols, opts.caption));
    });
    draw();
    return { redraw: draw };
  };

  /* ------------------------------------ data pipeline -------------------------------- */
  const dedupKey = d => d.doi ? 'doi:' + d.doi : 't:' + d.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '').slice(0, 400) + ':' + (d.year || '');
  U.loadRecords = (records, format, origin, append) => {
    let all = append ? S.raw.concat(records) : records;
    const before = all.length; let removed = 0;
    if (S.settings.dedupe) { const seen = new Set(); all = all.filter(d => { const k = dedupKey(d); if (seen.has(k)) { removed++; return false; } seen.add(k); return true; }); }
    all.forEach((d, i) => { d._i = i; });
    S.raw = all; S.rawCount = before; S.removedDup = removed;
    S.format = append && S.format ? (S.format.includes(format) ? S.format : S.format + ' + ' + format) : format;
    S.origin = append && S.origin ? S.origin + ' + ' + origin : origin;
    U.applyFilters(true);
    U.$('#app').classList.add('has-data');
    U.toast(`Loaded ${U.fmt(all.length)} records${removed ? ` (${removed} duplicates merged)` : ''}`, 'success');
  };
  U.applyFilters = (retext) => {
    const st = S.settings; const yf = +st.yearFrom || -Infinity, yt = +st.yearTo || Infinity; const q = st.query.trim().toLowerCase();
    S.docs = S.raw.filter(d => (!d.year || (d.year >= yf && d.year <= yt)) && (!st.yearFrom && !st.yearTo || d.year) && (!st.docTypes.length || st.docTypes.includes(d.docType || 'Unspecified')) && (!q || (d.title + ' ' + d.abstract + ' ' + d.keywords.join(' ')).toLowerCase().includes(q)));
    if (retext !== false) U.prepare(); else S.version++;
    U.updateChip();
  };
  U.prepare = () => {
    const t0 = performance.now(); const st = S.settings;
    const opts = { norm: st.norm, academicStop: st.academicStop, removeCopyright: st.removeCopyright, minLen: +st.minLen || 3, keepNumbers: st.keepNumbers, customStop: st.customStop.split(/[;,\n]/).map(x => x.trim()).filter(Boolean) };
    const stop = NLP.makeStopSet(opts);
    const surface = new Map(); if (st.norm !== 'none') opts.surface = surface;
    // thesaurus: "variant1, variant2 => preferred"
    S.thes = new Map();
    st.thesaurus.split('\n').forEach(line => { const m = line.split(/=>|→|=/); if (m.length < 2) return; const target = m[m.length - 1].trim().toLowerCase(); m.slice(0, -1).join(',').split(/[,;]/).map(x => x.trim().toLowerCase()).filter(Boolean).forEach(v => S.thes.set(NLP.normTerm(v, st.kwNorm), NLP.normTerm(target, st.kwNorm))); });
    const thesTok = new Map([...S.thes].filter(([k]) => !k.includes(' ')).map(([k, v]) => [NLP.normTerm(k, st.norm), v]));
    const kwSurf = new Map();
    for (const d of S.docs) {
      const text = st.fields.map(f => f === 'keywords' ? d.keywords.join('. ') : f === 'indexKeywords' ? d.indexKeywords.join('. ') : (d[f] || '')).filter(Boolean).join('. ');
      let segs = NLP.tokenizeSegments(text, opts, stop);
      if (thesTok.size) segs = segs.map(sg => sg.map(w => thesTok.get(w) || w));
      d._segs = segs; d._tok = segs.flat();
      const nk = (arr) => [...new Set(arr.map(k => { const raw = k.toLowerCase().trim(); let n = NLP.normTerm(k, st.kwNorm); n = S.thes.get(n) || n; if (n) { let m = kwSurf.get(n); if (!m) { m = new Map(); kwSurf.set(n, m); } m.set(raw, (m.get(raw) || 0) + 1); } return n; }).filter(Boolean))];
      d._kw = nk(d.keywords); d._ikw = nk(d.indexKeywords);
    }
    S.surf = new Map();
    const best = m => [...m.entries()].sort((a, b) => b[1] - a[1])[0][0];
    surface.forEach((m, k) => S.surf.set(k, best(m)));
    kwSurf.forEach((m, k) => { if (!S.surf.has(k) || k.includes(' ')) S.surf.set(k, best(m)); });
    S.version++; S.textVersion++; S.prepMs = performance.now() - t0;
  };
  // items for network / trend style analyses
  U.items = (d, field) => {
    switch (field) {
      case 'keywords': return d._kw;
      case 'indexKeywords': return d._ikw;
      case 'allKeywords': return [...new Set([...d._kw, ...d._ikw])];
      case 'terms': return [...new Set([...d._tok, ...NLP.ngrams(d._segs, 2)])];
      case 'unigrams': return [...new Set(d._tok)];
      case 'bigrams': return [...new Set(NLP.ngrams(d._segs, 2))];
      case 'authors': return [...new Set(d.authors)];
      case 'countries': return [...new Set(d.countries)];
      case 'affiliations': return [...new Set(d.affiliations)];
      case 'source': return d.source ? [d.source] : [];
      case 'year': return d.year ? [String(d.year)] : [];
      case 'docType': return [d.docType || 'Unspecified'];
      default: return [];
    }
  };
  U.FIELD_LABELS = { keywords: 'Author keywords', indexKeywords: 'Index keywords / Keywords Plus / MeSH', allKeywords: 'All keywords', terms: 'Title/abstract terms (1–2-grams)', unigrams: 'Title/abstract words', bigrams: 'Title/abstract bigrams', authors: 'Authors', countries: 'Countries', affiliations: 'Affiliations', source: 'Sources', year: 'Year', docType: 'Document type' };
  U.fieldOptions = (list, sel) => list.map(f => `<option value="${f}" ${f === sel ? 'selected' : ''}>${U.FIELD_LABELS[f]}</option>`).join('');
  U.bestKwField = () => { if (U._bkf && U._bkf.docs === S.docs && U._bkf.n === S.docs.length) return U._bkf.v; const k = S.docs.filter(d => d._kw.length).length, i = S.docs.filter(d => d._ikw.length).length; const v = k >= S.docs.length * 0.3 ? 'keywords' : i >= S.docs.length * 0.3 ? 'indexKeywords' : 'terms'; U._bkf = { docs: S.docs, n: S.docs.length, v }; return v; };

  U.updateChip = () => {
    if (U.renderDsBar) U.renderDsBar();
    const chip = U.$('#data-chip'); if (!S.raw.length) { chip.textContent = 'No dataset loaded'; return; }
    const ys = S.docs.map(d => d.year).filter(Boolean);
    chip.innerHTML = `<b>${U.fmt(S.docs.length)}</b> docs${S.docs.length !== S.raw.length ? ` <span class="muted">of ${U.fmt(S.raw.length)}</span>` : ''} · ${ys.length ? Math.min(...ys) + '–' + Math.max(...ys) : 'no years'} · ${U.esc(S.origin)}`;
  };

  /* ------------------------------------ worker bridge -------------------------------- */
  U.work = (msg, label) => new Promise((resolve, reject) => {
    const w = new Worker('js/worker.js?v=5.3');
    U.busy(true, label, 0);
    w.onmessage = e => { const m = e.data; if (m.type === 'progress') U.busy(true, label, m.value); else if (m.type === 'done') { w.terminate(); U.busy(false); resolve(m.result); } else if (m.type === 'error') { w.terminate(); U.busy(false); reject(new Error(m.message)); } };
    w.onerror = e => { w.terminate(); U.busy(false); reject(new Error(e.message || 'Worker failed')); };
    w.postMessage(msg);
  });
  // vocabulary + document vectors for topic models
  U.buildVocab = (opts) => {
    const docsTok = S.docs.map(d => opts.bigrams ? [...d._tok, ...NLP.ngrams(d._segs, 2)] : d._tok);
    const df = new Map(); docsTok.forEach(t => new Set(t).forEach(w => df.set(w, (df.get(w) || 0) + 1)));
    const N = docsTok.length; const maxDf = (opts.maxDf || 0.6) * N;
    let vocab = [...df.entries()].filter(([, c]) => c >= (opts.minDf || 2) && c <= maxDf).sort((a, b) => b[1] - a[1]).slice(0, opts.maxVocab || 5000).map(x => x[0]);
    const id = new Map(vocab.map((w, i) => [w, i])); const termFreq = new Array(vocab.length).fill(0);
    const docs = docsTok.map(t => { const a = []; t.forEach(w => { const i = id.get(w); if (i != null) { a.push(i); termFreq[i]++; } }); return a; });
    const rows = docs.map(a => { const c = new Map(); a.forEach(i => c.set(i, (c.get(i) || 0) + 1)); const ii = [], vv = []; let n = 0; c.forEach((f, i) => { const v = (1 + Math.log(f)) * Math.log(N / df.get(vocab[i])); ii.push(i); vv.push(v); n += v * v; }); n = Math.sqrt(n) || 1; return { i: ii, v: vv.map(x => x / n) }; });
    return { vocab, docs, rows, termFreq, V: vocab.length };
  };
})(window);
