/* Banyan TextLab - analytics engine, part 2
   Citation-based science mapping, network centralities, multivariate methods (CA, MDS, hierarchical and k-means clustering),
   corpus-linguistic statistics (collocation, keyness, dispersion), readability, RAKE / YAKE keyword extraction,
   growth (life-cycle) models and near-duplicate detection. Pure JavaScript, no server calls except the optional OpenAlex resolver. */
(function (global) {
  'use strict';
  const A2 = global.A2 = {};
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  A2.rng = rng;

  /* ======================================= references ======================================= */
  const DOI_RE = /10\.\d{4,9}\/[^\s,;]+/i;
  A2.refKey = r => {
    r = String(r || '').trim(); if (!r) return '';
    if (/^W\d+$/.test(r)) return r;
    const m = r.match(DOI_RE); if (m) return 'doi:' + m[0].toLowerCase().replace(/[.)\]]+$/, '');
    return 't:' + r.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 80);
  };
  A2.docKeys = d => { const k = []; if (d.extra && d.extra.oaid) k.push(String(d.extra.oaid).replace('https://openalex.org/', '')); if (d.doi) k.push('doi:' + String(d.doi).toLowerCase()); return k; };
  const meta = () => (S.refMeta = S.refMeta || new Map());
  A2.seedMeta = docs => { const M = meta(); docs.forEach(d => { const m = { ti: d.title, yr: d.year, au: (d.authors[0] || '').split(/[ ,]/)[0], so: d.source, doi: d.doi }; A2.docKeys(d).forEach(k => { if (!M.has(k)) M.set(k, m); }); }); };
  A2.refYear = r => {
    const m0 = meta().get(A2.refKey(r)); if (m0 && m0.yr) return +m0.yr;
    let m = String(r).match(/^[^,]{1,80},\s*((?:1[5-9]|20)\d{2})\s*,/); if (m) return +m[1];
    m = String(r).match(/\(((?:1[5-9]|20)\d{2})[a-z]?\)/); if (m) return +m[1];
    m = String(r).match(/\b((?:1[6-9]|20)\d{2})\b/); return m ? +m[1] : null;
  };
  A2.refAuthor = r => {
    const m0 = meta().get(A2.refKey(r)); if (m0 && m0.au) return m0.au.toUpperCase();
    if (/^W\d+$/.test(r)) return '';
    const seg = String(r).split(',')[0].replace(/\./g, '').trim(); const p = seg.split(/\s+/);
    return p.length ? (p[0] + (p[1] ? ' ' + p[1][0] : '')).toUpperCase() : '';
  };
  A2.refSource = r => {
    const m0 = meta().get(A2.refKey(r)); if (m0 && m0.so) return m0.so.toUpperCase();
    if (/^W\d+$/.test(r)) return '';
    const s = String(r); let m = s.match(/^[^,]{1,80},\s*\d{4}\s*,\s*([^,]+)/); if (m) return m[1].trim().toUpperCase();
    m = s.match(/\(\d{4}\)\s*([^,]+)/); return m ? m[1].trim().toUpperCase() : '';
  };
  A2.refLabel = r => {
    const m0 = meta().get(A2.refKey(r));
    if (m0) return `${m0.au || '?'} (${m0.yr || 'n.d.'}) ${(m0.so || m0.ti || '').slice(0, 40)}`;
    return String(r).length > 70 ? String(r).slice(0, 68) + '…' : String(r);
  };
  A2.refStats = docs => {
    const withRefs = docs.filter(d => d.refs && d.refs.length).length; let total = 0; const uniq = new Set(); let wids = 0;
    docs.forEach(d => (d.refs || []).forEach(r => { total++; const k = A2.refKey(r); uniq.add(k); if (/^W\d+$/.test(k)) wids++; }));
    const M = meta(); let unresolved = 0; uniq.forEach(k => { if (/^W\d+$/.test(k) && !M.has(k)) unresolved++; });
    return { withRefs, total, unique: uniq.size, wids, unresolved };
  };
  /* resolve OpenAlex W-ids (ids.openalex OR filter, 100 per call, 4 parallel) */
  A2.resolveOpenAlex = async (ids, onProg) => {
    const M = meta(); const todo = [...new Set(ids)].filter(k => /^W\d+$/.test(k) && !M.has(k)); let done = 0, got = 0; A2._resolveErr = null;
    const batches = []; for (let i = 0; i < todo.length; i += 100) batches.push(todo.slice(i, i + 100));
    const one = async b => {
      const url = `https://api.openalex.org/works?filter=ids.openalex:${b.join('|')}&per-page=100&select=id,display_name,publication_year,authorships,primary_location,doi&mailto=banyan.textlab@example.org`;
      for (let t = 0; t < 3; t++) { try { const j = await global.Parsers.oaGet(url); (j.results || []).forEach(w => { got++; const id = w.id.replace('https://openalex.org/', ''); const a = (w.authorships || [])[0]; M.set(id, { ti: w.display_name, yr: w.publication_year, au: a ? (a.author.display_name || '').split(' ').slice(-1)[0] : '', so: w.primary_location && w.primary_location.source ? w.primary_location.source.display_name : '', doi: (w.doi || '').replace('https://doi.org/', '') }); }); b.forEach(k => { if (!M.has(k)) M.set(k, { ti: '', yr: null, au: '', so: '' }); }); break; } catch (e) { if (/budget|refused/i.test(e.message)) { if (!A2._resolveErr) { A2._resolveErr = e.message; global.U && U.toast(e.message, 'error'); } break; } await new Promise(r => setTimeout(r, 600 * (t + 1))); } }
      done += b.length; onProg && onProg(done, todo.length);
    };
    for (let i = 0; i < batches.length && !A2._resolveErr; i += 4) await Promise.all(batches.slice(i, i + 4).map(one));
    return got;
  };
  /* reference units for co-citation */
  A2.refUnits = (d, unit) => {
    const out = new Set();
    (d.refs || []).forEach(r => { let k = unit === 'refs' ? A2.refKey(r) : unit === 'sources' ? A2.refSource(r) : A2.refAuthor(r); if (k) out.add(unit === 'refs' ? k : k); });
    return [...out];
  };
  A2.localCitations = docs => {
    const key2doc = new Map(); docs.forEach((d, i) => A2.docKeys(d).forEach(k => key2doc.set(k, i)));
    const lcs = new Float64Array(docs.length), edges = [];
    docs.forEach((d, i) => { const seen = new Set(); (d.refs || []).forEach(r => { const j = key2doc.get(A2.refKey(r)); if (j != null && j !== i && !seen.has(j)) { seen.add(j); lcs[j]++; edges.push([i, j]); } }); });
    return { lcs, edges, key2doc };
  };
  /* Reference Publication Year Spectroscopy (Marx et al., 2014): deviation from 5-year median */
  A2.rpys = (docs, y0, y1) => {
    const cnt = new Map(), refsBy = new Map();
    docs.forEach(d => (d.refs || []).forEach(r => { const y = A2.refYear(r); if (!y || y < y0 || y > y1) return; cnt.set(y, (cnt.get(y) || 0) + 1); const k = A2.refKey(r); if (!refsBy.has(y)) refsBy.set(y, new Map()); const m = refsBy.get(y); m.set(k, (m.get(k) || 0) + 1); }));
    const years = []; for (let y = y0; y <= y1; y++) years.push(y);
    const n = years.map(y => cnt.get(y) || 0);
    const med = years.map((y, i) => { const w = []; for (let k = i - 2; k <= i + 2; k++) w.push(k >= 0 && k < n.length ? n[k] : 0); w.sort((a, b) => a - b); return w[2]; });
    return { years, n, dev: n.map((v, i) => v - med[i]), refsBy };
  };

  /* ========================================= graphs ========================================= */
  A2.adj = (ids, edges) => {
    const idx = new Map(ids.map((x, i) => [x, i])), adj = ids.map(() => []);
    edges.forEach(e => { const a = idx.get(e.a), b = idx.get(e.b); if (a == null || b == null || a === b) return; const w = e.w == null ? 1 : e.w; adj[a].push([b, w]); adj[b].push([a, w]); });
    return { idx, adj };
  };
  A2.centrality = (ids, edges, opts = {}) => {
    const n = ids.length, { adj } = A2.adj(ids, edges);
    const deg = adj.map(a => a.length), str = adj.map(a => a.reduce((s, x) => s + x[1], 0));
    // Brandes betweenness (unweighted shortest paths), closeness (harmonic) from BFS
    const bet = new Float64Array(n), harm = new Float64Array(n), clo = new Float64Array(n); let pathSum = 0, pathCnt = 0, diam = 0;
    const src = n > (opts.maxExact || 1500) ? (() => { const R = rng(opts.seed || 97), a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, opts.maxExact || 1500); })() : [...Array(n).keys()];
    const scale = n / src.length;
    const sigma = new Float64Array(n), dist = new Int32Array(n), delta = new Float64Array(n), P = Array.from({ length: n }, () => []), Q = new Int32Array(n), St = new Int32Array(n);
    for (const s of src) {
      sigma.fill(0); dist.fill(-1); delta.fill(0); P.forEach(p => p.length = 0);
      sigma[s] = 1; dist[s] = 0; let qh = 0, qt = 0, sp = 0; Q[qt++] = s;
      while (qh < qt) { const v = Q[qh++]; St[sp++] = v; for (const [w] of adj[v]) { if (dist[w] < 0) { dist[w] = dist[v] + 1; Q[qt++] = w; } if (dist[w] === dist[v] + 1) { sigma[w] += sigma[v]; P[w].push(v); } } }
      let reach = 0, dsum = 0; for (let i = 0; i < n; i++) if (dist[i] > 0) { harm[s] += 1 / dist[i]; reach++; dsum += dist[i]; if (dist[i] > diam) diam = dist[i]; }
      clo[s] = reach ? (reach / (n - 1)) * (reach / dsum) : 0; pathSum += dsum; pathCnt += reach;
      while (sp > 0) { const w = St[--sp]; for (const v of P[w]) delta[v] += sigma[v] / sigma[w] * (1 + delta[w]); if (w !== s) bet[w] += delta[w]; }
    }
    const norm = n > 2 ? 1 / ((n - 1) * (n - 2)) : 1; // undirected: each pair counted twice
    // eigenvector centrality (power iteration on weighted adjacency)
    let ev = new Float64Array(n).fill(1);
    for (let it = 0; it < 3000; it++) { const nv = new Float64Array(n); for (let i = 0; i < n; i++) for (const [j, w] of adj[i]) nv[i] += w * ev[j]; for (let i = 0; i < n; i++) nv[i] += ev[i]; /* shift A + I: same eigenvectors, no oscillation on bipartite graphs */ const mx = Math.sqrt(nv.reduce((s, x) => s + x * x, 0)) || 1; let diff = 0; for (let i = 0; i < n; i++) { nv[i] /= mx; diff += Math.abs(nv[i] - ev[i]); } ev = nv; if (diff < 1e-13) break; }
    const evMax = Math.max(...ev, 1e-12);
    // local clustering coefficient
    const nb = adj.map(a => new Set(a.map(x => x[0]))); let tri = 0, trip = 0;
    const cc = adj.map((a, i) => { const k = nb[i].size; if (k < 2) return 0; const arr = [...nb[i]]; let t = 0; for (let x = 0; x < arr.length; x++) for (let y = x + 1; y < arr.length; y++) if (nb[arr[x]].has(arr[y])) t++; tri += t; trip += k * (k - 1) / 2; return t / (k * (k - 1) / 2); });
    // components
    const comp = new Int32Array(n).fill(-1); let nc = 0, giant = 0; for (let i = 0; i < n; i++) { if (comp[i] >= 0) continue; let sz = 0; const st = [i]; comp[i] = nc; while (st.length) { const v = st.pop(); sz++; for (const [w] of adj[v]) if (comp[w] < 0) { comp[w] = nc; st.push(w); } } giant = Math.max(giant, sz); nc++; }
    const m = edges.length;
    return {
      nodes: ids.map((id, i) => ({ id, degree: deg[i], strength: str[i], betweenness: bet[i] * scale * norm, closeness: clo[i], harmonic: n > 1 ? harm[i] / (n - 1) : 0, eigenvector: ev[i] / evMax, clustering: cc[i] })),
      stats: { nodes: n, edges: m, density: n > 1 ? 2 * m / (n * (n - 1)) : 0, avgDegree: n ? 2 * m / n : 0, avgPath: pathCnt ? pathSum / pathCnt : 0, diameter: diam, transitivity: trip ? tri / trip : 0, avgClustering: n ? cc.reduce((s, x) => s + x, 0) / n : 0, components: nc, giant, sampled: src.length < n }
    };
  };
  A2.modularity = (ids, edges, comm) => {
    const { adj } = A2.adj(ids, edges); const k = adj.map(a => a.reduce((s, x) => s + x[1], 0)); const m2 = k.reduce((s, x) => s + x, 0); if (!m2) return 0;
    const c = ids.map(id => comm.get(id)); let q = 0; const tot = new Map();
    adj.forEach((a, i) => { for (const [j, w] of a) if (c[i] === c[j]) q += w; tot.set(c[i], (tot.get(c[i]) || 0) + k[i]); });
    let e = 0; tot.forEach(t => { e += (t / m2) ** 2; }); return q / m2 - e;
  };
  /* Fruchterman–Reingold layout with deterministic seed */
  A2.layoutFR = (ids, edges, opt = {}) => {
    const n = ids.length, R = rng(opt.seed || 7), { adj } = A2.adj(ids, edges);
    const X = new Float64Array(n), Y = new Float64Array(n); for (let i = 0; i < n; i++) { const a = 2 * Math.PI * i / Math.max(1, n), r = Math.sqrt(R()); X[i] = r * Math.cos(a); Y[i] = r * Math.sin(a); }
    if (n < 2) return ids.map(() => [0, 0]);
    const k = Math.sqrt(1 / n), iters = opt.iters || (n > 400 ? 150 : 300); let t = 0.1;
    const wmax = Math.max(1e-9, ...edges.map(e => e.w == null ? 1 : e.w));
    for (let it = 0; it < iters; it++) {
      const dx = new Float64Array(n), dy = new Float64Array(n);
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { let ex = X[i] - X[j], ey = Y[i] - Y[j]; let d2 = ex * ex + ey * ey; if (d2 < 1e-12) { ex = (R() - .5) * 1e-3; ey = (R() - .5) * 1e-3; d2 = ex * ex + ey * ey; } const f = k * k / d2; dx[i] += ex * f; dy[i] += ey * f; dx[j] -= ex * f; dy[j] -= ey * f; }
      for (let i = 0; i < n; i++) for (const [j, w] of adj[i]) { if (j < i) continue; const ex = X[i] - X[j], ey = Y[i] - Y[j], d = Math.sqrt(ex * ex + ey * ey) || 1e-6; const f = d / k * (0.3 + 0.7 * w / wmax); dx[i] -= ex * f; dy[i] -= ey * f; dx[j] += ex * f; dy[j] += ey * f; }
      for (let i = 0; i < n; i++) { dx[i] -= X[i] * 0.05; dy[i] -= Y[i] * 0.05; const d = Math.sqrt(dx[i] * dx[i] + dy[i] * dy[i]) || 1e-9; const s = Math.min(d, t) / d; X[i] += dx[i] * s; Y[i] += dy[i] * s; }
      t = Math.max(0.002, t * 0.985);
    }
    return ids.map((_, i) => [X[i], Y[i]]);
  };

  /* ================================= linear algebra & multivariate ================================= */
  A2.jacobi = (M) => { // symmetric eigen decomposition; returns values desc + vectors (columns)
    const n = M.length, a = M.map(r => Float64Array.from(r)), V = Array.from({ length: n }, (_, i) => { const r = new Float64Array(n); r[i] = 1; return r; });
    for (let sweep = 0; sweep < 100; sweep++) {
      let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j]; if (off < 1e-22) break;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
        if (Math.abs(a[p][q]) < 1e-300) continue;
        const th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) { const akp = a[k][p], akq = a[k][q]; a[k][p] = c * akp - s * akq; a[k][q] = s * akp + c * akq; }
        for (let k = 0; k < n; k++) { const apk = a[p][k], aqk = a[q][k]; a[p][k] = c * apk - s * aqk; a[q][k] = s * apk + c * aqk; }
        for (let k = 0; k < n; k++) { const vkp = V[k][p], vkq = V[k][q]; V[k][p] = c * vkp - s * vkq; V[k][q] = s * vkp + c * vkq; }
      }
    }
    const order = [...Array(n).keys()].sort((x, y) => a[y][y] - a[x][x]);
    return { values: order.map(i => a[i][i]), vectors: order.map(i => V.map(r => r[i])) };
  };
  /* Correspondence analysis of a rows × cols count table (dense); returns principal coordinates */
  A2.ca = (N, dims = 2) => {
    const I = N.length, J = N[0].length; let tot = 0; const r = new Float64Array(I), c = new Float64Array(J);
    for (let i = 0; i < I; i++) for (let j = 0; j < J; j++) { tot += N[i][j]; r[i] += N[i][j]; c[j] += N[i][j]; }
    for (let i = 0; i < I; i++) r[i] /= tot; for (let j = 0; j < J; j++) c[j] /= tot;
    const S = Array.from({ length: J }, () => new Float64Array(J)), Z = [];
    for (let i = 0; i < I; i++) { const z = new Float64Array(J); if (r[i] > 0) for (let j = 0; j < J; j++) if (c[j] > 0) z[j] = (N[i][j] / tot - r[i] * c[j]) / Math.sqrt(r[i] * c[j]); Z.push(z); for (let a = 0; a < J; a++) { const za = z[a]; if (!za) continue; const Sa = S[a]; for (let b = a; b < J; b++) Sa[b] += za * z[b]; } }
    for (let a = 0; a < J; a++) for (let b = 0; b < a; b++) S[a][b] = S[b][a];
    const { values, vectors } = A2.jacobi(S.map(x => Array.from(x)));
    const inertia = values.reduce((s, v) => s + Math.max(0, v), 0), K = Math.min(dims, J - 1);
    const sv = values.slice(0, K).map(v => Math.sqrt(Math.max(0, v)));
    const colCoord = [...Array(J).keys()].map(j => sv.map((s, k) => c[j] > 0 ? vectors[k][j] * s / Math.sqrt(c[j]) : 0));
    const rowCoord = Z.map((z, i) => sv.map((s, k) => { if (!(r[i] > 0)) return 0; let x = 0; const v = vectors[k]; for (let j = 0; j < J; j++) x += z[j] * v[j]; return x / Math.sqrt(r[i]); }));
    return { rowCoord, colCoord, eig: values.slice(0, Math.min(10, J - 1)).map(v => Math.max(0, v)), inertia, explained: values.slice(0, Math.min(10, J - 1)).map(v => inertia ? Math.max(0, v) / inertia : 0), rowMass: Array.from(r), colMass: Array.from(c) };
  };
  A2.mds = D => { // classical (Torgerson) MDS
    const n = D.length, B = Array.from({ length: n }, () => new Float64Array(n)); const rm = new Float64Array(n); let gm = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const d2 = D[i][j] ** 2; rm[i] += d2 / n; gm += d2 / (n * n); }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) B[i][j] = -0.5 * (D[i][j] ** 2 - rm[i] - rm[j] + gm);
    const { values, vectors } = A2.jacobi(B.map(x => Array.from(x)));
    const pos = values.filter(v => v > 0).reduce((s, v) => s + v, 0);
    return { coords: [...Array(n).keys()].map(i => [0, 1].map(k => vectors[k][i] * Math.sqrt(Math.max(0, values[k])))), explained: [values[0] / pos, values[1] / pos] };
  };
  /* Lance–Williams agglomerative clustering. method: ward (ward.D2 on Euclidean), average, complete, single */
  A2.hclust = (D, method = 'ward') => {
    const n = D.length; const d = D.map(r => Float64Array.from(r)); if (method === 'ward') for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) d[i][j] = d[i][j] ** 2;
    const active = new Set([...Array(n).keys()]), size = new Array(n).fill(1), id = [...Array(n).keys()], merges = []; let next = n;
    while (active.size > 1) {
      let bi = -1, bj = -1, bd = Infinity; const act = [...active];
      for (let x = 0; x < act.length; x++) for (let y = x + 1; y < act.length; y++) { const i = act[x], j = act[y]; if (d[i][j] < bd) { bd = d[i][j]; bi = i; bj = j; } }
      const ni = size[bi], nj = size[bj];
      merges.push({ a: id[bi], b: id[bj], h: method === 'ward' ? Math.sqrt(Math.max(0, bd)) : bd, size: ni + nj });
      for (const k of active) { if (k === bi || k === bj) continue; const nk = size[k]; let v;
        if (method === 'single') v = Math.min(d[bi][k], d[bj][k]); else if (method === 'complete') v = Math.max(d[bi][k], d[bj][k]);
        else if (method === 'average') v = (ni * d[bi][k] + nj * d[bj][k]) / (ni + nj);
        else v = ((ni + nk) * d[bi][k] + (nj + nk) * d[bj][k] - nk * bd) / (ni + nj + nk);
        d[bi][k] = d[k][bi] = v; }
      active.delete(bj); size[bi] = ni + nj; id[bi] = next++;
    }
    // leaf order + cut
    const kids = new Map(merges.map((m, i) => [n + i, m]));
    const order = []; const walk = x => { if (x < n) { order.push(x); return; } const m = kids.get(x); walk(m.a); walk(m.b); }; if (n) walk(n > 1 ? next - 1 : 0);
    const cut = k => { const lab = new Array(n).fill(0); const roots = [n > 1 ? next - 1 : 0]; while (roots.length < k) { let best = -1, bh = -1; roots.forEach((r, i) => { if (r >= n && kids.get(r).h > bh) { bh = kids.get(r).h; best = i; } }); if (best < 0) break; const m = kids.get(roots[best]); roots.splice(best, 1, m.a, m.b); }
      const leaves = x => x < n ? [x] : [...leaves(kids.get(x).a), ...leaves(kids.get(x).b)]; roots.sort((a, b) => Math.min(...leaves(a).map(l => order.indexOf(l))) - Math.min(...leaves(b).map(l => order.indexOf(l)))).forEach((r, c) => leaves(r).forEach(l => { lab[l] = c; })); return lab; };
    return { merges, order, cut, n };
  };
  A2.dendroLines = (hc) => { // coordinates for a dendrogram (x = leaf position, y = height)
    const n = hc.n, pos = new Map(hc.order.map((l, i) => [l, i])), ht = new Map(), xs = [], ys = [];
    hc.merges.forEach((m, i) => { const id = n + i; const xa = pos.get(m.a), xb = pos.get(m.b), ha = ht.get(m.a) || 0, hb = ht.get(m.b) || 0; xs.push(xa, xa, xb, xb, null); ys.push(ha, m.h, m.h, hb, null); pos.set(id, (xa + xb) / 2); ht.set(id, m.h); });
    return { xs, ys };
  };
  A2.kmeans = (X, k, seed = 11, iters = 100, nInit = 50) => { let best = null; for (let r = 0; r < Math.max(1, nInit); r++) { const m = A2._kmeans1(X, k, seed + 7919 * r, iters); if (!best || m.wss < best.wss - 1e-12) best = m; } best.nInit = nInit; return best; };
  A2._kmeans1 = (X, k, seed = 11, iters = 100) => {
    const R = rng(seed), n = X.length, dim = X[0].length; if (n <= k) return { labels: X.map((_, i) => i), centres: X, wss: 0 };
    const d2 = (a, b) => { let s = 0; for (let t = 0; t < dim; t++) s += (a[t] - b[t]) ** 2; return s; };
    const C = [X[Math.floor(R() * n)].slice()];
    while (C.length < k) { const D = X.map(x => Math.min(...C.map(c => d2(x, c)))); const tot = D.reduce((s, v) => s + v, 0); let u = R() * tot, i = 0; while (i < n - 1 && (u -= D[i]) > 0) i++; C.push(X[i].slice()); }
    let lab = new Array(n).fill(0);
    for (let it = 0; it < iters; it++) { let ch = false; X.forEach((x, i) => { let b = 0, bd = Infinity; C.forEach((c, j) => { const v = d2(x, c); if (v < bd) { bd = v; b = j; } }); if (lab[i] !== b) { lab[i] = b; ch = true; } });
      for (let j = 0; j < k; j++) { const m = X.filter((_, i) => lab[i] === j); if (m.length) for (let t = 0; t < dim; t++) C[j][t] = m.reduce((s, x) => s + x[t], 0) / m.length; } if (!ch && it) break; }
    const wss = X.reduce((s, x, i) => s + d2(x, C[lab[i]]), 0);
    return { labels: lab, centres: C, wss };
  };
  A2.pearson = (a, b) => { const n = a.length; let ma = 0, mb = 0; for (let i = 0; i < n; i++) { ma += a[i]; mb += b[i]; } ma /= n; mb /= n; let sab = 0, sa = 0, sb = 0; for (let i = 0; i < n; i++) { const x = a[i] - ma, y = b[i] - mb; sab += x * y; sa += x * x; sb += y * y; } return sa && sb ? sab / Math.sqrt(sa * sb) : 0; };
  /* regularised incomplete beta (Numerical Recipes) for t- and F-distribution p-values */
  const lgamma = x => { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5]; let y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t); let s = 1.000000000190015; for (const v of c) s += v / ++y; return -t + Math.log(2.5066282746310005 * s / x); };
  const betacf = (a, b, x) => { let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap; if (Math.abs(d) < 1e-30) d = 1e-30; d = 1 / d; let h = d; for (let m = 1; m <= 200; m++) { const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2)); d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; h *= d * c; aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2)); d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 3e-12) break; } return h; };
  A2.ibeta = (x, a, b) => { if (x <= 0) return 0; if (x >= 1) return 1; const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x)); return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b; };
  A2.pT = (r, n) => { if (n < 3) return 1; const df = n - 2, t = Math.abs(r) * Math.sqrt(df / Math.max(1e-15, 1 - r * r)); return A2.ibeta(df / (df + t * t), df / 2, 0.5); };
  const erfc = x => { const z = Math.abs(x), t = 1 / (1 + 0.5 * z); const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))); return x >= 0 ? r : 2 - r; };
  A2.pChi1 = x => x <= 0 ? 1 : A2.igammaQ(0.5, x / 2);
  A2.pChi = (x, df) => x <= 0 ? 1 : A2.igammaQ(df / 2, x / 2);
  /* upper regularised gamma Q(a, x) evaluated directly (continued fraction) so that very small p-values are not lost to cancellation */
  A2.igammaQ = (a, x) => { if (x <= 0) return 1; if (x < a + 1) return 1 - A2.igamma(a, x); let b = x + 1 - a, c = 1 / 1e-300, d = 1 / b, h = d; for (let i = 1; i < 1000; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300; c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-15) break; } return Math.exp(-x + a * Math.log(x) - lgamma(a)) * h; };
  /* multiple-testing adjustment: Benjamini-Hochberg (false discovery rate) or Holm (family-wise error) */
  A2.padjust = (ps, method = 'BH') => { const m = ps.length, o = ps.map((p, i) => [p, i]).sort((a, b) => a[0] - b[0]), q = new Array(m);
    if (method === 'holm') { let run = 0; o.forEach(([p, i], k) => { run = Math.max(run, Math.min(1, (m - k) * p)); q[i] = run; }); }
    else { let run = 1; for (let k = m - 1; k >= 0; k--) { const [p, i] = o[k]; run = Math.min(run, p * m / (k + 1)); q[i] = Math.min(1, run); } }
    return q; };
  /* ranks with average ties, and Spearman's rho (Pearson r of ranks) */
  A2.ranks = a => { const o = a.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]), r = new Array(a.length); for (let i = 0; i < o.length;) { let j = i; while (j + 1 < o.length && o[j + 1][0] === o[i][0]) j++; for (let k = i; k <= j; k++) r[o[k][1]] = (i + j + 2) / 2; i = j + 1; } return r; };
  A2.spearman = (a, b) => A2.pearson(A2.ranks(a), A2.ranks(b));
  A2.igamma = (a, x) => { if (x < a + 1) { let sum = 1 / a, del = sum, ap = a; for (let n = 0; n < 500; n++) { ap++; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-14) break; } return sum * Math.exp(-x + a * Math.log(x) - lgamma(a)); } let b = x + 1 - a, c = 1 / 1e-30, d = 1 / b, h = d; for (let i = 1; i < 500; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-30) d = 1e-30; c = b + an / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-14) break; } return 1 - Math.exp(-x + a * Math.log(x) - lgamma(a)) * h; };

  /* ================================== corpus linguistics ================================== */
  const xlx = (o, e) => o > 0 ? o * Math.log(o / e) : 0;
  A2.g2x2 = (a, b, c, d) => { const N = a + b + c + d; const E = [(a + b) * (a + c) / N, (a + b) * (b + d) / N, (c + d) * (a + c) / N, (c + d) * (b + d) / N]; return 2 * (xlx(a, E[0]) + xlx(b, E[1]) + xlx(c, E[2]) + xlx(d, E[3])); };
  /* collocates of a node word within ±L tokens inside text segments (stop-words removed) */
  A2.collocates = (segsList, node, L = 5, minO = 2) => {
    const f = new Map(); let N = 0; const O = new Map(); let fn = 0;
    for (const segs of segsList) for (const seg of segs) { N += seg.length; for (let i = 0; i < seg.length; i++) { f.set(seg[i], (f.get(seg[i]) || 0) + 1); if (seg[i] !== node) continue; fn++; for (let k = Math.max(0, i - L); k <= Math.min(seg.length - 1, i + L); k++) { if (k === i) continue; O.set(seg[k], (O.get(seg[k]) || 0) + 1); } } }
    const span = 2 * L, out = [];
    for (const [c, o] of O) { if (o < minO || c === node) continue; const fc = f.get(c), E = fn * fc * span / N; const a = o, b = Math.max(0, fn * span - o), cc = Math.max(0, fc - o), d = Math.max(0, N - a - b - cc);
      out.push({ term: c, O: o, fc, E, MI: Math.log2(o / E), T: (o - E) / Math.sqrt(o), logDice: 14 + Math.log2(2 * o / (fn + fc)), Dice: 2 * o / (fn + fc), G2: A2.g2x2(a, b, cc, d) }); }
    return { rows: out, N, fn };
  };
  /* keyness of target vs reference corpus (Rayson & Garside 2000 log-likelihood; Hardie 2014 Log Ratio; Gabrielatos & Marchi %DIFF) */
  A2.keyness = (fa, fb, minF = 3) => {
    let NA = 0, NB = 0; fa.forEach(v => { NA += v; }); fb.forEach(v => { NB += v; });
    const terms = new Set([...fa.keys(), ...fb.keys()]), out = [];
    for (const t of terms) { const a = fa.get(t) || 0, b = fb.get(t) || 0; if (a + b < minF) continue;
      const E1 = NA * (a + b) / (NA + NB), E2 = NB * (a + b) / (NA + NB), G2 = 2 * (xlx(a, E1) + xlx(b, E2));
      const chi = (a - E1) ** 2 / E1 + (b - E2) ** 2 / E2 + ((NA - a) - (NA - E1)) ** 2 / (NA - E1) + ((NB - b) - (NB - E2)) ** 2 / (NB - E2);
      const na = a / NA, nb = b / NB, LR = Math.log2(((a || 0.5) / NA) / ((b || 0.5) / NB));
      out.push({ term: t, a, b, pmA: na * 1e6, pmB: nb * 1e6, G2: G2 * (na >= nb ? 1 : -1), absG2: G2, LR, diff: nb ? (na - nb) / nb * 100 : Infinity, chi2: chi, BIC: G2 - Math.log(NA + NB), p: A2.pChi1(G2), side: na >= nb ? 'A' : 'B' }); }
    return { rows: out, NA, NB };
  };
  /* Juilland's D and Gries' DP over corpus parts */
  A2.dispersion = (partCounts, partSizes) => {
    const n = partSizes.length, S = partSizes.reduce((s, x) => s + x, 0), f = partCounts.reduce((s, x) => s + x, 0);
    const p = partCounts.map((v, i) => partSizes[i] ? v / partSizes[i] : 0), m = p.reduce((s, x) => s + x, 0) / n; const sd = Math.sqrt(p.reduce((s, x) => s + (x - m) ** 2, 0) / n);
    const D = m > 0 && n > 1 ? 1 - (sd / m) / Math.sqrt(n - 1) : 0;
    const dp = f ? 0.5 * partCounts.reduce((s, v, i) => s + Math.abs(v / f - partSizes[i] / S), 0) : 1; const minS = Math.min(...partSizes.map(x => x / S));
    return { D, DP: dp, DPnorm: dp / (1 - minS), range: partCounts.filter(x => x > 0).length };
  };
  /* readability (English formulas) */
  const syl = w => { w = w.toLowerCase().replace(/[^a-z]/g, ''); if (!w) return 0; if (w.length <= 3) return 1; w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, ''); const m = w.match(/[aeiouy]{1,2}/g); return Math.max(1, m ? m.length : 1); };
  A2.syllables = syl;
  A2.readability = text => {
    const t = String(text || '').replace(/\s+/g, ' ').trim(); if (!t) return null;
    const sents = Math.max(1, (t.match(/[.!?]+(\s|$)/g) || []).length), words = t.match(/[A-Za-z][A-Za-z'’-]*/g) || []; const W = words.length; if (W < 10) return null;
    let sy = 0, poly = 0, letters = 0; words.forEach(w => { const s = syl(w); sy += s; if (s >= 3) poly++; letters += w.replace(/[^A-Za-z]/g, '').length; });
    const chars = (t.match(/[A-Za-z0-9]/g) || []).length;
    return { words: W, sentences: sents, FRE: 206.835 - 1.015 * W / sents - 84.6 * sy / W, FKGL: 0.39 * W / sents + 11.8 * sy / W - 15.59, Fog: 0.4 * (W / sents + 100 * poly / W), SMOG: 1.043 * Math.sqrt(poly * 30 / sents) + 3.1291, CLI: 0.0588 * (letters / W * 100) - 0.296 * (sents / W * 100) - 15.8, ARI: 4.71 * chars / W + 0.5 * W / sents - 21.43 };
  };
  /* RAKE (Rose et al., 2010) at corpus level */
  A2.rake = (texts, stop, opt = {}) => {
    const minF = opt.minFreq || 2, maxW = opt.maxWords || 4; const phr = new Map(), wf = new Map(), wd = new Map();
    texts.forEach(tx => { String(tx).toLowerCase().split(/[.,;:!?()[\]{}"“”‘’'\/\\|–—\n\r\t]+|\s-\s/).forEach(chunk => { let cur = []; const flush = () => { if (cur.length && cur.length <= maxW) { const p = cur.join(' '); phr.set(p, (phr.get(p) || 0) + 1); cur.forEach(w => { wf.set(w, (wf.get(w) || 0) + 1); wd.set(w, (wd.get(w) || 0) + cur.length); }); } cur = []; };
      chunk.split(/\s+/).forEach(w => { w = w.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, ''); if (!w || stop.has(w) || /^\d+$/.test(w) || w.length < 2) flush(); else cur.push(w); }); flush(); }); });
    const out = []; for (const [p, f] of phr) { if (f < minF) continue; const ws = p.split(' '); out.push({ phrase: p, freq: f, words: ws.length, score: ws.reduce((s, w) => s + wd.get(w) / wf.get(w), 0) }); }
    return out.sort((a, b) => b.score - a.score || b.freq - a.freq);
  };
  /* YAKE! (Campos et al., 2020) single-document statistical features; aggregated across documents */
  A2.yakeDoc = (text, stop, opt = {}) => {
    const sents = String(text || '').split(/(?<=[.!?])\s+/).filter(Boolean); const tf = new Map(), tfU = new Map(), tfA = new Map(), pos = new Map(), sentsOf = new Map(), left = new Map(), right = new Map(); const tokS = [];
    sents.forEach((s, si) => { const toks = s.split(/\s+/).map(w => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')).filter(Boolean); tokS.push(toks);
      toks.forEach((w, i) => { const l = w.toLowerCase(); tf.set(l, (tf.get(l) || 0) + 1); if (/^\p{Lu}/u.test(w) && i > 0) tfU.set(l, (tfU.get(l) || 0) + 1); if (w.length > 1 && w === w.toUpperCase() && /\p{L}/u.test(w)) tfA.set(l, (tfA.get(l) || 0) + 1); if (!pos.has(l)) pos.set(l, []); pos.get(l).push(si); if (!sentsOf.has(l)) sentsOf.set(l, new Set()); sentsOf.get(l).add(si);
        const W = 2; for (let k = Math.max(0, i - W); k < i; k++) { const o = toks[k].toLowerCase(); if (!left.has(l)) left.set(l, new Set()); left.get(l).add(o); if (!right.has(o)) right.set(o, new Set()); right.get(o).add(l); } }); });
    const vals = [...tf.entries()].filter(([w]) => !stop.has(w)).map(x => x[1]); if (!vals.length) return [];
    const mean = vals.reduce((s, x) => s + x, 0) / vals.length, sd = Math.sqrt(vals.reduce((s, x) => s + (x - mean) ** 2, 0) / vals.length), maxTF = Math.max(...vals), NS = Math.max(1, sents.length);
    const Sw = new Map();
    for (const [w, f] of tf) { const Tcase = Math.max(tfU.get(w) || 0, tfA.get(w) || 0) / (1 + Math.log(f)); const ps = pos.get(w).slice().sort((a, b) => a - b); const med = ps[Math.floor(ps.length / 2)]; const Tpos = Math.log(3 + med); const Tnorm = f / (mean + sd); const Trel = 1 + ((left.get(w) ? left.get(w).size : 0) + (right.get(w) ? right.get(w).size : 0)) / (2 * f) * (f / maxTF); const Tsent = sentsOf.get(w).size / NS; Sw.set(w, (Tpos * Trel) / (Tcase + Tnorm / Trel + Tsent / Trel)); }
    const cand = new Map(); const maxN = opt.maxN || 3;
    tokS.forEach(toks => { const l = toks.map(w => w.toLowerCase()); for (let i = 0; i < l.length; i++) for (let n = 1; n <= maxN && i + n <= l.length; n++) { const g = l.slice(i, i + n); if (stop.has(g[0]) || stop.has(g[n - 1]) || g.some(w => /^\d+$/.test(w) || w.length < 2)) continue; const k = g.join(' '); cand.set(k, (cand.get(k) || 0) + 1); } });
    const out = []; for (const [k, f] of cand) { const ws = k.split(' '); let prod = 1, sum = 0; ws.forEach(w => { if (stop.has(w)) return; const s = Sw.get(w) || 1; prod *= s; sum += s; }); out.push({ kw: k, score: prod / (f * (1 + sum)), tf: f }); }
    return out.sort((a, b) => a.score - b.score);
  };
  /* logistic growth model of cumulative output with forecast (life-cycle analysis) */
  A2.logistic = (years, annual, horizon = 10) => {
    const cum = []; annual.reduce((s, v, i) => (cum[i] = s + v), 0); const n = years.length, last = cum[n - 1]; if (n < 4 || last <= 0) return null;
    let best = null;
    for (let g = 0; g < 400; g++) { const K = last * (1.0005 + Math.pow(10, g / 400 * 1.7) - 1); const pts = cum.map((c, i) => [years[i], c]).filter(p => p[1] > 0 && p[1] < K); if (pts.length < 3) continue;
      const xs = pts.map(p => p[0]), ys = pts.map(p => Math.log(K / p[1] - 1)); const mx = xs.reduce((s, x) => s + x, 0) / xs.length, my = ys.reduce((s, y) => s + y, 0) / ys.length; let sxy = 0, sxx = 0; xs.forEach((x, i) => { sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) ** 2; }); const slope = sxy / sxx; const r = -slope; if (!(r > 0)) continue; const t0 = mx + my / r;
      const f = t => K / (1 + Math.exp(-r * (t - t0))); const sse = cum.reduce((s, c, i) => s + (c - f(years[i])) ** 2, 0); if (!best || sse < best.sse) best = { K, r, t0, sse, f }; }
    if (!best) return null;
    { // Levenberg–Marquardt refinement of the non-linear least-squares fit (K, r, t0)
      let K = best.K, r = best.r, t0 = best.t0, lam = 1e-3; const sseOf = (K, r, t0) => cum.reduce((s, c, i) => s + (c - K / (1 + Math.exp(-r * (years[i] - t0)))) ** 2, 0); let sse = sseOf(K, r, t0);
      for (let it = 0; it < 200; it++) {
        const JtJ = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], Jtr = [0, 0, 0];
        years.forEach((t, i) => { const e = Math.exp(-r * (t - t0)), d = 1 + e, f = K / d, J = [1 / d, K * (t - t0) * e / (d * d), -K * r * e / (d * d)], res = cum[i] - f; for (let a = 0; a < 3; a++) { Jtr[a] += J[a] * res; for (let b = 0; b < 3; b++) JtJ[a][b] += J[a] * J[b]; } });
        const M = JtJ.map((row, a) => row.map((v, b) => v + (a === b ? lam * (v || 1) : 0))); const det3 = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]); const D = det3(M); if (!isFinite(D) || Math.abs(D) < 1e-300) break;
        const step = [0, 1, 2].map(k => det3(M.map((row, a) => row.map((v, b) => b === k ? Jtr[a] : v))) / D);
        const nK = K + step[0], nr = r + step[1], nt = t0 + step[2]; const ns = nK > last * 0.999 && nr > 0 ? sseOf(nK, nr, nt) : Infinity;
        if (ns < sse) { const conv = (sse - ns) <= 1e-12 * Math.max(1, sse); K = nK; r = nr; t0 = nt; sse = ns; lam = Math.max(1e-9, lam / 10); if (conv) break; } else { lam *= 10; if (lam > 1e8) break; }
      }
      if (sse < best.sse) best = { K, r, t0, sse, f: t => K / (1 + Math.exp(-r * (t - t0))) };
    }
    const mc = cum.reduce((s, x) => s + x, 0) / n, sst = cum.reduce((s, c) => s + (c - mc) ** 2, 0);
    const fy = []; for (let y = years[0]; y <= years[n - 1] + horizon; y++) fy.push(y);
    // exponential model of annual output for comparison
    const pos = annual.map((v, i) => [years[i], v]).filter(p => p[1] > 0); const ex = pos.map(p => p[0]), ey = pos.map(p => Math.log(p[1])); const emx = ex.reduce((s, x) => s + x, 0) / ex.length, emy = ey.reduce((s, x) => s + x, 0) / ey.length; let a1 = 0, a2 = 0; ex.forEach((x, i) => { a1 += (x - emx) * (ey[i] - emy); a2 += (x - emx) ** 2; }); const eb = a1 / a2, ea = emy - eb * emx;
    const annualFit = fy.map(y => best.f(y) - best.f(y - 1));
    const ssA = annual.reduce((s, v, i) => s + (v - annualFit[i]) ** 2, 0), mA = annual.reduce((s, v) => s + v, 0) / n, sstA = annual.reduce((s, v) => s + (v - mA) ** 2, 0);
    const expFit = years.map(y => Math.exp(ea + eb * y)); const ssE = annual.reduce((s, v, i) => s + (v - expFit[i]) ** 2, 0);
    return { K: best.K, r: best.r, t0: best.t0, R2: 1 - best.sse / sst, R2annual: 1 - ssA / sstA, R2exp: 1 - ssE / sstA, growthExp: Math.exp(eb) - 1, doubling: eb > 0 ? Math.log(2) / eb : null, dt: Math.log(81) / best.r, t10: best.t0 - Math.log(9) / best.r, t90: best.t0 + Math.log(9) / best.r, cum, fy, cumFit: fy.map(best.f), annualFit, expFit, share: last / best.K };
  };
  /* MinHash LSH near-duplicate detection on word 3-shingles */
  A2.nearDuplicates = (texts, thr = 0.8) => {
    const H = 64, B = 16, Rw = 4, R = rng(3); const ca = Array.from({ length: H }, () => (R() * 0xFFFFFFFF) >>> 0 | 1), cb = Array.from({ length: H }, () => (R() * 0xFFFFFFFF) >>> 0);
    const hashStr = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
    const sh = texts.map(t => { const w = String(t).toLowerCase().match(/[\p{L}\p{N}]+/gu) || []; const s = new Set(); for (let i = 0; i + 2 < w.length; i++) s.add(hashStr(w[i] + ' ' + w[i + 1] + ' ' + w[i + 2])); return s; });
    const buckets = new Map(), cand = new Set();
    sh.forEach((s, di) => { if (s.size < 5) return; const sig = new Uint32Array(H).fill(0xFFFFFFFF); for (const x of s) for (let h = 0; h < H; h++) { const v = (Math.imul(ca[h], x) + cb[h]) >>> 0; if (v < sig[h]) sig[h] = v; }
      for (let b = 0; b < B; b++) { const k = b + ':' + Array.from(sig.subarray(b * Rw, b * Rw + Rw)).join(','); const arr = buckets.get(k); if (arr) { arr.forEach(o => cand.add(o < di ? o + ',' + di : di + ',' + o)); if (arr.length < 50) arr.push(di); } else buckets.set(k, [di]); } });
    const out = []; for (const c of cand) { const [i, j] = c.split(',').map(Number); const a = sh[i], b = sh[j]; let inter = 0; const [sm, lg] = a.size < b.size ? [a, b] : [b, a]; for (const x of sm) if (lg.has(x)) inter++; const J = inter / (a.size + b.size - inter); if (J >= thr) out.push({ i, j, J }); }
    return out.sort((x, y) => y.J - x.J);
  };
  /* KH Coder-style coding rules: "Code name: term1 | term2 & term3 | \"exact phrase\"" ; & binds tighter than | ; ! negates */
  A2.parseCodes = txt => String(txt || '').split(/\n/).map(l => l.trim()).filter(l => l && l.includes(':') && !l.startsWith('#')).map(l => { const i = l.indexOf(':'); const name = l.slice(0, i).replace(/^\*/, '').trim(); const ors = l.slice(i + 1).split('|').map(o => o.split('&').map(t => t.trim().toLowerCase()).filter(Boolean)).filter(a => a.length); return { name, ors }; }).filter(c => c.name && c.ors.length);
  const _reC = new Map();
  const _termRe = term => { let re = _reC.get(term); if (!re) { re = new RegExp('(^|[^\\p{L}\\p{N}])' + term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\*/g, '[\\p{L}\\p{N}]*') + '($|[^\\p{L}\\p{N}])', 'u'); if (_reC.size > 5000) _reC.clear(); _reC.set(term, re); } return re; };
  A2.codeIndex = text => { const t = String(text || '').toLowerCase(); return { text: t, toks: new Set(t.split(/[^\p{L}\p{N}]+/u).filter(Boolean)) }; };
  const _hit = (ix, term) => {
    if (/^[\p{L}\p{N}]+$/u.test(term)) return ix.toks.has(term);
    if (/^[\p{L}\p{N}]+\*$/u.test(term)) { const st = term.slice(0, -1); for (const w of ix.toks) if (w.startsWith(st)) return true; return false; }
    const lit = term.replace(/\*/g, ''); if (lit && !ix.text.includes(lit.split(/\s+/)[0])) return false;
    return _termRe(term).test(ix.text);
  };
  A2.codeMatch = (text, code) => { const ix = typeof text === 'string' ? A2.codeIndex(text) : text; return code.ors.some(and => and.every(t => { const neg = t.startsWith('!'); const term = (neg ? t.slice(1) : t).replace(/^"|"$/g, ''); const hit = _hit(ix, term); return neg ? !hit : hit; })); };
  A2.chiTable = (T) => { // T rows × cols; returns chi2, df, p, adjusted standardised residuals
    const R = T.length, C = T[0].length, rs = T.map(r => r.reduce((s, x) => s + x, 0)), cs = T[0].map((_, j) => T.reduce((s, r) => s + r[j], 0)), N = rs.reduce((s, x) => s + x, 0); let chi = 0;
    const res = T.map((r, i) => r.map((o, j) => { const e = rs[i] * cs[j] / N; if (e > 0) chi += (o - e) ** 2 / e; const v = e * (1 - rs[i] / N) * (1 - cs[j] / N); return v > 0 ? (o - e) / Math.sqrt(v) : 0; }));
    let small = 0, cells = 0, minE = Infinity; rs.forEach(r => cs.forEach(c => { const e = r * c / N; cells++; if (e < 5) small++; if (e < minE) minE = e; }));
    const df = (R - 1) * (C - 1); return { chi, df, p: A2.pChi(chi, df), res, N, minE, smallShare: cells ? small / cells : 0, cochranOK: minE >= 1 && small / cells <= 0.2, V: Math.sqrt(chi / (N * Math.max(1, Math.min(R, C) - 1))) };
  };
})(window);
