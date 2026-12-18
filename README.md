# Grid Balance

[Try the electricity stress test](https://catherinemuigai.github.io/grid-balance/) · [Read the model](model.mjs) · [Inspect the inputs](kenya.csv)

**What if Kenya retained only half its 2025 net electricity imports?** Holding the rest of the system steady, only **2 of 10** historical hydro outputs would cover annual demand. The 2023 hydro replay leaves a **1,024 GWh gap**. An extra **117 MW of average output** over the year closes the gap in every replay.

Those ten observations are scenarios. They cannot tell us the odds of a blackout.

## Try the decision

Open the [live page](https://catherinemuigai.github.io/grid-balance/) or download `index.html` and open it offline. The page runs locally with no network calls or package installs.

1. Select **2020**. Hydro output of 4,230 GWh produces a 536 GWh surplus in the scenario. The 2020 row uses 2025 demand.
2. Select **2023** to compare the lowest hydro output in the sample. Click **Set 117 MW**. That year now has 0.92 GWh left over. Move the slider down to 116 MW and it falls short by 7.84 GWh.
3. Increase demand by 5%. How much average output would cover all ten rows now? Check the new threshold and download the CSV to audit it in a spreadsheet. The CSV keeps integer MWh for exact sums.

## Check the calculation

The reference year is 2025. Net imports are imports minus exports. All ten rows hold domestic generation outside hydro at 12,371 GWh. Hydro totals come from 2016 through 2025. Each replay uses the same 8,760 hours.

| Annual energy change from 2025 | Calculation in GWh | Effect in GWh |
| --- | --- | ---: |
| Use 2023 hydro | 2,670 − 2,932 | −262 |
| Keep half of net imports | 762 − 1,524 | −762 |
| No demand change | 16,828 − 16,828 | 0 |
| Balance before extra generation | −262 − 762 | **−1,024** |
| Add 117 MW on average | 117 × 8,760 ÷ 1,000 | +1,024.92 |
| Balance after extra generation | 1,024.92 − 1,024 | **+0.92** |

The model works in integer megawatt-hours. It finds the largest gap before extra generation, divides it by 8,760 hours and rounds up to the next whole MW. This threshold is the minimum **total** extra average output, so changing the current MW slider alone leaves it unchanged.

The published 2025 totals give 15,303 GWh of domestic generation plus 1,524 GWh of net imports against 16,828 GWh of implied demand. The app exposes the 1 GWh rounding residual in every row. Keeping it fixed anchors the reference scenario at zero. The tests independently reconcile each scenario using changes from the reference year.

## What would change the decision?

Annual totals hide the timing of generation and load. A surplus in one month may be unusable during a later peak. Before specifying installed capacity, a planner would need hourly data, plant availability, storage, transmission constraints and costs. Historical hydro output reflects equipment and operating decisions as well as rainfall. This exercise isolates one change at a time and assumes other generators do not respond.

## Reproduce the analysis

Use Node.js 22 or newer. No packages are needed.

```sh
node build.mjs
node --test model.test.mjs
```

The build embeds [the model](model.mjs) and [the input table](kenya.csv) in [the offline page](index.html). Its layout and interaction code live directly in the page outside the model markers. The tests verify the snapshot hash, input checks, baseline, CSV and minimum across every combination of 101 import settings and 16 demand settings. For each positive minimum, one MW less must leave a gap.

To regenerate the table, save the [source extract](https://github.com/CatherineMuigai/kenya-electricity-mix/blob/main/data/kenya_ember.csv) as `kenya_ember.csv` and run `node build.mjs kenya_ember.csv`. The builder checks that extract against the pinned SHA-256 before transforming it.

## Data credit

Ember, [Yearly Electricity Data](https://ember-energy.org/data/yearly-electricity-data/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [Kenya snapshot manifest](https://github.com/CatherineMuigai/kenya-electricity-mix/blob/main/data/source.json) records the 1 December 2026 release and 9 December 2026 retrieval. Grid Balance selects four series for 2016 through 2025, converts TWh to GWh and pivots the rows by year. The stress scenarios and thresholds are derived here.
