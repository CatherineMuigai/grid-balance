// Source columns are integer GWh. All scenario arithmetic uses integer MWh.
// Demand changes by whole percentage points, so a one GWh input step
// always maps to an integer number of MWh at a given percentage.
export function ledger(csv) {
  const [header, ...lines] = csv.trim().split(/\r?\n/);
  if (header !== 'year,hydro_gwh,domestic_gwh,net_import_gwh,demand_gwh' || lines.length !== 10)
    throw Error('Expected ten annual Kenya balances.');
  return lines.map((line, i) => {
    const parts = line.split(',');
    if (parts.length !== 5 || parts.some(x => !/^\d+$/.test(x)))
      throw Error('Missing or invalid source value.');
    const [year, hydro, domestic, imports, demand] = parts.map(Number);
    if (year !== 2016 + i || hydro > domestic || !demand ||
        Math.abs(demand - domestic - imports) > 1)
      throw Error('Year order, units or balance failed.');
    return {year, hydro, domestic, imports, demand};
  });
}

export function solve(rows, importPct, growthPct, extraMW) {
  for (const [x, min, max] of [[importPct, 0, 100], [growthPct, -5, 10], [extraMW, 0, 500]]) {
    if (!Number.isInteger(x) || x < min || x > max) throw RangeError('Outside scenario range.');
  }
  const base = rows.at(-1);
  const demand = base.demand * (100 + growthPct) * 10;
  const additional = extraMW * 8760;
  const imports = base.imports * importPct * 10;
  const other = (base.domestic - base.hydro) * 1000;
  // Hold the source rounding residual fixed. It is not a supply source.
  const rounding = (base.demand - base.domestic - base.imports) * 1000;
  const scenarios = rows.map(({year, hydro}) => {
    const balance = hydro * 1000 + other + rounding + imports + additional - demand;
    const threshold = Math.max(0, Math.ceil((additional - balance) / 8760));
    return {year, hydro, balance, threshold};
  });
  const covered = scenarios.filter(s => s.balance >= 0).length;
  const minimum = Math.max(...scenarios.map(s => s.threshold));
  return {demand, imports, additional, other, rounding, scenarios, covered, minimum};
}

export function report(result) {
  const {demand, imports, additional, other, rounding, scenarios} = result;
  return ['hydro_year,hydro_mwh,non_hydro_mwh,rounding_adjustment_mwh,net_import_mwh,extra_mwh,demand_mwh,balance_mwh,minimum_total_extra_average_mw',
    ...scenarios.map(s => [s.year, s.hydro * 1000, other, rounding, imports,
      additional, demand, s.balance, s.threshold].join(','))].join('\r\n') + '\r\n';
}
