// Command-line accuracy test: node tests/run_tests.mjs  (no dependencies; exits 1 on any failure)
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const store = {};
const ctx = { console, Math, JSON, Date, Map, Set, localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } }, sessionStorage: { getItem: () => null, setItem: () => {} } };
ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
for (const f of ['js/parsers.js', 'js/analytics.js', 'js/metrics.js', 'js/pubfig.js', 'js/selftest.js']) vm.runInContext(readFileSync(join(root, f), 'utf8'), ctx, { filename: f });
const load = f => JSON.parse(readFileSync(join(root, f), 'utf8'));
const res = ctx.SelfTest.run({ SM: ctx.SM, Parsers: ctx.Parsers, PUB: ctx.PUB, demo: load('data/demo_openalex.json'), ref: load('tests/reference/demo_scientometrics.json'), cvd: load('tests/reference/cvd_reference.json') });
for (const r of res.rows) console.log(`${r.pass ? 'PASS' : 'FAIL'}  [${r.group}] ${r.id}${r.dev != null ? '  dev=' + Number(r.dev).toExponential(2) : ''}${r.note ? '  (' + r.note + ')' : ''}`);
console.log(`\n${res.passed} / ${res.total} checks passed on ${res.n} records in ${res.ms} ms`);
process.exit(res.passed === res.total ? 0 : 1);
