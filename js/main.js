/* Banyan TextLab - shell: routing, settings drawer, theme & palette */
(function () {
  'use strict';
  const { $, $$, esc } = U;
  const ORDER = ['home', 'checker', 'bibliometrics', 'scientometrics', 'webometrics', 'similar', 'dashboard', 'wordfreq', 'stem', 'extract', 'topics', 'docmap', 'scatter', 'sentiment', 'kwic', 'collocates', 'keyness', 'dispersion', 'correl', 'wordtree', 'readability', 'network', 'overlay', 'centrality', 'rules', 'thematic', 'sankey', 'cocit', 'coupling', 'histo', 'rpys', 'ca', 'hclust', 'coding', 'burst', 'trends', 'evolution', 'timeline', 'lifecycle', 'dynamics', 'sunburst', 'biblio', 'collab', 'worldmap', 'maps', 'export', 'styles', 'selftest', 'about'];
  const rendered = {};

  function buildNav() {
    const groups = {}; ORDER.forEach(id => { const v = Views[id]; (groups[v.group] = groups[v.group] || []).push(id); });
    $('#nav').innerHTML = Object.entries(groups).map(([g, ids]) => `<div class="nav__group"><span class="nav__label">${g}</span>${ids.map(id => `<a class="nav__item" href="#/${id}" data-id="${id}"><span class="nav__icon" aria-hidden="true">${Views[id].icon}</span><span>${Views[id].title}</span></a>`).join('')}</div>`).join('');
  }
  async function route() {
    const id = (location.hash.replace(/^#\/?/, '') || 'home'); const v = Views[id] || Views.home; const key = Views[id] ? id : 'home';
    S.current = key;
    $$('.nav__item').forEach(a => a.classList.toggle('is-active', a.dataset.id === key));
    $$('.view').forEach(s => { s.hidden = s.id !== 'view-' + key; });
    let sec = $('#view-' + key);
    if (!sec) { sec = document.createElement('section'); sec.id = 'view-' + key; sec.className = 'view'; $('#views').appendChild(sec); }
    $('#page-title').textContent = v.title; document.title = v.title + ' · Banyan TextLab';
    const stamp = S.version + '|' + S.palette + '|' + S.theme;
    if (rendered[key] !== stamp || v.always && rendered[key] == null) {
      rendered[key] = stamp;
      await U.safe(v.title, () => v.render(sec));
    }
    $('#app').classList.remove('nav-open');
    window.scrollTo({ top: 0 }); const mn = document.querySelector('.main'); if (mn) mn.scrollTop = 0;
  }
  U.rerender = (all) => { Object.keys(rendered).forEach(k => { if (all || k !== 'home') delete rendered[k]; }); route(); };

  function settingsUI() {
    const st = S.settings;
    const types = [...new Set(S.raw.map(d => d.docType || 'Unspecified'))].sort();
    $('#drawer-body').innerHTML = `
      <fieldset><legend>Text fields analysed</legend>${[['title', 'Title'], ['abstract', 'Abstract'], ['keywords', 'Author keywords'], ['indexKeywords', 'Index keywords'], ['fulltext', 'Full text column']].map(([k, l]) => `<label class="check"><input type="checkbox" name="fields" value="${k}" ${st.fields.includes(k) ? 'checked' : ''}> ${l}</label>`).join('')}</fieldset>
      <fieldset><legend>Normalisation</legend>
        <label>Words<select class="input" id="s-norm"><option value="lemma">Lemmatise (readable)</option><option value="stem">Porter stem</option><option value="none">None</option></select></label>
        <label>Keywords<select class="input" id="s-kw"><option value="lemma">Lemmatise</option><option value="stem">Porter stem</option><option value="none">Case only</option></select></label>
        <label>Minimum word length<input class="input" id="s-min" type="number" min="1" max="10" value="${st.minLen}"></label>
        <label class="check"><input type="checkbox" id="s-acad" ${st.academicStop ? 'checked' : ''}> Remove generic academic words (study, results, paper…)</label>
        <label class="check"><input type="checkbox" id="s-copy" ${st.removeCopyright ? 'checked' : ''}> Remove copyright / publisher statements</label>
        <label class="check"><input type="checkbox" id="s-num" ${st.keepNumbers ? 'checked' : ''}> Keep numbers</label>
        <label class="check"><input type="checkbox" id="s-dedupe" ${st.dedupe ? 'checked' : ''}> Merge duplicates on import</label>
      </fieldset>
      <fieldset><legend>Custom stop-words</legend><textarea class="input" id="s-stop" rows="3" placeholder="library; librarian; university">${esc(st.customStop)}</textarea></fieldset>
      <fieldset><legend>Thesaurus (synonym merging)</legend><textarea class="input mono" id="s-thes" rows="4" placeholder="ai, a.i., artificial intelligence => artificial intelligence&#10;covid-19, sars-cov-2 => covid-19">${esc(st.thesaurus)}</textarea><small class="muted">One rule per line: variants separated by commas, then =&gt; and the preferred term.</small></fieldset>
      <fieldset><legend>Filters</legend>
        <div class="row"><label>From year<input class="input" id="s-yf" type="number" value="${st.yearFrom}"></label><label>To year<input class="input" id="s-yt" type="number" value="${st.yearTo}"></label></div>
        <label>Contains text<input class="input" id="s-q" value="${esc(st.query)}" placeholder="optional"></label>
        <label>Document types<select class="input" id="s-types" multiple size="${Math.min(6, Math.max(2, types.length))}">${types.map(t => `<option ${st.docTypes.includes(t) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label><small class="muted">None selected = all types. Ctrl/Cmd-click for several.</small>
      </fieldset>`;
    $('#s-norm').value = st.norm; $('#s-kw').value = st.kwNorm;
  }
  function applySettings() {
    const st = S.settings;
    st.fields = $$('input[name=fields]:checked').map(i => i.value); if (!st.fields.length) st.fields = ['title'];
    st.norm = $('#s-norm').value; st.kwNorm = $('#s-kw').value; st.minLen = +$('#s-min').value || 3; st.academicStop = $('#s-acad').checked; st.removeCopyright = $('#s-copy').checked; st.keepNumbers = $('#s-num').checked; st.dedupe = $('#s-dedupe').checked;
    st.customStop = $('#s-stop').value; st.thesaurus = $('#s-thes').value; st.yearFrom = $('#s-yf').value; st.yearTo = $('#s-yt').value; st.query = $('#s-q').value; st.docTypes = [...$('#s-types').selectedOptions].map(o => o.value);
    U.busy(true, 'Re-processing corpus…');
    setTimeout(() => { U.applyFilters(true); U.busy(false); closeDrawer(); U.toast(`Pre-processing applied in ${Math.round(S.prepMs)} ms`, 'success'); U.rerender(); }, 30);
  }
  const openDrawer = () => { settingsUI(); $('#drawer').classList.add('is-open'); $('#drawer').setAttribute('aria-hidden', 'false'); $('#scrim').hidden = false; };
  const closeDrawer = () => { $('#drawer').classList.remove('is-open'); $('#drawer').setAttribute('aria-hidden', 'true'); $('#scrim').hidden = true; };

  function init() {
    document.documentElement.dataset.theme = S.theme;
    $('#palette').value = S.palette;
    buildNav();
    $('#btn-settings').addEventListener('click', openDrawer);
    $('#drawer-close').addEventListener('click', closeDrawer); $('#scrim').addEventListener('click', closeDrawer);
    $('#drawer-apply').addEventListener('click', applySettings);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeDrawer(); if (!$('#confirm').hidden) { $('#confirm').hidden = true; } } });
    $('#palette').addEventListener('change', e => { S.palette = e.target.value; localStorage.setItem('bt_palette', S.palette); U.rerender(); });
    $('#btn-theme').addEventListener('click', () => { S.theme = S.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = S.theme; localStorage.setItem('bt_theme', S.theme); U.rerender(); });
    $('#btn-figs').addEventListener('click', () => PUB.exportAll());
    $('#btn-refresh').addEventListener('click', () => { U.rerender(true); U.toast('View recalculated and redrawn', 'success'); });
    let lastFocus = null;
    const closeConfirm = () => { $('#confirm').hidden = true; if (lastFocus) lastFocus.focus(); };
    U.askClear = () => {
      if (!S.raw.length) return U.toast('No dataset is loaded', 'info');
      lastFocus = document.activeElement;
      $('#confirm-msg').textContent = `${U.fmt(S.raw.length)} records (${S.origin}) will be removed from this session. Files you have already exported are not affected.`;
      $('#confirm-reset').checked = false; $('#confirm').hidden = false; $('#confirm-no').focus();
    };
    $('#btn-clear').addEventListener('click', U.askClear);
    $('#confirm-no').addEventListener('click', closeConfirm);
    $('#confirm').addEventListener('click', e => { if (e.target.id === 'confirm') closeConfirm(); });
    $('#confirm-yes').addEventListener('click', () => {
      const reset = $('#confirm-reset').checked; $('#confirm').hidden = true;
      U.clearData(reset); U.rerender(true);
      if (location.hash !== '#/home') location.hash = '#/home';
      U.toast(reset ? 'Data cleared and settings reset to defaults' : 'Data cleared. Load a new dataset to continue.', 'success');
    });
    $('#btn-menu').addEventListener('click', () => $('#app').classList.toggle('nav-open'));
    window.addEventListener('hashchange', route);
    window.addEventListener('error', e => { console.error(e.error || e.message); });
    route();
  }
  document.addEventListener('DOMContentLoaded', init);
})();
