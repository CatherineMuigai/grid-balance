import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { ledger, solve, report } from './model.mjs';

const load = name => readFileSync(new URL(name, import.meta.url),'utf8').replace(/\r\n/g,'\n');
const csv = load('kenya.csv');
const rows = ledger(csv);

test('pinned dataset and tested model match the offline page', () => {
  assert.equal(createHash('sha256').update(csv).digest('hex'),
    '41b2b3e28d1f9a9712fadb16af77a9fa1d7c1aab5166ed3e7bc4822ca74d045e');
  const html = load('index.html');
  assert.ok(html.includes(load('model.mjs').replace(/^export /gm,'').trim()));
  assert.ok(html.includes('const rows = ledger(' + JSON.stringify(csv) + ');'));
});

test('reject missing, repeated or inconsistent observations', () => {
  for (const edited of [csv.replace('3310,',','),csv.replace('2017','2016'),
    csv.replace('16828','16829'),csv.replace('2018,3990','2018,99999')]) {
    assert.throws(() => ledger(edited));
  }
});

test('factor ranges and integer units enforced', () => {
  for (const args of [[101,0,0],[0,-6,0],[50,0,.5],[35,0,501],[NaN,0,0]]) {
    assert.throws(() => solve(rows, ...args), RangeError);
  }
});

test('2025 reference balance closes and exposes rounding', () => {
  const r = solve(rows,100,0,0);
  assert.equal(r.rounding,1000);
  assert.equal(r.scenarios.at(-1).balance,0);
});

test('default replay and boundary immediately around the solution', () => {
  const r = solve(rows,50,0,0);
  assert.equal(r.minimum,117);
  assert.equal(r.covered,2);
  assert.equal(r.scenarios.find(s => s.year === 2023).balance,-1024000);
  assert.equal(solve(rows,50,0,116).scenarios[7].balance,-7840);
  assert.equal(solve(rows,50,0,117).scenarios[7].balance,920);
});

test('minimum is feasible and tight for all 1,616 demand and import pairs', () => {
  for (let pct = 0; pct <= 100; pct++) {
    for (let growth = -5; growth <= 10; growth++) {
      const {minimum} = solve(rows,pct,growth,0);
      assert.equal(solve(rows,pct,growth,minimum).covered,10);
      if (minimum > 0) assert.ok(solve(rows,pct,growth,minimum-1).covered < 10);
      const {scenarios} = solve(rows,pct,growth,405);
      for (const x of scenarios) {
        // Independent delta formulation, without the source rounding term.
        assert.equal(x.balance,(x.hydro - 2932) * 1000 + 15240 * (pct - 100)
          + 405 * 8760 - 168280 * growth);
      }
    }
  }
});

test('downloaded rows reconcile in MWh and preserve net import cuts', () => {
  const data = report(solve(rows,37,-3,55)).trim().split('\r\n');
  assert.equal(data.length,11);
  for (const line of data.slice(1)) {
    const [,hydro,other,rounding,imports,extra,demand,balance] = line.split(',').map(Number);
    assert.equal(imports,563880);
    assert.equal(hydro + other + rounding + imports + extra - demand, balance);
  }
});
