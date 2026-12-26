/* Banyan TextLab - publication-quality figure export
   Journal presets (verified against publisher author guidelines, Dec 2026):
   Elsevier artwork guide, IEEE Author Center graphics guide, Wiley figure preparation, PLOS ONE figure guidelines.
   Encoders: PNG (RGB, pHYs dpi), TIFF (RGB/grey, LZW, resolution tags), JPEG (JFIF density), SVG (mm units),
   PDF (vector via jsPDF + svg2pdf), EPS (Level 2, LZW-compressed raster), data (CSV / Excel). */
(function (global) {
  'use strict';
  const PUB = global.PUB = {};
  const MM_IN = 25.4;
  const pxPerMm = 96 / MM_IN;
  PUB.pxSize = (mm, dpi) => Math.round(mm / MM_IN * dpi); // exact output pixels for a physical size

  /* ------------------------------------------ presets ------------------------------------------ */
  PUB.PRESETS = {
    elsevier: {
      label: 'Elsevier', src: 'Elsevier Artwork & Media Instructions',
      widths: [['Minimal size (30 mm)', 30], ['Single column (90 mm)', 90], ['1.5 column (140 mm)', 140], ['Double column (190 mm)', 190]],
      defWidth: 190, dpi: 500, dpiNote: '300 dpi halftone · 500 dpi combination art · 1000 dpi line art', minPt: 7, defPt: 8, fonts: null,
      formats: ['tiff', 'pdf', 'eps', 'jpeg'], file: 'Figure_{n}'
    },
    ieee: {
      label: 'IEEE', src: 'IEEE Author Center: graphics preparation',
      widths: [['One column (88.9 mm / 3.5 in)', 88.9], ['Two columns (182 mm / 7.16 in)', 182]],
      defWidth: 88.9, dpi: 600, dpiNote: '>300 dpi colour/greyscale · >600 dpi line art · vector PDF/EPS preferred', minPt: 8, defPt: 8, fonts: null,
      formats: ['pdf', 'eps', 'tiff', 'png'], file: 'fig{n}'
    },
    wiley: {
      label: 'Wiley', src: 'Wiley Author Services: preparing figures',
      widths: [['Small (80 mm)', 80], ['Large (180 mm)', 180]],
      defWidth: 180, dpi: 600, dpiNote: '300–600 dpi; 600 dpi for line art; < 10 MB per file', minPt: 7, defPt: 8, fonts: null, maxMB: 10,
      formats: ['tiff', 'pdf', 'png'], file: 'Figure_{n}', minW: 80, maxW: 180
    },
    plos: {
      label: 'PLOS', src: 'PLOS ONE figure guidelines',
      widths: [['Minimum (66.8 mm)', 66.8], ['Text column (132 mm)', 132], ['Page width (190.5 mm)', 190.5]],
      defWidth: 132, dpi: 300, dpiNote: '300–600 dpi · TIFF (LZW) or EPS only · RGB, no alpha', minPt: 8, maxPt: 12, defPt: 8,
      fonts: ['Arial', 'Times New Roman'], formats: ['tiff', 'eps'], file: 'Fig{n}', maxH: 222.3, minW: 66.8, maxW: 190.5, noTitle: true
    },
    springer: {
      label: 'Springer (journals)', src: 'Springer Instructions for Authors, artwork and illustrations guidelines (values as quoted in independent compilations, Nov 2026; springer.com unavailable when checked)',
      widths: [['Sub-column (39 mm)', 39], ['Single column (84 mm)', 84], ['1.5 column (129 mm)', 129], ['Full width (174 mm)', 174]],
      defWidth: 84, dpi: 600, dpiNote: '300 dpi halftone · 600 dpi combination · 1200 dpi line art · vector EPS preferred', minPt: 8, maxPt: 12, defPt: 8,
      fonts: ['Arial', 'Helvetica'], formats: ['eps', 'tiff', 'pdf'], file: 'Fig{n}', panelCase: 'lower', theme: 'journal'
    },
    nature: {
      label: 'Nature Portfolio', src: 'Nature final submission and artwork guide (89/183 mm; 5–7 pt sans serif; 8 pt bold lower-case panel labels; ≥ 300 dpi, 450 dpi checklist)',
      widths: [['Single column (89 mm)', 89], ['1.5 column (120 mm)', 120], ['1.5 column (136 mm)', 136], ['Double column (183 mm)', 183]],
      defWidth: 89, dpi: 450, dpiNote: '≥ 300 dpi photographs (450 dpi checklist) · keep graphs vector (PDF/EPS)', minPt: 5, maxPt: 7, defPt: 7, maxH: 247,
      fonts: ['Arial', 'Helvetica'], formats: ['pdf', 'eps', 'tiff'], file: 'Fig{n}', panelCase: 'lower', panelPt: 8, theme: 'nature', pal: 'npg'
    },
    science: {
      label: 'Science (AAAS)', src: 'Science instructions for preparing manuscripts (5.7/12.1/18.4 cm; ~7 pt, not below 5 pt; lines ≥ 0.5 pt; ≥ 300 dpi)',
      widths: [['One column (57 mm)', 57], ['Two columns (121 mm)', 121], ['Three columns (184 mm)', 184]],
      defWidth: 121, dpi: 300, dpiNote: '≥ 300 dpi at final size, preferably higher · vector PDF/EPS preferred', minPt: 5, defPt: 7, minLine: 0.5,
      fonts: ['Helvetica', 'Arial'], formats: ['pdf', 'eps', 'tiff'], file: 'Fig{n}', panelCase: 'upper', theme: 'journal', pal: 'aaas'
    },
    cell: {
      label: 'Cell Press', src: 'Cell Press figure guidelines (8.5/11.4/17.4 cm; Arial 6–8 pt; lines 0.5–1.5 pt; 300/500/1000 dpi; RGB)',
      widths: [['Single column (85 mm)', 85], ['1.5 column (114 mm)', 114], ['Full width (174 mm)', 174]],
      defWidth: 85, dpi: 500, dpiNote: '≥ 300 dpi colour/greyscale · ≥ 500 dpi black-and-white · ≥ 1000 dpi line art', minPt: 6, maxPt: 8, defPt: 7, minLine: 0.5,
      fonts: ['Arial'], formats: ['tiff', 'pdf', 'eps', 'jpeg'], file: 'Figure{n}', panelCase: 'upper', theme: 'journal'
    },
    acs: {
      label: 'ACS (American Chemical Society)', src: 'ACS author guidelines, Appendix 2 (single column 3.33 in; double 4.167–7 in; 300 dpi colour, 600 dpi greyscale, 1200 dpi line art)',
      widths: [['Single column (84.6 mm / 3.33 in)', 84.6], ['Double column, minimum (105.8 mm)', 105.8], ['Double column, maximum (177.8 mm / 7 in)', 177.8]],
      defWidth: 84.6, dpi: 600, dpiNote: '300 dpi colour · 600 dpi greyscale · 1200 dpi black-and-white line art', minPt: 6, defPt: 7,
      fonts: ['Arial', 'Helvetica'], formats: ['tiff', 'pdf', 'eps'], file: 'Figure{n}', theme: 'journal', ptNote: 'minimum not stated on the page read; 6 pt used as a safe floor'
    },
    frontiers: {
      label: 'Frontiers', src: 'Frontiers author guidelines (85/180 mm; 300 dpi at final size; TIFF, JPEG or EPS)',
      widths: [['Single column (85 mm)', 85], ['Double column (180 mm)', 180]],
      defWidth: 85, dpi: 300, dpiNote: 'All images 300 dpi at final size', minPt: 7, defPt: 8,
      fonts: null, formats: ['tiff', 'jpeg', 'eps'], file: 'Figure{n}', theme: 'journal', pal: 'frontiers', ptNote: 'minimum not stated; 7 pt used as a safe floor'
    },
    mdpi: {
      label: 'MDPI', src: 'MDPI Author Layout Style Guide §7.1 (minimum 600 dpi; tif/jpg/png; fonts embedded; thousands separators; no e-notation)',
      widths: [['Single column (typical 85 mm)', 85], ['Full width (typical 170 mm)', 170]],
      defWidth: 170, dpi: 600, dpiNote: 'Minimum 600 dpi recommended; all files are published as TIFF', minPt: 7, defPt: 8,
      fonts: null, formats: ['tiff', 'png', 'jpeg'], file: 'Figure{n}', theme: 'journal', hygiene: true, ptNote: 'widths and minimum size not stated; typical values used'
    },
    tandf: {
      label: 'Taylor & Francis', src: 'Taylor & Francis journal instructions, standard wording (1200 dpi line art, 600 dpi greyscale, 300 dpi colour; EPS, PS, JPEG, TIFF)',
      widths: [['Single column (typical 80 mm)', 80], ['Full width (typical 170 mm)', 170]],
      defWidth: 170, dpi: 600, dpiNote: '300 dpi colour · 600 dpi greyscale · 1200 dpi line art', minPt: 7, defPt: 8,
      fonts: null, formats: ['tiff', 'eps', 'jpeg'], file: 'Figure_{n}', theme: 'journal', ptNote: 'widths not stated; typical values used'
    },
    emerald: {
      label: 'Emerald Publishing', src: 'Emerald Publishing author guidelines (formats .ai, .eps, .jpeg, .bmp, .tif; highest resolution possible; Arabic figure numbers; credit line in caption)',
      widths: [['Single column (typical 80 mm)', 80], ['Full width (typical 160 mm)', 160]],
      defWidth: 160, dpi: 600, dpiNote: 'Highest resolution possible (600 dpi used); text clearly legible', minPt: 7, defPt: 9,
      fonts: null, formats: ['tiff', 'eps', 'jpeg'], file: 'Figure_{n}', theme: 'journal', ptNote: 'no size limits stated; typical values used'
    },
    apa: {
      label: 'APA 7th edition', src: 'APA Style, Figure setup (sans serif 8–14 pt inside the image; bold figure number and italic title above the image, not inside it)',
      widths: [['Half text width (80 mm)', 80], ['Text width (165 mm / 6.5 in)', 165]],
      defWidth: 165, dpi: 300, dpiNote: 'Clear, sharp images (300 dpi or vector recommended)', minPt: 8, maxPt: 14, defPt: 10,
      fonts: ['Arial', 'Helvetica', 'Calibri'], formats: ['png', 'tiff', 'pdf'], file: 'Figure_{n}', noTitle: true, theme: 'journal'
    },
    custom: {
      label: 'Custom / other journal', src: 'User-defined (check the target journal guide)',
      widths: [['85 mm', 85], ['120 mm', 120], ['170 mm', 170]], defWidth: 170, dpi: 600, dpiNote: 'Set to the journal requirement', minPt: 6, defPt: 8,
      fonts: null, formats: ['tiff', 'png', 'svg', 'pdf'], file: 'Figure_{n}'
    }
  };
  PUB.FORMATS = [['tiff', 'TIFF (LZW)'], ['png', 'PNG'], ['jpeg', 'JPEG'], ['svg', 'SVG (vector)'], ['pdf', 'PDF (vector)'], ['eps', 'EPS'], ['csv', 'Data CSV'], ['xlsx', 'Data Excel']];
  PUB.FONTS = { 'Arial': 'Arial, Helvetica, "Liberation Sans", sans-serif', 'Helvetica': 'Helvetica, Arial, "Liberation Sans", sans-serif', 'Times New Roman': '"Times New Roman", Times, "Liberation Serif", serif', 'Calibri': 'Calibri, Carlito, Arial, sans-serif' };
  const GREY = ['#000000', '#6E6E6E', '#B4B4B4', '#3A3A3A', '#8C8C8C', '#D2D2D2', '#1E1E1E', '#5A5A5A', '#A0A0A0', '#282828'];

  const DEF = { preset: 'elsevier', width: 190, height: 120, lock: true, dpi: 500, formats: ['tiff', 'pdf'], font: 'Arial', pt: 8, style: 'journal', colour: 'keep', seq: 'keep', title: false, panel: '', name: 'Figure_1', mode: 'rgb' };
  PUB.opts = Object.assign({}, DEF, JSON.parse(localStorage.getItem('bt_pub') || '{}'));
  const save = () => localStorage.setItem('bt_pub', JSON.stringify(PUB.opts));

  /* ------------------------------------------- utils -------------------------------------------- */
  const clone = x => {
    if (x == null || typeof x !== 'object') return x;
    if (ArrayBuffer.isView(x)) return Array.from(x);
    if (Array.isArray(x)) return x.map(clone);
    const o = {}; for (const k in x) { if (k[0] === '_' || typeof x[k] === 'function') continue; o[k] = clone(x[k]); } return o;
  };
  const ptPx = pt => pt * 96 / 72;
  const b64ToBytes = s => { const bin = atob(s.split(',')[1]); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
  const loadImg = src => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('Image rendering failed')); im.src = src; });
  const hexToRgb = h => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
  const lum = (r, g, b) => Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const greyHex = (r, g, b) => { const v = lum(r, g, b).toString(16).padStart(2, '0'); return '#' + v + v + v; };
  PUB.toGreyCSS = s => s.replace(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g, m => greyHex(...hexToRgb(m))).replace(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(,\s*[\d.]+\s*)?\)/g, (m, r, g, b, a) => { const v = lum(+r, +g, +b); return a ? `rgba(${v}, ${v}, ${v}${a})` : `rgb(${v}, ${v}, ${v})`; });

  /* CRC32 */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (bytes, start = 0, end = bytes.length) => { let c = 0xFFFFFFFF; for (let i = start; i < end; i++) c = CRC[(c ^ bytes[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const concat = parts => { const n = parts.reduce((s, p) => s + p.length, 0); const o = new Uint8Array(n); let k = 0; parts.forEach(p => { o.set(p, k); k += p.length; }); return o; };

  /* ------------------------------------ TIFF / PostScript LZW ------------------------------------ */
  let LZW_STAMP = null, LZW_CODE = null, LZW_GEN = 0;
  function lzw(data) {
    if (!LZW_STAMP) { LZW_STAMP = new Int32Array(4096 * 256); LZW_CODE = new Int16Array(4096 * 256); }
    let out = new Uint8Array(Math.max(1024, data.length >> 1)), op = 0, acc = 0, nb = 0;
    const put = (code, n) => {
      acc = (acc << n) | code; nb += n;
      while (nb >= 8) { nb -= 8; if (op >= out.length) { const o2 = new Uint8Array(out.length * 2); o2.set(out); out = o2; } out[op++] = (acc >>> nb) & 255; }
      acc &= (1 << nb) - 1;
    };
    let gen = ++LZW_GEN, width = 9, next = 258;
    put(256, 9);
    if (!data.length) { put(257, 9); } else {
      let w = data[0];
      for (let i = 1; i < data.length; i++) {
        const c = data[i], key = (w << 8) | c;
        if (LZW_STAMP[key] === gen) { w = LZW_CODE[key]; continue; }
        put(w, width); LZW_STAMP[key] = gen; LZW_CODE[key] = next++;
        if (next === 4094) { put(256, width); gen = ++LZW_GEN; width = 9; next = 258; }
        else if (next > (1 << width) - 1) width++;
        w = c;
      }
      put(w, width); next++;
      if (next === 4094) { put(256, width); width = 9; } else if (next > (1 << width) - 1) width++;
      put(257, width);
    }
    if (nb > 0) { if (op >= out.length) { const o2 = new Uint8Array(out.length + 4); o2.set(out); out = o2; } out[op++] = (acc << (8 - nb)) & 255; }
    return out.subarray(0, op);
  }
  PUB._lzw = lzw;

  /* pixels: RGBA Uint8ClampedArray -> RGB or grey, alpha flattened on white */
  function toSamples(rgba, grey) {
    const n = rgba.length >> 2, out = new Uint8Array(grey ? n : n * 3);
    for (let i = 0, j = 0; i < n; i++) {
      const a = rgba[i * 4 + 3] / 255, r = rgba[i * 4] * a + 255 * (1 - a), g = rgba[i * 4 + 1] * a + 255 * (1 - a), b = rgba[i * 4 + 2] * a + 255 * (1 - a);
      if (grey) out[i] = lum(r, g, b); else { out[j++] = r; out[j++] = g; out[j++] = b; }
    }
    return out;
  }

  function encodeTIFF(w, h, samples, spp, dpi, compress = true) {
    const rowBytes = w * spp, rps = Math.max(1, Math.min(h, Math.floor(65536 / rowBytes) || 1));
    const nStrips = Math.ceil(h / rps), strips = [];
    for (let s = 0; s < nStrips; s++) { const part = samples.subarray(s * rps * rowBytes, Math.min(h, (s + 1) * rps) * rowBytes); strips.push(compress ? lzw(part) : part); }
    const soft = 'Banyan TextLab\0';
    const tags = [];
    const T = (tag, type, count, val) => tags.push({ tag, type, count, val });
    T(256, 4, 1, w); T(257, 4, 1, h); T(258, 3, spp, spp === 1 ? [8] : [8, 8, 8]); T(259, 3, 1, compress ? 5 : 1); T(262, 3, 1, spp === 1 ? 1 : 2);
    T(273, 4, nStrips, null); T(277, 3, 1, spp); T(278, 4, 1, rps); T(279, 4, nStrips, strips.map(s => s.length));
    T(282, 5, 1, [dpi, 1]); T(283, 5, 1, [dpi, 1]); T(284, 3, 1, 1); T(296, 3, 1, 2); T(305, 2, soft.length, soft);
    const ifdSize = 2 + tags.length * 12 + 4; let extra = 8 + ifdSize;
    const size = { 2: 1, 3: 2, 4: 4, 5: 8 };
    tags.forEach(t => { const bytes = size[t.type] * t.count; t.bytes = bytes; if (bytes > 4) { t.off = extra; extra += bytes + (bytes & 1); } });
    let dataOff = extra; const stripOffs = strips.map(s => { const o = dataOff; dataOff += s.length; return o; });
    tags.find(t => t.tag === 273).val = stripOffs;
    const buf = new Uint8Array(dataOff), dv = new DataView(buf.buffer);
    buf[0] = 0x49; buf[1] = 0x49; dv.setUint16(2, 42, true); dv.setUint32(4, 8, true);
    dv.setUint16(8, tags.length, true);
    const writeVal = (t, at) => {
      const v = Array.isArray(t.val) ? t.val : [t.val];
      if (t.type === 2) { for (let i = 0; i < t.val.length; i++) buf[at + i] = t.val.charCodeAt(i); return; }
      if (t.type === 5) { dv.setUint32(at, v[0], true); dv.setUint32(at + 4, v[1], true); return; }
      v.forEach((x, i) => { if (t.type === 3) dv.setUint16(at + i * 2, x, true); else dv.setUint32(at + i * 4, x, true); });
    };
    tags.forEach((t, i) => {
      const p = 10 + i * 12; dv.setUint16(p, t.tag, true); dv.setUint16(p + 2, t.type, true); dv.setUint32(p + 4, t.count, true);
      if (t.bytes > 4) { dv.setUint32(p + 8, t.off, true); writeVal(t, t.off); } else writeVal(t, p + 8);
    });
    dv.setUint32(10 + tags.length * 12, 0, true);
    strips.forEach((s, i) => buf.set(s, stripOffs[i]));
    return buf;
  }

  async function deflate(bytes) {
    const cs = new CompressionStream('deflate'); const stream = new Blob([bytes]).stream().pipeThrough(cs);
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  const chunk = (type, data) => {
    const b = new Uint8Array(12 + data.length), dv = new DataView(b.buffer);
    dv.setUint32(0, data.length); for (let i = 0; i < 4; i++) b[4 + i] = type.charCodeAt(i); b.set(data, 8);
    dv.setUint32(8 + data.length, crc32(b, 4, 8 + data.length)); return b;
  };
  async function encodePNG(w, h, samples, spp, dpi) {
    const row = w * spp, raw = new Uint8Array((row + 1) * h);
    for (let y = 0; y < h; y++) { raw[y * (row + 1)] = 0; raw.set(samples.subarray(y * row, (y + 1) * row), y * (row + 1) + 1); }
    const ihdr = new Uint8Array(13), dv = new DataView(ihdr.buffer); dv.setUint32(0, w); dv.setUint32(4, h); ihdr[8] = 8; ihdr[9] = spp === 1 ? 0 : 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
    const ppm = Math.round(dpi / 0.0254), phys = new Uint8Array(9), pv = new DataView(phys.buffer); pv.setUint32(0, ppm); pv.setUint32(4, ppm); phys[8] = 1;
    const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
    return concat([sig, chunk('IHDR', ihdr), chunk('pHYs', phys), chunk('IDAT', await deflate(raw)), chunk('IEND', new Uint8Array(0))]);
  }
  function patchJFIF(bytes, dpi) {
    if (bytes[2] === 0xFF && bytes[3] === 0xE0 && String.fromCharCode(bytes[6], bytes[7], bytes[8], bytes[9]) === 'JFIF') {
      bytes[13] = 1; bytes[14] = dpi >> 8; bytes[15] = dpi & 255; bytes[16] = dpi >> 8; bytes[17] = dpi & 255; return bytes;
    }
    const app0 = new Uint8Array([0xFF, 0xE0, 0, 16, 0x4A, 0x46, 0x49, 0x46, 0, 1, 1, 1, dpi >> 8, dpi & 255, dpi >> 8, dpi & 255, 0, 0]);
    return concat([bytes.subarray(0, 2), app0, bytes.subarray(2)]);
  }
  function ascii85(bytes) {
    let out = [], line = '';
    const push = s => { line += s; if (line.length >= 75) { out.push(line); line = ''; } };
    for (let i = 0; i < bytes.length; i += 4) {
      const n = Math.min(4, bytes.length - i); let v = 0;
      for (let k = 0; k < 4; k++) v = v * 256 + (k < n ? bytes[i + k] : 0);
      if (v === 0 && n === 4) { push('z'); continue; }
      const c = []; for (let k = 4; k >= 0; k--) { c[k] = String.fromCharCode(33 + (v % 85)); v = Math.floor(v / 85); }
      push(c.slice(0, n + 1).join(''));
    }
    if (line) out.push(line);
    return out.join('\n') + '~>';
  }
  function encodeEPS(w, h, samples, spp, wmm, hmm, title) {
    const W = (wmm / MM_IN * 72), H = (hmm / MM_IN * 72);
    const head = `%!PS-Adobe-3.0 EPSF-3.0\n%%BoundingBox: 0 0 ${Math.ceil(W)} ${Math.ceil(H)}\n%%HiResBoundingBox: 0 0 ${W.toFixed(3)} ${H.toFixed(3)}\n%%Creator: Banyan TextLab\n%%Title: ${title}\n%%CreationDate: ${new Date().toISOString()}\n%%LanguageLevel: 2\n%%DocumentData: Clean7Bit\n%%Pages: 1\n%%EndComments\n%%BeginProlog\n%%EndProlog\n%%Page: 1 1\nsave\n/${spp === 1 ? 'DeviceGray' : 'DeviceRGB'} setcolorspace\n${W.toFixed(3)} ${H.toFixed(3)} scale\n<< /ImageType 1 /Width ${w} /Height ${h} /BitsPerComponent 8 /Decode [${spp === 1 ? '0 1' : '0 1 0 1 0 1'}] /ImageMatrix [${w} 0 0 -${h} 0 ${h}] /DataSource currentfile /ASCII85Decode filter /LZWDecode filter >> image\n`;
    return head + ascii85(lzw(samples)) + '\nrestore\nshowpage\n%%Trailer\n%%EOF\n';
  }

  /* ----------------------------------- figure restyling ----------------------------------- */
  function figureFrom(src) {
    if (src && src.data && !src.nodeType && !src._fullLayout) return { data: clone(src.data), layout: clone(src.layout || {}), name: src.name };
    const gd = src; return { data: clone(gd.data), layout: clone(gd.layout), name: gd.dataset && gd.dataset.name || gd.id };
  }
  function recolour(obj, map) {
    if (Array.isArray(obj)) return obj.map(x => recolour(x, map));
    if (obj && typeof obj === 'object') { for (const k in obj) { if (k === 'text' || k === 'hovertext' || k === 'hovertemplate' || k === 'labels' || k === 'ids' || k === 'name') continue; obj[k] = recolour(obj[k], map); } return obj; }
    if (typeof obj === 'string' && obj[0] === '#' && (obj.length === 7 || obj.length === 9)) { const r = map.get(obj.slice(0, 7).toLowerCase()); if (r) return r + obj.slice(7); }
    return obj;
  }
  const PLASMA = [[0, '#0D0887'], [0.25, '#7E03A8'], [0.5, '#CC4778'], [0.75, '#F89540'], [1, '#F0F921']];
  function setScales(obj, scale) {
    if (Array.isArray(obj)) { obj.forEach(x => setScales(x, scale)); return; }
    if (!obj || typeof obj !== 'object' || obj.meta === 'bt-fixed') return; // classed maps keep their class colours
    for (const k in obj) { if (k === 'colorscale') obj[k] = scale === 'Plasma' ? PLASMA : scale; else if (typeof obj[k] === 'object') setScales(obj[k], scale); }
  }
  PUB.style = (fig, o) => {
    const L = fig.layout, wpx = Math.round(o.width * pxPerMm), hpx = Math.round(o.height * pxPerMm);
    const fam = PUB.FONTS[o.font] || o.font, fs = ptPx(o.pt), black = '#000000';
    delete L.template; L.width = wpx; L.height = hpx; L.autosize = false;
    L.font = { family: fam, size: fs, color: black };
    L.paper_bgcolor = '#FFFFFF'; L.plot_bgcolor = '#FFFFFF';
    const ttl = L.title && (L.title.text || (typeof L.title === 'string' ? L.title : ''));
    if (o.title && ttl) L.title = { text: ttl, font: { family: fam, size: ptPx(o.pt + 1), color: black }, x: 0.02, xanchor: 'left' }; else L.title = { text: '' };
    const m = L.margin || {}; L.margin = { l: Math.min(m.l == null ? 60 : m.l, 70), r: Math.min(m.r == null ? 16 : m.r, 40), t: (o.title && ttl) || o.panel ? Math.max(28, fs * 2.4) : Math.min(m.t == null ? 12 : m.t, 18), b: Math.min(m.b == null ? 48 : m.b, 70), pad: 0 };
    if (L.legend) { L.legend = Object.assign({}, L.legend, { font: { family: fam, size: fs, color: black }, bgcolor: 'rgba(255,255,255,0)', borderwidth: 0 }); }
    else L.legend = { font: { family: fam, size: fs, color: black } };
    const P0 = PUB.PRESETS[o.preset] || {}, th = o.style;
    const lw = th === 'nature' ? Math.max(0.67, (P0.minLine || 0) / 0.75) : Math.max(1, (P0.minLine || 0) / 0.75); // CSS px; 1 px = 0.75 pt
    if (th !== 'screen') { L.separators = '.,'; }
    if (th !== 'screen') Object.keys(L).filter(k => /^[xy]axis\d*$/.test(k)).forEach(k => {
      const ax = L[k]; if (ax.visible === false || (ax.showticklabels === false && ax.showgrid === false)) return;
      const isY = k[0] === 'y', minimal = th === 'minimal';
      Object.assign(ax, { showline: !(minimal && isY), linecolor: black, linewidth: lw, ticks: minimal && isY ? '' : 'outside', ticklen: th === 'nature' ? 2.5 : 4, tickwidth: lw, tickcolor: black, mirror: (th === 'boxed' || th === 'bw') ? 'ticks' : false, showgrid: th === 'grid' || th === 'bw' || (minimal && isY), gridcolor: th === 'bw' ? '#E5E5E5' : (minimal ? '#E3E3E3' : '#D9D9D9'), gridwidth: 0.5, zeroline: false, automargin: true, exponentformat: 'power', tickfont: { family: fam, size: fs, color: black } });
      if (ax.title) { const t = typeof ax.title === 'string' ? ax.title : ax.title.text; ax.title = { text: t, font: { family: fam, size: fs, color: black }, standoff: 6 }; }
    });
    if (L.geo) Object.assign(L.geo, { bgcolor: '#FFFFFF', showframe: true, framecolor: black, framewidth: lw });
    if (Array.isArray(L.annotations)) L.annotations.forEach(a => { a.font = Object.assign({}, a.font, { family: fam, size: Math.max(fs * 0.9, ptPx(o.minPt || 6)) }); });
    fig.data.forEach(t => {
      if (t.type === 'scattergl' && (t.x || []).length <= 40000) t.type = 'scatter';
      if (t.colorbar || t.type === 'heatmap' || (t.marker && t.marker.showscale)) { const cb = t.colorbar || (t.marker && t.marker.colorbar) || {}; Object.assign(cb, { tickfont: { family: fam, size: fs, color: black }, outlinewidth: lw, outlinecolor: black, thickness: 10 }); if (cb.title) cb.title = { text: typeof cb.title === 'string' ? cb.title : cb.title.text, font: { family: fam, size: fs } }; if (t.colorbar || t.type === 'heatmap') t.colorbar = cb; else t.marker.colorbar = cb; }
      if (t.textfont) t.textfont = Object.assign({}, t.textfont, { family: fam, size: Math.max(ptPx(o.minPt || 6), Math.min(t.textfont.size || fs, fs)) });
      if (t.type === 'sankey' && t.node) t.textfont = { family: fam, size: fs, color: black };
      if (t.type === 'bar' && t.marker) t.marker.line = Object.assign({ color: black, width: Math.max(0.5, (P0.minLine || 0) / 0.75) }, t.marker.line && t.marker.line.width ? t.marker.line : {});
      if (P0.minLine && t.line && typeof t.line.width === 'number') t.line.width = Math.max(t.line.width, P0.minLine / 0.75);
    });
    // colours
    const cur = U.pal().map(c => c.toLowerCase());
    let target = null;
    if (o.colour === 'grey') target = GREY; else if (o.colour !== 'keep' && U.PALETTES[o.colour]) target = U.PALETTES[o.colour];
    if (target) { const map = new Map(cur.map((c, i) => [c, target[i % target.length]])); fig.data = recolour(fig.data, map); L.colorway = target; if (L.shapes) L.shapes = recolour(L.shapes, map); }
    const scale = o.colour === 'grey' ? 'Greys' : (o.seq !== 'keep' ? o.seq : null);
    if (scale) setScales(fig.data, scale);
    if (th === 'nature' && L.legend) Object.assign(L.legend, { bgcolor: 'rgba(0,0,0,0)', borderwidth: 0, itemwidth: 30, tracegroupgap: 2 });
    if (o.panel) { const pc = P0.panelCase; if (pc === 'lower') o.panel = o.panel.toLowerCase(); else if (pc === 'upper') o.panel = o.panel.toUpperCase(); }
    if (o.panel) { L.annotations = (L.annotations || []).concat([{ text: '<b>' + o.panel + '</b>', xref: 'paper', yref: 'paper', x: 0, y: 1, xanchor: 'right', yanchor: 'bottom', xshift: -Math.max(4, (L.margin.l || 40) - fs * 1.4), yshift: 4, showarrow: false, font: { family: fam, size: ptPx(P0.panelPt || o.pt + 2), color: black } }]); }
    return fig;
  };

  /* --------------------------------------- rendering --------------------------------------- */
  async function renderRaster(fig, o) {
    const wpx = fig.layout.width, hpx = fig.layout.height;
    const W = PUB.pxSize(o.width, o.dpi), H = PUB.pxSize(o.height, o.dpi), scale = W / wpx; // exact pixels from mm and dpi
    if (W * H > 90e6) throw new Error(`${W}×${H} px exceeds the browser canvas budget; reduce dpi or size`);
    const url = await Plotly.toImage({ data: fig.data, layout: fig.layout, config: { staticPlot: true } }, { format: 'png', width: wpx, height: hpx, scale });
    const im = await loadImg(url);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d'); ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W, H); ctx.drawImage(im, 0, 0, W, H);
    return { cv, ctx, W, H };
  }
  async function renderSVG(fig) {
    const url = await Plotly.toImage({ data: fig.data, layout: fig.layout, config: { staticPlot: true } }, { format: 'svg', width: fig.layout.width, height: fig.layout.height });
    return decodeURIComponent(url.replace(/^data:image\/svg\+xml,/, ''));
  }
  function svgToMM(svg, o) {
    const wpx = Math.round(o.width * pxPerMm), hpx = Math.round(o.height * pxPerMm);
    svg = svg.replace(/<svg([^>]*?)\swidth="[\d.]+"/, `<svg$1 width="${o.width}mm"`).replace(/(<svg[^>]*?)\sheight="[\d.]+"/, `$1 height="${o.height}mm"`);
    if (!/<svg[^>]*viewBox=/.test(svg)) svg = svg.replace(/<svg/, `<svg viewBox="0 0 ${wpx} ${hpx}"`);
    if (!/^<\?xml/.test(svg)) svg = '<?xml version="1.0" encoding="UTF-8" standalone="no"?>\n' + svg;
    return o.colour === 'grey' ? PUB.toGreyCSS(svg) : svg;
  }
  async function svgToPDF(svg, o) {
    if (!global.jspdf) throw new Error('PDF library not loaded');
    const pdfFont = /Times/.test(o.font) ? 'times' : 'helvetica';
    let s = svg.replace(/&quot;/g, "'").replace(/font-family:\s*[^;"]+/g, 'font-family: ' + pdfFont).replace(/font-family="[^"]*"/g, `font-family="${pdfFont}"`);
    if (o.colour === 'grey') s = PUB.toGreyCSS(s);
    const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:-20000px;top:0;'; host.innerHTML = s.replace(/^<\?xml[^>]*>\s*/, ''); document.body.appendChild(host);
    const el = host.querySelector('svg'); el.setAttribute('width', Math.round(o.width * pxPerMm)); el.setAttribute('height', Math.round(o.height * pxPerMm));
    try {
      const doc = new global.jspdf.jsPDF({ unit: 'mm', format: [o.width, o.height], orientation: o.width > o.height ? 'l' : 'p', compress: true });
      doc.setProperties({ title: o.name, creator: 'Banyan TextLab' });
      if (doc.svg) await doc.svg(el, { x: 0, y: 0, width: o.width, height: o.height });
      else await global.svg2pdf.svg2pdf(el, doc, { x: 0, y: 0, width: o.width, height: o.height });
      return doc.output('blob');
    } finally { host.remove(); }
  }
  PUB.figData = (src) => {
    const data = src.data || [], sheets = [];
    data.forEach((t, i) => {
      const nm = (t.name || t.type || 'trace') + '_' + (i + 1); let rows = [], cols = [];
      if (t.type === 'sankey') {
        const lab = t.node.label || []; rows = (t.link.source || []).map((s, k) => ({ source: lab[s], target: lab[t.link.target[k]], value: t.link.value[k] }));
        cols = [{ key: 'source', label: 'Source' }, { key: 'target', label: 'Target' }, { key: 'value', label: 'Value' }];
      } else if (t.z && Array.isArray(t.z[0])) {
        const xs = t.x || t.z[0].map((_, k) => k), ys = t.y || t.z.map((_, k) => k);
        t.z.forEach((r, a) => r.forEach((v, b) => rows.push({ y: ys[a], x: xs[b], z: v })));
        cols = [{ key: 'y', label: 'Row' }, { key: 'x', label: 'Column' }, { key: 'z', label: 'Value' }];
      } else if (t.labels || t.locations) {
        const keys = t.labels ? 'labels' : 'locations', vals = t.values || t.z || [];
        rows = t[keys].map((l, k) => ({ label: l, parent: t.parents ? t.parents[k] : '', value: vals[k] }));
        cols = [{ key: 'label', label: 'Label' }, { key: 'parent', label: 'Parent' }, { key: 'value', label: 'Value' }];
      } else {
        const n = Math.max((t.x || []).length, (t.y || []).length);
        for (let k = 0; k < n; k++) rows.push({ x: t.x ? t.x[k] : k, y: t.y ? t.y[k] : '', text: Array.isArray(t.text) ? t.text[k] : (t.text || ''), size: t.marker && Array.isArray(t.marker.size) ? t.marker.size[k] : '' });
        cols = [{ key: 'x', label: 'x' }, { key: 'y', label: 'y' }, { key: 'text', label: 'Label' }, { key: 'size', label: 'Marker size' }];
        if (t.mode === 'lines' && rows.length > 2000) rows = rows.filter(r => r.x != null);
      }
      if (rows.length) sheets.push({ title: nm.replace(/[\\/?*[\]:]/g, '').slice(0, 31), rows, cols });
    });
    return sheets;
  };
  const dataCSV = sheets => sheets.map(s => '# ' + s.title + '\n' + U.toCSV(s.rows, s.cols).replace(/^\uFEFF/, '')).join('\n\n');

  /* main: render one figure into a list of {name, blob} */
  PUB.render = async (src, o) => {
    o = Object.assign({}, PUB.opts, o || {});
    const base = figureFrom(src), fig = PUB.style({ data: base.data, layout: base.layout }, o), files = [], name = o.name || base.name || 'Figure';
    const grey = o.mode === 'grey' || o.colour === 'grey', spp = grey ? 1 : 3;
    const needRaster = o.formats.some(f => ['tiff', 'png', 'jpeg', 'eps'].includes(f));
    let r = null, samples = null;
    if (needRaster) { r = await renderRaster(fig, o); samples = toSamples(r.ctx.getImageData(0, 0, r.W, r.H).data, grey); }
    for (const f of o.formats) {
      if (f === 'tiff') files.push({ name: name + '.tif', blob: new Blob([encodeTIFF(r.W, r.H, samples, spp, o.dpi, true)], { type: 'image/tiff' }) });
      if (f === 'png') files.push({ name: name + '.png', blob: new Blob([typeof CompressionStream !== 'undefined' ? await encodePNG(r.W, r.H, samples, spp, o.dpi) : b64ToBytes(r.cv.toDataURL('image/png'))], { type: 'image/png' }) });
      if (f === 'jpeg') { const url = r.cv.toDataURL('image/jpeg', 0.95); files.push({ name: name + '.jpg', blob: new Blob([patchJFIF(b64ToBytes(url), o.dpi)], { type: 'image/jpeg' }) }); }
      if (f === 'eps') files.push({ name: name + '.eps', blob: new Blob([encodeEPS(r.W, r.H, samples, spp, o.width, o.height, name)], { type: 'application/postscript' }) });
      if (f === 'svg' || f === 'pdf') {
        const svg = await renderSVG(fig);
        if (f === 'svg') files.push({ name: name + '.svg', blob: new Blob([svgToMM(svg, o)], { type: 'image/svg+xml' }) });
        if (f === 'pdf') files.push({ name: name + '.pdf', blob: await svgToPDF(svg, o) });
      }
      if (f === 'csv' || f === 'xlsx') {
        const sheets = PUB.figData(base);
        if (f === 'csv') files.push({ name: name + '_data.csv', blob: new Blob(['\uFEFF' + dataCSV(sheets)], { type: 'text/csv' }) });
        else { const wb = XLSX.utils.book_new(); sheets.forEach(s => XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([s.cols.map(c => c.label), ...s.rows.map(rw => s.cols.map(c => rw[c.key]))]), s.title || 'data')); files.push({ name: name + '_data.xlsx', blob: new Blob([XLSX.write(wb, { type: 'array', bookType: 'xlsx' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }) }); }
      }
    }
    return { files, px: r ? [r.W, r.H] : null };
  };
  PUB.deliver = async (files, zipName) => {
    if (files.length === 1) return U.download(files[0].name, files[0].blob);
    if (global.JSZip) { const z = new JSZip(); files.forEach(f => z.file(f.name, f.blob)); return U.download(zipName + '.zip', await z.generateAsync({ type: 'blob', compression: 'DEFLATE' })); }
    for (const f of files) { U.download(f.name, f.blob); await new Promise(r => setTimeout(r, 350)); }
  };
  PUB.quick = (src, fmt) => U.safe('Figure export', async () => {
    U.busy(true, 'Rendering ' + fmt.toUpperCase() + '…');
    const o = Object.assign({}, PUB.opts, { formats: [fmt], name: (src.dataset && src.dataset.name) || PUB.opts.name });
    if (fmt === 'png' || fmt === 'tiff') o.dpi = Math.max(o.dpi, 600);
    const { files } = await PUB.render(src, o); U.busy(false); await PUB.deliver(files, o.name);
  });

  /* ------------------------- colour-vision-deficiency (CVD) safety check -------------------------
     Machado, Oliveira & Fernandes (2009) simulation matrices at severity 1.0, applied in linear sRGB;
     distances are CIE76 Delta E in CIELAB (D65). Thresholds: >= 15 clear, 8-15 caution, < 8 confusable. */
  const MACHADO = {
    protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
    deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
    tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.303900]]
  };
  const toLin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const labOfLin = ([r, g, b]) => {
    r = Math.min(1, Math.max(0, r)); g = Math.min(1, Math.max(0, g)); b = Math.min(1, Math.max(0, b));
    const X = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047, Y = 0.2126729 * r + 0.7151522 * g + 0.0721750 * b, Z = (0.0193339 * r + 0.1191920 * g + 0.9503041 * b) / 1.08883;
    const f = t => t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116;
    return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
  };
  const mul = (M, v) => M.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
  const dE = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  PUB.cvd = (hexes) => {
    const cols = [...new Set(hexes.map(h => h.slice(0, 7).toUpperCase()))].filter(h => /^#[0-9A-F]{6}$/.test(h) && h !== '#FFFFFF' && h !== '#000000').slice(0, 12);
    const res = { n: cols.length, colours: cols, normal: Infinity, protanopia: Infinity, deuteranopia: Infinity, tritanopia: Infinity, greyL: Infinity, pairs: {} };
    if (cols.length < 2) return res;
    const lin = cols.map(h => hexToRgb(h).map(toLin));
    const sets = { normal: lin.map(labOfLin) }; Object.keys(MACHADO).forEach(k => { sets[k] = lin.map(v => labOfLin(mul(MACHADO[k], v))); });
    for (const k in sets) for (let i = 0; i < cols.length; i++) for (let j = i + 1; j < cols.length; j++) { const d = dE(sets[k][i], sets[k][j]); if (d < res[k]) { res[k] = d; res.pairs[k] = [cols[i], cols[j]]; } }
    const Ls = sets.normal.map(x => x[0]); for (let i = 0; i < Ls.length; i++) for (let j = i + 1; j < Ls.length; j++) { const d = Math.abs(Ls[i] - Ls[j]); if (d < res.greyL) { res.greyL = d; res.pairs.grey = [cols[i], cols[j]]; } }
    return res;
  };
  const toGam = c => { c = Math.min(1, Math.max(0, c)); return Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055)); };
  PUB.simHex = (hex, type) => { const v = mul(MACHADO[type], hexToRgb(hex).map(toLin)).map(toGam); return '#' + v.map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase(); };
  PUB.figColours = (fig) => {
    const out = [];
    (fig.data || []).forEach(t => {
      if (t.type === 'heatmap' || t.type === 'choropleth' || t.type === 'histogram2d') return;
      const push = c => { if (typeof c === 'string' && c[0] === '#') out.push(c); else if (Array.isArray(c)) c.slice(0, 40).forEach(x => typeof x === 'string' && x[0] === '#' && out.push(x)); };
      if (t.marker) push(t.marker.color, t.marker.colors); if (t.marker && t.marker.colors) push(t.marker.colors); if (t.line) push(t.line.color);
    });
    if (!out.length && fig.layout && fig.layout.colorway) out.push(...fig.layout.colorway.slice(0, Math.min(8, (fig.data || []).length)));
    return out;
  };
  PUB.cvdReport = (r, grey) => {
    if (r.n < 2) return '<li class="info">→ Colour-vision check: fewer than two categorical colours, nothing to compare</li>';
    const band = d => d >= 15 ? 'ok' : (d >= 8 ? 'info' : 'warn'), sym = d => d >= 15 ? '✓' : (d >= 8 ? '~' : '!');
    const worst = Math.min(r.protanopia, r.deuteranopia, r.tritanopia);
    const li = [`<li class="${band(worst)}">${sym(worst)} Colour-blind safety (${r.n} colours): minimum ΔE protanopia ${r.protanopia.toFixed(1)}, deuteranopia ${r.deuteranopia.toFixed(1)}, tritanopia ${r.tritanopia.toFixed(1)}${worst < 8 ? ` · confusable pair ${(r.pairs.deuteranopia || r.pairs.protanopia || []).join(' / ')}` : ''}</li>`];
    li.push(`<li class="${r.greyL >= 10 || grey ? 'ok' : 'warn'}">${r.greyL >= 10 || grey ? '✓' : '!'} Black-and-white print: minimum lightness difference ${r.greyL.toFixed(1)} L*${r.greyL < 10 && !grey ? ' (some series merge in greyscale; choose Okabe–Ito, Tol or Greyscale)' : ''}</li>`);
    return li.join('');
  };

  /* ----------------------------------------- dialog ----------------------------------------- */
  const compliance = o => {
    const p = PUB.PRESETS[o.preset], out = [];
    const ok = (c, t) => out.push(`<li class="${c ? 'ok' : 'warn'}">${c ? '✓' : '!'} ${t}</li>`);
    if (p.minW) ok(o.width >= p.minW && o.width <= p.maxW, `Width ${o.width} mm (allowed ${p.minW}–${p.maxW} mm)`); else ok(p.widths.some(w => Math.abs(w[1] - o.width) < 0.6), `Width ${o.width} mm ${p.widths.some(w => Math.abs(w[1] - o.width) < 0.6) ? 'matches a standard column width' : 'is not a standard ' + p.label + ' width'}`);
    if (p.maxH) ok(o.height <= p.maxH, `Height ${o.height} mm (maximum ${p.maxH} mm)`);
    ok(o.dpi >= p.dpi, `${o.dpi} dpi (guide: ${p.dpiNote})`);
    ok(o.pt >= p.minPt && (!p.maxPt || o.pt <= p.maxPt), `Text ${o.pt} pt (guide: ${p.maxPt ? p.minPt + '–' + p.maxPt : '≥ ' + p.minPt} pt)`);
    if (p.fonts) ok(p.fonts.includes(o.font), `Font ${o.font} (allowed: ${p.fonts.join(', ')})`);
    if (p.noTitle) ok(!o.title, 'No title inside the figure (caption belongs in the manuscript)');
    if (p.minLine) ok(true, `Line weights raised to ≥ ${p.minLine} pt (axes, ticks, bar outlines, lines)`);
    if (p.panelCase && o.panel) ok(p.panelCase === 'lower' ? o.panel === o.panel.toLowerCase() : o.panel === o.panel.toUpperCase(), `Panel label “${o.panel}” set in ${p.panelCase === 'lower' ? 'bold lower case (a, b, c)' : 'bold upper case (A, B, C)'}`);
    if (p.ptNote) out.push(`<li class="info">→ Text size: ${p.ptNote}</li>`);
    ok(o.style !== 'screen', o.style === 'screen' ? 'On-screen styling is not a journal style' : 'Journal axis styling, power-of-ten exponents (×10ⁿ) and point decimal separators applied');
    const bad = o.formats.filter(f => !['csv', 'xlsx'].includes(f) && !p.formats.includes(f)); ok(!bad.length, bad.length ? `Format(s) ${bad.join(', ').toUpperCase()} not listed for ${p.label}` : 'File format(s) accepted');
    const wpx = PUB.pxSize(o.width, o.dpi), hpx = PUB.pxSize(o.height, o.dpi);
    out.push(`<li class="info">→ ${wpx.toLocaleString('en-GB')} × ${hpx.toLocaleString('en-GB')} px; text renders at exactly ${o.pt} pt when printed at ${o.width} mm</li>`);
    if (PUB._cvd) out.push(PUB.cvdReport(PUB._cvd, o.colour === 'grey' || o.mode === 'grey'));
    return `<ul class="pub-check">${out.join('')}</ul><small class="muted">Source: ${p.src}. Always confirm the target journal's own guide for authors.</small>`;
  };
  const palOptions = () => [['keep', 'Keep on-screen colours'], ['okabe', 'Okabe–Ito (colour-blind safe)'], ['tolbright', 'Paul Tol bright (colour-blind safe)'], ['tolvibrant', 'Paul Tol vibrant (colour-blind safe)'], ['tolmuted', 'Paul Tol muted (colour-blind safe)'], ['tolhc', 'Paul Tol high contrast (print safe)'], ['ibm', 'IBM Design (colour-blind safe)'], ['tableau', 'Tableau 10'], ['viridis', 'Viridis (perceptually uniform)'], ['npg', 'NPG (Nature Publishing Group style)'], ['aaas', 'AAAS (Science style)'], ['nejm', 'NEJM style'], ['lancet', 'Lancet style'], ['jama', 'JAMA style'], ['bmj', 'BMJ style'], ['jco', 'JCO style'], ['frontiers', 'Frontiers style'], ['d3', 'D3 Category10'], ['observable', 'Observable 10'], ['mono', 'Monochrome'], ['grey', 'Greyscale (convert everything)']];
  PUB.open = (src) => {
    let m = document.getElementById('pub-modal'); if (m) m.remove();
    const o = PUB.opts, P = PUB.PRESETS;
    m = document.createElement('div'); m.id = 'pub-modal'; m.className = 'pub-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Publication figure export');
    m.innerHTML = `<div class="pub-dlg"><header class="pub-head"><h3>Publication-quality figure export</h3><button class="btn btn--icon" data-pc="close" aria-label="Close">✕</button></header>
      <div class="pub-body"><form class="pub-form" onsubmit="return false">
        <label>Journal / publisher standard<select id="pb-preset" class="input">${Object.entries(P).map(([k, p]) => `<option value="${k}">${p.label}</option>`).join('')}</select><small class="muted">Choosing a standard sets width, resolution, font, text size, formats, axis theme and panel-label case.</small></label>
        <label>Column width<select id="pb-wsel" class="input"></select></label>
        <div class="row"><label>Width (mm)<input id="pb-w" class="input" type="number" step="0.1" min="20" max="250"></label><label>Height (mm)<input id="pb-h" class="input" type="number" step="0.1" min="20" max="260"></label></div>
        <label class="check"><input type="checkbox" id="pb-lock"> Keep on-screen aspect ratio</label>
        <div class="row"><label>Resolution<select id="pb-dpi" class="input">${[300, 500, 600, 800, 1000, 1200].map(d => `<option value="${d}">${d} dpi</option>`).join('')}</select></label><label>Colour mode<select id="pb-mode" class="input"><option value="rgb">RGB 8-bit</option><option value="grey">Greyscale 8-bit</option></select></label></div>
        <fieldset><legend>Formats</legend><div class="pub-fmts">${PUB.FORMATS.map(([k, l]) => `<label class="check"><input type="checkbox" name="pb-fmt" value="${k}"> ${l}</label>`).join('')}</div></fieldset>
        <div class="row"><label>Font<select id="pb-font" class="input">${Object.keys(PUB.FONTS).map(f => `<option>${f}</option>`).join('')}</select></label><label>Text size (pt)<input id="pb-pt" class="input" type="number" min="5" max="14" step="0.5"></label></div>
        <div class="row"><label>Axis style<select id="pb-style" class="input"><option value="journal">Classic journal (L-axes, outside ticks, no grid)</option><option value="nature">Nature clean (hairline 0.5 pt axes, short ticks)</option><option value="minimal">Minimal (horizontal guide lines, no y-axis line)</option><option value="bw">Black and white frame + light grid (theme_bw)</option><option value="grid">Classic + light grid</option><option value="boxed">Boxed frame</option><option value="screen">As on screen (white background)</option></select></label></div>
        <label>Categorical palette<select id="pb-col" class="input">${palOptions().map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
        <label>Continuous colour scale<select id="pb-seq" class="input">${['keep', 'Viridis', 'Cividis', 'Plasma', 'Greys', 'Blues', 'YlGnBu', 'RdBu'].map(s => `<option value="${s}">${s === 'keep' ? 'Keep' : s}</option>`).join('')}</select></label>
        <div class="row"><label>Panel label<input id="pb-panel" class="input" maxlength="3" placeholder="A"></label><label>File name<input id="pb-name" class="input"></label></div>
        <label class="check"><input type="checkbox" id="pb-title"> Include chart title inside the figure</label>
      </form>
      <div class="pub-side"><div class="pub-prev" id="pb-prev"><span class="muted">Preview…</span></div><div id="pb-check"></div></div></div>
      <footer class="pub-foot"><span class="muted" id="pb-msg"></span><span class="spacer"></span><button class="btn" data-pc="close">Cancel</button><button class="btn btn--primary" data-pc="go">Export</button></footer></div>`;
    document.body.appendChild(m);
    const $ = s => m.querySelector(s);
    const base = figureFrom(src); const aspect = (base.layout.height || (src.clientHeight || 400)) / (base.layout.width || (src.clientWidth || 700)) || 0.62;
    if (!o.name || /^Figure_?\d*$|^Fig\d+$|^fig\d+$/.test(o.name)) o.name = (P[o.preset].file || 'Figure_{n}').replace('{n}', (PUB.counter || 1));
    const fillW = () => { const p = P[$('#pb-preset').value]; $('#pb-wsel').innerHTML = p.widths.map(([l, w]) => `<option value="${w}">${l}</option>`).join('') + '<option value="">Custom</option>'; };
    const read = () => {
      o.preset = $('#pb-preset').value; o.width = +$('#pb-w').value || 90; o.height = +$('#pb-h').value || 60; o.lock = $('#pb-lock').checked; o.dpi = +$('#pb-dpi').value; o.mode = $('#pb-mode').value;
      o.formats = [...m.querySelectorAll('input[name=pb-fmt]:checked')].map(i => i.value); o.font = $('#pb-font').value; o.pt = +$('#pb-pt').value || 8; o.style = $('#pb-style').value; o.colour = $('#pb-col').value; o.seq = $('#pb-seq').value; o.panel = $('#pb-panel').value.trim(); { const pc = (P[o.preset] || {}).panelCase; if (o.panel && pc) { o.panel = pc === 'lower' ? o.panel.toLowerCase() : o.panel.toUpperCase(); $('#pb-panel').value = o.panel; } } o.name = $('#pb-name').value.trim() || 'Figure_1'; o.title = $('#pb-title').checked; save(); if (U.syncJournal) U.syncJournal();
    };
    const write = () => {
      $('#pb-preset').value = o.preset; fillW(); $('#pb-wsel').value = P[o.preset].widths.some(w => w[1] === o.width) ? o.width : ''; $('#pb-w').value = o.width; $('#pb-h').value = o.height; $('#pb-lock').checked = o.lock; $('#pb-dpi').value = o.dpi; $('#pb-mode').value = o.mode;
      m.querySelectorAll('input[name=pb-fmt]').forEach(i => { i.checked = o.formats.includes(i.value); }); $('#pb-font').value = o.font; $('#pb-pt').value = o.pt; $('#pb-style').value = o.style; $('#pb-col').value = o.colour; $('#pb-seq').value = o.seq; $('#pb-panel').value = o.panel; $('#pb-name').value = o.name; $('#pb-title').checked = o.title;
    };
    let tm = null;
    const preview = () => { clearTimeout(tm); tm = setTimeout(async () => { try { const f = PUB.style(figureFrom(src), Object.assign({}, o)); PUB._cvd = PUB.cvd(o.colour === 'grey' ? [] : PUB.figColours(f)); $('#pb-check').innerHTML = compliance(o); const url = await Plotly.toImage({ data: f.data, layout: f.layout }, { format: 'png', width: f.layout.width, height: f.layout.height, scale: 1.5 }); $('#pb-prev').innerHTML = `<img alt="Figure preview" src="${o.colour === 'grey' || o.mode === 'grey' ? url : url}" style="${o.colour === 'grey' || o.mode === 'grey' ? 'filter:grayscale(1)' : ''}"><small class="muted">${o.width} × ${o.height} mm</small>`; } catch (e) { $('#pb-prev').textContent = 'Preview unavailable: ' + e.message; } }, 250); };
    const refresh = () => { read(); $('#pb-check').innerHTML = compliance(o); preview(); };
    if (o.lock) o.height = Math.round(o.width * aspect * 10) / 10;
    write(); $('#pb-check').innerHTML = compliance(o); preview();
    $('#pb-preset').addEventListener('change', () => { const p = P[$('#pb-preset').value]; o.preset = $('#pb-preset').value; if (p.theme) o.style = p.theme; o.width = p.defWidth; o.dpi = p.dpi; o.pt = Math.max(p.defPt, o.pt < p.minPt ? p.defPt : Math.min(o.pt, p.maxPt || 99)); o.formats = p.formats.slice(0, 2); if (p.fonts && !p.fonts.includes(o.font)) o.font = p.fonts[0]; if (p.noTitle) o.title = false; o.name = p.file.replace('{n}', PUB.counter || 1); if (o.lock) o.height = Math.round(Math.min(p.maxH || 999, o.width * aspect) * 10) / 10; write(); refresh(); });
    $('#pb-wsel').addEventListener('change', () => { const v = +$('#pb-wsel').value; if (v) { $('#pb-w').value = v; if ($('#pb-lock').checked) $('#pb-h').value = Math.round(v * aspect * 10) / 10; } refresh(); });
    $('#pb-w').addEventListener('input', () => { if ($('#pb-lock').checked) $('#pb-h').value = Math.round(+$('#pb-w').value * aspect * 10) / 10; });
    m.querySelector('form').addEventListener('change', refresh);
    m.addEventListener('click', async e => {
      const b = e.target.closest('[data-pc]'); if (!b && e.target === m) return m.remove(); if (!b) return;
      if (b.dataset.pc === 'close') return m.remove();
      read(); if (!o.formats.length) return U.toast('Select at least one format', 'error');
      $('#pb-msg').textContent = 'Rendering…'; b.disabled = true;
      await U.safe('Figure export', async () => {
        const t0 = performance.now(); const { files, px } = await PUB.render(src, o);
        const big = files.filter(f => f.blob.size > 10 * 1024 * 1024).map(f => f.name);
        await PUB.deliver(files, o.name);
        PUB.counter = (PUB.counter || 1) + 1;
        U.toast(`Exported ${files.length} file(s)${px ? ` at ${px[0]}×${px[1]} px` : ''} in ${Math.round(performance.now() - t0)} ms${big.length ? ' · over 10 MB: ' + big.join(', ') : ''}`, 'success');
        m.remove();
      });
      b.disabled = false; $('#pb-msg') && ($('#pb-msg').textContent = '');
    });
    document.addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { m.remove(); document.removeEventListener('keydown', esc); } });
  };

  /* ------------------------------ per-figure toolbar & batch ------------------------------ */
  PUB.attach = node => {
    if (!node || node.dataset.pubbar) return; node.dataset.pubbar = '1';
    const bar = document.createElement('div'); bar.className = 'figbar'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Figure downloads');
    bar.innerHTML = `<button class="btn btn--sm btn--primary" data-pf="pub" title="Journal presets, mm sizing, dpi, fonts and palettes">⤓ Publication export…</button><button class="btn btn--sm btn--ghost" data-pf="tiff">TIFF</button><button class="btn btn--sm btn--ghost" data-pf="png">PNG</button><button class="btn btn--sm btn--ghost" data-pf="svg">SVG</button><button class="btn btn--sm btn--ghost" data-pf="pdf">PDF</button><button class="btn btn--sm btn--ghost" data-pf="eps">EPS</button><button class="btn btn--sm btn--ghost" data-pf="csv">Data CSV</button><button class="btn btn--sm btn--ghost" data-pf="xlsx">Data Excel</button>`;
    node.insertAdjacentElement('afterend', bar);
    bar.addEventListener('click', e => { const b = e.target.closest('[data-pf]'); if (!b) return; const f = b.dataset.pf; if (f === 'pub') PUB.open(node); else PUB.quick(node, f); });
  };
  PUB.exportAll = () => U.safe('Batch export', async () => {
    const sec = document.querySelector('.view:not([hidden])'); const gds = [...(sec || document).querySelectorAll('.js-plotly-plot')].filter(g => g.data && g.data.length && g.offsetParent !== null);
    if (!gds.length) return U.toast('No figures on this page', 'error');
    const fm = PUB.opts.formats.length ? PUB.opts.formats : ['tiff', 'pdf'], all = [];
    for (let i = 0; i < gds.length; i++) {
      U.busy(true, `Rendering figure ${i + 1} of ${gds.length}…`, i / gds.length);
      const nm = (PUB.PRESETS[PUB.opts.preset].file || 'Figure_{n}').replace('{n}', i + 1);
      const aspect = gds[i].clientHeight / Math.max(1, gds[i].clientWidth);
      const { files } = await PUB.render(gds[i], Object.assign({}, PUB.opts, { formats: fm.concat(fm.includes('csv') ? [] : ['csv']), name: nm, height: Math.round(Math.min(PUB.PRESETS[PUB.opts.preset].maxH || 230, PUB.opts.width * aspect) * 10) / 10, panel: '' }));
      files.forEach(f => all.push({ name: (gds[i].dataset.name || 'figure') + '/' + f.name, blob: f.blob }));
    }
    U.busy(false);
    const z = new JSZip(); all.forEach(f => z.file(f.name, f.blob));
    z.file('README.txt', `Exported from Banyan TextLab on ${new Date().toISOString()}\nPreset: ${PUB.PRESETS[PUB.opts.preset].label}; width ${PUB.opts.width} mm; ${PUB.opts.dpi} dpi; font ${PUB.opts.font} ${PUB.opts.pt} pt; style ${PUB.opts.style}; palette ${PUB.opts.colour}.\nEach folder contains one figure in the selected formats plus its underlying data (CSV).\n`);
    U.download('figures_' + (S.current || 'page') + '.zip', await z.generateAsync({ type: 'blob', compression: 'DEFLATE' }));
    U.toast(`Exported ${gds.length} figures`, 'success');
  });


  /* High-resolution word cloud: re-layout at print resolution, then encode TIFF + PNG with dpi metadata */
  PUB.exportCanvas = async (cv, name, dpi, formats = ['tiff', 'png']) => {
    const ctx = cv.getContext('2d'), samples = toSamples(ctx.getImageData(0, 0, cv.width, cv.height).data, false), files = [];
    if (formats.includes('tiff')) files.push({ name: name + '.tif', blob: new Blob([encodeTIFF(cv.width, cv.height, samples, 3, dpi, true)], { type: 'image/tiff' }) });
    if (formats.includes('png')) files.push({ name: name + '.png', blob: new Blob([typeof CompressionStream !== 'undefined' ? await encodePNG(cv.width, cv.height, samples, 3, dpi) : b64ToBytes(cv.toDataURL('image/png'))], { type: 'image/png' }) });
    return files;
  };
  PUB.wordcloud = c => U.safe('Word cloud export', () => new Promise((res, rej) => {
    if (!c || !c.list || !c.list.length) return rej(new Error('Draw the word cloud first'));
    const o = PUB.opts, dpi = Math.max(600, o.dpi), wmm = o.width || 170, W = Math.round(wmm / MM_IN * dpi), H = Math.round(W * (c.H / c.W)), k = W / c.W;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; U.busy(true, `Rendering word cloud at ${dpi} dpi (${W}×${H} px)…`);
    const pal = o.colour !== 'keep' && o.colour !== 'grey' && U.PALETTES[o.colour] ? U.PALETTES[o.colour] : (o.colour === 'grey' ? GREY : c.pal); let i = 0;
    const fam = (PUB.FONTS[o.font] || 'Arial, sans-serif');
    cv.addEventListener('wordcloudstop', async () => { try { const files = await PUB.exportCanvas(cv, 'wordcloud_' + dpi + 'dpi', dpi); U.busy(false); await PUB.deliver(files, 'wordcloud_' + dpi + 'dpi'); U.toast(`Word cloud exported at ${W}×${H} px (${dpi} dpi, ${wmm} mm wide)`, 'success'); res(); } catch (e) { rej(e); } }, { once: true });
    WordCloud(cv, { list: c.list, weightFactor: s => (11 + c.big * Math.sqrt(s / (c.mx || 1))) * k, fontFamily: fam, color: () => pal[(i++) % Math.min(pal.length, 8)], backgroundColor: '#ffffff', rotateRatio: .25, rotationSteps: 2, gridSize: Math.round(10 * k), shrinkToFit: false, drawOutOfBound: false, wait: 0 });
  }));

  /* Build a Plotly figure from a vis-network instance (for vector export of networks) */
  PUB.fromVis = (visNet, name, opt = {}) => {
    const pos = visNet.getPositions(), nodes = visNet.body.data.nodes.get(), edges = visNet.body.data.edges.get();
    const vals = nodes.map(n => +n.value || 1), vmax = Math.max(...vals), vmin = Math.min(...vals);
    const sz = v => 6 + 22 * Math.sqrt((v - vmin) / Math.max(1e-9, vmax - vmin));
    const wts = edges.map(e => +e.value || 1), wmax = Math.max(1, ...wts);
    const bins = [[], [], [], []];
    edges.forEach((e, i) => { const a = pos[e.from], b = pos[e.to]; if (!a || !b) return; const k = Math.min(3, Math.floor(4 * wts[i] / (wmax + 1e-9))); bins[k].push(a.x, b.x, null, -a.y, -b.y, null); });
    const data = bins.map((arr, k) => { const xs = [], ys = []; for (let i = 0; i < arr.length; i += 6) { xs.push(arr[i], arr[i + 1], null); ys.push(arr[i + 3], arr[i + 4], null); } return { type: 'scatter', mode: 'lines', x: xs, y: ys, hoverinfo: 'skip', showlegend: false, line: { color: 'rgba(120,120,120,' + (0.25 + 0.15 * k) + ')', width: 0.5 + k * 0.8 } }; }).filter(t => t.x.length);
    const order = nodes.map((n, i) => i).sort((a, b) => vals[b] - vals[a]); const labelled = new Set(order.slice(0, opt.labels || 60));
    const col = n => (n.color && (n.color.background || n.color)) || '#4C72B0';
    data.push({ type: 'scatter', mode: 'markers+text', x: nodes.map(n => pos[n.id] ? pos[n.id].x : 0), y: nodes.map(n => pos[n.id] ? -pos[n.id].y : 0), text: nodes.map((n, i) => labelled.has(i) ? String(n.label || n.id) : ''), textposition: 'top center', textfont: { size: 9 }, hovertext: nodes.map(n => String(n.label || n.id)), marker: { size: vals.map(sz), color: nodes.map(col), line: { color: '#FFFFFF', width: 0.6 }, opacity: 0.95 }, showlegend: false });
    const ax = { visible: false, showgrid: false, showticklabels: false, zeroline: false };
    return { data, layout: { xaxis: ax, yaxis: Object.assign({ scaleanchor: 'x' }, ax), margin: { l: 8, r: 8, t: 8, b: 8 }, width: 900, height: 700, showlegend: false }, name };
  };
})(window);
