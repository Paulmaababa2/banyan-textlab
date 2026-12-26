/* Banyan TextLab - manuscript-ready table exports in journal house styles: Word (.docx), LaTeX (booktabs), Markdown.
   Every style uses horizontal rules only (top, below the header, bottom), which all listed publishers accept.
   Caption conventions: APA 7 (Publication Manual §7.10-7.21), IEEE (TABLE I, centred, small capitals),
   Emerald (Roman numerals; credit line), Nature ("Table 1 | Title"), Frontiers ("TABLE 1 | Title"),
   Springer ("Table 1 Title"), Elsevier ("Table 1" with title below), PLOS/MDPI/ACS/T&F ("Table 1. Title"), Chicago. */
(function (global) {
  'use strict';
  const roman = n => { const m = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let r = ''; m.forEach(([v, s]) => { while (n >= v) { r += s; n -= v; } }); return r; };
  /* sep: 'line' = title on the next line; otherwise the literal separator on the same line */
  const T = U.TABLE_STYLES = {
    apa7: { label: 'APA 7th edition', word: 'Table', num: 'arabic', sep: 'line', labelBold: true, titleItalic: true, align: 'left', font: 'Times New Roman', pt: 12, bodyPt: 10, note: 'Note.', noteItalic: true, src: 'APA Publication Manual (7th ed.), tables §7.8–7.21' },
    chicago: { label: 'Chicago (17th/18th ed.)', word: 'Table', num: 'arabic', sep: '. ', labelBold: false, align: 'left', font: 'Times New Roman', pt: 11, bodyPt: 10, note: 'Source:', noteItalic: true, src: 'Chicago Manual of Style, tables chapter' },
    elsevier: { label: 'Elsevier / Cell Press', word: 'Table', num: 'arabic', sep: 'line', labelBold: true, align: 'left', font: 'Times New Roman', pt: 10, bodyPt: 9, note: 'Note:', src: 'Elsevier Guide for Authors: tables numbered consecutively, title above, footnotes below' },
    springer: { label: 'Springer', word: 'Table', num: 'arabic', sep: ' ', labelBold: true, align: 'left', font: 'Times New Roman', pt: 10, bodyPt: 9, note: 'Note:', src: 'Springer Instructions for Authors: tables numbered with Arabic numerals, caption above' },
    nature: { label: 'Nature Portfolio', word: 'Table', num: 'arabic', sep: ' | ', labelBold: true, titleBold: true, align: 'left', font: 'Arial', pt: 9, bodyPt: 8, note: 'Note:', src: 'Nature house style (bold “Table 1 | Title”)' },
    ieee: { label: 'IEEE', word: 'TABLE', num: 'roman', sep: 'line', labelBold: false, titleCaps: true, align: 'center', font: 'Times New Roman', pt: 8, bodyPt: 8, note: 'Note:', src: 'IEEE Editorial Style Manual (TABLE I, centred title in small capitals)' },
    emerald: { label: 'Emerald Publishing', word: 'Table', num: 'roman', sep: 'line', labelBold: true, align: 'left', font: 'Times New Roman', pt: 12, bodyPt: 10, note: 'Source(s):', defaultNote: 'Authors’ own work', src: 'Emerald author guidelines (Roman numerals; credit line; separate file)' },
    tandf: { label: 'Taylor & Francis', word: 'Table', num: 'arabic', sep: '. ', labelBold: true, align: 'left', font: 'Times New Roman', pt: 12, bodyPt: 10, note: 'Note:', src: 'Taylor & Francis standard reference styles (caption above, Arabic numbering)' },
    plos: { label: 'PLOS / MDPI / ACS', word: 'Table', num: 'arabic', sep: '. ', labelBold: true, titleBold: true, align: 'left', font: 'Arial', pt: 10, bodyPt: 9, note: 'Note:', src: 'PLOS, MDPI and ACS author guidelines (bold “Table 1. Title”)' },
    frontiers: { label: 'Frontiers', word: 'TABLE', num: 'arabic', sep: ' | ', labelBold: true, align: 'left', font: 'Arial', pt: 10, bodyPt: 9, note: 'Note:', src: 'Frontiers house style (“TABLE 1 | Title”)' }
  };
  U.tableStyle = () => T[localStorage.getItem('bt_tstyle')] || T.apa7;
  U.tableCounter = () => +(sessionStorage.getItem('bt_tno') || 1);
  const label = (st, n) => `${st.word} ${st.num === 'roman' ? roman(n) : n}`;
  const titleCase = s => s.replace(/\b([a-z])([a-z]{3,})/g, (m, a, b) => a.toUpperCase() + b);
  const cellVal = (r, c) => { const v = c.raw ? c.raw(r) : r[c.key]; return Array.isArray(v) ? v.join('; ') : (v == null ? '' : (typeof v === 'number' ? (Number.isInteger(v) ? v.toLocaleString('en-GB') : (+v.toFixed(3)).toLocaleString('en-GB', { maximumFractionDigits: 3 })) : String(v))); };
  const pretty = n => String(n).replace(/[_-]+/g, ' ').replace(/^./, c => c.toUpperCase());
  U.tableCaption = (st, n, title) => { const L = label(st, n), t = st.titleCaps ? title.toUpperCase() : (st.titleItalic ? titleCase(title) : title); return st.sep === 'line' ? { L, t, line: true, text: L + '\n' + t } : { L, t, line: false, text: L + st.sep + t + (st.sep === '. ' && !/[.?!]$/.test(t) ? '.' : '') }; };
  U.tableExport = async (kind, name, rows, cols, caption) => {
    const MAX = 3000; const R = rows.slice(0, MAX); if (rows.length > MAX) U.toast(`Only the first ${MAX} rows are exported to ${kind.toUpperCase()}; use CSV/Excel for the full table`, 'info');
    const st = U.tableStyle(), n = U.tableCounter(); sessionStorage.setItem('bt_tno', n + 1);
    const title = caption || pretty(name), cap = U.tableCaption(st, n, title);
    const noteText = `N = ${rows.length.toLocaleString('en-GB')} rows${rows.length > MAX ? ` (first ${MAX} shown)` : ''}. Data source: ${S.origin || 'imported data set'}.${st.defaultNote ? ' ' + st.defaultNote + '.' : ''}`;
    if (kind === 'md') {
      const esc = s => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
      const capMd = cap.line ? `**${cap.L}**  \n${st.titleItalic ? '*' + cap.t + '*' : cap.t}` : `**${esc(cap.text)}**`;
      const md = `${capMd}\n\n| ${cols.map(c => esc(c.label)).join(' | ')} |\n| ${cols.map(c => c.num ? '---:' : ':---').join(' | ')} |\n` + R.map(r => '| ' + cols.map(c => esc(cellVal(r, c))).join(' | ') + ' |').join('\n') + `\n\n*${st.note}* ${noteText}\n`;
      return U.download(name + '.md', md, 'text/markdown;charset=utf-8');
    }
    if (kind === 'tex') {
      const esc = s => String(s).replace(/\\/g, '\\textbackslash{}').replace(/([&%$#_{}])/g, '\\$1').replace(/~/g, '\\textasciitilde{}').replace(/\^/g, '\\textasciicircum{}');
      const capTex = st.titleCaps ? `\\textsc{${esc(title)}}` : esc(title);
      const pre = `% ${st.label} table style. Requires \\usepackage{booktabs}${R.length > 40 ? ' and \\usepackage{longtable}' : ''}${st.num === 'roman' ? '; \\renewcommand{\\thetable}{\\Roman{table}}' : ''}\n`;
      const tex = pre + (R.length > 40
        ? `\\begin{longtable}{${cols.map(c => c.num ? 'r' : 'l').join('')}}\n\\caption{${capTex}}\\label{tab:${name}}\\\\\n\\toprule\n${cols.map(c => esc(c.label)).join(' & ')} \\\\\n\\midrule\n\\endhead\n`
        : `\\begin{table}[htbp]\n${st.align === 'center' ? '\\centering\n' : '\\centering\n'}\\caption{${capTex}}\n\\label{tab:${name}}\n\\begin{tabular}{${cols.map(c => c.num ? 'r' : 'l').join('')}}\n\\toprule\n${cols.map(c => esc(c.label)).join(' & ')} \\\\\n\\midrule\n`)
        + R.map(r => cols.map(c => esc(cellVal(r, c))).join(' & ') + ' \\\\').join('\n') + '\n\\bottomrule\n' + (R.length > 40 ? `\\multicolumn{${cols.length}}{l}{\\footnotesize\\textit{${esc(st.note)}} ${esc(noteText)}}\\\\\n\\end{longtable}\n` : `\\end{tabular}\n\\par\\smallskip{\\footnotesize\\textit{${esc(st.note)}} ${esc(noteText)}}\n\\end{table}\n`);
      return U.download(name + '.tex', tex, 'application/x-tex;charset=utf-8');
    }
    if (kind === 'docx') {
      if (!global.docx) throw new Error('Word library not loaded');
      const D = global.docx; const FONT = st.font, CAP = st.pt * 2, BODY = st.bodyPt * 2;
      const none = { style: D.BorderStyle.NONE, size: 0, color: 'FFFFFF' }, line = { style: D.BorderStyle.SINGLE, size: 8, color: '000000' };
      const AL = st.align === 'center' ? D.AlignmentType.CENTER : D.AlignmentType.LEFT;
      const mkCell = (text, c, opt) => new D.TableCell({
        borders: { top: opt.top ? line : none, bottom: opt.bottom ? line : none, left: none, right: none },
        margins: { top: 40, bottom: 40, left: 80, right: 80 },
        children: [new D.Paragraph({ alignment: c.num ? D.AlignmentType.RIGHT : D.AlignmentType.LEFT, spacing: { before: 0, after: 0, line: 240 }, children: [new D.TextRun({ text: String(text), font: FONT, size: BODY, bold: false })] })]
      });
      const head = new D.TableRow({ tableHeader: true, children: cols.map(c => mkCell(c.label, c, { top: true, bottom: true, head: true })) });
      const body = R.map((r, i) => new D.TableRow({ cantSplit: true, children: cols.map(c => mkCell(cellVal(r, c), c, { bottom: i === R.length - 1 })) }));
      const table = new D.Table({ width: { size: 100, type: D.WidthType.PERCENTAGE }, borders: { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none }, rows: [head, ...body] });
      const capParas = cap.line
        ? [new D.Paragraph({ alignment: AL, spacing: { after: 0 }, children: [new D.TextRun({ text: cap.L, bold: !!st.labelBold, font: FONT, size: CAP })] }),
           new D.Paragraph({ alignment: AL, spacing: { after: 120 }, children: [new D.TextRun({ text: st.titleCaps ? title : cap.t, italics: !!st.titleItalic, bold: !!st.titleBold, smallCaps: !!st.titleCaps, font: FONT, size: CAP })] })]
        : [new D.Paragraph({ alignment: AL, spacing: { after: 120 }, children: [new D.TextRun({ text: cap.L, bold: !!st.labelBold, font: FONT, size: CAP }), new D.TextRun({ text: cap.text.slice(cap.L.length), bold: !!st.titleBold, font: FONT, size: CAP })] })];
      const doc = new D.Document({
        creator: 'Banyan TextLab', title: title,
        styles: { default: { document: { run: { font: FONT, size: CAP } } } },
        sections: [{ properties: {}, children: [
          ...capParas,
          table,
          new D.Paragraph({ spacing: { before: 120 }, children: [new D.TextRun({ text: st.note + ' ', italics: !!st.noteItalic, font: FONT, size: BODY }), new D.TextRun({ text: noteText, font: FONT, size: BODY })] })
        ] }]
      });
      const blob = await D.Packer.toBlob(doc);
      return U.download(name + '.docx', blob);
    }
  };
})(window);
