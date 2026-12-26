/* Banyan TextLab - background compute worker (topic models, document map) */
'use strict';
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

function powerEig(M, n, k, rand) { // symmetric n x n (Float64Array), returns top-k eigvecs/vals
  const A = Float64Array.from(M); const vecs = [], vals = [];
  for (let e = 0; e < k; e++) {
    let v = new Float64Array(n); for (let i = 0; i < n; i++) v[i] = rand() - 0.5;
    let lambda = 0;
    for (let it = 0; it < 200; it++) {
      const w = new Float64Array(n);
      for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < n; j++) s += A[i * n + j] * v[j]; w[i] = s; }
      let norm = 0; for (let i = 0; i < n; i++) norm += w[i] * w[i]; norm = Math.sqrt(norm) || 1;
      for (let i = 0; i < n; i++) w[i] /= norm; lambda = norm; v = w;
    }
    vecs.push(v); vals.push(lambda);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) A[i * n + j] -= lambda * v[i] * v[j];
  }
  return { vecs, vals };
}
function classicalMDS(D, n, rand) {
  if (n < 3) return Array.from({ length: n }, (_, i) => [i, 0]);
  const B = new Float64Array(n * n); const rowM = new Float64Array(n); let all = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const d2 = D[i * n + j] ** 2; B[i * n + j] = d2; rowM[i] += d2 / n; all += d2; }
  all /= n * n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) B[i * n + j] = -0.5 * (B[i * n + j] - rowM[i] - rowM[j] + all);
  const { vecs, vals } = powerEig(B, n, 2, rand);
  return Array.from({ length: n }, (_, i) => [vecs[0][i] * Math.sqrt(Math.max(vals[0], 0)), vecs[1][i] * Math.sqrt(Math.max(vals[1], 0))]);
}
function jsd(p, q) { let s = 0; for (let i = 0; i < p.length; i++) { const m = (p[i] + q[i]) / 2; if (p[i] > 0) s += 0.5 * p[i] * Math.log(p[i] / m); if (q[i] > 0) s += 0.5 * q[i] * Math.log(q[i] / m); } return Math.sqrt(Math.max(s, 0)); }

function topTermsAndExtras(phi, K, V, vocab, docsSets, termFreq, lambda, topN) {
  const totalF = termFreq.reduce((a, b) => a + b, 0) || 1;
  const topics = [];
  for (let k = 0; k < K; k++) {
    const row = phi[k];
    const idx = Array.from({ length: V }, (_, i) => i);
    const rel = idx.map(i => lambda * Math.log(row[i] + 1e-12) + (1 - lambda) * Math.log((row[i] + 1e-12) / ((termFreq[i] / totalF) + 1e-12)));
    idx.sort((a, b) => rel[b] - rel[a]);
    const top = idx.slice(0, topN);
    const byProb = Array.from({ length: V }, (_, i) => i).sort((a, b) => row[b] - row[a]).slice(0, 10);
    // UMass coherence over top-10 probability terms
    let coh = 0, pairs = 0;
    for (let i = 1; i < byProb.length; i++) for (let j = 0; j < i; j++) {
      const wi = byProb[i], wj = byProb[j]; let dj = 0, dij = 0;
      for (const s of docsSets) { if (s.has(wj)) { dj++; if (s.has(wi)) dij++; } }
      if (dj > 0) { coh += Math.log((dij + 1) / dj); pairs++; }
    }
    topics.push({ terms: top.map(i => ({ term: vocab[i], prob: row[i], freq: termFreq[i] })), coherence: pairs ? coh / pairs : 0 });
  }
  return topics;
}

function runLDA(m) {
  const { docs, V, K, iters, alpha, beta, seed } = m; const rand = rng(seed || 42);
  const D = docs.length; const nw = new Int32Array(V * K), nd = new Int32Array(D * K), nwsum = new Int32Array(K), ndsum = new Int32Array(D);
  const z = docs.map(d => new Int32Array(d.length));
  for (let d = 0; d < D; d++) for (let i = 0; i < docs[d].length; i++) { const t = Math.floor(rand() * K); z[d][i] = t; nw[docs[d][i] * K + t]++; nd[d * K + t]++; nwsum[t]++; ndsum[d]++; }
  const p = new Float64Array(K); const Vb = V * beta;
  for (let it = 0; it < iters; it++) {
    for (let d = 0; d < D; d++) {
      const doc = docs[d], zd = z[d], base = d * K;
      for (let i = 0; i < doc.length; i++) {
        const w = doc[i], wb = w * K; let t = zd[i];
        nw[wb + t]--; nd[base + t]--; nwsum[t]--;
        let sum = 0;
        for (let k = 0; k < K; k++) { sum += (nw[wb + k] + beta) / (nwsum[k] + Vb) * (nd[base + k] + alpha); p[k] = sum; }
        const u = rand() * sum; t = 0; while (t < K - 1 && p[t] < u) t++;
        zd[i] = t; nw[wb + t]++; nd[base + t]++; nwsum[t]++;
      }
    }
    if (it % 5 === 0) postMessage({ type: 'progress', value: (it + 1) / iters });
  }
  const phi = []; for (let k = 0; k < K; k++) { const r = new Float64Array(V); for (let w = 0; w < V; w++) r[w] = (nw[w * K + k] + beta) / (nwsum[k] + Vb); phi.push(r); }
  const theta = []; for (let d = 0; d < D; d++) { const r = []; for (let k = 0; k < K; k++) r.push((nd[d * K + k] + alpha) / (ndsum[d] + K * alpha)); theta.push(r); }
  // log-likelihood based perplexity estimate
  let ll = 0, N = 0;
  for (let d = 0; d < D; d++) for (const w of docs[d]) { let s = 0; for (let k = 0; k < K; k++) s += theta[d][k] * phi[k][w]; ll += Math.log(s + 1e-300); N++; }
  return { phi, theta, perplexity: Math.exp(-ll / Math.max(N, 1)) };
}

function runNMF(m) {
  const { rows, V, K, iters, seed } = m; const rand = rng(seed || 7); const D = rows.length; const eps = 1e-9;
  const W = Array.from({ length: D }, () => Float64Array.from({ length: K }, () => rand() + 0.01));
  const H = Array.from({ length: K }, () => Float64Array.from({ length: V }, () => rand() + 0.01));
  for (let it = 0; it < iters; it++) {
    // H update: H *= (W^T X) / (W^T W H)
    const WtX = Array.from({ length: K }, () => new Float64Array(V));
    for (let d = 0; d < D; d++) { const r = rows[d]; for (let j = 0; j < r.i.length; j++) { const c = r.i[j], v = r.v[j]; for (let k = 0; k < K; k++) WtX[k][c] += W[d][k] * v; } }
    const WtW = Array.from({ length: K }, () => new Float64Array(K));
    for (let d = 0; d < D; d++) for (let a = 0; a < K; a++) for (let b = 0; b < K; b++) WtW[a][b] += W[d][a] * W[d][b];
    for (let k = 0; k < K; k++) for (let v = 0; v < V; v++) { let den = 0; for (let j = 0; j < K; j++) den += WtW[k][j] * H[j][v]; H[k][v] *= WtX[k][v] / (den + eps); }
    // W update: W *= (X H^T) / (W H H^T)
    const HHt = Array.from({ length: K }, () => new Float64Array(K));
    for (let a = 0; a < K; a++) for (let b = 0; b < K; b++) { let s = 0; for (let v = 0; v < V; v++) s += H[a][v] * H[b][v]; HHt[a][b] = s; }
    for (let d = 0; d < D; d++) {
      const r = rows[d]; const XHt = new Float64Array(K);
      for (let j = 0; j < r.i.length; j++) { const c = r.i[j], v = r.v[j]; for (let k = 0; k < K; k++) XHt[k] += v * H[k][c]; }
      for (let k = 0; k < K; k++) { let den = 0; for (let j = 0; j < K; j++) den += W[d][j] * HHt[j][k]; W[d][k] *= XHt[k] / (den + eps); }
    }
    if (it % 5 === 0) postMessage({ type: 'progress', value: (it + 1) / iters });
  }
  const phi = H.map(h => { const s = h.reduce((a, b) => a + b, 0) || 1; return Float64Array.from(h, x => x / s); });
  const theta = W.map(w => { const s = w.reduce((a, b) => a + b, 0) || 1; return Array.from(w, x => x / s); });
  return { phi, theta, perplexity: null };
}

function finishTopics(m, res) {
  const { V, K, vocab, termFreq, lambda, topN } = m; const rand = rng(11);
  const docsSets = m.docs ? m.docs.map(d => new Set(d)) : m.rows.map(r => new Set(r.i));
  const topics = topTermsAndExtras(res.phi, K, V, vocab, docsSets, termFreq, lambda, topN);
  const prevalence = new Array(K).fill(0); res.theta.forEach(t => t.forEach((x, k) => prevalence[k] += x));
  const tot = prevalence.reduce((a, b) => a + b, 0) || 1;
  const Dm = new Float64Array(K * K); for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) Dm[i * K + j] = i === j ? 0 : jsd(res.phi[i], res.phi[j]);
  const coords = classicalMDS(Dm, K, rand);
  const sim = []; for (let i = 0; i < K; i++) { const r = []; for (let j = 0; j < K; j++) r.push(1 - Dm[i * K + j]); sim.push(r); }
  return { topics, theta: res.theta, prevalence: prevalence.map(x => x / tot), coords, sim, perplexity: res.perplexity };
}

function runDocMap(m) {
  const { rows, V, k, dims, seed } = m; const rand = rng(seed || 3); const D = rows.length; const P = Math.min(dims || 64, V);
  // sparse random projection (Achlioptas) of L2-normalised TF-IDF
  const R = new Float32Array(V * P); for (let i = 0; i < R.length; i++) { const u = rand(); R[i] = u < 1 / 6 ? 1 : u < 1 / 3 ? -1 : 0; }
  const Y = rows.map(r => { const y = new Float64Array(P); for (let j = 0; j < r.i.length; j++) { const c = r.i[j] * P, v = r.v[j]; for (let p = 0; p < P; p++) y[p] += v * R[c + p]; } let n = 0; for (let p = 0; p < P; p++) n += y[p] * y[p]; n = Math.sqrt(n) || 1; for (let p = 0; p < P; p++) y[p] /= n; return y; });
  postMessage({ type: 'progress', value: 0.3 });
  // k-means++ (cosine on normalised vectors)
  const cent = []; cent.push(Float64Array.from(Y[Math.floor(rand() * D)]));
  while (cent.length < k) {
    const dist = Y.map(y => Math.min(...cent.map(c => { let s = 0; for (let p = 0; p < P; p++) s += (y[p] - c[p]) ** 2; return s; })));
    const tot = dist.reduce((a, b) => a + b, 0); let u = rand() * tot, i = 0; while (i < D - 1 && u > dist[i]) { u -= dist[i]; i++; }
    cent.push(Float64Array.from(Y[i]));
  }
  let lab = new Int32Array(D);
  for (let it = 0; it < 40; it++) {
    let changed = 0;
    for (let d = 0; d < D; d++) { let best = 0, bs = -Infinity; for (let c = 0; c < k; c++) { let s = 0; for (let p = 0; p < P; p++) s += Y[d][p] * cent[c][p]; if (s > bs) { bs = s; best = c; } } if (lab[d] !== best) { lab[d] = best; changed++; } }
    for (let c = 0; c < k; c++) cent[c].fill(0);
    const cnt = new Array(k).fill(0); for (let d = 0; d < D; d++) { cnt[lab[d]]++; for (let p = 0; p < P; p++) cent[lab[d]][p] += Y[d][p]; }
    for (let c = 0; c < k; c++) { let n = 0; for (let p = 0; p < P; p++) n += cent[c][p] ** 2; n = Math.sqrt(n) || 1; for (let p = 0; p < P; p++) cent[c][p] /= n; }
    if (!changed) break;
  }
  postMessage({ type: 'progress', value: 0.7 });
  // PCA to 2D
  const mean = new Float64Array(P); Y.forEach(y => { for (let p = 0; p < P; p++) mean[p] += y[p] / D; });
  const Cv = new Float64Array(P * P); for (const y of Y) for (let a = 0; a < P; a++) { const ya = y[a] - mean[a]; for (let b = a; b < P; b++) Cv[a * P + b] += ya * (y[b] - mean[b]); }
  for (let a = 0; a < P; a++) for (let b = 0; b < a; b++) Cv[a * P + b] = Cv[b * P + a];
  const { vecs } = powerEig(Cv, P, 2, rand);
  const xy = Y.map(y => [0, 1].map(e => { let s = 0; for (let p = 0; p < P; p++) s += (y[p] - mean[p]) * vecs[e][p]; return s; }));
  // cluster labels from mean TF-IDF
  const sums = Array.from({ length: k }, () => new Map());
  rows.forEach((r, d) => { const mp = sums[lab[d]]; for (let j = 0; j < r.i.length; j++) mp.set(r.i[j], (mp.get(r.i[j]) || 0) + r.v[j]); });
  const labels = sums.map(mp => [...mp.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(e => m.vocab[e[0]]));
  return { xy, lab: Array.from(lab), labels };
}

self.onmessage = e => {
  const m = e.data;
  try {
    let out;
    if (m.task === 'lda') out = finishTopics(m, runLDA(m));
    else if (m.task === 'nmf') out = finishTopics(m, runNMF(m));
    else if (m.task === 'docmap') out = runDocMap(m);
    postMessage({ type: 'done', result: out });
  } catch (err) { postMessage({ type: 'error', message: String(err && err.message || err) }); }
};
