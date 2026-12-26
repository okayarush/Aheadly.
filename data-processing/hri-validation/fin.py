import warnings;warnings.filterwarnings('ignore')
import io,contextlib,sys,json,csv
import numpy as np
part=sys.argv[1]
if part=='rob':
    P=sys.argv[2]+'/public/';csv.field_size_limit(10**8)
    col=lambda f,c:{r['Name'][-2:]:float(r[c]) for r in csv.DictReader(open(P+f))}
    lst=col('Solapur_Ward_Heat_Stress_LST.csv','mean_lst_c');nd=col('Solapur_Wardwise_NDVI_2023.csv','NDVI_mean');w=json.load(open('wards.json'));k=sorted(w)
    X=np.array([[lst[i],-nd[i],float(w[i]['cases'])] for i in k]); hri=np.array([float(w[i]['hri']) for i in k])
    rk=lambda a:np.argsort(np.argsort(a)); print('rank correlation with typed HRI: heat, low vegetation, cases',[round(np.corrcoef(rk(hri),rk(X[:,j]))[0,1],2) for j in range(3)])
    r=np.random.default_rng(3)
    for nm,A in [('range 0-100',(X-X.min(0))/(X.max(0)-X.min(0))),('standardised',(X-X.mean(0))/X.std(0))]:
        for lab,al in [('any weights at all',np.ones(3)),('within about a third of equal',np.ones(3)*9)]:
            V=r.dirichlet(al,20000)@A.T; top=np.argsort(-V,1)[:,:3]; f=np.bincount(top.ravel(),minlength=16)/20000; eq=set(np.argsort(-A.mean(1))[:3])
            print(nm,'|',lab,'| top-3 frequency',{k[i]:round(f[i],2) for i in np.argsort(-f)[:6]},'| same top 3 as equal weights',round(np.mean([set(t)==eq for t in top]),2))
    print('surface temp spread between wards',round(X[:,0].max()-X[:,0].min(),2),'sd',X[:,0].std().round(2))
else:
    with contextlib.redirect_stdout(io.StringIO()): from model import *
    np.seterr(all='ignore'); tr=D[D.yr<=2015];te=D[(D.yr>=2016)&(D.yr<=2019)]
    mu,sd=tr[ALL].mean(),tr[ALL].std(); Z=lambda q:(q[ALL]-mu)/sd
    B=lambda q:(lambda z:np.column_stack([z.heat,z[['rain_recent','rain_1to3_months','humidity','soil_wet']].mean(axis=1),z.recent_cases]))(Z(q))
    a,b=B(tr),B(te)
    if part=='flat':
        r=np.random.default_rng(4); print('national sd of 4-week surface temp',sd.heat.round(2)); y=te.y.values
        s=np.random.default_rng(1).random(len(y))<np.where(y==1,1,.25); bb,yy2=b[s],y[s]
        W=r.dirichlet(np.ones(3),400); A=np.array([roc_auc_score(yy2,bb@w) for w in W]); print('3-block equal thirds AUC',round(roc_auc_score(y,b.mean(1)),3),'| 400 random weightings: 5%,50%,95%,best',np.percentile(A,[5,50,95,100]).round(3),'best weights',W[A.argmax()].round(2))
        for n,j in [('heat',0),('moisture',1),('recent cases',2)]: print('alone',n,round(roc_auc_score(y,b[:,j]),3),'dropped',round(roc_auc_score(y,np.delete(b,j,1).mean(1)),3))
        q=te.assign(e=b.mean(1)); m=q[q.st=='Maharashtra']; print('Maharashtra equal thirds',round(roc_auc_score(m.y,m.e),3))
    else:
        r=np.random.default_rng(5);a,b=Z(tr).values,Z(te).values;ii=np.where((tr.y.values==1)|(r.random(len(tr))<.15))[0]; s=np.where((te.y.values==1)|(r.random(len(te))<.25))[0]
        v=[roc_auc_score(te.y.values[s],LogisticRegression(max_iter=500).fit(a[ii],r.permutation(tr.y.values[ii])).decision_function(b[s])) for _ in range(100)]
        print('scrambled x100 mean',np.mean(v).round(3),'95th pct',np.percentile(v,95).round(3),'max',max(v).round(3),'vs real 0.752')
