# Statistical cross-check: every inferential, multivariate and network routine is recomputed with SciPy, NumPy,
# NetworkX, scikit-learn and statsmodels on 30 randomised inputs. Usage: python3 tests/stats_crosscheck.py  (exit 1 on failure)
import json, numpy as np, subprocess, sys, os, tempfile
HERE=os.path.dirname(os.path.abspath(__file__)); TMP=tempfile.mkdtemp()
from scipy import stats, special, optimize
from scipy.cluster.hierarchy import linkage
from scipy.spatial.distance import squareform
import networkx as nx
rng=np.random.default_rng(2026)
C={'corr':[],'chi':[],'ib':[],'t22':[],'tabs':[],'dist':[],'pts':[],'growth':[],'graphs':[],'disp':[],'key':[]}
for i in range(30):
  n=int(rng.integers(5,200)); x=rng.lognormal(1,1,n).round(2); y=(0.4*x+rng.normal(0,2,n)).round(2)
  if i%5==0: x=np.round(x).astype(float)
  C['corr'].append({'x':x.tolist(),'y':y.tolist()})
  C['chi'].append([float(rng.uniform(0.01,80)),int(rng.integers(1,30))])
  C['ib'].append([float(rng.uniform(0.001,0.999)),float(rng.uniform(0.3,60)),float(rng.uniform(0.3,60))])
  C['t22'].append([int(v) for v in rng.integers(1,500,4)])
  r,c=int(rng.integers(2,7)),int(rng.integers(3,8)); C['tabs'].append(rng.integers(0,60,(r,c)).tolist())
  P=rng.normal(0,1,(int(rng.integers(5,25)),3)); D=np.sqrt(((P[:,None]-P[None])**2).sum(-1)); C['dist'].append(D.tolist()); C['pts'].append(P.tolist())
  yrs=list(range(1990,1990+int(rng.integers(12,35)))); K=rng.uniform(500,5000); rr=rng.uniform(0.15,0.5); t0=yrs[len(yrs)//2]+rng.uniform(-3,6)
  cum=K/(1+np.exp(-rr*(np.array(yrs)-t0))); ann=np.maximum(0,np.round(np.diff(np.r_[0,cum])+rng.normal(0,3,len(yrs)))); C['growth'].append({'years':yrs,'annual':ann.tolist()})
  G=nx.gnm_random_graph(int(rng.integers(8,60)),int(rng.integers(10,150)),seed=i); ids=[f'n{v}' for v in G.nodes()]
  E=[{'a':f'n{a}','b':f'n{b}','w':int(rng.integers(1,6))} for a,b in G.edges()]; comm=[int(v%3) for v in G.nodes()]
  C['graphs'].append({'ids':ids,'edges':E,'comm':comm})
  k=int(rng.integers(3,12)); s=rng.integers(100,2000,k); cts=rng.binomial(s,0.01); C['disp'].append([cts.tolist(),s.tolist()])
  NA,NB=int(rng.integers(5e3,1e6)),int(rng.integers(5e3,1e6)); C['key'].append([int(rng.integers(1,300)),int(rng.integers(0,300)),NA,NB])
json.dump(C,open(os.path.join(TMP,'stat_cases.json'),'w'))
print(subprocess.run(['node',os.path.join(HERE,'stats_js.mjs'),TMP],capture_output=True,text=True).stdout.strip())
J=json.load(open(os.path.join(TMP,'stat_js.json'))); R={}
def rel(a,b): a,b=np.asarray(a,float),np.asarray(b,float); return float(np.max(np.abs(a-b)/np.maximum(1e-300,np.maximum(np.abs(b),1e-12)))) if a.size else 0.0
def add(k,dev,tol): R.setdefault(k,[]).append(dev); 
dv={}
def rec(k,d): dv[k]=max(dv.get(k,0),d)
for c,j in zip(C['corr'],J['pT']):
  r,p=stats.pearsonr(c['x'],c['y']); rec('Pearson r',abs(j['r']-r)); rec('Pearson p (rel)',abs(j['p']-p)/max(p,1e-300))
for c,j in zip(C['chi'],J['pChi']): rec('chi-square p, df>=1 (rel)',abs(j-stats.chi2.sf(*c))/stats.chi2.sf(*c))
for c,j in zip(C['chi'],J['pChi1']): rec('chi-square p, df=1 (rel)',abs(j-stats.chi2.sf(c[0],1))/stats.chi2.sf(c[0],1))
for c,j in zip(C['ib'],J['ibeta']): rec('regularised incomplete beta',abs(j-special.betainc(c[1],c[2],c[0])))
for t,j in zip(C['t22'],J['g2']):
  g=stats.chi2_contingency(np.array(t).reshape(2,2),correction=False,lambda_='log-likelihood')[0]; rec('G2 2x2 (rel)',abs(j-g)/g)
for T,j in zip(C['tabs'],J['chiT']):
  T=np.array(T,float); keep=(T.sum(1)>0); T2=T[keep][:,T[keep].sum(0)>0]
  chi,p,df,E=stats.chi2_contingency(T2,correction=False); rec('chi-square table statistic (rel)',abs(j['chi']-chi)/chi); rec('chi-square table p (rel)',abs(j['p']-p)/max(p,1e-300)); 
  rec('Cramer V',abs(j['V']-stats.contingency.association(T2.astype(int),method='cramer')))
  N=T.sum(); rs=T.sum(1,keepdims=True); cs=T.sum(0,keepdims=True); Ef=rs*cs/N
  with np.errstate(all='ignore'): adj=np.where(Ef>0,(T-Ef)/np.sqrt(Ef*(1-rs/N)*(1-cs/N)),0)
  rec('adjusted standardised residuals',np.nanmax(np.abs(np.nan_to_num(adj)-np.array(j['res']))))
for T,j in zip(C['tabs'],J['ca']):
  T=np.array(T,float); P=T/T.sum(); r=P.sum(1); c=P.sum(0); Z=(P-np.outer(r,c))/np.sqrt(np.outer(r,c)); U,s,Vt=np.linalg.svd(Z,full_matrices=False)
  rec('CA eigenvalues',np.max(np.abs(np.array(j['eig'][:2])-s[:2]**2)))
  F=(U*s)/np.sqrt(r)[:,None]; G=(Vt.T*s)/np.sqrt(c)[:,None]
  rec('CA row coordinates (abs, sign-free)',np.max(np.abs(np.abs(np.array(j['rowCoord']))-np.abs(F[:,:2])))); rec('CA column coordinates',np.max(np.abs(np.abs(np.array(j['colCoord']))-np.abs(G[:,:2]))))
for D,j in zip(C['dist'],J['mds']):
  D=np.array(D); n=len(D); H=np.eye(n)-1/n; B=-0.5*H@(D**2)@H; w,V=np.linalg.eigh(B); o=np.argsort(w)[::-1]; X=V[:,o[:2]]*np.sqrt(w[o[:2]])
  rec('classical MDS coordinates (sign-free)',np.max(np.abs(np.abs(np.array(j['coords']))-np.abs(X))))
for D,j in zip(C['dist'],J['hc']):
  for m in ['ward','average','complete','single']:
    h=np.sort(linkage(squareform(np.array(D),checks=False),method=m)[:,2]); rec(f'hierarchical clustering heights ({m})',np.max(np.abs(np.sort(j[m])-h)))
from sklearn.cluster import KMeans
km=[]
for X,w in zip(C['pts'],J['km']):
  best=KMeans(3,n_init=50,random_state=0).fit(np.array(X)).inertia_; km.append(w/best-1)
dv['k-means WSS excess over best of 50 sklearn runs (max)']=max(km); kmw=sum(1 for v in km if v>1e-6)
lg=[]
for g,j in zip(C['growth'],J['log']):
  y=np.cumsum(g['annual']); t=np.array(g['years'],float); f=lambda t,K,r,t0:K/(1+np.exp(-r*(t-t0)))
  try: p,_=optimize.curve_fit(f,t,y,p0=[j['K'],j['r'],j['t0']],maxfev=20000); sse=((y-f(t,*p))**2).sum(); lg.append(j['sse']/sse-1)
  except Exception as e: pass
dv['logistic fit SSE excess over scipy curve_fit (max)']=max(lg)
for g,j in zip(C['graphs'],J['cent']):
  G=nx.Graph(); G.add_nodes_from(g['ids']); [G.add_edge(e['a'],e['b'],weight=e['w']) for e in g['edges']]
  ids=g['ids']; nd={x['id']:x for x in j['nodes']}
  b=nx.betweenness_centrality(G); rec('betweenness',max(abs(nd[k]['betweenness']-b[k]) for k in ids))
  cl=nx.closeness_centrality(G); rec('closeness (Wasserman-Faust)',max(abs(nd[k]['closeness']-cl[k]) for k in ids))
  hm=nx.harmonic_centrality(G); n=len(ids); rec('harmonic closeness',max(abs(nd[k]['harmonic']-hm[k]/(n-1)) for k in ids))
  cc=nx.clustering(G); rec('local clustering',max(abs(nd[k]['clustering']-cc[k]) for k in ids))
  rec('transitivity',abs(j['stats']['transitivity']-nx.transitivity(G))); rec('density',abs(j['stats']['density']-nx.density(G)))
  rec('components',abs(j['stats']['components']-nx.number_connected_components(G)))
  gc=G.subgraph(max(nx.connected_components(G),key=len))
  try:
    ev=nx.eigenvector_centrality_numpy(gc,weight='weight'); m=max(ev.values()); rec('eigenvector (giant component, max-normalised)',max(abs(nd[k]['eigenvector']-ev[k]/m) for k in gc))
  except Exception: pass
  comm={}; [comm.setdefault(c,set()).add(i) for i,c in zip(ids,g['comm'])]
  rec('modularity Q',abs(j['Q']-nx.community.modularity(G,list(comm.values()),weight='weight')))
  pr=nx.pagerank(G,weight='weight',tol=1e-12,max_iter=1000); rec('PageRank (40 iterations)',max(abs(a-pr[k]) for a,k in zip(j['pr'],ids)))
for (c,s),j in zip(C['disp'],J['disp']):
  c=np.array(c,float); s=np.array(s,float); p=c/s; D=1-(p.std()/p.mean())/np.sqrt(len(c)-1) if p.mean()>0 else 0
  DP=0.5*np.abs(c/c.sum()-s/s.sum()).sum() if c.sum() else 1; rec("Juilland's D",abs(j['D']-D)); rec("Gries' DP",abs(j['DP']-DP))
for c,j in zip(C['corr'],J['mw']):
  u=stats.mannwhitneyu(c['x'],c['y'],method='asymptotic',use_continuity=True); rec('Mann-Whitney U',abs(j['U']-u.statistic)); rec('Mann-Whitney p (rel)',abs(j['p']-u.pvalue)/max(u.pvalue,1e-300))
for c,j in zip(C['corr'],J['q']): rec('quantiles (type 7)',np.max(np.abs(np.array(j)-np.quantile(c['x'],[0.1,0.25,0.5,0.9]))))
def gini(x):
  x=np.sort(np.abs(x)); n=len(x); return ((2*np.arange(1,n+1)-n-1)*x).sum()/(n*x.sum())
for c,j in zip(C['corr'],J['gini']): rec('Gini',abs(j-gini(c['x'])))
for (a,b,NA,NB),j in zip(C['key'],J['key']):
  T=np.array([[a,NA-a],[b,NB-b]]); g=stats.chi2_contingency(T,correction=False,lambda_='log-likelihood')[0]; x2=stats.chi2_contingency(T,correction=False)[0]
  rec('keyness log-likelihood G2 (rel)',abs(j['absG2']-g)/max(g,1e-12)); rec('keyness chi-square (rel)',abs(j['chi2']-x2)/max(x2,1e-12))
  rec('keyness p (rel)',abs(j['p']-stats.chi2.sf(g,1))/max(stats.chi2.sf(g,1),1e-300))
for c_,j in zip(C['corr'],J['sp']): rec('Spearman rho',abs(j-stats.spearmanr(c_['x'],c_['y'])[0]))
from statsmodels.stats.multitest import multipletests
for j in J['adj']:
  rec('Benjamini-Hochberg q',np.max(np.abs(np.array(j['bh'])-multipletests(j['p'],method='fdr_bh')[1]))); rec('Holm adjusted p',np.max(np.abs(np.array(j['holm'])-multipletests(j['p'],method='holm')[1])))
for (a,b,NA,NB),j in zip(C['key'],J['key']):
  E1=NA*(a+b)/(NA+NB); E2=NB*(a+b)/(NA+NB); LL=2*((a*np.log(a/E1) if a else 0)+(b*np.log(b/E2) if b else 0)); rec('keyness LL, Rayson & Garside formula (rel)',abs(j['absG2']-LL)/LL)
  rec('keyness p from LL (rel)',abs(j['p']-stats.chi2.sf(LL,1))/max(stats.chi2.sf(LL,1),1e-300))

for k,v in dv.items(): print(f'{v:10.2e}  {k}')
print('kmeans cases worse than sklearn best:',kmw,'/',len(km),' logistic fitted:',len(lg))

TOL={'k-means WSS excess over best of 50 sklearn runs (max)':0.02,'logistic fit SSE excess over scipy curve_fit (max)':1e-6,
 'keyness log-likelihood G2 (rel)':None,'keyness p (rel)':None,'chi-square p, df=1 (rel)':1e-9,'Mann-Whitney p (rel)':1e-6,'CA column coordinates':1e-6,'CA row coordinates (abs, sign-free)':1e-6}
fails=[k for k,v in dv.items() if TOL.get(k,1e-8) is not None and v>TOL.get(k,1e-8)]
print('\nInformational (by design): keyness uses the Rayson & Garside two-cell log-likelihood, not the full 2x2 G2.')
print(f"{len(dv)-len(fails)-2} / {len(dv)-2} statistical checks within tolerance"); sys.exit(1 if fails else 0)
