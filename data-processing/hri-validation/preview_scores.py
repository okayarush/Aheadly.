# Old (authored) ward scores beside scores calculated from the equal-thirds formula. Changes nothing in the app.
# Cases are the demonstration counts. Moisture is the same for every ward (city-wide weather, zero stagnation in the file), so it is held at 50.
import csv, json, os
H = os.path.dirname(os.path.abspath(__file__)); csv.field_size_limit(10**8)
heat = {r['Name'][-2:]: float(r['mean_lst_c']) for r in csv.DictReader(open(H + '/../../client/public/Solapur_Ward_Heat_Stress_LST.csv'))}
w = json.load(open(H + '/wards.json')); cases = {k: float(v['cases']) for k, v in w.items()}
sc = lambda d: {k: 100 * (d[k] - min(d.values())) / (max(d.values()) - min(d.values())) for k in w}
h, c = sc(heat), sc(cases); old = {k: int(v['hri']) for k, v in w.items()}; new = {k: round((h[k] + c[k] + 50) / 3) for k in w}
rank = lambda d: {k: 1 + sum(x > d[k] for x in d.values()) for k in d}
a, b = rank(old), rank(new)
print('| Ward | Heat C | Cases | Old score (rank) | New score (rank) |\n|---|---|---|---|---|')
for k in sorted(w, key=lambda k: -new[k]): print(f'| {k} | {heat[k]:.1f} | {cases[k]:.0f} | {old[k]} ({a[k]}) | {new[k]} ({b[k]}) |')
print('at 65 or above: old', sum(v >= 65 for v in old.values()), 'new', sum(v >= 65 for v in new.values()))
for m in (0, 100): print('moisture', m, '-> at 65 or above', sum((h[k] + c[k] + m) / 3 >= 65 for k in w))
