import pandas as pd,numpy as np,os,re,sys
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import roc_auc_score,average_precision_score
rng=np.random.default_rng(7)
c=pd.read_csv('canon.csv');mp=pd.read_csv('map.csv').set_index('key').id
al=c[(c.st=='Maharashtra')].set_index('nm').id
if 'sholapur' in al.index: mp=mp.replace({al['solapur']:al['sholapur']}); c=c[c.id!=al['solapur']]
c=c.sort_values('id').reset_index(drop=True); pos={i:k for k,i in enumerate(c.id)}
d=pd.read_csv('raw/Final_data.csv'); d['id']=(d.state_ut.str.strip()+'|'+d.district.str.strip()).map(mp).map(pos)
d['w']=d.week_of_outbreak.str.extract(r'(\d+)').astype(int).clip(upper=52)
T0=2009;NW=14*52; d['t']=(d.year-T0)*52+d.w-1            # 52 weeks a year; days 365-366 join week 52
den=d[d.Disease.str.contains('dengue',case=False)]
Y=np.zeros((len(c),NW),bool); Y[den.id,den.t]=True
# weekly weather, with 17 extra weeks before 2009 for the lags
PRE=17; W=np.full((len(c),NW+PRE,4),np.nan)
for (a,b),g in c.groupby(['glat','glon']):
    f=f'wx/{a}_{b}.csv'
    if not os.path.exists(f): continue
    x=pd.read_csv(f).replace(-999,np.nan); wk=((x.DOY-1)//7).clip(upper=51); t=(x.YEAR-T0)*52+wk+PRE; x=x[t>=0];t=t[t>=0]
    m=x.groupby(t).agg(TS=('TS','mean'),R=('PRECTOTCORR','mean'),H=('RH2M','mean'),S=('GWETTOP','mean')); m['R']*=7
    W[np.ix_(g.index,m.index,range(4))]=m.values
def back(A,a,b): # mean over weeks t-b..t-a
    return np.stack([A[:,PRE-k:PRE-k+NW] for k in range(a,b+1)]).mean(0)
F={'heat':back(W[...,0],0,3),'rain_recent':back(W[...,1],0,3),'rain_1to3_months':back(W[...,1],4,11),'humidity':back(W[...,2],0,3),'soil_wet':back(W[...,3],0,3)}
yy=Y.astype(float); cs=np.concatenate([np.zeros((len(c),1)),yy.cumsum(1)],1)
F['recent_cases']=np.log1p(np.stack([cs[:,t+1]-cs[:,max(0,t-7)] for t in range(NW)],1))
y=np.zeros((len(c),NW)); 
for t in range(NW): y[:,t]=(cs[:,min(NW,t+5)]-cs[:,t+1])>0
wk=np.tile(np.arange(NW),(len(c),1)); dist=np.tile(np.arange(len(c))[:,None],(1,NW)); yr=T0+wk//52; mon=(wk%52)*12//52
ok=~np.isnan(np.stack(list(F.values()))).any(0)&(wk<NW-4)
D=pd.DataFrame({k:v[ok] for k,v in F.items()}); D['y']=y[ok].astype(int);D['w']=wk[ok];D['d']=dist[ok];D['yr']=yr[ok];D['m']=mon[ok]; D['st']=c.st.values[D.d]
print('districts with weather',D.d.nunique(),'of',len(c),'rows',len(D),'dengue reports',len(den)); print('outcome rate by year',D.groupby('yr').y.mean().round(4).to_dict())
ENV=['heat','rain_recent','rain_1to3_months','humidity','soil_wet'];ALL=ENV+['recent_cases']
def run(tr,te,name,B=300):
    mu,sd=tr[ALL].mean(),tr[ALL].std(); Z=lambda q:(q[ALL]-mu)/sd
    a,b=Z(tr),Z(te); S={}
    g=tr.y.mean(); mr=(tr.groupby('m').y.sum()+g*50)/(tr.groupby('m').size()+50); dr=(tr.groupby('d').y.sum()+g*52)/(tr.groupby('d').size()+52)
    S['season only']=te.m.map(mr); S['usual place + season']=te.m.map(mr)*te.d.map(dr).fillna(g); S['recent cases only']=b.recent_cases
    # each source is one block, matching how the app assigns weights
    S['INDEX equal weights']=b.mean(axis=1)
    S['INDEX app weights 24/22/3']=24*b.recent_cases+22*b.heat+3*(b.rain_recent+b.humidity)/2
    L=LogisticRegression(C=1,max_iter=2000).fit(a[ENV],tr.y); S['INDEX fitted, environment']=L.decision_function(b[ENV])
    M=LogisticRegression(C=1,max_iter=2000).fit(a,tr.y); S['INDEX fitted, environment + cases']=M.decision_function(b)
    X=lambda q,z:np.column_stack([z,np.log(q.m.map(mr)),np.log(q.d.map(dr).fillna(g))])
    N=LogisticRegression(C=1,max_iter=3000).fit(X(tr,a),tr.y); S['fitted + usual place and season']=N.decision_function(X(te,b))
    H=HistGradientBoostingClassifier(max_depth=4,learning_rate=.06,max_iter=150,random_state=0).fit(tr[ALL].assign(m=tr.m),tr.y); S['machine learning ceiling']=H.predict_proba(te[ALL].assign(m=te.m))[:,1]
    S=pd.DataFrame({k:np.asarray(v,float) for k,v in S.items()}); yt=te.y.values; w=te.w.values; dd=te.d.values
    R=S.rank(method='average').values; jit=S+rng.random(S.shape)*1e-9*S.std().values
    pr=jit.groupby(w).rank(pct=True,ascending=False).values
    # within-week AUC: mean over positives of the share of negatives ranked lower in the same week
    nn=pd.Series(1-yt).groupby(w).transform('sum').values
    def within(s,wt=None):
        q=pd.DataFrame({'s':s,'y':yt,'w':w}); r=q.groupby('w').s.rank().values; rp=q[q.y==1].groupby('w').s.rank(); o=(r[yt==1]-rp.values)/nn[yt==1]; return np.nanmean(o)
    out=pd.DataFrame({'AUC':[roc_auc_score(yt,S[k]) for k in S],'within-week AUC':[within(S[k].values) for k in S],'avg precision':[average_precision_score(yt,S[k]) for k in S],'caught in top 20%':[(pr[yt==1,i]<=.2).mean() for i in range(S.shape[1])]},index=S.columns)
    # district bootstrap with weighted AUC
    u=np.unique(dd);ix=np.searchsorted(u,dd);bs=np.empty((B,S.shape[1]))
    order=[np.argsort(R[:,i],kind='stable') for i in range(S.shape[1])]; grp=[np.unique(R[o,i],return_inverse=True)[1] for i,o in enumerate(order)]
    for q in range(B):
        wt=np.bincount(rng.integers(0,len(u),len(u)),minlength=len(u))[ix].astype(float)
        for i,o in enumerate(order):
            P=np.bincount(grp[i],(wt*yt)[o]);Q=np.bincount(grp[i],(wt*(1-yt))[o]); bs[q,i]=(P*(np.cumsum(Q)-Q/2)).sum()/(P.sum()*Q.sum())
    lo,hi=np.nanpercentile(bs,[2.5,97.5],axis=0); out.insert(1,'95% CI',[f'{x:.3f}-{z:.3f}' for x,z in zip(lo,hi)])
    print(f'\n##### {name}: train {len(tr)} rows, test {len(te)} rows, {yt.sum()} positives ({yt.mean():.2%})'); print(out.round(3).to_string())
    K=list(S.columns)
    for p,q in [('INDEX fitted, environment','season only'),('INDEX fitted, environment + cases','recent cases only'),('INDEX fitted, environment + cases','usual place + season'),('INDEX fitted, environment + cases','INDEX equal weights'),('INDEX fitted, environment + cases','INDEX app weights 24/22/3'),('fitted + usual place and season','usual place + season')]:
        z=bs[:,K.index(p)]-bs[:,K.index(q)]; l,h=np.nanpercentile(z,[2.5,97.5]); print(f'  {p}  minus  {q}: {z.mean():+.3f} [{l:+.3f}, {h:+.3f}]','BETTER' if l>0 else 'WORSE' if h<0 else 'no clear difference')
    print('  standardised coefficients:',dict(zip(ALL,M.coef_[0].round(3)))); return M,mu,sd,out,bs
if __name__=='__main__':
    tr=D[D.yr<=2015];te=D[(D.yr>=2016)&(D.yr<=2019)]
    run(tr,te,'PRIMARY India 2016-2019')
    run(tr[tr.st!='Maharashtra'],te[te.st=='Maharashtra'],'TRANSFER to Maharashtra 2016-2019')
    run(tr,D[(D.yr>=2020)&(D.w<13*52)],'COVID years 2020-2021')
