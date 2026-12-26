/* Banyan TextLab - journal style manager: one choice applies the figure standard (size, dpi, font, text size,
   formats, axis theme, panel-label case) and the matching table house style, plus a reference and checker view. */
(function (global) {
  'use strict';
  const { esc, card, chart } = U;
  const V = global.Views;
  const J = U.JOURNAL_STYLES = {
    apa7: { label: 'APA 7th edition', fig: 'apa', table: 'apa7' },
    elsevier: { label: 'Elsevier', fig: 'elsevier', table: 'elsevier' },
    springer: { label: 'Springer', fig: 'springer', table: 'springer' },
    nature: { label: 'Nature Portfolio', fig: 'nature', table: 'nature' },
    science: { label: 'Science (AAAS)', fig: 'science', table: 'plos' },
    cell: { label: 'Cell Press', fig: 'cell', table: 'elsevier' },
    wiley: { label: 'Wiley', fig: 'wiley', table: 'elsevier' },
    tandf: { label: 'Taylor & Francis', fig: 'tandf', table: 'tandf' },
    emerald: { label: 'Emerald Publishing', fig: 'emerald', table: 'emerald' },
    ieee: { label: 'IEEE', fig: 'ieee', table: 'ieee' },
    plos: { label: 'PLOS', fig: 'plos', table: 'plos' },
    mdpi: { label: 'MDPI', fig: 'mdpi', table: 'plos' },
    acs: { label: 'ACS', fig: 'acs', table: 'plos' },
    frontiers: { label: 'Frontiers', fig: 'frontiers', table: 'frontiers' },
    chicago: { label: 'Chicago (custom figures)', fig: 'custom', table: 'chicago' }
  };
  U.currentJournal = () => localStorage.getItem('bt_jstyle') || 'apa7';
  U.applyJournal = (key, quiet) => {
    const j = J[key]; if (!j || !global.PUB) return;
    const p = PUB.PRESETS[j.fig], o = PUB.opts;
    Object.assign(o, { preset: j.fig, width: p.defWidth, dpi: p.dpi, pt: p.defPt, formats: p.formats.slice(0, 2), style: p.theme || 'journal', panel: '' });
    if (p.fonts && !p.fonts.includes(o.font)) o.font = p.fonts[0];
    if (p.noTitle) o.title = false;
    o.height = Math.round(Math.min(p.maxH || 999, o.width * 0.62) * 10) / 10;
    o.name = (p.file || 'Figure_{n}').replace('{n}', PUB.counter || 1);
    localStorage.setItem('bt_pub', JSON.stringify(o));
    localStorage.setItem('bt_tstyle', j.table); localStorage.setItem('bt_jstyle', key);
    const sel = document.getElementById('jstyle'); if (sel) sel.value = key;
    if (!quiet) U.toast(`${j.label} style applied: figures ${o.width} mm, ${o.dpi} dpi, ${o.font} ${o.pt} pt, ${o.formats.join(' + ').toUpperCase()}; tables “${U.tableCaption(U.tableStyle(), 1, 'Title').text.replace('\n', ' / ')}”`, 'success');
  };

  /* top-bar selector */
  function mount() {
    const pal = document.getElementById('palette'); if (!pal || document.getElementById('jstyle')) return;
    const lab = document.createElement('label'); lab.className = 'sr-only'; lab.htmlFor = 'jstyle'; lab.textContent = 'Journal style for figures and tables';
    const sel = document.createElement('select'); sel.id = 'jstyle'; sel.className = 'input input--sm'; sel.title = 'Journal style: applies figure size, dpi, fonts, formats and table captions';
    sel.innerHTML = `<optgroup label="Journal style (figures + tables)">${Object.entries(J).map(([k, j]) => `<option value="${k}">${esc(j.label)}</option>`).join('')}</optgroup>`;
    // first run: APA 7 unless the user already has saved figure settings, in which case follow their preset
    if (!localStorage.getItem('bt_jstyle')) {
      if (!localStorage.getItem('bt_pub')) U.applyJournal('apa7', true);
      else { const k = Object.keys(J).find(x => J[x].fig === PUB.opts.preset) || 'apa7'; localStorage.setItem('bt_jstyle', k); if (!localStorage.getItem('bt_tstyle')) localStorage.setItem('bt_tstyle', J[k].table); }
    }
    U.syncJournal = () => { const cur = U.currentJournal(); if (J[cur] && J[cur].fig !== PUB.opts.preset) { const k = Object.keys(J).find(x => J[x].fig === PUB.opts.preset); if (k) localStorage.setItem('bt_jstyle', k); } const el = document.getElementById('jstyle'); if (el) el.value = U.currentJournal(); };
    sel.value = U.currentJournal();
    sel.addEventListener('change', () => { U.applyJournal(sel.value); if (S.current === 'styles') U.rerender(); });
    pal.parentNode.insertBefore(lab, pal); pal.parentNode.insertBefore(sel, pal);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();

  const PAL_NAMES = { vibrant: 'Vibrant', banyan: 'Banyan (earth tones)', okabe: 'Okabe–Ito', tolbright: 'Paul Tol bright', tolvibrant: 'Paul Tol vibrant', tolmuted: 'Paul Tol muted', tolhc: 'Paul Tol high contrast', ibm: 'IBM Design', tableau: 'Tableau 10', viridis: 'Viridis', mono: 'Monochrome', npg: 'NPG (Nature style)', aaas: 'AAAS (Science style)', nejm: 'NEJM style', lancet: 'Lancet style', jama: 'JAMA style', bmj: 'BMJ style', jco: 'JCO style', frontiers: 'Frontiers style', d3: 'D3 Category10', observable: 'Observable 10' };
  U.paletteSafety = (k = 6) => Object.keys(PAL_NAMES).filter(n => U.PALETTES[n]).map(n => {
    const cols = U.PALETTES[n].slice(0, Math.min(k, U.PALETTES[n].length)), r = PUB.cvd(cols);
    const worst = Math.min(r.protanopia, r.deuteranopia, r.tritanopia);
    return { key: n, name: PAL_NAMES[n], n: r.n, normal: r.normal, prot: r.protanopia, deut: r.deuteranopia, trit: r.tritanopia, worst, grey: r.greyL, verdict: worst >= 15 ? 'Safe' : worst >= 8 ? 'Use with care' : 'Not safe' };
  }).sort((a, b) => b.worst - a.worst);

  V.styles = {
    title: 'Journal styles & checker', group: 'Output', icon: '¶', always: true,
    render(root) {
      if (U.syncJournal) U.syncJournal(); const cur = U.currentJournal(), j = J[cur], P = PUB.PRESETS;
      const refRows = Object.entries(J).map(([k, s]) => { const p = P[s.fig], t = U.TABLE_STYLES[s.table]; return { key: k, journal: s.label, widths: p.widths.map(w => w[1]).join(' / ') + ' mm', dpi: p.dpiNote, text: (p.maxPt ? `${p.minPt}–${p.maxPt}` : `≥ ${p.minPt}`) + ' pt' + (p.fonts ? ' · ' + p.fonts.join(', ') : ''), formats: p.formats.map(f => f.toUpperCase()).join(', '), panel: p.panelCase === 'lower' ? 'a, b, c' : (p.panelCase === 'upper' ? 'A, B, C' : 'as journal'), caption: U.tableCaption(t, 1, 'Title').text.replace('\n', ' ⏎ '), source: p.src }; });
      const pr = U.paletteSafety(6), here = pr.find(r => r.key === S.palette) || pr[0];
      const sw = (c, t) => `<span title="${t}" style="display:inline-block;width:26px;height:26px;border-radius:6px;background:${c};margin:2px;border:1px solid rgba(0,0,0,.15)"></span>`;
      const curCols = U.pal().slice(0, 8);
      const simRow = (lab, f) => `<div style="display:flex;align-items:center;gap:10px;margin:4px 0"><span style="width:150px" class="muted">${lab}</span>${curCols.map(c => sw(f(c), f(c))).join('')}</div>`;
      root.innerHTML = `<div class="grid grid--2">
        ${card('Active journal style', `<p>Choosing a journal style sets every figure export (column width, resolution, font, text size, file formats, axis theme and panel-label case) and every Word, LaTeX and Markdown table (numbering, caption layout, fonts and note line) in one step. The compliance list inside <b>Publication export</b> then shows any remaining issue in green or amber.</p>
          <label>Journal style <select id="st-sel" class="input">${Object.entries(J).map(([k, s]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}</select></label>
          <p style="margin-top:12px"><b>Figures:</b> ${esc(P[j.fig].label)} · ${PUB.opts.width} mm · ${PUB.opts.dpi} dpi · ${esc(PUB.opts.font)} ${PUB.opts.pt} pt · ${PUB.opts.formats.map(f => f.toUpperCase()).join(', ')} · theme ${esc(PUB.opts.style)}<br><b>Tables:</b> ${esc(U.tableStyle().label)}, caption “${esc(U.tableCaption(U.tableStyle(), 1, 'Annual scientific production').text.replace('\n', ' / '))}”, note line “${esc(U.tableStyle().note)}”</p>
          <p class="muted"><small>Specifications were checked against the publishers' author guidelines in December 2026 (some through published compilations where the publisher site was unavailable). Journals within one publisher can differ, so the target journal's own guide for authors remains the final authority.</small></p>`, 'card--a')}
        ${card('Colour-vision preview of the current palette', `<p>The current palette is shown as seen with each type of colour-vision deficiency (Machado et al., 2009 simulation) and in black-and-white print.</p>
          ${simRow('Normal vision', c => c)}${simRow('Protanopia', c => PUB.simHex(c, 'protanopia'))}${simRow('Deuteranopia', c => PUB.simHex(c, 'deuteranopia'))}${simRow('Tritanopia', c => PUB.simHex(c, 'tritanopia'))}${simRow('Greyscale print', c => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); const v = Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b).toString(16).padStart(2, '0'); return '#' + v + v + v; })}
          <p style="margin-top:10px"><b>${esc(here.name)}</b>: minimum ΔE under colour-vision deficiency ${here.worst.toFixed(1)} → <b>${here.verdict}</b>; minimum greyscale lightness gap ${here.grey.toFixed(1)} L*.</p>`, 'card--b')}
      </div>
      ${card('Journal specifications applied by each style', `<div id="st-ref"></div>`, '', 'Figure and table rules encoded for each journal style, with the guideline each value comes from.')}
      ${card('Palette safety ranking (first six colours)', `${chart('palette_safety', 420)}<div id="st-pal"></div>`, 'card--c', 'Minimum pairwise CIE76 ΔE between the first six colours after protanopia, deuteranopia and tritanopia simulation. ≥ 15 is clearly distinguishable, 8–15 needs care, below 8 colours can be confused.')}`;
      U.table('st-ref', [{ key: 'journal', label: 'Journal style' }, { key: 'widths', label: 'Figure widths' }, { key: 'dpi', label: 'Resolution' }, { key: 'text', label: 'Text in figures' }, { key: 'formats', label: 'Formats' }, { key: 'panel', label: 'Panel labels' }, { key: 'caption', label: 'Table caption' }, { key: 'source', label: 'Source' }], refRows, { name: 'journal_style_specifications', pageSize: 15, caption: 'Figure and table specifications by journal style' });
      U.table('st-pal', [{ key: 'name', label: 'Palette' }, { key: 'n', label: 'Colours', num: true }, { key: 'prot', label: 'ΔE protanopia', num: true, fmt: r => r.prot.toFixed(1) }, { key: 'deut', label: 'ΔE deuteranopia', num: true, fmt: r => r.deut.toFixed(1) }, { key: 'trit', label: 'ΔE tritanopia', num: true, fmt: r => r.trit.toFixed(1) }, { key: 'grey', label: 'Greyscale gap (L*)', num: true, fmt: r => r.grey.toFixed(1) }, { key: 'verdict', label: 'Verdict' }], pr.map(r => Object.assign({}, r, { prot: +r.prot.toFixed(2), deut: +r.deut.toFixed(2), trit: +r.trit.toFixed(2), grey: +r.grey.toFixed(2) })), { name: 'palette_colour_vision_safety', pageSize: 25, caption: 'Colour-vision safety of the categorical palettes' });
      const bars = pr.slice().reverse();
      U.plot('palette_safety', [{ type: 'bar', orientation: 'h', y: bars.map(r => r.name), x: bars.map(r => +r.worst.toFixed(2)), marker: { color: bars.map(r => r.worst >= 15 ? '#009E73' : r.worst >= 8 ? '#E69F00' : '#D55E00') }, hovertemplate: '%{y}: ΔE %{x:.1f}<extra></extra>' }], { xaxis: { title: 'Minimum ΔE under colour-vision deficiency' }, yaxis: { automargin: true }, margin: { l: 10, r: 20, t: 10, b: 50 }, shapes: [{ type: 'line', x0: 15, x1: 15, yref: 'paper', y0: 0, y1: 1, line: { dash: 'dot', color: '#009E73', width: 1 } }, { type: 'line', x0: 8, x1: 8, yref: 'paper', y0: 0, y1: 1, line: { dash: 'dot', color: '#D55E00', width: 1 } }] });
      root.querySelector('#st-sel').addEventListener('change', e => { U.applyJournal(e.target.value); U.rerender(); });
    }
  };
})(window);
