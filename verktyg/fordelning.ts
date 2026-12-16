import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';

// Visar hur testerna fördelar sig på nivåerna, med två skilda mått:
//
//   Skrivna tester  – testdeklarationer i koden: rader som börjar med `test(`.
//                     En datadriven deklaration (en loop eller test.each) räknas
//                     en gång. Andelarna i fördelningen bygger på det här måttet,
//                     så att en enda datadriven deklaration inte förskjuter bilden
//                     av nivåerna.
//   Körda testfall  – de testfall som testverktyget faktiskt kör, där varje varv i
//                     en loop eller test.each räknas för sig. Hämtas från
//                     `vitest list --staticParse=false` och `playwright test --list`.
//                     Testfallen samlas in men körs inte.
//
// Kör: npm run fordelning
// Med --tid körs dessutom varje nivå, och körtid och resultat visas:
//   npm run fordelning -- --tid

const NIVAER = [
  { namn: 'Enhet', mapp: 'tests/enhet', skript: 'test:enhet', verktyg: 'vitest' },
  { namn: 'Integration', mapp: 'tests/integration', skript: 'test:integration', verktyg: 'vitest' },
  { namn: 'E2e', mapp: 'tests/e2e', skript: 'test:e2e', verktyg: 'playwright' },
] as const;

const medTid = process.argv.includes('--tid');

function raknaSkrivnaTester(mapp: string): number {
  return readdirSync(mapp)
    .filter((fil) => /\.(test|spec)\.ts$/.test(fil))
    .map((fil) => readFileSync(join(mapp, fil), 'utf8'))
    .reduce((summa, text) => summa + (text.match(/^\s*test\(/gm) ?? []).length, 0);
}

/** Kör ett listkommando och tolkar dess JSON. Ger undefined om det misslyckas. */
function listaJson(kommando: string, argument: string[]): unknown {
  const resultat = spawnSync(join('node_modules', '.bin', kommando), argument, {
    encoding: 'utf8',
    env: { ...process.env, NO_COLOR: '1' },
    maxBuffer: 64 * 1024 * 1024,
  });
  if (resultat.status !== 0) return undefined;
  try {
    return JSON.parse(resultat.stdout);
  } catch {
    return undefined;
  }
}

type PlaywrightSvit = { specs?: { tests: unknown[] }[]; suites?: PlaywrightSvit[] };

function raknaPlaywrightSvit(svit: PlaywrightSvit): number {
  const egna = (svit.specs ?? []).reduce((summa, spec) => summa + spec.tests.length, 0);
  return egna + (svit.suites ?? []).reduce((summa, under) => summa + raknaPlaywrightSvit(under), 0);
}

/** Antal testfall som verktyget samlar in för en nivå, utan att köra dem. */
function raknaKordaTestfall(niva: (typeof NIVAER)[number]): number | undefined {
  if (niva.verktyg === 'vitest') {
    const lista = listaJson('vitest', ['list', niva.mapp, '--staticParse=false', '--json']);
    return Array.isArray(lista) ? lista.length : undefined;
  }
  const lista = listaJson('playwright', ['test', '--list', '--reporter=json']) as
    | { suites?: PlaywrightSvit[] }
    | undefined;
  return lista?.suites ? lista.suites.reduce((summa, svit) => summa + raknaPlaywrightSvit(svit), 0) : undefined;
}

/** Kör en nivås npm-skript och mäter hur lång tid det tar. */
function korNiva(skript: string): { sekunder: number; gron: boolean } {
  const start = performance.now();
  const resultat = spawnSync('npm', ['run', skript], { stdio: 'ignore' });
  return { sekunder: (performance.now() - start) / 1000, gron: resultat.status === 0 };
}

const antal = NIVAER.map((niva) => ({
  ...niva,
  skrivna: raknaSkrivnaTester(niva.mapp),
  korda: raknaKordaTestfall(niva),
}));
const totaltSkrivna = antal.reduce((summa, niva) => summa + niva.skrivna, 0);

// 1. Fördelningen. Andelarna bygger bara på skrivna tester.
console.log('Fördelning efter skrivna tester (testdeklarationer)');
console.log(`Nivå          Skrivna  Andel${medTid ? '     Tid  Resultat' : ''}`);
let totalTid = 0;
for (const niva of antal) {
  const andel = Math.round((niva.skrivna / totaltSkrivna) * 100);
  let tid = '';
  if (medTid) {
    const { sekunder, gron } = korNiva(niva.skript);
    totalTid += sekunder;
    tid = `  ${sekunder.toFixed(1).padStart(5)} s  ${gron ? 'grön' : 'RÖD'}     `;
  }
  console.log(
    `${niva.namn.padEnd(12)}  ${String(niva.skrivna).padStart(7)}  ${String(andel).padStart(4)} %${tid}  ${'█'.repeat(Math.round(andel / 4))}`,
  );
}
console.log(
  `${'Totalt'.padEnd(12)}  ${String(totaltSkrivna).padStart(7)}${medTid ? `         ${totalTid.toFixed(1).padStart(5)} s` : ''}`,
);

// 2. Körda testfall, som ett eget mått utan andelar.
const kandaKorda = antal.every((niva) => niva.korda !== undefined);
console.log('\nKörda testfall (insamlade av testverktyget, inte körda)');
console.log('Nivå          Testfall');
for (const niva of antal) {
  console.log(`${niva.namn.padEnd(12)}  ${(niva.korda === undefined ? 'okänt' : String(niva.korda)).padStart(8)}`);
}
console.log(
  `${'Totalt'.padEnd(12)}  ${(kandaKorda ? String(antal.reduce((summa, niva) => summa + (niva.korda ?? 0), 0)) : 'okänt').padStart(8)}`,
);

console.log(
  '\nSkrivna tester räknar deklarationer (rader som börjar med `test(`). Körda testfall räknar\n' +
    'varje varv i datadrivna tester för sig. Andelarna bygger bara på skrivna tester.',
);
if (!kandaKorda) {
  console.log('"okänt": listkommandot misslyckades för nivån. Kör det för hand för att se felet.');
}
if (medTid) {
  console.log('Tiden gäller hela npm-skriptet, inklusive start av testverktyget och, för e2e, servern.');
}
