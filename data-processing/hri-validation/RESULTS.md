# HRI validation: results
Rules were written first (PROTOCOL.md). Data: EpiClim v1 (IDSP dengue outbreak reports, CC BY 4.0) joined to NASA POWER daily weather for 684 districts. Train 2009-2015, test 2016-2019: 142,272 district-weeks, 2,250 followed by a dengue report within 4 weeks (1.58%).
AUC: 0.5 is guessing, 1.0 is perfect.

| Method | India AUC (95% interval) | Same week, which place | Outbreaks in top 20% |
|---|---|---|---|
| Recent cases only | 0.616 (0.595-0.636) | 0.613 | 38% |
| Season only | 0.653 (0.625-0.680) | 0.500 | 20% |
| App weights 24/22/3 | 0.690 (0.663-0.711) | 0.615 | 41% |
| Equal weights | 0.728 (0.702-0.752) | 0.670 | 44% |
| Fitted weights | 0.752 (0.723-0.776) | 0.695 | 48% |
| Usual place and season | 0.784 (0.752-0.814) | 0.738 | 59% |
| Fitted + usual place and season | 0.809 (0.779-0.833) | 0.776 | 60% |

- App weights are worse than equal weights: difference 0.039 (0.014-0.063).
- Fitted weights beat equal weights across India (+0.025, 0.006-0.044) but not when trained elsewhere and tested on Maharashtra (-0.018, -0.053 to +0.022).
- Current conditions add to outbreak history: +0.024 (0.017-0.030).
- Weather and cases without history lose to history: -0.033 (-0.069 to -0.002).

## Exploratory, decided after seeing the test years
- Three blocks (heat, moisture, recent cases): fitted shares 39/31/30 (each about +/-5). Equal thirds score 0.732, fitted shares 0.724.
- Scrambled outcomes, 100 runs: mean 0.52, highest 0.743, real 0.752. Another district's weather: 0.70-0.715.
- Solapur, heat + low vegetation + cases, weights varied by about a third: Wards 03 and 07 always in the top 3. Case counts are illustrative, so this shows stability, not accuracy.

## Limits
- Districts, not wards. Weather cells are about 50 km wide, so they cannot separate wards in one city.
- Only reported outbreaks. A district's count of NON-dengue reports alone scores 0.671, so part of "history" is reporting habit.
- Vegetation could not be fetched, so the app's 22 for satellite was applied to heat only. ASHA, community and programme inputs could not be tested.
- Rain has a negative fitted weight because it overlaps humidity and soil wetness. Do not read single weather weights as causes.

## Repeat it
Put Final_data.csv (Zenodo 14580510) in raw/, then with numpy, pandas and scikit-learn installed:
`mkdir wx; python prep.py; python merge.py; python wx.py; python model.py; python checks.py sanity; python checks.py weights; python fin.py rob ../../client; python fin.py flat; python fin.py scr`

## Old and new ward scores (preview, not used in the app)
Demonstration cases, real heat file, moisture held at 50 for every ward. Run `python preview_scores.py`.

| Ward | Heat C | Cases | Old score (rank) | New score (rank) |
|---|---|---|---|---|
| 03 | 44.8 | 31 | 89 (1) | 80 (1) |
| 07 | 45.0 | 19 | 72 (5) | 70 (2) |
| 12 | 44.6 | 18 | 73 (4) | 62 (3) |
| 08 | 43.6 | 27 | 86 (2) | 56 (4) |
| 01 | 44.3 | 14 | 71 (6) | 53 (5) |
| 10 | 43.4 | 22 | 74 (3) | 47 (6) |
| 04 | 44.1 | 12 | 67 (9) | 47 (6) |
| 09 | 44.0 | 11 | 69 (7) | 44 (8) |
| 05 | 43.9 | 8 | 68 (8) | 39 (9) |
| 13 | 43.7 | 6 | 67 (9) | 34 (10) |
| 02 | 43.9 | 3 | 42 (13) | 34 (10) |
| 06 | 43.7 | 5 | 34 (15) | 33 (12) |
| 16 | 43.0 | 9 | 52 (11) | 26 (13) |
| 11 | 43.4 | 2 | 38 (14) | 24 (14) |
| 14 | 43.2 | 4 | 45 (12) | 23 (15) |
| 15 | 43.3 | 1 | 28 (16) | 22 (16) |

At 65 or above: old 10 new 2

- moisture 0 -> at 65 or above 0

- moisture 100 -> at 65 or above 5
