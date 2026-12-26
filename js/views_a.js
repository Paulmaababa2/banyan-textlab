/* Banyan TextLab - views (part A) */
(function (global) {
  'use strict';
  const { $, $$, esc, fmt, plot, table, L } = U;
  const V = global.Views = global.Views || {};
  const card = (title, body, cls = '', sub = '') => `<div class="card ${cls}"><div class="card__head"><h3>${title}</h3>${sub ? `<p class="card__sub">${sub}</p>` : ''}</div><div class="card__body">${body}</div></div>`;
  const chart = (id, h = 400) => `<div class="chart" id="${id}" data-name="${id}" style="height:${h}px"></div>`;
  U.card = card; U.chart = chart;
  const needData = root => { if (S.docs.length) return false; root.innerHTML = `<div class="empty"><div class="empty__icon"><svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="var(--ochre-soft)"/><g fill="none" stroke="var(--brand)" stroke-width="2.6" stroke-linecap="round"><path d="M12 30c1-9.5 9.6-16 20-16s19 6.5 20 16"/><path d="M32 22v30M32 36c-3 0-6 2-7 6v10M32 36c3 0 6 2 7 6v10M19 31v13M45 31v13"/><path d="M10 52h44" opacity=".45"/></g></svg></div><h2>No dataset yet</h2><p>Upload a file, fetch records from an open API, paste text or load the demo dataset to begin.</p><a class="btn btn--primary" href="#/home">Go to import</a></div>`; return true; };
  U.needData = needData;
  U.renderDsBar = () => {
    const el = document.getElementById('dsbar'); if (!el) return;
    if (!S.raw.length) { el.innerHTML = ''; el.className = ''; return; }
    const ys = S.docs.map(d => d.year).filter(Boolean);
    el.className = 'dsbar';
    el.innerHTML = `<div class="dsbar__txt"><b>${fmt(S.docs.length)} records loaded</b>${S.docs.length !== S.raw.length ? ` <span class="muted">(${fmt(S.raw.length)} before filters)</span>` : ''}<br><span class="muted">${esc(S.origin)} · ${esc(S.format)}${ys.length ? ' · ' + Math.min(...ys) + ' to ' + Math.max(...ys) : ''}${S.removedDup ? ' · ' + fmt(S.removedDup) + ' duplicates merged' : ''}</span></div>
      <a class="btn btn--sm" href="#/dashboard">Open dashboard</a><a class="btn btn--sm" href="#/checker">Check data quality</a><button class="btn btn--sm btn--danger" data-clear="1">Clear data</button>`;
    el.querySelector('[data-clear]').addEventListener('click', () => U.askClear && U.askClear());
  };

  /* =============================== HOME / IMPORT =============================== */
  V.home = {
    title: 'Import data', group: 'Workspace', icon: '⬆', always: true,
    render(root) {
      const y = new Date().getFullYear();
      root.innerHTML = `
      <section class="hero">
        <div class="hero__text">
          <span class="pill pill--hero">Text mining · Bibliometrics · Science mapping</span>
          <h1>Mine any research corpus in seconds</h1>
          <p>Banyan TextLab reads exports from Scopus, Web of Science, PubMed, Lens, Dimensions, OpenAlex, Crossref, Zotero, Mendeley and EndNote, or plain text, and turns them into topic models, networks, bursts, trends and publication-ready figures. Everything runs in your browser, so your data never leaves your computer.</p>
          <div class="hero__stats"><div><b>45+</b><span>analysis views</span></div><div><b>3</b><span>research workspaces</span></div><div><b>12+</b><span>input formats</span></div><div><b>8</b><span>figure &amp; data formats</span></div><div><b>0</b><span>installs or uploads to servers</span></div></div>
        </div>
        <div class="hero__orbs" aria-hidden="true"><span class="orb orb--1"></span><span class="orb orb--2"></span><span class="orb orb--3"></span></div><div class="hero__art" aria-hidden="true"><svg viewBox="0 0 340 280" role="img" aria-label="Banyan tree whose canopy is a network of connected nodes, with aerial roots reaching into lines of text"><path d="M44 140C40 92 98 40 170 36s132 52 126 104c-30 14-70 18-126 18S70 154 44 140z" fill="rgba(255,255,255,.10)"/><g stroke="rgba(255,255,255,.55)" stroke-linecap="round" fill="none"><path d="M62 128L84 88" stroke-width="1.1"/><path d="M84 88L122 60" stroke-width="1.1"/><path d="M122 60L170 46" stroke-width="1.1"/><path d="M170 46L218 60" stroke-width="1.1"/><path d="M218 60L256 88" stroke-width="1.1"/><path d="M256 88L278 128" stroke-width="1.1"/><path d="M62 128L106 112" stroke-width="1.1"/><path d="M84 88L106 112" stroke-width="1.1"/><path d="M106 112L146 86" stroke-width="1.1"/><path d="M122 60L146 86" stroke-width="1.1"/><path d="M146 86L170 46" stroke-width="1.1"/><path d="M146 86L194 86" stroke-width="1.1"/><path d="M170 46L194 86" stroke-width="1.1"/><path d="M194 86L218 60" stroke-width="1.1"/><path d="M194 86L234 112" stroke-width="1.1"/><path d="M256 88L234 112" stroke-width="1.1"/><path d="M234 112L278 128" stroke-width="1.1"/><path d="M106 112L128 138" stroke-width="1.1"/><path d="M146 86L170 120" stroke-width="1.1"/><path d="M194 86L170 120" stroke-width="1.1"/><path d="M128 138L170 120" stroke-width="1.1"/><path d="M170 120L212 138" stroke-width="1.1"/><path d="M234 112L212 138" stroke-width="1.1"/><path d="M62 128L86 146" stroke-width="1.1"/><path d="M86 146L128 138" stroke-width="1.1"/><path d="M278 128L254 146" stroke-width="1.1"/><path d="M254 146L212 138" stroke-width="1.1"/><path d="M122 60L194 86" stroke-width="1.1"/><path d="M84 88L146 86" stroke-width="1.1"/><path d="M218 60L234 112" stroke-width="1.1"/></g><g stroke="#FFFFFF" stroke-linecap="round" fill="none"><path d="M170 120c-2 30 -6 58 -3 84c1 12 2 22 3 32" stroke-width="7"/><path d="M168 168c-14-8-30-14-40-30M171 160c14-6 30-10 41-22M168 140c-10-10-18-30-22-54M172 140c8-12 18-32 22-54" stroke-width="2.4" opacity=".85"/><path d="M86 150c-2 22 3 44 -1 66c-1 8 1 16 1 26" stroke-width="1.4" opacity=".6"/><path d="M108 128c-2 22 3 44 -1 66c-1 8 1 16 1 26" stroke-width="1.4" opacity=".6"/><path d="M128 142c-2 22 3 44 -1 66c-1 8 1 16 1 26" stroke-width="1.4" opacity=".6"/><path d="M212 142c-2 22 3 44 -1 66c-1 8 1 16 1 26" stroke-width="1.4" opacity=".6"/><path d="M234 128c-2 22 3 44 -1 66c-1 8 1 16 1 26" stroke-width="1.4" opacity=".6"/><path d="M254 150c-2 22 3 44 -1 66c-1 8 1 16 1 26" stroke-width="1.4" opacity=".6"/><path d="M40 236h260" stroke-width="1.6" opacity=".6"/></g><g stroke="rgba(255,255,255,.32)" stroke-width="3" stroke-linecap="round"><path d="M60 250H128"/><path d="M140 250H214"/><path d="M226 250H280"/><path d="M76 260H170"/><path d="M182 260H262"/><path d="M96 270H150"/><path d="M162 270H240"/></g><circle cx="62" cy="128" r="3.2" fill="#FBBF24" stroke="#4C1D95" stroke-width="1.5"/><circle cx="84" cy="88" r="3.6" fill="#22D3EE" stroke="#4C1D95" stroke-width="1.5"/><circle cx="122" cy="60" r="4.2" fill="#F472B6" stroke="#4C1D95" stroke-width="1.5"/><circle cx="170" cy="46" r="6" fill="#FFFFFF" stroke="#4C1D95" stroke-width="1.5"/><circle cx="218" cy="60" r="4.2" fill="#FBBF24" stroke="#4C1D95" stroke-width="1.5"/><circle cx="256" cy="88" r="3.6" fill="#22D3EE" stroke="#4C1D95" stroke-width="1.5"/><circle cx="278" cy="128" r="3.2" fill="#F472B6" stroke="#4C1D95" stroke-width="1.5"/><circle cx="106" cy="112" r="4.6" fill="#FFFFFF" stroke="#4C1D95" stroke-width="1.5"/><circle cx="146" cy="86" r="5.4" fill="#FBBF24" stroke="#4C1D95" stroke-width="1.5"/><circle cx="194" cy="86" r="5.4" fill="#22D3EE" stroke="#4C1D95" stroke-width="1.5"/><circle cx="234" cy="112" r="4.6" fill="#F472B6" stroke="#4C1D95" stroke-width="1.5"/><circle cx="128" cy="138" r="3.8" fill="#22D3EE" stroke="#4C1D95" stroke-width="1.5"/><circle cx="170" cy="120" r="7" fill="#FBBF24" stroke="#4C1D95" stroke-width="1.5"/><circle cx="212" cy="138" r="3.8" fill="#FFFFFF" stroke="#4C1D95" stroke-width="1.5"/><circle cx="86" cy="146" r="3" fill="#F472B6" stroke="#4C1D95" stroke-width="1.5"/><circle cx="254" cy="146" r="3" fill="#22D3EE" stroke="#4C1D95" stroke-width="1.5"/></svg></div>
      </section>
      <div id="dsbar"></div>
      <div class="grid grid--3 import">
        <div class="card card--accent-a">
          <div class="card__head"><h3><span class="step-no">①</span>Upload files</h3><p class="card__sub">Drop one or several files; they are merged and de-duplicated by DOI or title.</p></div>
          <div class="card__body">
            <label class="drop" id="drop" tabindex="0"><input type="file" id="file" multiple accept=".csv,.txt,.tsv,.ris,.bib,.nbib,.json,.xlsx,.xls,.medline,.ciw"><span class="drop__icon"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg></span><b>Drag &amp; drop or browse</b><small>CSV · TXT · TSV · RIS · BibTeX · NBIB · JSON · XLSX</small></label>
            <label class="check"><input type="checkbox" id="append"> Append to the current dataset</label>
          </div>
        </div>
        <div class="card card--accent-b">
          <div class="card__head"><h3><span class="step-no">②</span>Fetch from open APIs</h3><p class="card__sub">Live retrieval with abstracts, keywords, affiliations and citation counts. No account needed.</p></div>
          <div class="card__body form">
            <label>Source<select id="api" class="input"><option value="openalex">OpenAlex (all disciplines)</option><option value="crossref">Crossref (all disciplines)</option><option value="europepmc">Europe PMC (life sciences)</option></select></label>
            <label>Search query<input id="q" class="input" placeholder='e.g. "open science" AND library' value="institutional repositories"></label>
            <small class="muted">Scopus or Web of Science syntax, such as TITLE-ABS-KEY(…) or TS=(…), is translated automatically.</small>
            <div class="row"><label>From<input id="yf" class="input" type="number" min="1900" max="${y}" value="2015"></label><label>To<input id="yt" class="input" type="number" min="1900" max="${y}" value="${y}"></label><label>Max records<input id="mx" class="input" type="number" min="10" max="10000" step="10" value="500"></label></div>
            <label>Result order<select id="sortby" class="input"><option value="">Source default order</option><option value="cited">Most cited first (Europe PMC, Crossref)</option></select></label>
            <label class="check"><input type="checkbox" id="fallback" checked> If this source fails, try the other sources automatically</label>
            <details class="more"><summary>OpenAlex API key (optional, free)</summary><div>
              <label class="sr-only" for="oakey">OpenAlex API key</label><input id="oakey" class="input" type="password" autocomplete="off" placeholder="Paste your key from openalex.org/settings/api-key">
              <small class="muted">OpenAlex meters use. Without a key, everyone on your network shares a small daily budget; a free key gives you your own. The key is kept only in this browser. Crossref and Europe PMC need no key. For Scopus or Web of Science, export the records there and upload the file in panel 01.</small>
            </div></details>
            <button class="btn btn--primary" id="fetch">Fetch records</button>
            <ol id="fetch-log" class="fetch-log" aria-live="polite" hidden></ol>
          </div>
        </div>
        <div class="card card--accent-c">
          <div class="card__head"><h3><span class="step-no">③</span>Paste text or try the demo</h3><p class="card__sub">Interviews, open-ended survey answers, tweets, policies: one document per paragraph.</p></div>
          <div class="card__body form">
            <textarea id="paste" class="input" rows="5" placeholder="Paste text here. Blank lines separate documents."></textarea>
            <div class="row"><button class="btn" id="usepaste">Analyse pasted text</button><button class="btn btn--primary" id="demo">Load demo (600 records)</button></div>
            <small class="muted">The demo contains 600 OpenAlex records on “information literacy” (2010–2025), retrieved via the OpenAlex API.</small>
          </div>
        </div>
      </div>
      ${card('Supported inputs', `<div class="formats">${[
        ['Scopus', 'CSV, RIS, BibTeX'], ['Web of Science', 'Plain text (savedrecs.txt), tab-delimited, BibTeX'], ['PubMed / MEDLINE', '.nbib / .txt'], ['Lens.org', 'CSV, RIS, BibTeX'], ['Dimensions', 'CSV, Excel'], ['OpenAlex', 'JSON, CSV, live API'], ['Crossref', 'JSON, live API'], ['Europe PMC', 'live API'], ['Zotero / Mendeley / EndNote', 'RIS, BibTeX, CSV'], ['Google Scholar / Publish or Perish', 'CSV, RIS'], ['Any spreadsheet', 'CSV, TSV, XLSX with a text column'], ['Raw text', 'TXT, pasted text']
      ].map(([a, b]) => `<div class="fmt"><b>${a}</b><span>${b}</span></div>`).join('')}</div>`)}
      `;
      U.renderDsBar();
      const handleFiles = async files => U.safe('Import failed', async () => {
        const append = $('#append').checked && S.raw.length; let recs = [], fmts = [];
        U.busy(true, 'Reading ' + files.length + ' file(s)…');
        for (const f of files) {
          let res;
          if (/\.(xlsx|xls)$/i.test(f.name)) res = Parsers.parseWorkbook(new Uint8Array(await f.arrayBuffer()), f.name);
          else {
            if (!f.size) { U.toast(`${f.name} is empty`, 'error'); continue; }
            const dec = Parsers.decode(await f.arrayBuffer());
            if (dec.binary) { U.toast(`${f.name} is not a text export (binary content). Export from the database as CSV, RIS, BibTeX or plain text.`, 'error'); continue; }
            res = Parsers.parseText(dec.text, f.name);
            if (dec.encoding !== 'UTF-8' && res.records.length) U.toast(`${f.name} was read as ${dec.encoding}`, 'info');
          }
          if (!res.records.length) { U.toast(`No records recognised in ${f.name}`, 'error'); continue; }
          recs = recs.concat(res.records); fmts.push(res.format);
        }
        U.busy(false);
        if (!recs.length) return;
        U.loadRecords(recs, [...new Set(fmts)].join(' + '), files.length === 1 ? files[0].name : files.length + ' files', append);
        location.hash = '#/checker';
      });
      $('#file').addEventListener('change', e => handleFiles([...e.target.files]));
      const drop = $('#drop');
      ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('drop--on'); }));
      ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('drop--on'); }));
      drop.addEventListener('drop', e => handleFiles([...e.dataTransfer.files]));
      drop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') $('#file').click(); });
      $('#demo').addEventListener('click', () => U.safe('Demo failed', async () => {
        U.busy(true, 'Loading demo dataset…'); const js = await (await fetch('data/demo_openalex.json')).json(); U.busy(false);
        U.loadRecords(Parsers.fromOpenAlex(js), 'OpenAlex JSON', 'Demo: information literacy', false); location.hash = '#/dashboard';
      }));
      $('#usepaste').addEventListener('click', () => { const t = $('#paste').value.trim(); if (!t) return U.toast('Paste some text first', 'error'); const r = Parsers.parseText(t, 'Pasted'); U.loadRecords(r.records, r.format, 'Pasted text', $('#append').checked && S.raw.length); location.hash = '#/wordfreq'; });
      try { $('#oakey').value = localStorage.getItem('bt_oa_key') || ''; } catch (e) { }
      $('#oakey').addEventListener('change', () => { try { localStorage.setItem('bt_oa_key', $('#oakey').value.trim()); } catch (e) { } });
      $('#fetch').addEventListener('click', () => U.safe('Fetch failed', async () => {
        try { localStorage.setItem('bt_oa_key', $('#oakey').value.trim()); } catch (e) { }
        const raw = $('#q').value.trim(); if (!raw) return U.toast('Enter a search query', 'error');
        const cq = Parsers.cleanQuery(raw);
        const NAMES = { openalex: 'OpenAlex', crossref: 'Crossref', europepmc: 'Europe PMC' };
        const FNS = { openalex: Parsers.fetchOpenAlex, crossref: Parsers.fetchCrossref, europepmc: Parsers.fetchEuropePmc };
        const first = $('#api').value; const order = $('#fallback').checked ? [first, ...['openalex', 'crossref', 'europepmc'].filter(a => a !== first)] : [first];
        const append = $('#append').checked && S.raw.length;
        const log = $('#fetch-log'); const lines = [];
        const say = (t, k = '') => { lines.push([t, k]); log.hidden = false; log.innerHTML = lines.map(([t, k]) => `<li class="${k}">${esc(t)}</li>`).join(''); };
        log.innerHTML = ''; log.hidden = true;
        if (cq.changed) say(`Query translated for the open APIs: ${cq.q}`, 'info');
        let cancelled = false; const btn = $('#fetch'); btn.disabled = true;
        try {
          for (const api of order) {
            if (cancelled) break;
            const name = NAMES[api]; const notes = [];
            const opts = { from: +$('#yf').value || null, to: +$('#yt').value || null, max: +$('#mx').value || 500, sort: $('#sortby').value, notes };
            say(`Searching ${name}…`);
            U.busy(true, `Fetching from ${name}…`, 0); U.busyCancel(() => { cancelled = true; });
            try {
              const recs = await FNS[api](cq.q, opts, (n, tot) => { if (cancelled) throw new Error(Parsers.CANCEL); U.busy(true, `Fetching from ${name}: ${fmt(n)} of ${fmt(tot)}`, tot ? n / tot : 0); });
              notes.forEach(n => say(n, 'warn'));
              if (!recs.length) { say(`${name} returned no records for this query and year range.`, 'warn'); continue; }
              // Europe PMC ranks on an index-time citation count that can differ slightly from the live count returned; re-sort so the order is exact.
              if (opts.sort === 'cited') recs.sort((a, b) => (b.citations || 0) - (a.citations || 0));
              say(`${name}: ${fmt(recs.length)} records retrieved.`, 'ok');
              U.busy(false); U.busyCancel(null);
              U.loadRecords(recs, name + ' API', `${name}: “${cq.q}”`, append);
              if (api !== first) U.toast(`${NAMES[first]} was not available, so the records were fetched from ${name} instead.`, 'info');
              location.hash = '#/dashboard'; return;
            } catch (e) {
              if (e.message === Parsers.CANCEL) { cancelled = true; say('Retrieval cancelled.', 'warn'); break; }
              say(`${name}: ${e.message}`, 'err');
            }
          }
          if (!cancelled) U.toast(order.length > 1 ? 'None of the sources returned records. The reasons are listed under the Fetch button.' : 'No records were retrieved. The reason is listed under the Fetch button.', 'error');
        } finally { U.busy(false); U.busyCancel(null); btn.disabled = false; }
      }));
    }
  };

  /* =============================== DATA CHECKER =============================== */
  V.checker = {
    title: 'Data checker', group: 'Workspace', icon: '✓',
    render(root) {
      if (needData(root)) return;
      const D = S.docs, n = D.length || 1;
      const fields = [['Title', d => d.title], ['Abstract', d => d.abstract], ['Authors', d => d.authors.length], ['Year', d => d.year], ['Source', d => d.source], ['Author keywords', d => d.keywords.length], ['Index keywords', d => d.indexKeywords.length], ['Citations', d => d.citations > 0], ['DOI', d => d.doi], ['Document type', d => d.docType], ['Affiliations', d => d.affiliations.length], ['Countries', d => d.countries.length]];
      const comp = fields.map(([f, g]) => [f, D.filter(g).length / n * 100]);
      const has = Object.fromEntries(comp);
      const ready = [
        ['Word frequency, N-grams, KWIC, Sentiment, Document map', has.Title > 50 || has.Abstract > 50, 'Title or abstract'],
        ['Topic modelling (LDA / NMF)', has.Abstract > 30 || has.Title > 80, 'Abstract recommended'],
        ['Keyword stemming, Co-occurrence, Association rules, Thematic map', has['Author keywords'] > 20 || has['Index keywords'] > 20 || has.Abstract > 30, 'Keywords or abstracts'],
        ['Burst detection, Trend topics, Topic evolution', has.Year > 80, 'Publication year'],
        ['Scattertext (category comparison)', has.Year > 50 || has['Document type'] > 50 || has.Source > 50, 'A category field'],
        ['Sunburst / Treemap', has.Year > 50 || has.Source > 50, 'Year, source or type'],
        ['Bibliometric laws, impact indicators', has.Authors > 50 && has.Source > 30, 'Authors, sources'],
        ['Collaboration and country analysis', has.Countries > 20, 'Affiliations / countries'],
        ['Three-field plot', has.Authors > 30, 'Two or more categorical fields']
      ];
      root.innerHTML = `
        <div class="grid grid--4 kpis">
          ${kpi('Records loaded', fmt(S.rawCount), 'raw rows across files', 'a')}${kpi('Duplicates merged', fmt(S.removedDup), 'by DOI or normalised title', 'b')}${kpi('In analysis', fmt(D.length), 'after filters', 'c')}${kpi('Pre-processing', fmt(S.prepMs || 0) + ' ms', 'tokenised & normalised', 'd')}
        </div>
        <div class="grid grid--2">
          ${card('Field completeness', chart('chk-comp', 380), '', 'Detected format: <b>' + esc(S.format) + '</b>')}
          ${card('Module readiness', `<ul class="ready">${ready.map(([m, ok, need]) => `<li class="${ok ? 'ok' : 'no'}"><span>${ok ? '✔' : '✖'}</span><div><b>${m}</b><small>${ok ? 'Ready' : 'Needs: ' + need}</small></div></li>`).join('')}</ul>`)}
        </div>
        ${card('Records', '<div id="chk-tbl"></div>', '', 'Search, sort and export the parsed records.')}`;
      plot('chk-comp', [{ type: 'bar', orientation: 'h', y: comp.map(c => c[0]).reverse(), x: comp.map(c => c[1]).reverse(), marker: { color: comp.map(c => c[1]).reverse(), colorscale: U.seq(), cmin: 0, cmax: 100 }, text: comp.map(c => c[1].toFixed(0) + '%').reverse(), textposition: 'auto', hovertemplate: '%{y}: %{x:.1f}%<extra></extra>' }], { xaxis: { range: [0, 100], title: '% of records with field' }, margin: { l: 120, r: 20, t: 10, b: 50 } });
      table('chk-tbl', [
        { key: 'title', label: 'Title', fmt: d => `<span class="clip">${esc(d.title)}</span>` }, { key: 'authors', label: 'Authors', raw: d => d.authors.slice(0, 3).join('; ') + (d.authors.length > 3 ? ' et al.' : '') },
        { key: 'year', label: 'Year', num: true }, { key: 'source', label: 'Source', fmt: d => `<span class="clip">${esc(d.source)}</span>` }, { key: 'citations', label: 'Cited by', num: true },
        { key: 'docType', label: 'Type' }, { key: 'doi', label: 'DOI', fmt: d => d.doi ? `<a href="https://doi.org/${esc(d.doi)}" target="_blank" rel="noopener">${esc(d.doi)}</a>` : '' }
      ], D, { name: 'records', sort: 'citations' });
    }
  };
  function kpi(label, value, sub, tone) { return `<div class="kpi kpi--${tone}"><span class="kpi__label">${label}</span><b class="kpi__value">${value}</b><small>${sub}</small></div>`; }
  U.kpi = kpi;

  /* ================================= DASHBOARD ================================= */
  V.dashboard = {
    title: 'Dashboard', group: 'Overview', icon: '◧',
    render(root) {
      if (needData(root)) return;
      const D = S.docs, o = Analytics.overview(D), an = Analytics.annual(D);
      root.innerHTML = `
        <div class="grid grid--6 kpis">
          ${kpi('Documents', fmt(o.docs), o.yMin ? o.yMin + '–' + o.yMax : '', 'a')}${kpi('Sources', fmt(o.sources), 'journals, books, venues', 'b')}${kpi('Authors', fmt(o.authors), fmt(o.singleAuthored) + ' single-authored docs', 'c')}
          ${kpi('Citations', fmt(o.totalCites), fmt(o.meanCites, 2) + ' per document', 'd')}${kpi('h-index / g-index', o.h + ' / ' + o.g, 'of the whole set', 'e')}${kpi('Annual growth', fmt(o.cagr, 2) + '%', 'compound annual rate', 'f')}
          ${kpi('Co-authors / doc', fmt(o.coAuthorsPerDoc, 2), 'collaboration index ' + fmt(o.collabIndex, 2), 'b')}${kpi('International co-authorship', fmt(o.intlCollab, 1) + '%', 'docs with 2+ countries', 'c')}${kpi('Author keywords', fmt(o.keywords), 'unique', 'd')}
          ${kpi('Countries', fmt(o.countries), 'from affiliations', 'e')}${kpi('With abstract', fmt(o.withAbstract / Math.max(1, o.docs) * 100, 0) + '%', fmt(o.withAbstract) + ' documents', 'f')}${kpi('Mean document age', fmt(o.meanAge, 1) + ' y', 'years since publication', 'a')}
        </div>
        <div class="grid grid--2-1">
          ${card('Annual scientific production', chart('db-annual', 360), '', 'Bars: documents. Line: mean citations per document per year since publication.')}
          ${card('Document types', chart('db-types', 360))}
        </div>
        <div class="grid grid--2">
          ${card('Most productive sources', chart('db-src', 420))}${card('Most productive authors', chart('db-auth', 420))}
        </div>
        <div class="grid grid--2-1">
          ${card('Country scientific production', chart('db-map', 420))}${card('Top author keywords', chart('db-kw', 420))}
        </div>
        ${card('Most cited documents', '<div id="db-cited"></div>')}`;
      plot('db-annual', [
        { type: 'bar', x: an.map(a => a.year), y: an.map(a => a.n), name: 'Documents', marker: { color: U.pal()[0] }, hovertemplate: '%{x}: %{y} docs<extra></extra>' },
        { type: 'scatter', mode: 'lines+markers', x: an.map(a => a.year), y: an.map(a => a.meanCitesPerYear), name: 'Mean citations / doc / year', yaxis: 'y2', line: { color: U.pal()[2], width: 3, shape: 'spline' } }
      ], { yaxis: { title: 'Documents' }, yaxis2: { overlaying: 'y', side: 'right', title: 'Mean TC per year', showgrid: false }, legend: { orientation: 'h', y: 1.12 } });
      const types = Analytics.top(Analytics.count(D.map(d => [d.docType || 'Unspecified'])), 10);
      plot('db-types', [{ type: 'pie', hole: .55, labels: types.map(t => t[0]), values: types.map(t => t[1]), marker: { colors: U.pal() }, textinfo: 'percent', textposition: 'inside', hovertemplate: '%{label}: %{value}<extra></extra>' }], { uniformtext: { minsize: 10, mode: 'hide' }, showlegend: true, legend: { orientation: 'v', x: 1, y: .5 }, margin: { l: 10, r: 10, t: 10, b: 10 } });
      const hbar = (id, arr, color) => plot(id, [{ type: 'bar', orientation: 'h', y: arr.map(a => a[0]).reverse(), x: arr.map(a => a[1]).reverse(), marker: { color, opacity: .9 }, hovertemplate: '%{y}: %{x}<extra></extra>' }], { margin: { l: 10, r: 20, t: 10, b: 40 }, yaxis: { automargin: true, tickfont: { size: 11 } } });
      hbar('db-src', Analytics.top(Analytics.count(D.map(d => d.source ? [d.source.length > 55 ? d.source.slice(0, 52) + '…' : d.source] : [])), 15), U.pal()[1]);
      hbar('db-auth', Analytics.top(Analytics.count(D.map(d => d.authors)), 15), U.pal()[4]);
      const kw = Analytics.top(Analytics.count(D.map(d => d._kw.length ? d._kw : d._ikw)), 15).map(([k, v]) => [L(k), v]);
      hbar('db-kw', kw, U.pal()[3]);
      const ctry = Analytics.top(Analytics.count(D.map(d => d.countries)), 200);
      plot('db-map', [{ type: 'choropleth', locationmode: 'country names', locations: ctry.map(c => c[0]), z: ctry.map(c => c[1]), colorscale: U.seq(), reversescale: S.palette !== 'mono', marker: { line: { color: '#fff', width: .4 } }, colorbar: { title: 'Docs', thickness: 12 }, hovertemplate: '%{location}: %{z}<extra></extra>' }], { geo: { showframe: false, showcoastlines: false, projection: { type: 'natural earth' }, bgcolor: 'rgba(0,0,0,0)', showland: true, landcolor: S.theme === 'dark' ? '#374151' : '#EEF2F7' }, margin: { l: 0, r: 0, t: 0, b: 0 } });
      const now = new Date().getFullYear();
      table('db-cited', [{ key: 'title', label: 'Title', fmt: d => `<span class="clip">${esc(d.title)}</span>` }, { key: 'authors', label: 'First author', raw: d => d.authors[0] || '' }, { key: 'year', label: 'Year', num: true }, { key: 'source', label: 'Source', fmt: d => `<span class="clip">${esc(d.source)}</span>` }, { key: 'citations', label: 'Total citations', num: true }, { key: 'tcy', label: 'TC per year', num: true, raw: d => d.year ? +(d.citations / Math.max(1, now - d.year + 1)).toFixed(2) : 0 }], D, { name: 'most_cited', sort: 'citations', pageSize: 10 });
    }
  };

  /* ============================ WORD FREQUENCY / N-GRAMS ============================ */
  V.wordfreq = {
    title: 'Word frequency & N-grams', group: 'Text mining', icon: 'Aa',
    render(root) {
      if (needData(root)) return;
      root.innerHTML = `<div class="controls">
        <label>N-gram<select id="wf-n" class="input"><option value="1">Unigrams</option><option value="2">Bigrams</option><option value="3">Trigrams</option><option value="12">Uni + bigrams</option></select></label>
        <label>Rank by<select id="wf-m" class="input"><option value="tf">Term frequency</option><option value="df">Document frequency</option><option value="tfidf">TF-IDF</option></select></label>
        <label>Top N<input id="wf-k" class="input" type="number" min="5" max="500" value="30"></label>
        <button class="btn btn--primary" id="wf-run">Update</button></div>
        <div class="grid grid--4 kpis" id="wf-kpi"></div>
        <div class="grid grid--2">${card('Most frequent terms', chart('wf-bar', 560))}${card('Word cloud', '<div class="cloud-wrap"><canvas id="wf-cloud" width="1400" height="1000" aria-label="Word cloud"></canvas></div><div class="row"><button class="btn btn--ghost btn--sm" id="wf-cloud-dl">⤓ TIFF + PNG (600 dpi)</button></div>')}</div>
        <div class="grid grid--2">${card("Zipf's law (rank–frequency)", chart('wf-zipf', 380), '', 'A slope close to −1 indicates typical natural-language distribution.')}${card('Term table', '<div id="wf-tbl"></div>')}</div>`;
      const run = () => {
        const n = $('#wf-n').value, m = $('#wf-m').value, k = +$('#wf-k').value || 30;
        const docTerms = S.docs.map(d => n === '1' ? d._tok : n === '12' ? [...d._tok, ...NLP.ngrams(d._segs, 2)] : NLP.ngrams(d._segs, +n));
        const stats = Analytics.tfidf(docTerms, 1e9);
        const key = m === 'tf' ? 'tf' : m === 'df' ? 'df' : 'tfidf';
        stats.sort((a, b) => b[key] - a[key]);
        const tokens = stats.reduce((s, x) => s + x.tf, 0), types = stats.length, hapax = stats.filter(x => x.tf === 1).length;
        $('#wf-kpi').innerHTML = kpi('Tokens', fmt(tokens), 'after cleaning', 'a') + kpi('Types', fmt(types), 'distinct terms', 'b') + kpi('Type–token ratio', fmt(types / Math.max(1, tokens), 3), 'lexical diversity', 'c') + kpi('Hapax legomena', fmt(hapax), fmt(hapax / Math.max(1, types) * 100, 1) + '% of types', 'd');
        const top = stats.slice(0, k);
        plot('wf-bar', [{ type: 'bar', orientation: 'h', y: top.map(t => L(t.term)).reverse(), x: top.map(t => t[key]).reverse(), marker: { color: top.map((_, i) => U.pal()[i % U.pal().length]).reverse() }, hovertemplate: '%{y}: %{x:.2f}<extra></extra>' }], { margin: { l: 10, r: 20, t: 10, b: 40 }, xaxis: { title: { tf: 'Frequency', df: 'Documents', tfidf: 'TF-IDF' }[key] } });
        const cloud = stats.slice(0, 180); const mx = cloud[0] ? cloud[0][key] : 1;
        const pal = U.pal();
        try { const cv = $('#wf-cloud'); const W = cv.width || 800; const big = Math.max(40, Math.min(90, W / 10)); const ctx = cv.getContext && cv.getContext('2d'); if (ctx) ctx.clearRect(0, 0, cv.width, cv.height); S._cloud = { list: cloud.slice(0, 150).filter(t => t[key] > 0).map(t => [String(L(t.term)).slice(0, 28), t[key]]), mx, big, W, H: cv.height, pal }; WordCloud(cv, { list: S._cloud.list, weightFactor: s => 11 + big * Math.sqrt(s / (mx || 1)), fontFamily: 'Inter, sans-serif', color: w => { let h = 0; for (const ch of String(w)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return pal[h % Math.min(pal.length, 8)]; }, backgroundColor: S.theme === 'dark' ? '#111827' : '#ffffff', rotateRatio: .25, rotationSteps: 2, gridSize: 10, shrinkToFit: false, drawOutOfBound: false }); } catch (e) { console.warn(e); }
        const zip = stats.slice().sort((a, b) => b.tf - a.tf).slice(0, 2000);
        plot('wf-zipf', [{ type: 'scattergl', mode: 'markers', x: zip.map((_, i) => i + 1), y: zip.map(t => t.tf), text: zip.map(t => L(t.term)), marker: { size: 5, color: U.pal()[5] }, hovertemplate: '%{text}: rank %{x}, freq %{y}<extra></extra>' }], { xaxis: { type: 'log', title: 'Rank' }, yaxis: { type: 'log', title: 'Frequency' }, margin: { t: 10 } });
        table('wf-tbl', [{ key: 'term', label: 'Term', raw: t => L(t.term) }, { key: 'tf', label: 'TF', num: true }, { key: 'df', label: 'DF', num: true }, { key: 'tfidf', label: 'TF-IDF', num: true, raw: t => +t.tfidf.toFixed(2) }], stats.slice(0, 5000), { name: 'term_frequencies', sort: key, pageSize: 10 });
      };
      $('#wf-run').addEventListener('click', run);
      $('#wf-cloud-dl').addEventListener('click', () => PUB.wordcloud(S._cloud));
      run();
    }
  };

  /* ================================ KEYWORDS STEM ================================ */
  V.stem = {
    title: 'Keywords stem', group: 'Text mining', icon: '✂',
    render(root) {
      if (needData(root)) return;
      root.innerHTML = `<div class="controls">
        <label>Keyword field<select id="ks-f" class="input"><option value="keywords">Author keywords</option><option value="indexKeywords">Index keywords / Keywords Plus / MeSH</option></select></label>
        <label>Method<select id="ks-m" class="input"><option value="lemma">Lemmatisation (readable)</option><option value="stem">Porter stemming (aggressive)</option><option value="none">Case &amp; punctuation only</option></select></label>
        <button class="btn btn--primary" id="ks-run">Normalise</button><span class="spacer"></span>
        <button class="btn" id="ks-dl">Download cleaned dataset (Scopus-style CSV)</button></div>
        <div class="grid grid--4 kpis" id="ks-kpi"></div>
        <div class="grid grid--2">${card('Merged variant groups', '<div id="ks-tbl"></div>', '', 'Keywords that collapse to the same normalised form. Use the thesaurus in Pre-processing to merge synonyms too.')}${card('Top normalised keywords', chart('ks-bar', 520))}</div>`;
      let lastMap = null;
      const run = () => {
        const f = $('#ks-f').value, m = $('#ks-m').value; const groups = new Map(); let raw = new Set();
        S.docs.forEach(d => d[f].forEach(k => { const lk = k.toLowerCase().trim(); raw.add(lk); let n = NLP.normTerm(k, m); n = S.thes.get(n) || n; if (!groups.has(n)) groups.set(n, new Map()); const g = groups.get(n); g.set(lk, (g.get(lk) || 0) + 1); }));
        const rows = [...groups.entries()].map(([n, g]) => { const vars = [...g.entries()].sort((a, b) => b[1] - a[1]); return { norm: vars[0][0], key: n, variants: vars.map(v => `${v[0]} (${v[1]})`).join('; '), nvar: vars.length, total: vars.reduce((s, v) => s + v[1], 0) }; });
        lastMap = { f, m, groups };
        const merged = rows.filter(r => r.nvar > 1);
        $('#ks-kpi').innerHTML = kpi('Raw unique keywords', fmt(raw.size), 'lower-cased', 'a') + kpi('After normalisation', fmt(groups.size), 'unique forms', 'b') + kpi('Reduction', fmt((1 - groups.size / Math.max(1, raw.size)) * 100, 1) + '%', 'vocabulary shrinkage', 'c') + kpi('Variant groups', fmt(merged.length), 'two or more spellings merged', 'd');
        table('ks-tbl', [{ key: 'norm', label: 'Preferred form' }, { key: 'variants', label: 'Variants (frequency)', fmt: r => `<span class="clip clip--wide">${esc(r.variants)}</span>` }, { key: 'nvar', label: 'Variants', num: true }, { key: 'total', label: 'Total', num: true }], merged.length ? merged : rows, { name: 'keyword_groups', sort: 'nvar' });
        const top = rows.sort((a, b) => b.total - a.total).slice(0, 25);
        plot('ks-bar', [{ type: 'bar', orientation: 'h', y: top.map(t => t.norm).reverse(), x: top.map(t => t.total).reverse(), marker: { color: U.pal()[6] } }], { margin: { l: 10, r: 20, t: 10, b: 40 } });
      };
      $('#ks-run').addEventListener('click', run);
      $('#ks-dl').addEventListener('click', () => {
        if (!lastMap) run(); const { f, m } = lastMap;
        const nk = d => [...new Set(d[f].map(k => { let n = NLP.normTerm(k, m); n = S.thes.get(n) || n; const g = lastMap.groups.get(n); return g ? [...g.entries()].sort((a, b) => b[1] - a[1])[0][0] : n; }))];
        const cols = U.SCOPUS_COLS(f, nk);
        U.download('scopus_normalised_keywords.csv', U.toCSV(S.docs, cols), 'text/csv;charset=utf-8');
      });
      run();
    }
  };
  U.SCOPUS_COLS = (f, nk) => [
    { key: 'authors', label: 'Authors', raw: d => d.authors.join('; ') }, { key: 'title', label: 'Title' }, { key: 'year', label: 'Year' }, { key: 'source', label: 'Source title' },
    { key: 'citations', label: 'Cited by' }, { key: 'doi', label: 'DOI' }, { key: 'affiliations', label: 'Affiliations', raw: d => d.affiliations.join('; ') }, { key: 'abstract', label: 'Abstract' },
    { key: 'keywords', label: 'Author Keywords', raw: d => (f === 'keywords' && nk ? nk(d) : d.keywords).join('; ') }, { key: 'indexKeywords', label: 'Index Keywords', raw: d => (f === 'indexKeywords' && nk ? nk(d) : d.indexKeywords).join('; ') },
    { key: 'docType', label: 'Document Type' }, { key: 'publisher', label: 'Publisher' }, { key: 'language', label: 'Language of Original Document' }, { key: 'oa', label: 'Open Access' }, { key: 'countries', label: 'Countries', raw: d => d.countries.join('; ') }, { key: 'refs', label: 'References', raw: d => (d.refs || []).join('; ') }, { key: 'oaid', label: 'OpenAlex ID', raw: d => (d.extra && d.extra.oaid) || '' }
  ];

  /* ================================ TOPIC MODELLING ================================ */
  V.topics = {
    title: 'Topic modelling', group: 'Text mining', icon: '◎',
    render(root) {
      if (needData(root)) return;
      root.innerHTML = `<div class="controls">
        <label>Algorithm<select id="tm-a" class="input"><option value="lda">LDA (collapsed Gibbs sampling)</option><option value="nmf">NMF (TF-IDF, multiplicative updates)</option></select></label>
        <label>Topics (K)<input id="tm-k" class="input" type="number" min="2" max="40" value="8"></label>
        <label>Iterations<input id="tm-i" class="input" type="number" min="20" max="2000" value="200"></label>
        <label title="Dirichlet prior on document–topic distributions">α<input id="tm-al" class="input" type="number" step="0.01" value="0.1"></label>
        <label title="Dirichlet prior on topic–word distributions">β<input id="tm-be" class="input" type="number" step="0.001" value="0.01"></label>
        <label title="LDAvis relevance weight (1 = probability, 0 = lift)">λ<input id="tm-la" class="input" type="number" step="0.1" min="0" max="1" value="0.6"></label>
        <label>Min doc freq<input id="tm-df" class="input" type="number" min="1" value="3"></label>
        <label class="check"><input type="checkbox" id="tm-bi" checked> Include bigrams</label>
        <button class="btn btn--primary" id="tm-run">Run model</button><button class="btn" id="tm-auto">Suggest K (coherence)</button></div>
        <div id="tm-out"><div class="hint">Choose parameters and press <b>Run model</b>. The model runs in a background thread; large corpora remain responsive.</div></div>`;
      $('#tm-run').addEventListener('click', () => U.safe('Topic model failed', run));
      $('#tm-auto').addEventListener('click', () => U.safe('K search failed', auto));
      const params = () => ({ a: $('#tm-a').value, K: Math.max(2, +$('#tm-k').value || 8), iters: +$('#tm-i').value || 200, alpha: +$('#tm-al').value || 0.1, beta: +$('#tm-be').value || 0.01, lambda: +$('#tm-la').value, minDf: +$('#tm-df').value || 3, bigrams: $('#tm-bi').checked });
      async function auto() {
        const p = params(); const vb = U.buildVocab({ minDf: p.minDf, bigrams: p.bigrams, maxVocab: 3000 });
        if (vb.V < 10) throw new Error('Vocabulary too small; lower minimum document frequency');
        const res = [];
        for (let K = 2; K <= 15; K++) {
          const r = await U.work({ task: p.a, docs: vb.docs, rows: vb.rows, V: vb.V, K, iters: p.a === 'lda' ? 60 : 60, alpha: p.alpha, beta: p.beta, vocab: vb.vocab, termFreq: vb.termFreq, lambda: 1, topN: 10 }, `Evaluating K = ${K} of 15…`);
          res.push({ K, coh: r.topics.reduce((s, t) => s + t.coherence, 0) / K, perp: r.perplexity });
        }
        const best = res.reduce((a, b) => b.coh > a.coh ? b : a);
        $('#tm-out').innerHTML = card('Model selection: mean UMass coherence by K', chart('tm-coh', 360), '', `Higher (closer to 0) is better. Suggested K = <b>${best.K}</b>. Inspect interpretability as well before deciding.`);
        plot('tm-coh', [{ x: res.map(r => r.K), y: res.map(r => r.coh), mode: 'lines+markers', name: 'UMass coherence', line: { width: 3, color: U.pal()[0] } }].concat(res[0].perp ? [{ x: res.map(r => r.K), y: res.map(r => r.perp), mode: 'lines+markers', name: 'Perplexity', yaxis: 'y2', line: { dash: 'dot', color: U.pal()[2] } }] : []), { xaxis: { title: 'Number of topics (K)', dtick: 1 }, yaxis: { title: 'Coherence' }, yaxis2: { overlaying: 'y', side: 'right', title: 'Perplexity', showgrid: false } });
        $('#tm-k').value = best.K;
      }
      async function run() {
        const p = params(); let vb = U.buildVocab({ minDf: p.minDf, bigrams: p.bigrams, maxVocab: 6000 });
        if (vb.V < 10 && p.minDf > 1) { vb = U.buildVocab({ minDf: 1, bigrams: p.bigrams, maxVocab: 6000 }); U.toast('Small corpus: minimum document frequency relaxed to 1', 'info'); }
        if (vb.V < 10) throw new Error('Vocabulary too small for topic modelling; add more documents');
        if (p.K > Math.max(2, vb.docs.length)) { p.K = Math.max(2, Math.min(p.K, vb.docs.length)); $('#tm-k').value = p.K; }
        const r = await U.work({ task: p.a, docs: vb.docs, rows: vb.rows, V: vb.V, K: p.K, iters: p.iters, alpha: p.alpha, beta: p.beta, vocab: vb.vocab, termFreq: vb.termFreq, lambda: p.lambda, topN: 15, seed: 42 }, (p.a === 'lda' ? 'Sampling LDA' : 'Factorising NMF') + ' with K = ' + p.K + '…');
        S.lastTopics = { ...r, params: p };
        const names = r.topics.map((t, i) => `T${i + 1}: ${t.terms.slice(0, 3).map(x => L(x.term)).join(', ')}`);
        const pal = U.pal();
        $('#tm-out').innerHTML = `<div class="grid grid--4 kpis">${kpi('Vocabulary', fmt(vb.V), 'terms modelled', 'a')}${kpi('Mean UMass coherence', fmt(r.topics.reduce((s, t) => s + t.coherence, 0) / p.K, 3), 'closer to 0 is better', 'b')}${kpi('Perplexity', r.perplexity ? fmt(r.perplexity, 1) : 'n/a', p.a === 'lda' ? 'training set' : 'not defined for NMF', 'c')}${kpi('Documents', fmt(S.docs.length), 'with topic mixtures', 'd')}</div>
          <div class="grid grid--2">${card('Intertopic distance map', chart('tm-map', 460), '', 'Classical MDS on Jensen–Shannon distances. Bubble area = topic prevalence.')}${card('Topic prevalence over time', chart('tm-time', 460), '', 'Mean document–topic share per year.')}</div>
          ${card('Top terms per topic', '<div class="topic-grid" id="tm-grid"></div>', '', 'Ranked by LDAvis relevance (λ = ' + p.lambda + '). Hover for probabilities.')}
          <div class="grid grid--2">${card('Topic similarity', chart('tm-sim', 440))}${card('Documents by dominant topic', '<div id="tm-docs"></div>')}</div>
          <div class="row"><button class="btn" id="tm-dl1">Download topic–term table</button><button class="btn" id="tm-dl2">Download document–topic matrix</button></div>`;
        plot('tm-map', [{ type: 'scatter', mode: 'markers+text', x: r.coords.map(c => c[0]), y: r.coords.map(c => c[1]), text: r.topics.map((_, i) => 'T' + (i + 1)), textfont: { color: '#fff', size: 13 }, hovertext: names.map((n, i) => n + '<br>Prevalence: ' + (r.prevalence[i] * 100).toFixed(1) + '%'), hoverinfo: 'text', marker: { size: r.prevalence.map(x => 18 + Math.sqrt(x) * 160), color: r.topics.map((_, i) => pal[i % pal.length]), opacity: .8, line: { color: '#fff', width: 2 } } }], { xaxis: { title: 'PC1', zeroline: true }, yaxis: { title: 'PC2', zeroline: true }, margin: { t: 10 } });
        const years = [...new Set(S.docs.map(d => d.year).filter(Boolean))].sort();
        if (years.length > 1) {
          const traces = r.topics.map((_, k) => ({ type: 'scatter', mode: 'lines', stackgroup: 'one', groupnorm: 'percent', name: 'T' + (k + 1), x: years, y: years.map(y => { let s = 0; S.docs.forEach((d, i) => { if (d.year === y) s += r.theta[i][k]; }); return s; }), line: { width: .5, color: pal[k % pal.length] }, hovertemplate: names[k] + '<br>%{x}: %{y:.1f}%<extra></extra>' }));
          plot('tm-time', traces, { yaxis: { title: '% of yearly topic mass', ticksuffix: '%' }, margin: { t: 10 } });
        } else $('#tm-time').innerHTML = '<p class="muted">Needs more than one publication year.</p>';
        const grid = $('#tm-grid');
        r.topics.forEach((t, k) => { const d = document.createElement('div'); d.className = 'topic-card'; d.innerHTML = `<h4 style="border-color:${pal[k % pal.length]}">Topic ${k + 1} <small>${(r.prevalence[k] * 100).toFixed(1)}% · coherence ${t.coherence.toFixed(2)}</small></h4><div class="chart" id="tm-t${k}" data-name="topic_${k + 1}" style="height:300px"></div>`; grid.appendChild(d);
          const top = t.terms.slice(0, 12).reverse();
          plot('tm-t' + k, [{ type: 'bar', orientation: 'h', y: top.map(x => L(x.term)), x: top.map(x => x.prob), marker: { color: pal[k % pal.length] }, hovertemplate: '%{y}: p = %{x:.4f}<extra></extra>' }], { margin: { l: 10, r: 10, t: 4, b: 30 }, xaxis: { showticklabels: false }, yaxis: { tickfont: { size: 11 } } });
        });
        plot('tm-sim', [{ type: 'heatmap', z: r.sim, x: r.topics.map((_, i) => 'T' + (i + 1)), y: r.topics.map((_, i) => 'T' + (i + 1)), colorscale: U.seq(), hovertemplate: '%{y} ↔ %{x}: %{z:.2f}<extra></extra>' }], { margin: { t: 10, l: 50 } });
        const docRows = S.docs.map((d, i) => { const th = r.theta[i]; let b = 0; th.forEach((x, k) => { if (x > th[b]) b = k; }); return { title: d.title, year: d.year, topic: 'T' + (b + 1), p: +th[b].toFixed(3), cites: d.citations }; });
        table('tm-docs', [{ key: 'title', label: 'Title', fmt: x => `<span class="clip">${esc(x.title)}</span>` }, { key: 'year', label: 'Year', num: true }, { key: 'topic', label: 'Topic' }, { key: 'p', label: 'Share', num: true }, { key: 'cites', label: 'Cited by', num: true }], docRows, { name: 'documents_dominant_topic', sort: 'p', pageSize: 9 });
        $('#tm-dl1').addEventListener('click', () => { const rows = []; r.topics.forEach((t, k) => t.terms.forEach((x, j) => rows.push({ topic: k + 1, rank: j + 1, term: L(x.term), prob: x.prob, freq: x.freq }))); U.download('topic_terms.csv', U.toCSV(rows, [{ key: 'topic', label: 'Topic' }, { key: 'rank', label: 'Rank' }, { key: 'term', label: 'Term' }, { key: 'prob', label: 'Probability' }, { key: 'freq', label: 'Corpus frequency' }]), 'text/csv'); });
        $('#tm-dl2').addEventListener('click', () => { const cols = [{ key: 'title', label: 'Title' }, { key: 'year', label: 'Year' }, { key: 'doi', label: 'DOI' }, ...r.topics.map((_, k) => ({ key: 't' + k, label: 'T' + (k + 1), raw: x => x.th[k].toFixed(4) }))]; U.download('document_topic_matrix.csv', U.toCSV(S.docs.map((d, i) => ({ title: d.title, year: d.year, doi: d.doi, th: r.theta[i] })), cols), 'text/csv'); });
      }
    }
  };

  /* ================================ DOCUMENT MAP ================================ */
  V.docmap = {
    title: 'Document map & clusters', group: 'Text mining', icon: '⁘',
    render(root) {
      if (needData(root)) return;
      root.innerHTML = `<div class="controls"><label>Clusters (k)<input id="dm-k" class="input" type="number" min="2" max="40" value="6"></label><label>Colour by<select id="dm-c" class="input"><option value="cluster">Cluster</option><option value="year">Year</option><option value="cites">Citations (log)</option></select></label><button class="btn btn--primary" id="dm-run">Build map</button></div><div id="dm-out"><div class="hint">Documents are embedded with TF-IDF and random projection (LSA-style), clustered with spherical k-means++ and projected to 2-D with PCA.</div></div>`;
      $('#dm-run').addEventListener('click', () => U.safe('Document map failed', async () => {
        const k = Math.max(2, +$('#dm-k').value || 6); const vb = U.buildVocab({ minDf: 2, bigrams: true, maxVocab: 8000, maxDf: .5 });
        const r = await U.work({ task: 'docmap', rows: vb.rows, V: vb.V, k, dims: 64, vocab: vb.vocab }, 'Embedding and clustering documents…');
        const by = $('#dm-c').value; const pal = U.pal(); const D = S.docs;
        $('#dm-out').innerHTML = `<div class="grid grid--2-1">${card('Semantic document map', chart('dm-plot', 600), '', 'Each point is a document; nearby points share vocabulary.')}${card('Cluster descriptors', '<div id="dm-tbl"></div>')}</div>`;
        const hover = D.map(d => `<b>${esc(d.title.slice(0, 110))}</b><br>${esc((d.authors[0] || '') + ' ' + (d.year || ''))}<br>Cited by ${d.citations}`);
        let traces;
        if (by === 'cluster') traces = r.labels.map((lab, c) => { const idx = r.lab.map((l, i) => l === c ? i : -1).filter(i => i >= 0); return { type: 'scattergl', mode: 'markers', name: `C${c + 1}: ${lab.slice(0, 3).map(L).join(', ')}`, x: idx.map(i => r.xy[i][0]), y: idx.map(i => r.xy[i][1]), hovertext: idx.map(i => hover[i]), hoverinfo: 'text', marker: { size: 7, color: pal[c % pal.length], opacity: .8 } }; });
        else traces = [{ type: 'scattergl', mode: 'markers', x: r.xy.map(p => p[0]), y: r.xy.map(p => p[1]), hovertext: hover, hoverinfo: 'text', marker: { size: 7, color: D.map(d => by === 'year' ? d.year : Math.log1p(d.citations)), colorscale: U.seq(), showscale: true, colorbar: { title: by === 'year' ? 'Year' : 'log(1+TC)' } } }];
        plot('dm-plot', traces, { xaxis: { title: 'PC1', zeroline: false }, yaxis: { title: 'PC2', zeroline: false }, legend: { orientation: 'h', y: -0.15 }, margin: { t: 10 } });
        const sizes = r.labels.map((_, c) => r.lab.filter(l => l === c).length);
        table('dm-tbl', [{ key: 'c', label: 'Cluster' }, { key: 'n', label: 'Docs', num: true }, { key: 'terms', label: 'Top terms' }], r.labels.map((lab, c) => ({ c: 'C' + (c + 1), n: sizes[c], terms: lab.map(L).join(', ') })), { name: 'document_clusters', sort: 'n', pageSize: 20 });
      }));
    }
  };
})(window);
