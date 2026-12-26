"""Independent re-computation of the self-test reference values (NumPy, SciPy), without running the application.
Input: demo_raw_fields.json (the bibliographic fields of the 600 demo records as parsed by the application).
Usage: python3 tests/reference/independent_check.py   -> recomputes all values and compares them with demo_scientometrics.json.
Use --write to regenerate demo_scientometrics.json after a deliberate, documented change of method."""
import json, sys, math, collections, os
import numpy as np
from scipy.stats import mannwhitneyu
H = os.path.dirname(os.path.abspath(__file__))
raw = json.load(open(os.path.join(H, 'demo_raw_fields.json'))); fx = json.load(open(os.path.join(H, 'demo_scientometrics.json')))
K = {c['id']: c.get('keys') for c in fx['checks']}
class Any:
    def __getitem__(self, k): return Any()
    def __iter__(self): return iter([])
    def get(self, k, d=None): return Any()
    def __bool__(self): return True
class D(dict):
    def __missing__(self, k): return Any()
R = D(); R['oaAdv'] = Any()
R['collabByYear'] = [D(year=y) for y in K['DC by year']]
R['au'] = [D(name=n) for n in K['Author TP (top 20)']]
R['ai'] = D(rows=[D(name=n) for n in K['Activity Index (all countries x periods)']])
R['oaRows'] = [D(status=s) for s in K['OA status counts']]
res = []
def chk(name, a, b, tol=1e-6):
    f = lambda v: None if v is None else float(v)
    res.append({'id': name, 'expected': [f(v) for v in b] if isinstance(b, (list, tuple, np.ndarray)) else f(b), 'tol': tol})
# growth
ys = [r['year'] for r in raw if r['year']]; y0, y1 = min(ys), max(ys); cnt = collections.Counter(ys)
n = [cnt.get(y, 0) for y in range(y0, y1 + 1)]; W = np.cumsum(n)
rgr = [None] + [math.log(W[i]) - math.log(W[i - 1]) if W[i - 1] > 0 else None for i in range(1, len(W))]
dt = [None if (v is None or v <= 0) else math.log(2) / v for v in rgr]
agr = [None] + [((n[i] - n[i - 1]) / n[i - 1] * 100) if n[i - 1] else None for i in range(1, len(n))]
G = R['growth']['rows']
chk('Annual output n_t', [r['n'] for r in G], n); chk('Cumulative W_t', [r['cum'] for r in G], list(W))
chk('RGR = ln W_t - ln W_(t-1)', [r['rgr'] for r in G], rgr); chk('Doubling time Dt = 0.693/RGR', [r['dt'] for r in G], dt)
chk('AGR (%)', [r['agr'] for r in G], agr)
first = next(i for i, v in enumerate(n) if v > 0); span = (y1) - (y0 + first)
chk('CAGR (%)', R['growth']['summary']['cagr'], ((n[-1] / n[first]) ** (1 / span) - 1) * 100 if n[-1] > 0 else None)
# collaboration
A = [len(r['authors']) for r in raw if r['authors']]; N = len(A); f = collections.Counter(A)
CC = 1 - sum(v / j for j, v in f.items()) / N
C = R['collab']
chk('Degree of collaboration DC', C['DC'], sum(1 for a in A if a > 1) / N); chk('Collaborative index CI', C['CI'], sum(A) / N)
chk('Collaborative coefficient CC', C['CC'], CC); chk('Modified CC (A = N)', C['MCC'], N / (N - 1) * CC)
byY = collections.defaultdict(list)
for r in raw:
    if r['year'] and r['authors']: byY[r['year']].append(len(r['authors']))
cy = R['collabByYear']; exp = []
for row in cy:
    a = byY[row['year']]; exp.append(sum(1 for x in a if x > 1) / len(a))
chk('DC by year', [r['DC'] for r in cy], exp)
# Lotka (Pao least squares, P = 20 Pao formula, KS)
per = collections.Counter(a for r in raw for a in r['authors']); dist = sorted(collections.Counter(per.values()).items())
X = np.log10([x for x, _ in dist]); Y = np.log10([y for _, y in dist]); slope = np.polyfit(X, Y, 1)[0]; nn = -slope
P = 20; s = sum(1 / x ** nn for x in range(1, P)); Cc = 1 / (s + 1 / ((nn - 1) * P ** (nn - 1)) + 1 / (2 * P ** nn) + nn / (24 * (P - 1) ** (nn + 1)))
tot = sum(y for _, y in dist); fo = np.cumsum([y / tot for _, y in dist]); fe = np.cumsum([Cc / x ** nn for x, _ in dist]); D = float(np.max(np.abs(fo - fe)))
L = R['lotka']; chk('Lotka exponent n (Pao)', L['n'], nn); chk('Lotka constant C', L['C'], Cc); chk('KS D max', L['Dmax'], D); chk('KS critical 1.63/sqrt(N)', L['crit'], 1.63 / math.sqrt(tot))
# Bradford
sc = sorted(collections.Counter(r['source'] for r in raw if r['source']).items(), key=lambda t: (-t[1], t[0]))
T = sum(v for _, v in sc); cum = 0; zs = collections.Counter(); zp = collections.Counter()
for sname, v in sc:
    cum += v; z = 1 if cum <= T / 3 else 2 if cum <= 2 * T / 3 else 3; zs[z] += 1; zp[z] += v
B = R['bradford']['zones']
chk('Bradford sources per zone', [z['sources'] for z in B], [zs[1], zs[2], zs[3]]); chk('Bradford papers per zone', [z['papers'] for z in B], [zp[1], zp[2], zp[3]])
chk('Bradford multiplier k (mean)', R['bradford']['k'], np.mean([zs[2] / zs[1], zs[3] / zs[2]]))
# impact
c = np.array([r['citations'] for r in raw]); cs = np.sort(c)[::-1]
h = int(np.sum(cs >= np.arange(1, len(cs) + 1)))
cumc = np.cumsum(cs); g = int(max([i + 1 for i in range(len(cs)) if cumc[i] >= (i + 1) ** 2] or [0]))
x = np.sort(c); nx = len(x); gini = (np.sum((2 * np.arange(1, nx + 1) - nx - 1) * x)) / (nx * x.sum())
I = R['impact']
chk('Total citations TC', I['TC'], int(c.sum())); chk('CPP', I['CPP'], c.mean()); chk('Median citations', I['median'], float(np.median(c)))
chk('h-index', I['h'], h); chk('g-index', I['g'], g); chk('i10-index', I['i10'], int((c >= 10).sum())); chk('m-quotient', I['m'], h / (y1 - y0 + 1))
chk('Gini coefficient of citations', I['gini'], gini); chk('% cited', I['pctCited'], (c > 0).mean() * 100)
chk('Top 10% citation threshold', I['top10'], cs[max(0, math.ceil(len(cs) * 0.1) - 1)])
# NCS / MNCS / RCI for top authors
grp = collections.defaultdict(list)
for r in raw: grp[(r['year'] or 0, r['docType'].lower())].append(r['citations'])
mu = {k: np.mean(v) for k, v in grp.items()}
ncs = [r['citations'] / mu[(r['year'] or 0, r['docType'].lower())] if mu[(r['year'] or 0, r['docType'].lower())] > 0 else 0 for r in raw]
cpp_all = c.mean(); au = collections.defaultdict(list)
for i, r in enumerate(raw):
    for a in set(r['authors']): au[a].append(i)
top = R['au'][:20]
chk('Author TP (top 20)', [t['n'] for t in top], [len(au[t['name']]) for t in top])
chk('Author h-index (top 20)', [t['h'] for t in top], [int(np.sum(np.sort([raw[i]['citations'] for i in au[t['name']]])[::-1] >= np.arange(1, len(au[t['name']]) + 1))) for t in top])
chk('Author MNCS (top 20)', [t['mncs'] for t in top], [np.mean([ncs[i] for i in au[t['name']]]) for t in top])
chk('Author RCI (top 20)', [t['rci'] for t in top], [np.mean([raw[i]['citations'] for i in au[t['name']]]) / cpp_all for t in top])
chk('Author fractional count (top 20)', [t['frac'] for t in top], [sum(1 / max(1, len(raw[i]['authors'])) for i in au[t['name']]) for t in top])
# Activity index
if R['ai']['rows']:
    yrs = [r['year'] for r in raw if r['year']]; a0, a1 = min(yrs), max(yrs); w = max(1, math.ceil((a1 - a0 + 1) / 3)); Ps = [(s_, min(a1, s_ + w - 1)) for s_ in range(a0, a1 + 1, w)]
    Nt = len(yrs); Np = [sum(1 for y in yrs if a <= y <= b) for a, b in Ps]; got = []; exp = []
    for row in R['ai']['rows']:
        ds = [r for r in raw if r['year'] and row['name'] in r['countries']]; ni = len(ds)
        for p, (a, b) in enumerate(Ps):
            nip = sum(1 for r in ds if a <= r['year'] <= b); exp.append((nip / ni) / (Np[p] / Nt) * 100); got.append(row['ai'][p])
    chk('Activity Index (all countries x periods)', got, exp)
# OA advantage: Mann-Whitney vs scipy
if R.get('oaAdv'):
    op = [r['citations'] for r in raw if r['oa'] not in ('closed', 'unknown')]; cl = [r['citations'] for r in raw if r['oa'] == 'closed']
    mw = mannwhitneyu(op, cl, alternative='two-sided', method='asymptotic', use_continuity=True)
    chk('Mann-Whitney U (open vs closed)', R['oaAdv']['raw']['U'], float(mw.statistic)); chk('Mann-Whitney p (two-sided)', R['oaAdv']['raw']['p'], float(mw.pvalue), 1e-5)
    on = [ncs[i] for i, r in enumerate(raw) if r['oa'] not in ('closed', 'unknown')]; cn = [ncs[i] for i, r in enumerate(raw) if r['oa'] == 'closed']
    mw2 = mannwhitneyu(on, cn, alternative='two-sided', method='asymptotic', use_continuity=True)
    chk('Mann-Whitney U (normalised scores)', R['oaAdv']['nrm']['U'], float(mw2.statistic)); chk('Mann-Whitney p (normalised)', R['oaAdv']['nrm']['p'], float(mw2.pvalue), 1e-5)
    oc = collections.Counter(r['oa'] for r in raw); chk('OA status counts', [r_['n'] for r_ in R['oaRows']], [oc[r_['status']] for r_ in R['oaRows']])
old = {c['id']: c for c in fx['checks']}; bad = 0
for r in res:
    o = old.get(r['id']); e, x = r['expected'], o and o['expected']
    same = o is not None and (all((a is None and b is None) or (a is not None and b is not None and abs(a - b) <= 1e-12 * max(1, abs(b))) for a, b in zip(e, x)) and len(e) == len(x) if isinstance(e, list) else (e is None and x is None) or abs(e - x) <= 1e-12 * max(1, abs(x)))
    bad += not same; print('OK  ' if same else 'DIFF', r['id'])
print(len(res) - bad, '/', len(res), 'reference values reproduced independently')
if '--write' in sys.argv:
    for r in res:
        if K.get(r['id']): r['keys'] = K[r['id']]
    fx['checks'] = res; json.dump(fx, open(os.path.join(H, 'demo_scientometrics.json'), 'w'), indent=1); print('written')
sys.exit(1 if bad else 0)
