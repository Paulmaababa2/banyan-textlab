/* Banyan TextLab - views (part D): corpus linguistics, keyword extraction and multivariate analysis */
(function (global) {
  'use strict';
  const { $, esc, fmt, plot, table, L, card, chart, kpi, needData } = U;
  const V = global.Views; const A = global.Analytics;
  const rawText = d => (d.title || '') + '. ' + (d.abstract || '');
  const STOP = () => (S._enStop = S._enStop || new Set([...(NLP.EN_STOP || [])]));
  const tokFreq = docs => { const m = new Map(); docs.forEach(d => d._tok.forEach(t => m.set(t, (m.get(t) || 0) + 1))); return m; };
  const termList = (id, n = 300) => `<datalist id="${id}">${A.top(tokFreq(S.docs), n).map(([t]) => `<option value="${esc(L(t))}">`).join('')}</datalist>`;
  const toTok = w => { w = String(w || '').trim().toLowerCase(); if (!w) return ''; for (const [k, v] of S.surf) if (v.toLowerCase() === w) return k; return S.docs.some(d => d._tok.includes(w)) ? w : (NLP.lemma ? NLP.lemma(w) : w); };

  /* ======================================== COLLOCATES ======================================== */
  V.collocates = {
    title: 'Collocation statistics', group: 'Corpus linguistics', icon: '⋈',
    render(root) {
      if (needData(root)) return; const top = A.top(tokFreq(S.docs), 1)[0];
      root.innerHTML = `<div class="controls"><label>Node word<input id="co-w" class="input" list="co-dl" value="${esc(L(top ? top[0] : ''))}"></label>${termList('co-dl')}<label>Window (± words)<input id="co-L" class="input" type="number" min="1" max="15" value="5"></label><label>Min co-occurrence<input id="co-m" class="input" type="number" min="1" value="3"></label><label>Rank by<select id="co-r" class="input"><option value="logDice">logDice</option><option value="MI">Mutual information (MI)</option><option value="T">t-score</option><option value="G2">Log-likelihood (G²)</option><option value="O">Raw frequency</option></select></label><button class="btn btn--primary" id="co-run">Find collocates</button></div><div id="co-out"></div>`;
      const run = () => {
        const node = toTok($('#co-w').value); const r = A2.collocates(S.docs.map(d => d._segs), node, +$('#co-L').value || 5, +$('#co-m').value || 1); const k = $('#co-r').value;
        if (!r.fn) { $('#co-out').innerHTML = `<div class="hint">“${esc($('#co-w').value)}” does not occur in the processed text.</div>`; return; }
        const rows = r.rows.sort((a, b) => b[k] - a[k]); const top = rows.slice(0, 25).reverse(); const pal = U.pal();
        $('#co-out').innerHTML = `<div class="grid grid--4 kpis">${kpi('Node frequency', fmt(r.fn), esc(L(node)), 'a')}${kpi('Collocates', fmt(rows.length), '≥ ' + $('#co-m').value + ' co-occurrences', 'b')}${kpi('Corpus size', fmt(r.N), 'tokens after stop-word removal', 'c')}${kpi('Window', '±' + $('#co-L').value, 'within sentence segments', 'd')}</div>
          <div class="grid grid--2">${card('Top collocates by ' + k, chart('co-bar', 520))}${card('Strength vs frequency', chart('co-sc', 520), '', 'x = log₂ co-occurrence frequency, y = MI; size = t-score. Strong and frequent collocates sit top-right.')}</div>${card('Collocation table', '<div id="co-tbl"></div>', '', 'MI = log₂(O/E), E = f(node)·f(coll)·span/N (Church & Hanks, 1990); t = (O−E)/√O; logDice = 14 + log₂(2O/(f(node)+f(coll))) (Rychlý, 2008); G² from the 2×2 window contingency table (Dunning, 1993).')}`;
        plot('co-bar', [{ type: 'bar', orientation: 'h', y: top.map(x => L(x.term)), x: top.map(x => x[k]), marker: { color: pal[0] } }], { xaxis: { title: k }, yaxis: { automargin: true }, margin: { l: 10, t: 10 } });
        const s = rows.slice(0, 150); const tm = Math.max(1, ...s.map(x => x.T));
        plot('co-sc', [{ type: 'scatter', mode: 'markers+text', x: s.map(x => Math.log2(x.O)), y: s.map(x => x.MI), text: s.map((x, i) => i < 30 ? L(x.term) : ''), textposition: 'top center', textfont: { size: 9 }, hovertext: s.map(x => `${L(x.term)}: O=${x.O}, MI=${x.MI.toFixed(2)}, t=${x.T.toFixed(2)}`), hoverinfo: 'text', marker: { size: s.map(x => 5 + 14 * Math.sqrt(Math.max(0, x.T) / tm)), color: pal[1], opacity: .7 } }], { xaxis: { title: 'log₂ co-occurrence frequency' }, yaxis: { title: 'Mutual information' } });
        const n3 = (key, lab) => ({ key, label: lab, num: true, raw: x => +x[key].toFixed(3) });
        table('co-tbl', [{ key: 'term', label: 'Collocate', raw: x => L(x.term) }, { key: 'O', label: 'Observed', num: true }, n3('E', 'Expected'), { key: 'fc', label: 'Collocate freq.', num: true }, n3('MI', 'MI'), n3('T', 't-score'), n3('logDice', 'logDice'), n3('Dice', 'Dice'), n3('G2', 'G²')], rows, { name: 'collocates_' + node, sort: k });
      };
      $('#co-run').addEventListener('click', run); run();
    }
  };

  /* ========================================= KEYNESS ========================================= */
  V.keyness = {
    title: 'Keyness (corpus comparison)', group: 'Corpus linguistics', icon: '⚖',
    render(root) {
      if (needData(root)) return;
      const ys = S.docs.map(d => d.year).filter(Boolean).sort((a, b) => a - b); const med = ys[Math.floor(ys.length / 2)] || '';
      root.innerHTML = `<div class="controls"><label>Target corpus (A)<select id="ky-t" class="input"><option value="after">Published after year…</option><option value="type">Document type =</option><option value="source">Source contains…</option><option value="country">Country =</option><option value="word">Text contains word…</option></select></label><label>Value<input id="ky-v" class="input" value="${med}"></label><label>Include bigrams<select id="ky-b" class="input"><option value="0">No</option><option value="1">Yes</option></select></label><label>Min total frequency<input id="ky-m" class="input" type="number" min="1" value="5"></label><button class="btn btn--primary" id="ky-run">Compare A vs rest</button></div><div id="ky-out"></div>`;
      const run = () => {
        const t = $('#ky-t').value, v = $('#ky-v').value.trim().toLowerCase(), bi = $('#ky-b').value === '1';
        const inA = d => t === 'after' ? d.year > +v : t === 'type' ? (d.docType || '').toLowerCase() === v : t === 'source' ? (d.source || '').toLowerCase().includes(v) : t === 'country' ? d.countries.some(c => c.toLowerCase() === v) : rawText(d).toLowerCase().includes(v);
        const DA = S.docs.filter(inA), DB = S.docs.filter(d => !inA(d));
        if (!DA.length || !DB.length) { $('#ky-out').innerHTML = '<div class="hint">Both the target and the reference corpus must contain documents.</div>'; return; }
        const fr = docs => { const m = new Map(); docs.forEach(d => { d._tok.forEach(x => m.set(x, (m.get(x) || 0) + 1)); if (bi) NLP.ngrams(d._segs, 2).forEach(x => m.set(x, (m.get(x) || 0) + 1)); }); return m; };
        const r = A2.keyness(fr(DA), fr(DB), +$('#ky-m').value || 1); const qk = A2.padjust(r.rows.map(x => x.p), 'BH'); r.rows.forEach((x, i) => { x.q = qk[i]; }); const sig = r.rows.filter(x => x.absG2 >= 15.13), sigQ = r.rows.filter(x => x.q < 0.05).length;
        const ka = r.rows.filter(x => x.side === 'A').sort((a, b) => b.absG2 - a.absG2), kb = r.rows.filter(x => x.side === 'B').sort((a, b) => b.absG2 - a.absG2); const pal = U.pal();
        $('#ky-out').innerHTML = `<div class="grid grid--4 kpis">${kpi('Target A', fmt(DA.length) + ' docs', fmt(r.NA) + ' tokens', 'a')}${kpi('Reference B', fmt(DB.length) + ' docs', fmt(r.NB) + ' tokens', 'c')}${kpi('Key items (p < 0.0001)', fmt(sig.length), 'G² ≥ 15.13; ' + fmt(sigQ) + ' with BH q < 0.05', 'b')}${kpi('Top key item in A', ka[0] ? esc(L(ka[0].term)) : '–', ka[0] ? 'G² ' + fmt(ka[0].absG2, 1) : '', 'd')}</div>
          <div class="grid grid--2">${card('Keyness volcano plot', chart('ky-vol', 500), '', 'x = Log Ratio (binary log of the ratio of relative frequencies; Hardie, 2014), y = log-likelihood G² (Rayson & Garside, 2000).')}${card('Top key items', chart('ky-bar', 500), '', 'Positive = over-used in A; negative = over-used in B (signed G²).')}</div>${card('Keyness table', '<div id="ky-tbl"></div>', '', 'Columns: frequencies, per-million rates, signed G², p-value, BIC (Wilson, 2013), Log Ratio, %DIFF (Gabrielatos & Marchi, 2012), χ².')}`;
        const pts = r.rows.filter(x => x.absG2 >= 3.84).slice(0, 4000);
        plot('ky-vol', [{ type: 'scatter', mode: 'markers', x: pts.map(x => x.LR), y: pts.map(x => x.absG2), text: pts.map(x => L(x.term)), hovertemplate: '%{text}<br>Log Ratio %{x:.2f}<br>G² %{y:.1f}<extra></extra>', marker: { size: 6, color: pts.map(x => x.side === 'A' ? pal[0] : pal[2]), opacity: .65 } }, { type: 'scatter', mode: 'text', x: [...ka.slice(0, 10), ...kb.slice(0, 10)].map(x => x.LR), y: [...ka.slice(0, 10), ...kb.slice(0, 10)].map(x => x.absG2), text: [...ka.slice(0, 10), ...kb.slice(0, 10)].map(x => L(x.term)), textposition: 'top center', textfont: { size: 9 }, hoverinfo: 'skip' }], { xaxis: { title: 'Log Ratio (A vs B)', zeroline: true }, yaxis: { title: 'Log-likelihood G²', type: 'log' }, showlegend: false });
        const tb = [...ka.slice(0, 15), ...kb.slice(0, 15)].sort((a, b) => a.G2 - b.G2);
        plot('ky-bar', [{ type: 'bar', orientation: 'h', y: tb.map(x => L(x.term)), x: tb.map(x => x.G2), marker: { color: tb.map(x => x.side === 'A' ? pal[0] : pal[2]) } }], { xaxis: { title: 'Signed G²' }, yaxis: { automargin: true, type: 'category' }, margin: { l: 10, t: 10 } });
        const n2 = (k, l, d = 2) => ({ key: k, label: l, num: true, raw: x => isFinite(x[k]) ? +x[k].toFixed(d) : 'Inf' });
        table('ky-tbl', [{ key: 'term', label: 'Item', raw: x => L(x.term) }, { key: 'side', label: 'Key in' }, { key: 'a', label: 'Freq A', num: true }, { key: 'b', label: 'Freq B', num: true }, n2('pmA', 'Per million A', 1), n2('pmB', 'Per million B', 1), n2('G2', 'G² (signed)'), { key: 'p', label: 'p', num: true, raw: x => x.p < 1e-4 ? '<0.0001' : +x.p.toFixed(4) }, { key: 'q', label: 'q (BH FDR)', num: true, raw: x => x.q < 1e-4 ? '<0.0001' : +x.q.toFixed(4) }, n2('BIC', 'BIC'), n2('LR', 'Log Ratio'), n2('diff', '%DIFF', 1), n2('chi2', 'χ²')], r.rows, { name: 'keyness', sort: 'G2' });
      };
      $('#ky-run').addEventListener('click', run); run();
    }
  };

  /* ================================ DISPERSION & STREAMGRAPH ================================ */
  V.dispersion = {
    title: 'Dispersion & streamgraph', group: 'Corpus linguistics', icon: '⋯',
    render(root) {
      if (needData(root)) return; const top = A.top(tokFreq(S.docs), 8).map(x => L(x[0]));
      root.innerHTML = `<div class="controls"><label>Terms (comma-separated)<input id="dp-t" class="input" style="min-width:320px" value="${esc(top.join(', '))}"></label><label>Corpus parts<input id="dp-p" class="input" type="number" min="2" max="100" value="10"></label><button class="btn btn--primary" id="dp-run">Analyse</button></div><div id="dp-out"></div>`;
      const run = () => {
        const terms = $('#dp-t').value.split(',').map(toTok).filter(Boolean), P = +$('#dp-p').value || 10;
        const D = [...S.docs].sort((a, b) => (a.year || 0) - (b.year || 0) || a._i - b._i), tot = D.reduce((s, d) => s + d._tok.length, 0);
        const sizes = new Array(P).fill(0), counts = new Map(); let acc = 0;
        D.forEach(d => { const p = Math.min(P - 1, Math.floor(acc / tot * P)); acc += d._tok.length; sizes[p] += d._tok.length; d._tok.forEach(t => { if (!counts.has(t)) counts.set(t, new Array(P).fill(0)); counts.get(t)[p]++; }); });
        const rows = A.top(new Map([...counts.entries()].map(([t, c]) => [t, c.reduce((s, x) => s + x, 0)])), 500).map(([t, f]) => ({ term: t, f, ...A2.dispersion(counts.get(t), sizes) }));
        const years = [...new Set(D.map(d => d.year).filter(Boolean))].sort((a, b) => a - b), yTok = new Map(years.map(y => [y, 0])), yc = new Map(terms.map(t => [t, new Map()]));
        D.forEach(d => { if (!d.year) return; yTok.set(d.year, yTok.get(d.year) + d._tok.length); d._tok.forEach(t => { if (yc.has(t)) { const m = yc.get(t); m.set(d.year, (m.get(d.year) || 0) + 1); } }); });
        const pal = U.pal(); const rel = terms.map(t => years.map(y => 1e4 * (yc.get(t).get(y) || 0) / Math.max(1, yTok.get(y))));
        $('#dp-out').innerHTML = `${card('Streamgraph of relative frequency', chart('dp-st', 440), '', 'Occurrences per 10,000 tokens per year, stacked around a centred baseline (Byron & Wattenberg, 2008).')}<div class="grid grid--2">${card('Bubblelines across corpus parts', chart('dp-bub', 420), '', 'Corpus divided into equal-size parts in chronological order; bubble size = occurrences in the part (Voyant Bubblelines).')}${card('Dispersion of selected terms', chart('dp-bar', 420), '', "Juilland's D (1 = perfectly even) and Gries' DPnorm (0 = perfectly even).")}</div>${card('Dispersion table (top 500 words)', '<div id="dp-tbl"></div>')}`;
        const base = years.map((y, i) => -rel.reduce((s, r) => s + r[i], 0) / 2);
        plot('dp-st', [{ type: 'scatter', mode: 'lines', x: years, y: base, stackgroup: 'one', line: { width: 0 }, fillcolor: 'rgba(0,0,0,0)', hoverinfo: 'skip', showlegend: false }, ...terms.map((t, i) => ({ type: 'scatter', mode: 'lines', name: L(t), x: years, y: rel[i], stackgroup: 'one', line: { width: 0.5, color: pal[i % pal.length], shape: 'spline', smoothing: 0.6 }, fillcolor: pal[i % pal.length] }))], { xaxis: { title: 'Year' }, yaxis: { visible: false }, legend: { orientation: 'h', y: -0.18 } });
        const cm = Math.max(1, ...terms.flatMap(t => counts.get(t) || [0]));
        plot('dp-bub', [{ type: 'scatter', mode: 'markers', x: terms.flatMap(t => [...Array(P).keys()].map(p => p + 1)), y: terms.flatMap(t => new Array(P).fill(L(t))), marker: { size: terms.flatMap(t => (counts.get(t) || new Array(P).fill(0)).map(v => v ? 4 + 26 * Math.sqrt(v / cm) : 0)), color: terms.flatMap((t, i) => new Array(P).fill(pal[i % pal.length])), opacity: .8 }, text: terms.flatMap(t => (counts.get(t) || []).map((v, p) => `${L(t)} · part ${p + 1}: ${v}`)), hoverinfo: 'text' }], { xaxis: { title: 'Corpus part (chronological)', dtick: 1 }, yaxis: { type: 'category', automargin: true }, margin: { l: 10, t: 10 } });
        const sel = terms.map(t => rows.find(r => r.term === t) || { term: t, ...A2.dispersion(counts.get(t) || new Array(P).fill(0), sizes) });
        plot('dp-bar', [{ type: 'bar', name: "Juilland's D", x: sel.map(r => L(r.term)), y: sel.map(r => r.D), marker: { color: pal[0] } }, { type: 'bar', name: 'DPnorm', x: sel.map(r => L(r.term)), y: sel.map(r => r.DPnorm), marker: { color: pal[2] } }], { barmode: 'group', yaxis: { range: [0, 1], title: 'Index' } });
        table('dp-tbl', [{ key: 'term', label: 'Word', raw: r => L(r.term) }, { key: 'f', label: 'Frequency', num: true }, { key: 'range', label: 'Range (parts)', num: true }, { key: 'D', label: "Juilland's D", num: true, raw: r => +r.D.toFixed(3) }, { key: 'DP', label: "Gries' DP", num: true, raw: r => +r.DP.toFixed(3) }, { key: 'DPnorm', label: 'DPnorm', num: true, raw: r => +r.DPnorm.toFixed(3) }], rows, { name: 'dispersion', sort: 'f' });
      };
      $('#dp-run').addEventListener('click', run); run();
    }
  };

  /* ===================================== TERM CORRELATIONS ===================================== */
  V.correl = {
    title: 'Term correlations', group: 'Corpus linguistics', icon: 'ρ',
    render(root) {
      if (needData(root)) return;
      root.innerHTML = `<div class="controls"><label>Unit of observation<select id="cr-u" class="input"><option value="year">Years</option><option value="doc">Documents</option></select></label><label>Top words<input id="cr-n" class="input" type="number" min="5" max="80" value="30"></label><label>Coefficient<select id="cr-m" class="input"><option value="spearman">Spearman ρ (rank, robust to skew)</option><option value="pearson">Pearson r</option></select></label><button class="btn btn--primary" id="cr-run">Correlate</button></div><div id="cr-out"></div>`;
      const run = () => {
        const u = $('#cr-u').value, n = +$('#cr-n').value || 30, terms = A.top(tokFreq(S.docs), n).map(x => x[0]);
        let units = []; if (u === 'year') { const m = new Map(); S.docs.forEach(d => { if (!d.year) return; if (!m.has(d.year)) m.set(d.year, []); m.get(d.year).push(d); }); units = [...m.entries()].sort((a, b) => a[0] - b[0]).map(x => x[1]); } else units = S.docs.filter(d => d._tok.length).slice(0, 20000).map(d => [d]);
        const M = terms.map(t => units.map(g => { let c = 0, s = 0; g.forEach(d => { s += d._tok.length; d._tok.forEach(x => { if (x === t) c++; }); }); return s ? c / s : 0; }));
        const meth = ($('#cr-m') || {}).value || 'spearman', cf = meth === 'pearson' ? A2.pearson : A2.spearman, sym = meth === 'pearson' ? 'r' : 'ρ'; const R = terms.map((_, i) => terms.map((_, j) => i === j ? 1 : cf(M[i], M[j])));
        const hc = A2.hclust(R.map(r => r.map(v => Math.sqrt(Math.max(0, 2 * (1 - v))))), 'average'), ord = hc.order;
        const pairs = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) pairs.push({ a: L(terms[i]), b: L(terms[j]), r: R[i][j], p: A2.pT(R[i][j], units.length) });
        { const pv = pairs.map(x => x.p), qb = A2.padjust(pv, 'BH'), qh = A2.padjust(pv, 'holm'); pairs.forEach((x, i) => { x.q = qb[i]; x.ph = qh[i]; }); }
        $('#cr-out').innerHTML = `${card(`Correlation matrix (${meth === 'pearson' ? 'Pearson r' : 'Spearman ρ'} of relative frequencies)`, chart('cr-hm', 640), '', `n = ${fmt(units.length)} ${u === 'year' ? 'years' : 'documents'}; words ordered by average-linkage clustering on √(2(1−${sym})). p-values use the t approximation; q values adjust for ${fmt(pairs.length)} simultaneous tests (Benjamini-Hochberg FDR; Holm FWER).${u === 'year' ? ' With years as units, shared time trends inflate correlations; interpret as co-trending, not association.' : ''}`)}${card('Correlated pairs', '<div id="cr-tbl"></div>')}`;
        plot('cr-hm', [{ type: 'heatmap', z: ord.map(i => ord.map(j => R[i][j])), x: ord.map(i => L(terms[i])), y: ord.map(i => L(terms[i])), zmin: -1, zmax: 1, colorscale: 'RdBu', reversescale: true, colorbar: { title: sym, thickness: 12 }, hovertemplate: '%{y} × %{x}: ' + sym + ' = %{z:.2f}<extra></extra>' }], { xaxis: { tickangle: -45, automargin: true }, yaxis: { automargin: true, autorange: 'reversed' }, margin: { t: 10 } });
        table('cr-tbl', [{ key: 'a', label: 'Word A' }, { key: 'b', label: 'Word B' }, { key: 'r', label: sym, num: true, raw: x => +x.r.toFixed(3) }, { key: 'abs', label: '|' + sym + '|', num: true, raw: x => +Math.abs(x.r).toFixed(3) }, { key: 'p', label: 'p (two-tailed)', num: true, raw: x => x.p < 1e-4 ? '<0.0001' : +x.p.toFixed(4) }, { key: 'q', label: 'q (BH FDR)', num: true, raw: x => x.q < 1e-4 ? '<0.0001' : +x.q.toFixed(4) }, { key: 'ph', label: 'p (Holm)', num: true, raw: x => x.ph < 1e-4 ? '<0.0001' : +x.ph.toFixed(4) }], pairs, { name: 'term_correlations', sort: 'abs' });
      };
      $('#cr-run').addEventListener('click', run); run();
    }
  };

  /* ========================================= WORD TREE ========================================= */
  V.wordtree = {
    title: 'Word tree', group: 'Corpus linguistics', icon: '⑂',
    render(root) {
      if (needData(root)) return;
      root.innerHTML = `<div class="controls"><label>Root word or phrase<input id="wt-w" class="input" value="${esc(L((A.top(tokFreq(S.docs), 1)[0] || [''])[0]))}"></label><label>Direction<select id="wt-d" class="input"><option value="r">Following words</option><option value="l">Preceding words</option></select></label><label>Depth<input id="wt-k" class="input" type="number" min="1" max="5" value="3"></label><label>Branches per level<input id="wt-b" class="input" type="number" min="2" max="20" value="7"></label><label>Chart<select id="wt-c" class="input"><option>sunburst</option><option>treemap</option><option>icicle</option></select></label><button class="btn btn--primary" id="wt-run">Grow tree</button></div><div id="wt-out"></div>`;
      const run = () => {
        const root_ = $('#wt-w').value.trim().toLowerCase().split(/\s+/).filter(Boolean), dir = $('#wt-d').value, K = +$('#wt-k').value || 3, B = +$('#wt-b').value || 7; if (!root_.length) return;
        const tree = new Map(); let hits = 0;
        S.docs.forEach(d => { const w = rawText(d).toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []; for (let i = 0; i + root_.length <= w.length; i++) { let ok = true; for (let k = 0; k < root_.length; k++) if (w[i + k] !== root_[k]) { ok = false; break; } if (!ok) continue; hits++; let node = tree; for (let s = 0; s < K; s++) { const j = dir === 'r' ? i + root_.length + s : i - 1 - s; if (j < 0 || j >= w.length) break; const x = w[j]; if (!node.has(x)) node.set(x, { n: 0, ch: new Map() }); const o = node.get(x); o.n++; node = o.ch; } } });
        if (!hits) { $('#wt-out').innerHTML = '<div class="hint">The root does not occur in titles or abstracts.</div>'; return; }
        const ids = ['ROOT'], labels = [root_.join(' ')], parents = [''], values = [hits], phrases = [];
        const walk = (m, pid, path, depth) => { [...m.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, B).forEach(([w, o]) => { const id = pid + '/' + w; ids.push(id); labels.push(w); parents.push(pid); values.push(o.n); const p = dir === 'r' ? [...path, w] : [w, ...path]; phrases.push({ phrase: p.join(' '), n: o.n, depth }); if (depth < K) walk(o.ch, id, p, depth + 1); }); };
        walk(tree, 'ROOT', root_, 1);
        $('#wt-out').innerHTML = `<div class="grid grid--4 kpis">${kpi('Occurrences of root', fmt(hits), 'titles + abstracts, stop-words kept', 'a')}${kpi('Distinct next words', fmt(tree.size), dir === 'r' ? 'following' : 'preceding', 'b')}</div>${card('Word tree', chart('wt-plot', 620), '', 'Branch size = number of occurrences of the continuation (Wattenberg & Viégas, 2008; Voyant WordTree).')}${card('Phrases', '<div id="wt-tbl"></div>')}`;
        plot('wt-plot', [{ type: $('#wt-c').value, ids, labels, parents, values, branchvalues: 'remainder', maxdepth: K + 1, hovertemplate: '%{label}: %{value}<extra></extra>', marker: { colorscale: U.seq() }, insidetextorientation: 'radial' }], { margin: { l: 0, r: 0, t: 10, b: 0 }, colorway: U.pal() });
        table('wt-tbl', [{ key: 'phrase', label: 'Phrase' }, { key: 'n', label: 'Occurrences', num: true }, { key: 'depth', label: 'Words added', num: true }], phrases, { name: 'word_tree_phrases', sort: 'n' });
      };
      $('#wt-run').addEventListener('click', run); run();
    }
  };

  /* ======================================== READABILITY ======================================== */
  V.readability = {
    title: 'Readability', group: 'Corpus linguistics', icon: 'R',
    render(root) {
      if (needData(root)) return;
      const D = S.docs.map(d => ({ d, r: A2.readability(d.abstract) })).filter(x => x.r && x.r.words >= 30);
      if (!D.length) { root.innerHTML = '<div class="hint">Readability needs abstracts of at least 30 words.</div>'; return; }
      const mean = k => D.reduce((s, x) => s + x.r[k], 0) / D.length; const pal = U.pal();
      root.innerHTML = `<div class="grid grid--4 kpis">${kpi('Flesch Reading Ease', fmt(mean('FRE'), 1), '0–30 very difficult · 60–70 plain English', 'a')}${kpi('Flesch–Kincaid grade', fmt(mean('FKGL'), 1), 'US school grade', 'b')}${kpi('Gunning Fog', fmt(mean('Fog'), 1), 'years of education', 'c')}${kpi('SMOG', fmt(mean('SMOG'), 1), fmt(D.length) + ' abstracts', 'd')}</div>
        <div class="grid grid--2">${card('Distribution of Flesch Reading Ease', chart('rd-h', 400))}${card('Flesch–Kincaid grade by year', chart('rd-y', 400))}</div>${card('Readability by document', '<div id="rd-tbl"></div>', '', 'Formulas: Flesch (1948); Kincaid et al. (1975); Gunning (1952); McLaughlin (1969) SMOG; Coleman & Liau (1975); ARI (Senter & Smith, 1967). Syllables are estimated heuristically; English text only.')}`;
      plot('rd-h', [{ type: 'histogram', x: D.map(x => x.r.FRE), nbinsx: 40, marker: { color: pal[0], line: { color: '#fff', width: .5 } } }], { xaxis: { title: 'Flesch Reading Ease' }, yaxis: { title: 'Abstracts' }, bargap: 0.02 });
      const years = [...new Set(D.map(x => x.d.year).filter(Boolean))].sort((a, b) => a - b);
      plot('rd-y', [{ type: 'box', x: D.filter(x => x.d.year).map(x => x.d.year), y: D.filter(x => x.d.year).map(x => x.r.FKGL), marker: { color: pal[1], size: 3 }, boxpoints: false, line: { width: 1 } }], { xaxis: { title: 'Year', dtick: years.length > 20 ? 2 : 1 }, yaxis: { title: 'FK grade level' }, showlegend: false });
      const n1 = (k, l) => ({ key: k, label: l, num: true, raw: x => +x.r[k].toFixed(1) });
      table('rd-tbl', [{ key: 't', label: 'Title', raw: x => x.d.title }, { key: 'y', label: 'Year', num: true, raw: x => x.d.year }, { key: 'w', label: 'Words', num: true, raw: x => x.r.words }, { key: 's', label: 'Sentences', num: true, raw: x => x.r.sentences }, n1('FRE', 'FRE'), n1('FKGL', 'FKGL'), n1('Fog', 'Fog'), n1('SMOG', 'SMOG'), n1('CLI', 'Coleman–Liau'), n1('ARI', 'ARI')], D, { name: 'readability', sort: 'FRE', dir: 1 });
    }
  };

  /* ===================================== KEYWORD EXTRACTION ===================================== */
  V.extract = {
    title: 'Keyword extraction (RAKE · YAKE · TF-IDF)', group: 'Text mining', icon: 'K',
    render(root) {
      if (needData(root)) return;
      root.innerHTML = `<div class="controls"><label>Max phrase length<input id="ke-n" class="input" type="number" min="1" max="5" value="3"></label><label>Min frequency (RAKE)<input id="ke-m" class="input" type="number" min="1" value="3"></label><label>Documents for YAKE<input id="ke-y" class="input" type="number" min="50" max="30000" value="3000"></label><button class="btn btn--primary" id="ke-run">Extract</button></div><div id="ke-out"></div>`;
      const run = () => {
        const stop = STOP(), mx = +$('#ke-n').value || 3, t0 = performance.now();
        const rake = A2.rake(S.docs.map(rawText), stop, { minFreq: +$('#ke-m').value || 2, maxWords: mx }).slice(0, 1000);
        const yk = new Map(), docsY = S.docs.slice(0, +$('#ke-y').value || 3000); docsY.forEach(d => A2.yakeDoc(rawText(d), stop, { maxN: mx }).slice(0, 10).forEach((k, r) => { const o = yk.get(k.kw) || { kw: k.kw, docs: 0, rr: 0 }; o.docs++; o.rr += 1 / (r + 1); yk.set(k.kw, o); }));
        const yake = [...yk.values()].filter(o => o.docs >= 2).sort((a, b) => b.rr - a.rr).slice(0, 1000);
        const df = new Map(), N = S.docs.length; S.docs.forEach(d => new Set([...d._tok, ...NLP.ngrams(d._segs, 2)]).forEach(t => df.set(t, (df.get(t) || 0) + 1)));
        const tf = new Map(); S.docs.forEach(d => { const c = new Map(); [...d._tok, ...NLP.ngrams(d._segs, 2)].forEach(t => c.set(t, (c.get(t) || 0) + 1)); const len = d._tok.length || 1; c.forEach((v, t) => tf.set(t, (tf.get(t) || 0) + (v / len) * Math.log(N / df.get(t)))); });
        const tfidf = A.top(tf, 1000).map(([t, s]) => ({ term: L(t), score: s, df: df.get(t) })); const ms = performance.now() - t0; const pal = U.pal();
        $('#ke-out').innerHTML = `<div class="grid grid--4 kpis">${kpi('RAKE phrases', fmt(rake.length), 'Rose et al. (2010)', 'a')}${kpi('YAKE keywords', fmt(yake.length), fmt(docsY.length) + ' docs · Campos et al. (2020)', 'b')}${kpi('TF-IDF terms', fmt(tfidf.length), 'summed over documents', 'c')}${kpi('Run time', fmt(ms) + ' ms', 'in-browser', 'd')}</div>
          <div class="grid grid--3">${card('RAKE (degree/frequency)', chart('ke-r', 520))}${card('YAKE (mean reciprocal rank)', chart('ke-y2', 520))}${card('TF-IDF', chart('ke-t', 520))}</div>
          <div class="grid grid--3">${card('RAKE table', '<div id="ke-rt"></div>')}${card('YAKE table', '<div id="ke-yt"></div>')}${card('TF-IDF table', '<div id="ke-tt"></div>')}</div>`;
        const bar = (id, arr, lab, val, c) => { const a = arr.slice(0, 25).reverse(); plot(id, [{ type: 'bar', orientation: 'h', y: a.map(lab), x: a.map(val), marker: { color: c } }], { yaxis: { automargin: true, type: 'category' }, margin: { l: 10, t: 10 } }); };
        bar('ke-r', rake, x => x.phrase, x => x.score, pal[0]); bar('ke-y2', yake, x => x.kw, x => x.rr, pal[1]); bar('ke-t', tfidf, x => x.term, x => x.score, pal[2]);
        table('ke-rt', [{ key: 'phrase', label: 'Phrase' }, { key: 'freq', label: 'Freq.', num: true }, { key: 'score', label: 'Score', num: true, raw: x => +x.score.toFixed(2) }], rake, { name: 'rake_keywords', sort: 'score', pageSize: 10 });
        table('ke-yt', [{ key: 'kw', label: 'Keyword' }, { key: 'docs', label: 'Docs (top-10)', num: true }, { key: 'rr', label: 'Σ 1/rank', num: true, raw: x => +x.rr.toFixed(2) }], yake, { name: 'yake_keywords', sort: 'rr', pageSize: 10 });
        table('ke-tt', [{ key: 'term', label: 'Term' }, { key: 'df', label: 'Doc. freq.', num: true }, { key: 'score', label: 'Σ TF-IDF', num: true, raw: x => +x.score.toFixed(3) }], tfidf, { name: 'tfidf_keywords', sort: 'score', pageSize: 10 });
      };
      $('#ke-run').addEventListener('click', run); run();
    }
  };

  /* ============================ CORRESPONDENCE ANALYSIS / CONCEPTUAL STRUCTURE ============================ */
  const catOf = (d, v) => v === 'year5' ? (d.year ? `${Math.floor(d.year / 5) * 5}–${Math.floor(d.year / 5) * 5 + 4}` : null) : v === 'docType' ? (d.docType || 'Unspecified') : v === 'source' ? d.source : v === 'country' ? d.countries[0] : null;
  V.ca = {
    title: 'Conceptual structure (CA · MDS)', group: 'Multivariate', icon: '⊹',
    render(root) {
      if (needData(root)) return;
      root.innerHTML = `<div class="controls"><label>Words<select id="ca-f" class="input">${U.fieldOptions(['keywords', 'indexKeywords', 'allKeywords', 'terms', 'unigrams'], U.bestKwField())}</select></label><label>Method<select id="ca-m" class="input"><option value="docs">CA: documents × words (Biblioshiny)</option><option value="year5">CA: words × 5-year periods (KH Coder)</option><option value="docType">CA: words × document type</option><option value="source">CA: words × top sources</option><option value="country">CA: words × top countries</option><option value="mds">Classical MDS of word distances</option></select></label><label>Words<input id="ca-n" class="input" type="number" min="10" max="200" value="50"></label><label>Clusters (k-means)<input id="ca-k" class="input" type="number" min="1" max="12" value="4"></label><button class="btn btn--primary" id="ca-run">Run</button></div><div id="ca-out"></div>`;
      const run = () => {
        const f = $('#ca-f').value, m = $('#ca-m').value, n = +$('#ca-n').value || 50, k = +$('#ca-k').value || 4, t0 = performance.now();
        const words = A.top(A.count(S.docs.map(d => U.items(d, f))), n).map(x => x[0]), wi = new Map(words.map((w, i) => [w, i]));
        let wc, rc = null, rlab = [], expl = [], title;
        if (m === 'mds') { const inc = words.map(() => new Set()); S.docs.forEach((d, di) => U.items(d, f).forEach(t => { const i = wi.get(t); if (i != null) inc[i].add(di); })); const Dm = words.map((_, i) => words.map((_, j) => { if (i === j) return 0; let c = 0; const [a, b] = inc[i].size < inc[j].size ? [inc[i], inc[j]] : [inc[j], inc[i]]; for (const x of a) if (b.has(x)) c++; return 1 - c / Math.sqrt(inc[i].size * inc[j].size); })); const r = A2.mds(Dm); wc = r.coords; expl = r.explained; title = 'MDS map (distance = 1 − Salton cosine)'; }
        else if (m === 'docs') { const rows = []; S.docs.forEach(d => { const v = new Array(words.length).fill(0); let s = 0; U.items(d, f).forEach(t => { const i = wi.get(t); if (i != null) { v[i] = 1; s++; } }); if (s >= 2) rows.push(v); }); if (rows.length < 5) { $('#ca-out').innerHTML = '<div class="hint">Too few documents contain two or more of the selected words.</div>'; return; } const r = A2.ca(rows); wc = r.colCoord; rc = r.rowCoord; expl = r.explained; title = `Conceptual structure map (CA of ${fmt(rows.length)} documents × ${words.length} words)`; }
        else { const cats = A.top(A.count(S.docs.map(d => { const c = catOf(d, m); return c ? [c] : []; })), m === 'year5' ? 50 : 10).map(x => x[0]).sort(); const ci = new Map(cats.map((c, i) => [c, i])); const T = cats.map(() => new Array(words.length).fill(0)); S.docs.forEach(d => { const c = ci.get(catOf(d, m)); if (c == null) return; U.items(d, f).forEach(t => { const i = wi.get(t); if (i != null) T[c][i]++; }); }); const keep = T.map((r, i) => r.some(x => x) ? i : -1).filter(i => i >= 0); if (keep.length < 3) { $('#ca-out').innerHTML = '<div class="hint">At least three categories with data are needed.</div>'; return; } const r = A2.ca(keep.map(i => T[i])); wc = r.colCoord; rc = r.rowCoord; rlab = keep.map(i => cats[i]); expl = r.explained; title = 'Correspondence analysis biplot'; }
        const km = A2.kmeans(wc.map(p => [p[0], p[1] || 0]), Math.min(k, words.length)); const hc = A2.hclust(wc.map(a => wc.map(b => Math.hypot(a[0] - b[0], (a[1] || 0) - (b[1] || 0)))), 'ward'), cut = hc.cut(Math.min(k, words.length)); const pal = U.pal(); const ms = performance.now() - t0;
        $('#ca-out').innerHTML = `<div class="grid grid--4 kpis">${kpi('Dimension 1', fmt((expl[0] || 0) * 100, 1) + '%', m === 'mds' ? 'of positive eigenvalues' : 'of total inertia', 'a')}${kpi('Dimension 2', fmt((expl[1] || 0) * 100, 1) + '%', '', 'b')}${kpi('Words mapped', fmt(words.length), U.FIELD_LABELS[f], 'c')}${kpi('Run time', fmt(ms) + ' ms', 'k-means k = ' + k, 'd')}</div>
          ${card(title, chart('ca-map', 620), '', 'Words close together tend to occur in the same documents (or categories). Colour = k-means cluster on the first two dimensions.')}<div class="grid grid--2">${card('Ward dendrogram of the word map', chart('ca-den', 520))}${card(m === 'mds' ? 'Eigenvalue share' : 'Inertia explained (scree)', chart('ca-scree', 520))}</div>${card('Word coordinates', '<div id="ca-tbl"></div>')}`;
        const tr = [];
        if (rc && m === 'docs') tr.push({ type: 'scatter', mode: 'markers', x: rc.map(p => p[0]), y: rc.map(p => p[1]), marker: { size: 3, color: 'rgba(140,140,150,.25)' }, hoverinfo: 'skip', name: 'Documents', showlegend: false });
        [...new Set(km.labels)].sort().forEach(c => { const idx = words.map((_, i) => i).filter(i => km.labels[i] === c); tr.push({ type: 'scatter', mode: 'markers+text', name: 'Cluster ' + (c + 1), x: idx.map(i => wc[i][0]), y: idx.map(i => wc[i][1] || 0), text: idx.map(i => L(words[i])), textposition: 'top center', textfont: { size: 10, color: pal[c % pal.length] }, marker: { size: 7, color: pal[c % pal.length] } }); });
        if (rc && m !== 'docs') tr.push({ type: 'scatter', mode: 'markers+text', name: 'Categories', x: rc.map(p => p[0]), y: rc.map(p => p[1]), text: rlab, textposition: 'bottom center', textfont: { size: 11, color: '#111' }, marker: { symbol: 'square', size: 10, color: '#111' } });
        plot('ca-map', tr, { xaxis: { title: `Dim 1 (${fmt((expl[0] || 0) * 100, 1)}%)`, zeroline: true, zerolinecolor: '#bbb' }, yaxis: { title: `Dim 2 (${fmt((expl[1] || 0) * 100, 1)}%)`, zeroline: true, zerolinecolor: '#bbb' }, legend: { orientation: 'h', y: -0.15 } });
        const dl = A2.dendroLines(hc); const leafY = hc.order.map((_, i) => i);
        plot('ca-den', [{ type: 'scatter', mode: 'lines', x: dl.ys, y: dl.xs, line: { color: '#555', width: 1 }, hoverinfo: 'skip', showlegend: false }, { type: 'scatter', mode: 'markers', x: leafY.map(() => 0), y: leafY, marker: { size: 6, color: hc.order.map(i => pal[cut[i] % pal.length]) }, hovertext: hc.order.map(i => L(words[i])), hoverinfo: 'text', showlegend: false }], { yaxis: { tickmode: 'array', tickvals: leafY, ticktext: hc.order.map(i => L(words[i])), automargin: true, showgrid: false }, xaxis: { title: 'Ward height', autorange: 'reversed' }, margin: { l: 10, t: 10 } });
        plot('ca-scree', [{ type: 'bar', x: expl.map((_, i) => 'Dim ' + (i + 1)), y: expl.map(v => v * 100), marker: { color: pal[0] } }], { yaxis: { title: '% explained' } });
        table('ca-tbl', [{ key: 'w', label: 'Word', raw: r => L(r.w) }, { key: 'x', label: 'Dim 1', num: true, raw: r => +r.x.toFixed(4) }, { key: 'y', label: 'Dim 2', num: true, raw: r => +r.y.toFixed(4) }, { key: 'k', label: 'k-means cluster', num: true }, { key: 'h', label: 'Ward cluster', num: true }], words.map((w, i) => ({ w, x: wc[i][0], y: wc[i][1] || 0, k: km.labels[i] + 1, h: cut[i] + 1 })), { name: 'conceptual_structure_' + m, sort: 'k', dir: 1 });
      };
      $('#ca-run').addEventListener('click', run); run();
    }
  };

  /* =================================== HIERARCHICAL CLUSTERING =================================== */
  V.hclust = {
    title: 'Hierarchical clustering (dendrogram)', group: 'Multivariate', icon: '⫛',
    render(root) {
      if (needData(root)) return;
      root.innerHTML = `<div class="controls"><label>Items<select id="hc-f" class="input">${U.fieldOptions(['keywords', 'indexKeywords', 'allKeywords', 'terms', 'unigrams', 'authors', 'source', 'countries'], U.bestKwField())}</select></label><label>Items clustered<input id="hc-n" class="input" type="number" min="5" max="250" value="50"></label><label>Distance<select id="hc-d" class="input"><option value="cos">1 − Salton cosine</option><option value="jac">1 − Jaccard</option></select></label><label>Linkage<select id="hc-m" class="input"><option value="ward">Ward (ward.D2)</option><option value="average">Average (UPGMA)</option><option value="complete">Complete</option><option value="single">Single</option></select></label><label>Clusters<input id="hc-k" class="input" type="number" min="1" max="20" value="5"></label><button class="btn btn--primary" id="hc-run">Cluster</button></div><div id="hc-out"></div>`;
      const run = () => {
        const f = $('#hc-f').value, n = +$('#hc-n').value || 50, items = A.top(A.count(S.docs.map(d => U.items(d, f))), n).map(x => x[0]), ix = new Map(items.map((w, i) => [w, i])); const inc = items.map(() => new Set());
        S.docs.forEach((d, di) => U.items(d, f).forEach(t => { const i = ix.get(t); if (i != null) inc[i].add(di); }));
        const dist = $('#hc-d').value; const D = items.map((_, i) => items.map((_, j) => { if (i === j) return 0; let c = 0; const [a, b] = inc[i].size < inc[j].size ? [inc[i], inc[j]] : [inc[j], inc[i]]; for (const x of a) if (b.has(x)) c++; return dist === 'cos' ? 1 - c / Math.sqrt(inc[i].size * inc[j].size) : 1 - c / (inc[i].size + inc[j].size - c); }));
        const hc = A2.hclust(D, $('#hc-m').value), k = Math.min(+$('#hc-k').value || 5, items.length), cut = hc.cut(k), dl = A2.dendroLines(hc), pal = U.pal();
        // cophenetic correlation
        const coph = items.map(() => new Array(items.length).fill(0)); const mem = new Map(); items.forEach((_, i) => mem.set(i, [i])); hc.merges.forEach((m, t) => { const A_ = mem.get(m.a), B_ = mem.get(m.b); A_.forEach(a => B_.forEach(b => { coph[a][b] = coph[b][a] = m.h; })); mem.set(items.length + t, [...A_, ...B_]); });
        const xa = [], xb = []; for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) { xa.push(D[i][j]); xb.push(coph[i][j]); } const cc = A2.pearson(xa, xb);
        $('#hc-out').innerHTML = `<div class="grid grid--4 kpis">${kpi('Items', fmt(items.length), U.FIELD_LABELS[f], 'a')}${kpi('Clusters', fmt(k), $('#hc-m').value + ' linkage', 'b')}${kpi('Cophenetic r', fmt(cc, 3), 'fit of the tree to the distances', 'c')}${kpi('Max height', fmt(hc.merges.length ? hc.merges[hc.merges.length - 1].h : 0, 3), '', 'd')}</div>${card('Dendrogram', chart('hc-den', Math.max(420, items.length * 14 + 60)))}${card('Cluster membership', '<div id="hc-tbl"></div>')}`;
        const leafY = hc.order.map((_, i) => i);
        plot('hc-den', [{ type: 'scatter', mode: 'lines', x: dl.ys, y: dl.xs, line: { color: '#444', width: 1 }, hoverinfo: 'skip', showlegend: false }, { type: 'scatter', mode: 'markers', x: leafY.map(() => 0), y: leafY, marker: { size: 7, color: hc.order.map(i => pal[cut[i] % pal.length]) }, hovertext: hc.order.map(i => `${L(items[i])} · cluster ${cut[i] + 1}`), hoverinfo: 'text', showlegend: false }], { yaxis: { tickmode: 'array', tickvals: leafY, ticktext: hc.order.map(i => L(items[i])), automargin: true, showgrid: false, zeroline: false }, xaxis: { title: 'Height', autorange: 'reversed' }, margin: { l: 10, t: 10 } });
        const cl = [...Array(k).keys()].map(c => { const m = items.map((w, i) => i).filter(i => cut[i] === c).sort((a, b) => inc[b].size - inc[a].size); return { c: c + 1, n: m.length, items: m.map(i => L(items[i])).join('; ') }; });
        table('hc-tbl', [{ key: 'c', label: 'Cluster', num: true }, { key: 'n', label: 'Items', num: true }, { key: 'items', label: 'Members (by frequency)' }], cl, { name: 'hierarchical_clusters', sort: 'c', dir: 1 });
      };
      $('#hc-run').addEventListener('click', run); run();
    }
  };

  /* ================================= CODING RULES (KH Coder style) ================================= */
  V.coding = {
    title: 'Coding & cross-tabulation', group: 'Multivariate', icon: '⌗',
    render(root) {
      if (needData(root)) return;
      const kf = U.bestKwField(); const kw = A.top(A.count(S.docs.map(d => U.items(d, kf))), 6).map(x => L(x[0]));
      const def = S.codeRules || kw.map(k => `${k[0].toUpperCase() + k.slice(1)}: ${k}`).join('\n');
      root.innerHTML = `<div class="grid grid--2"><div class="card"><div class="card__head"><h3>Coding rules</h3><p class="card__sub">One code per line: <code>Code name: word1 | word2 &amp; word3 | "exact phrase" | stem*</code>. <b>|</b> = OR, <b>&amp;</b> = AND (binds tighter), <b>!</b> = NOT, <b>*</b> = wildcard. Matching is case-insensitive over title, abstract and keywords.</p></div><div class="card__body"><textarea id="cd-r" class="input mono" rows="8">${esc(def)}</textarea></div></div>
        <div class="card"><div class="card__head"><h3>Cross-tabulate by</h3></div><div class="card__body form"><label>Variable<select id="cd-v" class="input"><option value="year5">5-year period</option><option value="docType">Document type</option><option value="source">Top sources</option><option value="country">Top countries (first author)</option></select></label><button class="btn btn--primary" id="cd-run">Apply codes</button></div></div></div><div id="cd-out"></div>`;
      const run = () => {
        S.codeRules = $('#cd-r').value; const codes = A2.parseCodes(S.codeRules); if (!codes.length) return U.toast('No valid coding rules', 'error');
        const v = $('#cd-v').value, texts = S.docs.map(d => (rawText(d) + ' ' + d.keywords.join(' ') + ' ' + d.indexKeywords.join(' ')).toLowerCase()).map(A2.codeIndex);
        const hit = codes.map(c => texts.map(t => A2.codeMatch(t, c)));
        const cats = A.top(A.count(S.docs.map(d => { const c = catOf(d, v); return c ? [c] : []; })), v === 'year5' ? 40 : 8).map(x => x[0]).sort(); const ci = new Map(cats.map((c, i) => [c, i])); const catN = new Array(cats.length).fill(0); S.docs.forEach(d => { const c = ci.get(catOf(d, v)); if (c != null) catN[c]++; });
        const rows = codes.map((c, k) => { const cnt = new Array(cats.length).fill(0); S.docs.forEach((d, i) => { if (!hit[k][i]) return; const x = ci.get(catOf(d, v)); if (x != null) cnt[x]++; }); const T = [cnt, cnt.map((x, j) => catN[j] - x)]; const ch = cats.length > 1 ? A2.chiTable(T) : { chi: 0, p: 1, res: [cnt.map(() => 0)], V: 0 }; return { code: c.name, n: hit[k].filter(Boolean).length, cnt, chi: ch.chi, p: ch.p, V: ch.V, res: ch.res[0], minE: ch.minE == null ? 0 : ch.minE, ok: ch.cochranOK !== false }; }); { const qq = A2.padjust(rows.map(r => r.p), 'BH'); rows.forEach((r, i) => { r.q = qq[i]; }); }
        const J = codes.map((_, a) => codes.map((_, b) => { let i = 0, u = 0; hit[a].forEach((x, d) => { if (x && hit[b][d]) i++; if (x || hit[b][d]) u++; }); return u ? i / u : 0; }));
        const N = S.docs.length, pal = U.pal(); const any = S.docs.filter((_, i) => hit.some(h => h[i])).length;
        $('#cd-out').innerHTML = `<div class="grid grid--4 kpis">${kpi('Codes', fmt(codes.length), '', 'a')}${kpi('Coded documents', fmt(any), fmt(any / N * 100, 1) + '% of corpus', 'b')}${kpi('Categories', fmt(cats.length), v, 'c')}${kpi('Uncoded', fmt(N - any), 'documents', 'd')}</div>
          <div class="grid grid--2">${card('Code frequencies', chart('cd-bar', 380))}${card('Code co-occurrence (Jaccard)', chart('cd-j', 380))}</div>${card('Codes × ' + v + ': % of documents (bubble) and adjusted standardised residuals (colour)', chart('cd-x', 120 + 40 * codes.length), '', 'Residuals beyond ±1.96 indicate significant over- or under-representation (p < .05).')}${card('Cross-tabulation with χ² tests', '<div id="cd-tbl"></div>')}`;
        plot('cd-bar', [{ type: 'bar', x: rows.map(r => r.code), y: rows.map(r => r.n / N * 100), text: rows.map(r => fmt(r.n)), textposition: 'outside', marker: { color: rows.map((_, i) => pal[i % pal.length]) } }], { yaxis: { title: '% of documents' } });
        plot('cd-j', [{ type: 'heatmap', z: J, x: rows.map(r => r.code), y: rows.map(r => r.code), colorscale: U.seq(), colorbar: { title: 'Jaccard', thickness: 12 }, hovertemplate: '%{y} × %{x}: %{z:.2f}<extra></extra>' }], { yaxis: { autorange: 'reversed', automargin: true }, xaxis: { automargin: true }, margin: { t: 10 } });
        const pct = rows.map(r => r.cnt.map((x, j) => catN[j] ? 100 * x / catN[j] : 0)), pm = Math.max(1, ...pct.flat());
        plot('cd-x', [{ type: 'scatter', mode: 'markers', x: rows.flatMap(() => cats), y: rows.flatMap(r => cats.map(() => r.code)), marker: { size: pct.flat().map(p => 4 + 30 * Math.sqrt(p / pm)), color: rows.flatMap(r => r.res), colorscale: 'RdBu', reversescale: true, cmin: -4, cmax: 4, showscale: true, colorbar: { title: 'Adj. residual', thickness: 12 }, line: { color: '#666', width: .5 } }, text: rows.flatMap((r, a) => cats.map((c, j) => `${r.code} · ${c}: ${r.cnt[j]} docs (${pct[a][j].toFixed(1)}%), residual ${r.res[j].toFixed(2)}`)), hoverinfo: 'text' }], { xaxis: { type: 'category', tickangle: -30, automargin: true }, yaxis: { type: 'category', automargin: true, autorange: 'reversed' }, margin: { t: 10 } });
        const cols = [{ key: 'code', label: 'Code' }, { key: 'n', label: 'Docs', num: true }, ...cats.map((c, j) => ({ key: 'c' + j, label: c, num: true, raw: r => `${r.cnt[j]} (${(catN[j] ? 100 * r.cnt[j] / catN[j] : 0).toFixed(1)}%)` })), { key: 'chi', label: 'χ²', num: true, raw: r => +r.chi.toFixed(2) }, { key: 'p', label: 'p', num: true, raw: r => r.p < 1e-4 ? '<0.0001' : +r.p.toFixed(4) }, { key: 'q', label: 'q (BH FDR)', num: true, raw: r => r.q < 1e-4 ? '<0.0001' : +r.q.toFixed(4) }, { key: 'V', label: "Cramér's V", num: true, raw: r => +r.V.toFixed(3) }, { key: 'minE', label: 'Min expected', num: true, raw: r => +r.minE.toFixed(2) }, { key: 'ok', label: 'Cochran rule', raw: r => r.ok ? 'met' : 'not met: use exact test or merge categories' }];
        table('cd-tbl', cols, rows, { name: 'coding_crosstab', sort: 'n' });
      };
      $('#cd-run').addEventListener('click', run); run();
    }
  };

  /* =============================== SIMILARITY & NEAR-DUPLICATES =============================== */
  V.similar = {
    title: 'Document similarity & duplicates', group: 'Workspace', icon: '≋',
    render(root) {
      if (needData(root)) return;
      root.innerHTML = `<div class="grid grid--2"><div class="card"><div class="card__head"><h3>Find similar documents</h3><p class="card__sub">TF-IDF cosine similarity over processed title/abstract words.</p></div><div class="card__body form"><label>Seed document (title contains)<input id="sm-q" class="input" value="${esc((S.docs[0] && S.docs[0].title || '').slice(0, 40))}"></label><button class="btn btn--primary" id="sm-run">Find neighbours</button></div></div>
        <div class="card"><div class="card__head"><h3>Near-duplicate detection</h3><p class="card__sub">MinHash LSH on word 3-shingles (64 permutations, 16 bands); pairs verified by exact Jaccard.</p></div><div class="card__body form"><label>Jaccard threshold<input id="sm-t" class="input" type="number" step="0.05" min="0.3" max="1" value="0.7"></label><button class="btn" id="sm-dup">Scan corpus</button></div></div></div><div id="sm-out"></div><div id="sm-dout"></div>`;
      let idf = null, vec = null;
      const build = () => { if (vec) return; const df = new Map(), N = S.docs.length; S.docs.forEach(d => new Set(d._tok).forEach(t => df.set(t, (df.get(t) || 0) + 1))); idf = new Map([...df].map(([t, v]) => [t, Math.log(N / v)])); vec = S.docs.map(d => { const m = new Map(); d._tok.forEach(t => m.set(t, (m.get(t) || 0) + 1)); let nn = 0; m.forEach((v, t) => { const w = v * idf.get(t); m.set(t, w); nn += w * w; }); nn = Math.sqrt(nn) || 1; m.forEach((v, t) => m.set(t, v / nn)); return m; }); };
      $('#sm-run').addEventListener('click', () => { build(); const q = $('#sm-q').value.toLowerCase(); const i = S.docs.findIndex(d => d.title.toLowerCase().includes(q)); if (i < 0) return U.toast('No title matches', 'error'); const a = vec[i]; const sims = vec.map((b, j) => { if (j === i) return -1; let s = 0; const [x, y] = a.size < b.size ? [a, b] : [b, a]; x.forEach((v, t) => { const w = y.get(t); if (w) s += v * w; }); return s; }); const top = sims.map((s, j) => ({ j, s })).sort((x, y) => y.s - x.s).slice(0, 20);
        $('#sm-out').innerHTML = card(`Nearest neighbours of: ${esc(S.docs[i].title.slice(0, 90))}`, '<div id="sm-tbl"></div>'); table('sm-tbl', [{ key: 's', label: 'Cosine', num: true, raw: r => +r.s.toFixed(3) }, { key: 't', label: 'Title', raw: r => S.docs[r.j].title }, { key: 'y', label: 'Year', num: true, raw: r => S.docs[r.j].year }, { key: 'so', label: 'Source', raw: r => S.docs[r.j].source }, { key: 'doi', label: 'DOI', raw: r => S.docs[r.j].doi }], top, { name: 'similar_documents', sort: 's' }); });
      $('#sm-dup').addEventListener('click', () => U.safe('Duplicate scan', async () => { U.busy(true, 'Hashing documents…'); await U.defer(() => 0); const t0 = performance.now(); const pairs = A2.nearDuplicates(S.docs.map(rawText), +$('#sm-t').value || 0.7); U.busy(false);
        $('#sm-dout').innerHTML = card(`Near-duplicate pairs: ${fmt(pairs.length)} (${fmt(performance.now() - t0)} ms)`, '<div id="sm-dt"></div>', '', 'Typical causes: preprints and published versions, conference and journal versions, or records duplicated across databases.');
        table('sm-dt', [{ key: 'J', label: 'Jaccard', num: true, raw: r => +r.J.toFixed(3) }, { key: 'a', label: 'Document A', raw: r => S.docs[r.i].title }, { key: 'ya', label: 'Year A', num: true, raw: r => S.docs[r.i].year }, { key: 'b', label: 'Document B', raw: r => S.docs[r.j].title }, { key: 'yb', label: 'Year B', num: true, raw: r => S.docs[r.j].year }, { key: 'da', label: 'DOI A', raw: r => S.docs[r.i].doi }, { key: 'db', label: 'DOI B', raw: r => S.docs[r.j].doi }], pairs, { name: 'near_duplicates', sort: 'J' }); }));
    }
  };
})(window);
