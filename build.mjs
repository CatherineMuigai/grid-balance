// Run with no arguments to refresh the standalone page from local data and model.
// Optional argument: location of the exact upstream Kenya extract documented in README.
import { readFileSync as read, writeFileSync as write } from 'node:fs';
import { createHash } from 'node:crypto';
import { ledger } from './model.mjs';

const hash = input => createHash('sha256').update(input).digest('hex');
const canon = str => str.replace(/\r\n/g, '\n');
const load = name => canon(read(new URL(name, import.meta.url), 'utf8'));
const save = (name, body) => write(new URL(name, import.meta.url), body);

function extract(path) {
  const raw = read(path);
  const target = '1ab2aa9e6709b4799c2d13da6aa122d7d6ba87566e8507629395e9bbfa22e32e';
  if (![hash(raw), hash(canon(raw.toString())), hash(canon(raw.toString()).replaceAll('\n','\r\n'))].includes(target))
    throw Error('The supplied CSV differs from the documented release.');
  // Only pick unquoted, exact source labels in the pinned CSV schema.
  const observations = new Map();
  const pattern = /^Kenya,KEN,(\d{4}),Country or economy,(Hydro|Total generation|Demand|Net imports),(?:True|False),([\d.]+),/;
  for (const line of canon(raw.toString()).split('\n')) {
    const match = line.match(pattern);
    if (match) observations.set(match[1] + match[2], Math.round(Number(match[3]) * 1000));
  }
  const rows = ['year,hydro_gwh,domestic_gwh,net_import_gwh,demand_gwh'];
  for (let year = 2016; year <= 2025; year++) {
    rows.push([year, ...['Hydro','Total generation','Net imports','Demand']
      .map(key => observations.get(year + key))].join(','));
  }
  return rows.join('\n') + '\n';
}

const csv = process.argv[2] ? extract(process.argv[2]) : load('kenya.csv');
ledger(csv);
const code = load('model.mjs').replace(/^export /gm, '');
const html = load('index.html');
const markers = /\/\/ BEGIN MODEL\n[\s\S]*?\/\/ END MODEL/;
if (!markers.test(html)) throw Error('Missing model markers.');
const bundled = html.replace(markers, () => [
  '// BEGIN MODEL', code.trim(), 'const rows = ledger(' + JSON.stringify(csv) + ');', '// END MODEL'
].join('\n'));
if (process.argv[2]) save('kenya.csv', csv);
save('index.html', bundled);
console.log('Built Grid Balance. Input SHA-256', hash(csv));
