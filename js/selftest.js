/* Banyan TextLab - accuracy self-test.
   Recomputes every scientometric indicator on the bundled demo corpus in an isolated copy (the user's loaded data are never touched)
   and compares it with independent reference values produced outside the application (Python: NumPy, SciPy, colorspacious).
   The same engine runs in the browser (Output > Accuracy self-test) and from the command line (node tests/run_tests.mjs). */
(function (global) {
  'use strict';
  const dedupKey = d => d.doi ? 'doi:' + d.doi : 't:' + (d.title || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '').slice(0, 400) + ':' + (d.year || '');

  /* Same preparation as U.loadRecords with default settings (duplicate merging on, no filters). */
  function prepare(records) {
    const seen = new Set(); const out = records.filter(d => { const k = dedupKey(d); if (seen.has(k)) return false; seen.add(k); return true; });
    out.forEach((d, i) => { d._i = i; }); return out;
  }

  function compute(SM, docs) {
    return { growth: SM.growth(docs), collab: SM.collab(docs), collabByYear: SM.collabByYear(docs), lotka: SM.lotka(docs), bradford: SM.bradford(docs), impact: SM.impact(docs),
      ai: SM.activityIndex(docs, 'countries', 15, 3), oa: SM.oa(docs), au: SM.entities(docs, 'authors', 50), ncs: SM.ncs(docs) };
  }

  /* Each reference check is mapped to the application value it audits. Keyed lists are aligned by name, not by position. */
  const byKey = (rows, k, keys, f) => { const m = new Map(rows.map(r => [r[k], r])); return keys.map(x => m.has(x) ? f(m.get(x)) : undefined); };
  const GET = {
    'Annual output n_t': r => r.growth.rows.map(x => x.n),
    'Cumulative W_t': r => r.growth.rows.map(x => x.cum),
    'RGR = ln W_t - ln W_(t-1)': r => r.growth.rows.map(x => x.rgr),
    'Doubling time Dt = 0.693/RGR': r => r.growth.rows.map(x => x.dt),
    'AGR (%)': r => r.growth.rows.map(x => x.agr),
    'CAGR (%)': r => r.growth.summary.cagr,
    'Degree of collaboration DC': r => r.collab.DC,
    'Collaborative index CI': r => r.collab.CI,
    'Collaborative coefficient CC': r => r.collab.CC,
    'Modified CC (A = N)': r => r.collab.MCC,
    'DC by year': (r, c) => byKey(r.collabByYear, 'year', c.keys, x => x.DC),
    'Lotka exponent n (Pao)': r => r.lotka.n,
    'Lotka constant C': r => r.lotka.C,
    'KS D max': r => r.lotka.Dmax,
    'KS critical 1.63/sqrt(N)': r => r.lotka.crit,
    'Bradford sources per zone': r => r.bradford.zones.map(z => z.sources),
    'Bradford papers per zone': r => r.bradford.zones.map(z => z.papers),
    'Bradford multiplier k (mean)': r => r.bradford.k,
    'Total citations TC': r => r.impact.TC,
    'CPP': r => r.impact.CPP,
    'Median citations': r => r.impact.median,
    'h-index': r => r.impact.h,
    'g-index': r => r.impact.g,
    'i10-index': r => r.impact.i10,
    'm-quotient': r => r.impact.m,
    'Gini coefficient of citations': r => r.impact.gini,
    '% cited': r => r.impact.pctCited,
    'Top 10% citation threshold': r => r.impact.top10,
    'Author TP (top 20)': (r, c) => byKey(r.au, 'name', c.keys, x => x.n),
    'Author h-index (top 20)': (r, c) => byKey(r.au, 'name', c.keys, x => x.h),
    'Author MNCS (top 20)': (r, c) => byKey(r.au, 'name', c.keys, x => x.mncs),
    'Author RCI (top 20)': (r, c) => byKey(r.au, 'name', c.keys, x => x.rci),
    'Author fractional count (top 20)': (r, c) => byKey(r.au, 'name', c.keys, x => x.frac),
    'Activity Index (all countries x periods)': (r, c) => c.keys.flatMap(k => { const row = r.ai.rows.find(x => x.name === k); return row ? row.ai : [undefined]; }),
    'Mann-Whitney U (open vs closed)': r => r.oa.adv.raw.U,
    'Mann-Whitney p (two-sided)': r => r.oa.adv.raw.p,
    'Mann-Whitney U (normalised scores)': r => r.oa.adv.nrm.U,
    'Mann-Whitney p (normalised)': r => r.oa.adv.nrm.p,
    'OA status counts': (r, c) => byKey(r.oa.rows, 'status', c.keys, x => x.n)
  };

  const near = (a, b, tol) => (a == null && b == null) || (Number.isFinite(a) && b != null && Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)));
  function compare(got, exp, tol) {
    if (Array.isArray(exp)) {
      if (!Array.isArray(got) || got.length !== exp.length) return { pass: false, dev: null, note: `length ${Array.isArray(got) ? got.length : 'n/a'} vs ${exp.length}` };
      let dev = 0, ok = true; exp.forEach((e, i) => { if (!near(got[i], e, tol)) ok = false; if (Number.isFinite(got[i]) && e != null) dev = Math.max(dev, Math.abs(got[i] - e)); });
      return { pass: ok, dev };
    }
    return { pass: near(got, exp, tol), dev: Number.isFinite(got) && exp != null ? Math.abs(got - exp) : null };
  }

  /* Seeded shuffle (mulberry32) for the record-order invariance test. */
  function shuffle(arr, seed) { let s = seed; const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  function run(env) {
    const { SM, Parsers, PUB, demo, ref, cvd } = env; const out = []; const t0 = Date.now();
    const add = (group, id, pass, dev, tol, note) => out.push({ group, id, pass: !!pass, dev: dev == null ? null : dev, tol: tol == null ? null : tol, note: note || '' });
    const docs = prepare(Parsers.fromOpenAlex(JSON.parse(JSON.stringify(demo))));
    add('Input', 'Records parsed and de-duplicated', docs.length === ref.n, Math.abs(docs.length - ref.n), 0, `${docs.length} of ${ref.n} expected`);
    const R = compute(SM, docs);
    ref.checks.forEach(c => {
      let got; try { got = GET[c.id] ? GET[c.id](R, c) : undefined; } catch (e) { got = undefined; }
      if (got === undefined) return add('Indicators', c.id, false, null, c.tol, 'no application value');
      const r = compare(got, c.expected, c.tol); add('Indicators', c.id, r.pass, r.dev, c.tol, r.note);
    });
    // Reliability: repeat-run determinism and record-order invariance (ordered by stable record index, tolerance 1e-9)
    const R2 = compute(SM, docs); add('Reliability', 'Repeat run gives identical results', JSON.stringify(R2) === JSON.stringify(R), 0, 0);
    const sh = shuffle(docs, 12345), R3 = compute(SM, sh); let worst = 0, ok = true;
    ref.checks.forEach(c => { const a = GET[c.id] && GET[c.id](R, c), b = GET[c.id] && GET[c.id](R3, c); if (a === undefined) return; const r = compare(b, a, 1e-9); if (!r.pass) ok = false; worst = Math.max(worst, r.dev || 0); });
    add('Reliability', 'Shuffled record order gives the same indicators', ok, worst, 1e-9, 'differences reflect floating-point summation order only');
    const ncsA = new Map(docs.map((d, i) => [d._i, R.ncs[i]])); let nd = 0; sh.forEach((d, i) => { nd = Math.max(nd, Math.abs(R3.ncs[i] - ncsA.get(d._i))); });
    add('Reliability', 'Shuffled record order gives the same per-record NCS (matched by record index)', nd <= 1e-9, nd, 1e-9);
    // Colour-vision simulation against colorspacious
    if (PUB && cvd) {
      Object.entries(cvd.simulated).forEach(([type, m]) => { let dev = 0; Object.entries(m).forEach(([c, e]) => { const g = PUB.simHex(c, type); for (const i of [1, 3, 5]) dev = Math.max(dev, Math.abs(parseInt(g.slice(i, i + 2), 16) - parseInt(e.slice(i, i + 2), 16))); }); add('Colour vision', `${type[0].toUpperCase() + type.slice(1)} simulation (${Object.keys(m).length} colours)`, dev <= 1, dev, 1, 'channel difference in 0 to 255 units'); });
      let dv = 0; cvd.deltaE_normal.forEach(([a, b, e]) => { dv = Math.max(dv, Math.abs(PUB.cvd([a, b]).normal - e)); }); add('Colour vision', `CIE76 colour difference (${cvd.deltaE_normal.length} pairs)`, dv <= 0.05, dv, 0.05);
      [[90, 300, 1063], [190, 600, 4488], [174, 300, 2055], [85, 1000, 3346]].forEach(([mm, dpi, px]) => add('Figure geometry', `${mm} mm at ${dpi} dpi = ${px} px`, PUB.pxSize(mm, dpi) === px, Math.abs(PUB.pxSize(mm, dpi) - px), 0));
    }
    const passed = out.filter(r => r.pass).length;
    return { passed, total: out.length, ms: Date.now() - t0, rows: out, n: docs.length };
  }

  global.SelfTest = { run, prepare, compute, GET };

  /* Browser view (registered only inside the application). */
  if (global.Views && global.U) {
    const { esc, card } = global.U;
    global.Views.selftest = {
      title: 'Accuracy self-test', group: 'Output', icon: '✓', always: true,
      render(root) {
        root.innerHTML = `${card('Accuracy self-test', `<p>The test recomputes 39 scientometric indicators on the bundled 600-record demo corpus and compares each with reference values computed independently in Python (NumPy and SciPy) from the same raw records. It also checks repeat-run determinism, record-order invariance, colour-vision simulation against the colorspacious library and figure pixel geometry. It runs on a separate copy, so your loaded data, filters and settings are not changed.</p>
          <p><button class="btn" id="st-run">Run self-test</button> <span id="st-sum" class="muted"></span></p><div id="st-out"></div>
          <p class="muted"><small>A pass confirms that the formulas reproduce the independent reference on this corpus. It does not establish that every imported file is parsed perfectly or that corpus-normalised scores equal database field benchmarks.</small></p>`, 'card--a')}`;
        root.querySelector('#st-run').addEventListener('click', async () => {
          const b = root.querySelector('#st-run'); b.disabled = true; root.querySelector('#st-sum').textContent = 'Running…';
          try {
            const [demo, ref, cvd] = await Promise.all(['data/demo_openalex.json', 'tests/reference/demo_scientometrics.json', 'tests/reference/cvd_reference.json'].map(u => fetch(u + '?v=5.3').then(r => { if (!r.ok) throw new Error(u + ' HTTP ' + r.status); return r.json(); })));
            const res = run({ SM: global.SM, Parsers: global.Parsers, PUB: global.PUB, demo, ref, cvd });
            root.querySelector('#st-sum').innerHTML = `<b>${res.passed} / ${res.total}</b> checks passed in ${res.ms} ms`;
            global.U.table('st-out', [{ key: 'group', label: 'Group' }, { key: 'id', label: 'Check' }, { key: 'res', label: 'Result' }, { key: 'dev', label: 'Max deviation', num: true, fmt: r => r.dev == null ? '' : (+r.dev).toExponential(2) }, { key: 'tol', label: 'Tolerance', num: true, fmt: r => r.tol == null ? '' : String(r.tol) }, { key: 'note', label: 'Note' }],
              res.rows.map(r => ({ ...r, res: r.pass ? 'Pass' : 'FAIL' })), { name: 'accuracy_self_test', pageSize: 60, caption: 'Accuracy self-test against independent reference values' });
          } catch (e) { root.querySelector('#st-sum').textContent = 'Self-test could not run: ' + esc(e.message); }
          b.disabled = false;
        });
      }
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
