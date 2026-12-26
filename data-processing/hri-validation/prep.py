import pandas as pd,re
d=pd.read_csv('raw/Final_data.csv').drop(columns='Unnamed: 0')
d['week']=d.week_of_outbreak.str.extract(r'(\d+)').astype(int)
rep=pd.to_datetime(dict(year=d.year,month=d.mon,day=d.day),errors='coerce')
wk=pd.to_datetime(d.year.astype(str)+'-01-01')+pd.to_timedelta((d.week-1)*7,'D')
gap=(rep-wk).dt.days
print('bad dates',rep.isna().sum(),'gap days quantiles',gap.quantile([.01,.05,.25,.5,.75,.95,.99]).to_dict())
d['key']=d.state_ut.str.strip()+'|'+d.district.str.strip()
g=d.groupby('key').agg(lat=('Latitude','median'),lon=('Longitude','median'),spread=('Latitude',lambda s:s.max()-s.min()),n=('key','size'))
print('districts',len(g),'coord conflicts',(g.spread>.3).sum(),'exact dup rows',d.duplicated().sum(),'dup of outbreak',d.duplicated(['key','year','week','Disease','Cases']).sum())
low=pd.Series(g.index.str.lower().str.replace(r'[^a-z|]','',regex=True));print('case-variant dups',low[low.duplicated(keep=False)].tolist()[:20])
print(sorted(g[g.index.str.startswith('Maharashtra')].index)); print(g.lat.isna().sum())
g.reset_index()[['key','lat','lon','n']].to_csv('districts.csv',index=False)
