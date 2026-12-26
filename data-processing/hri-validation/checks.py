import warnings;warnings.filterwarnings('ignore')
import io,contextlib,sys
with contextlib.redirect_stdout(io.StringIO()): from model import *
np.seterr(all='ignore'); part=sys.argv[1]
tr=D[D.yr<=2015].copy();te=D[(D.yr>=2016)&(D.yr<=2019)].copy()
mu,sd=tr[ALL].mean(),tr[ALL].std(); Z=lambda q:(q[ALL]-mu)/sd
fit=lambda X,y:LogisticRegression(max_iter=2000).fit(X,y); auc=roc_auc_score
def blocks(q): z=Z(q);return pd.DataFrame({'heat':z.heat,'moisture':z[['rain_recent','rain_1to3_months','humidity','soil_wet']].mean(axis=1),'recent_cases':z.recent_cases})
if part=='sanity':
    r=np.random.default_rng(1); a,b=Z(tr),Z(te)
    print('finite coefs',np.isfinite(fit(a,tr.y).coef_).all())
    print('scrambled outcomes AUC',[round(auc(te.y,fit(a,r.permutation(tr.y)).decision_function(b)),3) for _ in range(6)])
    base=auc(te.y,fit(a,tr.y).decision_function(b)); out=[]
    for _ in range(8): # give each district another district's weather, keep its own cases and calendar
        p=r.permutation(D.d.nunique()); M=D.set_index(['d','w'])[ENV]
        def sw(q): x=q.copy(); x[ENV]=M.reindex(pd.MultiIndex.from_arrays([p[q.d.values],q.w.values])).values; return x
        A,Bb=sw(tr),sw(te); o1=~A[ENV].isna().any(axis=1).values;o2=~Bb[ENV].isna().any(axis=1).values
        out.append(auc(te.y[o2],fit(Z(A)[o1],tr.y[o1]).decision_function(Z(Bb)[o2])))
    print('own weather',round(base,3),'| another district\'s weather',np.round(out,3))
    eq=b.mean(axis=1).values; ap=(24*b.recent_cases+22*b.heat+1.5*(b.rain_recent+b.humidity)).values; u=te.d.unique(); g=te.reset_index(drop=True).groupby('d').indices; df=[]
    for _ in range(200):
        i=np.concatenate([g[k] for k in r.choice(u,len(u))]); y_=te.y.values[i]; df.append(auc(y_,eq[i])-auc(y_,ap[i]))
    print('equal minus app weights AUC',round(np.mean(df),3),np.round(np.percentile(df,[2.5,97.5]),3))
if part=='weights':
    r=np.random.default_rng(2)
    print('correlations of inputs\n',Z(tr).corr().round(2).to_string())
    g=tr.y.mean(); dr=np.log((tr.groupby('d').y.sum()+g*52)/(tr.groupby('d').size()+52)); mr=np.log((tr.groupby('m').y.sum()+g*50)/(tr.groupby('m').size()+50))
    G=tr.reset_index(drop=True).groupby('d').indices;u=np.array(list(G)); X=blocks(tr).values;yv=tr.y.values
    keep=np.where((yv==1)|(r.random(len(yv))<.12))[0]; ks=set(keep); Gk={k:np.array([i for i in v if i in ks]) for k,v in G.items()}  # controls thinned, does not bias slopes
    co=[]
    for _ in range(300):
        i=np.concatenate([Gk[k] for k in r.choice(u,len(u))]); co.append(fit(X[i],yv[i]).coef_[0])
    co=np.array(co); print('3-block coefficients mean',co.mean(0).round(2),'95%',np.percentile(co,[2.5,97.5],axis=0).round(2).tolist())
    sh=co.clip(0)/co.clip(0).sum(1,keepdims=True)*100; print('as % shares (heat, moisture, recent cases)',sh.mean(0).round(0),np.percentile(sh,[2.5,97.5],axis=0).round(0).tolist())
    f=fit(X,yv).decision_function(blocks(te).values); print('3-block index test AUC',round(auc(te.y,f),3))
    # honest history: rates from all years before each test year, reported outbreaks only
    for yv2 in (2016,2017,2018,2019):
        h=D[D.yr<yv2]; q=te[te.yr==yv2]; m=h.y.mean(); dd=(h.groupby('d').y.sum()+m*52)/(h.groupby('d').size()+52); mm=h.groupby('m').y.mean(); z=(h[ALL].mean(),h[ALL].std())
        print(yv2,'history+season',round(auc(q.y,q.m.map(mm)*q.d.map(dd)),3),'equal',round(auc(q.y,((q[ALL]-z[0])/z[1]).mean(axis=1)),3),'recent only',round(auc(q.y,q.recent_cases),3))
    al=D[D.yr<=2015].groupby('d')
    oth=np.zeros(len(c)); nd=d[~d.Disease.str.contains('dengue',case=False)&(d.year<=2015)].groupby('id').size(); oth[nd.index]=nd.values
    print('AUC of a district\'s count of NON-dengue reports (reporting habit):',round(auc(te.y,oth[te.d]),3))
