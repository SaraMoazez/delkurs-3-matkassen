import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';

// Räknar testerna per nivå, så att fördelningen i sviten syns.
// Kör: npm run fordelning
// Med --tid körs dessutom varje nivå, och körtid och resultat visas:
//   npm run fordelning -- --tid

const NIVAER = [
  { namn: 'Enhet', mapp: 'tests/enhet', skript: 'test:enhet' },
  { namn: 'Integration', mapp: 'tests/integration', skript: 'test:integration' },
  { namn: 'E2e', mapp: 'tests/e2e', skript: 'test:e2e' },
];

const medTid = process.argv.includes('--tid');

function raknaTester(mapp: string): number {
  return readdirSync(mapp)
    .filter((fil) => /\.(test|spec)\.ts$/.test(fil))
    .map((fil) => readFileSync(join(mapp, fil), 'utf8'))
    .reduce((summa, text) => summa + (text.match(/^\s*test\(/gm) ?? []).length, 0);
}

/** Kör en nivås npm-skript och mäter hur lång tid det tar. */
function korNiva(skript: string): { sekunder: number; gron: boolean } {
  const start = performance.now();
  const resultat = spawnSync('npm', ['run', skript], { stdio: 'ignore' });
  return { sekunder: (performance.now() - start) / 1000, gron: resultat.status === 0 };
}

const antal = NIVAER.map((niva) => ({ ...niva, tester: raknaTester(niva.mapp) }));
const totalt = antal.reduce((summa, niva) => summa + niva.tester, 0);

console.log(`Nivå          Tester  Andel${medTid ? '     Tid  Resultat' : ''}`);
let totalTid = 0;
for (const niva of antal) {
  const andel = Math.round((niva.tester / totalt) * 100);
  let tid = '';
  if (medTid) {
    const { sekunder, gron } = korNiva(niva.skript);
    totalTid += sekunder;
    tid = `  ${sekunder.toFixed(1).padStart(5)} s  ${gron ? 'grön' : 'RÖD'}     `;
  }
  console.log(
    `${niva.namn.padEnd(12)}  ${String(niva.tester).padStart(6)}  ${String(andel).padStart(4)} %${tid}  ${'█'.repeat(Math.round(andel / 4))}`,
  );
}
console.log(
  `${'Totalt'.padEnd(12)}  ${String(totalt).padStart(6)}${medTid ? `         ${totalTid.toFixed(1).padStart(5)} s` : ''}`,
);
if (medTid) {
  console.log('\nTiden gäller hela npm-skriptet, inklusive start av testverktyget och, för e2e, servern.');
}
