/* Banyan TextLab - submission pack: Word (APA 7 tables + figures + methods), Excel (tables + calculation sheets), TIFF/PDF figures, README */
(function (global) {
  'use strict';
  const PACK = {};
  const FONT = 'Times New Roman';
  PACK.val = (r, c) => { const v = c.raw ? c.raw(r) : r[c.key]; return Array.isArray(v) ? v.join('; ') : v; };
  PACK.text = (r, c) => {
    const v = PACK.val(r, c); if (v == null || v === '' || (typeof v === 'number' && !isFinite(v))) return 'n/a';
    if (typeof v === 'number') { const dp = c.rowDp && r.dp != null ? r.dp : c.dp != null ? c.dp : (Number.isInteger(v) ? 0 : 2); return v.toLocaleString('en-GB', { minimumFractionDigits: dp, maximumFractionDigits: dp }); }
    return String(v);
  };
  PACK.num = (r, c) => { const v = PACK.val(r, c); if (typeof v === 'number') { if (!isFinite(v)) return null; return c.dp != null ? +v.toFixed(Math.max(c.dp, 4)) : v; } return v == null ? '' : v; };
  const sheetName = (s, used) => { let n = String(s).replace(/[\\/?*[\]:]/g, '').slice(0, 31) || 'Sheet'; let k = 2; while (used.has(n)) n = n.slice(0, 28) + '_' + k++; used.add(n); return n; };

  function docxTable(D, rows, cols) {
    const none = { style: D.BorderStyle.NONE, size: 0, color: 'FFFFFF' }, line = { style: D.BorderStyle.SINGLE, size: 8, color: '000000' };
    const cell = (text, c, o) => new D.TableCell({ borders: { top: o.top ? line : none, bottom: o.bottom ? line : none, left: none, right: none }, margins: { top: 30, bottom: 30, left: 70, right: 70 },
      children: [new D.Paragraph({ alignment: c.num ? D.AlignmentType.RIGHT : D.AlignmentType.LEFT, spacing: { before: 0, after: 0, line: 240 }, children: [new D.TextRun({ text: String(text), font: FONT, size: 20, bold: !!o.head })] })] });
    const head = new D.TableRow({ tableHeader: true, children: cols.map(c => cell(c.label, c, { top: true, bottom: true })) });
    const body = rows.map((r, i) => new D.TableRow({ cantSplit: true, children: cols.map(c => cell(PACK.text(r, c), c, { bottom: i === rows.length - 1 })) }));
    return new D.Table({ width: { size: 100, type: D.WidthType.PERCENTAGE }, borders: { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none }, rows: [head, ...body] });
  }
  const P = (D, text, o = {}) => new D.Paragraph({ alignment: o.align, spacing: { before: o.before || 0, after: o.after == null ? 120 : o.after, line: o.line || 360 }, heading: o.heading, children: (Array.isArray(text) ? text : [text]).map(t => typeof t === 'string' ? new D.TextRun({ text: t, font: FONT, size: o.size || 24, bold: o.bold, italics: o.italics }) : new D.TextRun(Object.assign({ font: FONT, size: o.size || 24 }, t))) });

  /* hub = { key, title, intro, sections:[{title, note, cols, rows, maxRows, fig:{data,layout,title}, calc:{title, cols, rows}}], methods:[paragraphs], refs:[APA strings] } */
  PACK.build = (hub) => U.safe('Submission pack', async () => {
    if (!global.JSZip || !global.docx || !global.XLSX) throw new Error('Export libraries not loaded');
    const D = global.docx, z = new JSZip(), base = hub.key + '_submission_pack', tag = new Date().toISOString().slice(0, 10);
    const secs = hub.sections.filter(s => s.rows && s.rows.length); let tN = 0, fN = 0; const figs = [];
    U.busy(true, 'Building submission pack…', 0);
    // figures: TIFF + PDF at the current publication settings, PNG (300 dpi) for embedding in Word
    const figSecs = secs.filter(s => s.fig); let done = 0;
    for (const s of secs) { s._t = ++tN; if (s.fig) s._f = ++fN; }
    for (const s of figSecs) {
      const name = `Figure_${s._f}`, src = { data: s.fig.data, layout: s.fig.layout, name };
      const fmts = [...new Set(['tiff', 'pdf', ...(PUB.opts.formats || []).filter(f => ['svg', 'eps', 'png'].includes(f))])];
      const r1 = await PUB.render(src, { formats: fmts, name, dpi: Math.max(300, PUB.opts.dpi || 600) }); r1.files.forEach(f => z.file('Figures/' + f.name, f.blob));
      const r2 = await PUB.render(src, { formats: ['png'], name, dpi: 300 }); const png = r2.files[0];
      figs.push({ s, buf: new Uint8Array(await png.blob.arrayBuffer()), px: r2.px }); done++; U.busy(true, `Rendering figures ${done}/${figSecs.length}…`, done / Math.max(1, figSecs.length));
    }
    // Word document
    const ch = [];
    ch.push(P(D, hub.title, { bold: true, size: 28, align: D.AlignmentType.CENTER, after: 240 }));
    ch.push(P(D, `Data set: ${S.origin || 'n/a'} (${S.format || 'n/a'}); ${U.fmt(S.docs.length)} documents analysed${S.removedDup ? `, ${U.fmt(S.removedDup)} duplicates removed` : ''}. Generated on ${tag}.`, { size: 22 }));
    ch.push(P(D, 'Method and formulae', { bold: true, before: 240 }));
    (hub.methods || []).forEach(m => ch.push(P(D, m)));
    secs.forEach(s => {
      const rows = s.maxRows ? s.rows.slice(0, s.maxRows) : s.rows;
      ch.push(P(D, `Table ${s._t}`, { bold: true, before: 360, after: 0, line: 240 }));
      ch.push(P(D, s.title, { italics: true, after: 120, line: 240 }));
      ch.push(docxTable(D, rows, s.cols));
      ch.push(P(D, [{ text: 'Note. ', italics: true }, (s.note || '') + (s.maxRows && s.rows.length > s.maxRows ? ` The top ${s.maxRows} of ${U.fmt(s.rows.length)} rows are shown; the complete table is in the Excel workbook.` : '')], { size: 20, before: 60, line: 240 }));
    });
    figs.forEach(({ s, buf, px }) => {
      const w = 600, h = Math.round(w * px[1] / px[0]);
      ch.push(P(D, `Figure ${s._f}`, { bold: true, before: 360, after: 0, line: 240 }));
      ch.push(P(D, s.fig.title || s.title, { italics: true, after: 120, line: 240 }));
      ch.push(new D.Paragraph({ children: [new D.ImageRun({ data: buf, transformation: { width: w, height: h } })] }));
      ch.push(P(D, [{ text: 'Note. ', italics: true }, s.fig.note || `Data in Table ${s._t}.`], { size: 20, before: 60, line: 240 }));
    });
    if (hub.refs && hub.refs.length) { ch.push(P(D, 'References', { bold: true, before: 360, align: D.AlignmentType.CENTER })); hub.refs.forEach(r => ch.push(new D.Paragraph({ indent: { left: 720, hanging: 720 }, spacing: { after: 120, line: 360 }, children: [new D.TextRun({ text: r, font: FONT, size: 24 })] }))); }
    const doc = new D.Document({ creator: 'Banyan TextLab', title: hub.title, styles: { default: { document: { run: { font: FONT, size: 24 } } } }, sections: [{ properties: { page: { margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } } }, children: ch }] });
    z.file(`${hub.key}_tables_figures.docx`, await D.Packer.toBlob(doc));
    // Excel workbook: one sheet per table, calculation sheets, methods
    const wb = XLSX.utils.book_new(), used = new Set();
    const addSheet = (title, cols, rows) => XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([cols.map(c => c.label), ...rows.map(r => cols.map(c => PACK.num(r, c)))]), sheetName(title, used));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Contents'], ['Table', 'Title', 'Sheet']].concat(secs.map(s => [s._t, s.title, `T${s._t}`]))), sheetName('Contents', used));
    secs.forEach(s => addSheet(`T${s._t}`, s.cols, s.rows));
    secs.filter(s => s.calc).forEach(s => addSheet(`T${s._t}_calc`, s.calc.cols, s.calc.rows));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Method and formulae'], ...(hub.methods || []).map(m => [m]), [], ['References'], ...(hub.refs || []).map(r => [r])]), sheetName('Methods', used));
    z.file(`${hub.key}_data_and_calculations.xlsx`, new Blob([XLSX.write(wb, { type: 'array', bookType: 'xlsx' })]));
    z.file('README.txt', [`${hub.title} - submission pack (${tag})`, '', `${hub.key}_tables_figures.docx  APA 7 three-line tables (Times New Roman), embedded figures, method and formula notes, references.`, `${hub.key}_data_and_calculations.xlsx  Every table in full (sheets T1, T2 ...), step-by-step calculation sheets (Tn_calc) and the methods sheet.`, `Figures/  Figure_n.tif (LZW, ${Math.max(300, PUB.opts.dpi || 600)} dpi, ${PUB.opts.width || ''} mm wide, ${PUB.opts.mode === 'grey' ? 'greyscale' : 'RGB'}) and vector Figure_n.pdf; change the size, dpi or journal preset in any figure's "Publication export" dialog before building the pack.`, '', `Data: ${S.origin || ''}; ${S.docs.length} documents.`, 'Check the target journal\'s current author guidelines before submission.'].join('\r\n'));
    U.busy(true, 'Compressing…', 1);
    U.download(base + '.zip', await z.generateAsync({ type: 'blob', compression: 'DEFLATE' })); U.busy(false);
    U.toast(`Submission pack: ${secs.length} tables, ${figs.length} figures`, 'success');
  });
  global.PACK = PACK;
})(window);
