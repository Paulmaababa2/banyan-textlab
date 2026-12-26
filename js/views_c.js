/* Banyan TextLab - views (part C): citation-based science mapping, evolution and network analytics */
(function (global) {
  'use strict';
  const { $, esc, fmt, plot, table, L, card, chart, kpi, needData } = U;
  const V = global.Views; const A = global.Analytics;
  const NETFIELDS = ['keywords', 'indexKeywords', 'allKeywords', 'terms', 'bigrams', 'authors', 'countries', 'affiliations', 'source'];

  /* ------------------------------ Plotly network drawing (vector-exportable) ------------------------------ */
  U.netPlot = (id, nodes, edges, o = {}) => {
    const idx = new Map(nodes.map((n, i) => [n.id, i])); const wmax = Math.max(1e-9, ...edges.map(e => e.w));
    const bins = [[], [], [], []];
    edges.forEach(e => { const a = nodes[idx.get(e.a)], b = nodes[idx.get(e.b)]; if (!a || !b) return; bins[Math.min(3, Math.floor(4 * e.w / (wmax + 1e-9)))].push([a, b]); });
    const tr = bins.map((arr, k) => { const x = [], y = []; arr.forEach(([a, b]) => { x.push(a.x, b.x, null); y.push(a.y, b.y, null); }); return { type: 'scatter', mode: 'lines', x, y, hoverinfo: 'skip', showlegend: false, line: { color: o.edgeColor || `rgba(120,120,130,${0.18 + 0.14 * k})`, width: 0.4 + 0.9 * k } }; }).filter(t => t.x.length);
    const vals = nodes.map(n => n.size || 1), vmax = Math.max(...vals), vmin = Math.min(...vals);
    const sz = v => (o.minSize || 7) + (o.sizeRange || 26) * Math.sqrt((v - vmin) / Math.max(1e-9, vmax - vmin));
    const order = nodes.map((n, i) => i).sort((a, b) => vals[b] - vals[a]); const lab = new Set(order.slice(0, o.labels == null ? 40 : o.labels));
    const mk = { size: vals.map(sz), line: { color: '#FFFFFF', width: 0.8 }, opacity: 0.95 };
    if (o.colorValues) Object.assign(mk, { color: o.colorValues, colorscale: o.colorscale || 'Viridis', showscale: true, colorbar: { title: o.colorTitle || '', thickness: 12 }, cmin: o.cmin, cmax: o.cmax }); else mk.color = nodes.map(n => n.color);
    tr.push({ type: 'scatter', mode: 'markers+text', x: nodes.map(n => n.x), y: nodes.map(n => n.y), text: nodes.map((n, i) => lab.has(i) ? n.label : ''), textposition: 'top center', textfont: { size: o.fontSize || 10 }, hovertext: nodes.map(n => n.hover || n.label), hoverinfo: 'text', marker: mk, showlegend: false });
    const ax = { visible: false, showgrid: false, zeroline: false, showticklabels: false };
    plot(id, tr.concat(o.extra || []), Object.assign({ xaxis: Object.assign({}, ax, o.xaxis || {}), yaxis: Object.assign({}, ax, o.yaxis || {}), margin: { l: 10, r: 10, t: 10, b: 10 }, hovermode: 'closest', showlegend: false }, o.layout || {}));
  };
  const positions = (ids, edges, seed) => { const p = A2.layoutFR(ids, edges, { seed }); return new Map(ids.map((id, i) => [id, p[i]])); };
  const refHint = root => {
    const st = A2.refStats(S.docs);
    if (!st.withRefs) { root.innerHTML = `<div class="hint">This analysis needs cited references. Import Web of Science (CR field), Scopus CSV with the <b>References</b> column, Crossref, or fetch from OpenAlex (reference lists are retrieved automatically).</div>`; return null; }
    return st;
  };
  const resolverCard = (st, after) => st.unresolved ? `<div class="hint row" data-rs="box"><span><b>${fmt(st.unresolved)}</b> cited OpenAlex works have no metadata yet (labels, years, sources). Resolve them via the OpenAlex API for labelled maps and RPYS.</span><span class="spacer"></span><button class="btn btn--primary btn--sm" data-rs="go">Resolve cited works</button></div>` : '';
  const wireResolver = (root, rerun) => { const b = root.querySelector('[data-rs="go"]'); if (!b) return; b.addEventListener('click', () => U.safe('Resolver', async () => { const ids = new Set(); S.docs.forEach(d => (d.refs || []).forEach(r => { const k = A2.refKey(r); if (/^W\d+$/.test(k)) ids.add(k); })); U.busy(true, 'Resolving cited works…', 0); const n = await A2.resolveOpenAlex([...ids], (a, t) => U.busy(true, `Resolving cited works ${fmt(a)} / ${fmt(t)}…`, a / Math.max(1, t))); U.busy(false); if (A2._resolveErr && !n) { rerun(); return; } U.toast(`Resolved ${fmt(n)} cited works` + (A2._resolveErr ? ' (stopped early: ' + A2._resolveErr + ')' : ''), A2._resolveErr ? 'info' : 'success'); rerun(); })); };
  const clusterColour = c => { const p = U.pal(); return p[c % p.length]; };

  /* ===================================== CO-CITATION ===================================== */
  V.cocit = {
    title: 'Co-citation analysis', group: 'Science mapping', icon: '❞',
    render(root) {
      if (needData(root)) return; A2.seedMeta(S.docs); const st = refHint(root); if (!st) return;
      root.innerHTML = `${resolverCard(st)}<div class="controls"><label>Unit<select id="cc-u" class="input"><option value="refs">Cited references</option><option value="sources">Cited sources (journals)</option><option value="authors">Cited first authors</option></select></label>
        <label>Max nodes<input id="cc-n" class="input" type="number" min="10" max="400" value="60"></label><label>Min citations<input id="cc-m" class="input" type="number" min="1" value="3"></label><label>Min co-citations<input id="cc-e" class="input" type="number" min="1" value="2"></label><label>Labels<input id="cc-l" class="input" type="number" min="0" max="200" value="30"></label>
        <button class="btn btn--primary" id="cc-run">Map co-citations</button></div><div id="cc-out"></div>`;
      const run = () => {
        const u = $('#cc-u').value, sets = S.docs.map(d => A2.refUnits(d, u)).filter(s => s.length);
        const net = A.cooccurrence(sets, { maxNodes: +$('#cc-n').value || 60, minFreq: +$('#cc-m').value || 1, minEdge: +$('#cc-e').value || 1, norm: 'assoc', resolution: 1 });
        if (!net.nodes.length) { $('#cc-out').innerHTML = '<div class="hint">No items meet the thresholds.</div>'; return; }
        const lab = id => u === 'refs' ? A2.refLabel(id) : id;
        const pos = positions(net.nodes.map(n => n.id), net.edges, 5); const nc = new Set(net.nodes.map(n => n.cluster)).size;
        const Q = A2.modularity(net.nodes.map(n => n.id), net.edges, new Map(net.nodes.map(n => [n.id, n.cluster])));
        $('#cc-out').innerHTML = `<div class="grid grid--4 kpis">${kpi('Citing documents', fmt(st.withRefs), fmt(st.total) + ' references', 'a')}${kpi('Distinct cited items', fmt(st.unique), 'before thresholds', 'b')}${kpi('Nodes mapped', fmt(net.nodes.length), fmt(net.edges.length) + ' co-citation links', 'c')}${kpi('Clusters', fmt(nc), 'modularity Q = ' + fmt(Q, 3), 'd')}</div>
          ${card('Co-citation network', chart('cc-net', 620), '', 'Small (1973) co-citation: two items are linked when they are cited together. Node size = citations in the dataset, colour = Louvain cluster on association strength.')}
          <div class="grid grid--2">${card('Most co-cited items', chart('cc-bar', 460))}${card('Item table', '<div id="cc-tbl"></div>')}</div>`;
        U.netPlot('cc-net', net.nodes.map(n => ({ id: n.id, label: lab(n.id).slice(0, 40), size: n.freq, color: clusterColour(n.cluster), x: pos.get(n.id)[0], y: pos.get(n.id)[1], hover: `${esc(lab(n.id))}<br>Citations: ${n.freq}<br>Cluster ${n.cluster + 1}` })), net.edges, { labels: +$('#cc-l').value });
        const top = [...net.nodes].sort((a, b) => b.freq - a.freq).slice(0, 20).reverse();
        plot('cc-bar', [{ type: 'bar', orientation: 'h', y: top.map(n => lab(n.id).slice(0, 50)), x: top.map(n => n.freq), marker: { color: top.map(n => clusterColour(n.cluster)) } }], { xaxis: { title: 'Local citations (times cited in dataset)' }, yaxis: { automargin: true }, margin: { l: 10, t: 10 } });
        table('cc-tbl', [{ key: 'id', label: 'Item', raw: n => lab(n.id) }, { key: 'freq', label: 'Citations', num: true }, { key: 'degree', label: 'Links', num: true }, { key: 'strength', label: 'Co-citation strength', num: true }, { key: 'pagerank', label: 'PageRank', num: true, raw: n => +n.pagerank.toFixed(4) }, { key: 'cluster', label: 'Cluster', num: true, raw: n => n.cluster + 1 }], net.nodes, { name: 'cocitation_' + u, sort: 'freq' });
      };
      wireResolver(root, () => U.rerender()); $('#cc-run').addEventListener('click', run); run();
    }
  };

  /* ================================= BIBLIOGRAPHIC COUPLING ================================= */
  V.coupling = {
    title: 'Bibliographic coupling', group: 'Science mapping', icon: '⧉',
    render(root) {
      if (needData(root)) return; A2.seedMeta(S.docs); const st = refHint(root); if (!st) return;
      root.innerHTML = `<div class="controls"><label>Unit<select id="bc-u" class="input"><option value="docs">Documents</option><option value="source">Sources</option><option value="authors">Authors</option><option value="countries">Countries</option><option value="affiliations">Affiliations</option></select></label>
        <label>Max units<input id="bc-n" class="input" type="number" min="10" max="400" value="80"></label><label>Min shared references<input id="bc-m" class="input" type="number" min="1" value="2"></label><label>Strength<select id="bc-w" class="input"><option value="cos">Salton cosine (normalised)</option><option value="raw">Shared references (raw)</option></select></label>
        <button class="btn btn--primary" id="bc-run">Couple</button></div><div id="bc-out"></div>`;
      const run = () => {
        const u = $('#bc-u').value, N = +$('#bc-n').value || 80, minS = +$('#bc-m').value || 1; const D = S.docs.filter(d => d.refs && d.refs.length);
        let units = [];
        if (u === 'docs') units = [...D].sort((a, b) => (b.citations || 0) - (a.citations || 0)).slice(0, N).map(d => ({ id: 'd' + d._i, label: `${(d.authors[0] || 'Anon').split(/[ ,]/)[0]} (${d.year || 'n.d.'})`, title: d.title, refs: new Set(d.refs.map(A2.refKey)), size: d.citations || 0, n: 1, year: d.year }));
        else { const m = new Map(); D.forEach(d => U.items(d, u).forEach(e => { if (!m.has(e)) m.set(e, { id: e, label: e, refs: new Set(), size: 0, n: 0, ys: 0 }); const o = m.get(e); d.refs.forEach(r => o.refs.add(A2.refKey(r))); o.size += d.citations || 0; o.n++; o.ys += d.year || 0; })); units = [...m.values()].sort((a, b) => b.n - a.n).slice(0, N); units.forEach(x => { x.year = x.ys / x.n; }); }
        const inv = new Map(); units.forEach((x, i) => x.refs.forEach(r => { if (!inv.has(r)) inv.set(r, []); inv.get(r).push(i); }));
        const sh = new Map(); for (const arr of inv.values()) { if (arr.length > 400) continue; for (let a = 0; a < arr.length; a++) for (let b = a + 1; b < arr.length; b++) { const k = arr[a] * 100000 + arr[b]; sh.set(k, (sh.get(k) || 0) + 1); } }
        const edges = []; sh.forEach((w, k) => { if (w < minS) return; const i = Math.floor(k / 100000), j = k % 100000; edges.push({ a: units[i].id, b: units[j].id, shared: w, cos: w / Math.sqrt(units[i].refs.size * units[j].refs.size) }); });
        if (!edges.length) { $('#bc-out').innerHTML = '<div class="hint">No coupling links at this threshold.</div>'; return; }
        const wk = $('#bc-w').value; edges.forEach(e => { e.w = wk === 'cos' ? e.cos : e.shared; });
        const linked = new Set(edges.flatMap(e => [e.a, e.b])); units = units.filter(x => linked.has(x.id));
        const ids = units.map(x => x.id), comm = A.louvain(ids, edges.map(e => [e.a, e.b, e.w * (wk === 'cos' ? 1000 : 1)]), 1), pos = positions(ids, edges, 9);
        const Q = A2.modularity(ids, edges, comm); const cen = A2.centrality(ids, edges); const cm = new Map(cen.nodes.map(n => [n.id, n]));
        $('#bc-out').innerHTML = `<div class="grid grid--4 kpis">${kpi('Units coupled', fmt(units.length), u === 'docs' ? 'most-cited documents' : U.FIELD_LABELS[u] || u, 'a')}${kpi('Coupling links', fmt(edges.length), '≥ ' + minS + ' shared references', 'b')}${kpi('Clusters', fmt(new Set(comm.values()).size), 'Q = ' + fmt(Q, 3), 'c')}${kpi('Mean shared refs', fmt(edges.reduce((s, e) => s + e.shared, 0) / edges.length, 1), 'per link', 'd')}</div>
          ${card('Bibliographic coupling network', chart('bc-net', 620), '', 'Kessler (1963): units are linked when they cite the same references. Node size = citations received; colour = Louvain cluster.')}${card('Coupling table', '<div id="bc-tbl"></div>')}`;
        U.netPlot('bc-net', units.map(x => ({ id: x.id, label: String(x.label).slice(0, 36), size: x.size + 1, color: clusterColour(comm.get(x.id)), x: pos.get(x.id)[0], y: pos.get(x.id)[1], hover: esc(x.title || x.label) + `<br>Refs: ${x.refs.size} · Citations: ${x.size}` })), edges, { labels: 35 });
        table('bc-tbl', [{ key: 'label', label: 'Unit' }, { key: 'title', label: 'Title', raw: x => x.title || '' }, { key: 'n', label: 'Docs', num: true }, { key: 'size', label: 'Citations', num: true }, { key: 'refs', label: 'References', num: true, raw: x => x.refs.size }, { key: 'deg', label: 'Coupled with', num: true, raw: x => cm.get(x.id).degree }, { key: 'str', label: 'Total coupling strength', num: true, raw: x => +cm.get(x.id).strength.toFixed(3) }, { key: 'cl', label: 'Cluster', num: true, raw: x => comm.get(x.id) + 1 }], units, { name: 'coupling_' + u, sort: 'str' });
      };
      $('#bc-run').addEventListener('click', run); run();
    }
  };

  /* ========================================= HISTORIOGRAPH ========================================= */
  V.histo = {
    title: 'Historiograph (local citations)', group: 'Science mapping', icon: '⟿',
    render(root) {
      if (needData(root)) return; const st = refHint(root); if (!st) return;
      root.innerHTML = `<div class="controls"><label>Documents in graph<input id="hg-n" class="input" type="number" min="5" max="150" value="30"></label><button class="btn btn--primary" id="hg-run">Draw historiograph</button></div><div id="hg-out"></div>`;
      const run = () => {
        const D = S.docs, lc = A2.localCitations(D); const N = +$('#hg-n').value || 30;
        const ranked = D.map((d, i) => ({ i, d, lcs: lc.lcs[i] })).filter(x => x.lcs > 0).sort((a, b) => b.lcs - a.lcs);
        if (!ranked.length) { $('#hg-out').innerHTML = '<div class="hint">No document in the dataset cites another document in the dataset (local citations = 0). Garfield\'s historiograph needs internal citation links, typically from OpenAlex, Web of Science or Scopus exports with references.</div>'; return; }
        const sel = ranked.slice(0, N), keep = new Set(sel.map(x => x.i));
        const E = lc.edges.filter(([a, b]) => keep.has(a) && keep.has(b));
        const ids = sel.map(x => 'd' + x.i); const pos = positions(ids, E.map(([a, b]) => ({ a: 'd' + a, b: 'd' + b, w: 1 })), 3);
        const byYear = new Map(); sel.forEach(x => { const y = x.d.year || 0; if (!byYear.has(y)) byYear.set(y, []); byYear.get(y).push(x); }); byYear.forEach(arr => arr.sort((a, b) => pos.get('d' + a.i)[1] - pos.get('d' + b.i)[1]).forEach((x, k) => { x.y = k - (arr.length - 1) / 2; }));
        const lab = x => `${(x.d.authors[0] || 'Anon').split(/[ ,]/)[0]} ${x.d.year || ''}`;
        const P = new Map(sel.map(x => [x.i, [x.d.year, x.y]]));
        const ann = E.slice(0, 400).map(([a, b]) => ({ x: P.get(b)[0], y: P.get(b)[1], ax: P.get(a)[0], ay: P.get(a)[1], xref: 'x', yref: 'y', axref: 'x', ayref: 'y', showarrow: true, arrowhead: 2, arrowsize: 1, arrowwidth: 0.8, arrowcolor: 'rgba(110,110,120,.55)', text: '', standoff: 6 }));
        const mx = Math.max(...sel.map(x => x.lcs));
        $('#hg-out').innerHTML = `<div class="grid grid--4 kpis">${kpi('Local citation links', fmt(lc.edges.length), 'within the dataset', 'a')}${kpi('Documents cited locally', fmt(ranked.length), 'LCS ≥ 1', 'b')}${kpi('Top LCS', fmt(mx), esc(lab(sel[0])), 'c')}${kpi('Links drawn', fmt(E.length), 'among top ' + sel.length, 'd')}</div>
          ${card('Historiograph', chart('hg-plot', 600), '', 'Garfield (2004) algorithmic historiography: documents with the highest local citation score (LCS) placed on a time axis; arrows point from citing to cited document.')}${card('Local vs global citations', '<div id="hg-tbl"></div>')}`;
        plot('hg-plot', [{ type: 'scatter', mode: 'markers+text', x: sel.map(x => x.d.year), y: sel.map(x => x.y), text: sel.map(lab), textposition: 'top center', textfont: { size: 10 }, marker: { size: sel.map(x => 8 + 22 * Math.sqrt(x.lcs / mx)), color: sel.map(x => x.lcs), colorscale: U.seq(), showscale: true, colorbar: { title: 'LCS', thickness: 12 }, line: { color: '#fff', width: 1 } }, hovertext: sel.map(x => `${esc(x.d.title)}<br>LCS ${x.lcs} · GCS ${x.d.citations || 0}`), hoverinfo: 'text' }], { annotations: ann, xaxis: { title: 'Publication year', dtick: 1, showgrid: false }, yaxis: { visible: false }, margin: { t: 10, l: 20 } });
        table('hg-tbl', [{ key: 'lab', label: 'Document', raw: lab }, { key: 'title', label: 'Title', raw: x => x.d.title }, { key: 'year', label: 'Year', num: true, raw: x => x.d.year }, { key: 'lcs', label: 'LCS', num: true }, { key: 'gcs', label: 'GCS', num: true, raw: x => x.d.citations || 0 }, { key: 'ratio', label: 'LCS/GCS %', num: true, raw: x => x.d.citations ? +(100 * x.lcs / x.d.citations).toFixed(1) : '' }, { key: 'doi', label: 'DOI', raw: x => x.d.doi }], ranked, { name: 'historiograph_lcs', sort: 'lcs' });
      };
      $('#hg-run').addEventListener('click', run); run();
    }
  };

  /* ============================================ RPYS ============================================ */
  V.rpys = {
    title: 'Reference publication year spectroscopy', group: 'Science mapping', icon: '⌇',
    render(root) {
      if (needData(root)) return; A2.seedMeta(S.docs); const st = refHint(root); if (!st) return;
      const yMax = Math.max(...S.docs.map(d => d.year || 0));
      root.innerHTML = `${resolverCard(st)}<div class="controls"><label>From year<input id="rp-a" class="input" type="number" value="1950"></label><label>To year<input id="rp-b" class="input" type="number" value="${yMax}"></label><button class="btn btn--primary" id="rp-run">Run RPYS</button></div><div id="rp-out"></div>`;
      const run = () => {
        const r = A2.rpys(S.docs, +$('#rp-a').value || 1950, +$('#rp-b').value || yMax); const tot = r.n.reduce((s, x) => s + x, 0);
        if (!tot) { $('#rp-out').innerHTML = '<div class="hint">No reference years could be read. For OpenAlex data, resolve the cited works first.</div>'; return; }
        const peaks = r.years.map((y, i) => ({ y, n: r.n[i], dev: r.dev[i] })).filter(p => p.dev > 0).sort((a, b) => b.dev - a.dev).slice(0, 15).map(p => { const m = r.refsBy.get(p.y); const t = m ? [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3) : []; return { ...p, refs: t.map(([k, c]) => `${A2.refLabel(k)} [${c}]`).join(' · ') }; });
        $('#rp-out').innerHTML = `<div class="grid grid--4 kpis">${kpi('Dated references', fmt(tot), 'in range', 'a')}${kpi('Peak year', peaks[0] ? peaks[0].y : '–', peaks[0] ? '+' + fmt(peaks[0].dev) + ' above 5-yr median' : '', 'c')}${kpi('Years spanned', fmt(r.years.length), r.years[0] + '–' + r.years[r.years.length - 1], 'b')}${kpi('Method', 'RPYS', 'Marx et al. (2014)', 'd')}</div>
          ${card('Spectrogram', chart('rp-plot', 460), '', 'Bars = cited references by publication year; line = deviation from the 5-year median, whose peaks reveal historical roots of the field.')}${card('Peak years and their most-cited references', '<div id="rp-tbl"></div>')}`;
        const pal = U.pal();
        plot('rp-plot', [{ type: 'bar', x: r.years, y: r.n, name: 'Cited references', marker: { color: pal[1] } }, { type: 'scatter', mode: 'lines', x: r.years, y: r.dev, name: 'Deviation from 5-year median', line: { color: pal[2], width: 2 } }], { xaxis: { title: 'Reference publication year' }, yaxis: { title: 'Number of cited references' }, legend: { orientation: 'h', y: -0.2 } });
        table('rp-tbl', [{ key: 'y', label: 'Year', num: true }, { key: 'n', label: 'References', num: true }, { key: 'dev', label: 'Deviation', num: true }, { key: 'refs', label: 'Most-cited references [count]' }], peaks, { name: 'rpys_peaks', sort: 'dev' });
      };
      wireResolver(root, () => U.rerender()); $('#rp-run').addEventListener('click', run); run();
    }
  };

  /* ================================= COLLABORATION WORLD MAP ================================= */
  V.worldmap = {
    title: 'Collaboration world map', group: 'Bibliometrics', icon: '◍',
    render(root) {
      if (needData(root)) return;
      const D = S.docs.filter(d => d.countries && d.countries.length);
      if (!D.length) { root.innerHTML = '<div class="hint">No country information found. Countries are read from author affiliations (Scopus, Web of Science, OpenAlex, PubMed).</div>'; return; }
      root.innerHTML = `<div class="controls"><label>Links shown<input id="wm-n" class="input" type="number" min="5" max="300" value="60"></label><label>Min co-authored papers<input id="wm-m" class="input" type="number" min="1" value="2"></label><label>Projection<select id="wm-p" class="input"><option>natural earth</option><option>robinson</option><option>equirectangular</option><option>mollweide</option></select></label><button class="btn btn--primary" id="wm-run">Draw</button></div><div id="wm-out"></div>`;
      const run = () => {
        const prod = A.count(D.map(d => [...new Set(d.countries)])), pairs = new Map();
        D.forEach(d => { const c = [...new Set(d.countries)].sort(); for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) { const k = c[i] + '\u0001' + c[j]; pairs.set(k, (pairs.get(k) || 0) + 1); } });
        const P = [...pairs.entries()].map(([k, w]) => { const [a, b] = k.split('\u0001'); return { a, b, w }; }).filter(p => p.w >= (+$('#wm-m').value || 1)).sort((x, y) => y.w - x.w).slice(0, +$('#wm-n').value || 60);
        const mcp = D.filter(d => new Set(d.countries).size > 1).length; const wmax = Math.max(1, ...P.map(p => p.w));
        $('#wm-out').innerHTML = `<div class="grid grid--4 kpis">${kpi('Countries', fmt(prod.size), 'with ≥ 1 document', 'a')}${kpi('International papers', fmt(mcp), fmt(mcp / D.length * 100, 1) + '% of papers with countries', 'b')}${kpi('Country pairs', fmt(pairs.size), 'distinct collaboration links', 'c')}${kpi('Strongest link', P[0] ? esc(P[0].a + ' – ' + P[0].b) : '–', P[0] ? fmt(P[0].w) + ' papers' : '', 'd')}</div>
          ${card('Country scientific production and collaboration', chart('wm-map', 560), '', 'Fill = number of documents with at least one author from the country; lines join co-authoring countries (width = papers).')}${card('Collaboration links', '<div id="wm-tbl"></div>')}`;
        const lines = P.map(p => ({ type: 'scattergeo', mode: 'lines', locationmode: 'country names', locations: [p.a, p.b], line: { width: 0.6 + 4 * p.w / wmax, color: 'rgba(200,40,60,0.55)' }, hoverinfo: 'text', text: `${p.a} – ${p.b}: ${p.w}`, showlegend: false }));
        const ent = [...prod.entries()];
        plot('wm-map', [{ type: 'choropleth', locationmode: 'country names', locations: ent.map(e => e[0]), z: ent.map(e => Math.log10(e[1] + 1)), text: ent.map(e => `${e[0]}: ${e[1]}`), hoverinfo: 'text', colorscale: U.seq(), reversescale: S.palette !== 'mono', marker: { line: { color: '#fff', width: 0.4 } }, colorbar: { title: 'log₁₀(docs+1)', thickness: 12 } }, ...lines], { geo: { projection: { type: $('#wm-p').value }, showframe: false, showcoastlines: false, showland: true, landcolor: '#EEF1F5', showcountries: true, countrycolor: '#FFFFFF', bgcolor: 'rgba(0,0,0,0)' }, margin: { l: 0, r: 0, t: 0, b: 0 } }, { name: 'collaboration_world_map' });
        table('wm-tbl', [{ key: 'a', label: 'Country A' }, { key: 'b', label: 'Country B' }, { key: 'w', label: 'Co-authored papers', num: true }], [...pairs.entries()].map(([k, w]) => { const [a, b] = k.split('\u0001'); return { a, b, w }; }), { name: 'country_collaboration_links', sort: 'w' });
      };
      $('#wm-run').addEventListener('click', run); run();
    }
  };

  /* ===================================== LIFE CYCLE ===================================== */
  V.lifecycle = {
    title: 'Life cycle & growth forecast', group: 'Trends & evolution', icon: '∫',
    render(root) {
      if (needData(root)) return;
      const ys = S.docs.map(d => d.year).filter(Boolean); const y0 = Math.min(...ys), y1 = Math.max(...ys), cy = new Date().getFullYear();
      root.innerHTML = `<div class="controls"><label>From<input id="lc-a" class="input" type="number" value="${y0}"></label><label>To<input id="lc-b" class="input" type="number" value="${y1 >= cy ? cy - 1 : y1}"></label><label>Forecast horizon (years)<input id="lc-h" class="input" type="number" min="1" max="50" value="10"></label><button class="btn btn--primary" id="lc-run">Fit models</button></div><div id="lc-out"></div>`;
      const run = () => {
        const a = +$('#lc-a').value, b = +$('#lc-b').value, h = +$('#lc-h').value || 10; const years = []; for (let y = a; y <= b; y++) years.push(y);
        const cnt = A.count(S.docs.filter(d => d.year >= a && d.year <= b).map(d => [d.year])); const annual = years.map(y => cnt.get(y) || 0);
        const m = A2.logistic(years, annual, h);
        if (!m) { $('#lc-out').innerHTML = '<div class="hint">At least four years with output are needed for a growth model.</div>'; return; }
        const pal = U.pal(); const fyObs = m.fy.slice(0, years.length), fyF = m.fy.slice(years.length - 1);
        $('#lc-out').innerHTML = `<div class="grid grid--4 kpis">${kpi('Saturation K', fmt(m.K), 'estimated total documents', 'a')}${kpi('Peak year t₀', fmt(m.t0, 1), 'maximum annual growth', 'b')}${kpi('Δt (10%→90%)', fmt(m.dt, 1) + ' yrs', fmt(m.t10, 0) + '–' + fmt(m.t90, 0), 'c')}${kpi('Fit R²', fmt(m.R2, 3), 'cumulative; annual ' + fmt(m.R2annual, 3), 'd')}</div>
          <div class="grid grid--4 kpis">${kpi('Share of K reached', fmt(m.share * 100, 1) + '%', 'life-cycle stage', 'e')}${kpi('Exponential growth', fmt(m.growthExp * 100, 1) + '% / yr', 'R² ' + fmt(m.R2exp, 3), 'a')}${kpi('Doubling time', m.doubling ? fmt(m.doubling, 1) + ' yrs' : '–', 'exponential model', 'b')}${kpi('Stage', m.share < 0.1 ? 'Emergence' : m.share < 0.5 ? 'Growth' : m.share < 0.9 ? 'Maturity' : 'Saturation', 'by share of K', 'c')}</div>
          <div class="grid grid--2">${card('Cumulative output and logistic fit', chart('lc-cum', 420), '', 'N(t) = K / (1 + e^(−r(t − t₀))), fitted by profile least squares over K; dashed = forecast.')}${card('Annual output, logistic derivative and exponential model', chart('lc-ann', 420))}</div>${card('Observed vs fitted', '<div id="lc-tbl"></div>')}`;
        plot('lc-cum', [{ type: 'scatter', mode: 'markers', x: years, y: m.cum, name: 'Observed', marker: { color: pal[0], size: 7 } }, { type: 'scatter', mode: 'lines', x: fyObs, y: m.cumFit.slice(0, years.length), name: 'Logistic fit', line: { color: pal[1], width: 2 } }, { type: 'scatter', mode: 'lines', x: fyF, y: m.cumFit.slice(years.length - 1), name: 'Forecast', line: { color: pal[1], width: 2, dash: 'dash' } }, { type: 'scatter', mode: 'lines', x: [m.fy[0], m.fy[m.fy.length - 1]], y: [m.K, m.K], name: 'K', line: { color: '#888', width: 1, dash: 'dot' } }], { xaxis: { title: 'Year' }, yaxis: { title: 'Cumulative documents' } });
        plot('lc-ann', [{ type: 'bar', x: years, y: annual, name: 'Observed', marker: { color: pal[4] } }, { type: 'scatter', mode: 'lines', x: m.fy, y: m.annualFit, name: 'Logistic (annual)', line: { color: pal[1], width: 2 } }, { type: 'scatter', mode: 'lines', x: years, y: m.expFit, name: 'Exponential', line: { color: pal[2], width: 2, dash: 'dot' } }], { xaxis: { title: 'Year' }, yaxis: { title: 'Documents per year' } });
        table('lc-tbl', [{ key: 'y', label: 'Year', num: true }, { key: 'obs', label: 'Observed', num: true }, { key: 'cum', label: 'Cumulative', num: true }, { key: 'fit', label: 'Fitted cumulative', num: true }, { key: 'ann', label: 'Fitted annual', num: true }], m.fy.map((y, i) => ({ y, obs: i < years.length ? annual[i] : '', cum: i < years.length ? m.cum[i] : '', fit: +m.cumFit[i].toFixed(1), ann: +m.annualFit[i].toFixed(1) })), { name: 'life_cycle_fit', pageSize: 15 });
      };
      $('#lc-run').addEventListener('click', run); run();
    }
  };

  /* =================================== THEMATIC EVOLUTION =================================== */
  V.evolution = {
    title: 'Thematic evolution', group: 'Trends & evolution', icon: '⤳',
    render(root) {
      if (needData(root)) return;
      const ys = S.docs.map(d => d.year).filter(Boolean).sort((a, b) => a - b); const q = p => ys[Math.floor((ys.length - 1) * p)];
      root.innerHTML = `<div class="controls"><label>Field<select id="ev-f" class="input">${U.fieldOptions(['keywords', 'indexKeywords', 'allKeywords', 'terms', 'bigrams'], U.bestKwField())}</select></label><label>Cutting years (comma-separated)<input id="ev-c" class="input" value="${[...new Set([q(1 / 3), q(2 / 3)])].join(', ')}"></label>
        <label>Words per period<input id="ev-n" class="input" type="number" min="20" max="500" value="150"></label><label>Min frequency<input id="ev-m" class="input" type="number" min="1" value="3"></label><label>Min inclusion<input id="ev-i" class="input" type="number" step="0.05" min="0" max="1" value="0.1"></label><button class="btn btn--primary" id="ev-run">Run</button></div><div id="ev-out"></div>`;
      const run = () => {
        const f = $('#ev-f').value, cuts = $('#ev-c').value.split(/[,;\s]+/).map(Number).filter(Boolean).sort((a, b) => a - b), y0 = ys[0], y1 = ys[ys.length - 1];
        const bounds = [y0, ...cuts, y1]; const periods = []; for (let i = 0; i < bounds.length - 1; i++) periods.push([i === 0 ? bounds[i] : bounds[i] + 1, bounds[i + 1]]);
        const P = periods.map(([a, b]) => { const docs = S.docs.filter(d => d.year >= a && d.year <= b); const net = A.cooccurrence(docs.map(d => U.items(d, f)), { maxNodes: +$('#ev-n').value || 150, minFreq: +$('#ev-m').value || 1, minEdge: 1, norm: 'assoc' }); const th = net.nodes.length ? A.thematic(net) : []; const fr = new Map(net.nodes.map(n => [n.id, n.freq])); th.forEach(t => { t.name = L(t.members[0]); t.occ = new Map(t.members.map(m => [m, fr.get(m)])); }); return { a, b, n: docs.length, th: th.filter(t => t.members.length >= 2) }; });
        const nodes = [], idx = new Map(); P.forEach((p, pi) => p.th.forEach((t, ti) => { idx.set(pi + ':' + ti, nodes.length); nodes.push({ label: `${t.name} (${p.a}–${p.b})`, pi, t }); }));
        const links = []; const thr = +$('#ev-i').value || 0;
        for (let pi = 0; pi < P.length - 1; pi++) P[pi].th.forEach((A_, ai) => P[pi + 1].th.forEach((B_, bi) => { const inter = A_.members.filter(m => B_.occ.has(m)); if (!inter.length) return; const inc = inter.length / Math.min(A_.members.length, B_.members.length); const wsum = inter.reduce((s, m) => s + A_.occ.get(m) + B_.occ.get(m), 0); const winc = wsum / Math.min([...A_.occ.values()].reduce((s, x) => s + x, 0), [...B_.occ.values()].reduce((s, x) => s + x, 0)) / 2; if (inc < thr) return; links.push({ s: idx.get(pi + ':' + ai), t: idx.get((pi + 1) + ':' + bi), inc, winc, shared: inter.map(L).slice(0, 12).join('; '), from: nodes[idx.get(pi + ':' + ai)].label, to: nodes[idx.get((pi + 1) + ':' + bi)].label }); }));
        if (!nodes.length) { $('#ev-out').innerHTML = '<div class="hint">No themes found. Lower the minimum frequency.</div>'; return; }
        const pal = U.pal();
        $('#ev-out').innerHTML = `<div class="grid grid--4 kpis">${P.slice(0, 4).map((p, i) => kpi(`Period ${i + 1}`, `${p.a}–${p.b}`, `${fmt(p.n)} docs · ${p.th.length} themes`, 'abcd'[i])).join('')}</div>
          ${card('Thematic evolution (Sankey)', chart('ev-sk', 560), '', 'Themes = Louvain clusters of the co-word network in each period, named after their most frequent word. Flows = inclusion index (shared words / size of the smaller theme), after Cobo et al. (2011).')}
          <div class="grid grid--${Math.min(3, P.length)}">${P.map((p, i) => card(`Thematic map ${p.a}–${p.b}`, chart('ev-tm' + i, 360))).join('')}</div>${card('Theme links', '<div id="ev-tbl"></div>')}`;
        plot('ev-sk', [{ type: 'sankey', arrangement: 'snap', node: { label: nodes.map(n => n.label), color: nodes.map(n => pal[n.pi % pal.length]), pad: 14, thickness: 14, x: nodes.map(n => P.length > 1 ? 0.01 + 0.98 * n.pi / (P.length - 1) : 0.5) }, link: { source: links.map(l => l.s), target: links.map(l => l.t), value: links.map(l => l.inc), customdata: links.map(l => l.shared), hovertemplate: '%{source.label} → %{target.label}<br>Inclusion %{value:.2f}<br>%{customdata}<extra></extra>', color: links.map(l => 'rgba(120,120,140,.28)') } }], { margin: { l: 10, r: 10, t: 10, b: 10 } });
        P.forEach((p, i) => { if (!p.th.length) return; const mc = A.median(p.th.map(t => t.centrality)), md = A.median(p.th.map(t => t.density)); plot('ev-tm' + i, [{ type: 'scatter', mode: 'markers+text', x: p.th.map(t => t.centrality), y: p.th.map(t => t.density), text: p.th.map(t => t.name), textposition: 'top center', marker: { size: p.th.map(t => 8 + 3 * Math.sqrt(t.size)), color: pal[i % pal.length], opacity: .8 } }], { xaxis: { title: 'Centrality (Callon)' }, yaxis: { title: 'Density (Callon)' }, shapes: [{ type: 'line', x0: mc, x1: mc, yref: 'paper', y0: 0, y1: 1, line: { dash: 'dot', color: '#999', width: 1 } }, { type: 'line', y0: md, y1: md, xref: 'paper', x0: 0, x1: 1, line: { dash: 'dot', color: '#999', width: 1 } }], margin: { t: 10 } }); });
        table('ev-tbl', [{ key: 'from', label: 'From theme' }, { key: 'to', label: 'To theme' }, { key: 'inc', label: 'Inclusion index', num: true, raw: l => +l.inc.toFixed(3) }, { key: 'winc', label: 'Weighted inclusion', num: true, raw: l => +l.winc.toFixed(3) }, { key: 'shared', label: 'Shared words' }], links, { name: 'thematic_evolution_links', sort: 'inc' });
      };
      $('#ev-run').addEventListener('click', run); run();
    }
  };

  /* ======================================== DYNAMICS ======================================== */
  V.dynamics = {
    title: 'Word, source & author dynamics', group: 'Trends & evolution', icon: '≈',
    render(root) {
      if (needData(root)) return;
      root.innerHTML = `<div class="controls"><label>Field<select id="dy-f" class="input">${U.fieldOptions(['keywords', 'indexKeywords', 'allKeywords', 'terms', 'source', 'authors', 'countries', 'affiliations'], U.bestKwField())}</select></label><label>Top items<input id="dy-n" class="input" type="number" min="2" max="30" value="10"></label><label>Series<select id="dy-m" class="input"><option value="cum">Cumulative occurrences</option><option value="ann">Annual occurrences</option><option value="share">Annual share (%)</option></select></label><button class="btn btn--primary" id="dy-run">Plot</button></div><div id="dy-out"></div>`;
      const run = () => {
        const f = $('#dy-f').value, n = +$('#dy-n').value || 10, mode = $('#dy-m').value, D = S.docs.filter(d => d.year);
        const top = A.top(A.count(D.map(d => U.items(d, f))), n).map(x => x[0]); const years = [...new Set(D.map(d => d.year))].sort((a, b) => a - b);
        const per = new Map(top.map(t => [t, new Map()])), totY = A.count(D.map(d => [d.year])); D.forEach(d => U.items(d, f).forEach(t => { if (per.has(t)) { const m = per.get(t); m.set(d.year, (m.get(d.year) || 0) + 1); } }));
        const series = top.map(t => { let c = 0; return years.map(y => { const v = per.get(t).get(y) || 0; c += v; return mode === 'cum' ? c : mode === 'ann' ? v : 100 * v / (totY.get(y) || 1); }); });
        const au = A.top(A.count(D.map(d => d.authors)), 15).map(x => x[0]); const cells = [];
        au.forEach(a => { const m = new Map(); D.forEach(d => { if (d.authors.includes(a)) { const o = m.get(d.year) || { n: 0, tc: 0 }; o.n++; o.tc += d.citations || 0; m.set(d.year, o); } }); m.forEach((o, y) => cells.push({ a, y, n: o.n, tc: o.tc })); });
        $('#dy-out').innerHTML = `${card((U.FIELD_LABELS[f] || f) + ' dynamics', chart('dy-plot', 460))}${card("Top authors' production over time", chart('dy-au', 520), '', 'Bubble size = documents in the year; colour = citations received by those documents (Biblioshiny-style).')}`;
        const pal = U.pal();
        plot('dy-plot', top.map((t, i) => ({ type: 'scatter', mode: 'lines+markers', name: L(t), x: years, y: series[i], line: { color: pal[i % pal.length], width: 2, shape: 'spline', smoothing: 0.5 }, marker: { size: 4 } })), { xaxis: { title: 'Year' }, yaxis: { title: mode === 'cum' ? 'Cumulative occurrences' : mode === 'ann' ? 'Occurrences' : '% of documents' }, legend: { orientation: 'v', x: 1.02, y: 1 } });
        const mxn = Math.max(1, ...cells.map(c => c.n));
        plot('dy-au', [{ type: 'scatter', mode: 'lines', x: au.flatMap(a => { const ys2 = cells.filter(c => c.a === a).map(c => c.y); return ys2.length ? [Math.min(...ys2), Math.max(...ys2), null] : []; }), y: au.flatMap(a => { const ys2 = cells.filter(c => c.a === a); return ys2.length ? [a, a, null] : []; }), line: { color: 'rgba(150,150,160,.6)', width: 1 }, hoverinfo: 'skip', showlegend: false },
          { type: 'scatter', mode: 'markers', x: cells.map(c => c.y), y: cells.map(c => c.a), marker: { size: cells.map(c => 6 + 18 * Math.sqrt(c.n / mxn)), color: cells.map(c => Math.log1p(c.tc)), colorscale: U.seq(), showscale: true, colorbar: { title: 'log(1+TC)', thickness: 12 }, line: { color: '#fff', width: .6 } }, text: cells.map(c => `${c.a} ${c.y}: ${c.n} docs, ${c.tc} citations`), hoverinfo: 'text', showlegend: false }], { yaxis: { type: 'category', categoryorder: 'array', categoryarray: [...au].reverse(), automargin: true }, xaxis: { title: 'Year', dtick: years.length > 20 ? 2 : 1 }, margin: { l: 10, t: 10 } });
      };
      $('#dy-run').addEventListener('click', run); run();
    }
  };

  /* ============================ VOSviewer-style OVERLAY & DENSITY ============================ */
  const itemStats = (f, ids) => { const set = new Set(ids), y = new Map(), c = new Map(), n = new Map(), first = new Map(); S.docs.forEach(d => U.items(d, f).forEach(t => { if (!set.has(t)) return; n.set(t, (n.get(t) || 0) + 1); if (d.year) { y.set(t, (y.get(t) || 0) + d.year); first.set(t, Math.min(first.get(t) || 9999, d.year)); } c.set(t, (c.get(t) || 0) + (d.citations || 0)); })); return id => ({ year: n.get(id) ? y.get(id) / n.get(id) : null, cites: n.get(id) ? c.get(id) / n.get(id) : 0, first: first.get(id) }); };
  V.overlay = {
    title: 'Overlay & density maps', group: 'Networks & maps', icon: '◍',
    render(root) {
      if (needData(root)) return;
      root.innerHTML = `<div class="controls"><label>Unit<select id="ov-f" class="input">${U.fieldOptions(NETFIELDS, U.bestKwField())}</select></label><label>Max nodes<input id="ov-n" class="input" type="number" min="10" max="400" value="100"></label><label>Min occurrences<input id="ov-m" class="input" type="number" min="1" value="3"></label>
        <label>Overlay score<select id="ov-s" class="input"><option value="year">Average publication year</option><option value="cites">Average citations</option><option value="cluster">Cluster (network view)</option></select></label><label>Density scale<select id="ov-d" class="input"><option value="Viridis">Viridis</option><option value="YlGnBu">Yellow–green–blue</option><option value="Hot">Hot</option><option value="Greys">Greys</option></select></label><label>Labels<input id="ov-l" class="input" type="number" min="0" max="200" value="40"></label><button class="btn btn--primary" id="ov-run">Map</button></div><div id="ov-out"></div>`;
      const run = () => {
        const f = $('#ov-f').value; const net = A.cooccurrence(S.docs.map(d => U.items(d, f)), { maxNodes: +$('#ov-n').value || 100, minFreq: +$('#ov-m').value || 1, minEdge: 1, norm: 'assoc' });
        if (!net.nodes.length) { $('#ov-out').innerHTML = '<div class="hint">No nodes meet the thresholds.</div>'; return; }
        const ids = net.nodes.map(n => n.id), pos = positions(ids, net.edges.map(e => ({ a: e.a, b: e.b, w: e.assoc })), 13), stat = itemStats(f, ids), sc = $('#ov-s').value;
        const nodes = net.nodes.map(n => { const s = stat(n.id); return { id: n.id, label: L(n.id), size: n.freq, x: pos.get(n.id)[0], y: pos.get(n.id)[1], color: clusterColour(n.cluster), score: sc === 'year' ? s.year : s.cites, hover: `${esc(L(n.id))}<br>Occurrences ${n.freq}<br>Avg. year ${s.year ? s.year.toFixed(1) : '–'}<br>Avg. citations ${s.cites.toFixed(1)}` }; });
        $('#ov-out').innerHTML = `${card(sc === 'cluster' ? 'Network visualisation' : 'Overlay visualisation', chart('ov-net', 620), '', sc === 'year' ? 'Node colour = average publication year of documents containing the item (VOSviewer overlay).' : sc === 'cites' ? 'Node colour = average citations of documents containing the item.' : 'Node colour = Louvain cluster.')}${card('Density visualisation', chart('ov-den', 620), '', 'Gaussian kernel density of items weighted by occurrences (VOSviewer item density); labels mark the most frequent items.')}`;
        const sv = nodes.map(n => n.score).filter(v => v != null).sort((a, b) => a - b);
        U.netPlot('ov-net', nodes, net.edges, sc === 'cluster' ? { labels: +$('#ov-l').value } : { labels: +$('#ov-l').value, colorValues: nodes.map(n => n.score), colorscale: 'Viridis', colorTitle: sc === 'year' ? 'Avg. year' : 'Avg. citations', cmin: sv[Math.floor(sv.length * 0.05)], cmax: sv[Math.floor(sv.length * 0.95)] });
        const xs = nodes.map(n => n.x), yv = nodes.map(n => n.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...yv), y1 = Math.max(...yv), G = 140, pad = 0.08 * Math.max(x1 - x0, y1 - y0), bw = 0.06 * Math.max(x1 - x0, y1 - y0) || 1;
        const gx = [...Array(G).keys()].map(i => x0 - pad + (x1 - x0 + 2 * pad) * i / (G - 1)), gy = [...Array(G).keys()].map(i => y0 - pad + (y1 - y0 + 2 * pad) * i / (G - 1));
        const z = gy.map(yy => gx.map(xx => nodes.reduce((s, n) => s + n.size * Math.exp(-((xx - n.x) ** 2 + (yy - n.y) ** 2) / (2 * bw * bw)), 0)));
        const lab = [...nodes].sort((a, b) => b.size - a.size).slice(0, +$('#ov-l').value || 40);
        plot('ov-den', [{ type: 'heatmap', x: gx, y: gy, z, colorscale: $('#ov-d').value, reversescale: $('#ov-d').value === 'Greys' ? false : false, showscale: false, zsmooth: 'best', hoverinfo: 'skip' }, { type: 'scatter', mode: 'text', x: lab.map(n => n.x), y: lab.map(n => n.y), text: lab.map(n => n.label), textfont: { size: 10, color: $('#ov-d').value === 'Viridis' ? '#FFFFFF' : '#111111' }, hovertext: lab.map(n => n.hover), hoverinfo: 'text' }], { xaxis: { visible: false }, yaxis: { visible: false }, margin: { l: 0, r: 0, t: 0, b: 0 }, showlegend: false });
      };
      $('#ov-run').addEventListener('click', run); run();
    }
  };

  /* ================================= CiteSpace-style TIMELINE ================================= */
  V.timeline = {
    title: 'Cluster timeline view', group: 'Trends & evolution', icon: '☰',
    render(root) {
      if (needData(root)) return;
      root.innerHTML = `<div class="controls"><label>Unit<select id="tl-f" class="input">${U.fieldOptions(NETFIELDS, U.bestKwField())}</select></label><label>Max nodes<input id="tl-n" class="input" type="number" min="20" max="400" value="150"></label><label>Clusters shown<input id="tl-k" class="input" type="number" min="2" max="20" value="8"></label><label>Position by<select id="tl-p" class="input"><option value="first">Year of first appearance</option><option value="mean">Average year</option></select></label><button class="btn btn--primary" id="tl-run">Draw timeline</button></div><div id="tl-out"></div>`;
      const run = () => {
        const f = $('#tl-f').value; const net = A.cooccurrence(S.docs.map(d => U.items(d, f)), { maxNodes: +$('#tl-n').value || 150, minFreq: 2, minEdge: 1, norm: 'assoc' });
        if (!net.nodes.length) { $('#tl-out').innerHTML = '<div class="hint">No nodes found.</div>'; return; }
        const K = +$('#tl-k').value || 8, stat = itemStats(f, net.nodes.map(n => n.id)), by = $('#tl-p').value;
        const keepC = [...new Set(net.nodes.map(n => n.cluster))].sort((a, b) => a - b).slice(0, K);
        const nodes = net.nodes.filter(n => keepC.includes(n.cluster)).map(n => { const s = stat(n.id); return { ...n, x: by === 'first' ? s.first : s.year, y: -keepC.indexOf(n.cluster) }; }).filter(n => n.x);
        const R = A2.rng(5); nodes.forEach(n => { n.y += (R() - 0.5) * 0.5; n.x += (R() - 0.5) * 0.3; });
        const nm = new Map(nodes.map(n => [n.id, n])); const ed = net.edges.filter(e => nm.has(e.a) && nm.has(e.b));
        const names = keepC.map(c => { const m = nodes.filter(n => n.cluster === c).sort((a, b) => b.freq - a.freq); return `#${c} ${m[0] ? L(m[0].id) : ''}`; });
        const xmin = Math.min(...nodes.map(n => n.x)), xmax = Math.max(...nodes.map(n => n.x));
        const guide = { type: 'scatter', mode: 'lines', x: keepC.flatMap(() => [xmin - 0.5, xmax + 0.5, null]), y: keepC.flatMap((c, i) => [-i, -i, null]), line: { color: 'rgba(160,160,170,.35)', width: 1, dash: 'dot' }, hoverinfo: 'skip', showlegend: false };
        const lbl = { type: 'scatter', mode: 'text', x: keepC.map(() => xmax + 0.8), y: keepC.map((c, i) => -i), text: names, textposition: 'middle right', textfont: { size: 11, color: keepC.map(c => clusterColour(c)) }, hoverinfo: 'skip', showlegend: false };
        $('#tl-out').innerHTML = card('Timeline view', chart('tl-plot', 120 + 70 * keepC.length), '', 'CiteSpace-style timeline (Chen, 2006): each row is a co-occurrence cluster; items are placed at the year they first appear, sized by occurrences, with within-dataset links.');
        U.netPlot('tl-plot', nodes.map(n => ({ id: n.id, label: L(n.id), size: n.freq, x: n.x, y: n.y, color: clusterColour(n.cluster), hover: `${esc(L(n.id))}<br>${by === 'first' ? 'First year' : 'Avg. year'} ${Math.round(n.x)}<br>Occurrences ${n.freq}` })), ed, { labels: 3 * keepC.length, extra: [guide, lbl], xaxis: { visible: true, title: 'Year', showgrid: true, dtick: (xmax - xmin) > 20 ? 5 : 1, range: [xmin - 1, xmax + Math.max(4, (xmax - xmin) * 0.35)] }, layout: { margin: { l: 20, r: 20, t: 10, b: 50 } } });
      };
      $('#tl-run').addEventListener('click', run); run();
    }
  };

  /* =================================== NETWORK CENTRALITY =================================== */
  V.centrality = {
    title: 'Network centrality & structure', group: 'Networks & maps', icon: '✳',
    render(root) {
      if (needData(root)) return;
      root.innerHTML = `<div class="controls"><label>Unit<select id="ce-f" class="input">${U.fieldOptions(NETFIELDS, 'authors')}</select></label><label>Max nodes<input id="ce-n" class="input" type="number" min="10" max="1500" value="200"></label><label>Min occurrences<input id="ce-m" class="input" type="number" min="1" value="2"></label><button class="btn btn--primary" id="ce-run">Compute</button></div><div id="ce-out"></div>`;
      const run = () => {
        const f = $('#ce-f').value, t0 = performance.now(); const net = A.cooccurrence(S.docs.map(d => U.items(d, f)), { maxNodes: +$('#ce-n').value || 200, minFreq: +$('#ce-m').value || 1, minEdge: 1, norm: 'w' });
        if (!net.nodes.length) { $('#ce-out').innerHTML = '<div class="hint">No nodes meet the thresholds.</div>'; return; }
        const ids = net.nodes.map(n => n.id), c = A2.centrality(ids, net.edges), Q = A2.modularity(ids, net.edges, new Map(net.nodes.map(n => [n.id, n.cluster]))); const st = c.stats, ms = performance.now() - t0;
        const rows = c.nodes.map((x, i) => ({ ...x, freq: net.nodes[i].freq, pagerank: net.nodes[i].pagerank, cluster: net.nodes[i].cluster + 1 }));
        $('#ce-out').innerHTML = `<div class="grid grid--4 kpis">${kpi('Nodes / links', fmt(st.nodes) + ' / ' + fmt(st.edges), 'density ' + fmt(st.density, 4), 'a')}${kpi('Average path length', fmt(st.avgPath, 2), 'diameter ' + st.diameter + (st.sampled ? ' (sampled)' : ''), 'b')}${kpi('Clustering', fmt(st.transitivity, 3), 'transitivity · mean local ' + fmt(st.avgClustering, 3), 'c')}${kpi('Modularity Q', fmt(Q, 3), st.components + ' components · giant ' + fmt(st.giant) + ' · ' + Math.round(ms) + ' ms', 'd')}</div>
          <div class="grid grid--2">${card('Degree vs betweenness', chart('ce-sc', 440), '', 'Brokers (high betweenness relative to degree) bridge otherwise separate groups.')}${card('Top 20 by betweenness centrality', chart('ce-bar', 440))}</div>${card('Centrality table', '<div id="ce-tbl"></div>', '', 'Degree; strength (weighted degree); betweenness (Brandes, normalised); closeness (Wasserman–Faust for disconnected graphs); harmonic; eigenvector (max = 1); local clustering; PageRank.')}`;
        const pal = U.pal(); const top = [...rows].sort((a, b) => b.betweenness - a.betweenness).slice(0, 20).reverse();
        plot('ce-sc', [{ type: 'scatter', mode: 'markers', x: rows.map(r => r.degree), y: rows.map(r => r.betweenness), text: rows.map(r => L(r.id)), hovertemplate: '%{text}<br>Degree %{x}<br>Betweenness %{y:.4f}<extra></extra>', marker: { size: rows.map(r => 5 + 3 * Math.sqrt(r.freq)), color: rows.map(r => pal[(r.cluster - 1) % pal.length]), opacity: .8, line: { color: '#fff', width: .5 } } }], { xaxis: { title: 'Degree' }, yaxis: { title: 'Betweenness (normalised)' } });
        plot('ce-bar', [{ type: 'bar', orientation: 'h', y: top.map(r => L(r.id)), x: top.map(r => r.betweenness), marker: { color: pal[0] } }], { xaxis: { title: 'Betweenness' }, yaxis: { automargin: true }, margin: { l: 10, t: 10 } });
        const n4 = k => ({ key: k, label: k[0].toUpperCase() + k.slice(1), num: true, raw: r => +r[k].toFixed(4) });
        table('ce-tbl', [{ key: 'id', label: 'Node', raw: r => L(r.id) }, { key: 'freq', label: 'Occ.', num: true }, { key: 'degree', label: 'Degree', num: true }, { key: 'strength', label: 'Strength', num: true }, n4('betweenness'), n4('closeness'), n4('harmonic'), n4('eigenvector'), n4('clustering'), n4('pagerank'), { key: 'cluster', label: 'Cluster', num: true }], rows, { name: 'network_centrality_' + f, sort: 'betweenness' });
        S.lastCentrality = { rows, stats: st, Q, ids, edges: net.edges };
      };
      $('#ce-run').addEventListener('click', run); run();
    }
  };
})(window);
