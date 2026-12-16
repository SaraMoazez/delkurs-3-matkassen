// Skapar syntetisk testdata och redovisar fördelningar, relationer och kantfall.
//
// Kör:  npm run testdata
//       npm run testdata -- --seed 42 --antal 500 --kantfall 0.08
//       npm run testdata -- --bara-rapport        (skriver inga filer)
//
// Filerna skrivs alltid i testdata/ i repots rot (kunder.json och bestallningar.json).
// .gitignore ignorerar hela den mappen (/testdata/), men inte verktyg/testdata/
// där generatorn ligger. Någon annan utmapp går inte att välja. Filerna ska inte
// committas.
// Datan är syntetisk och skapas med fakerSV. Inget läses från prod-utdrag/.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  FORDELNINGAR,
  generera,
  MINSTA_KANTFALLSANDEL,
  STANDARDFRO,
  type GenBestallning,
  type GenKund,
} from './testdata/generator';
import { KANTFALL, type Kantfallstyp } from './testdata/kantfall';

const UTMAPP = 'testdata';

type Argument = {
  seed: number;
  antal: number;
  kantfall: number;
  baraRapport: boolean;
};

function lasArgument(argv: string[]): Argument {
  const varde = (namn: string): string | undefined => {
    const i = argv.indexOf(namn);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const tal = (namn: string, standard: number, heltal = false): number => {
    const text = varde(namn);
    if (text === undefined) return standard;
    const t = Number(text);
    if (!Number.isFinite(t)) throw new Error(`${namn} ska vara ett tal, inte "${text}"`);
    if (heltal && !Number.isInteger(t)) throw new Error(`${namn} ska vara ett heltal, inte "${text}"`);
    return t;
  };
  return {
    seed: tal('--seed', STANDARDFRO),
    antal: tal('--antal', 200, true),
    kantfall: tal('--kantfall', 0.1),
    baraRapport: argv.includes('--bara-rapport'),
  };
}

const procent = (del: number, helhet: number): string =>
  helhet === 0 ? '–' : `${((del / helhet) * 100).toFixed(1)} %`;

/** Jämför målvikterna med utfallet för en fördelning. */
function fordelning<T>(
  rubrik: string,
  vikter: { weight: number; value: T }[],
  utfall: T[],
  etikett: (v: T) => string = (v) => String(v ?? 'ingen'),
): string[] {
  const summaVikt = vikter.reduce((s, v) => s + v.weight, 0);
  const rader = [`${rubrik} (n = ${utfall.length})`, '  värde          mål      utfall   antal'];
  for (const { weight, value } of vikter) {
    const antal = utfall.filter((u) => u === value).length;
    rader.push(
      `  ${etikett(value).padEnd(12)} ${procent(weight, summaVikt).padStart(7)}  ${procent(antal, utfall.length).padStart(7)}  ${String(antal).padStart(6)}`,
    );
  }
  return rader;
}

function rapport(kunder: GenKund[], bestallningar: GenBestallning[], arg: Argument): { text: string; ok: boolean } {
  const rader: string[] = [];
  const kontroller: { namn: string; ok: boolean }[] = [];

  const normalaKunder = kunder.filter((k) => !k.kantfall);
  const giltiga = kunder.filter((k) => k.forvantat.ok);
  const normalaBest = bestallningar.filter((b) => !b.kantfall);

  rader.push(`Syntetisk testdata, seed ${arg.seed}`);
  rader.push(`Kunder: ${kunder.length} (varav ${giltiga.length} ska kunna registreras)`);
  rader.push(`Beställningar: ${bestallningar.length}`);
  rader.push('');

  // Fördelningar. Bara normala poster: kantfallen är medvetet skeva.
  rader.push('FÖRDELNINGAR (normala poster, mål = vikter i generator.ts)');
  rader.push(
    ...fordelning('Allergier per kund', FORDELNINGAR.allergierPerKund, normalaKunder.map((k) => k.allergier.length)),
  );
  const normalaPerKund = new Map<string, GenBestallning[]>();
  for (const b of normalaBest) normalaPerKund.set(b.kundEpost, [...(normalaPerKund.get(b.kundEpost) ?? []), b]);
  rader.push(
    ...fordelning(
      'Beställningar per giltig kund',
      FORDELNINGAR.bestallningarPerKund,
      giltiga.map((k) => normalaPerKund.get(k.epost.trim().toLowerCase())?.length ?? 0),
    ),
  );
  rader.push(...fordelning('Kasse', FORDELNINGAR.kasse, normalaBest.map((b) => b.kasse)));
  rader.push(...fordelning('Antal kassar', FORDELNINGAR.antalKassar, normalaBest.map((b) => b.antal)));
  const forsta = [...normalaPerKund.values()].map((lista) => lista[0]);
  const senare = [...normalaPerKund.values()].flatMap((lista) => lista.slice(1));
  rader.push(
    ...fordelning('Rabattkod, första beställningen', FORDELNINGAR.rabattkodForstaBestallningen, forsta.map((b) => b.rabattkod)),
  );
  rader.push(
    ...fordelning('Rabattkod, senare beställningar', FORDELNINGAR.rabattkodSenareBestallning, senare.map((b) => b.rabattkod)),
  );
  const postnummerInom = normalaKunder.every((k) => /^1\d{4}$/.test(k.postnummer));
  kontroller.push({ namn: 'normala kunder har postnummer 10000–19999 (US-3 AK3)', ok: postnummerInom });
  const exempelAdresser = kunder.every((k) => k.epost.trim().toLowerCase().endsWith('@example.com'));
  kontroller.push({ namn: 'alla e-postadresser är under example.com', ok: exempelAdresser });
  rader.push('');

  // Relationer.
  rader.push('RELATIONER');
  const giltigaEpost = new Set(giltiga.map((k) => k.epost.trim().toLowerCase()));
  const utanKund = bestallningar.filter((b) => !giltigaEpost.has(b.kundEpost)).length;
  kontroller.push({ namn: 'varje beställning hör till en kund som kan registreras', ok: utanKund === 0 });
  rader.push(`  beställningar utan giltig kund: ${utanKund}`);
  const kunderMedBest = new Set(bestallningar.map((b) => b.kundEpost)).size;
  rader.push(`  kunder med minst en beställning: ${kunderMedBest} av ${giltiga.length}`);

  // VALKOMMEN20 i en normal beställning får bara finnas på kundens första beställning.
  const valkommenSenare = senare.filter((b) => b.rabattkod === 'VALKOMMEN20').length;
  kontroller.push({ namn: 'VALKOMMEN20 bara på första normala beställningen (US-2 AK3)', ok: valkommenSenare === 0 });
  rader.push(`  normala senare beställningar med VALKOMMEN20: ${valkommenSenare}`);

  // valkommen20-igen ska gälla en kund som redan har en beställning före i listan.
  let igenUtanTidigare = 0;
  bestallningar.forEach((b, i) => {
    if (b.kantfall !== 'valkommen20-igen') return;
    const tidigare = bestallningar
      .slice(0, i)
      .some((t) => t.kundEpost === b.kundEpost && t.forvantat.ok);
    if (!tidigare) igenUtanTidigare++;
  });
  kontroller.push({ namn: 'valkommen20-igen gäller kunder med en tidigare beställning', ok: igenUtanTidigare === 0 });
  rader.push(`  valkommen20-igen utan tidigare beställning: ${igenUtanTidigare}`);

  // e-postdubbletterna ska peka på en tidigare kund.
  let dubblettUtanForlaga = 0;
  kunder.forEach((k, i) => {
    if (k.kantfall !== 'epost-dubblett-versaler') return;
    const sokt = k.epost.trim().toLowerCase();
    if (!kunder.slice(0, i).some((t) => t.forvantat.ok && t.epost === sokt)) dubblettUtanForlaga++;
  });
  kontroller.push({ namn: 'e-postdubbletterna har en tidigare kund med samma adress', ok: dubblettUtanForlaga === 0 });
  rader.push(`  e-postdubbletter utan tidigare kund: ${dubblettUtanForlaga}`);
  rader.push('');

  // Kantfall.
  rader.push('KANTFALL');
  const poster = [...kunder, ...bestallningar];
  const typer = poster.flatMap((p) => (p.kantfall ? [p.kantfall] : []));
  for (const typ of Object.keys(KANTFALL) as Kantfallstyp[]) {
    const { egen, kalla } = KANTFALL[typ];
    const antal = typer.filter((t) => t === typ).length;
    rader.push(`  ${typ.padEnd(24)} ${String(antal).padStart(4)}  ${egen ? 'EGET      ' : 'föreläsning/allmänt'}  ${kalla}`);
  }
  const andel = typer.length / poster.length;
  rader.push(`  totalt: ${typer.length} av ${poster.length} poster = ${procent(typer.length, poster.length)}`);
  kontroller.push({ namn: `minst ${MINSTA_KANTFALLSANDEL * 100} % kantfall`, ok: andel >= MINSTA_KANTFALLSANDEL });
  const egna = new Set(typer.filter((t) => KANTFALL[t].egen));
  kontroller.push({ namn: 'minst två egna typer av kantfall finns i datan', ok: egna.size >= 2 });
  const saknade = (Object.keys(KANTFALL) as Kantfallstyp[]).filter((t) => !typer.includes(t));
  kontroller.push({ namn: 'alla typer av kantfall finns i datan', ok: saknade.length === 0 });
  rader.push('');

  rader.push('KONTROLLER');
  for (const k of kontroller) rader.push(`  ${k.ok ? 'OK ' : 'FEL'}  ${k.namn}`);
  return { text: rader.join('\n'), ok: kontroller.every((k) => k.ok) };
}

function huvud(): number {
  const arg = lasArgument(process.argv.slice(2));
  const data = generera({ seed: arg.seed, antalKunder: arg.antal, kantfallsandel: arg.kantfall });

  const { text, ok } = rapport(data.kunder, data.bestallningar, arg);
  console.log(text);

  if (!arg.baraRapport) {
    mkdirSync(UTMAPP, { recursive: true });
    writeFileSync(join(UTMAPP, 'kunder.json'), JSON.stringify(data.kunder, null, 2) + '\n');
    writeFileSync(join(UTMAPP, 'bestallningar.json'), JSON.stringify(data.bestallningar, null, 2) + '\n');
    console.log(`\nSkrev ${join(UTMAPP, 'kunder.json')} och ${join(UTMAPP, 'bestallningar.json')}.`);
    console.log('Filerna är ignorerade i .gitignore (/testdata/) och ska inte committas.');
  }
  return ok ? 0 : 1;
}

process.exitCode = huvud();
