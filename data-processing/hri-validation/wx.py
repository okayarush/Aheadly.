import csv,os,time,urllib.request as u
from concurrent.futures import ThreadPoolExecutor as P
def get(r):
    f=f"wx/{r['glat']}_{r['glon']}.csv"
    if os.path.exists(f): return
    url=f"https://power.larc.nasa.gov/api/temporal/daily/point?parameters=TS,PRECTOTCORR,RH2M,GWETTOP&community=AG&longitude={r['glon']}&latitude={r['glat']}&start=20080901&end=20221231&format=CSV"
    for k in range(6):
        try:
            t=u.urlopen(url,timeout=60).read().decode()
            if 'YEAR,DOY' not in t: raise ValueError
            open(f,'w').write(t[t.index('YEAR,DOY'):]);return
        except Exception as e: time.sleep(3*(k+1))
    print('failed',r)
with P(5) as p: list(p.map(get,csv.DictReader(open('cells.csv'))))
print('done',len(os.listdir('wx')))
