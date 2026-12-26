# HRI validation protocol (written before any model was fitted or any result seen)
Question: can environmental inputs and recent cases predict which Indian districts report a dengue outbreak in the next 4 weeks, and which weights does the evidence support?
- Outcomes: EpiClim v1 (Zenodo 14580510, IDSP outbreak reports 2009-2022). Any row whose disease names dengue counts, including mixed reports.
- Unit: district-week. Districts: every district with at least one report of ANY disease, so choice does not depend on dengue.
- Target y: at least one dengue outbreak report in weeks t+1 to t+4.
- Inputs known at the end of week t (NASA POWER, daily, district point): surface temperature (TS, mean of last 4 weeks), rain (sum of weeks t-11..t-4 and t-3..t), humidity (4 weeks), surface soil wetness (4 weeks, stand-in for standing water), recent dengue reports (last 8 weeks), other-disease reports none. Vegetation (MODIS NDVI) is added only as a static district value if it can be fetched.
- Time split: train 2009-2015, TEST 2016-2019. 2020-2022 is reported separately because COVID disrupted reporting.
- Transfer test: train on all other states (2009-2015), test on Maharashtra 2016-2019.
- Primary metric: AUC on the test years. Secondary: average precision; share of outbreaks caught in the top 20% of districts each week (3 of 16 wards is 19%); the same AUC within one week, which removes season and leaves only "which place", the job a ward ranking does.
- Baselines: season only (month rate in training); usual place and season (district rate x month rate); recent cases only.
- Index versions: equal weights; the app's proposed weights over the inputs that exist here (hospital 24 = recent cases, satellite 22 = heat + vegetation, weather 3 = rain + humidity); fitted weights (logistic regression, standardised inputs). Gradient boosting shows the ceiling, not a candidate.
- 95% intervals: bootstrap over districts.
- Success rule: an index is called better than a baseline only if the interval of the AUC difference excludes 0. Results are reported whichever way they fall.
