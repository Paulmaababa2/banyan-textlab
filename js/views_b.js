/* Banyan TextLab - views (part B) */
(function (global) {
  'use strict';
  const { $, esc, fmt, plot, table, L, card, chart, kpi, needData } = U;
  const V = global.Views;
  const A = Analytics;

  /* ================================= SCATTERTEXT ================================= */
  const catValue = (d, f) => f === 'year' ? d.year : f === 'docType' ? (d.docType || 'Unspecified') : f === 'source' ? d.source : f === 'oa' ? (d.oa || 'Unknown') : f === 'country' ? (d.countries[0] || 'Unknown') : f === 'language' ? (d.language || 'Unknown') : '';
  V.scatter = {
    title: 'Scattertext', group: 'Text mining', icon: '⋰',
    render(root) {
      if (needData(root)) return;
      const ys = S.docs.map(d => d.year).filter(Boolean).sort((a, b) => a - b); const mid = ys.length ? ys[Math.floor(ys.length / 2)] : 2020;
      root.innerHTML = `<div class="controls">
        <label>Compare by<select id="st-f" class="input"><option value="year">Publication period</option><option value="docType">Document type</option><option value="source">Source</option><option value="country">Country (first)</option><option value="oa">Open access</option><option value="language">Language</option><option value="term">Documents containing a term</option></select></label>
        <span id="st-opts"></span>
        <label>Terms<select id="st-n" class="input"><option value="1">Words</option><option value="2">Bigrams</option><option value="12">Words + bigrams</option></select></label>
        <label>Min count<input id="st-min" class="input" type="number" min="1" value="4"></label>
        <button class="btn btn--primary" id="st-run">Compare</button></div><div id="st-out"></div>`;
      const opts = () => {
        const f = $('#st-f').value; const o = $('#st-opts');
        if (f === 'year') o.innerHTML = `<label>Period A ends<input id="st-y" class="input" type="number" value="${mid}"></label>`;
        else if (f === 'term') o.innerHTML = `<label>Term / phrase<input id="st-t" class="input" value="${esc(L((A.top(A.count(S.docs.map(d => d._kw)), 1)[0] || [''])[0]))}"></label>`;
        else { const vals = A.top(A.count(S.docs.map(d => [catValue(d, f)]).filter(x => x[0])), 40); o.innerHTML = `<label>Group A<select id="st-a" class="input">${vals.map(v => `<option>${esc(v[0])}</option>`).join('')}</select></label><label>Group B<select id="st-b" class="input"><option value="__rest">All others</option>${vals.map((v, i) => `<option ${i === 1 ? 'selected' : ''}>${esc(v[0])}</option>`).join('')}</select></label>`; }
      };
      $('#st-f').addEventListener('change', opts); opts();
      const run = () => {
        const f = $('#st-f').value, n = $('#st-n').value, minC = +$('#st-min').value || 3;
        let inA, inB, la, lb;
        if (f === 'year') { const y = +$('#st-y').value; inA = d => d.year && d.year <= y; inB = d => d.year && d.year > y; la = '≤ ' + y; lb = '> ' + y; }
        else if (f === 'term') { const t = $('#st-t').value.toLowerCase(); inA = d => (d.title + ' ' + d.abstract + ' ' + d.keywords.join(' ')).toLowerCase().includes(t); inB = d => !inA(d); la = 'with “' + t + '”'; lb = 'without'; }
        else { const a = $('#st-a').value, b = $('#st-b').value; inA = d => catValue(d, f) === a; inB = d => b === '__rest' ? catValue(d, f) !== a : catValue(d, f) === b; la = a; lb = b === '__rest' ? 'All others' : b; }
        const terms = d => n === '1' ? d._tok : n === '2' ? NLP.ngrams(d._segs, 2) : [...d._tok, ...NLP.ngrams(d._segs, 2)];
        const DA = S.docs.filter(inA), DB = S.docs.filter(inB);
        if (!DA.length || !DB.length) return U.toast('Both groups need documents', 'error');
        const cA = A.count(DA.map(terms)), cB = A.count(DB.map(terms));
        const res = A.scaledF(cA, cB, minC);
        if (!res.length) return U.toast('No terms meet the minimum count', 'error');
        const rank = (arr, key) => { const s = [...arr].sort((x, y) => x[key] - y[key]); const m = new Map(); s.forEach((x, i) => m.set(x.term, i / Math.max(1, s.length - 1))); return m; };
        const rA = rank(res, 'a'), rB = rank(res, 'b');
        const topA = [...res].sort((x, y) => y.score - x.score).slice(0, 20), topB = [...res].sort((x, y) => x.score - y.score).slice(0, 20);
        const label = new Set([...topA.slice(0, 12), ...topB.slice(0, 12)].map(x => x.term));
        $('#st-out').innerHTML = `<div class="grid grid--4 kpis">${kpi('Group A', esc(la), fmt(DA.length) + ' documents', 'a')}${kpi('Group B', esc(lb), fmt(DB.length) + ' documents', 'c')}${kpi('Terms plotted', fmt(res.length), 'min count ' + minC, 'b')}${kpi('Method', 'Scaled F-score', 'Kessler (2017)', 'd')}</div>
          ${card('Characteristic terms', chart('st-plot', 640), '', 'x: frequency rank in A · y: frequency rank in B · colour: scaled F-score association. Click a point for keywords-in-context.')}
          <div class="grid grid--2">${card('Most characteristic of A: ' + esc(la), '<div id="st-ta"></div>')}${card('Most characteristic of B: ' + esc(lb), '<div id="st-tb"></div>')}</div><div id="st-kwic"></div>`;
        const jr = A2.rng(13), jit = () => (jr() - .5) * 0.025; /* seeded jitter: identical figure on every export */
        plot('st-plot', [{ type: 'scattergl', mode: 'markers', x: res.map(t => rA.get(t.term) + jit()), y: res.map(t => rB.get(t.term) + jit()), customdata: res.map(t => t.term), text: res.map(t => `<b>${esc(L(t.term))}</b><br>A: ${t.a} (${t.freqA.toFixed(1)} per 25k)<br>B: ${t.b} (${t.freqB.toFixed(1)} per 25k)<br>Score: ${t.score.toFixed(2)}`), hoverinfo: 'text', marker: { size: 7, color: res.map(t => t.score), colorscale: S.palette === 'mono' ? 'Greys' : 'RdBu', cmin: -1, cmax: 1, reversescale: true, colorbar: { title: 'A ← → B', tickvals: [-1, 0, 1], ticktext: ['B', '0', 'A'] }, opacity: .85 } },
          { type: 'scatter', mode: 'text', x: res.filter(t => label.has(t.term)).map(t => rA.get(t.term)), y: res.filter(t => label.has(t.term)).map(t => rB.get(t.term)), text: res.filter(t => label.has(t.term)).map(t => L(t.term)), textposition: 'top center', textfont: { size: 11 }, hoverinfo: 'skip', showlegend: false }],
          { xaxis: { title: 'Frequency rank in ' + la, range: [-0.03, 1.03], tickformat: '.0%' }, yaxis: { title: 'Frequency rank in ' + lb, range: [-0.03, 1.03], tickformat: '.0%' }, showlegend: false, margin: { t: 10 } });
        $('#st-plot').on('plotly_click', ev => { const t = ev.points[0].customdata; if (t) U.kwicInto($('#st-kwic'), L(t), 8, 30); });
        const cols = [{ key: 'term', label: 'Term', raw: t => L(t.term) }, { key: 'a', label: 'Count A', num: true }, { key: 'b', label: 'Count B', num: true }, { key: 'score', label: 'Score', num: true, raw: t => +t.score.toFixed(3) }];
        table('st-ta', cols, topA, { name: 'scattertext_group_a', pageSize: 10 }); table('st-tb', cols, topB, { name: 'scattertext_group_b', pageSize: 10 });
      };
      $('#st-run').addEventListener('click', run); run();
    }
  };

  /* ================================= SENTIMENT ================================= */
  const NEG = new Set(['not', 'no', 'never', 'none', 'nor', 'neither', 'without', "don't", "doesn't", "isn't", "wasn't", "aren't", "cannot", "can't", 'lack', 'lacks', 'hardly']);
  V.sentiment = {
    title: 'Sentiment analysis', group: 'Text mining', icon: '☺',
    async render(root) {
      if (needData(root)) return;
      if (!S.lex) S.lex = await (await fetch('data/afinn.json')).json();
      root.innerHTML = `<div class="controls"><label>Text<select id="se-f" class="input"><option value="both">Title + abstract</option><option value="abstract">Abstract</option><option value="title">Title</option></select></label><label>Group by<select id="se-g" class="input"><option value="docType">Document type</option><option value="source">Source (top 10)</option><option value="country">Country (top 10)</option></select></label><button class="btn btn--primary" id="se-run">Analyse</button></div><div id="se-out"></div>`;
      const run = () => {
        const f = $('#se-f').value; const g = $('#se-g').value;
        const res = S.docs.map(d => ({ d, ...A.sentiment(f === 'both' ? d.title + '. ' + d.abstract : d[f], S.lex, NEG) }));
        const comp = res.map(r => r.comparative * 100);
        const pos = res.filter(r => r.score > 0).length, neg = res.filter(r => r.score < 0).length;
        const wc = new Map(); res.forEach(r => r.hits.forEach(([w, v]) => { const o = wc.get(w) || { w, v, n: 0 }; o.n++; wc.set(w, o); }));
        const words = [...wc.values()].map(o => ({ ...o, impact: o.v * o.n }));
        const topP = words.filter(w => w.v > 0).sort((a, b) => b.impact - a.impact).slice(0, 15), topN = words.filter(w => w.v < 0).sort((a, b) => a.impact - b.impact).slice(0, 15);
        $('#se-out').innerHTML = `<div class="grid grid--4 kpis">${kpi('Positive documents', fmt(pos / res.length * 100, 1) + '%', fmt(pos) + ' docs', 'e')}${kpi('Negative documents', fmt(neg / res.length * 100, 1) + '%', fmt(neg) + ' docs', 'c')}${kpi('Neutral', fmt((res.length - pos - neg) / res.length * 100, 1) + '%', 'score = 0', 'b')}${kpi('Mean comparative score', fmt(A.median(comp), 2), 'median, ×100 per token', 'a')}</div>
          <div class="grid grid--2">${card('Distribution of document sentiment', chart('se-hist', 360), '', 'AFINN-165 lexicon (Nielsen, 2011) with negation handling.')}${card('Sentiment over time', chart('se-year', 360), '', 'Mean ± 95% CI of comparative score.')}</div>
          <div class="grid grid--2">${card('Words driving sentiment', chart('se-words', 460))}${card('Sentiment by group', chart('se-box', 460))}</div>
          ${card('Documents ranked by sentiment', '<div id="se-tbl"></div>', '', 'Note: lexicon methods capture evaluative wording, not stance; validate on a sample before reporting.')}`;
        plot('se-hist', [{ type: 'histogram', x: comp, nbinsx: 40, marker: { color: U.pal()[1] } }], { xaxis: { title: 'Comparative score (×100)' }, yaxis: { title: 'Documents' }, margin: { t: 10 } });
        const years = [...new Set(S.docs.map(d => d.year).filter(Boolean))].sort();
        const ym = years.map(y => { const v = res.filter(r => r.d.year === y).map(r => r.comparative * 100); const m = v.reduce((a, b) => a + b, 0) / v.length; const sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, v.length - 1)); return { y, m, ci: 1.96 * sd / Math.sqrt(v.length) }; });
        plot('se-year', [{ x: ym.map(o => o.y), y: ym.map(o => o.m + o.ci), mode: 'lines', line: { width: 0 }, showlegend: false, hoverinfo: 'skip' }, { x: ym.map(o => o.y), y: ym.map(o => o.m - o.ci), mode: 'lines', fill: 'tonexty', fillcolor: U.pal()[0] + '26', line: { width: 0 }, showlegend: false, hoverinfo: 'skip' }, { x: ym.map(o => o.y), y: ym.map(o => o.m), mode: 'lines+markers', name: 'Mean', line: { width: 3, color: U.pal()[0] } }], { yaxis: { title: 'Mean comparative score' }, showlegend: false, margin: { t: 10 } });
        const wl = [...topN.reverse(), ...topP.reverse()];
        plot('se-words', [{ type: 'bar', orientation: 'h', y: wl.map(w => w.w), x: wl.map(w => w.impact), marker: { color: wl.map(w => w.v > 0 ? U.pal()[4] : U.pal()[2]) }, hovertemplate: '%{y}: %{x} (valence × count)<extra></extra>' }], { xaxis: { title: 'Contribution (valence × frequency)' }, margin: { l: 10, t: 10 } });
        const gv = r => g === 'docType' ? (r.d.docType || 'Unspecified') : g === 'source' ? r.d.source : (r.d.countries[0] || 'Unknown');
        const topG = A.top(A.count(res.map(r => [gv(r)]).filter(x => x[0])), 10).map(x => x[0]);
        plot('se-box', topG.map((gg, i) => ({ type: 'box', name: gg.length > 30 ? gg.slice(0, 28) + '…' : gg, y: res.filter(r => gv(r) === gg).map(r => r.comparative * 100), marker: { color: U.pal()[i % U.pal().length] }, boxmean: true })), { showlegend: false, yaxis: { title: 'Comparative score (×100)' }, margin: { t: 10, b: 110 } });
        table('se-tbl', [{ key: 'title', label: 'Title', raw: r => r.d.title, fmt: r => `<span class="clip">${esc(r.d.title)}</span>` }, { key: 'year', label: 'Year', num: true, raw: r => r.d.year }, { key: 'score', label: 'Score', num: true }, { key: 'comparative', label: 'Comparative', num: true, raw: r => +(r.comparative * 100).toFixed(2) }, { key: 'pos', label: '+ words', num: true }, { key: 'neg', label: '− words', num: true }], res, { name: 'sentiment_documents', sort: 'comparative' });
      };
      $('#se-run').addEventListener('click', run); run();
    }
  };

  /* ==================================== KWIC ==================================== */
  U.kwicInto = (el, term, win, limit) => {
    const re = new RegExp('\\b' + term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+') + '\\w*', 'gi');
    const rows = []; const coll = new Map(); const stop = NLP.makeStopSet({ academicStop: true });
    for (const d of S.docs) {
      const text = (d.title + '. ' + d.abstract).replace(/\s+/g, ' '); let m; re.lastIndex = 0;
      while ((m = re.exec(text)) && rows.length < (limit || 5000)) {
        const left = text.slice(0, m.index).split(' ').slice(-win - 1).join(' '), right = text.slice(m.index + m[0].length).split(' ').slice(0, win + 1).join(' ');
        rows.push({ left, kw: m[0], right, title: d.title, year: d.year });
        (left + ' ' + right).toLowerCase().match(/[a-z][a-z\-]{2,}/g)?.forEach(w => { if (!stop.has(w) && !term.toLowerCase().includes(w)) coll.set(w, (coll.get(w) || 0) + 1); });
      }
    }
    el.innerHTML = card(`Keyword in context: “${esc(term)}” (${fmt(rows.length)} hits)`, '<div id="kw-tbl-' + el.id + '"></div>' + chart('kw-coll-' + el.id, 320), '', 'Collocates are counted within the context window.');
    table('kw-tbl-' + el.id, [{ key: 'left', label: 'Left context', fmt: r => `<span class="kwic-l">${esc(r.left)}</span>` }, { key: 'kw', label: 'Node', fmt: r => `<mark>${esc(r.kw)}</mark>` }, { key: 'right', label: 'Right context', fmt: r => `<span class="kwic-r">${esc(r.right)}</span>` }, { key: 'year', label: 'Year', num: true }], rows, { name: 'kwic_' + term.replace(/\W+/g, '_'), pageSize: 10 });
    const tc = A.top(coll, 20).reverse();
    plot('kw-coll-' + el.id, [{ type: 'bar', orientation: 'h', y: tc.map(x => x[0]), x: tc.map(x => x[1]), marker: { color: U.pal()[5] } }], { margin: { l: 10, t: 10 }, xaxis: { title: 'Co-occurrences in window' } });
  };
  V.kwic = {
    title: 'KWIC concordance', group: 'Text mining', icon: '❝',
    render(root) {
      if (needData(root)) return;
      const first = A.top(A.count(S.docs.map(d => d._tok)), 1)[0];
      root.innerHTML = `<div class="controls"><label>Search term or phrase<input id="kw-q" class="input" value="${esc(first ? L(first[0]) : '')}"></label><label>Window (words)<input id="kw-w" class="input" type="number" min="2" max="30" value="8"></label><button class="btn btn--primary" id="kw-run">Search</button></div><div id="kw-out"></div>`;
      const run = () => U.kwicInto($('#kw-out'), $('#kw-q').value.trim() || 'the', +$('#kw-w').value || 8, 20000);
      $('#kw-run').addEventListener('click', run); $('#kw-q').addEventListener('keydown', e => { if (e.key === 'Enter') run(); }); run();
    }
  };

  /* ============================= CO-OCCURRENCE NETWORK ============================= */
  const netExports = (prefix, net, extra) => `<div class="row"><button class="btn btn--sm btn--primary" data-x="pub">⤓ Publication figure (TIFF/PDF/EPS/SVG)</button><button class="btn btn--sm" data-x="png">PNG (screen)</button><button class="btn btn--sm" data-x="vos">VOSviewer map + network</button><button class="btn btn--sm" data-x="gexf">GEXF (Gephi)</button><button class="btn btn--sm" data-x="csv">Nodes & edges CSV</button>${extra || ''}</div>`;
  function wireNetExports(rootEl, prefix, getNet, getVis) {
    rootEl.addEventListener('click', e => {
      const b = e.target.closest('button[data-x]'); if (!b) return; const net = getNet(); if (!net) return; const x = b.dataset.x;
      const ids = new Map(net.nodes.map((n, i) => [n.id, i + 1]));
      if (x === 'pub') { const vis = getVis(); if (vis) PUB.open(PUB.fromVis(vis, prefix)); return; }
      if (x === 'png') { const vis = getVis(); const c = vis && vis.canvas.frame.canvas; if (c) { const off = document.createElement('canvas'); off.width = c.width; off.height = c.height; const ctx = off.getContext('2d'); ctx.fillStyle = S.theme === 'dark' ? '#111827' : '#fff'; ctx.fillRect(0, 0, off.width, off.height); ctx.drawImage(c, 0, 0); off.toBlob(bl => U.download(prefix + '.png', bl)); } }
      if (x === 'vos') {
        U.download(prefix + '_vos_map.txt', 'id\tlabel\tcluster\tweight<Occurrences>\tweight<Links>\tweight<Total link strength>\n' + net.nodes.map(n => [ids.get(n.id), L(n.id), n.cluster + 1, n.freq, n.degree, n.strength].join('\t')).join('\n'));
        setTimeout(() => U.download(prefix + '_vos_network.txt', net.edges.map(e => [ids.get(e.a), ids.get(e.b), e.w].join('\t')).join('\n')), 400);
      }
      if (x === 'gexf') {
        const xmlEsc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
        const g = `<?xml version="1.0" encoding="UTF-8"?>\n<gexf xmlns="http://gexf.net/1.3" version="1.3"><graph defaultedgetype="undirected"><attributes class="node"><attribute id="0" title="frequency" type="integer"/><attribute id="1" title="cluster" type="integer"/></attributes><nodes>${net.nodes.map(n => `<node id="${ids.get(n.id)}" label="${xmlEsc(L(n.id))}"><attvalues><attvalue for="0" value="${n.freq}"/><attvalue for="1" value="${n.cluster + 1}"/></attvalues></node>`).join('')}</nodes><edges>${net.edges.map((e, i) => `<edge id="${i}" source="${ids.get(e.a)}" target="${ids.get(e.b)}" weight="${e.w}"/>`).join('')}</edges></graph></gexf>`;
        U.download(prefix + '.gexf', g, 'application/xml');
      }
      if (x === 'csv') {
        U.download(prefix + '_nodes.csv', U.toCSV(net.nodes, [{ key: 'id', label: 'Label', raw: n => L(n.id) }, { key: 'freq', label: 'Occurrences' }, { key: 'cluster', label: 'Cluster', raw: n => n.cluster + 1 }, { key: 'degree', label: 'Degree' }, { key: 'strength', label: 'Total link strength' }, { key: 'pagerank', label: 'PageRank' }]), 'text/csv');
        setTimeout(() => U.download(prefix + '_edges.csv', U.toCSV(net.edges, [{ key: 'a', label: 'Source', raw: e => L(e.a) }, { key: 'b', label: 'Target', raw: e => L(e.b) }, { key: 'w', label: 'Weight' }, { key: 'assoc', label: 'Association strength' }, { key: 'jaccard', label: 'Jaccard' }, { key: 'cosine', label: 'Salton cosine' }]), 'text/csv'), 400);
      }
    });
  }
  const visOpts = (directed) => ({
    nodes: { shape: 'dot', scaling: { min: 8, max: 46, label: { enabled: true, min: 11, max: 30 } }, font: { face: 'Inter', color: S.theme === 'dark' ? '#F9FAFB' : '#111827', strokeWidth: 3, strokeColor: S.theme === 'dark' ? '#111827' : '#ffffff' }, borderWidth: 1.5 },
    edges: { smooth: { type: 'continuous' }, color: { inherit: 'from', opacity: .35 }, scaling: { min: .5, max: 8 }, arrows: directed ? { to: { enabled: true, scaleFactor: .6 } } : { to: { enabled: false } } },
    physics: { solver: 'forceAtlas2Based', forceAtlas2Based: { gravitationalConstant: -60, springLength: 90, avoidOverlap: .4 }, stabilization: { iterations: 260, fit: true } },
    interaction: { hover: true, tooltipDelay: 120, navigationButtons: true, keyboard: true, multiselect: true }
  });
  U.drawVis = (el, nodes, edges, directed) => {
    const net = new vis.Network(el, { nodes: new vis.DataSet(nodes), edges: new vis.DataSet(edges) }, visOpts(directed));
    net.once('stabilizationIterationsDone', () => net.setOptions({ physics: false }));
    return net;
  };
  V.network = {
    title: 'Co-occurrence network', group: 'Networks & maps', icon: '⚯',
    render(root) {
      if (needData(root)) return;
      root.innerHTML = `<div class="controls">
        <label>Unit<select id="nw-f" class="input">${U.fieldOptions(['keywords', 'indexKeywords', 'allKeywords', 'terms', 'bigrams', 'authors', 'countries', 'affiliations'], U.bestKwField())}</select></label>
        <label>Max nodes<input id="nw-n" class="input" type="number" min="10" max="600" value="80"></label><label>Min occurrences<input id="nw-mf" class="input" type="number" min="1" value="3"></label><label>Min link weight<input id="nw-me" class="input" type="number" min="1" value="2"></label>
        <label>Clustering weight<select id="nw-norm" class="input"><option value="assoc">Association strength</option><option value="w">Raw co-occurrence</option><option value="equiv">Equivalence index</option><option value="jaccard">Jaccard</option><option value="cosine">Salton cosine</option></select></label>
        <label>Resolution<input id="nw-res" class="input" type="number" step="0.1" min="0.1" max="5" value="1"></label>
        <button class="btn btn--primary" id="nw-run">Build network</button></div><div id="nw-out"></div>`;
      let net = null, visNet = null;
      const run = () => {
        const f = $('#nw-f').value; const sets = S.docs.map(d => U.items(d, f));
        net = A.cooccurrence(sets, { maxNodes: +$('#nw-n').value || 80, minFreq: +$('#nw-mf').value || 1, minEdge: +$('#nw-me').value || 1, norm: $('#nw-norm').value, resolution: +$('#nw-res').value || 1 });
        if (!net.nodes.length) return U.toast('No nodes meet the thresholds', 'error');
        S.lastNet = { net, field: f };
        const pal = U.pal(); const nc = new Set(net.nodes.map(n => n.cluster)).size;
        $('#nw-out').innerHTML = `<div class="grid grid--4 kpis">${kpi('Nodes', fmt(net.nodes.length), U.FIELD_LABELS[f], 'a')}${kpi('Links', fmt(net.edges.length), 'total strength ' + fmt(net.edges.reduce((s, e) => s + e.w, 0)), 'b')}${kpi('Clusters', fmt(nc), 'Louvain modularity', 'c')}${kpi('Density', fmt(2 * net.edges.length / Math.max(1, net.nodes.length * (net.nodes.length - 1)), 3), 'links / possible links', 'd')}</div>
          ${card('Network map', '<div class="netbox" id="nw-vis"></div>' + netExports('cooccurrence'), '', 'Node size = occurrences, colour = cluster, link width = co-occurrence. Drag, zoom, click to highlight neighbours.')}
          <div class="grid grid--2">${card('Clusters', '<div id="nw-cl"></div>')}${card('Node metrics', '<div id="nw-tbl"></div>')}</div>`;
        const maxW = Math.max(...net.edges.map(e => e.w), 1);
        visNet = U.drawVis($('#nw-vis'), net.nodes.map(n => ({ id: n.id, label: L(n.id), value: n.freq, title: `${L(n.id)}\nOccurrences: ${n.freq}\nCluster: ${n.cluster + 1}\nLinks: ${n.degree}`, color: { background: pal[n.cluster % pal.length], border: pal[n.cluster % pal.length], highlight: { background: pal[n.cluster % pal.length], border: '#111' } } })), net.edges.map(e => ({ from: e.a, to: e.b, value: e.w, title: `${L(e.a)} – ${L(e.b)}: ${e.w}`, hidden: false, physics: e.w >= maxW * 0.02 })));
        const cl = [...new Set(net.nodes.map(n => n.cluster))].sort((a, b) => a - b).map(c => { const m = net.nodes.filter(n => n.cluster === c).sort((a, b) => b.freq - a.freq); return { c: c + 1, n: m.length, occ: m.reduce((s, x) => s + x.freq, 0), items: m.slice(0, 12).map(x => L(x.id)).join(', ') }; });
        table('nw-cl', [{ key: 'c', label: 'Cluster', num: true, fmt: r => `<span class="dot" style="background:${pal[(r.c - 1) % pal.length]}"></span>${r.c}` }, { key: 'n', label: 'Items', num: true }, { key: 'occ', label: 'Occurrences', num: true }, { key: 'items', label: 'Leading items' }], cl, { name: 'network_clusters', sort: 'occ', pageSize: 10 });
        table('nw-tbl', [{ key: 'id', label: 'Item', raw: n => L(n.id) }, { key: 'freq', label: 'Occ.', num: true }, { key: 'degree', label: 'Links', num: true }, { key: 'strength', label: 'Link strength', num: true }, { key: 'pagerank', label: 'PageRank', num: true, raw: n => +n.pagerank.toFixed(4) }, { key: 'cluster', label: 'Cluster', num: true, raw: n => n.cluster + 1 }], net.nodes, { name: 'network_nodes', sort: 'freq', pageSize: 10 });
      };
      wireNetExports(root, 'cooccurrence_network', () => net, () => visNet);
      $('#nw-run').addEventListener('click', run); run();
    }
  };

  /* ===================== BIDIRECTED NETWORK (ASSOCIATION RULES) ===================== */
  V.rules = {
    title: 'Bidirected network (rules)', group: 'Networks & maps', icon: '⇄',
    render(root) {
      if (needData(root)) return;
      root.innerHTML = `<div class="controls"><label>Items<select id="ar-f" class="input">${U.fieldOptions(['keywords', 'indexKeywords', 'allKeywords', 'terms', 'authors', 'countries'], U.bestKwField())}</select></label>
        <label>Min support<input id="ar-s" class="input" type="number" step="0.001" min="0.001" max="1" value="0.01"></label><label>Min confidence<input id="ar-c" class="input" type="number" step="0.05" min="0" max="1" value="0.2"></label><label>Max itemset length<input id="ar-l" class="input" type="number" min="2" max="4" value="3"></label><label>Rules in graph<input id="ar-g" class="input" type="number" min="5" max="400" value="80"></label>
        <button class="btn btn--primary" id="ar-run">Mine rules</button></div><div id="ar-out"></div>`;
      let visNet = null, net = null;
      const run = () => {
        const f = $('#ar-f').value; const sets = S.docs.map(d => U.items(d, f));
        const t0 = performance.now();
        const rules = A.apriori(sets, { minSupport: +$('#ar-s').value || 0.01, minConfidence: +$('#ar-c').value || 0, maxLen: Math.min(4, +$('#ar-l').value || 2) });
        const ms = performance.now() - t0;
        if (!rules.length) { $('#ar-out').innerHTML = '<div class="hint">No rules found. Lower the support or confidence thresholds.</div>'; return; }
        const pairRules = rules.filter(r => !r.antecedent.includes(' + ')).slice(0, +$('#ar-g').value || 80);
        const nodeSet = new Map(); pairRules.forEach(r => { [r.antecedent, r.consequent].forEach(x => nodeSet.set(x, (nodeSet.get(x) || 0) + r.count)); });
        const bidir = pairRules.filter(r => pairRules.some(q => q.antecedent === r.consequent && q.consequent === r.antecedent)).length / 2;
        $('#ar-out').innerHTML = `<div class="grid grid--4 kpis">${kpi('Rules', fmt(rules.length), 'mined in ' + fmt(ms) + ' ms', 'a')}${kpi('Max lift', fmt(rules[0].lift, 2), esc(L(rules[0].antecedent)) + ' → ' + esc(L(rules[0].consequent)), 'b')}${kpi('Bidirected pairs', fmt(bidir), 'A→B and B→A both hold', 'c')}${kpi('Transactions', fmt(sets.filter(s => s.length).length), 'documents with items', 'd')}</div>
          ${card('Bidirected rule network', '<div class="netbox" id="ar-vis"></div>' + netExports('rules'), '', 'Arrows point from antecedent to consequent; width = lift, colour intensity = confidence.')}
          ${card('Association rules', '<div id="ar-tbl"></div>', '', 'Support = share of documents containing all items; confidence = P(consequent | antecedent); lift > 1 = positive association.')}`;
        const pal = U.pal(); const maxLift = Math.max(...pairRules.map(r => r.lift));
        visNet = U.drawVis($('#ar-vis'), [...nodeSet.entries()].map(([id, v], i) => ({ id, label: L(id), value: v, color: { background: pal[i % pal.length], border: pal[i % pal.length] } })), pairRules.map(r => ({ from: r.antecedent, to: r.consequent, value: r.lift, title: `${L(r.antecedent)} → ${L(r.consequent)}\nsupport ${r.support.toFixed(3)} · confidence ${r.confidence.toFixed(2)} · lift ${r.lift.toFixed(2)}`, color: { color: U.pal()[0], opacity: .25 + .7 * r.confidence } })), true);
        net = { nodes: [...nodeSet.entries()].map(([id, v]) => ({ id, freq: v, cluster: 0, degree: pairRules.filter(r => r.antecedent === id || r.consequent === id).length, strength: v, pagerank: 0 })), edges: pairRules.map(r => ({ a: r.antecedent, b: r.consequent, w: +r.lift.toFixed(3), assoc: r.confidence, jaccard: r.support, cosine: r.lift })) };
        table('ar-tbl', [{ key: 'antecedent', label: 'Antecedent', raw: r => r.antecedent.split(' + ').map(L).join(' + ') }, { key: 'consequent', label: 'Consequent', raw: r => L(r.consequent) }, { key: 'support', label: 'Support', num: true, raw: r => +r.support.toFixed(4) }, { key: 'confidence', label: 'Confidence', num: true, raw: r => +r.confidence.toFixed(3) }, { key: 'lift', label: 'Lift', num: true, raw: r => +r.lift.toFixed(3) }, { key: 'conviction', label: 'Conviction', num: true, raw: r => isFinite(r.conviction) ? +r.conviction.toFixed(3) : 999 }, { key: 'count', label: 'Docs', num: true }], rules.slice(0, 20000), { name: 'association_rules', sort: 'lift' });
      };
      wireNetExports(root, 'bidirected_network', () => net, () => visNet);
      $('#ar-run').addEventListener('click', run); run();
    }
  };

  /* ================================== THEMATIC MAP ================================== */
  V.thematic = {
    title: 'Thematic map', group: 'Networks & maps', icon: '⊞',
    render(root) {
      if (needData(root)) return;
      root.innerHTML = `<div class="controls"><label>Unit<select id="th-f" class="input">${U.fieldOptions(['keywords', 'indexKeywords', 'allKeywords', 'terms', 'bigrams'], U.bestKwField())}</select></label><label>Terms<input id="th-n" class="input" type="number" min="20" max="1000" value="250"></label><label>Min occurrences<input id="th-m" class="input" type="number" min="1" value="3"></label><label>Resolution<input id="th-r" class="input" type="number" step="0.1" value="1"></label><label>Split year (optional)<input id="th-y" class="input" type="number" placeholder="e.g. 2018"></label><button class="btn btn--primary" id="th-run">Map themes</button></div><div id="th-out"></div>`;
      const one = (docs, id, title) => {
        const f = $('#th-f').value; const net = A.cooccurrence(docs.map(d => U.items(d, f)), { maxNodes: +$('#th-n').value || 250, minFreq: +$('#th-m').value || 2, minEdge: 1, norm: 'assoc', resolution: +$('#th-r').value || 1 });
        const th = A.thematic(net).filter(t => t.members.length >= 2);
        if (!th.length) { $('#' + id).innerHTML = '<p class="muted">Not enough co-occurrence structure.</p>'; return th; }
        const mx = A.median(th.map(t => t.centrality)), my = A.median(th.map(t => t.density)); const pal = U.pal();
        plot(id, [{ type: 'scatter', mode: 'markers+text', x: th.map(t => t.centrality), y: th.map(t => t.density), text: th.map(t => t.members.slice(0, 2).map(L).join('<br>')), textposition: 'middle center', textfont: { size: 10, color: S.theme === 'dark' ? '#fff' : '#111' }, hovertext: th.map(t => `<b>${t.members.slice(0, 8).map(L).join(', ')}</b><br>Centrality ${t.centrality.toFixed(2)} · Density ${t.density.toFixed(2)}<br>Occurrences ${t.size}`), hoverinfo: 'text', marker: { size: th.map(t => 20 + Math.sqrt(t.size) * 3.2), color: th.map((t, i) => pal[i % pal.length]), opacity: .55, line: { width: 1.5, color: th.map((t, i) => pal[i % pal.length]) } } }],
          { title: { text: title, font: { size: 13 } }, xaxis: { title: 'Relevance degree (Callon centrality)' }, yaxis: { title: 'Development degree (Callon density)' }, shapes: [{ type: 'line', x0: mx, x1: mx, yref: 'paper', y0: 0, y1: 1, line: { dash: 'dot', color: '#9CA3AF' } }, { type: 'line', y0: my, y1: my, xref: 'paper', x0: 0, x1: 1, line: { dash: 'dot', color: '#9CA3AF' } }],
            annotations: [['Niche themes', 0.02, 0.98, 'left'], ['Motor themes', 0.98, 0.98, 'right'], ['Emerging or declining', 0.02, 0.02, 'left'], ['Basic themes', 0.98, 0.02, 'right']].map(([t, x, y, a]) => ({ text: '<i>' + t + '</i>', xref: 'paper', yref: 'paper', x, y, xanchor: a, yanchor: y > .5 ? 'top' : 'bottom', showarrow: false, font: { color: '#9CA3AF', size: 12 } })), showlegend: false, margin: { t: 40 } });
        return th.map(t => ({ ...t, quadrant: t.centrality >= mx ? (t.density >= my ? 'Motor' : 'Basic') : (t.density >= my ? 'Niche' : 'Emerging / declining') }));
      };
      const run = () => {
        const y = +$('#th-y').value;
        if (y) {
          $('#th-out').innerHTML = `<div class="grid grid--2">${card('Period ≤ ' + y, chart('th-a', 560))}${card('Period > ' + y, chart('th-b', 560))}</div><div id="th-tbl"></div>`;
          const a = one(S.docs.filter(d => d.year && d.year <= y), 'th-a', 'Up to ' + y); const b = one(S.docs.filter(d => d.year && d.year > y), 'th-b', 'After ' + y);
          table('th-tbl', thCols, [...a.map(t => ({ ...t, period: '≤ ' + y })), ...b.map(t => ({ ...t, period: '> ' + y }))], { name: 'thematic_map_periods' });
        } else {
          $('#th-out').innerHTML = `<div class="grid grid--2-1">${card('Strategic diagram', chart('th-a', 600), '', 'Clusters from Louvain on association strength; centrality and density from the equivalence index (Callon et al., 1991).')}${card('Themes', '<div id="th-tbl"></div>')}</div>`;
          table('th-tbl', thCols.filter(c => c.key !== 'period'), one(S.docs, 'th-a', ''), { name: 'thematic_map', sort: 'size', pageSize: 10 });
        }
      };
      const thCols = [{ key: 'period', label: 'Period' }, { key: 'label', label: 'Theme', raw: t => t.members.slice(0, 5).map(L).join(', ') }, { key: 'quadrant', label: 'Quadrant' }, { key: 'size', label: 'Occ.', num: true }, { key: 'centrality', label: 'Centrality', num: true, raw: t => +t.centrality.toFixed(3) }, { key: 'density', label: 'Density', num: true, raw: t => +t.density.toFixed(3) }];
      $('#th-run').addEventListener('click', run); run();
    }
  };

  /* ================================= THREE-FIELD PLOT ================================= */
  V.sankey = {
    title: 'Three-field plot', group: 'Networks & maps', icon: '≋',
    render(root) {
      if (needData(root)) return;
      const opts = ['authors', 'keywords', 'indexKeywords', 'source', 'countries', 'year', 'docType', 'affiliations', 'unigrams'];
      root.innerHTML = `<div class="controls"><label>Left<select id="sk-a" class="input">${U.fieldOptions(opts, 'countries')}</select></label><label>Middle<select id="sk-b" class="input">${U.fieldOptions(opts, U.bestKwField() === 'terms' ? 'unigrams' : U.bestKwField())}</select></label><label>Right<select id="sk-c" class="input">${U.fieldOptions(opts, 'source')}</select></label><label>Items per field<input id="sk-n" class="input" type="number" min="3" max="40" value="12"></label><button class="btn btn--primary" id="sk-run">Draw</button></div>${card('Three-field plot (Sankey)', chart('sk-plot', 680), '', 'Flows show how many documents connect items across the three fields.')}`;
      const run = () => {
        const f = [$('#sk-a').value, $('#sk-b').value, $('#sk-c').value], n = +$('#sk-n').value || 12;
        const tops = f.map(ff => new Set(A.top(A.count(S.docs.map(d => U.items(d, ff))), n).map(x => x[0])));
        const nodes = []; const idx = new Map();
        f.forEach((ff, i) => tops[i].forEach(x => { idx.set(i + '|' + x, nodes.length); nodes.push({ label: ff === 'source' && x.length > 40 ? x.slice(0, 38) + '…' : L(x), col: i }); }));
        const links = new Map();
        S.docs.forEach(d => { const it = f.map((ff, i) => U.items(d, ff).filter(x => tops[i].has(x))); for (let i = 0; i < 2; i++) it[i].forEach(a => it[i + 1].forEach(b => { const k = idx.get(i + '|' + a) + ',' + idx.get((i + 1) + '|' + b); links.set(k, (links.get(k) || 0) + 1); })); });
        const pal = U.pal(); const L2 = [...links.entries()];
        plot('sk-plot', [{ type: 'sankey', arrangement: 'snap', node: { label: nodes.map(x => x.label), color: nodes.map((x, i) => pal[i % pal.length]), pad: 12, thickness: 16, line: { width: 0 } }, link: { source: L2.map(x => +x[0].split(',')[0]), target: L2.map(x => +x[0].split(',')[1]), value: L2.map(x => x[1]), color: L2.map(x => pal[+x[0].split(',')[0] % pal.length] + '55') } }], { margin: { l: 10, r: 10, t: 30, b: 10 }, annotations: f.map((ff, i) => ({ text: '<b>' + U.FIELD_LABELS[ff] + '</b>', x: i / 2, xanchor: ['left', 'center', 'right'][i], y: 1.05, xref: 'paper', yref: 'paper', showarrow: false })) });
      };
      $('#sk-run').addEventListener('click', run); run();
    }
  };

  /* ================================= BURST DETECTION ================================= */
  V.burst = {
    title: 'Burst detection', group: 'Trends & evolution', icon: '⚡',
    render(root) {
      if (needData(root)) return;
      root.innerHTML = `<div class="controls"><label>Unit<select id="bd-f" class="input">${U.fieldOptions(['keywords', 'indexKeywords', 'allKeywords', 'unigrams', 'bigrams', 'authors', 'source', 'countries'], U.bestKwField() === 'terms' ? 'unigrams' : U.bestKwField())}</select></label><label>Candidate terms<input id="bd-n" class="input" type="number" min="10" max="2000" value="300"></label><label>s (burst intensity)<input id="bd-s" class="input" type="number" step="0.1" min="1.1" value="2"></label><label>γ (state cost)<input id="bd-g" class="input" type="number" step="0.1" min="0" value="1"></label><label>Show top<input id="bd-k" class="input" type="number" min="5" max="100" value="25"></label><label>Exclude (comma-separated)<input id="bd-x" class="input" placeholder="e.g. library, study"></label><button class="btn btn--primary" id="bd-run">Detect bursts</button></div><div id="bd-out"></div>`;
      const run = () => {
        const f = $('#bd-f').value; const ex = new Set($('#bd-x').value.split(',').map(x => x.trim().toLowerCase()).filter(Boolean));
        const D = S.docs.filter(d => d.year); if (!D.length) return U.toast('Burst detection needs publication years', 'error');
        const y0 = Math.min(...D.map(d => d.year)), y1 = Math.max(...D.map(d => d.year)); const years = []; for (let y = y0; y <= y1; y++) years.push(y);
        if (years.length < 3) return U.toast('At least three years are required', 'error');
        const docsPerYear = years.map(y => D.filter(d => d.year === y).length);
        const cand = A.top(A.count(D.map(d => U.items(d, f).filter(x => !ex.has(L(x).toLowerCase())))), +$('#bd-n').value || 300).map(x => x[0]);
        const cy = new Map(cand.map(t => [t, new Array(years.length).fill(0)]));
        D.forEach(d => U.items(d, f).forEach(t => { const a = cy.get(t); if (a) a[d.year - y0]++; }));
        const s = +$('#bd-s').value || 2, g = +$('#bd-g').value || 1;
        const out = [];
        cy.forEach((r, t) => { const res = A.kleinberg(r, docsPerYear.map(x => Math.max(x, 1)), s, g); res.bursts.forEach(b => { if (b.weight > 0) out.push({ term: t, start: years[b.start], end: years[b.end], weight: b.weight, total: r.reduce((a, c) => a + c, 0), series: r }); }); });
        out.sort((a, b) => b.weight - a.weight); const top = out.slice(0, +$('#bd-k').value || 25);
        $('#bd-out').innerHTML = `<div class="grid grid--4 kpis">${kpi('Bursts detected', fmt(out.length), 'across ' + fmt(cy.size) + ' candidate terms', 'a')}${kpi('Strongest burst', esc(top[0] ? L(top[0].term) : '–'), top[0] ? top[0].start + '–' + top[0].end : '', 'b')}${kpi('Time span', y0 + '–' + y1, years.length + ' periods', 'c')}${kpi('Model', 'Kleinberg (2002)', 'two-state, s = ' + s + ', γ = ' + g, 'd')}</div>
          ${card('Burst timeline', chart('bd-gantt', Math.max(360, top.length * 24 + 80)), '', 'Bars mark burst periods; colour encodes burst strength.')}
          <div class="grid grid--2">${card('Yearly occurrences of bursting terms', chart('bd-heat', Math.max(360, top.length * 20 + 80)))}${card('Trajectories', chart('bd-line', 420))}</div>${card('Burst table', '<div id="bd-tbl"></div>')}`;
        if (!top.length) return;
        const mxw = Math.max(...top.map(t => t.weight));
        plot('bd-gantt', [{ type: 'bar', orientation: 'h', base: top.map(t => t.start - 0.4), x: top.map(t => t.end - t.start + 0.8), y: top.map(t => L(t.term) + ' '), marker: { color: top.map(t => t.weight), colorscale: U.seq(), cmin: 0, cmax: mxw, showscale: true, colorbar: { title: 'Strength' } }, hovertemplate: '%{y}<br>%{base:.0f}–%{customdata}<extra></extra>', customdata: top.map(t => t.end) }], { yaxis: { autorange: 'reversed', type: 'category' }, xaxis: { range: [y0 - .5, y1 + .5], dtick: years.length > 20 ? 2 : 1, title: 'Year' }, margin: { l: 10, t: 10 }, bargap: .3 });
        plot('bd-heat', [{ type: 'heatmap', z: top.map(t => t.series), x: years, y: top.map(t => L(t.term) + ' '), colorscale: U.seq(), hovertemplate: '%{y} %{x}: %{z}<extra></extra>' }], { yaxis: { autorange: 'reversed', type: 'category' }, margin: { l: 10, t: 10 } });
        plot('bd-line', top.slice(0, 8).map(t => ({ x: years, y: t.series, name: L(t.term), mode: 'lines+markers', line: { shape: 'spline', width: 2.5 } })), { yaxis: { title: 'Occurrences' }, margin: { t: 10 } });
        table('bd-tbl', [{ key: 'term', label: 'Term', raw: t => L(t.term) }, { key: 'start', label: 'Begin', num: true }, { key: 'end', label: 'End', num: true }, { key: 'weight', label: 'Strength', num: true, raw: t => +t.weight.toFixed(2) }, { key: 'total', label: 'Total occ.', num: true }], out, { name: 'burst_detection', sort: 'weight' });
      };
      $('#bd-run').addEventListener('click', run); run();
    }
  };

  /* ================================== TREND TOPICS ================================== */
  V.trends = {
    title: 'Trend topics', group: 'Trends & evolution', icon: '↗',
    render(root) {
      if (needData(root)) return;
      root.innerHTML = `<div class="controls"><label>Unit<select id="tt-f" class="input">${U.fieldOptions(['keywords', 'indexKeywords', 'allKeywords', 'unigrams', 'bigrams'], U.bestKwField() === 'terms' ? 'bigrams' : U.bestKwField())}</select></label><label>Min frequency<input id="tt-m" class="input" type="number" min="1" value="5"></label><label>Terms per year<input id="tt-k" class="input" type="number" min="1" max="10" value="3"></label><button class="btn btn--primary" id="tt-run">Show trends</button></div><div class="grid grid--2-1">${card('Trend topics', chart('tt-plot', 680), '', 'Line = inter-quartile range of publication years; bubble = median year, size = frequency.')}${card('Term timing', '<div id="tt-tbl"></div>')}</div>`;
      const run = () => {
        const f = $('#tt-f').value, minF = +$('#tt-m').value || 5, k = +$('#tt-k').value || 3;
        const yrs = new Map(); S.docs.forEach(d => { if (!d.year) return; U.items(d, f).forEach(t => { if (!yrs.has(t)) yrs.set(t, []); yrs.get(t).push(d.year); }); });
        const rows = [...yrs.entries()].filter(([, y]) => y.length >= minF).map(([t, y]) => ({ term: t, n: y.length, q1: Math.round(A.quantile(y, .25)), med: Math.round(A.median(y)), q3: Math.round(A.quantile(y, .75)) }));
        const by = new Map(); rows.forEach(r => { if (!by.has(r.med)) by.set(r.med, []); by.get(r.med).push(r); });
        const sel = [...by.entries()].sort((a, b) => a[0] - b[0]).flatMap(([, r]) => r.sort((a, b) => b.n - a.n).slice(0, k));
        const pal = U.pal(); const mx = Math.max(1, ...sel.map(s => s.n));
        plot('tt-plot', [...sel.map(s => ({ x: [s.q1, s.q3], y: [L(s.term), L(s.term)], mode: 'lines', line: { color: pal[0], width: 3 }, opacity: .4, hoverinfo: 'skip', showlegend: false })), { x: sel.map(s => s.med), y: sel.map(s => L(s.term)), mode: 'markers', marker: { size: sel.map(s => 8 + 26 * Math.sqrt(s.n / mx)), color: sel.map(s => s.med), colorscale: U.seq(), line: { color: '#fff', width: 1 } }, text: sel.map(s => `${L(s.term)}<br>Q1 ${s.q1} · median ${s.med} · Q3 ${s.q3}<br>Frequency ${s.n}`), hoverinfo: 'text', showlegend: false }], { yaxis: { type: 'category', automargin: true, categoryorder: 'array', categoryarray: sel.map(s => L(s.term)) }, xaxis: { title: 'Year', dtick: 1 }, margin: { l: 10, t: 10 } });
        table('tt-tbl', [{ key: 'term', label: 'Term', raw: r => L(r.term) }, { key: 'n', label: 'Freq', num: true }, { key: 'q1', label: 'Q1', num: true }, { key: 'med', label: 'Median', num: true }, { key: 'q3', label: 'Q3', num: true }], rows, { name: 'trend_topics', sort: 'med', pageSize: 14 });
      };
      $('#tt-run').addEventListener('click', run); run();
    }
  };

  /* ================================ SUNBURST / TREEMAP ================================ */
  V.sunburst = {
    title: 'Sunburst & treemap', group: 'Trends & evolution', icon: '◔',
    render(root) {
      if (needData(root)) return;
      const lv = [['year', 'Year'], ['decade', 'Decade'], ['docType', 'Document type'], ['source', 'Source'], ['country', 'Country (first)'], ['keyword', 'Top keyword'], ['oa', 'Open access'], ['language', 'Language'], ['publisher', 'Publisher'], ['none', '—']];
      const sel = (id, v) => `<select id="${id}" class="input">${lv.map(([k, l]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
      root.innerHTML = `<div class="controls"><label>Level 1${sel('sb-1', 'decade')}</label><label>Level 2${sel('sb-2', 'docType')}</label><label>Level 3${sel('sb-3', 'country')}</label><label>Size by<select id="sb-v" class="input"><option value="n">Documents</option><option value="c">Citations</option></select></label><label>Chart<select id="sb-t" class="input"><option value="sunburst">Sunburst</option><option value="treemap">Treemap</option><option value="icicle">Icicle</option></select></label><label>Max per level<input id="sb-n" class="input" type="number" min="3" max="50" value="12"></label><button class="btn btn--primary" id="sb-run">Draw</button></div>${card('Hierarchical composition', chart('sb-plot', 720), '', 'Colour = mean citations per document. Click a segment to zoom.')}`;
      const val = (d, k) => { switch (k) { case 'year': return String(d.year || 'n.d.'); case 'decade': return d.year ? Math.floor(d.year / 10) * 10 + 's' : 'n.d.'; case 'docType': return d.docType || 'Unspecified'; case 'source': return d.source || 'Unknown'; case 'country': return d.countries[0] || 'Unknown'; case 'keyword': return L((d._kw[0] || d._ikw[0] || 'none')); case 'oa': return d.oa || 'Unknown'; case 'language': return d.language || 'Unknown'; case 'publisher': return d.publisher || 'Unknown'; default: return null; } };
      const run = () => {
        const ks = ['sb-1', 'sb-2', 'sb-3'].map(i => $('#' + i).value).filter(k => k !== 'none'); const cap = +$('#sb-n').value || 12; const byC = $('#sb-v').value === 'c';
        const allow = ks.map(k => new Set(A.top(A.count(S.docs.map(d => [val(d, k)])), cap).map(x => x[0])));
        const node = new Map();
        S.docs.forEach(d => { let path = ''; ks.forEach((k, i) => { let v = val(d, k); if (!allow[i].has(v)) v = 'Other'; const parent = path; path = path ? path + ' / ' + v : v; if (!node.has(path)) node.set(path, { id: path, label: v, parent, n: 0, c: 0 }); const o = node.get(path); o.n++; o.c += d.citations || 0; }); });
        const arr = [...node.values()].filter(o => o.label);
        const leafVals = new Map(); arr.forEach(o => leafVals.set(o.id, byC ? o.c : o.n));
        plot('sb-plot', [{ type: $('#sb-t').value, ids: arr.map(o => o.id), labels: arr.map(o => o.label.length > 32 ? o.label.slice(0, 30) + '…' : o.label), parents: arr.map(o => o.parent), values: arr.map(o => byC ? o.c : o.n), branchvalues: 'total', marker: { colors: arr.map(o => o.n ? o.c / o.n : 0), colorscale: U.seq(), showscale: true, colorbar: { title: 'Mean TC' } }, hovertemplate: '<b>%{label}</b><br>Docs: %{customdata[0]}<br>Citations: %{customdata[1]}<extra></extra>', customdata: arr.map(o => [o.n, o.c]), insidetextorientation: 'radial' }], { margin: { l: 0, r: 0, t: 10, b: 0 } });
      };
      $('#sb-run').addEventListener('click', run); run();
    }
  };

  /* ============================== BIBLIOMETRIC LAWS & IMPACT ============================== */
  V.biblio = {
    title: 'Laws & impact', group: 'Bibliometrics', icon: '∑',
    render(root) {
      if (needData(root)) return;
      const lot = A.lotka(S.docs), bra = A.bradford(S.docs);
      const zones = [1, 2, 3].map(z => ({ zone: 'Zone ' + z, sources: bra.filter(b => b.zone === z).length, docs: bra.filter(b => b.zone === z).reduce((s, b) => s + b.n, 0) }));
      root.innerHTML = `<div class="grid grid--4 kpis">${kpi("Lotka's exponent (β)", fmt(lot.beta, 2), 'classic value ≈ 2', 'a')}${kpi('Single-paper authors', fmt((lot.rows[0] || { observed: 0 }).observed * 100, 1) + '%', 'of ' + fmt(lot.total) + ' authors', 'b')}${kpi('Bradford core', fmt(zones[0].sources), 'sources produce ⅓ of documents', 'c')}${kpi('Bradford multiplier', zones[0].sources ? fmt(zones[1].sources / zones[0].sources, 2) + ' / ' + fmt(zones[2].sources / Math.max(1, zones[1].sources), 2) : '–', 'zone 2 / zone 1, zone 3 / zone 2', 'd')}</div>
        <div class="grid grid--2">${card("Lotka's law of author productivity", chart('bl-lot', 380))}${card("Bradford's law of scattering", chart('bl-bra', 380))}</div>
        ${card('Author impact', '<div id="bl-auth"></div>', '', 'Fractional count divides each document among its co-authors. h- and g-index computed within this dataset.')}
        <div class="grid grid--2">${card('Source impact', '<div id="bl-src"></div>')}${card('Bradford zones', '<div id="bl-zones"></div>')}</div>`;
      plot('bl-lot', [{ type: 'bar', x: lot.rows.map(r => r.n), y: lot.rows.map(r => r.observed * 100), name: 'Observed', marker: { color: U.pal()[0] } }, { type: 'scatter', mode: 'lines+markers', x: lot.rows.map(r => r.n), y: lot.rows.map(r => r.theoretical * 100), name: 'Lotka (β = 2)', line: { color: U.pal()[2], dash: 'dash', width: 3 } }], { xaxis: { title: 'Documents written', dtick: 1, range: [0.5, Math.min(15, lot.rows.length) + .5] }, yaxis: { title: '% of authors' }, legend: { orientation: 'h', y: 1.12 } });
      plot('bl-bra', [{ type: 'scatter', mode: 'lines', x: bra.map(b => b.rank), y: bra.map(b => b.cum), fill: 'tozeroy', line: { color: U.pal()[1], width: 3 }, text: bra.map(b => b.source), hovertemplate: '%{text}<br>Rank %{x}: cumulative %{y}<extra></extra>' }], { xaxis: { type: 'log', title: 'Source rank (log)' }, yaxis: { title: 'Cumulative documents' }, shapes: [1, 2].map(z => { const last = bra.filter(b => b.zone === z).pop(); return last ? { type: 'line', x0: last.rank, x1: last.rank, yref: 'paper', y0: 0, y1: 1, line: { dash: 'dot', color: U.pal()[2] } } : null; }).filter(Boolean) });
      const ic = [{ key: 'name', label: 'Name' }, { key: 'n', label: 'Docs', num: true }, { key: 'frac', label: 'Fractional', num: true, raw: r => +r.frac.toFixed(2) }, { key: 'tc', label: 'Citations', num: true }, { key: 'h', label: 'h', num: true }, { key: 'g', label: 'g', num: true }, { key: 'first', label: 'First year', num: true }];
      table('bl-auth', ic, A.entityImpact(S.docs, 'authors'), { name: 'author_impact', sort: 'h' });
      table('bl-src', ic.filter(c => c.key !== 'frac'), A.entityImpact(S.docs, 'source'), { name: 'source_impact', sort: 'n', pageSize: 10 });
      table('bl-zones', [{ key: 'zone', label: 'Zone' }, { key: 'sources', label: 'Sources', num: true }, { key: 'docs', label: 'Documents', num: true }], zones, { name: 'bradford_zones' });
    }
  };

  V.collab = {
    title: 'Collaboration & countries', group: 'Bibliometrics', icon: '⊕',
    render(root) {
      if (needData(root)) return;
      const D = S.docs; const per = A.count(D.map(d => [Math.min(d.authors.length, 15)]));
      const ctr = new Map(); D.forEach(d => { const c = d.countries; if (!c.length) return; const first = c[0]; if (!ctr.has(first)) ctr.set(first, { country: first, scp: 0, mcp: 0, tc: 0, total: 0 }); const o = ctr.get(first); if (c.length > 1) o.mcp++; else o.scp++; o.tc += d.citations || 0; });
      const all = A.count(D.map(d => d.countries)); all.forEach((v, k) => { if (ctr.has(k)) ctr.get(k).total = v; });
      const rows = [...ctr.values()].map(o => ({ ...o, n: o.scp + o.mcp, mcpr: (o.mcp / Math.max(1, o.scp + o.mcp)) * 100, avg: o.tc / Math.max(1, o.scp + o.mcp) })).sort((a, b) => b.n - a.n);
      const top = rows.slice(0, 20).reverse();
      root.innerHTML = `<div class="grid grid--2">${card('Authors per document', chart('co-auth', 380))}${card('Corresponding/first-country production (SCP vs MCP)', chart('co-scp', 380), '', 'SCP = single-country, MCP = multiple-country publications.')}</div>
        <div class="grid grid--2">${card('Country collaboration network', '<div class="netbox netbox--sm" id="co-net"></div>')}${card('Country table', '<div id="co-tbl"></div>')}</div>`;
      const ks = [...per.keys()].sort((a, b) => a - b);
      plot('co-auth', [{ type: 'bar', x: ks.map(k => k === 15 ? '15+' : k), y: ks.map(k => per.get(k)), marker: { color: U.pal()[4] } }], { xaxis: { title: 'Number of authors', type: 'category' }, yaxis: { title: 'Documents' } });
      plot('co-scp', [{ type: 'bar', orientation: 'h', y: top.map(r => r.country), x: top.map(r => r.scp), name: 'SCP', marker: { color: U.pal()[1] } }, { type: 'bar', orientation: 'h', y: top.map(r => r.country), x: top.map(r => r.mcp), name: 'MCP', marker: { color: U.pal()[2] } }], { barmode: 'stack', margin: { l: 10, t: 10 }, legend: { orientation: 'h', y: 1.08 } });
      const net = A.cooccurrence(D.map(d => d.countries), { maxNodes: 60, minFreq: 1, minEdge: 1, norm: 'w' }); const pal = U.pal();
      if (net.edges.length) U.drawVis($('#co-net'), net.nodes.map(n => ({ id: n.id, label: n.id, value: n.freq, color: { background: pal[n.cluster % pal.length], border: pal[n.cluster % pal.length] }, title: n.id + ': ' + n.freq })), net.edges.map(e => ({ from: e.a, to: e.b, value: e.w, title: e.a + ' – ' + e.b + ': ' + e.w })));
      else $('#co-net').innerHTML = '<p class="muted pad">No international co-authorship links in this dataset.</p>';
      table('co-tbl', [{ key: 'country', label: 'Country' }, { key: 'n', label: 'Docs (first country)', num: true }, { key: 'total', label: 'All participations', num: true }, { key: 'scp', label: 'SCP', num: true }, { key: 'mcp', label: 'MCP', num: true }, { key: 'mcpr', label: 'MCP %', num: true, raw: r => +r.mcpr.toFixed(1) }, { key: 'avg', label: 'Mean TC', num: true, raw: r => +r.avg.toFixed(2) }], rows, { name: 'country_collaboration', sort: 'n', pageSize: 10 });
    }
  };

  /* ===================================== EXPORT ===================================== */
  V.export = {
    title: 'Export & methods', group: 'Output', icon: '⇩',
    render(root) {
      if (needData(root)) return;
      const st = S.settings; const o = A.overview(S.docs);
      const methods = `Bibliographic records (n = ${o.docs}${o.yMin ? `, ${o.yMin}–${o.yMax}` : ''}) were obtained from ${S.origin} (${S.format}). ${S.removedDup ? S.removedDup + ' duplicate records were merged using DOI or normalised title and year. ' : ''}Text from the ${st.fields.join(' and ')} fields was lower-cased${st.removeCopyright ? ', publisher copyright statements were removed' : ''}, tokenised and filtered with an English stop-word list${st.academicStop ? ' extended with generic academic vocabulary' : ''}; tokens shorter than ${st.minLen} characters were discarded and the remaining tokens were ${st.norm === 'stem' ? 'reduced with the Porter (1980) stemmer' : st.norm === 'lemma' ? 'lemmatised with a rule-based lemmatiser' : 'kept in surface form'}. Keywords were ${st.kwNorm === 'stem' ? 'stemmed' : st.kwNorm === 'lemma' ? 'lemmatised' : 'case-normalised'}${st.thesaurus.trim() ? ' and harmonised with a user-defined thesaurus' : ''}. ${S.lastTopics ? `Topics were extracted with ${S.lastTopics.params.a === 'lda' ? `latent Dirichlet allocation (Blei et al., 2003) estimated by collapsed Gibbs sampling (Griffiths & Steyvers, 2004; K = ${S.lastTopics.params.K}, α = ${S.lastTopics.params.alpha}, β = ${S.lastTopics.params.beta}, ${S.lastTopics.params.iters} iterations)` : `non-negative matrix factorisation (Lee & Seung, 1999; K = ${S.lastTopics.params.K})`}, with terms ranked by relevance (λ = ${S.lastTopics.params.lambda}; Sievert & Shirley, 2014) and topic quality assessed with UMass coherence. ` : ''}Co-occurrence networks were normalised by association strength and clustered with the Louvain algorithm (Blondel et al., 2008); thematic maps follow Callon et al. (1991). Emerging terms were identified with Kleinberg's (2002) burst detection algorithm, and characteristic terms between groups were scored with the scaled F-score (Kessler, 2017). Analyses were conducted in Banyan TextLab (browser-based).`;
      root.innerHTML = `<div class="grid grid--2">
        ${card('Download the cleaned dataset', `<div class="stack"><button class="btn btn--primary" data-e="csv">Scopus-compatible CSV (works in VOSviewer, Biblioshiny, Coconut)</button><button class="btn" data-e="xlsx">Excel workbook: records + summary tables</button><button class="btn" data-e="ris">RIS (Zotero, Mendeley, EndNote)</button><button class="btn" data-e="json">JSON (full unified schema)</button></div>`)}
        ${card('Figure export', `<p>Every chart has a toolbar (top-right on hover): the camera icon saves a <b>4× PNG (≈300 dpi at journal column width)</b>, and the disk icon saves an <b>SVG vector</b> for Illustrator or Inkscape. Networks export PNG, VOSviewer, GEXF and CSV.</p><p>Use the palette menu in the top bar to switch to <b>Okabe–Ito (colour-blind safe)</b> or <b>Monochrome</b> for print before exporting.</p>`)}
      </div>
      ${card('Auto-generated methods paragraph', `<label class="sr-only" for="ex-m">Methods paragraph</label><textarea class="input mono" id="ex-m" rows="9">${esc(methods)}</textarea><div class="row"><button class="btn" id="ex-copy">Copy</button></div>`, '', 'Reflects your current pre-processing settings and the last topic model you ran. Edit as needed.')}
      ${card('Method references', `<ol class="refs">${REFS.map(r => `<li>${r}</li>`).join('')}</ol>`)}`;
      root.addEventListener('click', e => {
        const b = e.target.closest('button[data-e]'); if (!b) return; const t = b.dataset.e;
        if (t === 'csv') U.download('banyan_dataset_scopus.csv', U.toCSV(S.docs, U.SCOPUS_COLS()), 'text/csv;charset=utf-8');
        if (t === 'json') U.download('banyan_dataset.json', JSON.stringify(S.docs.map(({ _segs, _tok, _kw, _ikw, _i, ...d }) => d), null, 1), 'application/json');
        if (t === 'ris') U.download('banyan_dataset.ris', S.docs.map(d => ['TY  - ' + (/book/i.test(d.docType) ? 'BOOK' : /conf|proceed/i.test(d.docType) ? 'CONF' : 'JOUR'), 'TI  - ' + d.title, ...d.authors.map(a => 'AU  - ' + a), d.year ? 'PY  - ' + d.year : '', d.source ? 'T2  - ' + d.source : '', d.abstract ? 'AB  - ' + d.abstract : '', ...d.keywords.map(k => 'KW  - ' + k), d.doi ? 'DO  - ' + d.doi : '', d.docType ? 'M3  - ' + d.docType : '', d.language ? 'LA  - ' + d.language : '', d.publisher ? 'PB  - ' + d.publisher : '', 'N1  - Cited By: ' + (d.citations || 0), 'ER  - '].filter(Boolean).join('\r\n')).join('\r\n\r\n'));
        if (t === 'xlsx') {
          const ent = f => A.entityImpact(S.docs, f).sort((a, b) => b.n - a.n).slice(0, 2000);
          const ic = [{ key: 'name', label: 'Name' }, { key: 'n', label: 'Documents' }, { key: 'tc', label: 'Citations' }, { key: 'h', label: 'h-index' }, { key: 'g', label: 'g-index' }, { key: 'first', label: 'First year' }];
          const kw = A.top(A.count(S.docs.map(d => d._kw)), 2000).map(([k, v]) => ({ k: L(k), v }));
          const terms = Analytics.tfidf(S.docs.map(d => d._tok), 3000);
          const ov = Object.entries(A.overview(S.docs)).map(([k, v]) => ({ k, v: typeof v === 'number' ? +v.toFixed(3) : v }));
          U.toXLSX('banyan_workbook.xlsx', [
            { title: 'Records', rows: S.docs, cols: U.SCOPUS_COLS() }, { title: 'Overview', rows: ov, cols: [{ key: 'k', label: 'Indicator' }, { key: 'v', label: 'Value' }] },
            { title: 'Annual', rows: A.annual(S.docs), cols: [{ key: 'year', label: 'Year' }, { key: 'n', label: 'Documents' }, { key: 'cites', label: 'Citations' }, { key: 'meanCites', label: 'Mean TC' }] },
            { title: 'Authors', rows: ent('authors'), cols: ic }, { title: 'Sources', rows: ent('source'), cols: ic }, { title: 'Countries', rows: ent('countries'), cols: ic },
            { title: 'Keywords', rows: kw, cols: [{ key: 'k', label: 'Keyword' }, { key: 'v', label: 'Occurrences' }] },
            { title: 'Terms', rows: terms, cols: [{ key: 'term', label: 'Term', raw: t => L(t.term) }, { key: 'tf', label: 'TF' }, { key: 'df', label: 'DF' }, { key: 'tfidf', label: 'TF-IDF', raw: t => +t.tfidf.toFixed(3) }] }
          ]);
        }
      });
      $('#ex-copy').addEventListener('click', () => { navigator.clipboard.writeText($('#ex-m').value).then(() => U.toast('Methods paragraph copied', 'success')); });
    }
  };
  const REFS = [
    'Agrawal, R., & Srikant, R. (1994). Fast algorithms for mining association rules. <i>Proceedings of the 20th VLDB Conference</i>, 487–499.',
    'Blei, D. M., Ng, A. Y., & Jordan, M. I. (2003). Latent Dirichlet allocation. <i>Journal of Machine Learning Research, 3</i>, 993–1022.',
    'Blondel, V. D., Guillaume, J.-L., Lambiotte, R., & Lefebvre, E. (2008). Fast unfolding of communities in large networks. <i>Journal of Statistical Mechanics</i>, P10008.',
    'Bradford, S. C. (1934). Sources of information on specific subjects. <i>Engineering, 137</i>, 85–86.',
    'Callon, M., Courtial, J. P., & Laville, F. (1991). Co-word analysis as a tool for describing the network of interactions between basic and technological research. <i>Scientometrics, 22</i>(1), 155–205.',
    'Griffiths, T. L., & Steyvers, M. (2004). Finding scientific topics. <i>PNAS, 101</i>(suppl. 1), 5228–5235.',
    'Hirsch, J. E. (2005). An index to quantify an individual’s scientific research output. <i>PNAS, 102</i>(46), 16569–16572.',
    'Kessler, J. S. (2017). Scattertext: A browser-based tool for visualizing how corpora differ. <i>Proceedings of ACL 2017: System Demonstrations</i>, 85–90.',
    'Kleinberg, J. (2002). Bursty and hierarchical structure in streams. <i>Proceedings of the 8th ACM SIGKDD</i>, 91–101.',
    'Lee, D. D., & Seung, H. S. (1999). Learning the parts of objects by non-negative matrix factorization. <i>Nature, 401</i>, 788–791.',
    'Lotka, A. J. (1926). The frequency distribution of scientific productivity. <i>Journal of the Washington Academy of Sciences, 16</i>(12), 317–323.',
    'Mimno, D., Wallach, H., Talley, E., Leenders, M., & McCallum, A. (2011). Optimizing semantic coherence in topic models. <i>Proceedings of EMNLP 2011</i>, 262–272.',
    'Nielsen, F. Å. (2011). A new ANEW: Evaluation of a word list for sentiment analysis in microblogs. <i>Proceedings of the ESWC2011 Workshop on Making Sense of Microposts</i>, 93–98.',
    'Porter, M. F. (1980). An algorithm for suffix stripping. <i>Program, 14</i>(3), 130–137.',
    'Santosa, F. A., Lamba, M., George, C., & Downie, J. S. (2024). Coconut Libtool: Bridging textual analysis gaps for non-programmers. <i>arXiv</i>. https://doi.org/10.48550/arXiv.2406.05949',
    'Sievert, C., & Shirley, K. (2014). LDAvis: A method for visualizing and interpreting topics. <i>Proceedings of the Workshop on Interactive Language Learning, Visualization, and Interfaces</i>, 63–70.',
    'van Eck, N. J., & Waltman, L. (2009). How to normalize cooccurrence data? An analysis of some well-known similarity measures. <i>JASIST, 60</i>(8), 1635–1651.'
  ];

  /* ===================================== ABOUT ===================================== */
  V.about = {
    title: 'About & comparison', group: 'Output', icon: 'ℹ', always: true,
    render(root) {
      const rows = [
        ['Input formats', 'Scopus CSV, WoS TXT', 'Scopus, WoS (plain & tab), PubMed/MEDLINE, RIS, BibTeX, Lens, Dimensions, OpenAlex, Crossref, Excel, JSON, plain text'],
        ['Live data retrieval', '—', 'OpenAlex, Crossref, Europe PMC APIs'],
        ['Multi-file merge & de-duplication', '—', '✔ by DOI / normalised title + year'],
        ['File checker', '✔', '✔ completeness chart + per-module readiness'],
        ['Keywords stem', '✔ stemming / lemmatisation', '✔ stemming / lemmatisation, readable labels, variant groups, thesaurus'],
        ['Topic modelling', '✔ LDA, Biterm, BERTopic', '✔ LDA (Gibbs) + NMF, coherence-based K suggestion, topic evolution, similarity'],
        ['Bidirected network', '✔ association rules', '✔ apriori up to 4-itemsets, lift, conviction'],
        ['Co-occurrence / co-authorship networks', '—', '✔ 8 units, 5 normalisations, Louvain, PageRank, VOSviewer/GEXF export'],
        ['Thematic map (strategic diagram)', '—', '✔ incl. two-period comparison'],
        ['Sunburst', '✔', '✔ sunburst, treemap, icicle with 9 hierarchy fields'],
        ['Burst detection', '✔', '✔ Kleinberg with timeline, heatmap and trajectories'],
        ['Scattertext', '✔', '✔ 7 grouping options, click-through KWIC'],
        ['Word frequency, n-grams, TF-IDF, Zipf, word cloud', '—', '✔'],
        ['Sentiment, KWIC concordance, document map', '—', '✔'],
        ['Bibliometric laws & impact (Lotka, Bradford, h/g)', '—', '✔'],
        ['Trend topics, three-field plot, collaboration', '—', '✔'],
        ['Co-citation, bibliographic coupling, historiograph, RPYS', '—', '✔ Small (1973), Kessler (1963), Garfield (2004), Marx et al. (2014); OpenAlex resolution of cited works'],
        ['Science mapping as in VOSviewer / CiteSpace', '—', '✔ overlay (average year) and density visualisation, timeline view, betweenness, closeness, eigenvector, modularity'],
        ['Thematic evolution, factorial analysis (Biblioshiny)', '—', '✔ Sankey of themes across periods, correspondence analysis, MDS, k-means, Ward dendrogram'],
        ['Corpus statistics (AntConc / Sketch Engine / Voyant)', '—', '✔ collocates (MI, t, logDice, G²), keyness (G², log ratio, %DIFF, BIC), dispersion (Juilland D, Gries DP), word tree, correlations'],
        ['Coding and cross-tabulation (KH Coder)', '—', '✔ Boolean coding rules, χ² with adjusted residuals, Jaccard co-occurrence'],
        ['Keyword extraction, readability, similarity', '—', '✔ RAKE, YAKE, TF-IDF; FRE, FKGL, Fog, SMOG, CLI, ARI; TF-IDF neighbours, MinHash near-duplicates'],
        ['Growth modelling, world map, source and author dynamics', '—', '✔ logistic life cycle with forecast, choropleth with collaboration links'],
        ['Separate research workspaces', '—', '✔ Bibliometrics, Scientometrics and Webometrics workspaces, each with a step-by-step study guide, numbered APA tables, figures and stated formulas'],
        ['Scientometric indicators', 'partial', '✔ AGR, RGR, doubling time, CAGR; DC, CI, CC, MCC; Lotka (Pao) with K–S test; Bradford zones; h, g, i10, m, Gini; MNCS, RCI; Activity Index; Price index'],
        ['Webometric indicators', '—', '✔ open-access status and OA citation advantage (Mann–Whitney), web hosts, top-level domains, DOI registrants, live Wikipedia citations'],
        ['Submission-ready pack', '—', '✔ one ZIP per workspace: Word tables and figures (APA 7, Times New Roman), Excel with calculation sheets and methods, TIFF and PDF figures, README'],
        ['Journal styles', '—', '✔ 15 one-click journal styles (APA 7, Elsevier, Springer, Nature, Science, Cell Press, Wiley, Taylor & Francis, Emerald, IEEE, PLOS, MDPI, ACS, Frontiers, Chicago) that set figure and table rules together; compliance checklist; colour-blind and greyscale safety check'],
        ['Figure export', 'PNG', '✔ 15 publisher presets: TIFF (LZW), PNG, JPEG at 300–1200 dpi; vector PDF and SVG; EPS; exact mm sizes, point-size fonts, journal palettes, greyscale; batch ZIP'],
        ['Data and table export', 'CSV', '✔ CSV and Excel behind every figure; tables in Word, LaTeX (booktabs) and Markdown in 10 journal house styles (APA 7, Chicago, Elsevier, Springer, Nature, IEEE, Emerald, Taylor & Francis, PLOS/MDPI/ACS, Frontiers)'],
        ['Privacy / infrastructure', 'Python server (Streamlit)', 'Runs fully in the browser; no data upload']
      ];
      root.innerHTML = `${card('About Banyan TextLab', `<p>Banyan TextLab is a browser-based environment for text mining and science mapping across all disciplines. Like the banyan tree, whose aerial roots grow into new trunks, it connects many analytical techniques within one canopy. It was inspired by, and extends, the open-source Coconut Libtool v1.1.0 (Santosa, Lamba, George, Tang &amp; Wei, 2024; Zenodo 10.5281/zenodo.13251207).</p><p>All computation happens locally in your browser using Web Workers, so confidential or licensed data never leave your machine.</p>`)}
        ${card('Feature comparison with Coconut Libtool v1.1.0', `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Capability</th><th>Coconut v1.1.0</th><th>Banyan TextLab</th></tr></thead><tbody>${rows.map(r => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table></div><p class="muted">Coconut column based on the v1.1.0 source code (pages: FileChecker, Scattertext, Topic Modeling, Bidirected Network, Sunburst, Burst Detection, Keywords Stem; upload types csv/txt). Coconut offers transformer-based BERTopic, which needs a Python back end; Banyan provides LDA and NMF in-browser instead.</p>`)}`;
    }
  };
})(window);
