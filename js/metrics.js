/* Banyan TextLab - scientometric, bibliometric and webometric indicator engine (global SM).
   Every function is pure (docs in, plain objects out) so results can be audited and re-computed independently. */
(function (global) {
  'use strict';
  const SM = {};
  const A = () => global.Analytics;
  const sum = a => a.reduce((s, x) => s + x, 0);
  const mean = a => a.length ? sum(a) / a.length : 0;
  const median = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  SM.sum = sum; SM.mean = mean; SM.median = median;
  SM.groupBy = (arr, f) => { const m = new Map(); arr.forEach(x => { const k = f(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); }); return m; };
  SM.hIndex = c => { const s = [...c].sort((a, b) => b - a); let h = 0; while (h < s.length && s[h] >= h + 1) h++; return h; };
  SM.gIndex = c => { const s = [...c].sort((a, b) => b - a); let g = 0, cum = 0; for (let i = 0; i < s.length; i++) { cum += s[i]; if (cum >= (i + 1) ** 2) g = i + 1; } return g; };
  SM.gini = x => { const s = [...x].sort((a, b) => a - b), n = s.length, t = sum(s); if (!n || !t) return 0; let num = 0; s.forEach((v, i) => { num += (2 * (i + 1) - n - 1) * v; }); return num / (n * t); };
  // complementary error function (Numerical Recipes erfcc, |error| < 1.2e-7) and standard normal tail
  const erfc = x => { const z = Math.abs(x), t = 1 / (1 + 0.5 * z); const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))); return x >= 0 ? r : 2 - r; };
  SM.pNorm2 = z => Math.min(1, erfc(Math.abs(z) / Math.SQRT2));
  /* Mann-Whitney U, two-sided, normal approximation with tie and continuity correction (as scipy method='asymptotic') */
  SM.mannWhitney = (x, y) => {
    const n1 = x.length, n2 = y.length, n = n1 + n2; if (!n1 || !n2) return null;
    const all = x.map(v => [v, 0]).concat(y.map(v => [v, 1])).sort((a, b) => a[0] - b[0]); const rk = new Array(n); let tie = 0;
    for (let i = 0; i < n;) { let j = i; while (j + 1 < n && all[j + 1][0] === all[i][0]) j++; const r = (i + j + 2) / 2, t = j - i + 1; for (let k = i; k <= j; k++) rk[k] = r; tie += t ** 3 - t; i = j + 1; }
    let R1 = 0; all.forEach((a, i) => { if (a[1] === 0) R1 += rk[i]; });
    const U1 = R1 - n1 * (n1 + 1) / 2, mu = n1 * n2 / 2, sd = Math.sqrt(n1 * n2 / 12 * ((n + 1) - tie / (n * (n - 1))));
    const d = U1 - mu, z = sd ? (d - 0.5 * Math.sign(d)) / sd : 0;
    return { U: U1, z, p: SM.pNorm2(z), r: z / Math.sqrt(n), n1, n2, cles: U1 / (n1 * n2) };
  };
  const yrs = docs => docs.map(d => d.year).filter(Boolean);
  SM.refYear = docs => { const y = yrs(docs); return y.length ? Math.max(...y) : new Date().getFullYear(); };

  /* ---------- Growth: AGR, RGR and doubling time (Mahapatra 1985), CAGR ---------- */
  SM.growth = docs => {
    const an = A().annual(docs); if (!an.length) return { rows: [], summary: {} }; let W = 0; const rows = [];
    an.forEach((o, i) => {
      const W1 = W; W += o.n; const prev = i ? an[i - 1].n : null;
      const rgr = i && W1 > 0 ? Math.log(W) - Math.log(W1) : null;
      rows.push({ year: o.year, n: o.n, share: 0, cum: W, lnW: W > 0 ? Math.log(W) : null, agr: prev ? (o.n - prev) / prev * 100 : null, rgr, dt: rgr > 0 ? Math.LN2 / rgr : null, tc: o.cites, cpp: o.n ? o.cites / o.n : 0 });
    });
    rows.forEach(r => { r.share = W ? r.n / W * 100 : 0; });
    const rg = rows.map(r => r.rgr).filter(v => v != null), first = rows.find(r => r.n > 0), last = rows[rows.length - 1], span = last.year - first.year;
    const cagr = span > 0 && first.n > 0 && last.n > 0 ? (Math.pow(last.n / first.n, 1 / span) - 1) * 100 : null;
    const mRGR = rg.length ? mean(rg) : null;
    return { rows, summary: { years: rows.length, total: W, cagr, meanRGR: mRGR, meanDt: mRGR > 0 ? Math.LN2 / mRGR : null, meanAGR: mean(rows.map(r => r.agr).filter(v => v != null && isFinite(v))) } };
  };

  /* ---------- Authorship and collaboration: DC (Subramanyam 1983), CI (Lawani 1980), CC (Ajiferuke et al. 1988), MCC (Savanur & Srikanth 2010) ---------- */
  SM.collab = docs => {
    const D = docs.filter(d => d.authors && d.authors.length), N = D.length; if (!N) return null;
    const f = new Map(); D.forEach(d => { const j = d.authors.length; f.set(j, (f.get(j) || 0) + 1); });
    const Ns = f.get(1) || 0, Nm = N - Ns, sumJ = sum([...f].map(([j, n]) => j * n)), sumInv = sum([...f].map(([j, n]) => n / j));
    const CC = 1 - sumInv / N, A_ = N; // A = N, as in the worked example of Savanur & Srikanth (2010)
    return { N, Ns, Nm, DC: Nm / N, CI: sumJ / N, CC, MCC: A_ > 1 ? A_ / (A_ - 1) * CC : null, authorships: sumJ, sumInv, f: [...f].sort((a, b) => a[0] - b[0]) };
  };
  SM.collabByYear = docs => { const by = new Map(); docs.forEach(d => { if (d.year) { if (!by.has(d.year)) by.set(d.year, []); by.get(d.year).push(d); } }); return [...by].sort((a, b) => a[0] - b[0]).map(([year, ds]) => { const c = SM.collab(ds); return c ? { year, N: c.N, Ns: c.Ns, Nm: c.Nm, authorships: c.authorships, DC: c.DC, CI: c.CI, CC: c.CC, MCC: c.MCC } : null; }).filter(Boolean); };
  SM.authorshipPattern = docs => {
    const c = SM.collab(docs); if (!c) return []; const rows = []; let cum = 0; const cap = 10;
    const m = new Map(); c.f.forEach(([j, n]) => { const k = j >= cap ? cap : j; m.set(k, (m.get(k) || 0) + n); });
    [...m].sort((a, b) => a[0] - b[0]).forEach(([j, n]) => { cum += n; rows.push({ authors: j === cap ? cap + '+' : String(j), j, n, pct: n / c.N * 100, cumPct: cum / c.N * 100, jf: j * n, finv: n / j }); });
    return rows;
  };

  /* ---------- Lotka's law with Pao's (1985) least-squares exponent and Kolmogorov-Smirnov test ---------- */
  SM.lotka = docs => {
    const per = A().count(docs.map(d => d.authors)); const dist = new Map(); for (const n of per.values()) dist.set(n, (dist.get(n) || 0) + 1);
    const pts = [...dist].sort((a, b) => a[0] - b[0]); if (pts.length < 2) return null;
    const X = pts.map(p => Math.log10(p[0])), Y = pts.map(p => Math.log10(p[1])), Np = pts.length;
    const sx = sum(X), sy = sum(Y), sxy = sum(X.map((x, i) => x * Y[i])), sxx = sum(X.map(x => x * x));
    const n = -((Np * sxy - sx * sy) / (Np * sxx - sx * sx));
    const P = 20; let s = 0; for (let x = 1; x <= P - 1; x++) s += 1 / Math.pow(x, n);
    const C = 1 / (s + 1 / ((n - 1) * Math.pow(P, n - 1)) + 1 / (2 * Math.pow(P, n)) + n / (24 * Math.pow(P - 1, n + 1)));
    const tot = sum(pts.map(p => p[1])); let co = 0, ce = 0, Dmax = 0;
    const rows = pts.map(([x, y]) => { const fo = y / tot, fe = C / Math.pow(x, n); co += fo; ce += fe; const D = Math.abs(co - ce); if (D > Dmax) Dmax = D; return { x, y, logx: Math.log10(x), logy: Math.log10(y), fo, fe, cumFo: co, cumFe: ce, D, classic: 6 / (Math.PI ** 2) / (x * x) }; });
    const crit = 1.63 / Math.sqrt(tot);
    return { rows, n, C, Dmax, crit, fits: Dmax < crit, authors: tot };
  };

  /* ---------- Bradford's law: zones and multipliers ---------- */
  SM.bradford = docs => {
    const b = A().bradford(docs); if (!b.length) return null;
    const zones = [1, 2, 3].map(z => { const s = b.filter(x => x.zone === z); return { zone: z, sources: s.length, papers: sum(s.map(x => x.n)) }; });
    const tot = sum(zones.map(z => z.papers)); zones.forEach((z, i) => { z.pct = tot ? z.papers / tot * 100 : 0; z.k = i && zones[i - 1].sources ? z.sources / zones[i - 1].sources : null; });
    const ks = zones.map(z => z.k).filter(v => v != null); const k = ks.length ? mean(ks) : null;
    return { zones, k, expected: k ? [1, k, k * k].map(v => zones[0].sources * v) : null, list: b };
  };

  /* ---------- Citation impact ---------- */
  SM.impact = docs => {
    const c = docs.map(d => d.citations || 0), N = c.length, TC = sum(c), h = SM.hIndex(c), y = yrs(docs), y0 = y.length ? Math.min(...y) : null, ref = SM.refYear(docs);
    const sorted = [...c].sort((a, b) => b - a), hcore = sum(sorted.slice(0, h));
    const cpy = docs.map(d => (d.citations || 0) / Math.max(1, ref - (d.year || ref) + 1));
    return { N, TC, CPP: N ? TC / N : 0, median: median(c), max: N ? sorted[0] : 0, h, g: SM.gIndex(c), i10: c.filter(v => v >= 10).length, m: y0 ? h / (ref - y0 + 1) : null, cited: c.filter(v => v > 0).length, pctCited: N ? c.filter(v => v > 0).length / N * 100 : 0, gini: SM.gini(c), hcoreShare: TC ? hcore / TC * 100 : 0, cpy: mean(cpy), top10: N ? sorted[Math.max(0, Math.ceil(N * 0.1) - 1)] : 0, top1: N ? sorted[Math.max(0, Math.ceil(N * 0.01) - 1)] : 0, refYear: ref, firstYear: y0 };
  };
  SM.citeClasses = docs => { const cls = [[0, 0, '0'], [1, 5, '1–5'], [6, 10, '6–10'], [11, 25, '11–25'], [26, 50, '26–50'], [51, 100, '51–100'], [101, Infinity, '>100']]; const N = docs.length || 1; let cum = 0; return cls.map(([a, b, l]) => { const ds = docs.filter(d => (d.citations || 0) >= a && (d.citations || 0) <= b); cum += ds.length; return { cls: l, n: ds.length, pct: ds.length / N * 100, cumPct: cum / N * 100, tc: sum(ds.map(d => d.citations || 0)) }; }); };
  /* within-dataset normalised citation score: c / mean(c | publication year, document type) */
  SM.ncs = docs => { const g = new Map(); const key = d => (d.year || 0) + '|' + (d.docType || '').toLowerCase(); docs.forEach(d => { const k = key(d); if (!g.has(k)) g.set(k, []); g.get(k).push(d.citations || 0); }); const mu = new Map([...g].map(([k, v]) => [k, mean(v)])); return docs.map(d => { const m = mu.get(key(d)); return m > 0 ? (d.citations || 0) / m : 0; }); };
  SM.entities = (docs, field, top = 20) => {
    const ncs = SM.ncs(docs), ref = SM.refYear(docs), cppAll = docs.length ? sum(docs.map(d => d.citations || 0)) / docs.length : 0, m = new Map();
    docs.forEach((d, i) => { const items = field === 'source' ? (d.source ? [d.source] : []) : [...new Set(d[field] || [])]; items.forEach(x => { if (!m.has(x)) m.set(x, { name: x, n: 0, frac: 0, c: [], ncs: 0, y0: 9999, y1: 0, mcp: 0 }); const o = m.get(x); o.n++; o.frac += field === 'authors' ? 1 / Math.max(1, d.authors.length) : 1 / Math.max(1, items.length); o.c.push(d.citations || 0); o.ncs += ncs[i]; if (d.year) { o.y0 = Math.min(o.y0, d.year); o.y1 = Math.max(o.y1, d.year); } if ((d.countries || []).length > 1) o.mcp++; }); });
    const N = docs.length || 1;
    return [...m.values()].map(o => { const tc = sum(o.c), h = SM.hIndex(o.c); return { name: o.name, n: o.n, share: o.n / N * 100, frac: o.frac, tc, cpp: tc / o.n, h, g: SM.gIndex(o.c), m: o.y0 < 9999 ? h / (ref - o.y0 + 1) : null, i10: o.c.filter(v => v >= 10).length, mncs: o.ncs / o.n, rci: cppAll ? (tc / o.n) / cppAll : null, first: o.y0 < 9999 ? o.y0 : '', last: o.y1 || '', mcp: o.mcp, scp: o.n - o.mcp, mcpPct: o.mcp / o.n * 100 }; }).sort((a, b) => b.n - a.n || b.tc - a.tc || String(a.name).localeCompare(String(b.name))).slice(0, top);
  };
  /* Activity Index (Frame 1977): AI = (n_ip / n_i) / (N_p / N) × 100 over periods */
  SM.periods = (docs, k = 3) => { const y = yrs(docs); if (!y.length) return []; const a = Math.min(...y), b = Math.max(...y), span = b - a + 1, w = Math.max(1, Math.ceil(span / k)); const out = []; for (let s = a; s <= b; s += w) out.push([s, Math.min(b, s + w - 1)]); return out; };
  SM.activityIndex = (docs, field = 'countries', top = 15, k = 3) => {
    const P = SM.periods(docs, k), N = docs.filter(d => d.year).length, Np = P.map(([a, b]) => docs.filter(d => d.year >= a && d.year <= b).length);
    const ents = SM.entities(docs.filter(d => d.year), field, top);
    return { periods: P.map(([a, b]) => a === b ? String(a) : `${a}–${b}`), rows: ents.map(e => { const ds = docs.filter(d => d.year && (field === 'source' ? d.source === e.name : (d[field] || []).includes(e.name))); const ni = ds.length; const nip = P.map(([a, b]) => ds.filter(d => d.year >= a && d.year <= b).length); return { name: e.name, n: ni, nip, ai: nip.map((v, p) => ni && Np[p] ? (v / ni) / (Np[p] / N) * 100 : 0) }; }), Np, N };
  };
  /* Price index (Price 1970) and reference age, when reference years are known */
  SM.priceIndex = docs => {
    const ry = global.A2 && global.A2.refYear ? global.A2.refYear : null; if (!ry) return null; const ages = [];
    docs.forEach(d => { if (!d.year) return; (d.refs || []).forEach(r => { const y = ry(r); if (y && y <= d.year && y > 1500) ages.push(d.year - y); }); });
    if (!ages.length) return null; return { refs: ages.length, price: ages.filter(a => a <= 5).length / ages.length * 100, meanAge: mean(ages), medianAge: median(ages) };
  };
  SM.mainInfo = docs => {
    const o = A().overview(docs), c = SM.collab(docs), refs = sum(docs.map(d => (d.refs || []).length)), kwp = new Set(docs.flatMap(d => (d.indexKeywords || []).map(k => k.toLowerCase()))).size, ref = SM.refYear(docs);
    const g = SM.growth(docs).summary, y = yrs(docs);
    return [
      ['Timespan', o.yMin != null ? `${o.yMin}–${o.yMax}` : 'n/a'], ['Sources (journals, books, etc.)', o.sources], ['Documents', o.docs], ['Compound annual growth rate (%)', g.cagr == null ? 'n/a' : +g.cagr.toFixed(2)],
      ['Average document age (years, to ' + ref + ')', y.length ? +(ref - mean(y)).toFixed(2) : 'n/a'], ['Average citations per document', +o.meanCites.toFixed(2)], ['Total citations', o.totalCites], ['References', refs],
      ['Author keywords (DE)', o.keywords], ['Keywords Plus / index keywords (ID)', kwp], ['Authors', o.authors], ['Author appearances', o.authorAppearances],
      ['Single-authored documents', o.singleAuthored], ['Co-authors per document', +o.coAuthorsPerDoc.toFixed(2)], ['Degree of collaboration (DC)', c ? +c.DC.toFixed(3) : 'n/a'],
      ['International co-authorship (%)', +o.intlCollab.toFixed(2)], ['Countries', o.countries], ['Documents with abstract', o.withAbstract]
    ].map(([k, v]) => ({ k, v, dp: typeof v === 'number' && !Number.isInteger(v) ? (String(v).split('.')[1] || '').length : 0 }));
  };

  /* ---------- Webometrics: open-access status, web hosts, DOI registrants, Wikipedia mentions ---------- */
  SM.oaClass = d => {
    const st = String((d.extra && d.extra.oaStatus) || '').toLowerCase(); if (st) return st;
    const s = String(d.oa || '').toLowerCase(); if (!s) return 'unknown';
    if (/hybrid/.test(s)) return 'hybrid'; if (/gold/.test(s)) return 'gold'; if (/bronze/.test(s)) return 'bronze'; if (/green/.test(s)) return 'green'; if (/diamond/.test(s)) return 'diamond';
    if (/closed|^no$|false|^0$/.test(s)) return 'closed'; if (/open|^yes$|true|^1$|all open access/.test(s)) return 'open (unspecified)'; return 'unknown';
  };
  SM.OA_ORDER = ['gold', 'diamond', 'hybrid', 'bronze', 'green', 'open (unspecified)', 'closed', 'unknown'];
  SM.oa = docs => {
    const cls = docs.map(SM.oaClass), N = docs.length || 1, m = new Map(); cls.forEach((c, i) => { if (!m.has(c)) m.set(c, []); m.get(c).push(docs[i]); });
    const rows = SM.OA_ORDER.filter(k => m.has(k)).map(k => { const ds = m.get(k), cc = ds.map(d => d.citations || 0); return { status: k, n: ds.length, pct: ds.length / N * 100, tc: sum(cc), cpp: mean(cc), median: median(cc) }; });
    const known = cls.filter(c => c !== 'unknown').length, open = cls.filter(c => c !== 'unknown' && c !== 'closed').length;
    const ncs = SM.ncs(docs), oIdx = [], cIdx = []; cls.forEach((c, i) => { if (c === 'closed') cIdx.push(i); else if (c !== 'unknown') oIdx.push(i); });
    const raw = SM.mannWhitney(oIdx.map(i => docs[i].citations || 0), cIdx.map(i => docs[i].citations || 0)), nrm = SM.mannWhitney(oIdx.map(i => ncs[i]), cIdx.map(i => ncs[i]));
    const adv = oIdx.length && cIdx.length ? { open: { n: oIdx.length, cpp: mean(oIdx.map(i => docs[i].citations || 0)), med: median(oIdx.map(i => docs[i].citations || 0)), ncs: mean(oIdx.map(i => ncs[i])) }, closed: { n: cIdx.length, cpp: mean(cIdx.map(i => docs[i].citations || 0)), med: median(cIdx.map(i => docs[i].citations || 0)), ncs: mean(cIdx.map(i => ncs[i])) }, raw, nrm } : null;
    const byYear = new Map(); docs.forEach((d, i) => { if (!d.year) return; if (!byYear.has(d.year)) byYear.set(d.year, new Map()); const b = byYear.get(d.year); b.set(cls[i], (b.get(cls[i]) || 0) + 1); });
    return { rows, known, open, openShare: known ? open / known * 100 : null, adv, byYear: [...byYear].sort((a, b) => a[0] - b[0]), cls };
  };
  SM.host = u => { try { return new URL(u).hostname.replace(/^www\./, '').toLowerCase(); } catch (e) { return ''; } };
  SM.tld = h => { const p = h.split('.'); if (p.length >= 3 && ['ac', 'edu', 'gov', 'org', 'co', 'res', 'nic'].includes(p[p.length - 2]) && p[p.length - 1].length === 2) return '.' + p.slice(-2).join('.'); return p.length > 1 ? '.' + p[p.length - 1] : h; };
  SM.webHosts = docs => {
    const m = new Map(); let withUrl = 0;
    docs.forEach(d => { const ex = d.extra || {}; const urls = [...new Set([ex.oaUrl, ...(ex.hosts || []).map(h => h.url)].filter(Boolean))]; const hs = new Map(); urls.forEach(u => { const h = SM.host(u); if (h) hs.set(h, (ex.hosts || []).find(x => SM.host(x.url) === h)); }); if (hs.size) withUrl++; hs.forEach((loc, h) => { if (!m.has(h)) m.set(h, { host: h, n: 0, tc: 0, type: (loc && loc.type) || '' }); const o = m.get(h); o.n++; o.tc += d.citations || 0; if (!o.type && loc && loc.type) o.type = loc.type; }); });
    const rows = [...m.values()].map(o => ({ ...o, tld: SM.tld(o.host), cpp: o.n ? o.tc / o.n : 0 })).sort((a, b) => b.n - a.n || a.host.localeCompare(b.host));
    const t = new Map(); rows.forEach(r => { if (!t.has(r.tld)) t.set(r.tld, { tld: r.tld, hosts: 0, n: 0 }); const o = t.get(r.tld); o.hosts++; o.n += r.n; });
    return { rows, tlds: [...t.values()].sort((a, b) => b.n - a.n), withUrl };
  };
  SM.doiPrefixes = docs => { const m = new Map(); let n = 0; docs.forEach(d => { const doi = String(d.doi || '').toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//, '').replace(/^doi:/, ''); const mm = doi.match(/^(10\.\d{4,9})\//); if (!mm) return; n++; if (!m.has(mm[1])) m.set(mm[1], { prefix: mm[1], n: 0, tc: 0, pub: new Map() }); const o = m.get(mm[1]); o.n++; o.tc += d.citations || 0; const p = d.publisher || d.source || ''; if (p) o.pub.set(p, (o.pub.get(p) || 0) + 1); }); return { withDoi: n, rows: [...m.values()].map(o => ({ prefix: o.prefix, n: o.n, tc: o.tc, cpp: o.tc / o.n, example: [...o.pub].sort((a, b) => b[1] - a[1]).map(x => x[0])[0] || '' })).sort((a, b) => b.n - a.n) }; };
  SM.cleanDoi = doi => String(doi || '').toLowerCase().trim().replace(/^https?:\/\/(dx\.)?doi\.org\//, '').replace(/^doi:\s*/, '');
  /* live Wikipedia citation lookup (MediaWiki search API, CORS enabled with origin=*) */
  SM.wikipedia = async (docs, n = 100, lang = 'en', onProgress) => {
    const cand = docs.filter(d => SM.cleanDoi(d.doi)).sort((a, b) => (b.citations || 0) - (a.citations || 0)).slice(0, n); const out = []; let done = 0;
    const one = async d => { const doi = SM.cleanDoi(d.doi); const url = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent('insource:"' + doi + '"')}&srlimit=5&srprop=&format=json&origin=*`; let hits = null, pages = []; for (let t = 0; t < 3 && hits == null; t++) { try { const r = await fetch(url); if (r.ok) { const j = await r.json(); hits = (j.query && j.query.searchinfo && j.query.searchinfo.totalhits) || 0; pages = ((j.query && j.query.search) || []).map(s => s.title); } else await new Promise(z => setTimeout(z, 800 * (t + 1))); } catch (e) { await new Promise(z => setTimeout(z, 800 * (t + 1))); } } out.push({ title: d.title, year: d.year, doi, citations: d.citations || 0, wiki: hits, pages: pages.join('; ') }); done++; onProgress && onProgress(done, cand.length); };
    for (let i = 0; i < cand.length; i += 4) await Promise.all(cand.slice(i, i + 4).map(one));
    return out.sort((a, b) => (b.wiki || 0) - (a.wiki || 0) || b.citations - a.citations);
  };
  global.SM = SM;
})(window);
