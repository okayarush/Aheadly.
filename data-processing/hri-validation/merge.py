import pandas as pd,re,numpy as np
g=pd.read_csv('districts.csv').sort_values('n',ascending=False).reset_index(drop=True)
g['st']=g.key.str.split('|').str[0]; g['nm']=g.key.str.split('|').str[1].str.lower().str.replace(r'\(.*?\)','',regex=True).str.replace(r'[^a-z]','',regex=True)
canon=[];ids=[]
for r in g.itertuples():
    hit=None
    for c in canon:
        if c['st']==r.st and (c['nm']==r.nm or (abs(c['lat']-r.lat)<.05 and abs(c['lon']-r.lon)<.05)): hit=c;break
    if hit is None: hit=dict(id=len(canon),st=r.st,nm=r.nm,name=r.key.split('|')[1],lat=r.lat,lon=r.lon);canon.append(hit)
    ids.append(hit['id'])
g['id']=ids;g[['key','id']].to_csv('map.csv',index=False)
c=pd.DataFrame(canon);c['glat']=(c.lat/.5).round()*.5;c['glon']=(c.lon/.625).round()*.625
c.to_csv('canon.csv',index=False);u=c[['glat','glon']].drop_duplicates();u.to_csv('cells.csv',index=False)
print(len(g),'names ->',len(c),'districts;',len(u),'weather cells');m=g.merge(c[['id','name']],on='id');print(m[(m.st=='Maharashtra')&(m.key.str.split('|').str[1]!=m.name)][['key','name']].to_string())
