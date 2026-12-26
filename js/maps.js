/* Banyan TextLab - publication maps: world and regional choropleths, proportional symbols, collaboration flows and
   regional aggregation (UN M49 regions and sub-regions, World Bank regions and income groups).
   Countries are matched by ISO 3166-1 codes, so no country is lost through name variants; countries too small for the
   1:110 m Natural Earth geometry are drawn as dots at their centroid so that they remain visible. */
(function (global) {
  'use strict';
  const { $, esc, fmt, plot, table, card, chart, kpi, needData } = U;
  const V = global.Views;

  /* Sequential ramps (light to dark), sampled from matplotlib colour maps. */
  const RAMPS = {
    viridis: ['#FDE725', '#ADDC30', '#5EC962', '#28AE80', '#21918C', '#2C728E', '#3B528B', '#472D7B', '#440154'],
    cividis: ['#FEE838', '#DEC958', '#BCAE6C', '#9B9476', '#7D7C78', '#61656F', '#434E6C', '#1A386F', '#00224E'],
    plasma: ['#F0F921', '#FDC328', '#F89441', '#E56B5D', '#CB4778', '#A62298', '#7E03A8', '#5302A3', '#0D0887'],
    Blues: null, YlGnBu: null, OrRd: null, Greys: null, YlOrBr: null, PuBuGn: null, Greens: null, RdPu: null
  };
  const RAMP_LABELS = { banyan: 'Theme palette', viridis: 'Viridis (colour-blind safe)', cividis: 'Cividis (colour-blind safe)', plasma: 'Plasma', Blues: 'Blues', YlGnBu: 'Yellow–green–blue', YlOrBr: 'Yellow–orange–brown', OrRd: 'Orange–red', PuBuGn: 'Purple–blue–green', Greens: 'Greens', RdPu: 'Red–purple', Greys: 'Greys (black-and-white print)' };

  const PROJ = [['equal earth', 'Equal Earth (equal-area, recommended)'], ['robinson', 'Robinson'], ['natural earth', 'Natural Earth'], ['winkel tripel', 'Winkel tripel'], ['mollweide', 'Mollweide (equal-area)'], ['eckert4', 'Eckert IV (equal-area)'], ['miller', 'Miller'], ['equirectangular', 'Equirectangular'], ['orthographic', 'Orthographic globe']];
  /* Focus areas: membership by UN M49 or World Bank classification; [lon range, lat range, globe centre]. */
  const FOCUS = {
    world: { label: 'World', box: [[-180, 180], [-58, 85]] },
    'r:Africa': { label: 'Africa', box: [[-26, 60], [-38, 40]] },
    'r:Americas': { label: 'Americas', box: [[-170, -30], [-58, 75]] },
    'r:Asia': { label: 'Asia', box: [[25, 150], [-12, 56]] },
    'r:Europe': { label: 'Europe', box: [[-25, 45], [34, 72]] },
    'r:Oceania': { label: 'Oceania', box: [[105, 180], [-50, 5]] },
    's:Northern America': { label: 'Northern America', box: [[-170, -50], [14, 75]] },
    's:Latin America and the Caribbean': { label: 'Latin America and the Caribbean', box: [[-118, -33], [-56, 33]] },
    's:Southern Asia': { label: 'Southern Asia', box: [[58, 98], [4, 40]] },
    's:Eastern Asia': { label: 'Eastern Asia', box: [[73, 150], [18, 55]] },
    's:South-eastern Asia': { label: 'South-eastern Asia', box: [[92, 142], [-12, 29]] },
    's:Western Asia': { label: 'Western Asia (Middle East)', box: [[25, 64], [12, 44]] },
    's:Central Asia': { label: 'Central Asia', box: [[45, 90], [34, 56]] },
    's:Northern Africa': { label: 'Northern Africa', box: [[-18, 38], [14, 38]] },
    's:Sub-Saharan Africa': { label: 'Sub-Saharan Africa', box: [[-20, 52], [-36, 26]] },
    'w:South Asia': { label: 'South Asia (World Bank)', box: [[58, 98], [4, 40]] },
    'w:East Asia & Pacific': { label: 'East Asia & Pacific (World Bank)', box: [[72, 180], [-48, 55]] },
    'w:Middle East, North Africa, Afghanistan & Pakistan': { label: 'Middle East & North Africa (World Bank)', box: [[-18, 78], [10, 44]] },
    'w:Europe & Central Asia': { label: 'Europe & Central Asia (World Bank)', box: [[-25, 100], [34, 72]] },
    'w:Sub-Saharan Africa': { label: 'Sub-Saharan Africa (World Bank)', box: [[-20, 52], [-36, 26]] },
    'w:Latin America & Caribbean': { label: 'Latin America & Caribbean (World Bank)', box: [[-118, -33], [-56, 33]] },
    'w:North America': { label: 'North America (World Bank)', box: [[-170, -50], [14, 75]] }
  };
  const IND = {
    tp: { label: 'Documents (full counting)', short: 'Documents', int: true },
    frac: { label: 'Documents (fractional counting)', short: 'Fractional documents' },
    share: { label: 'Share of output (%)', short: 'Share (%)' },
    tc: { label: 'Citations', short: 'Citations', int: true },
    cpp: { label: 'Citations per paper', short: 'CPP' },
    h: { label: 'h-index', short: 'h-index', int: true },
    mcp: { label: 'International collaboration (% of documents)', short: 'International (%)' },
    deg: { label: 'Collaborating countries', short: 'Partners', int: true }
  };
  const GROUP = { country: 'Country', region: 'UN M49 region', sub: 'UN M49 sub-region', wb: 'World Bank region', income: 'World Bank income group' };

  /* ------------------------------------------ geo data ------------------------------------------ */
  let GEO = null;
  async function loadGeo() {
    if (GEO) return GEO;
    const js = await fetch('data/geo_regions.json?v=5.3').then(r => { if (!r.ok) throw new Error('geo_regions.json HTTP ' + r.status); return r.json(); });
    const by = new Map(), alias = new Map();
    js.countries.forEach(c => { by.set(c.a3, c); [c.a3, c.a2, c.name, ...c.alias].forEach(a => a && alias.set(String(a).toLowerCase().trim(), c)); });
    GEO = { meta: js.sources, by, alias, list: js.countries };
    return GEO;
  }
  const resolve = s => { if (!s) return null; const k = String(s).toLowerCase().replace(/\s+/g, ' ').replace(/[.;]+$/, '').trim(); return GEO.alias.get(k) || GEO.alias.get(k.replace(/^the /, '')) || null; };
  U.geoResolve = s => GEO ? resolve(s) : null;

  /* -------------------------------------- classification -------------------------------------- */
  function jenks(data, k) { // Fisher–Jenks natural breaks (exact dynamic programming)
    const x = data.slice().sort((a, b) => a - b), n = x.length; if (n <= k) return [...new Set(x)];
    const L = Array.from({ length: n + 1 }, () => new Array(k + 1).fill(0)), Vv = Array.from({ length: n + 1 }, () => new Array(k + 1).fill(Infinity));
    for (let j = 1; j <= k; j++) { L[1][j] = 1; Vv[1][j] = 0; }
    for (let l = 2; l <= n; l++) {
      let s1 = 0, s2 = 0, w = 0;
      for (let m = 1; m <= l; m++) {
        const i3 = l - m + 1, val = x[i3 - 1]; s2 += val * val; s1 += val; w++; const v = s2 - s1 * s1 / w, i4 = i3 - 1;
        if (i4 !== 0) for (let j = 2; j <= k; j++) if (Vv[l][j] >= v + Vv[i4][j - 1]) { L[l][j] = i3; Vv[l][j] = v + Vv[i4][j - 1]; }
      }
      L[l][1] = 1; Vv[l][1] = s2 - s1 * s1 / w;
    }
    const br = new Array(k + 1); br[k] = x[n - 1]; br[0] = x[0]; let c = n;
    for (let j = k; j >= 2; j--) { const id = L[c][j] - 2; br[j - 1] = x[id]; c = L[c][j] - 1; }
    return br;
  }
  function breaks(vals, method, k) {
    const v = vals.filter(Number.isFinite).sort((a, b) => a - b); if (!v.length) return [0, 1];
    const lo = v[0], hi = v[v.length - 1]; let b;
    if (method === 'quantile') { b = [lo]; for (let i = 1; i < k; i++) b.push(v[Math.min(v.length - 1, Math.ceil(v.length * i / k) - 1)]); b.push(hi); }
    else if (method === 'equal') { b = Array.from({ length: k + 1 }, (_, i) => lo + (hi - lo) * i / k); }
    else if (method === 'log') { const a = Math.log10(Math.max(lo, 1e-9) || 1), z = Math.log10(hi || 1); b = Array.from({ length: k + 1 }, (_, i) => Math.pow(10, a + (z - a) * i / k)); b[0] = lo; b[k] = hi; }
    else b = jenks(v, k);
    const u = [...new Set(b.map(x => +x.toPrecision(12)))].sort((a, c) => a - c);
    return u.length >= 2 ? u : [u[0], u[0]];
  }
  const classOf = (x, b) => { for (let i = 1; i < b.length; i++) if (x <= b[i]) return i - 1; return b.length - 2; };
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, c, t) => '#' + hex(a).map((x, i) => Math.round(x + (hex(c)[i] - x) * t).toString(16).padStart(2, '0')).join('').toUpperCase();
  function rampColours(key, k) {
    let st = RAMPS[key];
    if (!st) { if (key === 'banyan') { const p = U.pal(); st = [mix('#FFFFFF', p[0], 0.12), p[0], mix(p[0], '#000000', 0.55)]; } else st = RAMPS.viridis; }
    if (k === 1) return [st[Math.floor(st.length / 2)]];
    return Array.from({ length: k }, (_, i) => { const t = i / (k - 1) * (st.length - 1), j = Math.min(st.length - 2, Math.floor(t)); return mix(st[j], st[j + 1], t - j); });
  }

  /* ------------------------------------------ indicators ------------------------------------------ */
  function compute(docs, group, focusTest) {
    const agg = new Map(), unmatched = new Map(); let withC = 0;
    const keyOf = c => group === 'country' ? c.a3 : (c[group] || 'Unclassified');
    docs.forEach(d => {
      const cs = []; new Set(d.countries || []).forEach(s => { const c = resolve(s); if (c) cs.push(c); else unmatched.set(s, (unmatched.get(s) || 0) + 1); });
      const uniq = [...new Map(cs.map(c => [c.a3, c])).values()]; if (!uniq.length) return; withC++;
      const keys = [...new Set(uniq.filter(c => !focusTest || focusTest(c)).map(keyOf))], allKeys = [...new Set(uniq.map(keyOf))];
      keys.forEach(k => {
        let a = agg.get(k); if (!a) { a = { key: k, tp: 0, frac: 0, tc: 0, cites: [], mcpN: 0, partners: new Set() }; agg.set(k, a); }
        a.tp++; a.frac += 1 / uniq.length; a.tc += d.citations || 0; a.cites.push(d.citations || 0);
        if (uniq.length > 1) a.mcpN++; allKeys.forEach(o => { if (o !== k) a.partners.add(o); });
      });
    });
    const rows = [...agg.values()].map(a => { const s = a.cites.sort((x, y) => y - x); let h = 0; while (h < s.length && s[h] >= h + 1) h++; const c = group === 'country' ? GEO.by.get(a.key) : null;
      return { key: a.key, name: c ? c.name : a.key, a3: c ? c.a3 : '', region: c ? c.region : '', sub: c ? c.sub : '', wb: c ? c.wb : '', income: c ? c.income : '', ll: c ? c.ll : null, onMap: c ? c.onMap : false,
        tp: a.tp, frac: +a.frac.toFixed(4), share: a.tp / withC * 100, tc: a.tc, cpp: a.tc / a.tp, h, mcp: a.mcpN / a.tp * 100, deg: a.partners.size }; });
    return { rows, unmatched, withC };
  }
  function links(docs, focusTest) {
    const m = new Map();
    docs.forEach(d => { const u = [...new Map((d.countries || []).map(resolve).filter(Boolean).map(c => [c.a3, c])).values()].sort((a, b) => a.a3 < b.a3 ? -1 : 1);
      for (let i = 0; i < u.length; i++) for (let j = i + 1; j < u.length; j++) { if (focusTest && !(focusTest(u[i]) || focusTest(u[j]))) continue; const k = u[i].a3 + '|' + u[j].a3; m.set(k, (m.get(k) || 0) + 1); } });
    return [...m.entries()].map(([k, w]) => { const [a, b] = k.split('|'); return { a: GEO.by.get(a), b: GEO.by.get(b), w }; });
  }
  const fmtVal = (ind, x) => x == null ? '–' : IND[ind].int ? fmt(x) : fmt(x, ind === 'frac' ? 1 : ind === 'share' || ind === 'mcp' ? 1 : 2);

  /* ------------------------------------------ view ------------------------------------------ */
  V.maps = {
    title: 'Maps & regions', group: 'Bibliometrics', icon: '🌐',
    async render(root) {
      if (needData(root)) return;
      root.innerHTML = '<div class="hint">Loading country and region classifications…</div>';
      try { await loadGeo(); } catch (e) { root.innerHTML = `<div class="hint">The country classification file could not be loaded (${esc(e.message)}).</div>`; return; }
      const D = S.docs.filter(d => d.countries && d.countries.length);
      if (!D.length) { root.innerHTML = '<div class="hint">No country information found. Countries are read from author affiliations (Scopus, Web of Science, OpenAlex, PubMed, Dimensions).</div>'; return; }
      const opt = (o, sel) => Object.entries(o).map(([k, v]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${esc(typeof v === 'string' ? v : v.label)}</option>`).join('');
      const focusOpts = `<optgroup label="Whole world"><option value="world">World</option></optgroup><optgroup label="UN M49 regions">${Object.entries(FOCUS).filter(([k]) => k.startsWith('r:')).map(([k, v]) => `<option value="${esc(k)}">${esc(v.label)}</option>`).join('')}</optgroup><optgroup label="UN M49 sub-regions">${Object.entries(FOCUS).filter(([k]) => k.startsWith('s:')).map(([k, v]) => `<option value="${esc(k)}">${esc(v.label)}</option>`).join('')}</optgroup><optgroup label="World Bank regions">${Object.entries(FOCUS).filter(([k]) => k.startsWith('w:')).map(([k, v]) => `<option value="${esc(k)}">${esc(v.label)}</option>`).join('')}</optgroup>`;
      const defRamp = S.palette === 'mono' ? 'Greys' : 'viridis';
      root.innerHTML = `<div class="controls">
          <label>Map type<select id="mp-type" class="input"><option value="choro">Choropleth (classed)</option><option value="bubble">Proportional symbols</option><option value="both">Choropleth + symbols</option><option value="flow">Collaboration flows</option><option value="region">Regional aggregate</option></select></label>
          <label>Indicator<select id="mp-ind" class="input">${opt(IND, 'tp')}</select></label>
          <label>Area<select id="mp-focus" class="input">${focusOpts}</select></label>
          <label>Aggregate by<select id="mp-grp" class="input">${opt(GROUP, 'region')}</select></label>
          <label>Classes<select id="mp-cls" class="input"><option value="jenks">Natural breaks (Jenks)</option><option value="quantile">Quantiles</option><option value="equal">Equal intervals</option><option value="log">Logarithmic intervals</option></select></label>
          <label>Number of classes<input id="mp-k" class="input" type="number" min="2" max="9" value="5"></label>
          <label>Projection<select id="mp-proj" class="input">${PROJ.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
          <label>Colours<select id="mp-ramp" class="input">${opt(RAMP_LABELS, defRamp)}</select></label>
          <label>Country labels<input id="mp-lab" class="input" type="number" min="0" max="40" value="10"></label>
          <label>Links shown<input id="mp-links" class="input" type="number" min="5" max="400" value="60"></label>
          <label class="check"><input type="checkbox" id="mp-small" checked> Show small countries as dots</label>
          <label class="check"><input type="checkbox" id="mp-grat"> Graticule</label>
          <label class="check"><input type="checkbox" id="mp-frame" checked> Frame</label>
          <label class="check"><input type="checkbox" id="mp-ant"> Antarctica</label>
          <button class="btn btn--primary" id="mp-run">Draw map</button></div><div id="mp-out"></div>`;
      const draw = () => {
        const type = $('#mp-type').value, ind = $('#mp-ind').value, fk = $('#mp-focus').value, F = FOCUS[fk], k = Math.max(2, Math.min(9, +$('#mp-k').value || 5));
        const [ft, fv] = fk === 'world' ? [null, null] : [fk[0], fk.slice(2)];
        const focusTest = ft ? (c => ft === 'r' ? c.region === fv : ft === 's' ? (c.sub === fv) : c.wb === fv) : null;
        const dark = S.theme === 'dark', land = dark ? '#334155' : '#E5E7EB', border = dark ? '#0F172A' : '#FFFFFF', ocean = dark ? '#0B1220' : '#FFFFFF', txt = dark ? '#E2E8F0' : '#111827';
        const grp = type === 'region' ? ($('#mp-grp').value === 'country' ? 'region' : $('#mp-grp').value) : 'country';
        const C = compute(D, 'country', focusTest), R = type === 'region' ? compute(D, grp, focusTest) : C;
        const vals = R.rows.map(r => r[ind]); const br = breaks(vals, $('#mp-cls').value, k), nk = br.length - 1, cols = rampColours($('#mp-ramp').value, nk);
        const label = (i) => { const a = br[i], b = br[i + 1]; if (IND[ind].int) { const lo = i === 0 ? Math.ceil(a) : Math.floor(a) + 1; return lo >= Math.floor(b) ? fmt(Math.floor(b)) : `${fmt(lo)}–${fmt(Math.floor(b))}`; } return `${fmtVal(ind, a)}–${fmtVal(ind, b)}`; };
        const counts = Array(nk).fill(0);
        const regionVal = type === 'region' ? new Map(R.rows.map(r => [r.key, r])) : null;
        // country-level fill: in regional mode every member country carries its group's value
        const fill = type === 'region' ? GEO.list.filter(c => c.onMap && (!focusTest || focusTest(c))).map(c => ({ c, r: regionVal.get(c[grp] || 'Unclassified') })).filter(x => x.r) : C.rows.filter(r => r.onMap).map(r => ({ c: GEO.by.get(r.a3), r }));
        const traces = [], geoLayout = {
          projection: { type: $('#mp-proj').value }, showframe: $('#mp-frame').checked, framecolor: dark ? '#64748B' : '#6B7280', framewidth: 0.6,
          showcoastlines: false, showland: true, landcolor: land, showocean: true, oceancolor: ocean, showlakes: false, showcountries: true, countrycolor: border, countrywidth: 0.4,
          bgcolor: 'rgba(0,0,0,0)', lonaxis: { showgrid: $('#mp-grat').checked, gridcolor: dark ? 'rgba(148,163,184,.25)' : 'rgba(17,24,39,.12)', dtick: 30, range: F.box[0] }, lataxis: { showgrid: $('#mp-grat').checked, gridcolor: dark ? 'rgba(148,163,184,.25)' : 'rgba(17,24,39,.12)', dtick: 30, range: fk === 'world' && $('#mp-ant').checked ? [-90, 85] : F.box[1] }
        };
        if ($('#mp-proj').value === 'orthographic') { geoLayout.projection.rotation = { lon: (F.box[0][0] + F.box[0][1]) / 2, lat: Math.max(-60, Math.min(60, (F.box[1][0] + F.box[1][1]) / 2)) }; delete geoLayout.lonaxis.range; delete geoLayout.lataxis.range; }
        if (type !== 'bubble' && type !== 'flow') {
          // one trace per class gives a discrete, journal-style legend
          for (let i = 0; i < nk; i++) {
            const m = fill.filter(x => classOf(x.r[ind], br) === i); counts[i] = type === 'region' ? R.rows.filter(r => classOf(r[ind], br) === i).length : m.length;
            traces.push({ type: 'choropleth', meta: 'bt-fixed', locationmode: 'ISO-3', locations: m.map(x => x.c.a3), z: m.map(() => 1), zmin: 0, zmax: 1, colorscale: [[0, cols[i]], [1, cols[i]]], showscale: false, name: label(i), showlegend: false, legendgroup: 'c' + i,
              marker: { line: { color: border, width: 0.4 } }, text: m.map(x => `${esc(x.c.name)}${type === 'region' ? ' · ' + esc(x.r.key) : ''}<br>${IND[ind].short}: ${fmtVal(ind, x.r[ind])}`), hoverinfo: 'text' });
            traces.push({ type: 'scattergeo', lon: [null], lat: [null], mode: 'markers', marker: { symbol: 'square', size: 13, color: cols[i], line: { color: dark ? '#94A3B8' : '#6B7280', width: 0.5 } }, name: label(i), legendgroup: 'c' + i, showlegend: true, hoverinfo: 'skip' });
          }
          if ($('#mp-small').checked && type !== 'region') { const sm = C.rows.filter(r => !r.onMap && r.ll && (!focusTest || focusTest(GEO.by.get(r.a3)))); if (sm.length) traces.push({ type: 'scattergeo', lon: sm.map(r => r.ll[0]), lat: sm.map(r => r.ll[1]), mode: 'markers', marker: { size: 7, color: sm.map(r => cols[classOf(r[ind], br)]), line: { color: dark ? '#E2E8F0' : '#111827', width: 0.7 } }, text: sm.map(r => `${esc(r.name)}<br>${IND[ind].short}: ${fmtVal(ind, r[ind])}`), hoverinfo: 'text', name: 'Small country (dot)', showlegend: true }); }
          traces.push({ type: 'scattergeo', lon: [null], lat: [null], mode: 'markers', marker: { symbol: 'square', size: 13, color: land, line: { color: dark ? '#94A3B8' : '#6B7280', width: 0.5 } }, name: 'No data', showlegend: true, hoverinfo: 'skip' });
        }
        if (type === 'bubble' || type === 'both') {
          const b = C.rows.filter(r => r.ll && r[ind] > 0 && (!focusTest || focusTest(GEO.by.get(r.a3)))); const mx = Math.max(...b.map(r => r[ind]), 1), maxPx = 46, sref = 2 * mx / (maxPx * maxPx);
          const bc = type === 'both' ? (dark ? 'rgba(248,250,252,0.55)' : 'rgba(17,24,39,0.35)') : U.pal()[0];
          traces.push({ type: 'scattergeo', lon: b.map(r => r.ll[0]), lat: b.map(r => r.ll[1]), mode: 'markers', marker: { size: b.map(r => r[ind]), sizemode: 'area', sizeref: sref, sizemin: 2, color: bc, opacity: type === 'both' ? 1 : 0.72, line: { color: dark ? '#0F172A' : '#FFFFFF', width: 0.8 } }, text: b.map(r => `${esc(r.name)}<br>${IND[ind].short}: ${fmtVal(ind, r[ind])}`), hoverinfo: 'text', showlegend: false });
          const nice = v => { const p = Math.pow(10, Math.floor(Math.log10(v))); return [1, 2, 5, 10].map(m => m * p).filter(x => x <= v).pop(); };
          // size key drawn on the map itself at true scale (Plotly legends cap symbol size)
          const kv = [nice(mx), nice(mx / 4), nice(mx / 16)].filter((x, i, a) => x > 0 && a.indexOf(x) === i), bx = F.box, lw = bx[0][1] - bx[0][0], lh = bx[1][1] - bx[1][0];
          const ortho = $('#mp-proj').value === 'orthographic';
          if (!ortho) { const x0 = bx[0][0] + lw * (fk === 'world' ? 0.1 : 0.06), y0 = bx[1][0] + lh * (fk === 'world' ? 0.2 : 0.1);
            traces.push({ type: 'scattergeo', mode: 'markers+text', lon: kv.map((_, i) => x0 + i * lw * 0.055), lat: kv.map(() => y0), marker: { size: kv, sizemode: 'area', sizeref: sref, color: 'rgba(0,0,0,0)', line: { color: txt, width: 0.9 } }, text: kv.map(v => fmtVal(ind, v)), textposition: 'bottom center', textfont: { size: 9, color: txt }, hoverinfo: 'skip', showlegend: false });
            traces.push({ type: 'scattergeo', mode: 'text', lon: [x0 + (kv.length - 1) * lw * 0.0275], lat: [y0 + lh * 0.09], text: [IND[ind].short], textfont: { size: 10, color: txt }, hoverinfo: 'skip', showlegend: false }); }
          else kv.forEach(v => traces.push({ type: 'scattergeo', lon: [null], lat: [null], mode: 'markers', marker: { size: 12, color: bc }, name: `Symbol area ∝ ${IND[ind].short.toLowerCase()} (max ${fmtVal(ind, mx)})`, showlegend: v === kv[0], hoverinfo: 'skip' }));
        }
        let L = [];
        if (type === 'flow') {
          L = links(D, focusTest).filter(l => l.a.ll && l.b.ll).sort((x, y) => y.w - x.w).slice(0, +$('#mp-links').value || 60); const wmax = Math.max(1, ...L.map(l => l.w));
          const lc = U.pal()[1] || '#D55E00';
          L.slice().reverse().forEach(l => traces.push({ type: 'scattergeo', mode: 'lines', lon: [l.a.ll[0], l.b.ll[0]], lat: [l.a.ll[1], l.b.ll[1]], line: { width: 0.5 + 4.5 * l.w / wmax, color: lc }, opacity: 0.25 + 0.6 * l.w / wmax, hoverinfo: 'text', text: `${esc(l.a.name)} – ${esc(l.b.name)}: ${l.w} co-authored documents`, showlegend: false }));
          const nodes = C.rows.filter(r => r.ll && L.some(l => l.a.a3 === r.a3 || l.b.a3 === r.a3)); const nm = Math.max(1, ...nodes.map(r => r.tp));
          traces.push({ type: 'scattergeo', mode: 'markers', lon: nodes.map(r => r.ll[0]), lat: nodes.map(r => r.ll[1]), marker: { size: nodes.map(r => r.tp), sizemode: 'area', sizeref: 2 * nm / (30 * 30), sizemin: 3, color: U.pal()[0], line: { color: dark ? '#0F172A' : '#FFFFFF', width: 0.8 } }, text: nodes.map(r => `${esc(r.name)}: ${fmt(r.tp)} documents`), hoverinfo: 'text', showlegend: false });
          [[wmax, 'Strongest link'], [Math.max(1, Math.round(wmax / 4)), '']].forEach(([w]) => traces.push({ type: 'scattergeo', mode: 'lines', lon: [null, null], lat: [null, null], line: { width: 0.5 + 4.5 * w / wmax, color: lc }, name: `${fmt(w)} co-authored documents`, showlegend: true, hoverinfo: 'skip' }));
        }
        // labels: top-N countries by indicator (or region names in regional mode)
        const nl = +$('#mp-lab').value || 0;
        if (nl > 0) {
          let lab;
          if (type === 'region') lab = R.rows.filter(r => r.key !== 'Unclassified').map(r => { const mem = C.rows.filter(c => c.onMap && c.ll && (GEO.by.get(c.a3)[grp] || '') === r.key).sort((a, b) => b.tp - a.tp); if (!mem.length) return null; return { lon: mem[0].ll[0], lat: mem[0].ll[1] - 4, t: r.key }; }).filter(Boolean).slice(0, nl);
          else lab = C.rows.filter(r => r.ll && (!focusTest || focusTest(GEO.by.get(r.a3)))).sort((a, b) => b[ind] - a[ind]).slice(0, nl).map(r => ({ lon: r.ll[0], lat: r.ll[1], t: r.name }));
          const lum = h => { const [r, g, b] = hex(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
          const onFill = x => { if (type === 'bubble' || type === 'flow') return txt; const r = type === 'region' ? R.rows.find(q => q.key === x.t) : C.rows.find(q => q.name === x.t); if (!r || (type !== 'region' && !r.onMap)) return txt; return lum(cols[classOf(r[ind], br)]) < 0.2 ? '#FFFFFF' : '#111827'; };
          traces.push({ type: 'scattergeo', mode: 'text', lon: lab.map(x => x.lon), lat: lab.map(x => x.lat), text: lab.map(x => x.t), textfont: { size: 10, color: lab.map(onFill), family: 'Inter, Arial, sans-serif' }, textposition: type === 'bubble' || type === 'flow' ? 'top center' : 'middle center', hoverinfo: 'skip', showlegend: false });
        }
        const legendTitle = type === 'flow' ? 'Co-authorship links' : IND[ind].label + (type === 'region' ? ` by ${GROUP[grp]}` : '');
        const title = { choro: 'Choropleth', bubble: 'Proportional symbol map', both: 'Choropleth with proportional symbols', flow: 'International collaboration flows', region: 'Regional aggregate' }[type];
        const tot = C.rows.length, mapped = C.rows.filter(r => r.onMap).length, unm = [...C.unmatched.values()].reduce((a, b) => a + b, 0);
        $('#mp-out').innerHTML = `<div class="grid grid--4 kpis">${kpi('Countries', fmt(tot), F.label, 'a')}${kpi('Papers with countries', fmt(C.withC), fmt(C.withC / S.docs.length * 100, 1) + '% of the corpus', 'b')}${kpi('Drawn as areas', fmt(mapped), fmt(tot - mapped) + ' small countries as dots', 'c')}${kpi('Unmatched country strings', fmt(C.unmatched.size), unm ? fmt(unm) + ' occurrences, listed below' : 'every country matched', 'd')}</div>
          ${card(`${title}: ${esc(legendTitle)}, ${esc(F.label)}`, chart('mp-map', 600), 'card--a', `Classes: ${esc($('#mp-cls').selectedOptions[0].text)}, ${nk} classes. Countries are counted once per document (full counting) unless fractional counting is selected; regional totals count each document once per region, so regions are not the sum of their countries. Boundaries: Natural Earth 1:110 m; they do not imply any opinion on the legal status of any territory.`)}
          <div class="grid grid--2">${card('Values by ' + (type === 'region' ? GROUP[grp] : 'country'), chart('mp-bar', 460))}${card('Regional share of output over time (UN M49 regions)', chart('mp-time', 460), '', 'Share of documents with at least one author from each region; a document with authors from two regions counts in both.')}</div>
          ${card('Inter-regional collaboration (UN M49 sub-regions)', chart('mp-mat', 520), '', 'Number of co-authored documents between sub-regions; the diagonal counts documents with two or more countries of the same sub-region.')}
          ${card('Country table', '<div id="mp-tbl"></div>')}${type === 'region' ? card(GROUP[grp] + ' table', '<div id="mp-rtbl"></div>') : ''}${C.unmatched.size ? card('Unmatched country strings', '<div id="mp-un"></div>', '', 'These values could not be matched to an ISO 3166 country and are excluded from maps; correct them with the thesaurus or in the source file.') : ''}`;
        plot('mp-map', traces, { geo: geoLayout, margin: { l: 4, r: 4, t: 8, b: 64 }, legend: { orientation: 'h', x: 0, xanchor: 'left', y: 0, yanchor: 'top', bgcolor: 'rgba(0,0,0,0)', borderwidth: 0, title: { text: legendTitle, side: 'top', font: { size: 11 } }, itemsizing: 'trace', font: { size: 10 } }, showlegend: true });
        // ranked bar chart
        const top = R.rows.slice().sort((a, b) => b[ind] - a[ind]).slice(0, 20).reverse();
        plot('mp-bar', [{ type: 'bar', orientation: 'h', y: top.map(r => r.name), x: top.map(r => r[ind]), marker: { color: top.map(r => cols[classOf(r[ind], br)]), line: { color: dark ? '#94A3B8' : '#4B5563', width: 0.4 } }, hovertemplate: '%{y}: %{x}<extra></extra>' }], { xaxis: { title: IND[ind].label }, yaxis: { automargin: true }, margin: { l: 10, r: 20, t: 10, b: 50 } });
        // regional share over time
        const ys = [...new Set(D.map(d => d.year).filter(Boolean))].sort((a, b) => a - b), regs = [...new Set(GEO.list.map(c => c.region).filter(Boolean))].sort();
        const perY = ys.map(y => { const ds = D.filter(d => d.year === y); const m = new Map(); ds.forEach(d => new Set((d.countries || []).map(resolve).filter(Boolean).map(c => c.region)).forEach(g => m.set(g, (m.get(g) || 0) + 1))); return { y, n: ds.filter(d => (d.countries || []).some(s => resolve(s))).length, m }; });
        const pal = U.pal();
        plot('mp-time', regs.map((g, i) => ({ type: 'scatter', mode: 'lines+markers', name: g, x: ys, y: perY.map(p => p.n ? (p.m.get(g) || 0) / p.n * 100 : null), line: { color: pal[i % pal.length], width: 2 }, marker: { size: 5, symbol: ['circle', 'square', 'diamond', 'triangle-up', 'x'][i % 5] } })), { xaxis: { title: 'Year' }, yaxis: { title: 'Share of documents (%)', rangemode: 'tozero' } });
        // sub-region collaboration matrix
        const subs = new Map(); D.forEach(d => { const u = [...new Map((d.countries || []).map(resolve).filter(Boolean).map(c => [c.a3, c])).values()]; if (u.length < 2) return; const ss = u.map(c => c.sub || 'Unclassified'); const set = [...new Set(ss)].sort();
          for (let i = 0; i < set.length; i++) for (let j = i; j < set.length; j++) { if (i === j && ss.filter(s => s === set[i]).length < 2) continue; const key = set[i] + '|' + set[j]; subs.set(key, (subs.get(key) || 0) + 1); } });
        const sn = [...new Set([...subs.keys()].flatMap(k => k.split('|')))].sort(); const Z = sn.map(a => sn.map(b => subs.get(a < b ? a + '|' + b : b + '|' + a) || 0));
        plot('mp-mat', [{ type: 'heatmap', x: sn, y: sn, z: Z, colorscale: rampColours($('#mp-ramp').value, 9).map((c, i) => [i / 8, c]), hovertemplate: '%{y} – %{x}: %{z}<extra></extra>', xgap: 1, ygap: 1, colorbar: { title: 'Documents', thickness: 12 }, text: Z.map(r => r.map(v => v ? String(v) : '')), texttemplate: sn.length <= 14 ? '%{text}' : '', textfont: { size: 9 } }], { xaxis: { tickangle: -40, automargin: true }, yaxis: { automargin: true, autorange: 'reversed' }, margin: { l: 10, r: 10, t: 10, b: 10 } });
        const cols1 = [{ key: 'name', label: 'Country' }, { key: 'a3', label: 'ISO3' }, { key: 'region', label: 'UN region' }, { key: 'sub', label: 'UN sub-region' }, { key: 'wb', label: 'World Bank region' }, { key: 'income', label: 'Income group' }, { key: 'tp', label: 'Documents', num: true }, { key: 'frac', label: 'Fractional', num: true, fmt: r => fmt(r.frac, 2) }, { key: 'share', label: 'Share (%)', num: true, fmt: r => fmt(r.share, 2) }, { key: 'tc', label: 'Citations', num: true }, { key: 'cpp', label: 'CPP', num: true, fmt: r => fmt(r.cpp, 2) }, { key: 'h', label: 'h-index', num: true }, { key: 'mcp', label: 'International (%)', num: true, fmt: r => fmt(r.mcp, 1) }, { key: 'deg', label: 'Partners', num: true }, { key: 'cls', label: 'Map class' }];
        table('mp-tbl', cols1, C.rows.map(r => ({ ...r, cls: type === 'region' ? '' : label(classOf(r[ind], br)) })), { name: 'country_indicators_' + fk.replace(/\W+/g, '_'), sort: ind, caption: `Country indicators, ${F.label}` });
        if (type === 'region') table('mp-rtbl', [{ key: 'name', label: GROUP[grp] }, ...cols1.slice(6)], R.rows.map(r => ({ ...r, cls: label(classOf(r[ind], br)) })), { name: grp + '_indicators', sort: ind, caption: `${GROUP[grp]} indicators, ${F.label}` });
        if (C.unmatched.size) table('mp-un', [{ key: 's', label: 'Country string' }, { key: 'n', label: 'Occurrences', num: true }], [...C.unmatched].map(([s, n]) => ({ s, n })), { name: 'unmatched_countries', sort: 'n' });
      };
      $('#mp-type').addEventListener('change', () => { const t = $('#mp-type').value; $('#mp-grp').closest('label').style.display = t === 'region' ? '' : 'none'; $('#mp-links').closest('label').style.display = t === 'flow' ? '' : 'none'; draw(); });
      ['#mp-ind', '#mp-focus', '#mp-grp', '#mp-cls', '#mp-proj', '#mp-ramp', '#mp-small', '#mp-grat', '#mp-frame', '#mp-ant'].forEach(s => $(s).addEventListener('change', draw));
      $('#mp-run').addEventListener('click', draw);
      $('#mp-grp').closest('label').style.display = 'none'; $('#mp-links').closest('label').style.display = 'none';
      draw();
    }
  };
  global.MapsLib = { jenks, breaks, classOf, rampColours, compute, loadGeo, resolve: s => resolve(s) };
})(window);
