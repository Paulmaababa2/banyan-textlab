/* Banyan TextLab - NLP core: cleaning, tokenisation, stop-words, Porter stemmer, light lemmatiser, n-grams */
(function (global) {
  'use strict';
  const EN_STOP = ("a about above after again against all am an and any are aren't as at be because been before being below between both but by can can't cannot could couldn't did didn't do does doesn't doing don't down during each few for from further had hadn't has hasn't have haven't having he he'd he'll he's her here here's hers herself him himself his how how's i i'd i'll i'm i've if in into is isn't it it's its itself let's me more most mustn't my myself no nor not of off on once only or other ought our ours ourselves out over own same shan't she she'd she'll she's should shouldn't so some such than that that's the their theirs them themselves then there there's these they they'd they'll they're they've this those through to too under until up very was wasn't we we'd we'll we're we've were weren't what what's when when's where where's which while who who's whom why why's with won't would wouldn't you you'd you'll you're you've your yours yourself yourselves also however thus therefore hence may might must shall will would one two three within without among amongst upon via per whether either neither yet etc i.e e.g s t can will just don should now ie eg vs et al").split(/\s+/);
  const ACADEMIC_STOP = ("study studies paper article research results result findings finding analysis analyses approach method methods methodology based using use used uses data purpose aim aims objective objectives conclusion conclusions conclude concluded show shows shown showed present presents presented propose proposed proposes provide provides provided discuss discussed discusses examine examined examines investigate investigated investigates explore explored explores paper's authors author significant significantly found new different various well also however including include includes included related relation regarding toward towards among number total high higher low lower large small first second third two three one four five several many much often within across overall respectively furthermore moreover additionally finally addition role effect effects impact use review literature work works field context case cases level levels type types factor factors model models way ways part")
    .split(/\s+/);
  const MULTI_STOP = ("de la que el en los del se las por un para con una su al lo como más pero sus le ya o este sí porque esta entre cuando muy sin sobre también me hasta hay donde quien desde todo nos durante todos uno les ni contra otros ese eso ante ellos e esto mí antes algunos qué unos yo otro otras otra él tanto esa estos mucho quienes nada muchos cual poco ella estar estas algunas algo nosotros es son fue ser han ha sido están estudio resultados "
    + "do da em um para é com não uma os no se na por mais as dos como mas foi ao ele das tem à seu sua ou ser quando muito há nos já está eu também só pelo pela até isso ela entre era depois sem mesmo aos ter seus quem nas me esse eles estão você tinha foram essa num nem suas meu às minha têm numa pelos elas havia seja qual será nós tenho lhe deles essas esses pelas este fosse dele artigo pesquisa estudo análise sobre "
    + "le les des et un une du dans est pour pas que qui sur au avec ce il par plus ne se sont aux ou son sa ses mais comme été leur cette ces elle nous vous ils été être fait très "
    + "der die und den von zu das mit sich des auf für ist im dem nicht ein eine als auch es an werden aus er hat dass sie nach wird bei einer um am sind noch wie einem über einen so zum war haben nur oder aber vor zur bis mehr durch man sein wurde "
    + "il di che è per una sono della nel alla delle dei degli gli anche come più dal "
    + "dan yang di dari ini itu dengan untuk pada adalah dalam tidak akan oleh atau juga ke karena sebagai bisa ada mereka telah serta penelitian").split(/\s+/);
  const COPYRIGHT_RE = /(©|\(c\)|copyright)[^.]*?(\.|$)|all rights reserved\.?|published by [^.]*\.|this is an open access article[^.]*\.|elsevier (ltd|b\.v\.|inc)\.?|john wiley & sons[^.]*\.|springer nature[^.]*\.|taylor & francis[^.]*\.|emerald publishing limited\.?/gi;

  /* ----------------------------- Porter (1980) stemmer -------------------------------- */
  const step2list = { ational: 'ate', tional: 'tion', enci: 'ence', anci: 'ance', izer: 'ize', bli: 'ble', alli: 'al', entli: 'ent', eli: 'e', ousli: 'ous', ization: 'ize', ation: 'ate', ator: 'ate', alism: 'al', iveness: 'ive', fulness: 'ful', ousness: 'ous', aliti: 'al', iviti: 'ive', biliti: 'ble', logi: 'log' };
  const step3list = { icate: 'ic', ative: '', alize: 'al', iciti: 'ic', ical: 'ic', ful: '', ness: '' };
  const c = '[^aeiou]', v = '[aeiouy]', C = c + '[^aeiouy]*', V = v + '[aeiou]*';
  const mgr0 = new RegExp('^(' + C + ')?' + V + C), meq1 = new RegExp('^(' + C + ')?' + V + C + '(' + V + ')?$'), mgr1 = new RegExp('^(' + C + ')?' + V + C + V + C), s_v = new RegExp('^(' + C + ')?' + v);
  const stemCache = new Map();
  function porter(w) {
    if (w.length < 3) return w;
    const cached = stemCache.get(w); if (cached) return cached;
    let stem, suffix, re, re2, re3, re4; const orig = w;
    const firstch = w[0]; if (firstch === 'y') w = 'Y' + w.substr(1);
    re = /^(.+?)(ss|i)es$/; re2 = /^(.+?)([^s])s$/;
    if (re.test(w)) w = w.replace(re, '$1$2'); else if (re2.test(w)) w = w.replace(re2, '$1$2');
    re = /^(.+?)eed$/; re2 = /^(.+?)(ed|ing)$/;
    if (re.test(w)) { const fp = re.exec(w); if (mgr0.test(fp[1])) w = w.replace(/.$/, ''); }
    else if (re2.test(w)) {
      const fp = re2.exec(w); stem = fp[1];
      if (s_v.test(stem)) {
        w = stem; re2 = /(at|bl|iz)$/; re3 = /([^aeiouylsz])\1$/; re4 = new RegExp('^' + C + v + '[^aeiouwxy]$');
        if (re2.test(w)) w += 'e'; else if (re3.test(w)) w = w.replace(/.$/, ''); else if (re4.test(w)) w += 'e';
      }
    }
    re = /^(.+?)y$/; if (re.test(w)) { const fp = re.exec(w); stem = fp[1]; if (s_v.test(stem)) w = stem + 'i'; }
    re = /^(.+?)(ational|tional|enci|anci|izer|bli|alli|entli|eli|ousli|ization|ation|ator|alism|iveness|fulness|ousness|aliti|iviti|biliti|logi)$/;
    if (re.test(w)) { const fp = re.exec(w); stem = fp[1]; suffix = fp[2]; if (mgr0.test(stem)) w = stem + step2list[suffix]; }
    re = /^(.+?)(icate|ative|alize|iciti|ical|ful|ness)$/;
    if (re.test(w)) { const fp = re.exec(w); stem = fp[1]; suffix = fp[2]; if (mgr0.test(stem)) w = stem + step3list[suffix]; }
    re = /^(.+?)(al|ance|ence|er|ic|able|ible|ant|ement|ment|ent|ou|ism|ate|iti|ous|ive|ize)$/; re2 = /^(.+?)(s|t)(ion)$/;
    if (re.test(w)) { const fp = re.exec(w); stem = fp[1]; if (mgr1.test(stem)) w = stem; }
    else if (re2.test(w)) { const fp = re2.exec(w); stem = fp[1] + fp[2]; if (mgr1.test(stem)) w = stem; }
    re = /^(.+?)e$/;
    if (re.test(w)) { const fp = re.exec(w); stem = fp[1]; re3 = new RegExp('^' + C + v + '[^aeiouwxy]$'); if (mgr1.test(stem) || (meq1.test(stem) && !re3.test(stem))) w = stem; }
    re = /ll$/; if (re.test(w) && mgr1.test(w)) w = w.replace(/.$/, '');
    if (firstch === 'y') w = 'y' + w.substr(1);
    stemCache.set(orig, w); return w;
  }

  /* ------------------------ light dictionary + rule lemmatiser ------------------------ */
  const IRREG = { children: 'child', men: 'man', women: 'woman', people: 'people', data: 'data', media: 'media', criteria: 'criterion', phenomena: 'phenomenon', analyses: 'analysis', theses: 'thesis', hypotheses: 'hypothesis', indices: 'index', matrices: 'matrix', feet: 'foot', teeth: 'tooth', mice: 'mouse', geese: 'goose', was: 'be', were: 'be', is: 'be', are: 'be', been: 'be', has: 'have', had: 'have', did: 'do', does: 'do', better: 'good', best: 'good', went: 'go', gone: 'go', made: 'make', found: 'find', shown: 'show', taught: 'teach', thought: 'think', brought: 'bring', bought: 'buy', led: 'lead', held: 'hold', known: 'know', grown: 'grow', given: 'give', taken: 'take', written: 'write', chosen: 'choose', spoken: 'speak' };
  const KEEP_S = /(ss|us|is|ics|ous|sis|xis|ness|less|news|series|species|gas|bus|bias|alias|atlas|status|campus|corpus|census|thesis|basis|analysis|crisis|axis|this|was|has|yes|its|plus|virus|bonus|focus|consensus|apparatus|nexus|lens|chaos|ethos|pathos|always|perhaps|towards|afterwards)$/;
  const lemCache = new Map();
  function lemma(w) {
    if (w.length < 4) return IRREG[w] || w;
    const cached = lemCache.get(w); if (cached) return cached;
    let r = w;
    if (IRREG[w]) r = IRREG[w];
    else if (KEEP_S.test(w)) r = w;
    else if (/ies$/.test(w) && w.length > 4) r = w.slice(0, -3) + 'y';
    else if (/(ches|shes|sses|xes|zes)$/.test(w)) r = w.slice(0, -2);
    else if (/ves$/.test(w) && w.length > 5 && /(lves|aves|ives)$/.test(w) && !/(archives|objectives|initiatives|perspectives|alternatives|incentives|narratives|representatives|derivatives|motives|drives|lives|natives|olives|executives|relatives|collectives|fives|knives)$/.test(w)) r = w.replace(/lves$/, 'lf').replace(/aves$/, 'af');
    else if (/s$/.test(w) && !/ss$/.test(w)) r = w.slice(0, -1);
    lemCache.set(w, r); return r;
  }

  const TOKEN_RE = /[\p{L}\p{N}][\p{L}\p{N}'’\-]*[\p{L}\p{N}]|[\p{L}]/gu;
  function cleanText(t, opts) {
    let s = String(t || '');
    if (opts.removeCopyright) s = s.replace(COPYRIGHT_RE, ' ');
    s = s.replace(/<[^>]+>/g, ' ').replace(/https?:\/\/\S+/g, ' ').replace(/\S+@\S+\.\w+/g, ' ');
    return s;
  }
  function makeStopSet(opts) {
    const s = new Set(EN_STOP);
    if (opts.academicStop) ACADEMIC_STOP.forEach(w => s.add(w));
    if (opts.multiStop !== false) MULTI_STOP.forEach(w => s.add(w));
    (opts.customStop || []).forEach(w => s.add(w.toLowerCase().trim()));
    return s;
  }
  function tokenize(text, opts, stopSet) {
    const raw = cleanText(text, opts).toLowerCase().match(TOKEN_RE) || [];
    const out = [];
    for (let w of raw) {
      w = w.replace(/[’']s$/, '').replace(/[’']/g, '');
      if (w.length < (opts.minLen || 3)) continue;
      if (!opts.keepNumbers && /^[\d\-.]+$/.test(w)) continue;
      if (stopSet.has(w)) continue;
      if (opts.norm === 'stem') w = porter(w); else if (opts.norm === 'lemma') w = lemma(w);
      if (stopSet.has(w)) continue;
      out.push(w);
    }
    return out;
  }
  // phrase-aware n-grams: no n-gram crosses a stop-word / punctuation gap
  function tokenizeSegments(text, opts, stopSet) {
    const s = cleanText(text, opts).toLowerCase();
    const parts = s.split(/[.,;:!?()\[\]{}"“”]+/);
    const segs = [];
    for (const p of parts) {
      const words = p.match(TOKEN_RE) || []; let seg = [];
      for (let w of words) {
        w = w.replace(/[’']s$/, '').replace(/[’']/g, '');
        const bad = w.length < (opts.minLen || 3) || (!opts.keepNumbers && /^[\d\-.]+$/.test(w)) || stopSet.has(w);
        if (bad) { if (seg.length) segs.push(seg); seg = []; continue; }
        const orig = w;
        if (opts.norm === 'stem') w = porter(w); else if (opts.norm === 'lemma') w = lemma(w);
        if (opts.surface) { let m = opts.surface.get(w); if (!m) { m = new Map(); opts.surface.set(w, m); } m.set(orig, (m.get(orig) || 0) + 1); }
        seg.push(w);
      }
      if (seg.length) segs.push(seg);
    }
    return segs;
  }
  function ngrams(segs, n) {
    const out = [];
    for (const seg of segs) for (let i = 0; i + n <= seg.length; i++) out.push(seg.slice(i, i + n).join(' '));
    return out;
  }
  function normTerm(k, mode) {
    const t = k.toLowerCase().replace(/[^\p{L}\p{N}\s\-]/gu, ' ').replace(/\s+/g, ' ').trim();
    if (mode === 'stem') return t.split(' ').map(porter).join(' ');
    if (mode === 'lemma') return t.split(' ').map(lemma).join(' ');
    return t;
  }
  global.NLP = { porter, lemma, tokenize, tokenizeSegments, ngrams, makeStopSet, cleanText, normTerm, EN_STOP, ACADEMIC_STOP };
})(window);
