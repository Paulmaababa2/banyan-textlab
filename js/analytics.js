/* Banyan TextLab - analytics engine (pure functions) */
(function (global) {
  'use strict';
  const A = {};
  A.count = (arrs) => { const m = new Map(); for (const a of arrs) for (const x of a) m.set(x, (m.get(x) || 0) + 1); return m; };
  A.top = (m, n) => [...m.entries()].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]))).slice(0, n);
  A.hIndex = cites => { const s = [...cites].sort((a, b) => b - a); let h = 0; while (h < s.length && s[h] >= h + 1) h++; return h; };
  A.gIndex = cites => { const s = [...cites].sort((a, b) => b - a); let g = 0, sum = 0; for (let i = 0; i < s.length; i++) { sum += s[i]; if (sum >= (i + 1) ** 2) g = i + 1; } return g; };
  A.median = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  A.quantile = (a, q) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); const p = (s.length - 1) * q, lo = Math.floor(p), hi = Math.ceil(p); return s[lo] + (s[hi] - s[lo]) * (p - lo); };

  /* --------------------------------- overview ---------------------------------- */
  A.overview = docs => {
    const years = docs.map(d => d.year).filter(Boolean);
    const cites = docs.map(d => d.citations || 0);
    const authors = A.count(docs.map(d => d.authors));
    const single = docs.filter(d => d.authors.length === 1).length;
    const multiDocs = docs.filter(d => d.authors.length > 1);
    const yMin = years.length ? Math.min(...years) : null, yMax = years.length ? Math.max(...years) : null;
    const byYear = A.count(docs.map(d => d.year ? [d.year] : []));
    const first = byYear.get(yMin) || 0, last = byYear.get(yMax) || 0;
    const span = yMax - yMin;
    const cagr = span > 0 && first > 0 ? (Math.pow(last / first, 1 / span) - 1) * 100 : 0;
    const intl = docs.filter(d => d.countries.length > 1).length;
    return {
      docs: docs.length, yMin, yMax, sources: new Set(docs.map(d => d.source).filter(Boolean)).size,
      authors: authors.size, authorAppearances: docs.reduce((s, d) => s + d.authors.length, 0), singleAuthored: single,
      coAuthorsPerDoc: docs.length ? docs.reduce((s, d) => s + d.authors.length, 0) / docs.length : 0,
      collabIndex: multiDocs.length ? multiDocs.reduce((s, d) => s + d.authors.length, 0) / multiDocs.length : 0,
      totalCites: cites.reduce((a, b) => a + b, 0), meanCites: docs.length ? cites.reduce((a, b) => a + b, 0) / docs.length : 0,
      h: A.hIndex(cites), g: A.gIndex(cites), cagr, intlCollab: docs.length ? intl / docs.length * 100 : 0,
      keywords: new Set(docs.flatMap(d => d.keywords.map(k => k.toLowerCase()))).size,
      withAbstract: docs.filter(d => d.abstract).length, countries: new Set(docs.flatMap(d => d.countries)).size,
      meanAge: years.length ? (new Date().getFullYear() - years.reduce((a, b) => a + b, 0) / years.length) : 0
    };
  };
  A.annual = docs => {
    const ys = docs.map(d => d.year).filter(Boolean); if (!ys.length) return [];
    const min = Math.min(...ys), max = Math.max(...ys); const out = [];
    for (let y = min; y <= max; y++) out.push({ year: y, n: 0, cites: 0 });
    docs.forEach(d => { if (d.year) { const o = out[d.year - min]; o.n++; o.cites += d.citations || 0; } });
    const now = new Date().getFullYear();
    out.forEach(o => { o.meanCites = o.n ? o.cites / o.n : 0; o.meanCitesPerYear = o.n ? o.cites / o.n / Math.max(1, now - o.year + 1) : 0; });
    return out;
  };

  /* ------------------------------ bibliometric laws ----------------------------- */
  A.lotka = docs => {
    const per = A.count(docs.map(d => d.authors)); const dist = new Map();
    for (const n of per.values()) dist.set(n, (dist.get(n) || 0) + 1);
    const rows = [...dist.entries()].sort((a, b) => a[0] - b[0]);
    const total = per.size || 1; const a1 = (dist.get(1) || 0);
    // least-squares exponent on log-log
    const pts = rows.filter(r => r[1] > 0).map(r => [Math.log(r[0]), Math.log(r[1])]);
    let beta = 2;
    if (pts.length >= 2) { const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length, my = pts.reduce((s, p) => s + p[1], 0) / pts.length; let num = 0, den = 0; pts.forEach(p => { num += (p[0] - mx) * (p[1] - my); den += (p[0] - mx) ** 2; }); beta = den ? -num / den : 2; }
    return { rows: rows.map(([n, a]) => ({ n, authors: a, observed: a / total, theoretical: a1 / total / Math.pow(n, 2) })), beta, total };
  };
  A.bradford = docs => {
    const src = A.top(A.count(docs.map(d => d.source ? [d.source] : [])), 1e9);
    const total = src.reduce((s, x) => s + x[1], 0); let cum = 0;
    return src.map(([s, n], i) => { cum += n; const z = cum <= total / 3 ? 1 : cum <= 2 * total / 3 ? 2 : 3; return { rank: i + 1, source: s, n, cum, zone: z }; });
  };
  A.entityImpact = (docs, field) => {
    const m = new Map();
    docs.forEach(d => { const items = field === 'source' ? (d.source ? [d.source] : []) : d[field]; new Set(items).forEach(x => { if (!m.has(x)) m.set(x, { name: x, n: 0, cites: [], first: 9999, frac: 0 }); const o = m.get(x); o.n++; o.cites.push(d.citations || 0); if (d.year && d.year < o.first) o.first = d.year; o.frac += field === 'authors' ? 1 / Math.max(1, d.authors.length) : 1; }); });
    return [...m.values()].map(o => ({ name: o.name, n: o.n, frac: o.frac, tc: o.cites.reduce((a, b) => a + b, 0), h: A.hIndex(o.cites), g: A.gIndex(o.cites), first: o.first === 9999 ? '' : o.first }));
  };

  /* ---------------------------------- term stats -------------------------------- */
  A.tfidf = (docTerms, topN) => {
    const df = new Map(), tf = new Map(); const N = docTerms.length || 1;
    docTerms.forEach(ts => { const s = new Set(ts); s.forEach(t => df.set(t, (df.get(t) || 0) + 1)); ts.forEach(t => tf.set(t, (tf.get(t) || 0) + 1)); });
    const out = [...tf.entries()].map(([t, f]) => ({ term: t, tf: f, df: df.get(t), idf: Math.log(N / df.get(t)) + 1, tfidf: f * (Math.log(N / df.get(t)) + 1) }));
    return out.sort((a, b) => b.tfidf - a.tfidf).slice(0, topN);
  };

  /* -------------------------- co-occurrence + Louvain ---------------------------- */
  A.cooccurrence = (itemSets, opts) => {
    const freq = A.count(itemSets.map(s => [...new Set(s)]));
    const keep = new Set(A.top(freq, opts.maxNodes).filter(x => x[1] >= opts.minFreq).map(x => x[0]));
    const edges = new Map();
    for (const s of itemSets) {
      const u = [...new Set(s)].filter(x => keep.has(x)).sort();
      for (let i = 0; i < u.length; i++) for (let j = i + 1; j < u.length; j++) { const k = u[i] + '\u0001' + u[j]; edges.set(k, (edges.get(k) || 0) + 1); }
    }
    const E = [];
    for (const [k, w] of edges) { if (w < opts.minEdge) continue; const [a, b] = k.split('\u0001'); const fa = freq.get(a), fb = freq.get(b); E.push({ a, b, w, assoc: w / (fa * fb), equiv: (w * w) / (fa * fb), jaccard: w / (fa + fb - w), cosine: w / Math.sqrt(fa * fb) }); }
    const nodes = [...keep].map(id => ({ id, freq: freq.get(id) }));
    const wKey = opts.norm || 'w';
    const comm = A.louvain(nodes.map(n => n.id), E.map(e => [e.a, e.b, wKey === 'w' ? e.w : e[wKey] * 1000]), opts.resolution || 1);
    const deg = new Map(), str = new Map(); E.forEach(e => { [e.a, e.b].forEach(x => { deg.set(x, (deg.get(x) || 0) + 1); str.set(x, (str.get(x) || 0) + e.w); }); });
    nodes.forEach(n => { n.cluster = comm.get(n.id) || 0; n.degree = deg.get(n.id) || 0; n.strength = str.get(n.id) || 0; });
    // betweenness-lite: normalised degree centrality, plus PageRank
    const pr = A.pagerank(nodes.map(n => n.id), E);
    nodes.forEach(n => { n.pagerank = pr.get(n.id) || 0; });
    return { nodes, edges: E, freq };
  };
  A.pagerank = (ids, E, d = 0.85, it = 40) => {
    const idx = new Map(ids.map((x, i) => [x, i])); const n = ids.length; if (!n) return new Map();
    const adj = Array.from({ length: n }, () => []); const out = new Float64Array(n);
    E.forEach(e => { const a = idx.get(e.a), b = idx.get(e.b); if (a == null || b == null || a === b) return; const w = e.w == null ? 1 : +e.w; if (!(w > 0)) return; adj[a].push([b, w]); adj[b].push([a, w]); out[a] += w; out[b] += w; });
    let r = new Float64Array(n).fill(1 / n);
    for (let t = 0; t < Math.max(it, 1000); t++) { let dang = 0; for (let i = 0; i < n; i++) if (!out[i]) dang += r[i]; const nr = new Float64Array(n).fill((1 - d) / n + d * dang / n); for (let i = 0; i < n; i++) { if (!out[i]) continue; for (const [j, w] of adj[i]) nr[j] += d * r[i] * w / out[i]; } let diff = 0; for (let i = 0; i < n; i++) diff += Math.abs(nr[i] - r[i]); r = nr; if (diff < n * 1e-13) break; } /* iterate to convergence (L1 change < n·1e-13) */
    return new Map(ids.map((x, i) => [x, r[i]]));
  };
  A.louvain = (ids, edges, resolution) => {
    // multi-level Louvain modularity optimisation
    let nodeIds = ids.map((_, i) => i); const idx = new Map(ids.map((x, i) => [x, i]));
    let adj = Array.from({ length: ids.length }, () => new Map());
    edges.forEach(([a, b, w]) => { const i = idx.get(a), j = idx.get(b); if (i == null || j == null || i === j) return; adj[i].set(j, (adj[i].get(j) || 0) + w); adj[j].set(i, (adj[j].get(i) || 0) + w); });
    let membership = ids.map((_, i) => i); let selfW = new Float64Array(ids.length);
    for (let level = 0; level < 10; level++) {
      const n = adj.length; const k = adj.map((m, i) => [...m.values()].reduce((a, b) => a + b, 0) + selfW[i]); const m2 = k.reduce((a, b) => a + b, 0) || 1;
      const comm = Array.from({ length: n }, (_, i) => i); const tot = k.slice(); let moved = true, any = false, guard = 0;
      while (moved && guard++ < 50) {
        moved = false;
        for (let i = 0; i < n; i++) {
          const ci = comm[i]; const wTo = new Map();
          for (const [j, w] of adj[i]) wTo.set(comm[j], (wTo.get(comm[j]) || 0) + w);
          tot[ci] -= k[i];
          let best = ci, bestGain = (wTo.get(ci) || 0) - resolution * tot[ci] * k[i] / m2;
          for (const [c, w] of wTo) { const g = w - resolution * tot[c] * k[i] / m2; if (g > bestGain + 1e-12) { bestGain = g; best = c; } }
          tot[best] += k[i]; if (best !== ci) { comm[i] = best; moved = true; any = true; }
        }
      }
      const remap = new Map(); comm.forEach(c => { if (!remap.has(c)) remap.set(c, remap.size); });
      membership = membership.map(c => remap.get(comm[c]));
      if (!any) break;
      const nadj = Array.from({ length: remap.size }, () => new Map()); const nself = new Float64Array(remap.size);
      for (let i = 0; i < n; i++) { const a = remap.get(comm[i]); nself[a] += selfW[i]; for (const [j, w] of adj[i]) { const b = remap.get(comm[j]); if (a !== b) nadj[a].set(b, (nadj[a].get(b) || 0) + w); else nself[a] += w; } }
      adj = nadj; selfW = nself;
    }
    // relabel clusters by size
    const sizes = A.count(membership.map(c => [c])); const order = A.top(sizes, 1e9).map(x => x[0]); const rel = new Map(order.map((c, i) => [c, i]));
    return new Map(ids.map((x, i) => [x, rel.get(membership[i])]));
  };
  A.thematic = (net) => {
    const byC = new Map(); net.nodes.forEach(n => { if (!byC.has(n.cluster)) byC.set(n.cluster, []); byC.get(n.cluster).push(n); });
    const cl = new Map(net.nodes.map(n => [n.id, n.cluster]));
    const res = [];
    for (const [c, ns] of byC) {
      let internal = 0, external = 0;
      net.edges.forEach(e => { const ca = cl.get(e.a), cb = cl.get(e.b); if (ca === c && cb === c) internal += e.equiv; else if (ca === c || cb === c) external += e.equiv; });
      const sorted = ns.sort((a, b) => b.freq - a.freq);
      res.push({ cluster: c, label: sorted.slice(0, 3).map(n => n.id).join(' | '), members: sorted.map(n => n.id), size: ns.reduce((s, n) => s + n.freq, 0), centrality: external * 10, density: ns.length ? internal / ns.length * 100 : 0 });
    }
    return res;
  };

  /* ----------------------------- association rules ------------------------------ */
  A.apriori = (itemSets, opts) => {
    const N = itemSets.length || 1; const minCount = Math.max(1, Math.ceil(opts.minSupport * N));
    const sets = itemSets.map(s => [...new Set(s)].sort());
    const c1 = A.count(sets); const L1 = new Map([...c1].filter(([, c]) => c >= minCount));
    const keep = new Set([...L1.keys()]);
    const supp = new Map([...L1].map(([k, v]) => [k, v]));
    let prev = [...L1.keys()].map(x => [x]); const all = [...prev.map(p => ({ items: p, count: L1.get(p[0]) }))];
    for (let len = 2; len <= opts.maxLen && prev.length; len++) {
      const cand = new Map();
      const prevKeys = new Set(prev.map(p => p.join('\u0001')));
      for (const s of sets) {
        const f = s.filter(x => keep.has(x)); if (f.length < len) continue;
        const combos = A.combinations(f, len, 2e4);
        for (const cb of combos) {
          let ok = true; if (len > 2) for (let i = 0; i < cb.length && ok; i++) { const sub = cb.filter((_, j) => j !== i).join('\u0001'); if (!prevKeys.has(sub)) ok = false; }
          if (ok) { const k = cb.join('\u0001'); cand.set(k, (cand.get(k) || 0) + 1); }
        }
      }
      prev = [];
      for (const [k, c] of cand) if (c >= minCount) { const it = k.split('\u0001'); prev.push(it); supp.set(k, c); all.push({ items: it, count: c }); }
    }
    const rules = [];
    for (const fi of all) {
      if (fi.items.length < 2) continue;
      for (let i = 0; i < fi.items.length; i++) {
        const cons = fi.items[i]; const ante = fi.items.filter((_, j) => j !== i);
        const sa = supp.get(ante.join('\u0001')), sc = supp.get(cons);
        if (!sa || !sc) continue;
        const conf = fi.count / sa; if (conf < opts.minConfidence) continue;
        const lift = conf / (sc / N); const conviction = conf >= 1 ? Infinity : (1 - sc / N) / (1 - conf);
        rules.push({ antecedent: ante.join(' + '), consequent: cons, support: fi.count / N, confidence: conf, lift, conviction, count: fi.count });
      }
    }
    return rules.sort((a, b) => b.lift - a.lift || b.confidence - a.confidence);
  };
  A.combinations = (arr, k, cap) => {
    const out = []; const idx = [];
    (function rec(start) { if (out.length >= cap) return; if (idx.length === k) { out.push(idx.map(i => arr[i])); return; } for (let i = start; i < arr.length; i++) { idx.push(i); rec(i + 1); idx.pop(); } })(0);
    return out;
  };

  /* ------------------------- Kleinberg burst detection -------------------------- */
  A.kleinberg = (r, d, s = 2, gamma = 1) => {
    const n = r.length; const R = r.reduce((a, b) => a + b, 0), Dt = d.reduce((a, b) => a + b, 0);
    if (!R || !Dt) return { states: new Array(n).fill(0), weight: 0, bursts: [] };
    const p0 = R / Dt, p1 = Math.min(s * p0, 0.9999);
    const lc = (p, ri, di) => -(ri * Math.log(p) + (di - ri) * Math.log(1 - p));
    const tau = gamma * Math.log(n);
    const cost = [new Float64Array(n), new Float64Array(n)], back = [new Int8Array(n), new Int8Array(n)];
    cost[0][0] = lc(p0, r[0], d[0]); cost[1][0] = lc(p1, r[0], d[0]) + tau;
    for (let t = 1; t < n; t++) {
      const c0 = lc(p0, r[t], d[t]), c1 = lc(p1, r[t], d[t]);
      const from00 = cost[0][t - 1], from10 = cost[1][t - 1];
      if (from00 <= from10) { cost[0][t] = from00 + c0; back[0][t] = 0; } else { cost[0][t] = from10 + c0; back[0][t] = 1; }
      const from01 = cost[0][t - 1] + tau, from11 = cost[1][t - 1];
      if (from01 < from11) { cost[1][t] = from01 + c1; back[1][t] = 0; } else { cost[1][t] = from11 + c1; back[1][t] = 1; }
    }
    const states = new Array(n); let st = cost[0][n - 1] <= cost[1][n - 1] ? 0 : 1;
    for (let t = n - 1; t >= 0; t--) { states[t] = st; st = back[st][t]; }
    const bursts = []; let cur = null;
    for (let t = 0; t < n; t++) {
      const w = lc(p0, r[t], d[t]) - lc(p1, r[t], d[t]);
      if (states[t] === 1) { if (!cur) cur = { start: t, end: t, weight: 0 }; cur.end = t; cur.weight += w; }
      else if (cur) { bursts.push(cur); cur = null; }
    }
    if (cur) bursts.push(cur);
    return { states, bursts, weight: bursts.reduce((a, b) => a + Math.max(0, b.weight), 0) };
  };

  /* ----------------------- scaled F-score (Scattertext) -------------------------- */
  const erf = x => { const t = 1 / (1 + 0.3275911 * Math.abs(x)); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; };
  const normcdfArr = arr => { const m = arr.reduce((a, b) => a + b, 0) / arr.length; const sd = Math.sqrt(arr.reduce((a, b) => a + (b - m) ** 2, 0) / arr.length) || 1; return arr.map(x => 0.5 * (1 + erf((x - m) / (sd * Math.SQRT2)))); };
  A.scaledF = (countA, countB, minCount, beta = 2) => {
    const terms = [...new Set([...countA.keys(), ...countB.keys()])].filter(t => (countA.get(t) || 0) + (countB.get(t) || 0) >= minCount);
    if (!terms.length) return [];
    const totA = [...countA.values()].reduce((a, b) => a + b, 0) || 1, totB = [...countB.values()].reduce((a, b) => a + b, 0) || 1;
    const sf = (cnt, oth, tot) => {
      const prec = terms.map(t => (cnt.get(t) || 0) / ((cnt.get(t) || 0) + (oth.get(t) || 0)));
      const rec = terms.map(t => (cnt.get(t) || 0) / tot);
      const p = normcdfArr(prec), r = normcdfArr(rec);
      return p.map((pi, i) => (pi > 0 && r[i] > 0) ? (1 + beta * beta) * pi * r[i] / (beta * beta * pi + r[i]) : 0);
    };
    const fa = sf(countA, countB, totA), fb = sf(countB, countA, totB);
    return terms.map((t, i) => {
      const a = fa[i], b = fb[i]; const score = a > b ? a - 0.5 : -(b - 0.5);
      return { term: t, a: countA.get(t) || 0, b: countB.get(t) || 0, freqA: (countA.get(t) || 0) / totA * 25000, freqB: (countB.get(t) || 0) / totB * 25000, score: Math.max(-1, Math.min(1, score * 2)) };
    });
  };

  /* --------------------------------- sentiment ---------------------------------- */
  A.sentiment = (text, lex, negators) => {
    const words = String(text || '').toLowerCase().match(/[a-z][a-z'\-]*/g) || [];
    let score = 0, pos = 0, neg = 0; const hits = [];
    for (let i = 0; i < words.length; i++) {
      const v = lex[words[i]]; if (v === undefined) continue;
      const flip = (i > 0 && negators.has(words[i - 1])) || (i > 1 && negators.has(words[i - 2]));
      const val = flip ? -v : v; score += val; if (val > 0) pos++; else if (val < 0) neg++; hits.push([words[i], val]);
    }
    return { score, comparative: words.length ? score / words.length : 0, pos, neg, hits, n: words.length };
  };

  global.Analytics = A;
})(window);
