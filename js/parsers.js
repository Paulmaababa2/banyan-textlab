/* Banyan TextLab - universal bibliographic / text parsers
   Every parser returns an array of unified records:
   {title, abstract, authors[], year, source, keywords[], indexKeywords[], citations, doi,
    docType, affiliations[], countries[], publisher, language, oa, refs, fulltext, extra{}} */
(function (global) {
  'use strict';

  const COUNTRY_ALIASES = {
    'usa': 'United States', 'u.s.a.': 'United States', 'u.s.': 'United States', 'united states of america': 'United States', 'us': 'United States',
    'uk': 'United Kingdom', 'u.k.': 'United Kingdom', 'england': 'United Kingdom', 'scotland': 'United Kingdom', 'wales': 'United Kingdom', 'northern ireland': 'United Kingdom',
    'peoples r china': 'China', "people's republic of china": 'China', 'pr china': 'China', 'p.r. china': 'China',
    'south korea': 'South Korea', 'republic of korea': 'South Korea', 'korea': 'South Korea', 'russian federation': 'Russia',
    'iran (islamic republic of)': 'Iran', 'viet nam': 'Vietnam', 'turkiye': 'Turkey', 'türkiye': 'Turkey', 'the netherlands': 'Netherlands'
  };
  const ISO2 = {"AF":"Afghanistan","AL":"Albania","DZ":"Algeria","AR":"Argentina","AM":"Armenia","AU":"Australia","AT":"Austria","AZ":"Azerbaijan","BD":"Bangladesh","BY":"Belarus","BE":"Belgium","BJ":"Benin","BT":"Bhutan","BO":"Bolivia","BA":"Bosnia and Herzegovina","BW":"Botswana","BR":"Brazil","BG":"Bulgaria","BF":"Burkina Faso","KH":"Cambodia","CM":"Cameroon","CA":"Canada","CL":"Chile","CN":"China","CO":"Colombia","CR":"Costa Rica","HR":"Croatia","CU":"Cuba","CY":"Cyprus","CZ":"Czech Republic","DK":"Denmark","EC":"Ecuador","EG":"Egypt","EE":"Estonia","ET":"Ethiopia","FI":"Finland","FR":"France","GE":"Georgia","DE":"Germany","GH":"Ghana","GR":"Greece","GT":"Guatemala","HK":"Hong Kong","HU":"Hungary","IS":"Iceland","IN":"India","ID":"Indonesia","IR":"Iran","IQ":"Iraq","IE":"Ireland","IL":"Israel","IT":"Italy","JM":"Jamaica","JP":"Japan","JO":"Jordan","KZ":"Kazakhstan","KE":"Kenya","KW":"Kuwait","LV":"Latvia","LB":"Lebanon","LT":"Lithuania","LU":"Luxembourg","MO":"Macao","MY":"Malaysia","MW":"Malawi","MT":"Malta","MX":"Mexico","MA":"Morocco","MZ":"Mozambique","MM":"Myanmar","NP":"Nepal","NL":"Netherlands","NZ":"New Zealand","NG":"Nigeria","NO":"Norway","OM":"Oman","PK":"Pakistan","PS":"Palestine","PA":"Panama","PE":"Peru","PH":"Philippines","PL":"Poland","PT":"Portugal","PR":"Puerto Rico","QA":"Qatar","RO":"Romania","RU":"Russia","RW":"Rwanda","SA":"Saudi Arabia","SN":"Senegal","RS":"Serbia","SG":"Singapore","SK":"Slovakia","SI":"Slovenia","ZA":"South Africa","KR":"South Korea","ES":"Spain","LK":"Sri Lanka","SD":"Sudan","SE":"Sweden","CH":"Switzerland","SY":"Syria","TW":"Taiwan","TZ":"Tanzania","TH":"Thailand","TN":"Tunisia","TR":"Turkey","UG":"Uganda","UA":"Ukraine","AE":"United Arab Emirates","GB":"United Kingdom","US":"United States","UY":"Uruguay","UZ":"Uzbekistan","VE":"Venezuela","VN":"Vietnam","YE":"Yemen","ZM":"Zambia","ZW":"Zimbabwe","AX":"Åland Islands","AS":"American Samoa","AD":"Andorra","AO":"Angola","AI":"Anguilla","AG":"Antigua and Barbuda","AW":"Aruba","BS":"Bahamas","BH":"Bahrain","BB":"Barbados","BZ":"Belize","BM":"Bermuda","BQ":"Bonaire","BN":"Brunei Darussalam","BI":"Burundi","CV":"Cabo Verde","KY":"Cayman Islands","CF":"Central African Republic","TD":"Chad","CX":"Christmas Island","CC":"Cocos Islands","KM":"Comoros","CG":"Congo","CD":"Democratic Republic of the Congo","CK":"Cook Islands","CI":"Côte d'Ivoire","CW":"Curaçao","DJ":"Djibouti","DM":"Dominica","DO":"Dominican Republic","SV":"El Salvador","GQ":"Equatorial Guinea","ER":"Eritrea","SZ":"Eswatini","FK":"Falkland Islands","FO":"Faroe Islands","FJ":"Fiji","GF":"French Guiana","PF":"French Polynesia","GA":"Gabon","GM":"Gambia","GI":"Gibraltar","GL":"Greenland","GD":"Grenada","GP":"Guadeloupe","GU":"Guam","GG":"Guernsey","GN":"Guinea","GW":"Guinea-Bissau","GY":"Guyana","HT":"Haiti","VA":"Holy See","HN":"Honduras","IM":"Isle of Man","JE":"Jersey","KI":"Kiribati","KP":"North Korea","KG":"Kyrgyzstan","LA":"Lao People's Democratic Republic","LS":"Lesotho","LR":"Liberia","LY":"Libya","LI":"Liechtenstein","MG":"Madagascar","MV":"Maldives","ML":"Mali","MH":"Marshall Islands","MQ":"Martinique","MR":"Mauritania","MU":"Mauritius","YT":"Mayotte","FM":"Micronesia","MD":"Moldova","MC":"Monaco","MN":"Mongolia","ME":"Montenegro","MS":"Montserrat","NA":"Namibia","NR":"Nauru","NC":"New Caledonia","NI":"Nicaragua","NE":"Niger","NU":"Niue","NF":"Norfolk Island","MK":"North Macedonia","MP":"Northern Mariana Islands","PW":"Palau","PG":"Papua New Guinea","PY":"Paraguay","PN":"Pitcairn","RE":"Réunion","BL":"Saint Barthélemy","SH":"Saint Helena","KN":"Saint Kitts and Nevis","LC":"Saint Lucia","MF":"Saint Martin","PM":"Saint Pierre and Miquelon","VC":"Saint Vincent and the Grenadines","WS":"Samoa","SM":"San Marino","ST":"Sao Tome and Principe","SC":"Seychelles","SL":"Sierra Leone","SX":"Sint Maarten","SB":"Solomon Islands","SO":"Somalia","GS":"South Georgia and the South Sandwich Islands","SS":"South Sudan","SR":"Suriname","SJ":"Svalbard and Jan Mayen","TJ":"Tajikistan","TL":"Timor-Leste","TG":"Togo","TK":"Tokelau","TO":"Tonga","TT":"Trinidad and Tobago","TM":"Turkmenistan","TC":"Turks and Caicos Islands","TV":"Tuvalu","VU":"Vanuatu","VG":"British Virgin Islands","VI":"United States Virgin Islands","WF":"Wallis and Futuna","EH":"Western Sahara","XK":"Kosovo"}; // ISO 3166-1 alpha-2 to short English name (UN M49 list)
  const US_STATES = /\b(AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|DC)\s*\d{5}/;
  const COUNTRY_NAMES = new Set(Object.values(ISO2).map(s => s.toLowerCase()));

  function normCountry(seg) {
    if (!seg) return null;
    let s = seg.replace(/[.;]+$/, '').replace(/\d+/g, '').trim();
    if (US_STATES.test(seg) || /\busa\b/i.test(seg)) return 'United States';
    const l = s.toLowerCase();
    if (COUNTRY_ALIASES[l]) return COUNTRY_ALIASES[l];
    if (COUNTRY_NAMES.has(l)) return Object.values(ISO2).find(c => c.toLowerCase() === l);
    return null;
  }
  function countriesFromAff(affs) {
    const out = new Set();
    affs.forEach(a => {
      const parts = String(a).split(',');
      const c = normCountry(parts[parts.length - 1]);
      if (c) out.add(c);
    });
    return [...out];
  }

  const splitList = (s, re) => (s == null ? [] : String(s).split(re || /;\s*/).map(x => x.trim()).filter(Boolean));
  const toInt = v => { const n = parseInt(String(v == null ? '' : v).replace(/[^\d-]/g, ''), 10); return isNaN(n) ? null : n; };
  const yearOf = v => { const m = String(v == null ? '' : v).match(/(1[5-9]\d\d|20\d\d)/); return m ? +m[1] : null; };
  const cleanDoi = d => d ? String(d).replace(/^https?:\/\/(dx\.)?doi\.org\//i, '').replace(/^doi:\s*/i, '').trim().toLowerCase() : '';

  function blank() {
    return { title: '', abstract: '', authors: [], year: null, source: '', keywords: [], indexKeywords: [], citations: 0, doi: '', docType: '', affiliations: [], countries: [], publisher: '', language: '', oa: '', refs: [], fulltext: '', extra: {} };
  }
  function finalize(r) {
    const strs = a => (Array.isArray(a) ? a : a == null ? [] : [a]).filter(x => x != null && x !== '').map(x => typeof x === 'string' ? x : String(x.name || x.value || x.text || x));
    r.keywords = strs(r.keywords); r.indexKeywords = strs(r.indexKeywords); r.authors = strs(r.authors); r.affiliations = strs(r.affiliations); r.countries = strs(r.countries); r.refs = strs(r.refs);
    r.title = String(r.title || '').replace(/\s+/g, ' ').trim();
    r.abstract = String(r.abstract || '').replace(/\s+/g, ' ').trim();
    if (/^\[no abstract available\]$/i.test(r.abstract)) r.abstract = '';
    r.source = String(r.source || '').replace(/\s+/g, ' ').trim();
    r.citations = toInt(r.citations) || 0;
    r.doi = cleanDoi(r.doi);
    r.keywords = [...new Set(r.keywords.map(k => k.replace(/\s+/g, ' ').trim()).filter(Boolean))];
    r.indexKeywords = [...new Set(r.indexKeywords.map(k => k.replace(/\s+/g, ' ').trim()).filter(Boolean))];
    r.authors = r.authors.map(a => a.replace(/\s+/g, ' ').trim()).filter(Boolean);
    if (!r.countries.length && r.affiliations.length) r.countries = countriesFromAff(r.affiliations);
    r.docType = String(r.docType || '').trim();
    return r;
  }

  /* ---------------- tabular (CSV / TSV / XLSX) with fuzzy header mapping --------------- */
  const FIELD_MAP = [
    ['refs', ['references', 'cited references', 'cr', 'cited refs']],
    ['title', ['title', 'ti', 'article title', 'document title', 'paper title', 'name', 'display_name']],
    ['abstract', ['abstract', 'ab', 'description', 'summary', 'text', 'content', 'body', 'abstract note']],
    ['authors', ['authors', 'author', 'au', 'author full names', 'author names', 'creators', 'author/editor', 'af', 'authorships.author.display_name', 'authors (raw affiliation)']],
    ['year', ['year', 'py', 'publication year', 'pubyear', 'publication_year', 'date', 'publication date', 'pubdate', 'date published', 'published', 'pd']],
    ['source', ['source title', 'so', 'source', 'journal', 'journal title', 'source/journal', 'publication title', 'journal name', 'venue', 'publication', 'primary_location.source.display_name', 'container-title']],
    ['keywords', ['author keywords', 'de', 'keywords', 'keyword', 'tags', 'subject', 'subjects', 'manual tags', 'mesh terms', 'kw', 'keywords.display_name']],
    ['indexKeywords', ['index keywords', 'id', 'keywords plus', 'mesh', 'automatic tags', 'fields of study', 'concepts', 'topics', 'fields of research (anzsrc 2020)', 'concepts.display_name']],
    ['citations', ['cited by', 'tc', 'times cited', 'citations', 'citation count', 'cited_by_count', 'times cited, all databases', 'z9', 'citing works count', 'scholarly citation count', 'times cited, wos core']],
    ['doi', ['doi', 'di', 'digital object identifier']],
    ['docType', ['document type', 'dt', 'type', 'publication type', 'item type', 'pt', 'type_crossref']],
    ['affiliations', ['affiliations', 'c1', 'addresses', 'authors with affiliations', 'research organizations - standardized', 'institution', 'authorships.institutions.display_name']],
    ['countries', ['country of standardized research organization', 'countries', 'country', 'authorships.countries']],
    ['publisher', ['publisher', 'pu']],
    ['language', ['language of original document', 'la', 'language']],
    ['oa', ['open access', 'oa', 'is_oa', 'open access status', 'oa status']],
    ['fulltext', ['full text', 'fulltext', 'full_text']]
  ];
  function mapHeaders(headers) {
    const map = {};
    const low = headers.map(h => String(h || '').replace(/^\uFEFF/, '').trim().toLowerCase());
    FIELD_MAP.forEach(([field, names]) => {
      for (const n of names) {
        const i = low.indexOf(n);
        if (i >= 0 && !Object.values(map).includes(i)) { map[field] = i; return; }
      }
    });
    if (map.title == null) { // fuzzy contains
      const i = low.findIndex(h => h.includes('title') && !h.includes('source') && !h.includes('journal'));
      if (i >= 0) map.title = i;
    }
    if (map.abstract == null) { const i = low.findIndex(h => h.includes('abstract')); if (i >= 0) map.abstract = i; }
    return map;
  }
  function fromRows(rows, fmtHint) {
    if (!rows.length) return [];
    // Dimensions exports start with an "About the data" line - locate the real header row
    let h = 0;
    for (let i = 0; i < Math.min(5, rows.length); i++) {
      const low = rows[i].map(x => String(x || '').toLowerCase());
      if (low.some(x => x === 'title' || x === 'ti' || x === 'article title' || x === 'document title' || x === 'abstract' || x === 'text')) { h = i; break; }
    }
    const headers = rows[h];
    const map = mapHeaders(headers);
    const isWos = headers.map(x => String(x).trim()).includes('PT') && headers.map(x => String(x).trim()).includes('TI');
    const out = [];
    const extraIdx = headers.map((x, i) => i).filter(i => !Object.values(map).includes(i));
    for (let i = h + 1; i < rows.length; i++) {
      const row = rows[i];
      if (!row || row.every(c => c === '' || c == null)) continue;
      const r = blank();
      const g = f => (map[f] != null ? row[map[f]] : '');
      r.title = String(g('title') || '');
      r.abstract = String(g('abstract') || '');
      const au = String(g('authors') || '');
      r.authors = au.includes(';') ? splitList(au) : (/^[^,\s]+,\s*[^,\s]+$/.test(au.trim()) ? [au.trim()] : (au.includes(',') && !/,\s*[A-Z]\.?(\s|$)/.test(au) ? splitList(au, /,\s*/) : splitList(au)));
      r.year = yearOf(g('year'));
      r.source = String(g('source') || '');
      r.keywords = splitList(g('keywords'), /[;|]\s*/);
      r.indexKeywords = splitList(g('indexKeywords'), /[;|]\s*/);
      r.citations = g('citations');
      r.doi = String(g('doi') || '');
      r.docType = String(g('docType') || '');
      if (isWos && r.docType.length <= 2) r.docType = { J: 'Article', B: 'Book', S: 'Series', P: 'Patent', C: 'Conference' }[r.docType] || r.docType;
      const aff = String(g('affiliations') || '');
      r.affiliations = isWos ? splitList(aff.replace(/\[[^\]]*\]/g, '')) : splitList(aff);
      r.countries = splitList(g('countries'), /[;|,]\s*/).map(c => ISO2[c.toUpperCase()] || normCountry(c) || c);
      r.publisher = String(g('publisher') || '');
      r.language = String(g('language') || '');
      r.refs = splitList(g('refs'), /;;\s*|\s*;\s*/).filter(x => x.length > 4);
      r.oa = String(g('oa') || '');
      r.fulltext = String(g('fulltext') || '');
      extraIdx.forEach(k => { if (row[k] !== '' && row[k] != null && headers[k]) r.extra[String(headers[k]).trim()] = row[k]; });
      if (r.extra['OpenAlex ID']) { r.extra.oaid = String(r.extra['OpenAlex ID']).replace('https://openalex.org/', ''); delete r.extra['OpenAlex ID']; }
      if (r.title || r.abstract || r.fulltext) out.push(finalize(r));
    }
    return out;
  }

  /* --------------- tagged formats: WoS plain text, MEDLINE/PubMed, RIS ---------------- */
  function parseTagged(text, kind) {
    const lines = text.replace(/\r/g, '').split('\n');
    const recs = []; let cur = null, tag = null;
    const tagRe = kind === 'ris' ? /^([A-Z][A-Z0-9])  - ?(.*)$/ : kind === 'medline' ? /^([A-Z]{2,4})\s*- (.*)$/ : /^([A-Z][A-Z0-9]) (.*)$/;
    const endRe = kind === 'ris' ? /^ER  -/ : kind === 'wos' ? /^ER\s*$/ : null;
    const push = () => { if (cur && Object.keys(cur).length) recs.push(cur); cur = null; };
    for (const line of lines) {
      if (endRe && endRe.test(line)) { push(); tag = null; continue; }
      if (kind === 'medline' && /^PMID- /.test(line)) { push(); }
      if (kind === 'wos' && /^(FN|VR|EF)\b/.test(line)) continue;
      const m = line.match(tagRe);
      if (m) { cur = cur || {}; tag = m[1]; (cur[tag] = cur[tag] || []).push(m[2].trim()); }
      else if (/^\s+\S/.test(line) && cur && tag) {
        const v = line.trim();
        if (kind === 'wos' && ['AU', 'AF', 'C1', 'CR'].includes(tag)) cur[tag].push(v);
        else cur[tag][cur[tag].length - 1] += ' ' + v;
      }
    }
    push();
    return recs.map(t => {
      const r = blank(); const f = k => (t[k] || []);
      const j = k => f(k).join(' ');
      if (kind === 'wos') {
        r.title = j('TI'); r.abstract = j('AB'); r.authors = f('AU'); r.year = yearOf(j('PY') || j('EA'));
        r.source = j('SO'); r.keywords = splitList(j('DE')); r.indexKeywords = splitList(j('ID'));
        r.citations = j('TC') || j('Z9'); r.doi = j('DI'); r.docType = j('DT'); r.publisher = j('PU'); r.language = j('LA');
        r.affiliations = f('C1').map(s => s.replace(/^\[[^\]]*\]\s*/, '')); r.refs = f('CR'); r.oa = j('OA');
      } else if (kind === 'medline') {
        r.title = j('TI'); r.abstract = j('AB'); r.authors = f('AU').length ? f('AU') : f('FAU'); r.year = yearOf(j('DP'));
        r.source = j('JT') || j('TA'); r.keywords = f('OT'); r.indexKeywords = f('MH').map(s => s.replace(/\/.*$/, '').replace(/\*/g, ''));
        const aid = f('AID').find(s => /\[doi\]/.test(s)) || f('LID').find(s => /\[doi\]/.test(s)) || '';
        r.doi = aid.replace(/\s*\[doi\]/, ''); r.docType = f('PT')[0] || ''; r.affiliations = f('AD'); r.language = j('LA');
        r.extra.PMID = j('PMID');
      } else {
        r.title = j('TI') || j('T1'); r.abstract = j('AB') || j('N2'); r.authors = [...f('AU'), ...f('A1')]; r.year = yearOf(j('PY') || j('Y1') || j('DA'));
        r.source = j('T2') || j('JO') || j('JF') || j('JA') || j('BT'); r.keywords = f('KW').flatMap(k => splitList(k));
        r.doi = j('DO'); r.docType = { JOUR: 'Article', CONF: 'Conference paper', CPAPER: 'Conference paper', BOOK: 'Book', CHAP: 'Book chapter', THES: 'Thesis', RPRT: 'Report', ELEC: 'Web page', GEN: 'Generic', MGZN: 'Magazine article', NEWS: 'News article', DATA: 'Dataset' }[j('TY')] || j('TY'); r.publisher = j('PB'); r.affiliations = f('AD'); r.language = j('LA');
        const tc = (j('N1').match(/Cited By[^:]*:\s*(\d+)/i) || [])[1]; if (tc) r.citations = tc;
      }
      return finalize(r);
    }).filter(r => r.title || r.abstract);
  }

  /* ------------------------------------ BibTeX ------------------------------------------ */
  function parseBibtex(text) {
    const out = []; let i = 0;
    while ((i = text.indexOf('@', i)) >= 0) {
      const m = text.slice(i).match(/^@(\w+)\s*[{(]/);
      if (!m) { i++; continue; }
      const type = m[1].toLowerCase(); let j = i + m[0].length, depth = 1;
      const start = j;
      while (j < text.length && depth > 0) { const c = text[j]; if (c === '{' || c === '(') depth++; else if (c === '}' || c === ')') depth--; j++; }
      const body = text.slice(start, j - 1); i = j;
      if (['comment', 'preamble', 'string'].includes(type)) continue;
      const fields = {}; let k = body.indexOf(',') + 1;
      while (k < body.length) {
        const fm = body.slice(k).match(/^\s*([\w-]+)\s*=\s*/);
        if (!fm) break; k += fm[0].length; const name = fm[1].toLowerCase(); let val = '';
        if (body[k] === '{') { let d = 1, s = ++k; while (k < body.length && d > 0) { if (body[k] === '{') d++; else if (body[k] === '}') d--; k++; } val = body.slice(s, k - 1); }
        else if (body[k] === '"') { let s = ++k; while (k < body.length && !(body[k] === '"' && body[k - 1] !== '\\')) k++; val = body.slice(s, k); k++; }
        else { const vm = body.slice(k).match(/^[^,]*/); val = vm[0]; k += val.length; }
        fields[name] = val.replace(/[{}]/g, '').replace(/\\&/g, '&').replace(/\s+/g, ' ').trim();
        const cm = body.slice(k).match(/^\s*,/); if (cm) k += cm[0].length;
      }
      const r = blank();
      r.title = fields.title || ''; r.abstract = fields.abstract || ''; r.authors = splitList(fields.author, /\s+and\s+/i);
      r.year = yearOf(fields.year || fields.date); r.source = fields.journal || fields.booktitle || fields.journaltitle || fields.publisher || '';
      r.keywords = splitList(fields.keywords || fields.author_keywords, /[;,]\s*/); r.indexKeywords = splitList(fields.keywords_plus || fields.mesh, /[;,]\s*/);
      r.doi = fields.doi || ''; r.docType = type; r.publisher = fields.publisher || ''; r.language = fields.language || '';
      r.affiliations = splitList(fields.affiliation || fields.affiliations); r.citations = fields['times-cited'] || (String(fields.note || '').match(/Cited by:\s*(\d+)/i) || [])[1] || 0;
      out.push(finalize(r));
    }
    return out.filter(r => r.title || r.abstract);
  }

  /* ------------------------------------ OpenAlex ---------------------------------------- */
  function invertedToText(inv) {
    if (!inv) return '';
    const arr = [];
    for (const [w, pos] of Object.entries(inv)) pos.forEach(p => { arr[p] = w; });
    return arr.filter(Boolean).join(' ');
  }
  function fromOpenAlex(list) {
    return list.map(w => {
      const r = blank();
      r.title = w.title || w.display_name || '';
      r.abstract = invertedToText(w.abstract_inverted_index);
      r.authors = (w.authorships || []).map(a => a.author && a.author.display_name).filter(Boolean);
      r.year = w.publication_year || yearOf(w.publication_date);
      const src = w.primary_location && w.primary_location.source;
      r.source = (src && src.display_name) || '';
      r.publisher = (src && src.host_organization_name) || '';
      r.keywords = (w.keywords || []).map(k => k.display_name || k.keyword).filter(Boolean);
      r.indexKeywords = (w.concepts || []).filter(c => c.level >= 1).slice(0, 8).map(c => c.display_name);
      if (!r.indexKeywords.length && w.topics) r.indexKeywords = w.topics.map(t => t.display_name);
      r.citations = w.cited_by_count || 0; r.doi = w.doi || ''; r.docType = w.type || '';
      r.affiliations = [...new Set((w.authorships || []).flatMap(a => (a.institutions || []).map(i => i.display_name)))];
      r.countries = [...new Set((w.authorships || []).flatMap(a => a.countries || (a.institutions || []).map(i => i.country_code)).filter(Boolean))].map(c => ISO2[c] || c);
      r.oa = w.open_access ? (w.open_access.is_oa ? 'Open' : 'Closed') : (w.primary_location && w.primary_location.is_oa ? 'Open' : '');
      r.language = w.language || '';
      r.refs = (w.referenced_works || []).map(x => String(x).replace('https://openalex.org/', ''));
      if (w.id) r.extra.oaid = String(w.id).replace('https://openalex.org/', '');
      if (w.open_access) { r.extra.oaStatus = w.open_access.oa_status || ''; r.extra.oaUrl = w.open_access.oa_url || ''; }
      if (Array.isArray(w.locations)) r.extra.hosts = w.locations.map(l => ({ url: l.landing_page_url || l.pdf_url || '', type: (l.source && l.source.type) || '', oa: !!l.is_oa })).filter(h => h.url);
      if (w.fwci != null) r.extra.fwci = w.fwci;
      if (w.citation_normalized_percentile) { r.extra.cnp = w.citation_normalized_percentile.value; r.extra.top10 = !!w.citation_normalized_percentile.is_in_top_10_percent; r.extra.top1 = !!w.citation_normalized_percentile.is_in_top_1_percent; }
      if (Array.isArray(w.counts_by_year)) r.extra.cby = w.counts_by_year.map(c => [c.year, c.cited_by_count]);
      if (w.is_retracted) r.extra.retracted = true;
      if (Array.isArray(w.sustainable_development_goals)) r.extra.sdg = w.sustainable_development_goals.map(g => g.display_name).filter(Boolean);
      return finalize(r);
    });
  }
  function fromJson(obj) {
    let list = Array.isArray(obj) ? obj : (obj.results || obj.items || obj.records || obj.data || (obj.message && obj.message.items) || []);
    if (!list.length) return [];
    if (list[0].abstract_inverted_index !== undefined || list[0].authorships) return fromOpenAlex(list);
    if (list[0]['container-title'] !== undefined || list[0].DOI) return fromCrossref(list);
    // Banyan TextLab's own unified schema (JSON export): restore records directly, keeping references and extras
    if (Array.isArray(list[0].authors) && Array.isArray(list[0].keywords) && 'indexKeywords' in list[0]) return list.map(o => { const r = Object.assign(blank(), o); r.extra = o.extra && typeof o.extra === 'object' ? o.extra : {}; delete r.id; return finalize(r); });
    const headers = [...new Set(list.slice(0, 50).flatMap(o => Object.keys(o)))];
    const rows = [headers, ...list.map(o => headers.map(h => Array.isArray(o[h]) ? o[h].map(x => typeof x === 'object' ? (x.name || x.display_name || JSON.stringify(x)) : x).join('; ') : (o[h] && typeof o[h] === 'object' ? JSON.stringify(o[h]) : o[h])))];
    return fromRows(rows);
  }
  function fromCrossref(items) {
    return items.map(it => {
      const r = blank();
      r.title = (it.title || [])[0] || ''; r.abstract = String(it.abstract || '').replace(/<[^>]+>/g, ' ');
      r.authors = (it.author || []).map(a => [a.given, a.family].filter(Boolean).join(' ') || a.name).filter(Boolean);
      const dp = (it.issued || it.published || it['published-print'] || it.created || {})['date-parts'];
      r.year = dp && dp[0] ? dp[0][0] : null; r.source = (it['container-title'] || [])[0] || '';
      r.keywords = it.subject || []; r.citations = it['is-referenced-by-count'] || 0; r.doi = it.DOI || '';
      r.docType = it.type || ''; r.publisher = it.publisher || ''; r.language = it.language || '';
      r.affiliations = [...new Set((it.author || []).flatMap(a => (a.affiliation || []).map(x => x.name)))];
      r.refs = (it.reference || []).map(x => x.DOI ? 'DOI ' + String(x.DOI).toLowerCase() : (x.unstructured || [x.author, x.year, x['journal-title'] || x['volume-title']].filter(Boolean).join(', '))).filter(Boolean);
      return finalize(r);
    });
  }
  function fromEuropePmc(list) {
    return list.map(it => {
      const r = blank();
      r.title = (it.title || '').replace(/<[^>]+>/g, ''); r.abstract = (it.abstractText || '').replace(/<[^>]+>/g, ' ');
      r.authors = splitList(it.authorString, /,\s*/).map(s => s.replace(/\.$/, '')); r.year = +it.pubYear || null;
      r.source = (it.journalInfo && it.journalInfo.journal && it.journalInfo.journal.title) || it.journalTitle || it.bookOrReportDetails && it.bookOrReportDetails.publisher || '';
      r.keywords = (it.keywordList && it.keywordList.keyword) || [];
      r.indexKeywords = ((it.meshHeadingList && it.meshHeadingList.meshHeading) || []).map(m => m.descriptorName);
      r.citations = it.citedByCount || 0; r.doi = it.doi || ''; r.docType = ((it.pubTypeList && it.pubTypeList.pubType) || [])[0] || '';
      r.affiliations = it.affiliation ? [it.affiliation] : []; r.oa = it.isOpenAccess === 'Y' ? 'Open' : 'Closed'; r.language = it.language || '';
      r.extra.PMID = it.pmid || '';
      return finalize(r);
    });
  }

  /* ---------------------------------- plain text ---------------------------------------- */
  function fromPlainText(text, name) {
    const t = text.replace(/\r/g, '');
    let chunks = t.split(/\n\s*\n+/).map(s => s.trim()).filter(s => s.length > 20);
    if (chunks.length < 3) chunks = t.split('\n').map(s => s.trim()).filter(s => s.length > 20);
    if (chunks.length < 2) chunks = [t.trim()];
    // keep only chunks that read as natural-language text (at least three words, mostly printable)
    const textual = c => (c.match(/\p{L}{2,}/gu) || []).length >= 3 && (c.match(/[\p{L}\p{N}\s\p{P}\p{S}]/gu) || []).length / c.length > 0.9;
    chunks = chunks.filter(textual);
    return chunks.map((c, i) => { const r = blank(); r.title = (name || 'Text') + ' #' + (i + 1); r.abstract = c; r.docType = 'Text'; return finalize(r); });
  }

  /* -------------------------------- format detection ------------------------------------ */
  function detect(text, name) {
    const n = (name || '').toLowerCase(); const head = text.slice(0, 4000).replace(/^\uFEFF/, '');
    if (/\.(bib|bibtex)$/.test(n) || /^\s*@\w+\s*\{/m.test(head) && /\b(title|author)\s*=/i.test(head)) return 'bibtex';
    if (/\.(nbib|medline)$/.test(n) || /^PMID- \d+/m.test(head)) return 'medline';
    if (/\.ris$/.test(n) || /^TY  - /m.test(head)) return 'ris';
    if (/^(FN |VR |PT [A-Z])/m.test(head) && /^TI /m.test(head)) return 'wos';
    if (/\.json$/.test(n) || /^\s*[\[{]/.test(head)) return 'json';
    const first = head.split('\n')[0] || '';
    if ((first.match(/\t/g) || []).length >= 2) return 'tsv';
    if (/\.(csv)$/.test(n) || (first.match(/,/g) || []).length >= 2 || (first.match(/;/g) || []).length >= 2) return 'csv';
    return 'text';
  }
  // a delimited file whose first row looks like a header of field names is treated as tabular, never as prose
  function looksTabular(rows) { const h = rows[0] || []; return h.length >= 3 && h.filter(x => String(x).trim().length && String(x).length < 60).length >= 3; }
  /* decode file bytes: UTF-8 when valid, otherwise Windows-1252 (Excel "CSV" on Windows); flags binary files */
  function decode(buf) {
    const u = new Uint8Array(buf), n = Math.min(u.length, 65536); let ctrl = 0;
    for (let i = 0; i < n; i++) { const c = u[i]; if (c === 0 || (c < 32 && c !== 9 && c !== 10 && c !== 13 && c !== 12)) ctrl++; }
    const binary = n > 0 && ctrl / n > 0.01 && !(u[0] === 0xFF && u[1] === 0xFE) && !(u[0] === 0xFE && u[1] === 0xFF);
    if (u[0] === 0xFF && u[1] === 0xFE) return { text: new TextDecoder('utf-16le').decode(u), encoding: 'UTF-16LE', binary: false };
    if (u[0] === 0xFE && u[1] === 0xFF) return { text: new TextDecoder('utf-16be').decode(u), encoding: 'UTF-16BE', binary: false };
    try { return { text: new TextDecoder('utf-8', { fatal: true }).decode(u), encoding: 'UTF-8', binary }; }
    catch (e) { return { text: new TextDecoder('windows-1252').decode(u), encoding: 'Windows-1252', binary }; }
  }
  function parseText(text, name) {
    const fmt = detect(text, name);
    let recs = [];
    switch (fmt) {
      case 'bibtex': recs = parseBibtex(text); break;
      case 'medline': recs = parseTagged(text, 'medline'); break;
      case 'ris': recs = parseTagged(text, 'ris'); break;
      case 'wos': recs = parseTagged(text, 'wos'); break;
      case 'json': try { recs = fromJson(JSON.parse(text)); } catch (e) { recs = fromPlainText(text, name); } break;
      case 'tsv': case 'csv': {
        const res = Papa.parse(text.replace(/^\uFEFF/, ''), { delimiter: fmt === 'tsv' ? '\t' : '', skipEmptyLines: true, quoteChar: fmt === 'tsv' ? '\u0000' : '"' });
        recs = res.data.length > 1 ? fromRows(res.data, fmt) : [];
        if (!recs.length && res.data.length > 1 && !looksTabular(res.data)) recs = fromPlainText(text, name);
        break;
      }
      default: recs = fromPlainText(text, name);
    }
    const label = { bibtex: 'BibTeX', medline: 'PubMed / MEDLINE', ris: 'RIS (Zotero, Mendeley, EndNote, Scopus, IEEE)', wos: 'Web of Science plain text', json: 'JSON / OpenAlex / Crossref', tsv: 'Tab-delimited (WoS / Lens / generic)', csv: 'CSV (Scopus / Lens / Dimensions / generic)', text: 'Plain text corpus' }[fmt];
    return { records: recs, format: label };
  }
  function parseWorkbook(buf, name) {
    const wb = XLSX.read(buf, { type: 'array' });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false });
    return { records: fromRows(rows), format: 'Excel workbook (' + wb.SheetNames[0] + ')' };
  }

  /* ---------------------------------- live fetchers ------------------------------------- */
  const oaKey = () => { try { return (localStorage.getItem('bt_oa_key') || '').trim(); } catch (e) { return ''; } };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const CANCEL = 'Retrieval cancelled';
  // A network-level failure (TypeError "Failed to fetch") means the request never reached the server.
  const netMsg = label => label + ' could not be reached. The connection may be offline, or a firewall, proxy or browser extension (for example an ad or privacy blocker) is blocking ' + label + '. Try another source, another network, or upload an exported file.';

  /* Translate database-specific search syntax (Scopus, Web of Science, PubMed tags) into plain
     search terms that every open API accepts. Boolean operators and quoted phrases are kept. */
  function cleanQuery(q) {
    const orig = String(q || '').trim(); let s = orig;
    s = s.replace(/\b(AND\s+)?(PUBYEAR|PUB_YEAR)\s*(>|<|=|>=|<=|AFT|BEF|IS)\s*\d{4}/gi, ' ');
    s = s.replace(/\b(AND\s+)?(LIMIT-TO|EXCLUDE)\s*\((?:[^()]|\([^()]*\))*\)/gi, ' ');
    s = s.replace(/\b(TITLE-ABS-KEY|TITLE-ABS|TITLE|ABS|KEY|AUTHKEY|INDEXTERMS|ALL|SRCTITLE|AUTH|AUTHOR-NAME|AFFIL|DOCTYPE|LANGUAGE|SUBJAREA)\s*\(/gi, '(');
    s = s.replace(/\b(TS|TI|AB|AK|KP|SO|AU|PY|WC|SU|ALL)\s*=\s*/g, '');
    s = s.replace(/\[(tiab|ti|ab|mh|mesh|tw|all|au|majr|pt)\]/gi, '');
    s = s.replace(/\(\s*\)/g, ' ').replace(/\s+(AND|OR|NOT)\s*$/i, '').replace(/^\s*(AND|OR|NOT)\s+/i, '').replace(/\s{2,}/g, ' ').trim();
    if (!s) s = orig;
    return { q: s, changed: s !== orig };
  }

  async function oaGet(url) {
    const key = oaKey(); const u = url + (key ? '&api_key=' + encodeURIComponent(key) : '');
    for (let t = 0; t < 4; t++) {
      let res;
      try { res = await fetch(u); } catch (e) { if (t < 2) { await sleep(1200 * (t + 1)); continue; } throw new Error(netMsg('OpenAlex')); }
      if (res.ok) return res.json();
      let body = {}; try { body = await res.json(); } catch (e) { }
      if ((res.status === 429 && body.reason !== 'daily_budget' || res.status >= 500) && t < 3) { await sleep(1200 * (t + 1)); continue; }
      if (res.status === 429 || res.status === 402) throw new Error('OpenAlex has no usage budget left' + (key ? ' for this API key' : ' for this network today (no API key entered)') + '. ' + (body.message ? body.message.replace(/Need more\?.*$/, '').trim() + ' ' : '') + 'A free OpenAlex API key gives you your own daily budget.');
      if (res.status === 403 || res.status === 401) throw new Error('OpenAlex refused the request (' + (body.error || body.code || res.status) + '). If you entered an API key, check it and confirm that its e-mail address has been verified.');
      if (res.status === 400) throw new Error('OpenAlex could not understand the search query' + (body.message ? ' (' + String(body.message).slice(0, 140) + ')' : '') + '. Simplify the query, for example by removing special characters.');
      throw new Error('OpenAlex responded with error ' + res.status + (body.message ? ': ' + body.message : ''));
    }
    throw new Error(netMsg('OpenAlex'));
  }
  // Polite fetch for public APIs: retries on HTTP 429/5xx and network failure, honouring Retry-After (max 3 retries).
  async function politeFetch(url, label) {
    let last = null;
    for (let a = 0; a < 4; a++) {
      let res;
      try { res = await fetch(url); } catch (e) { last = new Error(netMsg(label)); await sleep(1500 * (a + 1)); continue; }
      if (res.ok) return res;
      if (res.status === 400) throw new Error(label + ' could not understand the search query (HTTP 400). Simplify the query, for example by removing special characters.');
      if (res.status !== 429 && res.status < 500) throw new Error(label + ' responded with error ' + res.status);
      last = new Error(res.status === 429 ? label + ' is limiting the request rate (HTTP 429). Wait a minute and try again, or request fewer records.' : label + ' is temporarily unavailable (HTTP ' + res.status + '). Try again shortly or use another source.');
      const ra = +res.headers.get('Retry-After'); await sleep(Math.min(20000, ra > 0 ? ra * 1000 : 2000 * Math.pow(2, a)));
    }
    throw last;
  }
  // Shared paging loop: keeps records already received if a later page fails or the user cancels.
  async function pageLoop(label, max, step, onProgress, notes) {
    const all = [];
    try { await step(all); }
    catch (e) {
      if (!all.length) throw e;
      notes.push(e.message === CANCEL ? `Stopped by the user after ${all.length} records.` : `${label} stopped after ${all.length} records: ${e.message}`);
    }
    return all.slice(0, max);
  }
  async function fetchOpenAlex(query, opts, onProgress) {
    const key = oaKey(); const max = Math.min(opts.max || 500, 10000); const notes = opts.notes || [];
    const filt = ['has_abstract:true']; if (opts.from || opts.to) filt.push('publication_year:' + (opts.from || 1900) + '-' + (opts.to || new Date().getFullYear()));
    const base = 'https://api.openalex.org/works?search=' + encodeURIComponent(query) + '&filter=' + filt.join(',') + '&per_page=100&mailto=banyan-textlab@example.org';
    const all = await pageLoop('OpenAlex', max, async all => {
      if (key) { // cursor paging needs a key (OpenAlex docs, Dec 2026)
        let cursor = '*';
        while (all.length < max && cursor) { const js = await oaGet(base + '&cursor=' + encodeURIComponent(cursor)); all.push(...js.results); cursor = js.meta.next_cursor; onProgress && onProgress(all.length, Math.min(max, js.meta.count)); if (!js.results.length) break; }
      } else { // keyless: basic page paging (limited daily budget per network)
        for (let page = 1; all.length < max && page <= 100; page++) { const js = await oaGet(base + '&page=' + page); all.push(...js.results); onProgress && onProgress(all.length, Math.min(max, js.meta.count)); if (!js.results.length || all.length >= js.meta.count) break; }
      }
    }, onProgress, notes);
    return fromOpenAlex(all);
  }
  async function fetchCrossref(query, opts, onProgress) {
    // Offset paging keeps Crossref's relevance ranking (cursor paging does not); Crossref caps offset at 10,000.
    const max = Math.min(opts.max || 500, 10000); const notes = opts.notes || [];
    const f = []; if (opts.from) f.push('from-pub-date:' + opts.from); if (opts.to) f.push('until-pub-date:' + opts.to); f.push('has-abstract:true');
    const all = await pageLoop('Crossref', max, async all => {
      let total = max;
      while (all.length < Math.min(max, total)) {
        const rows = Math.min(1000, max - all.length);
        const url = 'https://api.crossref.org/works?query=' + encodeURIComponent(query) + '&filter=' + f.join(',') + '&rows=' + rows + (opts.sort === 'cited' ? '&sort=is-referenced-by-count&order=desc' : '') + '&offset=' + all.length + '&mailto=banyan-textlab@example.org';
        const res = await politeFetch(url, 'Crossref'); const js = await res.json();
        const items = (js.message && js.message.items) || []; total = (js.message && js.message['total-results']) || 0; all.push(...items);
        onProgress && onProgress(all.length, Math.min(max, total));
        if (!items.length) break;
      }
    }, onProgress, notes);
    return fromCrossref(all);
  }
  async function fetchEuropePmc(query, opts, onProgress) {
    const max = Math.min(opts.max || 500, 5000); const notes = opts.notes || [];
    let q = query; if (opts.from || opts.to) q = '(' + q + ') AND PUB_YEAR:[' + (opts.from || 1900) + ' TO ' + (opts.to || new Date().getFullYear()) + ']';
    const all = await pageLoop('Europe PMC', max, async all => {
      let cursor = '*';
      while (all.length < max) {
        const url = 'https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=' + encodeURIComponent(q) + '&resultType=core&format=json&pageSize=' + Math.min(1000, max - all.length) + (opts.sort === 'cited' ? '&sort=' + encodeURIComponent('CITED desc') : '') + '&cursorMark=' + encodeURIComponent(cursor);
        const res = await politeFetch(url, 'Europe PMC'); const js = await res.json(); const items = (js.resultList && js.resultList.result) || []; all.push(...items);
        onProgress && onProgress(all.length, Math.min(max, js.hitCount || 0));
        if (!items.length || js.nextCursorMark === cursor || !js.nextCursorMark) break; cursor = js.nextCursorMark;
      }
    }, onProgress, notes);
    return fromEuropePmc(all);
  }

  global.Parsers = { CANCEL, cleanQuery, oaGet, oaKey, decode, parseText, parseWorkbook, fromOpenAlex, fetchOpenAlex, fetchCrossref, fetchEuropePmc, detect, countriesFromAff };
})(window);
